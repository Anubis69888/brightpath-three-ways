import { InlineLoader } from "@/components/app/BrandLoader";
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
  const pkgs = useQuery({ queryKey: ["admin-pkgs"], queryFn: async () => (await supabase.from("packages").select("*").order("sort")).data ?? [] });
  const sales = useQuery({ queryKey: ["admin-sales"], queryFn: async () => (await supabase.from("flash_sales").select("*").order("created_at")).data ?? [] });
  const codes = useQuery({ queryKey: ["admin-codes"], queryFn: async () => (await supabase.from("promo_codes").select("*").order("created_at", { ascending: false })).data ?? [] });
  const orders = useQuery({ queryKey: ["admin-orders"], queryFn: async () => (await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(100)).data ?? [] });
  const [nc, setNc] = useState({ code: "", kind: "discount", amount: 50, max_uses: 100 });
  const [np, setNp] = useState({ name: "", coins: 100, price_thb: 49, kind: "topup" });
  const inv = (k: string) => qc.invalidateQueries({ queryKey: [k] });

  async function upd(table: "packages" | "flash_sales" | "promo_codes", key: string, id: string, patch: Record<string, unknown>, q: string) {
    const { error } = await supabase.from(table).update(patch as never).eq(key, id);
    if (error) toast.error("บันทึกไม่สำเร็จ"); else inv(q);
  }
  async function viewSlip(path: string) {
    const { data } = await supabase.storage.from("slips").createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }
  async function act(orderId: string, action: "approve" | "reject" | "refund" | "deny_refund") {
    const r = await review({ data: { orderId, action } });
    if (!r.ok) toast.error(r.message); else { toast.success("ดำเนินการแล้ว"); inv("admin-orders"); }
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl text-foreground">จัดการแพ็กเกจและโปรโมชั่น</h1>

      <section className="border-t border-border overflow-x-auto p-4">
        <h2 className="mb-2 text-sm text-foreground">ตรวจสลิป / คืนเงิน</h2>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">วันที่</th><th>แพ็กเกจ</th><th>ยอด</th><th>สถานะ</th><th>สลิป</th><th /></tr></thead>
          <tbody>
            {orders.isLoading && <tr><td colSpan={6}><InlineLoader /></td></tr>}
            {!orders.isLoading && orders.data?.length === 0 && <tr><td colSpan={6} className="py-4 text-center text-muted-foreground">ยังไม่มีรายการชำระเงิน</td></tr>}
            {(orders.data ?? []).map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="py-2">{new Date(o.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}</td>
                <td>{o.package_name}</td><td>฿{o.total_thb}</td>
                <td><span className={o.status === "rejected" ? "text-destructive" : ""}>{ORDER_STATUS[o.status]?.label ?? o.status}</span>{o.admin_note && o.status !== "paid" && <div className="max-w-[220px] text-xs text-muted-foreground">{o.admin_note}</div>}</td>
                <td>{o.slip_path ? <Button size="sm" variant="ghost" onClick={() => viewSlip(o.slip_path!)}>ดูสลิป</Button> : "–"}</td>
                <td className="flex gap-1 py-1">
                  {["pending_review", "awaiting_slip", "rejected"].includes(o.status) && <Button size="sm" variant="success" onClick={() => act(o.id, "approve")}>อนุมัติ</Button>}
                  {o.status === "pending_review" && <Button size="sm" variant="destructive" onClick={() => act(o.id, "reject")}>ปฏิเสธ</Button>}
                  {o.status === "refund_requested" && <><Button size="sm" variant="destructive" onClick={() => act(o.id, "refund")}>คืนเงิน</Button><Button size="sm" variant="soft" onClick={() => act(o.id, "deny_refund")}>ไม่คืน</Button></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="border-t border-border p-4">
        <h2 className="mb-2 text-sm text-foreground">แพ็กเกจ</h2>
        <div className="grid gap-2">
          {pkgs.isLoading && <InlineLoader />}
          {(pkgs.data ?? []).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border-b border-border py-3">
              <Input className="w-48" defaultValue={p.name} onBlur={(e) => upd("packages", "id", p.id, { name: e.target.value }, "admin-pkgs")} />
              <Input className="w-24" type="number" defaultValue={p.coins} onBlur={(e) => upd("packages", "id", p.id, { coins: +e.target.value }, "admin-pkgs")} />
              <span className="text-xs">เหรียญ ฿</span>
              <Input className="w-24" type="number" defaultValue={p.price_thb} onBlur={(e) => upd("packages", "id", p.id, { price_thb: +e.target.value }, "admin-pkgs")} />
              <Input className="w-28" placeholder="ป้าย" defaultValue={p.badge ?? ""} onBlur={(e) => upd("packages", "id", p.id, { badge: e.target.value || null }, "admin-pkgs")} />
              <Switch checked={p.active} onCheckedChange={(v) => upd("packages", "id", p.id, { active: v }, "admin-pkgs")} />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
            <Input className="w-48" placeholder="ชื่อแพ็กใหม่" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
            <Input className="w-24" type="number" value={np.coins} onChange={(e) => setNp({ ...np, coins: +e.target.value })} />
            <Input className="w-24" type="number" value={np.price_thb} onChange={(e) => setNp({ ...np, price_thb: +e.target.value })} />
            <select className="h-10 rounded-lg border border-border bg-card px-2 text-sm" value={np.kind} onChange={(e) => setNp({ ...np, kind: e.target.value })}><option value="topup">เติมรายครั้ง</option><option value="bundle">แพ็กช่วงชีวิต</option></select>
            <Button onClick={async () => { if (!np.name) return; await supabase.from("packages").insert({ ...np, sort: 99 }); inv("admin-pkgs"); setNp({ ...np, name: "" }); }}>เพิ่ม</Button>
          </div>
        </div>
      </section>

      <section className="border-t border-border p-4">
        <h2 className="mb-2 text-sm text-foreground">Flash Sale</h2>
        {(sales.data ?? []).map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-2">
            <Input className="w-48" defaultValue={s.title} onBlur={(e) => upd("flash_sales", "id", s.id, { title: e.target.value }, "admin-sales")} />
            <Input className="w-20" type="number" defaultValue={s.discount_percent} onBlur={(e) => upd("flash_sales", "id", s.id, { discount_percent: +e.target.value }, "admin-sales")} /><span className="text-xs">%</span>
            <Input className="w-52" type="datetime-local" defaultValue={s.starts_at.slice(0, 16)} onBlur={(e) => upd("flash_sales", "id", s.id, { starts_at: new Date(e.target.value).toISOString() }, "admin-sales")} />
            <Input className="w-52" type="datetime-local" defaultValue={s.ends_at.slice(0, 16)} onBlur={(e) => upd("flash_sales", "id", s.id, { ends_at: new Date(e.target.value).toISOString() }, "admin-sales")} />
            <Switch checked={s.active} onCheckedChange={(v) => { upd("flash_sales", "id", s.id, { active: v }, "admin-sales"); inv("flash-sale"); }} />
          </div>
        ))}
      </section>

      <section className="border-t border-border overflow-x-auto p-4">
        <h2 className="mb-2 text-sm text-foreground">โค้ดส่วนลด / เครดิตฟรี</h2>
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">โค้ด</th><th>ประเภท</th><th>มูลค่า</th><th>ใช้แล้ว</th><th>หมดอายุ</th><th>เปิด</th></tr></thead>
          <tbody>
            {(codes.data ?? []).map((c) => (
              <tr key={c.code} className="border-t border-border">
                <td className="py-2 font-medium">{c.code}</td><td>{c.kind === "discount" ? "ลดบาท" : "แจกเหรียญ"}</td><td>{c.amount}</td>
                <td>{c.used_count}/{c.max_uses}</td><td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString("th-TH") : "–"}</td>
                <td><Switch checked={c.active} onCheckedChange={(v) => upd("promo_codes", "code", c.code, { active: v }, "admin-codes")} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input className="w-40" placeholder="CODE" value={nc.code} onChange={(e) => setNc({ ...nc, code: e.target.value.toUpperCase() })} />
          <select className="h-10 rounded-lg border border-border bg-card px-2 text-sm" value={nc.kind} onChange={(e) => setNc({ ...nc, kind: e.target.value })}><option value="discount">ลดบาท</option><option value="credit">แจกเหรียญ</option></select>
          <Input className="w-24" type="number" value={nc.amount} onChange={(e) => setNc({ ...nc, amount: +e.target.value })} />
          <Input className="w-24" type="number" value={nc.max_uses} onChange={(e) => setNc({ ...nc, max_uses: +e.target.value })} />
          <Button onClick={async () => { if (nc.code.length < 3) return; const { error } = await supabase.from("promo_codes").insert(nc); if (error) toast.error("โค้ดซ้ำหรือไม่ถูกต้อง"); else { inv("admin-codes"); setNc({ ...nc, code: "" }); } }}>สร้างโค้ด</Button>
        </div>
      </section>
    </div>
  );
}
