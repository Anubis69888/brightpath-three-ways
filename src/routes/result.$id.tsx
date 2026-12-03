import { BrandLoader } from "@/components/app/BrandLoader";
import { DataError } from "@/components/app/DataStatus";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Glyph } from "@/components/app/Glyph";
import { useEffect, useRef, useState } from "react";
import { Copy, Timer, BookmarkPlus, BookmarkCheck, RefreshCw, ThumbsUp, ThumbsDown, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { ThinkingOverlay, useSolve } from "@/components/app/useSolve";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSessionActions, useSessionById, useSettings } from "@/lib/queries";
import { SCENARIOS, type OptionLevel, type SessionDTO, type SolutionOption } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AnswerContent } from "@/components/app/AnswerContent";

export const Route = createFileRoute("/result/$id")({
  head: () => ({
    meta: [
      { title: "ทางออกของคุณ — ChatBuddy" },
      { name: "description", content: "คำตอบตรงคำถาม และบทวิเคราะห์เชิงลึกสามส่วนที่เลือกเปิดอ่านได้" },
      { property: "og:title", content: "ทางออกของคุณ — ChatBuddy" },
      { property: "og:description", content: "คำตอบทั่วไป หรือคำตอบเชิงลึกพร้อมสรุป" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResultPage,
});

const LEVEL_STYLE: Record<OptionLevel, { bg: string; emoji: string; chip: string }> = {
  save: { bg: "bg-gradient-sky", emoji: "🛟", chip: "bg-sky text-primary-foreground" },
  balanced: { bg: "bg-gradient-violet", emoji: "⚖️", chip: "bg-primary text-primary-foreground" },
  bold: { bg: "bg-gradient-rose", emoji: "🚀", chip: "bg-rose text-primary-foreground" },
};

function ResultPage() {
  const { id } = Route.useParams();
  const { data: s, isLoading, isError, refetch } = useSessionById(id);
  const actions = useSessionActions();
  const settings = useSettings();
  const { run, busy, dialog } = useSolve();
  const [timer, setTimer] = useState<string | null>(null);
  const [revising, setRevising] = useState(false);
  const [request, setRequest] = useState("");

  if (isLoading) return <MobileShell><BrandLoader /></MobileShell>;
  if (isError) return <MobileShell><DataError retry={() => void refetch()} /></MobileShell>;
  if (!s) {
    return (
      <MobileShell>
        <PageHeader title="ไม่พบผลลัพธ์" back />
        <p className="surface p-4 text-sm text-muted-foreground">รายการนี้อาจถูกลบไปแล้ว</p>
      </MobileShell>
    );
  }
  const r = s.result;
  const sc = SCENARIOS[s.scenario];
  const isNewAnswer = !!r.layout;

  async function toggleSave(sess: SessionDTO) {
    await actions.update(sess, { saved: !sess.saved });
    toast.success(sess.saved ? "เอาออกจากคลังแล้ว" : "เก็บเข้าคลังสูตรสำเร็จแล้ว ใช้ซ้ำได้ฟรี");
  }

  function revise() {
    if (!s) return;
    setRevising(false);
    void run({
      problem: s.problem,
      scenario: s.scenario,
      mode: "deep",
      answerFormat: s.context.answerFormat ?? "standard",
      ...(isNewAnswer ? { layout: true } : {}),
      ...(s.context.energy ? { energy: s.context.energy } : {}),
      tags: s.context.tags ?? [],
      reviseOf: { title: r.title, summary: (r.answer ?? r.sections?.general_answer ?? r.summary).slice(0, 1500), request },
    });
  }

  return (
    <MobileShell>
      <PageHeader title="ทางออกของคุณ" subtitle={isNewAnswer ? "คำตอบที่ตรงกับคำถามของคุณ" : sc?.label ?? "คำตอบของคุณ"} back />

      <section className={isNewAnswer ? "mb-4 border-b border-border pb-4" : "surface mb-4 p-4"}>
        <div className="mb-1 flex items-center gap-2">
          <span className={cn("rounded-full px-2 py-0.5 text-[11px]", s.mode === "deep" ? "bg-gradient-gold text-gold-foreground" : "bg-secondary text-secondary-foreground")}>
            {isNewAnswer ? r.layout === "sections" ? "เชิงลึก" : "ตอบทั่วไป" : r.answerFormat === "yes_no" ? "ใช่ / ไม่" : r.answerFormat === "quick" ? "ตอบเร็ว" : s.tool ? "โหมดเฉพาะทาง" : s.mode === "deep" ? "วิเคราะห์ลึก" : "สรุปฟรี"}
          </span>
          {s.credits_used > 0 && <span className="text-[11px] text-muted-foreground">ใช้ {s.credits_used} เหรียญ</span>}
        </div>
        <h2 className="text-lg text-foreground">{r.title}</h2>
        {r.verdict && <p className="my-3 font-display text-3xl text-primary">{r.verdict}</p>}
        {!isNewAnswer && r.summary && <p className="mt-1 text-sm text-muted-foreground">{r.summary}</p>}
      </section>

      {isNewAnswer ? <AnswerContent result={r} /> : <>
      {r.highlights.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          {r.highlights.map((h, i) => (
            <div key={i} className="surface min-w-36 shrink-0 p-3">
              <p className="text-[11px] text-muted-foreground">{h.label}</p>
              <p className="font-display text-base text-primary">{h.value}</p>
              {h.note && <p className="text-[11px] text-muted-foreground">{h.note}</p>}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-3">
        {r.options.map((o) => (
          <OptionCard key={o.level} o={o} onTimer={() => setTimer(o.headline)} />
        ))}
      </div>

      {r.backup && (
        <p className="surface mt-3 p-3 text-sm text-foreground"><span className="font-medium">แผนสำรอง:</span> {r.backup}</p>
      )}

      </>}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="soft" onClick={() => toggleSave(s)}>
          {s.saved ? <BookmarkCheck /> : <BookmarkPlus />} {s.saved ? "อยู่ในคลังแล้ว" : "เก็บเข้าคลัง"}
        </Button>
        <Button variant="outline" onClick={() => setRevising(true)}>
          <RefreshCw /> ปรับแก้ / แผนสำรอง
        </Button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <span className="text-sm text-foreground">ลองแล้วได้ผลไหม?</span>
        <div className="flex gap-2">
          <Button size="sm" variant={s.rating === "work" ? "success" : "soft"} onClick={() => actions.update(s, { rating: "work" })}><ThumbsUp /> ได้ผล</Button>
          <Button size="sm" variant={s.rating === "not" ? "destructive" : "soft"} onClick={() => actions.update(s, { rating: "not" })}><ThumbsDown /> ไม่ได้ผล</Button>
        </div>
      </div>

      <div className="mt-4 text-center">
        <Link to="/home" className="text-sm text-primary">กลับหน้าหลัก</Link>
      </div>

      <Dialog open={revising} onOpenChange={setRevising}>
        <DialogContent className="max-w-sm rounded-lg">
          <DialogHeader>
            <DialogTitle className="font-display">ปรับคำตอบ / ขอแผนสำรอง</DialogTitle>
            <DialogDescription>ใช้ {settings.data?.cost_revise ?? 1} เหรียญ บอกว่าอยากให้ปรับตรงไหน</DialogDescription>
          </DialogHeader>
          <textarea
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="เช่น ขอแบบที่ไม่ต้องคุยต่อหน้า / ขอแผนถ้าเขาไม่ตอบ"
            className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary"
          />
          <Button variant="hero" onClick={revise}>ขอคำตอบใหม่</Button>
        </DialogContent>
      </Dialog>

      <FocusTimer task={timer} onClose={() => setTimer(null)} />
      <ThinkingOverlay show={busy} label="กำลังปรับแผนให้..." />
      {dialog}
    </MobileShell>
  );
}

function OptionCard({ o, onTimer }: { o: SolutionOption; onTimer: () => void }) {
  const st = LEVEL_STYLE[o.level];
  async function copy() {
    await navigator.clipboard.writeText(o.script || o.headline);
    toast.success("คัดลอกแล้ว วางใช้ได้เลย");
  }
  return (
    <article className={cn("rounded-lg border border-border p-5 shadow-none", st.bg)}>
      <div className="mb-2 flex items-center gap-2">
        <Glyph e={st.emoji} size="sm" />
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", st.chip)}>{o.label}</span>
      </div>
      <h3 className="text-base text-foreground">{o.headline}</h3>
      {o.reasoning && <p className="mt-1 text-sm text-foreground/75">{o.reasoning}</p>}
      {o.steps.length > 0 && (
        <ol className="mt-2 grid gap-1">
          {o.steps.map((step, i) => (
            <li key={i} className="flex gap-2 text-sm text-foreground/85">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-card text-[11px] font-medium text-primary">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}
      {o.script && (
        <div className="mt-4 rounded-2xl bg-secondary px-4 py-3 text-sm text-foreground">“{o.script}”</div>
      )}
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="glass" onClick={copy}><Copy /> ก๊อปไปใช้</Button>
        <Button size="sm" variant="glass" onClick={onTimer}><Timer /> เริ่มทำเลย</Button>
      </div>
    </article>
  );
}

function FocusTimer({ task, onClose }: { task: string | null; onClose: () => void }) {
  const [minutes, setMinutes] = useState(3);
  const [left, setLeft] = useState(180);
  const [running, setRunning] = useState(false);
  const iv = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (task) { setLeft(minutes * 60); setRunning(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  useEffect(() => {
    if (!running) return;
    iv.current = setInterval(() => setLeft((l) => {
      if (l <= 1) { setRunning(false); toast.success("หมดเวลา! เก่งมาก ทำต่อได้เลย"); return 0; }
      return l - 1;
    }), 1000);
    return () => { if (iv.current) clearInterval(iv.current); };
  }, [running]);

  if (!task) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-6 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-sm rounded-lg bg-card p-6 text-center shadow-glow">
        <button onClick={onClose} className="float-right text-muted-foreground" aria-label="ปิด"><X className="size-5" /></button>
        <p className="text-xs text-muted-foreground">โฟกัสกับ</p>
        <p className="mb-4 font-display text-foreground">{task}</p>
        <p className="font-display text-6xl text-gradient">{mm}:{ss}</p>
        <div className="mt-4 flex justify-center gap-2">
          {[3, 10, 25].map((m) => (
            <Button key={m} size="sm" variant={minutes === m ? "default" : "soft"} onClick={() => { setMinutes(m); setLeft(m * 60); setRunning(true); }}>{m} นาที</Button>
          ))}
        </div>
        <Button className="mt-4 w-full" variant="hero" onClick={() => setRunning((r) => !r)}>
          {running ? <><Pause /> พัก</> : <><Play /> เริ่ม</>}
        </Button>
      </div>
    </div>
  );
}
