import { describe, expect, it } from "vitest";
import { shouldRefuseAppServiceWorker } from "./pwa";

const production = { isProduction: true, isIframe: false, search: "" };

describe("PWA service worker registration guard", () => {
  it("never registers outside production", () => {
    expect(
      shouldRefuseAppServiceWorker({
        ...production,
        hostname: "chatbuddy.example",
        isProduction: false,
      }),
    ).toBe(true);
  });

  it("never registers inside an iframe", () => {
    expect(
      shouldRefuseAppServiceWorker({
        ...production,
        hostname: "chatbuddy.example",
        isIframe: true,
      }),
    ).toBe(true);
  });

  it.each([
    "id-preview--0db745fc-20c3-4e75-a566-43777ed8f73b.lovable.app",
    "preview-123--0db745fc-20c3-4e75-a566-43777ed8f73b.lovable.app",
    "project--0db745fc-20c3-4e75-a566-43777ed8f73b-dev.gpt-eng.com",
    "workspace.lovableproject.com",
    "workspace.lovableproject-dev.com",
    "test.beta.lovable.dev",
  ])("unregisters the app worker on preview host %s", (hostname) => {
    expect(shouldRefuseAppServiceWorker({ ...production, hostname })).toBe(true);
  });

  it("supports the ?sw=off kill switch", () => {
    expect(
      shouldRefuseAppServiceWorker({
        ...production,
        hostname: "chatbuddy.example",
        search: "?sw=off",
      }),
    ).toBe(true);
  });

  it("keeps published custom domains eligible for offline support", () => {
    expect(shouldRefuseAppServiceWorker({ ...production, hostname: "CHATBUDDY.EXAMPLE" })).toBe(
      false,
    );
  });
});
