// Client-safe shared shapes.
import type { SolveMode, ToolKey } from "./rules";
import type { AnswerFormat } from "./answer-formats";
import type { AnswerLayout } from "./answer-layouts";

export type OptionLevel = "save" | "balanced" | "bold";

export interface SolutionOption {
  level: OptionLevel;
  label: string;
  headline: string;
  reasoning: string;
  script: string;
  steps: string[];
}

export interface SolutionHighlight {
  label: string;
  value: string;
  note: string;
}

export interface SolutionResult {
  answerFormat?: AnswerFormat;
  layout?: AnswerLayout;
  answer?: string;
  sections?: { general_answer: string; deep_analysis: string; summary: string };
  verdict?: "ใช่" | "ไม่" | "ยังสรุปไม่ได้";
  title: string;
  summary: string;
  options: SolutionOption[];
  highlights: SolutionHighlight[];
  backup: string;
}

export interface SessionContext {
  answerFormat?: AnswerFormat;
  layout?: boolean;
  energy?: string;
  tags?: string[];
  extra?: Record<string, string>;
}

export interface SessionDTO {
  id: string;
  title: string;
  scenario: string;
  problem: string;
  context: SessionContext;
  mode: SolveMode;
  tool: ToolKey | null;
  result: SolutionResult;
  rating: "work" | "not" | null;
  saved: boolean;
  category: string;
  credits_used: number;
  created_at: string;
  local?: boolean;
}

export interface SolveInput {
  answerFormat?: AnswerFormat;
  /** true = new intent-based answers (one box / 3 sections) */
  layout?: boolean;
  problem: string;
  scenario: string;
  energy?: string;
  tags?: string[];
  mode: SolveMode;
  tool?: ToolKey;
  extra?: Record<string, string>;
  reviseOf?: { title: string; summary: string; request: string };
  deviceId: string;
}

export type SolveResponse =
  | { ok: true; session: SessionDTO; freeRemaining: number | null; balance: number | null; charged: number }
  | {
      ok: false;
      error: "needs_account" | "insufficient" | "banned" | "ai_failed" | "invalid" | "rate_limited";
      message: string;
      need?: number;
      balance?: number;
    };

export const SCENARIOS: Record<string, { label: string; emoji: string; category: string; hint: string }> = {
  chat: { label: "แชทเครียด ไม่รู้จะตอบไง", emoji: "💬", category: "ความสัมพันธ์", hint: "เช่น แฟนทักมาว่า 'ไม่ต้องมาก็ได้' ควรตอบยังไงดี" },
  choice: { label: "เลือกผิด ชีวิตเปลี่ยน", emoji: "🤔", category: "การตัดสินใจ", hint: "เช่น ควรย้ายงานใหม่ หรืออยู่ที่เดิมต่อ" },
  start: { label: "เริ่มงานไม่ได้ ใจไม่ไป", emoji: "😩", category: "งาน", hint: "เช่น ต้องทำสไลด์นำเสนอ แต่ไม่อยากเริ่มเลย" },
  schedule: { label: "ตารางพังหมดแล้ว", emoji: "🗓️", category: "งาน", hint: "เช่น งานซ้อน 3 อย่างวันนี้ ประชุมเลื่อน ทำไงดี" },
  money: { label: "เงินช็อต ต้องตัดสินใจ", emoji: "💸", category: "การเงิน", hint: "เช่น ควรผ่อนของชิ้นนี้ไหม เดือนนี้เหลือ 3,000" },
  custom: { label: "เรื่องอื่น ๆ", emoji: "✨", category: "ทั่วไป", hint: "เล่าเรื่องที่กวนใจสั้น ๆ" },
  chat_sim: { label: "จำลองแชทและความขัดแย้ง", emoji: "🗨️", category: "ความสัมพันธ์", hint: "" },
  tie_breaker: { label: "ตัดสินใจเด็ดขาด", emoji: "⚖️", category: "การตัดสินใจ", hint: "" },
  starter: { label: "เริ่มงานใน 3 นาที", emoji: "⏱️", category: "งาน", hint: "" },
};

export const AI_MODELS: { id: string; label: string; tier: "eco" | "pro" }[] = [
  { id: "google/gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (คีย์ Google ฟรี)", tier: "eco" },
  { id: "google/gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite (ประหยัด)", tier: "eco" },
  { id: "openai/gpt-6-luna", label: "GPT-6 Luna (ประหยัด)", tier: "eco" },
  { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash (สมดุล)", tier: "pro" },
  { id: "openai/gpt-6.1-sol", label: "GPT-6.1 Sol (ขั้นสูง)", tier: "pro" },
];
