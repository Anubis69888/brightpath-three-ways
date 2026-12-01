import { describe, expect, it } from "vitest";
import { normalizeCompactResult } from "./answer-formats";

const response = { title: "ตัดสินใจ", summary: "พักก่อนแล้วค่อยทำต่อ", options: [{ headline: "พัก 5 นาที", script: "" }, { headline: "ทางเลือกอื่น" }] };

describe("compact answers", () => {
  it.each(["ใช่", "ไม่"])("yes/no accepts and preserves %s with only one recommendation", (verdict) => {
    const result = normalizeCompactResult({ ...response, verdict }, "yes_no");
    expect(result?.verdict).toBe(verdict);
    expect(result?.options).toHaveLength(1);
    expect(result?.answerFormat).toBe("yes_no");
  });
  it("does not force a yes/no when there is insufficient information", () => {
    expect(normalizeCompactResult({ ...response, verdict: "ยังสรุปไม่ได้" }, "yes_no")?.verdict).toBe("ยังสรุปไม่ได้");
    expect(normalizeCompactResult({ ...response, verdict: "แน่นอน 100%" }, "yes_no")).toBeNull();
  });
  it("quick answers return one immediate action without expanded alternatives", () => {
    const result = normalizeCompactResult(response, "quick");
    expect(result?.options).toEqual([{ level: "balanced", label: "ทำแบบนี้เลย", headline: "พัก 5 นาที", reasoning: "", script: "", steps: [] }]);
    expect(result?.answerFormat).toBe("quick");
    expect(result?.highlights).toEqual([]);
  });
  it("rejects empty answers instead of displaying a false success", () => {
    expect(normalizeCompactResult({ summary: "", options: [] }, "quick")).toBeNull();
  });
});