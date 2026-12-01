const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

async function signingKey(secret: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signGuestIdentity(id: string, secret: string, now: number): Promise<string> {
  const payload = `${id}.${Math.floor(now / 1000)}`;
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await signingKey(secret), new TextEncoder().encode(payload)));
  return `${payload}.${Array.from(signature, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export async function verifyGuestIdentity(token: string, secret: string, now: number): Promise<string | null> {
  const match = /^([a-f0-9-]{36})\.(\d+)\.([a-f0-9]{64})$/.exec(token);
  if (!match?.[1] || !match[2] || !match[3]) return null;
  const issued = Number(match[2]);
  const age = Math.floor(now / 1000) - issued;
  if (age < 0 || age >= MAX_AGE_SECONDS) return null;
  const bytes = new Uint8Array(match[3].match(/.{2}/g)?.map((s) => parseInt(s, 16)) ?? []);
  const valid = await crypto.subtle.verify("HMAC", await signingKey(secret), bytes, new TextEncoder().encode(`${match[1]}.${match[2]}`));
  return valid ? match[1] : null;
}

export const GUEST_COOKIE_MAX_AGE = MAX_AGE_SECONDS;