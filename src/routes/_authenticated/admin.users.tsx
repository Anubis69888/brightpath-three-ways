import { InlineLoader } from "@/components/app/BrandLoader";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, AlertTriangle } from "lucide-react";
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

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl text-foreground">จัดการผู้ใช้และความปลอดภัย</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border-t border-border p-4">
          <form onSubmit={(e) => { e.preventDefault(); setTerm(q); }} className="mb-3 flex gap-2">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาอีเมล ชื่อ หรือ User ID" />
            <Button type="submit" size="icon" aria-label="ค้นหาผู้ใช้"><Search /></Button>
          </form>
          <div className="grid max-h-[480px] gap-1 overflow-y-auto">
            {users.isLoading && <InlineLoader />}
            {users.isError && <p role="alert" className="py-4 text-center text-sm text-destructive">โหลดรายชื่อผู้ใช้ไม่สำเร็จ</p>}
            {!users.isLoading && !users.isError && users.data?.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">ไม่พบผู้ใช้</p>}
            {(users.data ?? []).map((x) => (
              <Button variant="ghost" key={x.id} onClick={() => setSel(x.id)} className={cn("h-auto min-h-16 flex items-center justify-between gap-3 rounded-lg p-3 text-left text-sm", sel === x.id ? "bg-secondary" : "hover:bg-muted")}>
                <span className="min-w-0"><span className="block truncate text-foreground">{x.display_name} {x.isAdmin && "· แอดมิน"} {x.is_banned && "· ถูกแบน"}</span><span className="block truncate text-xs text-muted-foreground">{x.email}</span></span>
                <span className="font-display text-primary">{x.balance}</span>
              </Button>
            ))}
          </div>
        </section>

        <section className="border-t border-border p-4">
          {!u ? <p className="text-sm text-muted-foreground">เลือกผู้ใช้เพื่อดูรายละเอียด</p> : (
            <div className="grid gap-4">
              <div>
                <p className="font-display text-lg text-foreground">{u.display_name}</p>
                <p className="text-xs text-muted-foreground">{u.email} · {u.id}</p>
                <p className="mt-1 text-sm">เหรียญ <b>{u.balance}</b> · ยืมค้าง {u.borrowed} · {u.is_banned ? <span className="text-destructive">ถูกระงับ ({u.ban_reason})</span> : "ปกติ"}</p>
              </div>
              <div className="grid gap-2 rounded-lg bg-secondary p-3">
                <p className="text-sm">ชดเชย / หักเหรียญ</p>
                <div className="flex flex-wrap gap-2"><Input type="number" className="w-24" value={delta} onChange={(e) => setDelta(+e.target.value)} /><Input value={note} onChange={(e) => setNote(e.target.value)} />
                  <Button onClick={async () => { const r = await adjust({ data: { userId: u.id, delta, note } }); if (r.ok) { toast.success("ปรับเหรียญแล้ว"); refresh(); } else toast.error(r.message); }}>ยืนยัน</Button></div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-secondary p-3">
                <span className="flex-1 text-sm">โควตาฟรีเฉพาะคนนี้ (ว่าง = ค่าเริ่มต้น)</span>
                <Input type="number" className="w-24" defaultValue={u.free_quota_override ?? ""} onBlur={(e) => setProfile({ free_quota_override: e.target.value === "" ? null : +e.target.value })} />
              </div>
              {u.is_banned
                ? <Button variant="success" onClick={() => setProfile({ is_banned: false, ban_reason: null })}>ปลดแบน</Button>
                : <Button variant="destructive" onClick={() => { const r = prompt("เหตุผลที่ระงับ"); if (r) setProfile({ is_banned: true, ban_reason: r }); }}>ระงับบัญชี</Button>}
              <div>
                <p className="mb-1 text-sm">ประวัติเหรียญ</p>
                {(ledger.data ?? []).map((l) => (
                  <div key={l.id} className="flex justify-between border-t border-border py-1 text-xs"><span>{l.description}</span><span className={l.delta > 0 ? "text-success" : "text-rose"}>{l.delta}</span></div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="border-t border-border overflow-x-auto p-4">
        <h2 className="mb-2 flex items-center gap-2 text-sm text-foreground"><AlertTriangle className="size-4 text-destructive" /> บันทึกการใช้งานผิดปกติ</h2>
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">เวลา</th><th>เหตุการณ์</th><th>รายละเอียด</th><th>IP / อุปกรณ์</th></tr></thead>
          <tbody>
            {logs.isLoading && <tr><td colSpan={4}><InlineLoader /></td></tr>}
            {(logs.data ?? []).map((l) => (
              <tr key={l.id} className={cn("border-t border-border", l.flagged && "text-destructive")}>
                <td className="py-2">{new Date(l.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}</td>
                <td>{l.event}</td><td>{l.detail}</td><td className="text-xs">{l.ip ?? l.device_id?.slice(0, 8) ?? "–"}</td>
              </tr>
            ))}
            {logs.data?.length === 0 && <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">ยังไม่มีเหตุการณ์ผิดปกติ</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
