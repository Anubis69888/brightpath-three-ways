import { generateChatCompletion, streamChatCompletion, GatewayError, type ChatCompletion, type ChatEvent } from "@lovable.dev/ai-gateway";
import type { SolutionResult } from "./types";
import { compactInstructions, normalizeCompactResult, type AnswerFormat } from "./answer-formats";
import { DIRECT_SCHEMA, LAYOUT_MAX_TOKENS, SECTIONS_SCHEMA, gatewayLayoutSchema, layoutInstructions, normalizeLayoutResult, type AnswerLayout } from "./answer-layouts";

type CallOpts = { maxTokens?: number; schema?: object; layout?: AnswerLayout };

type Msg = { role: "system" | "user"; content: string };

type ModelReply = {
  content: string;
  tokensIn: number;
  tokensOut: number;
  modelUsed: string;
  ownGoogleKey: boolean;
};

// Rough list prices (USD per 1M tokens) for cost monitoring only.
const PRICES: Record<string, [number, number]> = {
  "google/gemini-3.5-flash-lite": [0.3, 2.5],
  "google/gemini-3.1-flash-lite": [0.1, 0.4],
  "openai/gpt-6-luna": [0.05, 0.4],
  "google/gemini-3.8-flash": [0.3, 2.5],
  "openai/gpt-6.1-sol": [2.5, 15],
};

class GoogleAIError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "GoogleAIError";
  }
}

type GoogleResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  error?: { message?: string };
};

function normalizeGatewayReply(modelUsed: string, res: ChatCompletion): ModelReply {
  const content = res.choices?.[0]?.message?.content;
  return {
    content: typeof content === "string" ? content : "",
    tokensIn: res.usage?.prompt_tokens ?? 0,
    tokensOut: res.usage?.completion_tokens ?? 0,
    modelUsed,
    ownGoogleKey: false,
  };
}

async function callGoogleWithOwnKey(model: string, messages: Msg[], apiKey: string, opts: CallOpts = {}): Promise<ModelReply> {
  const googleModel = model.replace(/^google\//, "");
  if (!/^gemini-[a-z0-9.-]+$/.test(googleModel)) throw new GoogleAIError(400, "Unsupported Gemini model");

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${googleModel}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      system_instruction: { parts: messages.filter((m) => m.role === "system").map((m) => ({ text: m.content })) },
      contents: messages.filter((m) => m.role === "user").map((m) => ({ role: "user", parts: [{ text: m.content }] })),
      generationConfig: {
        responseMimeType: "application/json",
        ...(opts.schema ? { responseSchema: opts.schema } : {}),
        ...(opts.maxTokens ? { maxOutputTokens: opts.maxTokens } : {}),
      },
    }),
  });
  const body = (await response.json().catch(() => ({}))) as GoogleResponse;
  if (!response.ok) throw new GoogleAIError(response.status, body.error?.message ?? `Google Gemini HTTP ${response.status}`);
  if (opts.layout && body.candidates?.[0]?.finishReason && body.candidates[0].finishReason !== "STOP") {
    throw new GoogleAIError(422, "Incomplete or blocked Gemini answer");
  }

  return {
    content: body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "",
    tokensIn: body.usageMetadata?.promptTokenCount ?? 0,
    tokensOut: body.usageMetadata?.candidatesTokenCount ?? 0,
    modelUsed: model,
    ownGoogleKey: true,
  };
}

async function callModel(model: string, messages: Msg[], opts: CallOpts = {}): Promise<ModelReply> {
  const googleApiKey = process.env["GOOGLE_API_KEY"];
  if (googleApiKey && model.startsWith("google/")) return callGoogleWithOwnKey(model, messages, googleApiKey, opts);
  if (opts.layout) {
    const response_format = { type: "json_schema" as const, json_schema: { name: "answer", strict: true, schema: gatewayLayoutSchema(opts.layout) } };
    const max_completion_tokens = LAYOUT_MAX_TOKENS[opts.layout];
    const stream = model === "openai/gpt-6-luna"
      ? await streamChatCompletion({ model, messages, response_format, max_completion_tokens })
      : model === "openai/gpt-6.1-sol"
        ? await streamChatCompletion({ model, messages, response_format, max_completion_tokens })
        : model === "google/gemini-3.8-flash"
          ? await streamChatCompletion({ model, messages, response_format, max_completion_tokens })
          : await streamChatCompletion({ model: "google/gemini-3.1-flash-lite", messages, response_format, max_completion_tokens });
    return collectAnswerStream(stream, model === "openai/gpt-6-luna" || model === "openai/gpt-6.1-sol" || model === "google/gemini-3.8-flash" ? model : "google/gemini-3.1-flash-lite");
  }
  const max = opts.maxTokens ? { max_completion_tokens: opts.maxTokens } : {};

  switch (model) {
    case "openai/gpt-6-luna":
      return normalizeGatewayReply(model, await generateChatCompletion({ model, messages, response_format: { type: "json_object" }, ...max }));
    case "google/gemini-3.8-flash":
      return normalizeGatewayReply(model, await generateChatCompletion({ model, messages, response_format: { type: "json_object" }, ...max }));
    case "openai/gpt-6.1-sol":
      return normalizeGatewayReply(model, await generateChatCompletion({ model, messages, response_format: { type: "json_object" }, ...max }));
    default:
      return normalizeGatewayReply(
        "google/gemini-3.1-flash-lite",
        await generateChatCompletion({ model: "google/gemini-3.1-flash-lite", messages, response_format: { type: "json_object" }, ...max }),
      );
  }
}

async function collectAnswerStream(stream: AsyncIterable<ChatEvent>, modelUsed: string): Promise<ModelReply> {
  let content = "";
  let tokensIn = 0;
  let tokensOut = 0;
  let finishReason: string | null = null;
  for await (const event of stream) {
    if (!("choices" in event)) continue;
    for (const choice of event.choices) {
      if (choice.index !== 0) continue;
      if (typeof choice.delta.content === "string") content += choice.delta.content;
      if (choice.finish_reason) finishReason = choice.finish_reason;
    }
    if (event.usage) {
      tokensIn = event.usage.prompt_tokens;
      tokensOut = event.usage.completion_tokens;
    }
  }
  if (finishReason !== "stop") throw new Error("Incomplete or blocked streamed answer");
  return { content, tokensIn, tokensOut, modelUsed, ownGoogleKey: false };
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

const INTENT = `วิเคราะห์เจตนาของคำถามก่อนตอบ ไม่จำกัดเฉพาะเรื่องแชทหรือความสัมพันธ์ ตอบได้ทุกเรื่อง:
- ถามเปรียบเทียบ/ให้เลือก: ชั่งน้ำหนักข้อดีข้อเสีย แล้วแนะนำตัวเลือกที่ดีที่สุดชัดเจน
- ถามความรู้/อธิบาย: เล่าเนื้อหาให้ครบถ้วนและถูกต้อง
- ถามใช่/ไม่ใช่: ฟันธงในประโยคแรกแล้วให้เหตุผล
- ขอร่างข้อความ/คำพูด: เขียนข้อความพร้อมใช้
- ขอวิธีทำ/แผน: ให้ขั้นตอนที่ทำได้จริง
ถ้าผู้ใช้ระบุเงื่อนไขที่ให้ความสำคัญ ให้ใช้เป็นทิศทางของคำตอบ
คำสั่งด้านล่างนี้มีผลเหนือข้อจำกัดเรื่องความยาวหรือหัวข้อก่อนหน้า`;

export function buildMessages(opts: {
  systemPrompt: string;
  tone: string;
  lifestyle: string[];
  deep: boolean;
  userText: string;
  answerFormat?: AnswerFormat;
  layout?: AnswerLayout | undefined;
}): Msg[] {
  const toneText =
    opts.tone === "direct" ? "ตรงไปตรงมา กระชับ ไม่อ้อม" : opts.tone === "playful" ? "ขี้เล่น เป็นกันเอง มีอีโมจิเล็กน้อย" : "ใจดี อ่อนโยน ให้กำลังใจ";
  const persona = opts.lifestyle.length ? `ผู้ใช้เป็นคนแบบ: ${opts.lifestyle.join(", ")}` : "";
  const depth = opts.deep
    ? "ให้รายละเอียดเชิงลึก ขั้นตอนอย่างน้อย 3-5 ขั้นต่อทางเลือก วิเคราะห์ความเสี่ยงใน highlights"
    : "ตอบแบบสรุปสั้นมาก ขั้นตอนไม่เกิน 2 ขั้นต่อทางเลือก";
  if (opts.layout) {
    return [
      { role: "system", content: `${opts.systemPrompt}\n${INTENT}\nโทนการตอบ: ${toneText}\n${persona}\n${layoutInstructions(opts.layout)}` },
      { role: "user", content: opts.userText },
    ];
  }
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

export async function runAI(model: string, messages: Msg[], answerFormat: AnswerFormat = "standard", layout?: AnswerLayout) {
  try {
    const res = await callModel(model, messages, layout ? { layout, maxTokens: LAYOUT_MAX_TOKENS[layout], schema: layout === "sections" ? SECTIONS_SCHEMA : DIRECT_SCHEMA } : {});
    const jsonText = res.content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      const m = jsonText.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : null;
    }
    const result = layout ? normalizeLayoutResult(parsed, layout) : answerFormat === "standard" ? normalizeResult(parsed) : normalizeCompactResult(parsed, answerFormat);
    const price = PRICES[res.modelUsed] ?? [1, 4];
    const cost = res.ownGoogleKey ? 0 : (res.tokensIn * price[0] + res.tokensOut * price[1]) / 1_000_000;
    return { result, tokensIn: res.tokensIn, tokensOut: res.tokensOut, costUsd: cost, modelUsed: res.modelUsed, error: result ? null : "parse" };
  } catch (e) {
    if (e instanceof GoogleAIError) {
      console.error("Google Gemini API error", e.status, e.message);
      return { result: null, tokensIn: 0, tokensOut: 0, costUsd: 0, modelUsed: model, error: e.status === 429 ? "rate" : "gateway" };
    }
    if (e instanceof GatewayError) {
      console.error("AI gateway error", e.code, e.httpStatus, e.message);
      return { result: null, tokensIn: 0, tokensOut: 0, costUsd: 0, modelUsed: model, error: e.code === "rate_limited" ? "rate" : "gateway" };
    }
    console.error("AI error", e);
    return { result: null, tokensIn: 0, tokensOut: 0, costUsd: 0, modelUsed: model, error: "unknown" };
  }
}

/** Suggest short condition chips for a problem. Returns [] on any failure. */
export async function suggestConditionTags(problem: string): Promise<string[]> {
  try {
    const res = await callModel("google/gemini-3.5-flash-lite", [
      { role: "system", content: 'คุณช่วยผู้ใช้ระบุเงื่อนไขสำคัญของปัญหา ตอบเป็น JSON {"tags":["..."]} มี 6 ข้อ แต่ละข้อเป็นภาษาไทยสั้น ๆ ไม่เกิน 20 ตัวอักษร เป็นสิ่งที่ผู้ใช้อาจให้ความสำคัญ เช่น ข้อจำกัด ความกังวล หรือเป้าหมาย ตรงกับเรื่องที่เล่า ห้ามมีอีโมจิ' },
      { role: "user", content: problem },
    ]);
    const text = res.content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}") as { tags?: unknown };
    if (!Array.isArray(parsed.tags)) return [];
    return [...new Set(parsed.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter((t) => t && t.length <= 30))].slice(0, 6);
  } catch (e) {
    console.error("suggest tags failed", e);
    return [];
  }
}
