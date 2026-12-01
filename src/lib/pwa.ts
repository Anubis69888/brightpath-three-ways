const APP_SERVICE_WORKER_PATH = "/sw.js";
const DELEGATED_PREVIEW_HOST = "id-preview--0db745fc-20c3-4e75-a566-43777ed8f73b.lovable.app";
const LOVABLE_HOSTING_DOMAINS = ["lovable.app", "gpt-eng.com", "gptengineer.run"] as const;

export interface PwaEnvironment {
  hostname: string;
  isIframe: boolean;
  isProduction: boolean;
  search: string;
}

export function shouldRefuseAppServiceWorker({
  hostname,
  isIframe,
  isProduction,
  search,
}: PwaEnvironment) {
  const normalizedHost = hostname.toLowerCase();
  const firstLabel = normalizedHost.split(".")[0] ?? "";
  const isLovableHosting = LOVABLE_HOSTING_DOMAINS.some((domain) =>
    normalizedHost.endsWith(`.${domain}`),
  );
  const isPreview =
    isLovableHosting && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(firstLabel);
  const isProjectDev = isLovableHosting && /^project--[a-z0-9-]+-dev$/.test(firstLabel);
  const isLovableProject =
    normalizedHost === "lovableproject.com" ||
    normalizedHost.endsWith(".lovableproject.com") ||
    normalizedHost === "lovableproject-dev.com" ||
    normalizedHost.endsWith(".lovableproject-dev.com");
  const isBeta =
    normalizedHost === "beta.lovable.dev" || normalizedHost.endsWith(".beta.lovable.dev");

  return (
    !isProduction ||
    isIframe ||
    normalizedHost === DELEGATED_PREVIEW_HOST ||
    isPreview ||
    isProjectDev ||
    isLovableProject ||
    isBeta ||
    new URLSearchParams(search).get("sw") === "off"
  );
}

function isAppServiceWorker(registration: ServiceWorkerRegistration) {
  const scripts = [registration.active, registration.waiting, registration.installing];
  return scripts.some(
    (script) => script && new URL(script.scriptURL).pathname === APP_SERVICE_WORKER_PATH,
  );
}

async function unregisterAppServiceWorkers() {
  if (typeof navigator.serviceWorker.getRegistrations !== "function") return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(
      registrations.filter(isAppServiceWorker).map((registration) => registration.unregister()),
    );
  } catch {
    // An unavailable ServiceWorkerContainer must not prevent the app from starting.
  }
}

export async function registerAppServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const refused = shouldRefuseAppServiceWorker({
    hostname: window.location.hostname,
    isIframe: window.self !== window.top,
    isProduction: import.meta.env.PROD,
    search: window.location.search,
  });

  if (refused) {
    await unregisterAppServiceWorkers();
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register(APP_SERVICE_WORKER_PATH, {
      scope: "/",
    });
    await registration.update();

    if (!("caches" in window)) return;

    // NetworkFirst creates this runtime cache. Seed the current page so the first
    // controlled visit is available offline without caching /~oauth callbacks.
    if (window.location.pathname.startsWith("/~oauth")) return;
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!(await cache.match(window.location.pathname))) {
      await cache.add(window.location.pathname);
    }
  } catch (error) {
    console.error("ChatBuddy offline setup failed", error);
  }
}
