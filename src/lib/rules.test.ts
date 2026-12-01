import { describe, expect, it } from "vitest";
import { applyDiscount, flashPrice, planCharge, settleTopUp } from "./rules";
import { crc16, promptPayPayload } from "./promptpay";

const costs = { cost_general: 1, cost_deep: 5, cost_toolkit: 10, cost_revise: 1 };

describe("credit charging", () => {
  it("summary mode is free while the daily quota lasts", () => {
    expect(planCharge({ mode: "free", signedIn: true, freeRemaining: 3, costs })).toEqual({ kind: "free" });
  });
  it("members pay the general cost (1) once the free quota is used", () => {
    expect(planCharge({ mode: "free", signedIn: true, freeRemaining: 0, costs })).toMatchObject({ kind: "credits", credits: 1 });
  });
  it("guests must sign in once the free quota is used", () => {
    expect(planCharge({ mode: "free", signedIn: false, freeRemaining: 0, costs })).toEqual({ kind: "needs_account", reason: "guest_quota" });
  });
  it("deep analysis costs 5 credits", () => {
    expect(planCharge({ mode: "deep", signedIn: true, freeRemaining: 3, costs })).toMatchObject({ kind: "credits", credits: 5 });
  });
  it("specialist toolkits cost 10 credits and need an account", () => {
    expect(planCharge({ mode: "free", tool: "starter", signedIn: true, freeRemaining: 3, costs })).toMatchObject({ credits: 10 });
    expect(planCharge({ mode: "free", tool: "starter", signedIn: false, freeRemaining: 3, costs }).kind).toBe("needs_account");
  });
});

describe("pricing", () => {
  it("baht-off codes never go below ฿1", () => {
    expect(applyDiscount(299, 50)).toEqual({ discount: 50, total: 249 });
    expect(applyDiscount(29, 100)).toEqual({ discount: 28, total: 1 });
  });
  it("flash sale takes the percentage off", () => {
    expect(flashPrice(299, 20)).toBe(239);
    expect(flashPrice(299, 0)).toBe(299);
  });
  it("top-ups repay emergency credit first", () => {
    expect(settleTopUp(100, 20)).toEqual({ repay: 20, net: 80 });
    expect(settleTopUp(100, 0)).toEqual({ repay: 0, net: 100 });
  });
});

describe("PromptPay QR", () => {
  it("uses CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("encodes a phone number and amount", () => {
    const p = promptPayPayload("081-234-5678", 299);
    expect(p).toContain("0113006681234567");
    expect(p).toContain("5406299.00");
    expect(p?.slice(-8, -4)).toBe("6304");
  });
});
