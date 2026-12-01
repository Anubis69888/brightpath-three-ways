import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export const borrowCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: settings } = await db.from("app_settings").select("borrow_amount").eq("id", 1).single();
    const amount = settings?.borrow_amount ?? 20;
    await db.from("wallets").upsert({ user_id: context.userId }, { onConflict: "user_id", ignoreDuplicates: true });
    const { data: claimed } = await db
      .from("wallets")
      .update({ borrowed: amount })
      .eq("user_id", context.userId)
      .eq("borrowed", 0)
      .select("user_id");
    if (!claimed?.length) return { ok: false as const, message: "ยังมีเหรียญฉุกเฉินค้างอยู่ เติมเงินครั้งถัดไปจะหักคืนอัตโนมัติ" };
    const r = await db.rpc("apply_credit", { _user: context.userId, _delta: amount, _kind: "borrow", _feature: "borrow", _description: "ยืมเหรียญฉุกเฉิน (หักคืนตอนเติมครั้งถัดไป)" });
    return { ok: true as const, amount, balance: r.data ?? 0 };
  });

async function lookupCode(db: Awaited<ReturnType<typeof admin>>, code: string, userId: string) {
  const { data: promo } = await db.from("promo_codes").select("*").eq("code", code.toUpperCase()).maybeSingle();
  if (!promo || !promo.active) return { error: "ไม่พบโค้ดนี้ หรือโค้ดถูกปิดแล้ว" } as const;
  if (promo.expires_at && new Date(promo.expires_at) < new Date()) return { error: "โค้ดนี้หมดอายุแล้ว" } as const;
  if (promo.used_count >= promo.max_uses) return { error: "โค้ดนี้ถูกใช้ครบจำนวนแล้ว" } as const;
  const { data: used } = await db.from("promo_redemptions").select("code").eq("code", promo.code).eq("user_id", userId).maybeSingle();
  if (used) return { error: "คุณใช้โค้ดนี้ไปแล้ว" } as const;
  return { promo } as const;
}

export const redeemCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ code: z.string().trim().min(2).max(40) }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const found = await lookupCode(db, data.code, context.userId);
    if ("error" in found) return { ok: false as const, message: found.error };
    const promo = found.promo;
    if (promo.kind === "discount") {
      return { ok: true as const, kind: "discount" as const, code: promo.code, amount: promo.amount };
    }
    const { error } = await db.from("promo_redemptions").insert({ code: promo.code, user_id: context.userId });
    if (error) return { ok: false as const, message: "คุณใช้โค้ดนี้ไปแล้ว" };
    await db.from("promo_codes").update({ used_count: promo.used_count + 1 }).eq("code", promo.code);
    const r = await db.rpc("apply_credit", { _user: context.userId, _delta: promo.amount, _kind: "code", _feature: "code", _description: `โค้ด ${promo.code}` });
    return { ok: true as const, kind: "credit" as const, code: promo.code, amount: promo.amount, balance: r.data ?? 0 };
  });

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      packageId: z.string().uuid(),
      method: z.enum(["promptpay", "card", "truemoney"]),
      code: z.string().trim().max(40).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { flashPrice, applyDiscount, isFlashActive } = await import("./rules");
    if (data.method !== "promptpay") {
      return { ok: false as const, message: "ช่องทางนี้กำลังจะเปิดให้บริการเร็ว ๆ นี้ ใช้พร้อมเพย์ไปก่อนนะ" };
    }
    const [{ data: pkg }, { data: settings }, { data: sales }, { data: profile }] = await Promise.all([
      db.from("packages").select("*").eq("id", data.packageId).eq("active", true).maybeSingle(),
      db.from("app_settings").select("promptpay_id, promptpay_name").eq("id", 1).single(),
      db.from("flash_sales").select("*").eq("active", true),
      db.from("profiles").select("is_banned").eq("id", context.userId).maybeSingle(),
    ]);
    if (profile?.is_banned) return { ok: false as const, message: "บัญชีนี้ถูกระงับการใช้งาน" };
    if (!pkg) return { ok: false as const, message: "ไม่พบแพ็กเกจนี้" };
    if (!settings?.promptpay_id) return { ok: false as const, message: "ร้านยังไม่ได้ตั้งค่าบัญชีรับเงินพร้อมเพย์ กรุณาติดต่อทีมงาน" };
    const sale = (sales ?? []).find((s) => isFlashActive(s));
    const price = flashPrice(pkg.price_thb, sale?.discount_percent);
    let discount = 0;
    let code: string | null = null;
    if (data.code) {
      const found = await lookupCode(db, data.code, context.userId);
      if ("error" in found) return { ok: false as const, message: found.error };
      if (found.promo.kind !== "discount") return { ok: false as const, message: "โค้ดนี้เป็นโค้ดรับเหรียญ ใช้ที่หน้ากระเป๋าเครดิตนะ" };
      discount = found.promo.amount;
      code = found.promo.code;
    }
    const totals = applyDiscount(price, discount);
    const { data: order, error } = await db
      .from("orders")
      .insert({
        user_id: context.userId, package_id: pkg.id, package_name: pkg.name, coins: pkg.coins,
        price_thb: price, discount_thb: totals.discount, total_thb: totals.total, code, method: "promptpay",
      })
      .select("*")
      .single();
    if (error || !order) return { ok: false as const, message: "สร้างรายการไม่สำเร็จ ลองใหม่อีกครั้ง" };
    return { ok: true as const, orderId: order.id };
  });

export const getOrderPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { promptPayPayload } = await import("./promptpay");
    const { data: order } = await context.supabase.from("orders").select("*").eq("id", data.orderId).maybeSingle();
    if (!order || order.user_id !== context.userId) return null;
    const { data: settings } = await db.from("app_settings").select("promptpay_id, promptpay_name").eq("id", 1).single();
    return {
      order,
      payload: settings?.promptpay_id ? promptPayPayload(settings.promptpay_id, order.total_thb) : null,
      payeeName: settings?.promptpay_name ?? "",
    };
  });

export const submitSlip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid(), slipPath: z.string().min(5).max(300) }).parse(input))
  .handler(async ({ data, context }) => {
    if (!data.slipPath.startsWith(`${context.userId}/`)) return { ok: false as const, message: "ไฟล์สลิปไม่ถูกต้อง" };
    const db = await admin();
    const { data: updated } = await db
      .from("orders")
      .update({ slip_path: data.slipPath, status: "pending_review", slip_ref: null, slip_hash: null, slip_check: null })
      .eq("id", data.orderId)
      .eq("user_id", context.userId)
      .in("status", ["awaiting_slip", "pending_review", "rejected"])
      .select("*");
    const order = updated?.[0];
    if (!order) return { ok: false as const, message: "ไม่พบรายการ หรือรายการนี้ชำระแล้ว" };
    try {
      return await autoCheckSlip(db, order, data.slipPath);
    } catch (e) {
      console.error("auto slip check failed", e);
      return { ok: true as const, result: "review" as const, message: "ส่งสลิปแล้ว ทีมงานจะตรวจสอบให้" };
    }
  });

async function autoCheckSlip(db: Awaited<ReturnType<typeof admin>>, order: { id: string; total_thb: number; created_at: string }, slipPath: string) {
  const { evaluateSlip } = await import("./slip-rules");
  const { readSlip } = await import("./slip.server");
  const { fulfillOrder } = await import("./orders.server");
  const { createHash } = await import("node:crypto");
  const review = { ok: true as const, result: "review" as const, message: "ส่งสลิปแล้ว ทีมงานจะตรวจสอบให้" };
  const { data: file } = await db.storage.from("slips").download(slipPath);
  if (!file) return review;
  const bytes = await file.arrayBuffer();
  const hash = createHash("sha256").update(Buffer.from(bytes)).digest("hex");
  const reject = async (why: string) => {
    await db.from("orders").update({ status: "rejected", admin_note: why, slip_check: { reasons: [why] } }).eq("id", order.id);
    return { ok: false as const, message: why };
  };
  const { data: dupHash } = await db.from("orders").select("id").eq("slip_hash", hash).neq("id", order.id).limit(1);
  if (dupHash?.length) return reject("สลิปนี้เคยถูกใช้แล้ว");
  await db.from("orders").update({ slip_hash: hash }).eq("id", order.id);

  const read = await readSlip(bytes, file.type || "image/jpeg");
  if (!read) return review;
  if (read.transaction_ref) {
    const { data: dupRef } = await db.from("orders").select("id").eq("slip_ref", read.transaction_ref).neq("id", order.id).limit(1);
    if (dupRef?.length) return reject("เลขอ้างอิงสลิปนี้เคยถูกใช้แล้ว");
  }
  const { data: s } = await db.from("app_settings").select("promptpay_id, promptpay_name").eq("id", 1).single();
  const verdict = evaluateSlip(read, {
    total: Number(order.total_thb), createdAt: new Date(order.created_at), now: new Date(),
    payeeName: s?.promptpay_name ?? "", promptpayId: s?.promptpay_id ?? "",
  });
  const check = { read, ...verdict };
  if (verdict.decision === "reject") return reject(verdict.reasons[0] ?? "สลิปไม่ถูกต้อง");
  if (verdict.decision === "approve") {
    const ok = await fulfillOrder(db, order.id, "ยืนยันอัตโนมัติ", { slip_ref: read.transaction_ref, slip_check: check });
    if (ok) return { ok: true as const, result: "paid" as const, message: "ตรวจสลิปผ่าน เหรียญเข้าบัญชีแล้ว" };
    return reject("เลขอ้างอิงสลิปนี้เคยถูกใช้แล้ว");
  }
  const why = verdict.reasons.join(" · ");
  await db.from("orders").update({ status: "rejected", slip_check: check, admin_note: why }).eq("id", order.id);
  return { ok: false as const, message: why };
}

export const requestRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: updated } = await db
      .from("orders")
      .update({ status: "refund_requested" })
      .eq("id", data.orderId)
      .eq("user_id", context.userId)
      .eq("status", "paid")
      .select("id");
    return updated?.length ? { ok: true as const } : { ok: false as const, message: "ขอคืนเงินได้เฉพาะรายการที่ชำระแล้ว" };
  });
