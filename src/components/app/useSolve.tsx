import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Coins } from "lucide-react";
import { solveProblem } from "@/lib/ai.functions";
import { borrowCredits } from "@/lib/wallet.functions";
import { getDeviceId, guestStore, pendingRequest } from "@/lib/guest";
import type { SolveInput } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import mascot from "@/assets/mascot.webp";

type Gate =
  | { kind: "account"; message: string }
  | { kind: "insufficient"; need: number; balance: number; input: Omit<SolveInput, "deviceId"> }
  | null;

export function useSolve() {
  const solve = useServerFn(solveProblem);
  const borrow = useServerFn(borrowCredits);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [gate, setGate] = useState<Gate>(null);

  async function run(input: Omit<SolveInput, "deviceId">) {
    setBusy(true);
    try {
      const res = await solve({ data: { ...input, deviceId: getDeviceId() } });
      qc.invalidateQueries({ queryKey: ["free-quota"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
      if (!res.ok) {
        if (res.error === "needs_account") {
          pendingRequest.set(input);
          setGate({ kind: "account", message: res.message });
        } else if (res.error === "insufficient") setGate({ kind: "insufficient", need: res.need ?? 0, balance: res.balance ?? 0, input });
        else toast.error(res.message);
        return null;
      }
      if (res.session.local) guestStore.add(res.session);
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["ledger"] });
      if (res.charged) toast.success(`ใช้ ${res.charged} เหรียญ`);
      pendingRequest.clear();
      navigate({ to: "/result/$id", params: { id: res.session.id } });
      return res.session;
    } catch (e) {
      console.error(e);
      toast.error("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function doBorrow() {
    if (gate?.kind !== "insufficient") return;
    const r = await borrow();
    if (!r.ok) return toast.error(r.message);
    toast.success(`ยืมฉุกเฉิน ${r.amount} เหรียญแล้ว`);
    qc.invalidateQueries({ queryKey: ["wallet"] });
    const input = gate.input;
    setGate(null);
    if (r.balance >= gate.need) void run(input);
  }

  const dialog = (
    <Dialog open={!!gate} onOpenChange={(o) => !o && setGate(null)}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader className="items-center text-center">
          <img src={mascot} alt="" className="size-20 rounded-2xl mix-blend-multiply" />
          <DialogTitle className="font-display">
            {gate?.kind === "account" ? "ไปต่อกับบัญชีของคุณ" : "เหรียญไม่พอ"}
          </DialogTitle>
          <DialogDescription>
            {gate?.kind === "account"
              ? gate.message
              : gate?.kind === "insufficient"
                ? `รายการนี้ใช้ ${gate.need} เหรียญ ตอนนี้คุณมี ${gate.balance} เหรียญ`
                : ""}
          </DialogDescription>
        </DialogHeader>
        {gate?.kind === "account" && (
          <div className="grid gap-2">
            <Button asChild variant="hero" size="lg">
              <Link to="/auth" search={{ redirect: "/wallet" }}>สมัครฟรี แล้วทำรายการต่อ</Link>
            </Button>
            <Button variant="ghost" onClick={() => setGate(null)}>ไว้ทีหลัง</Button>
          </div>
        )}
        {gate?.kind === "insufficient" && (
          <div className="grid gap-2">
            <Button
              variant="hero"
              size="lg"
              onClick={() => {
                pendingRequest.set(gate.input);
                setGate(null);
                navigate({ to: "/wallet" });
              }}
            >
              <Coins /> เติมเหรียญ แล้วกลับมาทำต่อ
            </Button>
            <Button variant="gold" onClick={doBorrow}>ยืมเหรียญฉุกเฉิน</Button>
            {gate.input.mode === "deep" && !gate.input.tool && (
              <Button variant="ghost" onClick={() => { const i = { ...gate.input, mode: "free" as const }; setGate(null); void run(i); }}>
                ใช้แบบสรุปฟรีแทน
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  return { run, busy, dialog };
}

export function ThinkingOverlay({ show, label = "บัดดี้กำลังคิดให้..." }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-sm">
      <div className="animate-pop flex flex-col items-center gap-3">
        <img src={mascot} alt="" className="animate-float size-32 rounded-full mix-blend-multiply" />
        <p className="font-display text-lg text-foreground">{label}</p>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-secondary">
          <div className="animate-shimmer h-full w-full" />
        </div>
      </div>
    </div>
  );
}
