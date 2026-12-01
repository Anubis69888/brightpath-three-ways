export type Topic = { key: string; label: string; words: string[]; tags: string[] };

export const DEFAULT_TAGS = ["งบจำกัด", "ไม่อยากมีปัญหา", "เน้นความเร็ว", "ต้องดูมืออาชีพ", "รักษาความสัมพันธ์", "ไม่อยากเสียหน้า"];

export const TOPICS: Topic[] = [
  { key: "love", label: "ความรัก", words: ["แฟน", "รัก", "คนคุย", "เดท", "แอบชอบ", "บอกเลิก", "เลิก", "นอกใจ", "หึง", "จีบ", "สามี", "ภรรยา"],
    tags: ["อยากคืนดี", "ไม่อยากทะเลาะ", "อยากรู้ใจเขา", "ต้องการพื้นที่ส่วนตัว", "ไม่อยากเสียใจซ้ำ", "อยากพูดตรง ๆ"] },
  { key: "work", label: "งาน", words: ["งาน", "หัวหน้า", "บอส", "เจ้านาย", "เพื่อนร่วมงาน", "ลูกค้า", "ออฟฟิศ", "ลาออก", "ประชุม", "เดดไลน์", "โปรเจกต์", "เงินเดือน", "สัมภาษณ์"],
    tags: ["ไม่อยากมีปัญหากับหัวหน้า", "ต้องดูมืออาชีพ", "เดดไลน์ใกล้", "รักษางานไว้", "อยากได้เครดิต", "ปฏิเสธอย่างสุภาพ"] },
  { key: "money", label: "เงิน", words: ["เงิน", "หนี้", "ยืม", "ผ่อน", "บัตรเครดิต", "เก็บเงิน", "ลงทุน", "ค่าใช้จ่าย", "งบ", "จ่าย"],
    tags: ["งบจำกัด", "ไม่อยากเป็นหนี้เพิ่ม", "อยากได้เงินคืน", "ไม่อยากเสียเพื่อน", "ต้องการแผนระยะยาว", "ทวงแบบไม่เสียมารยาท"] },
  { key: "family", label: "ครอบครัว", words: ["พ่อ", "แม่", "ครอบครัว", "พี่", "น้อง", "ญาติ", "ลูก", "ที่บ้าน", "ยาย", "ตา", "ปู่", "ย่า"],
    tags: ["ไม่อยากให้ที่บ้านเสียใจ", "อยากให้เข้าใจกัน", "รักษาความสัมพันธ์", "ต้องการอิสระ", "พูดอย่างนุ่มนวล", "หาจุดกึ่งกลาง"] },
  { key: "friend", label: "เพื่อน", words: ["เพื่อน", "แก๊ง", "กลุ่ม", "ปาร์ตี้", "นัด", "ชวน"],
    tags: ["ไม่อยากเสียเพื่อน", "ปฏิเสธไม่เสียมิตร", "ไม่อยากเสียหน้า", "อยากตั้งขอบเขต", "ไม่อยากดราม่า", "พูดตรงแต่ใจดี"] },
  { key: "study", label: "การเรียน", words: ["เรียน", "สอบ", "การบ้าน", "อาจารย์", "ครู", "มหาลัย", "โรงเรียน", "รายงาน", "เกรด", "คณะ"],
    tags: ["เวลาอ่านน้อย", "อยากได้เกรดดี", "ไม่อยากมีปัญหากับอาจารย์", "ทำงานกลุ่ม", "จัดตารางเวลา", "ลดความเครียด"] },
  { key: "health", label: "สุขภาพใจและกาย", words: ["เครียด", "นอนไม่หลับ", "เหนื่อย", "ป่วย", "เศร้า", "กังวล", "ลดน้ำหนัก", "ออกกำลัง", "หมดไฟ"],
    tags: ["อยากพักจริง ๆ", "ทำได้ทุกวัน", "ไม่ต้องใช้เงินเยอะ", "ค่อยเป็นค่อยไป", "อยากมีคนรับฟัง", "เห็นผลเร็ว"] },
  { key: "decide", label: "การตัดสินใจ", words: ["ซื้อ", "เลือก", "ดีไหม", "ควร", "หรือ", "ตัดสินใจ", "ย้าย"],
    tags: ["งบจำกัด", "คุ้มค่าที่สุด", "ไม่อยากเสียใจทีหลัง", "เน้นความเร็ว", "ความเสี่ยงต่ำ", "ใช้ได้นาน"] },
];

/** Returns the topic whose keywords appear most in the text, or null. */
export function detectTopic(text: string): Topic | null {
  const t = text.toLowerCase();
  let best: Topic | null = null;
  let bestScore = 0;
  for (const topic of TOPICS) {
    const score = topic.words.reduce((n, w) => n + (t.includes(w) ? w.length : 0), 0);
    if (score > bestScore) { best = topic; bestScore = score; }
  }
  return best;
}

const SCENARIO_TOPIC: Record<string, string> = {
  chat: "love", chat_sim: "love", choice: "decide", tie_breaker: "decide",
  start: "work", schedule: "work", starter: "work", money: "money",
};

/** Typed text wins; otherwise the chosen scenario's topic; otherwise null. */
export function topicFor(text: string, scenario?: string): Topic | null {
  return detectTopic(text) ?? TOPICS.find((t) => t.key === SCENARIO_TOPIC[scenario ?? ""]) ?? null;
}

/** Tags to show: topic tags (or defaults), plus any already-selected tags kept visible. */
export function tagsFor(text: string, selected: string[], scenario?: string): string[] {
  const base = topicFor(text, scenario)?.tags ?? DEFAULT_TAGS;
  return [...selected.filter((s) => !base.includes(s)), ...base];
}
