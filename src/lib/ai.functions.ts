import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SessionDTO, SolveResponse } from "./types";
import { ANSWER_FORMATS } from "./answer-formats";

const solveSchema = z.object({
  problem: z.string().trim().max(2000),
  scenario: z.string().trim().min(1).max(40),
  energy: z.string().max(40).optional(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  mode: z.enum(["free", "deep"]),
  answerFormat: z.enum(ANSWER_FORMATS).default("standard"),
  layout: z.boolean().optional(),
  tool: z.enum(["chat_sim", "tie_breaker", "starter"]).optional(),
  extra: z.record(z.string().max(40), z.string().max(1000)).optional(),
  reviseOf: z
    .object({ title: z.string().max(200), summary: z.string().max(1500), request: z.string().max(500) })
    .optional(),
  deviceId: z.string().min(6).max(80),
});

export const solveProblem = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => solveSchema.parse(input))
  .handler(async ({ data }): Promise<SolveResponse> => {
    const { getOptionalUser, clientIp } = await import("./auth-helpers.server");
    const { runAI, buildMessages } = await import("./ai.server");
    const { planCharge } = await import("./rules");
    const { SCENARIOS } = await import("./types");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const user = await getOptionalUser();
    const { getGuestIdentity } = await import("./guest-identity.server");
    const deviceId = user ? data.deviceId : await getGuestIdentity();
    const ip = clientIp();
    const db = supabaseAdmin;

    if (!data.problem && !data.extra && !data.reviseOf) {
      return { ok: false, error: "invalid", message: "เล่าปัญหาสั้น ๆ ให้ฟังหน่อยนะ" };
    }

    const { data: settings } = await db.from("app_settings").select("*").eq("id", 1).single();
    if (!settings) return { ok: false, error: "ai_failed", message: "ระบบยังไม่พร้อม ลองใหม่อีกครั้ง" };

    let tone = "kind";
    let lifestyle: string[] = [];
    let freeLimit = settings.guest_quota;
    if (user) {
      const { data: profile } = await db.from("profiles").select("*").eq("id", user.id).single();
      if (profile?.is_banned) {
        return { ok: false, error: "banned", message: "บัญชีนี้ถูกระงับการใช้งาน ติดต่อทีมงานหากคิดว่าผิดพลาด" };
      }
      tone = profile?.tone ?? "kind";
      lifestyle = profile?.lifestyle ?? [];
      freeLimit = profile?.free_quota_override ?? settings.free_quota_default;
    }

    // Abuse guard: many calls from one device/IP within an hour
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count: recent } = await db
      .from("ai_calls")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since)
      .eq(user ? "user_id" : "device_id", user?.id ?? deviceId);
    if ((recent ?? 0) >= 60) {
      await db.from("usage_logs").insert({
        user_id: user?.id ?? null, device_id: deviceId, ip, event: "rate_limited",
        detail: `เรียกใช้ ${recent} ครั้งใน 1 ชั่วโมง`, flagged: true,
      });
      return { ok: false, error: "rate_limited", message: "ใช้งานถี่เกินไป พักสักครู่แล้วลองใหม่นะ" };
    }

    const subject = user ? `u:${user.id}` : `g:${deviceId}`;
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    const { data: usage } = await db.from("daily_usage").select("free_used").eq("subject", subject).eq("day", today).maybeSingle();
    let freeRemaining = Math.max(0, freeLimit - (usage?.free_used ?? 0));

    // Guests: an IP can't farm quota by resetting device ids
    if (!user && freeRemaining > 0) {
      const { data: ipUsage } = await db.from("daily_usage").select("free_used").eq("subject", `ip:${ip}`).eq("day", today).maybeSingle();
      if ((ipUsage?.free_used ?? 0) >= settings.guest_quota * 3) {
        freeRemaining = 0;
        await db.from("usage_logs").insert({
          device_id: deviceId, ip, event: "guest_quota_farming", detail: "IP ใช้โควตาฟรีเกินกำหนดจากหลายอุปกรณ์", flagged: true,
        });
      }
    }

    const plan = planCharge({
      mode: data.mode,
      tool: data.tool ?? null,
      revise: !!data.reviseOf,
      signedIn: !!user,
      freeRemaining,
      costs: settings,
    });

    if (plan.kind === "needs_account") {
      return {
        ok: false,
        error: "needs_account",
        message: plan.reason === "guest_quota" ? "โควตาฟรีของวันนี้หมดแล้ว สมัครสมาชิกเพื่อใช้ต่อได้เลย" : "ฟีเจอร์นี้ใช้เหรียญ เข้าสู่ระบบก่อนนะ",
      };
    }

    let charged = 0;
    let balance: number | null = null;
    if (plan.kind === "free") {
      const used = user
        ? await db.rpc("consume_free", { _subject: subject, _limit: freeLimit })
        : await db.rpc("consume_guest_quota", { _subject: subject, _ip_subject: `ip:${ip}`, _limit: freeLimit, _ip_limit: settings.guest_quota * 3 });
      if ((used.data ?? -1) < 0) {
        return { ok: false, error: "needs_account", message: "โควตาฟรีของวันนี้หมดแล้ว" };
      }
      freeRemaining = Math.max(0, freeLimit - (used.data ?? freeLimit));
    } else if (user) {
      const r = await db.rpc("apply_credit", {
        _user: user.id, _delta: -plan.credits, _kind: "spend", _feature: plan.feature,
        _description: `ใช้งาน: ${SCENARIOS[data.tool ?? data.scenario]?.label ?? plan.feature}`,
      });
      if (r.error) {
        const { data: w } = await db.from("wallets").select("balance").eq("user_id", user.id).maybeSingle();
        return { ok: false, error: "insufficient", message: "เหรียญไม่พอสำหรับรายการนี้", need: plan.credits, balance: w?.balance ?? 0 };
      }
      charged = plan.credits;
      balance = r.data;
    }

    // Prompt + model
    const promptKey = data.tool ?? (data.mode === "deep" || data.reviseOf ? "deep" : "general");
    const { data: prompt } = await db.from("prompts").select("system_prompt").eq("key", promptKey).maybeSingle();
    const premium = plan.kind === "credits" && plan.feature !== "general";
    const model = settings.eco_mode || !premium ? settings.model_free : settings.model_deep;

    const lines: string[] = [];
    const sc = SCENARIOS[data.tool ?? data.scenario];
    if (sc && !(data.layout && data.scenario === "custom")) lines.push(`หมวด: ${sc.label}`);
    if (data.problem) lines.push(`${data.layout ? "คำถาม/บริบท" : "ปัญหา"}: ${data.problem}`);
    if (data.extra) for (const [k, v] of Object.entries(data.extra)) if (v) lines.push(`${k}: ${v}`);
    if (data.energy) lines.push(`พลังงาน/อารมณ์ตอนนี้: ${data.energy}`);
    if (data.tags?.length) lines.push(`เงื่อนไขที่ผู้ใช้ให้ความสำคัญ: ${data.tags.join(", ")}`);
    if (data.reviseOf) {
      lines.push(`คำตอบเดิม: ${data.reviseOf.title} — ${data.reviseOf.summary}`);
      lines.push(`ผู้ใช้ขอปรับ: ${data.reviseOf.request || "ขอแผนสำรองที่ต่างจากเดิม"}`);
    }

    const { layoutFor } = await import("./answer-layouts");
    const layout = data.layout && !data.tool ? layoutFor(data.mode, !!data.reviseOf) : undefined;
    const ai = await runAI(
      model,
      buildMessages({
        systemPrompt: prompt?.system_prompt ?? "คุณคือ ChatBuddy ผู้ช่วยตอบคำถาม ตอบภาษาไทย",
        tone, lifestyle, deep: premium, userText: lines.join("\n"), answerFormat: data.answerFormat, layout,
      }),
      data.answerFormat,
      layout,
    );

    await db.from("ai_calls").insert({
      user_id: user?.id ?? null, device_id: deviceId, feature: plan.kind === "free" ? "free" : plan.feature,
      scenario: data.tool ?? data.scenario, model: ai.modelUsed, tokens_in: ai.tokensIn, tokens_out: ai.tokensOut,
      cost_usd: ai.costUsd, credits: charged,
    });

    if (!ai.result) {
      if (user && charged > 0) {
        const r = await db.rpc("apply_credit", { _user: user.id, _delta: charged, _kind: "refund", _feature: "refund", _description: "คืนเหรียญอัตโนมัติ (AI ตอบไม่สำเร็จ)" });
        balance = r.data ?? balance;
      }
      return {
        ok: false, error: "ai_failed",
        message: ai.error === "rate" ? "ระบบ AI ยุ่งมาก ลองใหม่ในอีกสักครู่" : "AI ตอบไม่สำเร็จ ลองใหม่อีกครั้งนะ (คืนเหรียญให้แล้ว)",
      };
    }

    const row = {
      title: ai.result.title,
      scenario: data.tool ?? data.scenario,
      problem: data.problem || Object.values(data.extra ?? {}).join(" / "),
      context: { answerFormat: data.answerFormat, ...(layout ? { layout: true } : {}), ...(data.energy ? { energy: data.energy } : {}), tags: data.tags ?? [], extra: data.extra ?? {} },
      mode: premium ? "deep" : "free",
      tool: data.tool ?? null,
      result: ai.result,
      category: sc?.category ?? "ทั่วไป",
      credits_used: charged,
    };

    if (user) {
      const { data: saved, error } = await db.from("sessions").insert({ ...row, user_id: user.id, result: JSON.parse(JSON.stringify(row.result)), context: JSON.parse(JSON.stringify(row.context)) }).select("*").single();
      if (error || !saved) return { ok: false, error: "ai_failed", message: "บันทึกผลไม่สำเร็จ" };
      return { ok: true, session: saved as unknown as SessionDTO, freeRemaining, balance, charged };
    }
    const session: SessionDTO = {
      ...row,
      id: crypto.randomUUID(),
      mode: "free",
      tool: null,
      rating: null,
      saved: false,
      created_at: new Date().toISOString(),
      local: true,
    };
    return { ok: true, session, freeRemaining, balance: null, charged: 0 };
  });

export const getGuestQuota = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ deviceId: z.string().min(6).max(80) }).parse(input))
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getGuestIdentity } = await import("./guest-identity.server");
    const deviceId = await getGuestIdentity();
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    const [{ data: settings }, { data: usage }] = await Promise.all([
      supabaseAdmin.from("app_settings").select("guest_quota").eq("id", 1).single(),
      supabaseAdmin.from("daily_usage").select("free_used").eq("subject", `g:${deviceId}`).eq("day", today).maybeSingle(),
    ]);
    const limit = settings?.guest_quota ?? 3;
    return { limit, remaining: Math.max(0, limit - (usage?.free_used ?? 0)) };
  });

export const suggestTags = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ problem: z.string().trim().min(6).max(500) }).parse(input))
  .handler(async ({ data }): Promise<{ tags: string[] }> => {
    const { suggestConditionTags } = await import("./ai.server");
    return { tags: await suggestConditionTags(data.problem) };
  });
