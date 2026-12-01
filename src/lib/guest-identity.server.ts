import { getCookie, getRequest, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { GUEST_COOKIE_MAX_AGE, signGuestIdentity, verifyGuestIdentity } from "./guest-identity";

export async function getGuestIdentity(): Promise<string> {
  const secret = process.env["GUEST_SESSION_SECRET"];
  if (!secret) throw new Error("Guest session configuration unavailable");
  setResponseHeader("cache-control", "no-store");
  const existing = getCookie("cb_guest_session");
  const now = Date.now();
  if (existing) {
    const id = await verifyGuestIdentity(existing, secret, now);
    if (id) return id;
  }
  const id = crypto.randomUUID();
  const secure = new URL(getRequest().url).protocol === "https:";
  setCookie("cb_guest_session", await signGuestIdentity(id, secret, now), {
    httpOnly: true, secure, sameSite: secure ? "none" : "lax", path: "/", maxAge: GUEST_COOKIE_MAX_AGE,
  });
  return id;
}