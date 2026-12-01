import { describe, expect, it } from "vitest";
import { GUEST_COOKIE_MAX_AGE, signGuestIdentity, verifyGuestIdentity } from "./guest-identity";

const id = "aabbccdd-1234-4567-8901-aabbccddeeff";
const other = "ffeeddcc-1234-4567-8901-ffeeddccbbaa";
const secret = "test-only-guest-signing-key-not-used-by-the-app";
const now = 1_800_000_000_000;

describe("server-issued guest ownership", () => {
  it("reads the identity issued by the server", async () => {
    expect(await verifyGuestIdentity(await signGuestIdentity(id, secret, now), secret, now + 1000)).toBe(id);
  });
  it("rejects a caller replacing the guest identity", async () => {
    const token = await signGuestIdentity(id, secret, now);
    expect(await verifyGuestIdentity(token.replace(id, other), secret, now)).toBeNull();
  });
  it("rejects an unsigned client device id", async () => {
    expect(await verifyGuestIdentity(id, secret, now)).toBeNull();
  });
  it("rejects expired identities", async () => {
    expect(await verifyGuestIdentity(await signGuestIdentity(id, secret, now), secret, now + GUEST_COOKIE_MAX_AGE * 1000)).toBeNull();
  });
});