import { describe, expect, it } from "vitest";
import { evaluateSlip, type SlipRead } from "./slip-rules";

const base: SlipRead = { is_slip: true, amount: 29, receiver_name: "นาย อัคระพงษ์ ม", receiver_account: "xxx-xxx-2717", transaction_ref: "ABC123", paid_at: "2026-12-01T17:05:00+07:00", tamper_suspected: false, confidence: 0.95 };
const o = { total: 29, createdAt: new Date("2026-12-01T17:00:00+07:00"), now: new Date("2026-12-01T17:10:00+07:00"), payeeName: "นายอัคระพงษ์ มะสะพันธ์", promptpayId: "0641202717" };

describe("evaluateSlip", () => {
  it("approves a matching slip", () => expect(evaluateSlip(base, o).decision).toBe("approve"));
  it("holds a wrong amount", () => expect(evaluateSlip({ ...base, amount: 2.9 }, o).decision).toBe("review"));
  it("holds a different receiver", () => expect(evaluateSlip({ ...base, receiver_name: "นาย สมชาย ใจดี", receiver_account: "xxx-xxx-9999" }, o).decision).toBe("review"));
  it("holds a slip dated before the order", () => expect(evaluateSlip({ ...base, paid_at: "2026-11-30T10:00:00+07:00" }, o).decision).toBe("review"));
  it("holds suspected edits", () => expect(evaluateSlip({ ...base, tamper_suspected: true }, o).decision).toBe("review"));
  it("rejects non-slip images", () => expect(evaluateSlip({ ...base, is_slip: false }, o).decision).toBe("reject"));
});
