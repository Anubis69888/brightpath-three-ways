// Pure rules for automatic PromptPay slip checks (testable, no I/O).
export type SlipRead = {
  is_slip: boolean;
  amount: number | null;
  receiver_name: string | null;
  receiver_account: string | null;
  transaction_ref: string | null;
  paid_at: string | null; // ISO
  tamper_suspected: boolean;
  confidence: number; // 0..1
};

export type SlipVerdict = { decision: "approve" | "review" | "reject"; reasons: string[] };

const TITLES = /^(นางสาว|นาย|นาง|น\.ส\.|mr\.?|mrs\.?|ms\.?|miss)\s*/i;
export function firstName(name: string): string {
  return name.trim().replace(TITLES, "").split(/\s+/)[0]?.toLowerCase() ?? "";
}

export function receiverMatches(read: SlipRead, payeeName: string, promptpayId: string): boolean {
  const digits = promptpayId.replace(/\D/g, "");
  const acct = (read.receiver_account ?? "").replace(/[^\dxX]/g, "");
  if (digits.length >= 4 && acct.replace(/\D/g, "").endsWith(digits.slice(-4))) return true;
  const want = firstName(payeeName);
  const got = firstName(read.receiver_name ?? "");
  if (!want || !got) return false;
  return got.length >= 2 && (want.startsWith(got) || got.startsWith(want));
}

export function evaluateSlip(
  read: SlipRead,
  o: { total: number; createdAt: Date; now: Date; payeeName: string; promptpayId: string },
): SlipVerdict {
  if (!read.is_slip) return { decision: "reject", reasons: ["รูปนี้ไม่ใช่สลิปโอนเงิน"] };
  const reasons: string[] = [];
  if (read.amount == null || Math.abs(read.amount - o.total) > 0.009) reasons.push(`ยอดในสลิป (${read.amount ?? "-"}) ไม่ตรงกับยอดชำระ ${o.total}`);
  if (!receiverMatches(read, o.payeeName, o.promptpayId)) reasons.push("ชื่อหรือบัญชีผู้รับไม่ตรง");
  if (!read.transaction_ref) reasons.push("อ่านเลขอ้างอิงไม่ได้");
  const t = read.paid_at ? new Date(read.paid_at) : null;
  if (!t || Number.isNaN(t.getTime())) reasons.push("อ่านเวลาโอนไม่ได้");
  else if (t.getTime() < o.createdAt.getTime() - 10 * 60_000 || t.getTime() > o.now.getTime() + 10 * 60_000) reasons.push("เวลาโอนไม่อยู่ในช่วงของรายการนี้");
  if (read.tamper_suspected) reasons.push("สลิปอาจถูกแก้ไข");
  if (read.confidence < 0.8) reasons.push("ภาพไม่ชัดพอให้ยืนยันอัตโนมัติ");
  return reasons.length ? { decision: "review", reasons } : { decision: "approve", reasons: [] };
}
