import { afterEach, describe, expect, it, vi } from "vitest";
import { runAI } from "./ai.server";

const answer = {
  title: "เริ่มจากงานสำคัญ",
  summary: "เลือกงานที่สำคัญที่สุดก่อน",
  options: ["save", "balanced", "bold"].map((level) => ({
    level,
    label: level,
    headline: "เลือกงานหนึ่งอย่าง",
    reasoning: "ช่วยลดภาระ",
    script: "ฉันจะเริ่มจากงานนี้ก่อน",
    steps: ["จดงาน", "เลือกงานแรก"],
  })),
  highlights: [],
  backup: "พักสั้น ๆ แล้วลองใหม่",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Google AI Studio integration", () => {
  it("uses the three-part schema and 16384 output tokens for deep answers", async () => {
    vi.stubEnv("GOOGLE_API_KEY", "test-google-key");
    const sections = { title: "ดอกเบี้ย", general_answer: "คำตอบ", deep_analysis: "## วิธีคิด\nรายละเอียดครบ", summary: "สรุป" };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(sections) }] } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const result = await runAI("google/gemini-3.5-flash-lite", [{ role: "user", content: "อธิบายดอกเบี้ยทบต้น" }], "standard", "sections");
    expect(result.result?.sections).toEqual({ general_answer: sections.general_answer, deep_analysis: sections.deep_analysis, summary: sections.summary });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { generationConfig: { maxOutputTokens: number; responseSchema: { required: string[] } } };
    expect(body.generationConfig.maxOutputTokens).toBe(16384);
    expect(body.generationConfig.responseSchema.required).toEqual(["title", "general_answer", "deep_analysis", "summary"]);
  });

  it("returns only one direct answer for general questions", async () => {
    vi.stubEnv("GOOGLE_API_KEY", "test-google-key");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ title: "คำตอบ", answer: "เลือก A เพราะคุ้มค่ากว่า" }) }] } }] }))));
    const result = await runAI("google/gemini-3.5-flash-lite", [{ role: "user", content: "A หรือ B" }], "standard", "direct");
    expect(result.result?.answer).toBe("เลือก A เพราะคุ้มค่ากว่า");
    expect(result.result?.options).toEqual([]);
  });

  it("does not accept a truncated deep answer even when its JSON parses", async () => {
    vi.stubEnv("GOOGLE_API_KEY", "test-google-key");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: JSON.stringify({ title: "t", general_answer: "a", deep_analysis: "b", summary: "c" }) }] } }] }))));
    const result = await runAI("google/gemini-3.5-flash-lite", [{ role: "user", content: "อธิบาย" }], "standard", "sections");
    expect(result.result).toBeNull();
  });

  it("uses the free Gemini 3.5 Flash-Lite model with the configured Google key", async () => {
    vi.stubEnv("GOOGLE_API_KEY", "test-google-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }],
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 80 },
      }), { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await runAI("google/gemini-3.5-flash-lite", [
      { role: "system", content: "ตอบเป็น JSON" },
      { role: "user", content: "ช่วยจัดลำดับงาน" },
    ]);

    expect(result.error).toBeNull();
    expect(result.result?.title).toBe("เริ่มจากงานสำคัญ");
    expect(result.modelUsed).toBe("google/gemini-3.5-flash-lite");
    expect(result.costUsd).toBe(0);
    expect(result.tokensIn).toBe(120);
    expect(result.tokensOut).toBe(80);

    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    expect(String(call?.[0])).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(new Headers(call?.[1]?.headers).get("x-goog-api-key")).toBe("test-google-key");
    const body = JSON.parse(String(call?.[1]?.body)) as { generationConfig?: { responseMimeType?: string } };
    expect(body.generationConfig?.responseMimeType).toBe("application/json");
  });
});
