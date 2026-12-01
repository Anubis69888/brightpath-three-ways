import type { SolutionResult } from "./types";

export const ANSWER_FORMATS = ["standard", "yes_no", "quick"] as const;
export type AnswerFormat = (typeof ANSWER_FORMATS)[number];

export function compactInstructions(format: AnswerFormat): string {
  if (format === "standard") return "";
  const task = format === "yes_no"
    ? 'ตอบคำถามตรง ๆ โดย verdict เป็น "ใช่" หรือ "ไม่" พร้อมเหตุผลสั้น ๆ หากข้อมูลไม่พอ คำถามไม่ใช่คำถามสองทาง หรือไม่ปลอดภัยที่จะฟันธง ให้ verdict เป็น "ยังสรุปไม่ได้" และบอกข้อมูลที่ต้องรู้ ห้ามเดาหรือรับรองผล'
    : "ตอบทางออกที่แนะนำเพียงหนึ่งข้อ สั้น กระชับ ไม่เกิน 3 ประโยค รวมสิ่งที่ทำได้ทันที ไม่ต้องเสนอ 3 ทางเลือก";
  return `${task}\nตอบเป็น JSON เท่านั้น: {"title":"หัวข้อสั้น ๆ","summary":"เหตุผลสั้น ๆ",${format === "yes_no" ? '"verdict":"ใช่ / ไม่ / ยังสรุปไม่ได้",' : ""}"options":[{"level":"balanced","label":"${format === "yes_no" ? "สิ่งที่แนะนำ" : "ทำแบบนี้เลย"}","headline":"คำแนะนำหนึ่งประโยค","reasoning":"","script":"ข้อความพร้อมใช้ถ้าจำเป็น หรือเว้นว่าง","steps":[]}],"highlights":[],"backup":""}\nมี options เพียง 1 ข้อ ไม่ต้องมีแผนสำรองหรือวิเคราะห์ยาว ความปลอดภัยและความถูกต้องสำคัญกว่าความสั้น`;
}

export function normalizeCompactResult(raw: unknown, format: AnswerFormat): SolutionResult | null {
  if (!raw || typeof raw !== "object" || format === "standard") return null;
  const r = raw as Record<string, unknown>;
  const read = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const summary = read(r["summary"]);
  const option: unknown = Array.isArray(r["options"]) ? r["options"][0] : null;
  if (!option || typeof option !== "object") return null;
  const o = option as Record<string, unknown>;
  const headline = read(o["headline"]);
  if (!summary || !headline) return null;
  const verdict = read(r["verdict"]);
  if (format === "yes_no" && !["ใช่", "ไม่", "ยังสรุปไม่ได้"].includes(verdict)) return null;
  return {
    title: read(r["title"]) || "คำตอบของคุณ",
    summary,
    answerFormat: format,
    ...(format === "yes_no" ? { verdict: verdict as "ใช่" | "ไม่" | "ยังสรุปไม่ได้" } : {}),
    options: [{ level: "balanced", label: format === "quick" ? "ทำแบบนี้เลย" : "สิ่งที่แนะนำ", headline, reasoning: "", script: read(o["script"]), steps: [] }],
    highlights: [],
    backup: "",
  };
}