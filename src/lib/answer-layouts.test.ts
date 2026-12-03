import { describe, expect, it } from "vitest";
import { layoutFor, normalizeLayoutResult } from "./answer-layouts";

describe("answer layouts", () => {
  it("general mode gives one answer, deep and revise give 3 sections", () => {
    expect(layoutFor("free", false)).toBe("direct");
    expect(layoutFor("deep", false)).toBe("sections");
    expect(layoutFor("free", true)).toBe("sections");
  });
  it("deep result keeps all three parts", () => {
    const r = normalizeLayoutResult({ title: "t", general_answer: "a", deep_analysis: "b", summary: "c" }, "sections");
    expect(r?.sections).toEqual({ general_answer: "a", deep_analysis: "b", summary: "c" });
  });
  it("deep result without analysis is rejected", () => {
    expect(normalizeLayoutResult({ title: "t", general_answer: "a", summary: "c" }, "sections")).toBeNull();
  });
  it("deep result must include a nonempty summary", () => {
    expect(normalizeLayoutResult({ title: "t", general_answer: "a", deep_analysis: "b" }, "sections")).toBeNull();
  });
  it("keeps complete long deep analysis without truncating it", () => {
    const deep_analysis = "## หัวข้อ\n\n" + "เนื้อหาเชิงลึกครบถ้วน\n".repeat(500);
    const result = normalizeLayoutResult({ title: "t", general_answer: "a", deep_analysis, summary: "c" }, "sections");
    expect(result?.sections?.deep_analysis).toBe(deep_analysis.trim());
  });
  it("direct result needs an answer", () => {
    expect(normalizeLayoutResult({ title: "t", answer: "ok" }, "direct")?.answer).toBe("ok");
    expect(normalizeLayoutResult({ title: "t" }, "direct")).toBeNull();
  });
});
