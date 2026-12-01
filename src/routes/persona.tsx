import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MobileShell } from "@/components/app/MobileShell";
import { Chip, ChoiceCard } from "@/components/app/Chip";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/queries";
import mascot from "@/assets/mascot.webp";
import { LIFESTYLES, PROBLEMS, TONES } from "@/lib/persona";

export const Route = createFileRoute("/persona")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ตั้งค่าตัวตน 15 วินาที — ChatBuddy" },
      { name: "description", content: "บอกไลฟ์สไตล์และโทนคำตอบที่ชอบ ให้ ChatBuddy ตอบได้ตรงใจขึ้น" },
      { property: "og:title", content: "ตั้งค่าตัวตน 15 วินาที — ChatBuddy" },
      { property: "og:description", content: "ให้ ChatBuddy รู้จักคุณมากขึ้นใน 15 วินาที" },
    ],
  }),
  component: Persona,
});

function Persona() {
  const { user, loading } = useAuth();
  const profile = useProfile();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [lifestyle, setLifestyle] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [tone, setTone] = useState("kind");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile.data) {
      setLifestyle(profile.data.lifestyle);
      setProblems(profile.data.problems);
      setTone(profile.data.tone);
    }
  }, [profile.data]);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/home", replace: true });
  }, [loading, user, navigate]);

  const toggle = (list: string[], v: string, set: (x: string[]) => void) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function finish(skip = false) {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update(skip ? { persona_done: true } : { lifestyle, problems, tone, persona_done: true })
      .eq("id", user.id);
    setBusy(false);
    if (error) return toast.error("บันทึกไม่สำเร็จ");
    qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success(skip ? "ข้ามได้ ตั้งค่าทีหลังที่หน้าโปรไฟล์นะ" : "บัดดี้รู้จักคุณมากขึ้นแล้ว!");
    navigate({ to: "/home" });
  }

  return (
    <MobileShell nav={false}>
      <div className="mb-4 flex items-center gap-3">
        <img src={mascot} alt="" className="size-16 rounded-lg mix-blend-multiply" />
        <div className="flex-1">
          <h1 className="text-xl text-foreground">ตั้งค่าตัวตน 15 วินาที</h1>
          <p className="text-xs text-muted-foreground">ช่วยให้บัดดี้ตอบได้ตรงใจคุณยิ่งขึ้น</p>
        </div>
        <Button variant="ghost" onClick={() => finish(true)} className="text-sm text-muted-foreground" disabled={busy}>ข้าม</Button>
      </div>

      <section className="mb-5">
        <h2 className="mb-2 text-sm text-foreground">1. ไลฟ์สไตล์ของคุณ</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {LIFESTYLES.map((l) => (
            <ChoiceCard key={l.v} emoji={l.e} title={l.v} desc={l.d} active={lifestyle.includes(l.v)} onClick={() => toggle(lifestyle, l.v, setLifestyle)} />
          ))}
        </div>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-sm text-foreground">2. ปัญหาที่เจอบ่อย</h2>
        <div className="flex flex-wrap gap-2">
          {PROBLEMS.map((p) => (
            <Chip key={p} active={problems.includes(p)} onClick={() => toggle(problems, p, setProblems)}>{p}</Chip>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm text-foreground">3. โทนคำตอบที่ชอบ</h2>
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((t) => (
            <ChoiceCard key={t.v} emoji={t.e} title={t.t} desc={t.d} active={tone === t.v} onClick={() => setTone(t.v)} />
          ))}
        </div>
      </section>

      <Button variant="hero" size="xl" className="w-full" onClick={() => finish()} disabled={busy}>
        เริ่มใช้งานเลย
      </Button>
    </MobileShell>
  );
}
