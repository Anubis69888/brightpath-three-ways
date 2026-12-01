import { generateChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import type { SolutionResult } from "./types";
import { compactInstructions, normalizeCompactResult, type AnswerFormat } from "./answer-formats";

type Msg = { role: "system" | "user"; content: string };

// Rough list prices (USD per 1M tokens) for cost monitoring only.
const PRICES: Record<string, [number, number]> = {
  "google/gemini-3.1-flash-lite": [0.1, 0.4],
  "openai/gpt-6-luna": [0.05, 0.4],
  "google/gemini-3.8-flash": [0.3, 2.5],
  "openai/gpt-6.1-sol": [2.5, 15],
};

async function callModel(model: string, messages: Msg[]) {
  switch (model) {
    case "openai/gpt-6-luna":
      return generateChatCompletion({ model: "openai/gpt-6-luna", messages, response_format: { type: "json_object" } });
    case "google/gemini-3.8-flash":
      return generateChatCompletion({ model: "google/gemini-3.8-flash", messages, response_format: { type: "json_object" } });
    case "openai/gpt-6.1-sol":
      return generateChatCompletion({ model: "openai/gpt-6.1-sol", messages, response_format: { type: "json_object" } });
    default:
      return generateChatCompletion({ model: "google/gemini-3.1-flash-lite", messages, response_format: { type: "json_object" } });
  }
}

const FORMAT = `
ตอบกลับเป็น JSON เท่านั้น ตามรูปแบบนี้:
{
  "title": "หัวข้อสั้น ๆ ของปัญหา (ไม่เกิน 40 ตัวอักษร)",
  "summary": "สรุปสถานการณ์ 1-2 ประโยค",
  "options": [
    {"level":"save","label":"ประหยัด / ยอมความ","headline":"สิ่งที่ควรทำในประโยคเดียว","reasoning":"เหตุผลสั้น ๆ","script":"ข้อความสำเร็จรูปที่ก๊อปไปพิมพ์/พูดได้ทันที","steps":["ขั้นที่ 1","ขั้นที่ 2"]},
    {"level":"balanced","label":"สมดุล","headline":"...","reasoning":"...","script":"...","steps":["..."]},
    {"level":"bold","label":"เด็ดขาด / เร็ว","headline":"...","reasoning":"...","script":"...","steps":["..."]}
  ],
  "highlights": [{"label":"หัวข้อ","value":"ค่าหรือคะแนน","note":"หมายเหตุ"}],
  "backup": "แผนสำรองถ้าทุกทางไม่ได้ผล 1 ประโยค"
}
ต้องมี options ครบ 3 ระดับเสมอ highlights ใส่ได้ 0-4 รายการ`;

export function buildMessages(opts: {
  systemPrompt: string;
  tone: string;
  lifestyle: string[];
  deep: boolean;
  userText: string;
  answerFormat?: AnswerFormat;
}): Msg[] {
  const toneText =
    opts.tone === "direct" ? "ตรงไปตรงมา กระชับ ไม่อ้อม" : opts.tone === "playful" ? "ขี้เล่น เป็นกันเอง มีอีโมจิเล็กน้อย" : "ใจดี อ่อนโยน ให้กำลังใจ";
  const persona = opts.lifestyle.length ? `ผู้ใช้เป็นคนแบบ: ${opts.lifestyle.join(", ")}` : "";
  const depth = opts.deep
    ? "ให้รายละเอียดเชิงลึก ขั้นตอนอย่างน้อย 3-5 ขั้นต่อทางเลือก วิเคราะห์ความเสี่ยงใน highlights"
    : "ตอบแบบสรุปสั้นมาก ขั้นตอนไม่เกิน 2 ขั้นต่อทางเลือก";
  return [
    { role: "system", content: `${opts.systemPrompt}\nโทนการตอบ: ${toneText}\n${persona}\n${opts.answerFormat && opts.answerFormat !== "standard" ? compactInstructions(opts.answerFormat) : `${depth}\n${FORMAT}`}` },
    { role: "user", content: opts.userText },
  ];
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export function normalizeResult(raw: unknown): SolutionResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const levels = ["save", "balanced", "bold"] as const;
  const labels = ["ประหยัด / ยอมความ", "สมดุล", "เด็ดขาด / เร็ว"];
  const opts = Array.isArray(r["options"]) ? (r["options"] as Record<string, unknown>[]) : [];
  if (opts.length === 0) return null;
  const options = levels.map((level, i) => {
    const o = opts.find((x) => x && x["level"] === level) ?? opts[i] ?? {};
    return {
      level,
      label: str(o["label"], labels[i]),
      headline: str(o["headline"]),
      reasoning: str(o["reasoning"]),
      script: str(o["script"]),
      steps: Array.isArray(o["steps"]) ? (o["steps"] as unknown[]).map((s) => str(s)).filter(Boolean).slice(0, 6) : [],
    };
  });
  const highlights = Array.isArray(r["highlights"])
    ? (r["highlights"] as Record<string, unknown>[]).slice(0, 4).map((h) => ({
        label: str(h?.["label"]),
        value: str(h?.["value"]),
        note: str(h?.["note"]),
      }))
    : [];
  return {
    title: str(r["title"], "ทางออกของคุณ").slice(0, 80),
    summary: str(r["summary"]),
    options,
    highlights,
    backup: str(r["backup"]),
  };
}

export async function runAI(model: string, messages: Msg[], answerFormat: AnswerFormat = "standard") {
  try {
    const res = await callModel(model, messages);
    const content = res.choices?.[0]?.message?.content;
    const text = typeof content === "string" ? content : "";
    const jsonText = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      const m = jsonText.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : null;
    }
    const result = answerFormat === "standard" ? normalizeResult(parsed) : normalizeCompactResult(parsed, answerFormat);
    const usage = res.usage;
    const tin = usage?.prompt_tokens ?? 0;
    const tout = usage?.completion_tokens ?? 0;
    const price = PRICES[model] ?? [1, 4];
    const cost = (tin * price[0] + tout * price[1]) / 1_000_000;
    return { result, tokensIn: tin, tokensOut: tout, costUsd: cost, error: result ? null : "parse" };
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("AI gateway error", e.code, e.httpStatus, e.message);
      return { result: null, tokensIn: 0, tokensOut: 0, costUsd: 0, error: e.code === "rate_limited" ? "rate" : "gateway" };
    }
    console.error("AI error", e);
    return { result: null, tokensIn: 0, tokensOut: 0, costUsd: 0, error: "unknown" };
  }
}

/** Suggest short condition chips for a problem. Returns [] on any failure. */
export async function suggestConditionTags(problem: string): Promise<string[]> {
  try {
    const res = await generateChatCompletion({
      model: "google/gemini-3.1-flash-lite",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: 'คุณช่วยผู้ใช้ระบุเงื่อนไขสำคัญของปัญหา ตอบเป็น JSON {"tags":["..."]} มี 6 ข้อ แต่ละข้อเป็นภาษาไทยสั้น ๆ ไม่เกิน 20 ตัวอักษร เป็นสิ่งที่ผู้ใช้อาจให้ความสำคัญ เช่น ข้อจำกัด ความกังวล หรือเป้าหมาย ตรงกับเรื่องที่เล่า ห้ามมีอีโมจิ' },
        { role: "user", content: problem },
      ],
    });
    const content = res.choices?.[0]?.message?.content;
    const text = (typeof content === "string" ? content : "").replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}") as { tags?: unknown };
    if (!Array.isArray(parsed.tags)) return [];
    return [...new Set(parsed.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter((t) => t && t.length <= 30))].slice(0, 6);
  } catch (e) {
    console.error("suggest tags failed", e);
    return [];
  }
}
