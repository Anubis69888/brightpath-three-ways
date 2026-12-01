import type { supabaseAdmin } from "@/integrations/supabase/client.server";
type Db = typeof supabaseAdmin;

/** Marks an order paid and credits coins exactly once. Returns false if already handled. */
export async function fulfillOrder(db: Db, orderId: string, note: string | null, extra: Record<string, unknown> = {}) {
  const { settleTopUp } = await import("./rules");
  const { data: claimed } = await db.from("orders").update({ status: "paid", paid_at: new Date().toISOString(), admin_note: note, ...extra })
    .eq("id", orderId).in("status", ["awaiting_slip", "pending_review", "rejected"]).select("*");
  const order = claimed?.[0];
  if (!order) return false;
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
  return true;
}
