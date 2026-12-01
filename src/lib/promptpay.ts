// PromptPay (Thai QR) payload builder — EMVCo merchant-presented format.

function field(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF). */
export function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function normalizePromptPayId(raw: string): { type: "phone" | "tax" | "ewallet"; value: string } | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) {
    return { type: "phone", value: ("0066" + digits.slice(1)).padStart(13, "0") };
  }
  if (digits.length === 13) return { type: "tax", value: digits };
  if (digits.length === 15) return { type: "ewallet", value: digits };
  return null;
}

export function promptPayPayload(id: string, amount?: number): string | null {
  const target = normalizePromptPayId(id);
  if (!target) return null;
  const sub = target.type === "phone" ? "01" : target.type === "tax" ? "02" : "03";
  const merchant = field("00", "A000000677010111") + field(sub, target.value);
  let payload =
    field("00", "01") +
    field("01", amount ? "12" : "11") +
    field("29", merchant) +
    field("53", "764") +
    (amount ? field("54", amount.toFixed(2)) : "") +
    field("58", "TH") +
    "6304";
  payload += crc16(payload);
  return payload;
}
