import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Glyph } from "@/components/app/Glyph";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { SocialButtons } from "@/components/app/SocialButtons";
import { useAuth } from "@/lib/auth";
import { clearSignInIntent, markSignInIntent } from "@/lib/auth";
import mascot from "@/assets/mascot.webp";

function safePath(p: string | undefined) {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/home";
}

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" ? { redirect: s["redirect"] } : {},
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "เข้าสู่ระบบ — ChatBuddy" },
      { name: "description", content: "เข้าสู่ระบบหรือสมัครสมาชิก ChatBuddy เพื่อเก็บเหรียญ ประวัติ และสูตรสำเร็จ" },
      { property: "og:title", content: "เข้าสู่ระบบ — ChatBuddy" },
      { property: "og:description", content: "สมัครฟรี รับ 20 เหรียญต้อนรับ" },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").max(255),
  password: z.string().min(8, "รหัสผ่านอย่างน้อย 8 ตัว").max(72),
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const target = safePath(redirect);

  useEffect(() => {
    if (user) navigate({ to: target, replace: true });
  }, [user, target, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "forgot") {
      const r = z.string().trim().email().safeParse(email);
      if (!r.success) return toast.error("กรอกอีเมลให้ถูกต้อง");
      setBusy(true);
      const { error } = await supabase.auth.resetPasswordForEmail(r.data, { redirectTo: `${window.location.origin}/reset-password` });
      setBusy(false);
      if (error) return toast.error("ส่งอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง");
      setSent("เราส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว");
      return;
    }
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
    setBusy(true);
    markSignInIntent();
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) {
        clearSignInIntent();
        return toast.error(error.message.includes("confirm") ? "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: window.location.origin } });
      setBusy(false);
      if (error) {
        clearSignInIntent();
        return toast.error(error.message.includes("registered") ? "อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบ" : "สมัครไม่สำเร็จ ลองใหม่อีกครั้ง");
      }
      if (!data.session) setSent("ส่งอีเมลยืนยันแล้ว กดลิงก์ในอีเมลเพื่อเริ่มใช้งาน (เช็กกล่องสแปมด้วยนะ)");
    }
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title={mode === "up" ? "สมัครสมาชิก" : mode === "forgot" ? "ลืมรหัสผ่าน" : "เข้าสู่ระบบ"} back />
      <div className="surface mb-4 flex items-center gap-3 p-4">
        <img src={mascot} alt="" className="size-16 rounded-lg mix-blend-multiply" />
        <div>
          <p className="font-display text-foreground">สมัครฟรี รับ 20 เหรียญ</p>
          <p className="text-xs text-muted-foreground">ประวัติที่ใช้ในโหมด Guest จะถูกย้ายเข้าบัญชีให้อัตโนมัติ</p>
        </div>
      </div>

      {sent ? (
        <div className="surface p-5 text-center">
          <Glyph e="📩" size="lg" className="mx-auto" />
          <p className="mt-2 text-foreground">{sent}</p>
          <Button variant="soft" className="mt-4" onClick={() => { setSent(null); setMode("in"); }}>กลับไปหน้าเข้าสู่ระบบ</Button>
        </div>
      ) : (
        <>
          {mode !== "forgot" && (
            <>
              <SocialButtons />
              <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> หรือใช้อีเมล <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}
          <form onSubmit={submit} className="surface grid gap-3 p-4">
            <div className="grid gap-1.5">
              <Label htmlFor="email">อีเมล</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {mode !== "forgot" && (
              <div className="grid gap-1.5">
                <Label htmlFor="password">รหัสผ่าน</Label>
                <Input id="password" type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="อย่างน้อย 8 ตัว" />
              </div>
            )}
            <Button type="submit" variant="hero" size="lg" disabled={busy}>
              {busy ? "กำลังดำเนินการ..." : mode === "up" ? "สมัครสมาชิก" : mode === "forgot" ? "ส่งลิงก์ตั้งรหัสใหม่" : "เข้าสู่ระบบ"}
            </Button>
            <div className="flex justify-between text-sm">
              {mode === "in" ? (
                <>
                  <Button variant="ghost" type="button" className="h-auto p-0 text-primary" onClick={() => setMode("up")}>ยังไม่มีบัญชี? สมัครเลย</Button>
                  <Button variant="ghost" type="button" className="h-auto p-0 text-muted-foreground" onClick={() => setMode("forgot")}>ลืมรหัสผ่าน</Button>
                </>
              ) : (
                <Button variant="ghost" type="button" className="h-auto p-0 text-primary" onClick={() => setMode("in")}>มีบัญชีแล้ว? เข้าสู่ระบบ</Button>
              )}
            </div>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            ไม่อยากสมัครตอนนี้? <Link to="/home" className="text-primary">ใช้โหมด Guest ต่อ</Link>
          </p>
        </>
      )}
    </MobileShell>
  );
}
