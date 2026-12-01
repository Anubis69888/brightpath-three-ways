import { createContext, useContext } from "react";

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

// Capture the browser event at module evaluation, before React hydration. Some
// browsers emit it only once and do not emit it again after the page is ready.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
  });
}

export function getDeferredInstallPrompt() {
  return deferredInstallPrompt;
}

export function clearDeferredInstallPrompt() {
  deferredInstallPrompt = null;
}

export interface PwaContextValue {
  canInstall: boolean;
  installed: boolean;
  isIOS: boolean;
  isBrave: boolean;
  install: () => Promise<InstallOutcome>;
}

export const PwaContext = createContext<PwaContextValue | null>(null);

export function usePwaInstall() {
  const context = useContext(PwaContext);
  if (!context) throw new Error("usePwaInstall must be used inside PwaProvider");
  return context;
}
