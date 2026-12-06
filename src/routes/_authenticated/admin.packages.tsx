import { InlineLoader } from "@/components/app/BrandLoader";
import { DataError } from "@/components/app/DataStatus";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminReviewOrder } from "@/lib/admin.functions";
import { ORDER_STATUS } from "@/lib/queries";
import { Receipt, Package, Zap, TicketPercent, Plus, Image as ImageIcon } from "lucide-react";
import { AdminPageHeader, EmptyNote, Field, ItemRow, Panel, StatusPill } from "@/components/admin/AdminUI";

export const Route = createFileRoute("/_authenticated/admin/packages")({
  head: () => ({ meta: [
    { title: "จัดการแพ็กเกจและโปรโมชั่น — ChatBuddy" },
    { name: "description", content: "จัดการแพ็กเกจ โปรโมชั่น และตรวจรายการชำระเงิน ChatBuddy" },
    { property: "og:title", content: "จัดการแพ็กเกจและโปรโมชั่น — ChatBuddy" },
    { property: "og:description", content: "จัดการแพ็กเกจ โปรโมชั่น และตรวจรายการชำระเงิน ChatBuddy" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PackagesAdmin });

function PackagesAdmin() {
  const qc = useQueryClient();
  const review = useServerFn(adminReviewOrder);
  const pkgs = useQuery({ queryKey: ["admin-pkgs"], queryFn: async () => { const r = await supabase.from("packages").select("*").order("sort"); if (r.error) throw r.error; return r.data; } });
  const sales = useQuery({ queryKey: ["admin-sales"], queryFn: async () => { const r = await supabase.from("flash_sales").select("*").order("created_at"); if (r.error) throw r.error; return r.data; } });
  const codes = useQuery({ queryKey: ["admin-codes"], queryFn: async () => { const r = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false }); if (r.error) throw r.error; return r.data; } });
  const orders = useQuery({ queryKey: ["admin-orders"], queryFn: async () => { const r = await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(100); if (r.error) throw r.error; return r.data; } });
  const [nc, setNc] = useState({ code: "", kind: "discount", amount: 50, max_uses: 100 });
  const [np, setNp] = useState({ name: "", coins: 100, price_thb: 49, kind: "topup" });
  const inv = (k: string) => qc.invalidateQueries({ queryKey: [k] });

  async function upd(table: "packages" | "flash_sales" | "promo_codes", key: string, id: string, patch: Record<string, unknown>, q: string) {
    const { error } = await supabase.from(table).update(patch as never).eq(key, id);
    if (error) toast.error("บันทึกไม่สำเร็จ"); else inv(q);
  }
  async function viewSlip(path: string) {
    const { data, error } = await supabase.storage.from("slips").createSignedUrl(path, 300);
    if (error || !data?.signedUrl) return toast.error("เปิดสลิปไม่สำเร็จ ลองใหม่อีกครั้ง");
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }
  async function act(orderId: string, action: "approve" | "reject" | "refund" | "deny_refund") {
    const r = await review({ data: { orderId, action } });
    if (!r.ok) toast.error(r.message); else { toast.success("ดำเนินการแล้ว"); inv("admin-orders"); }
  }

  const orderList = orders.data ?? [];
  const needsAction = orderList.filter((o) => ["pending_review", "refund_requested"].includes(o.status)).length;
  const sel = "h-10 rounded-lg border border-border bg-card px-2 text-sm";
  const when = (t: string) => new Date(t).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="grid gap-4">
      <AdminPageHeader eyebrow="การขาย" title="แพ็กเกจและการชำระเงิน" hint="ดูสลิป จัดการแพ็กเกจ ส่วนลด และโค้ดแจกเหรียญ" />

      <Panel icon={Receipt} title="รายการชำระเงิน" hint={needsAction ? `มี ${needsAction} รายการรอคุณ` : "ไม่มีรายการค้าง"} count={orderList.length} tone={needsAction ? "warn" : undefined}>
        <div className="grid gap-2">
          {orders.isLoading && <InlineLoader />}
          {orders.isError && <DataError retry={() => void orders.refetch()} />}
          {!orders.isLoading && !orders.isError && orderList.length === 0 && <EmptyNote>ยังไม่มีรายการชำระเงิน</EmptyNote>}
          {orderList.map((o) => {
            const st = ORDER_STATUS[o.status];
            return (
              <ItemRow key={o.id} title={<>{o.package_name} <span className="text-muted-foreground">· ฿{o.total_thb}</span></>} meta={when(o.created_at)}
                aside={<StatusPill tone={st?.tone ?? "muted"}>{st?.label ?? o.status}</StatusPill>}>
                <div className="grid gap-3">
                  {o.admin_note && o.status !== "paid" && <p className="rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">{o.admin_note}</p>}
                  <div className="flex flex-wrap gap-2">
                    {o.slip_path ? <Button size="sm" variant="soft" onClick={() => viewSlip(o.slip_path!)}><ImageIcon /> ดูสลิป</Button> : <span className="text-xs text-muted-foreground">ยังไม่มีสลิป</span>}
                    {["pending_review", "awaiting_slip", "rejected"].includes(o.status) && <Button size="sm" variant="success" onClick={() => act(o.id, "approve")}>อนุมัติ</Button>}
                    {o.status === "pending_review" && <Button size="sm" variant="destructive" onClick={() => act(o.id, "reject")}>ปฏิเสธ</Button>}
                    {o.status === "refund_requested" && <><Button size="sm" variant="destructive" onClick={() => act(o.id, "refund")}>คืนเงิน</Button><Button size="sm" variant="soft" onClick={() => act(o.id, "deny_refund")}>ไม่คืน</Button></>}
                  </div>
                </div>
              </ItemRow>
            );
          })}
        </div>
      </Panel>

      <Panel icon={Package} title="แพ็กเกจเหรียญ" hint="แก้แล้วกดที่อื่นเพื่อบันทึก" count={pkgs.data?.length} defaultOpen={false}>
        <div className="grid gap-2">
          {pkgs.isLoading && <InlineLoader />}
          {pkgs.isError && <DataError retry={() => void pkgs.refetch()} />}
          {(pkgs.data ?? []).map((p) => (
            <ItemRow key={p.id} title={p.name} meta={`${p.coins} เหรียญ · ฿${p.price_thb}${p.badge ? ` · ${p.badge}` : ""}`}
              aside={<StatusPill tone={p.active ? "ok" : "muted"}>{p.active ? "เปิดขาย" : "ปิดอยู่"}</StatusPill>}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="ชื่อแพ็กเกจ"><Input defaultValue={p.name} onBlur={(e) => upd("packages", "id", p.id, { name: e.target.value }, "admin-pkgs")} /></Field>
                <Field label="จำนวนเหรียญ"><Input type="number" defaultValue={p.coins} onBlur={(e) => upd("packages", "id", p.id, { coins: +e.target.value }, "admin-pkgs")} /></Field>
                <Field label="ราคา (บาท)"><Input type="number" defaultValue={p.price_thb} onBlur={(e) => upd("packages", "id", p.id, { price_thb: +e.target.value }, "admin-pkgs")} /></Field>
                <Field label="ป้ายกำกับ"><Input placeholder="เช่น ยอดนิยม" defaultValue={p.badge ?? ""} onBlur={(e) => upd("packages", "id", p.id, { badge: e.target.value || null }, "admin-pkgs")} /></Field>
              </div>
              <label className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">เปิดขายแพ็กเกจนี้<Switch checked={p.active} onCheckedChange={(v) => upd("packages", "id", p.id, { active: v }, "admin-pkgs")} /></label>
            </ItemRow>
          ))}
          <ItemRow title={<span className="flex items-center gap-2 text-primary"><Plus className="size-4" /> เพิ่มแพ็กเกจใหม่</span>}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="ชื่อแพ็กเกจ"><Input placeholder="ชื่อแพ็กใหม่" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} /></Field>
              <Field label="จำนวนเหรียญ"><Input type="number" value={np.coins} onChange={(e) => setNp({ ...np, coins: +e.target.value })} /></Field>
              <Field label="ราคา (บาท)"><Input type="number" value={np.price_thb} onChange={(e) => setNp({ ...np, price_thb: +e.target.value })} /></Field>
              <Field label="ประเภท"><select className={sel} value={np.kind} onChange={(e) => setNp({ ...np, kind: e.target.value })}><option value="topup">เติมรายครั้ง</option><option value="bundle">แพ็กช่วงชีวิต</option></select></Field>
            </div>
            <Button className="mt-3" onClick={async () => {
              if (!np.name.trim() || np.coins <= 0 || np.price_thb < 0) return toast.error("กรอกชื่อ จำนวนเหรียญ และราคาให้ถูกต้อง");
              const { error } = await supabase.from("packages").insert({ ...np, name: np.name.trim(), sort: 99 });
              if (error) return toast.error("เพิ่มแพ็กเกจไม่สำเร็จ ข้อมูลเดิมยังอยู่");
              toast.success("เพิ่มแพ็กเกจแล้ว");
              inv("admin-pkgs");
              setNp({ ...np, name: "" });
            }}>เพิ่มแพ็กเกจ</Button>
          </ItemRow>
        </div>
      </Panel>

      <Panel icon={Zap} title="ลดราคาช่วงเวลา" hint="Flash Sale" count={sales.data?.length} defaultOpen={false}>
        <div className="grid gap-2">
          {sales.isError && <DataError retry={() => void sales.refetch()} />}
          {(sales.data ?? []).length === 0 && !sales.isLoading && !sales.isError && <EmptyNote>ยังไม่มีโปรลดราคา</EmptyNote>}
          {(sales.data ?? []).map((s) => (
            <ItemRow key={s.id} title={s.title} meta={`ลด ${s.discount_percent}% · ถึง ${when(s.ends_at)}`} aside={<StatusPill tone={s.active ? "ok" : "muted"}>{s.active ? "เปิด" : "ปิด"}</StatusPill>}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="ชื่อโปร"><Input defaultValue={s.title} onBlur={(e) => upd("flash_sales", "id", s.id, { title: e.target.value }, "admin-sales")} /></Field>
                <Field label="ลด (%)"><Input type="number" defaultValue={s.discount_percent} onBlur={(e) => upd("flash_sales", "id", s.id, { discount_percent: +e.target.value }, "admin-sales")} /></Field>
                <Field label="เริ่ม"><Input type="datetime-local" defaultValue={s.starts_at.slice(0, 16)} onBlur={(e) => upd("flash_sales", "id", s.id, { starts_at: new Date(e.target.value).toISOString() }, "admin-sales")} /></Field>
                <Field label="สิ้นสุด"><Input type="datetime-local" defaultValue={s.ends_at.slice(0, 16)} onBlur={(e) => upd("flash_sales", "id", s.id, { ends_at: new Date(e.target.value).toISOString() }, "admin-sales")} /></Field>
              </div>
              <label className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">เปิดใช้โปรนี้<Switch checked={s.active} onCheckedChange={(v) => { upd("flash_sales", "id", s.id, { active: v }, "admin-sales"); inv("flash-sale"); }} /></label>
            </ItemRow>
          ))}
        </div>
      </Panel>

      <Panel icon={TicketPercent} title="โค้ดส่วนลดและแจกเหรียญ" count={codes.data?.length} defaultOpen={false}>
        <div className="grid gap-2">
          {codes.isError && <DataError retry={() => void codes.refetch()} />}
          {(codes.data ?? []).length === 0 && !codes.isLoading && !codes.isError && <EmptyNote>ยังไม่มีโค้ด</EmptyNote>}
          {(codes.data ?? []).map((c) => (
            <ItemRow key={c.code} title={<span className="font-mono tracking-wide">{c.code}</span>} meta={`${c.kind === "discount" ? `ลด ฿${c.amount}` : `แจก ${c.amount} เหรียญ`} · ใช้แล้ว ${c.used_count}/${c.max_uses}`}
              aside={<StatusPill tone={c.active ? "ok" : "muted"}>{c.active ? "ใช้ได้" : "ปิด"}</StatusPill>}>
              <p className="text-xs text-muted-foreground">หมดอายุ: {c.expires_at ? new Date(c.expires_at).toLocaleDateString("th-TH") : "ไม่มีวันหมดอายุ"}</p>
              <label className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">เปิดใช้โค้ดนี้<Switch checked={c.active} onCheckedChange={(v) => upd("promo_codes", "code", c.code, { active: v }, "admin-codes")} /></label>
            </ItemRow>
          ))}
          <ItemRow title={<span className="flex items-center gap-2 text-primary"><Plus className="size-4" /> สร้างโค้ดใหม่</span>}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="โค้ด"><Input placeholder="CODE" value={nc.code} onChange={(e) => setNc({ ...nc, code: e.target.value.toUpperCase() })} /></Field>
              <Field label="ประเภท"><select className={sel} value={nc.kind} onChange={(e) => setNc({ ...nc, kind: e.target.value })}><option value="discount">ลดบาท</option><option value="credit">แจกเหรียญ</option></select></Field>
              <Field label="มูลค่า"><Input type="number" value={nc.amount} onChange={(e) => setNc({ ...nc, amount: +e.target.value })} /></Field>
              <Field label="ใช้ได้กี่ครั้ง"><Input type="number" value={nc.max_uses} onChange={(e) => setNc({ ...nc, max_uses: +e.target.value })} /></Field>
            </div>
            <Button className="mt-3" onClick={async () => { if (nc.code.length < 3) return; const { error } = await supabase.from("promo_codes").insert(nc); if (error) toast.error("โค้ดซ้ำหรือไม่ถูกต้อง"); else { inv("admin-codes"); setNc({ ...nc, code: "" }); } }}>สร้างโค้ด</Button>
          </ItemRow>
        </div>
      </Panel>
    </div>
  );
}
