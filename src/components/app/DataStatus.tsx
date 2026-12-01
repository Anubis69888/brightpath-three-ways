import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import mascot from "@/assets/mascot.webp";
import { Button } from "@/components/ui/button";

export function DataError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-3 py-8 text-sm text-muted-foreground">
      <p>โหลดข้อมูลไม่สำเร็จ ข้อมูลเดิมยังอยู่</p>
      <Button variant="soft" size="sm" onClick={retry}><RefreshCw className="size-4" /> ลองอีกครั้ง</Button>
    </div>
  );
}

/** A single nonblocking status for active reads on every user/admin route. */
export function DataStatus() {
  const client = useQueryClient();
  const fetching = useIsFetching();
  const cache = client.getQueryCache();
  const errors = useSyncExternalStore(
    (notify) => cache.subscribe(notify),
    () => cache.getAll().filter((q) => q.isActive() && q.state.status === "error").length,
    () => 0,
  );
  const [offline, setOffline] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (!fetching) { setShowLoading(false); return; }
    const timer = setTimeout(() => setShowLoading(true), 350);
    return () => clearTimeout(timer);
  }, [fetching]);

  if (!offline && !errors && !showLoading) return null;
  return (
    <aside role={offline || errors ? "alert" : "status"} aria-live="polite" className="fixed bottom-24 right-4 z-40 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground shadow-card lg:bottom-5">
      {offline ? <WifiOff className="size-4 shrink-0 text-destructive" /> : <img src={mascot} alt="" width={28} height={28} className="size-7 shrink-0 animate-buddy-bob" />}
      <span>{offline ? "ขาดการเชื่อมต่อ รอเชื่อมต่ออีกครั้ง" : errors ? "บางข้อมูลโหลดไม่สำเร็จ" : "บัดดี้กำลังเตรียมข้อมูล..."}</span>
      {!offline && errors > 0 && <Button size="icon" variant="ghost" className="size-8 shrink-0" aria-label="ลองโหลดข้อมูลอีกครั้ง" disabled={fetching > 0} onClick={() => void client.refetchQueries({ type: "active", predicate: (q) => q.state.status === "error" })}><RefreshCw className="size-4" /></Button>}
    </aside>
  );
}