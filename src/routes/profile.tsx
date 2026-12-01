import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Coins, Download, History, LogOut, Shield, Sparkles, Trash2, UserRound, Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { SignInCard } from "@/components/app/SignInCard";
import { ChoiceCard } from "@/components/app/Chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAuth } from "@/lib/auth";
import { useIsAdmin, useProfile, useWallet } from "@/lib/queries";
import { deleteMyAccount } from "@/lib/account.functions";
import { TONES } from "@/lib/persona";
import mascot from "@/assets/mascot.webp";
import { BrandLoader } from "@/components/app/BrandLoader";
import { DataError } from "@/components/app/DataStatus";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "โปรไฟล์และการตั้งค่า — ChatBuddy" },
      { name: "description", content: "จัดการบัญชี สไตล์การตอบของ AI การแจ้งเตือน และประวัติเหรียญ" },
      { property: "og:title", content: "โปรไฟล์และการตั้งค่า — ChatBuddy" },
      { property: "og:description", content: "ตั้งค่าบัญชีและสไตล์ AI ของคุณ" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { user, loading } = useAuth();
  const profile = useProfile();
  const wallet = useWallet();
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const del = useServerFn(deleteMyAccount);
  const [name, setName] = useState("");
  const adminExists = useQuery({
    queryKey: ["admin-exists"],
    enabled: !!user && isAdmin.data === false,
    queryFn: async () => (await supabase.rpc("admin_exists")).data ?? true,
  });

  useEffect(() => {
    if (profile.data) setName(profile.data.display_name ?? "");
  }, [profile.data]);

  async function update(patch: { display_name?: string; tone?: string; notify_enabled?: boolean }) {
    if (!user) return;
    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    if (error) return toast.error("บันทึกไม่สำเร็จ");
    qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success("บันทึกแล้ว");
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  async function deleteAccount() {
    const r = await del();
    if (!r.ok) return toast.error("ลบบัญชีไม่สำเร็จ");
    await signOut();
    toast.success("ลบบัญชีเรียบร้อยแล้ว");
  }

  async function claimAdmin() {
    const { data } = await supabase.rpc("claim_first_admin");
    if (data) {
      toast.success("คุณเป็นผู้ดูแลระบบแล้ว");
      qc.invalidateQueries({ queryKey: ["is-admin"] });
      navigate({ to: "/admin" });
    } else toast.error("มีผู้ดูแลระบบอยู่แล้ว");
  }

  if (loading || (user && profile.isLoading)) return <MobileShell><PageHeader title="โปรไฟล์" /><BrandLoader /></MobileShell>;
  if (user && profile.isError) return <MobileShell><PageHeader title="โปรไฟล์" /><DataError retry={() => void profile.refetch()} /></MobileShell>;
  if (!user) {
    return (
      <MobileShell>
        <PageHeader title="โปรไฟล์" />
        <div className="surface mb-4 flex flex-col items-center p-6 text-center">
          <img src={mascot} alt="" className="size-24 rounded-full mix-blend-multiply" />
          <p className="mt-2 font-display text-foreground">คุณกำลังใช้โหมด Guest</p>
          <p className="text-xs text-muted-foreground">ประวัติถูกเก็บไว้ในเครื่องนี้เท่านั้น</p>
        </div>
        <Link to="/download" className="surface mb-4 flex items-center gap-3 p-4">
          <Download className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">ติดตั้งแอป ChatBuddy</span><ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <SignInCard redirect="/profile" />
      </MobileShell>
    );
  }

  const p = profile.data;
  return (
    <MobileShell>
      <PageHeader title="โปรไฟล์และการตั้งค่า" />

      <section className="mb-6 flex items-center gap-4 border-b border-border pb-6">
        {p?.avatar_url ? (
          <img src={p.avatar_url} alt="" className="size-16 rounded-full object-cover ring-4 ring-secondary" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full bg-gradient-primary text-primary-foreground"><UserRound className="size-8" /></span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg text-foreground">{p?.display_name || "ผู้ใช้"}</p>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <Link to="/wallet" className="rounded-lg bg-gradient-gold px-3 py-2 text-center text-gold-foreground">
          <Coins className="mx-auto size-4" />
          <span className="font-display text-sm">{(wallet.data?.balance ?? 0).toLocaleString()}</span>
        </Link>
      </section>

      <section className="mb-6 grid gap-2 border-b border-border pb-6">
        <label htmlFor="dn" className="text-sm text-foreground">ชื่อที่ให้บัดดี้เรียก</label>
        <div className="flex gap-2">
          <Input id="dn" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <Button variant="soft" onClick={() => update({ display_name: name.trim().slice(0, 60) })}>บันทึก</Button>
        </div>
      </section>

      <section className="mb-4">
        <h2 className="mb-2 flex items-center gap-2 text-sm text-foreground"><Sparkles className="size-4 text-primary" /> สไตล์การตอบของ AI</h2>
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((t) => (
            <ChoiceCard key={t.v} emoji={t.e} title={t.t} desc={t.d} active={p?.tone === t.v} onClick={() => update({ tone: t.v })} />
          ))}
        </div>
      </section>

      <section className="surface mb-6 divide-y divide-border px-4">
        <Link to="/download" className="flex items-center gap-3 px-4 py-3.5">
          <Download className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">ติดตั้งแอป ChatBuddy</span><ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <Link to="/persona" className="flex items-center gap-3 px-4 py-3.5">
          <UserRound className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">แก้ไขตัวตน / ไลฟ์สไตล์</span><ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <Link to="/wallet" hash="history" className="flex items-center gap-3 px-4 py-3.5">
          <History className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">ประวัติการใช้เหรียญ</span><ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <div className="flex items-center gap-3 px-4 py-3.5">
          <Bell className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">การแจ้งเตือน</span>
          <Switch checked={p?.notify_enabled ?? true} onCheckedChange={(v) => update({ notify_enabled: v })} />
        </div>
        {isAdmin.data && (
          <Link to="/admin" className="flex items-center gap-3 px-4 py-3.5">
            <Shield className="size-5 text-primary" /><span className="flex-1 text-sm text-foreground">แดชบอร์ดผู้ดูแลระบบ</span><ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        )}
        {isAdmin.data === false && adminExists.data === false && (
          <button onClick={claimAdmin} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
            <Shield className="size-5 text-gold-foreground" /><span className="flex-1 text-sm text-foreground">ตั้งตัวเองเป็นผู้ดูแลระบบคนแรก</span><ChevronRight className="size-4 text-muted-foreground" />
          </button>
        )}
      </section>

      <div className="grid gap-2">
        <Button variant="outline" onClick={signOut}><LogOut /> ออกจากระบบ</Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="text-destructive"><Trash2 /> ลบบัญชี</Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-sm rounded-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>ลบบัญชีถาวร?</AlertDialogTitle>
              <AlertDialogDescription>ประวัติ สูตรสำเร็จ และเหรียญทั้งหมดจะหายไปและกู้คืนไม่ได้</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
              <AlertDialogAction onClick={deleteAccount} className="bg-destructive text-destructive-foreground">ลบบัญชี</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MobileShell>
  );
}
