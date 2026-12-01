import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDeferredInstallPrompt, usePwaInstall, type InstallOutcome } from "@/lib/pwa-install";
import { PwaProvider } from "./PwaProvider";

function InstallConsumer({ onOutcome }: { onOutcome: (outcome: InstallOutcome) => void }) {
  const { canInstall, install } = usePwaInstall();
  return (
    <button
      aria-label="install"
      disabled={!canInstall}
      onClick={() => void install().then(onOutcome)}
    >
      install
    </button>
  );
}

function createInstallEvent() {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = new Event("beforeinstallprompt", { cancelable: true });
  Object.defineProperties(event, {
    prompt: { value: prompt },
    userChoice: { value: Promise.resolve({ outcome: "accepted", platform: "web" }) },
  });
  return { event, prompt };
}

describe("PWA install prompt", () => {
  beforeEach(clearDeferredInstallPrompt);
  afterEach(clearDeferredInstallPrompt);

  it("uses the browser's deferred install prompt when the button is clicked", async () => {
    const onOutcome = vi.fn();
    const { event, prompt } = createInstallEvent();

    render(
      <PwaProvider>
        <InstallConsumer onOutcome={onOutcome} />
      </PwaProvider>,
    );
    const button = screen.getByRole("button", { name: "install" });
    expect(button).toBeDisabled();

    act(() => window.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(button).toBeEnabled();

    fireEvent.click(button);
    await waitFor(() => expect(onOutcome).toHaveBeenCalledWith("accepted"));
    expect(prompt).toHaveBeenCalledOnce();
  });

  it("keeps an install prompt that arrived before the provider mounted", async () => {
    const onOutcome = vi.fn();
    const { event, prompt } = createInstallEvent();
    window.dispatchEvent(event);

    render(
      <PwaProvider>
        <InstallConsumer onOutcome={onOutcome} />
      </PwaProvider>,
    );
    const button = screen.getByRole("button", { name: "install" });
    expect(button).toBeEnabled();

    fireEvent.click(button);
    await waitFor(() => expect(onOutcome).toHaveBeenCalledWith("accepted"));
    expect(prompt).toHaveBeenCalledOnce();
  });
});
