import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DataError } from "@/components/app/DataStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminSettings } from "@/lib/queries";
import { AI_MODELS } from "@/lib/types";
import { Bot, Coins, Gift, Cpu, Wallet } from "lucide-react";
import { AdminPageHeader, EmptyNote, ItemRow, Panel } from "@/components/admin/AdminUI";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin/prompts")({
  head: () => ({ meta: [
    { title: "จัดการคำสั่งและโมเดล AI — ChatBuddy" },
    { name: "description", content: "ตั้งค่าคำสั่ง โมเดล AI และราคาเหรียญของ ChatBuddy" },
    { property: "og:title", content: "จัดการคำสั่งและโมเดล AI — ChatBuddy" },
    { property: "og:description", content: "ตั้งค่าคำสั่ง โมเดล AI และราคาเหรียญของ ChatBuddy" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PromptController,
});

type Settings = Tables<"app_settings">;

function PromptController() {
  const qc = useQueryClient();
  const settings = useAdminSettings();
  const prompts = useQuery({
    queryKey: ["admin-prompts"],
    queryFn: async () => { const r = await supabase.from("prompts").select("*").order("key"); if (r.error) throw r.error; return r.data; },
  });
  const [form, setForm] = useState<Settings | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => { if (settings.data) setForm(settings.data); }, [settings.data]);
  useEffect(() => {
    if (prompts.data) setDrafts(Object.fromEntries(prompts.data.map((p) => [p.key, p.system_prompt])));
  }, [prompts.data]);

  async function saveSettings() {
    if (!form) return;
    const { id: _id, updated_at: _u, ...rest } = form;
    const { error } = await supabase.from("app_settings").update({ ...rest, promptpay_id: rest.promptpay_id.trim(), updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return toast.error("บันทึกไม่สำเร็จ");
    qc.invalidateQueries({ queryKey: ["settings"] });
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
    toast.success("บันทึกการตั้งค่าแล้ว มีผลทันที");
  }

  async function savePrompt(key: string) {
    const text = (drafts[key] ?? "").trim();
    if (text.length < 10) return toast.error("Prompt สั้นเกินไป");
    const { error } = await supabase.from("prompts").update({ system_prompt: text, updated_at: new Date().toISOString() }).eq("key", key);
    if (error) return toast.error("บันทึกไม่สำเร็จ");
    qc.invalidateQueries({ queryKey: ["admin-prompts"] });
    toast.success("บันทึก Prompt แล้ว");
  }

  const num = (k: keyof Settings) => (
    <Input type="number" min={0} value={String(form?.[k] ?? 0)} onChange={(e) => form && setForm({ ...form, [k]: Math.max(0, parseInt(e.target.value || "0", 10)) })} />
  );

  const saveBtn = <Button variant="hero" onClick={saveSettings} disabled={!form}>บันทึกการตั้งค่า</Button>;
  return (
    <div className="grid gap-4">
      <AdminPageHeader eyebrow="ตั้งค่า AI" title="คำสั่ง โมเดล และราคา" hint="ตั้งค่าส่วนไหนแล้วกดบันทึกด้านล่าง มีผลทันที" />

      {settings.isError ? <DataError retry={() => void settings.refetch()} /> : !settings.isLoading && !settings.data && <EmptyNote>ยังไม่มีค่าตั้งต้นของแอป</EmptyNote>}

      <Panel icon={Bot} title="คำสั่งของ AI" hint="กดแต่ละข้อเพื่อเปิดแก้ไข" count={prompts.data?.length}>
        <div className="grid gap-2">
          {prompts.isError ? <DataError retry={() => void prompts.refetch()} /> : !prompts.isLoading && (prompts.data?.length ?? 0) === 0 && <EmptyNote>ยังไม่มีรายการคำสั่ง AI</EmptyNote>}
          {(prompts.data ?? []).map((p) => {
            const dirty = drafts[p.key] !== p.system_prompt;
            return (
              <ItemRow key={p.key} title={p.label} meta={`แก้ล่าสุด ${new Date(p.updated_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}`}
                aside={dirty ? <span className="text-[11px] text-gold-foreground">ยังไม่บันทึก</span> : undefined}>
                <textarea value={drafts[p.key] ?? ""} onChange={(e) => setDrafts({ ...drafts, [p.key]: e.target.value })} rows={7} maxLength={6000}
                  className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm leading-relaxed outline-hidden focus:border-primary" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">{(drafts[p.key] ?? "").length}/6000</span>
                  <Button size="sm" onClick={() => savePrompt(p.key)} disabled={!dirty}>บันทึกคำสั่งนี้</Button>
                </div>
              </ItemRow>
            );
          })}
        </div>
      </Panel>

      {form && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel icon={Coins} title="ราคาเหรียญต่อครั้ง">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1"><Label>แชททั่วไป</Label>{num("cost_general")}</div>
                <div className="grid gap-1"><Label>วิเคราะห์ลึก</Label>{num("cost_deep")}</div>
                <div className="grid gap-1"><Label>โหมดเฉพาะทาง</Label>{num("cost_toolkit")}</div>
                <div className="grid gap-1"><Label>ปรับแก้/แผนสำรอง</Label>{num("cost_revise")}</div>
              </div>
            </Panel>
            <Panel icon={Gift} title="ใช้ฟรีต่อวัน">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1"><Label>สมาชิก</Label>{num("free_quota_default")}</div>
                <div className="grid gap-1"><Label>ผู้เยี่ยมชม</Label>{num("guest_quota")}</div>
                <div className="grid gap-1"><Label>ยืมฉุกเฉิน</Label>{num("borrow_amount")}</div>
              </div>
            </Panel>
          </div>

          <Panel icon={Cpu} title="โมเดล AI" defaultOpen={false}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label>โควตาฟรี / แชททั่วไป</Label>
                <Select value={form.model_free} onValueChange={(v) => setForm({ ...form, model_free: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{AI_MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label>โหมดใช้เครดิต (ลึก/เฉพาะทาง)</Label>
                <Select value={form.model_deep} onValueChange={(v) => setForm({ ...form, model_deep: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{AI_MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-muted/50 p-3">
              <div>
                <p className="text-sm text-foreground">โหมดประหยัดฉุกเฉิน</p>
                <p className="text-[11px] text-muted-foreground">ใช้โมเดลประหยัดกับทุกโหมด เมื่อต้นทุนพุ่ง</p>
              </div>
              <Switch checked={form.eco_mode} onCheckedChange={(v) => setForm({ ...form, eco_mode: v })} />
            </div>
          </Panel>

          <Panel icon={Wallet} title="บัญชีรับเงินพร้อมเพย์" hint={form.promptpay_name || undefined} defaultOpen={false}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1"><Label>เบอร์มือถือ / เลขบัตรประชาชน / เลขผู้เสียภาษี</Label>
                <Input value={form.promptpay_id} onChange={(e) => setForm({ ...form, promptpay_id: e.target.value })} placeholder="08x-xxx-xxxx" />
              </div>
              <div className="grid gap-1"><Label>ชื่อบัญชี (แสดงให้ลูกค้าเห็น)</Label>
                <Input value={form.promptpay_name} onChange={(e) => setForm({ ...form, promptpay_name: e.target.value })} />
              </div>
            </div>
          </Panel>

          <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 backdrop-blur">
            <p className="text-xs text-muted-foreground">ราคา โควตา โมเดล และบัญชีรับเงิน</p>
            {saveBtn}
          </div>
        </>
      )}
    </div>
  );
}
