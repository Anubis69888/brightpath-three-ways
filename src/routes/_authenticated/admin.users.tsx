import { InlineLoader } from "@/components/app/BrandLoader";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, AlertTriangle, Users, UserRound } from "lucide-react";
import { AdminPageHeader, EmptyNote, ItemRow, Panel, StatusPill } from "@/components/admin/AdminUI";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminAdjustCredits, adminSearchUsers } from "@/lib/admin.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({ meta: [
    { title: "จัดการผู้ใช้และความปลอดภัย — ChatBuddy" },
    { name: "description", content: "ตรวจสอบบัญชีผู้ใช้และดูแลความปลอดภัยของ ChatBuddy" },
    { property: "og:title", content: "จัดการผู้ใช้และความปลอดภัย — ChatBuddy" },
    { property: "og:description", content: "ตรวจสอบบัญชีผู้ใช้และดูแลความปลอดภัยของ ChatBuddy" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: UsersAdmin });

function UsersAdmin() {
  const qc = useQueryClient();
  const search = useServerFn(adminSearchUsers);
  const adjust = useServerFn(adminAdjustCredits);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [delta, setDelta] = useState(10);
  const [note, setNote] = useState("ชดเชยให้ผู้ใช้");
  const users = useQuery({ queryKey: ["admin-users", term], queryFn: () => search({ data: { q: term } }) });
  const logs = useQuery({ queryKey: ["admin-logs"], queryFn: async () => (await supabase.from("usage_logs").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [] });
  const u = users.data?.find((x) => x.id === sel);
  const ledger = useQuery({ queryKey: ["admin-ledger", sel], enabled: !!sel, queryFn: async () => (await supabase.from("credit_ledger").select("*").eq("user_id", sel!).order("created_at", { ascending: false }).limit(20)).data ?? [] });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["admin-ledger"] }); };

  async function setProfile(patch: { is_banned?: boolean; ban_reason?: string | null; free_quota_override?: number | null }) {
    if (!u) return;
    const { error } = await supabase.from("profiles").update(patch).eq("id", u.id);
    if (error) toast.error("บันทึกไม่สำเร็จ"); else { toast.success("บันทึกแล้ว"); refresh(); }
  }

  const logList = logs.data ?? [];
  const flagged = logList.filter((l) => l.flagged).length;
  return (
    <div className="grid gap-4">
      <AdminPageHeader eyebrow="ผู้ใช้" title="สมาชิกและความปลอดภัย" hint="ค้นหาคน ปรับเหรียญ หรือระงับบัญชีที่ใช้งานผิดปกติ" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <Panel icon={Users} title="รายชื่อสมาชิก" count={users.data?.length}>
          <form onSubmit={(e) => { e.preventDefault(); setTerm(q); }} className="mb-3 flex gap-2">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาอีเมล ชื่อ หรือ User ID" />
            <Button type="submit" size="icon" aria-label="ค้นหาผู้ใช้"><Search /></Button>
          </form>
          <div className="grid max-h-[480px] gap-1.5 overflow-y-auto">
            {users.isLoading && <InlineLoader />}
            {users.isError && <p role="alert" className="py-4 text-center text-sm text-destructive">โหลดรายชื่อผู้ใช้ไม่สำเร็จ</p>}
            {!users.isLoading && !users.isError && users.data?.length === 0 && <EmptyNote>ไม่พบผู้ใช้</EmptyNote>}
            {(users.data ?? []).map((x) => (
              <button type="button" key={x.id} onClick={() => setSel(sel === x.id ? null : x.id)} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors", sel === x.id ? "border-primary/40 bg-secondary" : "border-transparent hover:bg-muted")}>
                <span className="grid size-9 place-items-center rounded-full bg-secondary font-display text-primary">{(x.display_name || "?").slice(0, 1)}</span>
                <span className="min-w-0"><span className="block truncate text-foreground">{x.display_name}</span><span className="block truncate text-xs text-muted-foreground">{x.email}</span></span>
                <span className="grid justify-items-end gap-1"><span className="font-display text-primary tabular-nums">{x.balance}</span>{x.isAdmin ? <StatusPill tone="ok">แอดมิน</StatusPill> : x.is_banned ? <StatusPill tone="bad">ถูกระงับ</StatusPill> : null}</span>
              </button>
            ))}
          </div>
        </Panel>

        <Panel icon={UserRound} title={u?.display_name || "รายละเอียดสมาชิก"} hint={u ? (u.email ?? undefined) : "เลือกชื่อทางซ้ายเพื่อดู"}>
          {!u ? <EmptyNote>เลือกผู้ใช้เพื่อดูรายละเอียด</EmptyNote> : (
            <div className="grid gap-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-[11px] text-muted-foreground">เหรียญ</p><p className="font-display text-lg text-primary">{u.balance}</p></div>
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-[11px] text-muted-foreground">ยืมค้าง</p><p className="font-display text-lg">{u.borrowed}</p></div>
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-[11px] text-muted-foreground">สถานะ</p><p className="mt-1">{u.is_banned ? <StatusPill tone="bad">ระงับ</StatusPill> : <StatusPill tone="ok">ปกติ</StatusPill>}</p></div>
              </div>
              {u.is_banned && u.ban_reason && <p className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">เหตุผล: {u.ban_reason}</p>}
              <p className="truncate text-[11px] text-muted-foreground">ID: {u.id}</p>
              <ItemRow title="ชดเชย / หักเหรียญ" meta="ใส่ตัวเลขติดลบเพื่อหัก" defaultOpen>
                <div className="flex flex-wrap gap-2"><Input type="number" className="w-24" value={delta} onChange={(e) => setDelta(+e.target.value)} /><Input className="min-w-40 flex-1" value={note} onChange={(e) => setNote(e.target.value)} />
                  <Button onClick={async () => { const r = await adjust({ data: { userId: u.id, delta, note } }); if (r.ok) { toast.success("ปรับเหรียญแล้ว"); refresh(); } else toast.error(r.message); }}>ยืนยัน</Button></div>
              </ItemRow>
              <ItemRow title="โควตาฟรีเฉพาะคนนี้" meta={u.free_quota_override == null ? "ใช้ค่าเริ่มต้น" : `${u.free_quota_override} ครั้งต่อวัน`}>
                <div className="flex items-center gap-2"><span className="flex-1 text-xs text-muted-foreground">เว้นว่าง = ใช้ค่าเริ่มต้น</span>
                  <Input type="number" className="w-24" defaultValue={u.free_quota_override ?? ""} onBlur={(e) => setProfile({ free_quota_override: e.target.value === "" ? null : +e.target.value })} /></div>
              </ItemRow>
              <ItemRow title="ประวัติเหรียญ" meta={`${ledger.data?.length ?? 0} รายการล่าสุด`}>
                {(ledger.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">ยังไม่มีประวัติ</p>}
                {(ledger.data ?? []).map((l) => (
                  <div key={l.id} className="flex justify-between gap-3 border-t border-border py-1.5 text-xs first:border-t-0"><span className="min-w-0 truncate">{l.description}</span><span className={cn("tabular-nums", l.delta > 0 ? "text-success" : "text-rose")}>{l.delta > 0 ? `+${l.delta}` : l.delta}</span></div>
                ))}
              </ItemRow>
              {u.is_banned
                ? <Button variant="success" onClick={() => setProfile({ is_banned: false, ban_reason: null })}>ปลดระงับบัญชี</Button>
                : <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => { const r = prompt("เหตุผลที่ระงับ"); if (r) setProfile({ is_banned: true, ban_reason: r }); }}>ระงับบัญชี</Button>}
            </div>
          )}
        </Panel>
      </div>

      <Panel icon={AlertTriangle} title="บันทึกการใช้งาน" hint={flagged ? `ผิดปกติ ${flagged} รายการ` : "ไม่พบความผิดปกติ"} count={logList.length} tone={flagged ? "bad" : undefined} defaultOpen={false}>
        <div className="grid gap-2">
          {logs.isLoading && <InlineLoader />}
          {!logs.isLoading && logList.length === 0 && <EmptyNote>ยังไม่มีเหตุการณ์</EmptyNote>}
          {logList.map((l) => (
            <ItemRow key={l.id} title={l.event} meta={new Date(l.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })} aside={l.flagged ? <StatusPill tone="bad">ผิดปกติ</StatusPill> : undefined}>
              <p className="text-sm text-foreground">{l.detail || "–"}</p>
              <p className="mt-1 text-xs text-muted-foreground">IP / อุปกรณ์: {l.ip ?? l.device_id?.slice(0, 8) ?? "–"}</p>
            </ItemRow>
          ))}
        </div>
      </Panel>
    </div>
  );
}
