import { useSyncExternalStore } from "react";
import type { SessionDTO } from "./types";

const DEVICE_KEY = "cb_device_id";
const SESSIONS_KEY = "cb_guest_sessions";
const EVENT = "cb-guest-change";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "server-device";
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

let cache: { raw: string | null; list: SessionDTO[] } = { raw: null, list: [] };
const EMPTY: SessionDTO[] = [];

function read(): SessionDTO[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(SESSIONS_KEY);
  if (raw === cache.raw) return cache.list;
  let list: SessionDTO[] = [];
  try {
    list = raw ? (JSON.parse(raw) as SessionDTO[]) : [];
  } catch {
    list = [];
  }
  cache = { raw, list };
  return list;
}

function write(list: SessionDTO[]) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(list.slice(0, 50)));
  window.dispatchEvent(new Event(EVENT));
}

export const guestStore = {
  list: read,
  get: (id: string) => read().find((s) => s.id === id) ?? null,
  add: (s: SessionDTO) => write([s, ...read().filter((x) => x.id !== s.id)]),
  update: (id: string, patch: Partial<SessionDTO>) => write(read().map((s) => (s.id === id ? { ...s, ...patch } : s))),
  remove: (id: string) => write(read().filter((s) => s.id !== id)),
  clear: () => write([]),
};

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useGuestSessions(): SessionDTO[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

// Request waiting on a top-up ("กลับไปทำรายการค้างต่อ")
const PENDING_KEY = "cb_pending_request";
export const pendingRequest = {
  set: (v: unknown) => sessionStorage.setItem(PENDING_KEY, JSON.stringify(v)),
  get: <T,>(): T | null => {
    if (typeof window === "undefined") return null;
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  },
  clear: () => sessionStorage.removeItem(PENDING_KEY),
};
