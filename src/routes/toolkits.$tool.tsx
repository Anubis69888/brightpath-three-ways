import { VoiceButton } from "@/components/app/VoiceButton";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2, Coins } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { Chip } from "@/components/app/Chip";
import { CoinBadge } from "@/components/app/CoinBadge";
import { SignInCard } from "@/components/app/SignInCard";
import { ThinkingOverlay, useSolve } from "@/components/app/useSolve";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/queries";
import { SCENARIOS } from "@/lib/types";
import type { ToolKey } from "@/lib/rules";

const VALID = ["chat_sim", "tie_breaker", "starter"] as const;

export const Route = createFileRoute("/toolkits/$tool")({
  beforeLoad: ({ params }) => {
    if (!(VALID as readonly string[]).includes(params.tool)) throw notFound();
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "เครื่องมือกู้วิกฤต — ChatBuddy" },
      { name: "description", content: "กรอกรายละเอียดสั้น ๆ แล้วให้ ChatBuddy ช่วยแก้สถานการณ์ยากแบบเฉพาะทาง" },
      { property: "og:title", content: "เครื่องมือกู้วิกฤต — ChatBuddy" },
      { property: "og:description", content: "เครื่องมือเฉพาะทางเมื่อเจอสถานการณ์ยาก" },
    ],
  }),
  component: ToolPage,
});

const WHO = ["แฟน", "เพื่อน", "ครอบครัว", "หัวหน้า", "เพื่อนร่วมงาน", "ลูกค้า"];
const GOALS = ["ง้อ / คืนดี", "ปฏิเสธอย่างสุภาพ", "ยืนยันจุดยืน", "จบเรื่องเร็ว"];
const TIME = ["15 นาที", "1 ชั่วโมง", "ครึ่งวัน", "ทั้งวัน"];

function ToolPage() {
  const { tool } = Route.useParams();
  const t = tool as ToolKey;
  const { user, loading } = useAuth();
  const settings = useSettings();
  const { run, busy, dialog } = useSolve();
  const sc = SCENARIOS[t] ?? { label: "เครื่องมือเฉพาะทาง" };

  const [message, setMessage] = useState("");
  const [who, setWho] = useState<string>(WHO[0] ?? "แฟน");
  const [goal, setGoal] = useState<string>(GOALS[0] ?? "ง้อ / คืนดี");
  const [choices, setChoices] = useState<string[]>(["", ""]);
  const [criteria, setCriteria] = useState("");
  const [task, setTask] = useState("");
  const [time, setTime] = useState<string>(TIME[1] ?? "1 ชั่วโมง");

  function submit() {
    let extra: Record<string, string> = {};
    let problem = "";
    if (t === "chat_sim") {
      if (message.trim().length < 2) return toast.error("วางข้อความที่ได้รับ หรือเล่าสถานการณ์ก่อนนะ");
      problem = message.trim();
      extra = { "คู่สนทนา": who, "เป้าหมาย": goal };
    } else if (t === "tie_breaker") {
      const list = choices.map((c) => c.trim()).filter(Boolean);
      if (list.length < 2) return toast.error("ใส่ตัวเลือกอย่างน้อย 2 ข้อ");
      problem = `ลังเลระหว่าง: ${list.join(" / ")}`;
      extra = { "ตัวเลือก": list.join(" | "), "สิ่งที่ให้ความสำคัญ": criteria.trim() };
    } else {
      if (task.trim().length < 2) return toast.error("บอกงานที่ต้องเริ่มก่อนนะ");
      problem = task.trim();
      extra = { "เวลาที่มี": time };
    }
    void run({ problem, scenario: t, mode: "deep", tool: t, extra });
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title={sc.label} subtitle="โหมดเฉพาะทาง" back right={<CoinBadge />} />
      {!loading && !user && (
        <div className="mb-4"><SignInCard title="โหมดนี้ใช้เหรียญ" desc="สมัครฟรีรับ 20 เหรียญ ลองใช้ได้ทันที" redirect={`/toolkits/${t}`} /></div>
      )}

      <div className="surface grid gap-4 p-4">
        {t === "chat_sim" && (
          <>
            <div>
              <label className="mb-1 block text-sm text-foreground" htmlFor="msg">ข้อความที่ได้รับ / สถานการณ์</label>
              <div className="mb-2 flex justify-end"><VoiceButton onText={(t) => setMessage((p) => (p ? p + " " : "") + t)} /></div>
              <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} placeholder="วางข้อความแชทที่ทำให้เครียด เช่น 'ไม่ต้องมาก็ได้ ไม่เป็นไร'" className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <p className="mb-1 text-sm text-foreground">คุยกับใคร</p>
              <div className="flex flex-wrap gap-2">{WHO.map((w) => <Chip key={w} active={who === w} onClick={() => setWho(w)}>{w}</Chip>)}</div>
            </div>
            <div>
              <p className="mb-1 text-sm text-foreground">อยากให้จบแบบไหน</p>
              <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>{g}</Chip>)}</div>
            </div>
          </>
        )}
        {t === "tie_breaker" && (
          <>
            <div className="grid gap-2">
              <p className="text-sm text-foreground">ตัวเลือกที่ลังเล</p>
              {choices.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={c} maxLength={200} onChange={(e) => setChoices(choices.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`ตัวเลือกที่ ${i + 1}`} />
                  {choices.length > 2 && (
                    <Button size="icon" variant="ghost" onClick={() => setChoices(choices.filter((_, j) => j !== i))} aria-label="ลบ"><Trash2 /></Button>
                  )}
                </div>
              ))}
              {choices.length < 4 && (
                <Button variant="soft" size="sm" onClick={() => setChoices([...choices, ""])}><Plus /> เพิ่มตัวเลือก</Button>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm text-foreground" htmlFor="crit">สิ่งที่ให้ความสำคัญที่สุด</label>
              <Input id="crit" value={criteria} maxLength={300} onChange={(e) => setCriteria(e.target.value)} placeholder="เช่น เงินเดือน เวลาว่าง ความมั่นคง" />
            </div>
          </>
        )}
        {t === "starter" && (
          <>
            <div>
              <label className="mb-1 block text-sm text-foreground" htmlFor="task">งานที่ต้องเริ่ม</label>
              <div className="mb-2 flex justify-end"><VoiceButton onText={(t) => setTask((p) => (p ? p + " " : "") + t)} /></div>
              <textarea id="task" value={task} onChange={(e) => setTask(e.target.value)} rows={3} maxLength={1000} placeholder="เช่น ทำสไลด์นำเสนอลูกค้า 15 หน้า" className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <p className="mb-1 text-sm text-foreground">มีเวลาเท่าไหร่</p>
              <div className="flex flex-wrap gap-2">{TIME.map((x) => <Chip key={x} active={time === x} onClick={() => setTime(x)}>{x}</Chip>)}</div>
            </div>
          </>
        )}
      </div>

      <Button variant="hero" size="xl" className="mt-5 w-full" onClick={submit} disabled={busy}>
        <Coins /> ใช้ {settings.data?.cost_toolkit ?? 10} เหรียญ · เริ่มกู้วิกฤต
      </Button>
      <ThinkingOverlay show={busy} label="บัดดี้กำลังวางแผนกู้วิกฤต..." />
      {dialog}
    </MobileShell>
  );
}
