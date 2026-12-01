import type { SlipRead } from "./slip-rules";

const PROMPT = `You verify Thai bank transfer slips (PromptPay). Read the image and reply JSON only:
{"is_slip":bool,"amount":number|null,"receiver_name":string|null,"receiver_account":string|null,"transaction_ref":string|null,"paid_at":"ISO8601 with +07:00"|null,"tamper_suspected":bool,"confidence":0..1}
- receiver = the money RECEIVER (ผู้รับ / To), not the sender. receiver_account: the phone/ID/account shown for the receiver, keep x masks.
- transaction_ref: เลขที่รายการ / รหัสอ้างอิง / Ref no. exactly as printed, no spaces.
- Convert Buddhist-era years (e.g. 2569) to Gregorian. Thai months: ม.ค.=01 ... ธ.ค.=12.
- tamper_suspected true if fonts/alignment/colors look edited, numbers pasted, screenshot of edit app, or layout differs from real bank apps.
- confidence = how sure you are every field is read correctly and the slip is genuine.`;

export async function readSlip(bytes: ArrayBuffer, mime: string): Promise<SlipRead | null> {
  const key = process.env["GOOGLE_API_KEY"];
  if (!key) return null;
  const b64 = Buffer.from(bytes).toString("base64");
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: PROMPT }, { inline_data: { mime_type: mime, data: b64 } }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    }),
  });
  if (!res.ok) { console.error("slip read failed", res.status, await res.text().catch(() => "")); return null; }
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  try {
    const j = JSON.parse(body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "");
    return {
      is_slip: !!j.is_slip,
      amount: typeof j.amount === "number" ? j.amount : j.amount ? Number(String(j.amount).replace(/,/g, "")) : null,
      receiver_name: j.receiver_name ?? null,
      receiver_account: j.receiver_account ?? null,
      transaction_ref: j.transaction_ref ? String(j.transaction_ref).replace(/\s/g, "") : null,
      paid_at: j.paid_at ?? null,
      tamper_suspected: !!j.tamper_suspected,
      confidence: Number(j.confidence) || 0,
    };
  } catch { return null; }
}
