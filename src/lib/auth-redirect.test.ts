import { beforeEach, describe, expect, it } from "vitest";
import { consumeAuthRedirect, rememberAuthRedirect, safeAuthPath } from "./auth-redirect";

describe("authentication return destination", () => {
  beforeEach(() => sessionStorage.clear());

  it("keeps an internal destination and consumes it once", () => {
    rememberAuthRedirect("/admin/users");
    expect(consumeAuthRedirect()).toBe("/admin/users");
    expect(consumeAuthRedirect()).toBe("/home");
  });

  it.each([undefined, "", "//evil.example", "https://evil.example"])("falls back safely for %s", (value) => {
    expect(safeAuthPath(value)).toBe("/home");
  });

  it("defaults a missing OAuth destination to home", () => {
    rememberAuthRedirect(undefined);
    expect(consumeAuthRedirect()).toBe("/home");
  });
});
