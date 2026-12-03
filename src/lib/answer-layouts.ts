import type { SolutionResult } from "./types";

/** direct = one answer box (general mode); sections = 3-part deep answer. */
export type AnswerLayout = "direct" | "sections";

export const LAYOUT_MAX_TOKENS: Record<AnswerLayout, number> = { direct: 2048, sections: 16384 };

export function layoutFor(mode: "free" | "deep", revise: boolean): AnswerLayout {
  return mode === "deep" || revise ? "sections" : "direct";
}

export const SECTIONS_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    general_answer: { type: "STRING" },
    deep_analysis: { type: "STRING" },
    summary: { type: "STRING" },
  },
  required: ["title", "general_answer", "deep_analysis", "summary"],
} as const;

export const DIRECT_SCHEMA = {
  type: "OBJECT",
  properties: { title: { type: "STRING" }, answer: { type: "STRING" } },
  required: ["title", "answer"],
} as const;

export function layoutInstructions(layout: AnswerLayout): string {
  if (layout === "direct") {
    return `โหมดตอบทั่วไป: ตอบเป็นข้อความเดียวที่ตรงกับเจตนาคำถามทันที กระชับ ชัดเจน ไม่อารัมภบท ไม่ต้องเสนอหลายทางเลือกถ้าไม่จำเป็น
ใช้ขึ้นบรรทัดใหม่หรือ "- " สำหรับรายการได้
ตอบกลับเป็น JSON เท่านั้น: {"title":"หัวข้อสั้น ๆ ไม่เกิน 40 ตัวอักษร","answer":"คำตอบ"}`;
  }
  return `โหมดเชิงลึก: ตอบเป็น JSON เท่านั้น มีครบ 4 ช่อง:
{"title":"หัวข้อสั้น ๆ ไม่เกิน 40 ตัวอักษร",
"general_answer":"คำตอบตรงคำถาม 1 ย่อหน้า",
"deep_analysis":"เนื้อหาเจาะลึกเต็มที่ ไม่ตัดทอน แบ่งหัวข้อย่อยโดยขึ้นบรรทัดด้วย '## ชื่อหัวข้อ' และใช้ '- ' สำหรับรายการ",
"summary":"สรุปสั้น 1-2 บรรทัด หรือ bullet '- ' ไม่เกิน 3 ข้อ"}
เขียน deep_analysis ให้จบครบทุกประโยค`;
}

const read = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function normalizeLayoutResult(raw: unknown, layout: AnswerLayout): SolutionResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const title = read(r["title"]).slice(0, 80) || "คำตอบของคุณ";
  const base: SolutionResult = { title, summary: "", options: [], highlights: [], backup: "", layout };
  if (layout === "direct") {
    const answer = read(r["answer"]);
    return answer ? { ...base, summary: "", answer } : null;
  }
  const general_answer = read(r["general_answer"]);
  const deep_analysis = read(r["deep_analysis"]);
  const summary = read(r["summary"]);
  if (!general_answer || !deep_analysis || !summary) return null;
  return { ...base, summary, sections: { general_answer, deep_analysis, summary } };
}

/** Standard JSON Schema for Gateway structured output. */
export function gatewayLayoutSchema(layout: AnswerLayout): Record<string, unknown> {
  const keys = layout === "sections" ? ["title", "general_answer", "deep_analysis", "summary"] : ["title", "answer"];
  return { type: "object", properties: Object.fromEntries(keys.map((key) => [key, { type: "string" }])), required: keys, additionalProperties: false };
}
