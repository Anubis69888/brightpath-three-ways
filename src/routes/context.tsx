import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { suggestTags } from "@/lib/ai.functions";
import { Coins, Gift, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { Chip, ChoiceCard } from "@/components/app/Chip";
import { CoinBadge } from "@/components/app/CoinBadge";
import { ThinkingOverlay, useSolve } from "@/components/app/useSolve";
import { Button } from "@/components/ui/button";
import { useFreeQuota, useSettings } from "@/lib/queries";
import { pendingRequest } from "@/lib/guest";
import { SCENARIOS, type SolveInput } from "@/lib/types";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/app/VoiceButton";
import { AnswerFormatSelector } from "@/components/app/AnswerFormatSelector";
import type { AnswerFormat } from "@/lib/answer-formats";
import { topicFor, tagsFor } from "@/lib/topic-tags";

type Search = { scenario?: string; q?: string; resume?: boolean; answerFormat?: AnswerFormat };

export const Route = createFileRoute("/context")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof s["scenario"] === "string") out.scenario = s["scenario"];
    if (typeof s["q"] === "string") out.q = s["q"];
    if (s["resume"] === true || s["resume"] === "true") out.resume = true;
    if (s["answerFormat"] === "standard" || s["answerFormat"] === "yes_no" || s["answerFormat"] === "quick") out.answerFormat = s["answerFormat"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "บอกบริบทสั้น ๆ — ChatBuddy" },
      { name: "description", content: "เลือกพลังงาน อารมณ์ และเงื่อนไข เพื่อให้ได้คำตอบที่ตรงกับคุณที่สุด" },
      { property: "og:title", content: "บอกบริบทสั้น ๆ — ChatBuddy" },
      { property: "og:description", content: "คัดกรองบริบทใน 3 คลิก แล้วรับทางออกทันที" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContextPage,
});

const ENERGY = [
  { v: "เหนื่อยมาก หมดแรง", e: "😮‍💨", t: "เหนื่อย", d: "ขอแบบง่ายสุด" },
  { v: "รีบ มีเวลาน้อย", e: "⚡", t: "รีบ", d: "ขอเร็ว ๆ" },
  { v: "พร้อมลุยเต็มที่", e: "💪", t: "พร้อมลุย", d: "เอาให้สุด" },
];

function ContextPage() {
  const search = Route.useSearch();
  const settings = useSettings();
  const quota = useFreeQuota();
  const { run, busy, dialog } = useSolve();
  const [scenario, setScenario] = useState(search.scenario ?? "custom");
  const [problem, setProblem] = useState(search.q ?? "");
  const [energy, setEnergy] = useState<string>("รีบ มีเวลาน้อย");
  const [tags, setTags] = useState<string[]>([]);
  const [mode, setMode] = useState<"free" | "deep">("free");
  const [answerFormat, setAnswerFormat] = useState<AnswerFormat>(search.answerFormat ?? "standard");

  useEffect(() => {
    if (!search.resume) return;
    const p = pendingRequest.get<Omit<SolveInput, "deviceId">>();
    if (p && !p.tool) {
      setScenario(p.scenario);
      setProblem(p.problem);
      if (p.energy) setEnergy(p.energy);
      setTags(p.tags ?? []);
      setMode(p.mode);
      setAnswerFormat(p.answerFormat ?? "standard");
      toast.info("กลับมาทำรายการค้างต่อแล้ว กดหาทางออกได้เลย");
    }
  }, [search.resume]);

  const sc = SCENARIOS[scenario] ?? { label: "เรื่องอื่น ๆ", hint: "เล่าเรื่องที่กวนใจสั้น ๆ" };
  const deepCost = settings.data?.cost_deep ?? 5;
  const generalCost = settings.data?.cost_general ?? 1;
  const suggest = useServerFn(suggestTags);
  const [typed, setTyped] = useState(problem.trim());
  useEffect(() => {
    const id = setTimeout(() => setTyped(problem.trim().slice(0, 500)), 900);
    return () => clearTimeout(id);
  }, [problem]);
  const ai = useQuery({
    queryKey: ["suggest-tags", typed],
    queryFn: () => suggest({ data: { problem: typed } }),
    enabled: typed.length >= 6,
    staleTime: Infinity,
    retry: false,
  });
  const aiTags = typed.length >= 6 ? ai.data?.tags ?? [] : [];
  const topic = topicFor(problem, scenario);
  const shownTags = aiTags.length
    ? [...tags.filter((t) => !aiTags.includes(t)), ...aiTags]
    : tagsFor(problem, tags, scenario);
  const freeLeft = quota.data?.remaining ?? 0;

  function submit() {
    if (problem.trim().length < 3) {
      toast.error("เล่าสั้น ๆ อย่างน้อยหนึ่งประโยคนะ");
      return;
    }
    void run({ problem: problem.trim(), scenario, energy, tags, mode, answerFormat });
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title="ขอบริบทนิดนึง" subtitle={sc.label} back right={<CoinBadge />} />

      <section className="surface mb-4 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="problem" className="text-sm text-foreground">เกิดอะไรขึ้น?</label>
          <VoiceButton onText={(t) => setProblem((p) => (p ? p + " " : "") + t)} />
        </div>
        <textarea
          id="problem"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder={sc.hint}
          className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </section>

      <section className="mb-4">
        <h2 className="mb-2 text-sm text-foreground">พลังงาน / อารมณ์ตอนนี้</h2>
        <div className="grid grid-cols-3 gap-2">
          {ENERGY.map((e) => (
            <ChoiceCard key={e.v} emoji={e.e} title={e.t} desc={e.d} active={energy === e.v} onClick={() => setEnergy(e.v)} />
          ))}
        </div>
      </section>

      <section className="mb-4">
        <h2 className="mb-2 text-sm text-foreground">
          เงื่อนไขที่สำคัญ (เลือกได้หลายข้อ)
          {aiTags.length ? (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs text-primary"><Sparkles className="size-3" /> บัดดี้คิดให้</span>
          ) : ai.isFetching ? (
            <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">กำลังคิดเงื่อนไข...</span>
          ) : topic ? (
            <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs text-primary">เรื่อง{topic.label}</span>
          ) : null}
        </h2>
        <div className="flex flex-wrap gap-2">
          {shownTags.map((t) => (
            <Chip key={t} active={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</Chip>
          ))}
        </div>
      </section>

      <section className="mb-4">
        <h2 className="mb-2 text-sm text-foreground">รูปแบบคำตอบ</h2>
        <AnswerFormatSelector value={answerFormat} onChange={setAnswerFormat} />
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm text-foreground">ความลึกของคำตอบ</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="ghost"
            onClick={() => setMode("free")}
            className={cn("h-auto min-h-24 whitespace-normal rounded-lg border bg-card p-4 text-left flex flex-col items-start", mode === "free" ? "border-primary bg-secondary ring-1 ring-primary" : "border-border")}
          >
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground"><Gift className="size-4 text-primary" /> สรุปสั้น</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {freeLeft > 0 ? `ฟรี (เหลือ ${freeLeft} ครั้งวันนี้)` : `โควตาฟรีหมด · ${generalCost} เหรียญ`}
            </span>
          </Button>
          <Button variant="ghost"
            onClick={() => setMode("deep")}
            className={cn("h-auto min-h-24 whitespace-normal rounded-lg border bg-card p-4 text-left flex flex-col items-start", mode === "deep" ? "border-primary bg-secondary ring-1 ring-primary" : "border-border")}
          >
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground"><Coins className="size-4 text-gold-foreground" /> วิเคราะห์ลึก</span>
            <span className="mt-1 block text-xs text-muted-foreground">{deepCost} เหรียญ · ละเอียด มีแผนทีละขั้น</span>
          </Button>
        </div>
      </section>

      <Button variant="hero" size="xl" className="w-full" onClick={submit} disabled={busy}>
        หาทางออกให้หน่อย
      </Button>
      <ThinkingOverlay show={busy} />
      {dialog}
    </MobileShell>
  );
}
