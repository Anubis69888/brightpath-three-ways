import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Glyph } from "@/components/app/Glyph";
import { useState } from "react";
import { Send, ChevronRight, ArrowUpRight, BookOpen } from "lucide-react";
import { MobileShell } from "@/components/app/MobileShell";
import { CoinBadge } from "@/components/app/CoinBadge";
import { useAuth } from "@/lib/auth";
import { useProfile, useSessions } from "@/lib/queries";
import { VoiceButton } from "@/components/app/VoiceButton";
import { SCENARIOS } from "@/lib/types";
import mascot from "@/assets/mascot.webp";
import { AnswerFormatSelector } from "@/components/app/AnswerFormatSelector";
import type { AnswerFormat } from "@/lib/answer-formats";
import { ThinkingOverlay, useSolve } from "@/components/app/useSolve";
import { Button } from "@/components/ui/button";
import { InlineLoader } from "@/components/app/BrandLoader";
import { DataError } from "@/components/app/DataStatus";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "หน้าหลัก — ChatBuddy" },
      { name: "description", content: "เลือกสถานการณ์ด่วนหรือพิมพ์ปัญหาของคุณ ให้ ChatBuddy ช่วยหาทางออกทันที" },
      { property: "og:title", content: "หน้าหลัก — ChatBuddy" },
      { property: "og:description", content: "ปุ่มลัดสถานการณ์ยอดฮิต พิมพ์หรือพูดปัญหา แล้วรับทางออกทันที" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const HOT = ["chat", "choice", "start", "schedule", "money", "custom"] as const;
const SCENARIO_COPY: Record<string, { title: string; note: string; tone: string }> = {
  chat: { title: "ตอบแชทยังไงดี", note: "ค่อย ๆ หาคำที่ใช่", tone: "bg-accent text-accent-foreground" },
  choice: { title: "ช่วยตัดสินใจ", note: "มองตัวเลือกให้ชัดขึ้น", tone: "bg-secondary text-secondary-foreground" },
  start: { title: "เริ่มงานไม่ไหว", note: "เริ่มจากก้าวเล็ก ๆ", tone: "bg-gradient-sky text-sky" },
  schedule: { title: "จัดเวลาวันนี้", note: "เรียงเรื่องสำคัญก่อน", tone: "bg-secondary text-primary" },
  money: { title: "เรื่องเงินที่คิดไม่ตก", note: "หาทางที่พอดีกับคุณ", tone: "bg-gradient-gold text-gold-foreground" },
  custom: { title: "เรื่องอื่นในใจ", note: "เล่าได้ทุกเรื่อง", tone: "bg-muted text-muted-foreground" },
};

function Home() {
  const { user } = useAuth();
  const profile = useProfile();
  const sessions = useSessions();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [answerFormat, setAnswerFormat] = useState<AnswerFormat>("standard");
  const { run, busy, dialog } = useSolve();
  const name = user ? (profile.data?.display_name ?? "เพื่อน") : "เพื่อนใหม่";

  function send() {
    if (answerFormat !== "standard" && text.trim().length >= 3) {
      void run({ problem: text.trim(), scenario: "custom", mode: "free", answerFormat });
      return;
    }
    navigate({ to: "/context", search: { scenario: "custom", q: text.trim(), answerFormat } });
  }

  return (
    <MobileShell>
      <header className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <span className="w-fit rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-primary shadow-card">ChatBuddy / วันนี้</span>
        <CoinBadge />
      </header>
      <div className="relative mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="min-w-0">
          <h1 className="text-3xl text-foreground">สวัสดี, {name} <span aria-hidden>👋</span></h1>
          <p className="mt-1 text-sm text-muted-foreground">พร้อมอยู่เคียงข้างคุณในทุกวัน 💜</p>
        </div>
        <img src={mascot} alt="" className="animate-float size-24 shrink-0 rounded-3xl object-cover shadow-card sm:size-28" />
      </div>

      <div className="home-grid">
      <section className="composer relative mb-5">
        <div className="flex items-start gap-3">
          <img src={mascot} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />
          <div>
            <h2 className="text-xl text-foreground">วันนี้มีอะไรอยู่ในใจ?</h2>
            <p className="mt-1 text-sm text-muted-foreground">เรื่องเล็กหรือเรื่องใหญ่ ค่อย ๆ คิดไปด้วยกัน</p>
          </div>
        </div>
        <div className="mt-5 flex items-end gap-2 rounded-2xl border border-border bg-muted/60 p-3 focus-within:border-primary">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="เช่น หัวหน้าสั่งงานด่วนตอนเย็น แต่นัดเพื่อนไว้แล้ว..."
            aria-label="เรื่องที่อยากให้ช่วยคิด"
            className="min-h-12 flex-1 resize-none bg-transparent px-2 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <VoiceButton onText={(t) => setText((p) => (p ? p + " " : "") + t)} />
          <Button type="button" variant="hero" size="icon" onClick={send} disabled={busy} className="shrink-0" aria-label="ส่ง">
            <Send className="size-4" />
          </Button>
        </div>
        <div className="mt-3"><AnswerFormatSelector value={answerFormat} onChange={setAnswerFormat} /></div>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-base text-foreground">เริ่มจากเรื่องที่คุณเจอ</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {HOT.map((k) => {
            const s = SCENARIOS[k];
            const copy = SCENARIO_COPY[k];
            if (!s || !copy) return null;
            return (
              <Link
                key={k}
                to="/context"
                search={{ scenario: k, answerFormat }}
                className="scenario-tile"
              >
                <Glyph e={s.emoji} className={copy.tone} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-snug text-foreground">{copy.title}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{copy.note}</span></span><ChevronRight className="hidden size-4 shrink-0 sm:block text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      </section>

      <Link to="/toolkits" className="bg-gradient-violet mb-7 flex items-center justify-between gap-4 rounded-3xl border border-border p-5 shadow-card">
        <span><span className="rounded-full bg-card px-2 py-0.5 text-xs text-primary">เมื่ออยากลงลึกอีกนิด</span><span className="mt-1 block font-display text-base text-foreground">กู้วิกฤตเฉพาะทาง</span><span className="mt-1 block text-xs text-muted-foreground">ซ้อมคุย · ชั่งใจ · เริ่มลงมือ</span></span>
        <span className="bg-gradient-primary grid size-11 shrink-0 place-items-center rounded-2xl text-primary-foreground shadow-soft"><ArrowUpRight className="size-5" /></span>
      </Link>

      <section className="recent-section">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base text-foreground">เรื่องที่คุยกันล่าสุด</h2>
          <Link to="/vault" className="text-xs text-primary">ดูทั้งหมด</Link>
        </div>
        {sessions.isLoading ? <InlineLoader /> : sessions.isError ? <DataError retry={() => void sessions.refetch()} /> : sessions.data.length === 0 ? (
          <div className="surface p-6 text-center"><BookOpen className="mx-auto mb-3 size-6 text-primary" /><p className="text-sm text-foreground">พื้นที่สำหรับเรื่องราวของคุณ</p><p className="mt-1 text-xs text-muted-foreground">บทสนทนาแรกจะอยู่ตรงนี้</p></div>
        ) : (
          <div className="grid gap-2">
            {sessions.data.slice(0, 3).map((s) => (
              <Link key={s.id} to="/result/$id" params={{ id: s.id }} className="surface flex items-center gap-3 p-3">
                <Glyph e={SCENARIOS[s.scenario]?.emoji} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{s.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.problem}</p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </section>
      </div>
      <ThinkingOverlay show={busy} />
      {dialog}
    </MobileShell>
  );
}
