import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function adminDb(context: { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string }) {
  const { assertAdmin } = await import("./auth-helpers.server");
  await assertAdmin(context.supabase, context.userId);
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

const THB_PER_USD = 36;
const THB_PER_COIN = 0.3;

export const adminAnalytics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ days: z.number().int().min(1).max(365) }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await adminDb(context);
    const since = new Date(Date.now() - data.days * 86400_000).toISOString();
    const since30 = new Date(Date.now() - 30 * 86400_000).toISOString();
    const [calls, orders, users, calls30] = await Promise.all([
      db.from("ai_calls").select("user_id, device_id, feature, scenario, model, cost_usd, credits, created_at").gte("created_at", since).limit(20000),
      db.from("orders").select("total_thb, status, created_at, paid_at").gte("created_at", since).limit(20000),
      db.from("profiles").select("id", { count: "exact", head: true }),
      db.from("ai_calls").select("user_id, device_id, created_at").gte("created_at", since30).limit(50000),
    ]);
    const day = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
    const today = day(new Date().toISOString());
    const who = (r: { user_id: string | null; device_id: string | null }) => r.user_id ?? `g:${r.device_id}`;

    const dau = new Set((calls30.data ?? []).filter((r) => day(r.created_at) === today).map(who)).size;
    const mau = new Set((calls30.data ?? []).map(who)).size;

    const series = new Map<string, { date: string; revenue: number; cost: number; calls: number }>();
    for (let i = data.days - 1; i >= 0; i--) {
      const d = day(new Date(Date.now() - i * 86400_000).toISOString());
      series.set(d, { date: d, revenue: 0, cost: 0, calls: 0 });
    }
    const paid = (orders.data ?? []).filter((o) => o.status === "paid" || o.status === "refund_requested");
    for (const o of paid) {
      const s = series.get(day(o.paid_at ?? o.created_at));
      if (s) s.revenue += o.total_thb;
    }
    const byFeature = new Map<string, { feature: string; cost: number; revenue: number; calls: number }>();
    const byScenario = new Map<string, number>();
    for (const c of calls.data ?? []) {
      const costThb = Number(c.cost_usd) * THB_PER_USD;
      const s = series.get(day(c.created_at));
      if (s) { s.cost += costThb; s.calls += 1; }
      const f = byFeature.get(c.feature) ?? { feature: c.feature, cost: 0, revenue: 0, calls: 0 };
      f.cost += costThb; f.revenue += c.credits * THB_PER_COIN; f.calls += 1;
      byFeature.set(c.feature, f);
      if (c.scenario) byScenario.set(c.scenario, (byScenario.get(c.scenario) ?? 0) + 1);
    }
    const revenueToday = series.get(today)?.revenue ?? 0;
    const totalRevenue = paid.reduce((a, o) => a + o.total_thb, 0);
    const totalCost = [...byFeature.values()].reduce((a, f) => a + f.cost, 0);
    const pendingSlips = (orders.data ?? []).filter((o) => o.status === "pending_review").length;
    return {
      dau, mau, totalUsers: users.count ?? 0, revenueToday, totalRevenue, totalCost,
      profit: totalRevenue - totalCost, pendingSlips,
      series: [...series.values()].map((s) => ({ ...s, cost: Math.round(s.cost * 100) / 100 })),
      features: [...byFeature.values()].map((f) => ({ ...f, cost: Math.round(f.cost * 100) / 100, revenue: Math.round(f.revenue * 100) / 100 })),
      scenarios: [...byScenario.entries()].map(([scenario, count]) => ({ scenario, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    };
  });

export const adminReviewOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ orderId: z.string().uuid(), action: z.enum(["approve", "reject", "refund", "deny_refund"]), note: z.string().max(300).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const db = await adminDb(context);
    const { settleTopUp } = await import("./rules");
    const { data: order } = await db.from("orders").select("*").eq("id", data.orderId).single();
    if (!order) return { ok: false as const, message: "ไม่พบรายการ" };

    if (data.action === "approve") {
      const { data: claimed } = await db.from("orders").update({ status: "paid", paid_at: new Date().toISOString(), admin_note: data.note ?? null })
        .eq("id", order.id).in("status", ["awaiting_slip", "pending_review", "rejected"]).select("id");
      if (!claimed?.length) return { ok: false as const, message: "รายการนี้ถูกดำเนินการไปแล้ว" };
      await db.from("wallets").upsert({ user_id: order.user_id }, { onConflict: "user_id", ignoreDuplicates: true });
      await db.rpc("apply_credit", { _user: order.user_id, _delta: order.coins, _kind: "topup", _feature: "topup", _description: `เติม ${order.package_name}` });
      const { data: w } = await db.from("wallets").select("borrowed").eq("user_id", order.user_id).single();
      const { repay } = settleTopUp(order.coins, w?.borrowed ?? 0);
      if (repay > 0) {
        await db.rpc("apply_credit", { _user: order.user_id, _delta: -repay, _kind: "repay", _feature: "borrow", _description: "หักคืนเหรียญฉุกเฉิน" });
        await db.from("wallets").update({ borrowed: Math.max(0, (w?.borrowed ?? 0) - repay) }).eq("user_id", order.user_id);
      }
      if (order.code) {
        const { error } = await db.from("promo_redemptions").insert({ code: order.code, user_id: order.user_id });
        if (!error) {
          const { data: p } = await db.from("promo_codes").select("used_count").eq("code", order.code).single();
          await db.from("promo_codes").update({ used_count: (p?.used_count ?? 0) + 1 }).eq("code", order.code);
        }
      }
      return { ok: true as const };
    }
    if (data.action === "reject") {
      await db.from("orders").update({ status: "rejected", admin_note: data.note ?? "สลิปไม่ถูกต้อง" }).eq("id", order.id).in("status", ["awaiting_slip", "pending_review"]);
      return { ok: true as const };
    }
    if (data.action === "deny_refund") {
      await db.from("orders").update({ status: "paid", admin_note: data.note ?? "ไม่อนุมัติคืนเงิน" }).eq("id", order.id).eq("status", "refund_requested");
      return { ok: true as const };
    }
    // refund: take back unused coins (up to the order's coins)
    const { data: claimed } = await db.from("orders").update({ status: "refunded", admin_note: data.note ?? null })
      .eq("id", order.id).in("status", ["paid", "refund_requested"]).select("id");
    if (!claimed?.length) return { ok: false as const, message: "คืนเงินได้เฉพาะรายการที่ชำระแล้ว" };
    const { data: w } = await db.from("wallets").select("balance").eq("user_id", order.user_id).single();
    const take = Math.min(order.coins, w?.balance ?? 0);
    if (take > 0) await db.rpc("apply_credit", { _user: order.user_id, _delta: -take, _kind: "refund", _feature: "refund", _description: `คืนเงิน ${order.package_name}` });
    return { ok: true as const, coinsTaken: take };
  });

export const adminAdjustCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), delta: z.number().int().min(-100000).max(100000), note: z.string().trim().min(1).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await adminDb(context);
    await db.from("wallets").upsert({ user_id: data.userId }, { onConflict: "user_id", ignoreDuplicates: true });
    const r = await db.rpc("apply_credit", { _user: data.userId, _delta: data.delta, _kind: "admin", _feature: "admin", _description: data.note });
    if (r.error) return { ok: false as const, message: "เหรียญผู้ใช้ไม่พอให้หัก" };
    await db.from("usage_logs").insert({ user_id: data.userId, event: "admin_adjust", detail: `${data.delta > 0 ? "+" : ""}${data.delta} เหรียญ: ${data.note}` });
    return { ok: true as const, balance: r.data };
  });

export const adminSearchUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ q: z.string().trim().max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await adminDb(context);
    let query = db.from("profiles").select("id, email, display_name, avatar_url, is_banned, ban_reason, free_quota_override, created_at").order("created_at", { ascending: false }).limit(30);
    if (data.q) {
      const isUuid = /^[0-9a-f-]{36}$/i.test(data.q);
      const safe = data.q.replace(/[%,()]/g, "");
      query = isUuid ? query.eq("id", data.q) : query.or(`email.ilike.%${safe}%,display_name.ilike.%${safe}%`);
    }
    const { data: profiles } = await query;
    const ids = (profiles ?? []).map((p) => p.id);
    const { data: wallets } = ids.length ? await db.from("wallets").select("user_id, balance, borrowed").in("user_id", ids) : { data: [] };
    const { data: roles } = ids.length ? await db.from("user_roles").select("user_id, role").in("user_id", ids) : { data: [] };
    return (profiles ?? []).map((p) => ({
      ...p,
      balance: wallets?.find((w) => w.user_id === p.id)?.balance ?? 0,
      borrowed: wallets?.find((w) => w.user_id === p.id)?.borrowed ?? 0,
      isAdmin: !!roles?.find((r) => r.user_id === p.id && r.role === "admin"),
    }));
  });
