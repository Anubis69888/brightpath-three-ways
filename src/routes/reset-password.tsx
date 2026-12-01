import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ตั้งรหัสผ่านใหม่ — ChatBuddy" },
      { name: "description", content: "ตั้งรหัสผ่านใหม่สำหรับบัญชี ChatBuddy" },
      { property: "og:title", content: "ตั้งรหัสผ่านใหม่ — ChatBuddy" },
      { property: "og:description", content: "ตั้งรหัสผ่านใหม่สำหรับบัญชี ChatBuddy" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.error("รหัสผ่านอย่างน้อย 8 ตัว");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return toast.error("ตั้งรหัสผ่านไม่สำเร็จ ลิงก์อาจหมดอายุ");
    toast.success("ตั้งรหัสผ่านใหม่เรียบร้อย");
    navigate({ to: "/home" });
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title="ตั้งรหัสผ่านใหม่" />
      {ready ? (
        <form onSubmit={submit} className="surface grid gap-3 p-4">
          <Label htmlFor="np">รหัสผ่านใหม่</Label>
          <Input id="np" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="hero" disabled={busy}>บันทึกรหัสผ่าน</Button>
        </form>
      ) : (
        <p className="surface p-4 text-sm text-muted-foreground">เปิดหน้านี้จากลิงก์ในอีเมลรีเซ็ตรหัสผ่านนะ</p>
      )}
    </MobileShell>
  );
}
