import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThinkingOverlay, useSolve } from "@/components/app/useSolve";
import { pendingRequest } from "@/lib/guest";
import type { SolveInput } from "@/lib/types";

/** Resume the exact saved request, including toolkit and revision options. */
export function ResumePendingButton() {
  const [ready, setReady] = useState(false);
  const { run, busy, dialog } = useSolve();

  useEffect(() => setReady(!!pendingRequest.get()), []);
  if (!ready) return null;

  async function resume() {
    const input = pendingRequest.get<Omit<SolveInput, "deviceId">>();
    if (!input) {
      setReady(false);
      return;
    }
    await run(input);
  }

  return (
    <>
      <Button variant="gold" size="lg" className="w-full" onClick={resume} disabled={busy}>
        <RotateCcw /> {busy ? "กำลังทำรายการค้าง..." : "ทำรายการค้างต่อเลย"}
      </Button>
      <ThinkingOverlay show={busy} label="กำลังทำรายการที่ค้างไว้..." />
      {dialog}
    </>
  );
}
