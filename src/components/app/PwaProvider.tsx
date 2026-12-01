import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  PwaContext,
  type BeforeInstallPromptEvent,
  type InstallOutcome,
} from "@/lib/pwa-install";
import { registerAppServiceWorker } from "@/lib/pwa";

export function PwaProvider({ children }: { children: ReactNode }) {
  const installPrompt = useRef<BeforeInstallPromptEvent | null>(getDeferredInstallPrompt());
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isBrave, setIsBrave] = useState(false);

  useEffect(() => {
    let active = true;
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const updateInstalled = () => {
      const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
      setInstalled(displayMode.matches || iosStandalone);
    };
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      installPrompt.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onAppInstalled = () => {
      installPrompt.current = null;
      clearDeferredInstallPrompt();
      setCanInstall(false);
      setInstalled(true);
    };

    const userAgent = navigator.userAgent;
    setIsIOS(
      /iPad|iPhone|iPod/.test(userAgent) ||
        (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1),
    );
    const braveNavigator = navigator as Navigator & { brave?: { isBrave: () => Promise<boolean> } };
    if (braveNavigator.brave) {
      void braveNavigator.brave
        .isBrave()
        .then((value) => {
          if (active) setIsBrave(value);
        })
        .catch(() => setIsBrave(/Brave/i.test(userAgent)));
    } else {
      setIsBrave(/Brave/i.test(userAgent));
    }

    installPrompt.current = getDeferredInstallPrompt();
    setCanInstall(installPrompt.current !== null);
    updateInstalled();
    displayMode.addEventListener("change", updateInstalled);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    void registerAppServiceWorker();

    return () => {
      active = false;
      displayMode.removeEventListener("change", updateInstalled);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    const promptEvent = installPrompt.current;
    if (!promptEvent) return "unavailable";

    installPrompt.current = null;
    clearDeferredInstallPrompt();
    setCanInstall(false);
    await promptEvent.prompt();
    return (await promptEvent.userChoice).outcome;
  }, []);

  const value = useMemo(
    () => ({ canInstall, installed, isIOS, isBrave, install }),
    [canInstall, installed, isIOS, isBrave, install],
  );
  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
