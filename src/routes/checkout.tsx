import { BrandLoader } from "@/components/app/BrandLoader";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Clock, CreditCard, Smartphone, QrCode, Upload, XCircle, Coins } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { SignInCard } from "@/components/app/SignInCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { useFlashSale, usePackages } from "@/lib/queries";
import { createOrder, getOrderPayment, redeemCode, requestRefund, submitSlip } from "@/lib/wallet.functions";
import { applyDiscount, flashPrice } from "@/lib/rules";
import { ResumePendingButton } from "@/components/app/ResumePendingButton";
import { DataError } from "@/components/app/DataStatus";
import { cn } from "@/lib/utils";

type Search = { pkg?: string; order?: string };

export const Route = createFileRoute("/checkout")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const o: Search = {};
    if (typeof s["pkg"] === "string") o.pkg = s["pkg"];
    if (typeof s["order"] === "string") o.order = s["order"];
    return o;
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ชำระเงิน — ChatBuddy" },
      { name: "description", content: "ชำระเงินด้วยพร้อมเพย์ แนบสลิป แล้วรับเหรียญเข้าบัญชี" },
      { property: "og:title", content: "ชำระเงิน — ChatBuddy" },
      { property: "og:description", content: "ชำระด้วยพร้อมเพย์ QR ง่าย ปลอดภัย" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

const METHODS = [
  { key: "promptpay", label: "พร้อมเพย์ QR", icon: QrCode, ready: true },
  { key: "card", label: "บัตรเครดิต/เดบิต", icon: CreditCard, ready: false },
  { key: "truemoney", label: "TrueMoney Wallet", icon: Smartphone, ready: false },
] as const;

function Checkout() {
  const { pkg: pkgId, order: orderId } = Route.useSearch();
  const { user, loading } = useAuth();
  if (loading) return <MobileShell nav={false}><BrandLoader /></MobileShell>;
  if (!user) {
    return (
      <MobileShell nav={false}>
        <PageHeader title="ชำระเงิน" back />
        <SignInCard redirect="/wallet" />
      </MobileShell>
    );
  }
  return orderId ? <PayOrder orderId={orderId} /> : <NewOrder {...(pkgId ? { pkgId } : {})} />;
}

function NewOrder({ pkgId }: { pkgId?: string }) {
  const packages = usePackages();
  const sale = useFlashSale();
  const navigate = useNavigate();
  const create = useServerFn(createOrder);
  const check = useServerFn(redeemCode);
  const [method, setMethod] = useState<"promptpay" | "card" | "truemoney">("promptpay");
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState<{ code: string; amount: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("cb_discount_code");
    if (saved) setCode(saved);
  }, []);

  const pkg = packages.data?.find((p) => p.id === pkgId);
  if (packages.isLoading) return <MobileShell nav={false}><BrandLoader /></MobileShell>;
  if (packages.isError) return <MobileShell nav={false}><DataError retry={() => void packages.refetch()} /></MobileShell>;
  if (!pkg) {
    return (
      <MobileShell nav={false}>
        <PageHeader title="ชำระเงิน" back />
        <p className="surface p-4 text-sm text-muted-foreground">ไม่พบแพ็กเกจ <Link to="/wallet" className="text-primary">กลับไปเลือกแพ็กเกจ</Link></p>
      </MobileShell>
    );
  }
  const price = flashPrice(pkg.price_thb, sale.data?.discount_percent);
  const totals = applyDiscount(price, discount?.amount ?? 0);

  async function applyCode() {
    if (!code.trim()) return;
    setBusy(true);
    try {
      const r = await check({ data: { code: code.trim() } });
      if (!r.ok) return toast.error(r.message);
      if (r.kind !== "discount") {
        toast.success(`โค้ดนี้ให้ ${r.amount} เหรียญฟรี เข้ากระเป๋าแล้ว`);
        setCode("");
        return;
      }
      setDiscount({ code: r.code, amount: r.amount });
      toast.success(`ลด ฿${r.amount}`);
    } catch {
      toast.error("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    try {
      const r = await create({ data: { packageId: pkg!.id, method, ...(discount ? { code: discount.code } : {}) } });
      if (!r.ok) return toast.error(r.message);
      sessionStorage.removeItem("cb_discount_code");
      navigate({ to: "/checkout", search: { order: r.orderId }, replace: true });
    } catch {
      toast.error("สร้างรายการชำระเงินไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title="ชำระเงิน" back />
      <section className="surface mb-4 p-4">
        <p className="text-xs text-muted-foreground">แพ็กเกจที่เลือก</p>
        <div className="flex items-center justify-between">
          <p className="font-display text-lg text-foreground">{pkg.name}</p>
          <p className="flex items-center gap-1 text-sm text-foreground"><Coins className="size-4 text-gold" /> {pkg.coins.toLocaleString()}</p>
        </div>
      </section>

      <h2 className="mb-2 text-sm text-foreground">ช่องทางชำระเงิน</h2>
      <div className="mb-4 grid gap-2">
        {METHODS.map((m) => (
          <Button variant="ghost"
            key={m.key}
            disabled={!m.ready}
            onClick={() => setMethod(m.key)}
            className={cn("surface h-auto min-h-16 flex items-center gap-3 p-4 text-left", method === m.key && "!border-primary ring-2 ring-primary/30", !m.ready && "opacity-55")}
          >
            <m.icon className="size-5 text-primary" />
            <span className="flex-1 text-sm text-foreground">{m.label}</span>
            {!m.ready && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-secondary-foreground">เร็ว ๆ นี้</span>}
          </Button>
        ))}
      </div>

      <section className="surface mb-4 p-4">
        <div className="mb-3 flex gap-2">
          <Input value={code} maxLength={40} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="โค้ดส่วนลด" />
          <Button variant="soft" onClick={applyCode}>ใช้</Button>
        </div>
        <dl className="grid gap-1 text-sm">
          <div className="flex justify-between text-muted-foreground"><dt>ราคา</dt><dd>฿{pkg.price_thb}</dd></div>
          {price !== pkg.price_thb && <div className="flex justify-between text-muted-foreground"><dt>Flash Sale</dt><dd>-฿{pkg.price_thb - price}</dd></div>}
          {totals.discount > 0 && <div className="flex justify-between text-muted-foreground"><dt>โค้ด {discount?.code}</dt><dd>-฿{totals.discount}</dd></div>}
          <div className="mt-1 flex justify-between border-t border-border pt-2 font-display text-lg text-foreground"><dt>ยอดสุทธิ</dt><dd className="text-primary">฿{totals.total}</dd></div>
        </dl>
      </section>

      <Button variant="hero" size="xl" className="w-full" onClick={confirm} disabled={busy}>ยืนยันการชำระเงิน</Button>
    </MobileShell>
  );
}

function PayOrder({ orderId }: { orderId: string }) {
  const getPay = useServerFn(getOrderPayment);
  const sendSlip = useServerFn(submitSlip);
  const refund = useServerFn(requestRefund);
  const qc = useQueryClient();
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const q = useQuery({
    queryKey: ["order-pay", orderId],
    queryFn: () => getPay({ data: { orderId } }),
    refetchInterval: (query) => (query.state.data?.order.status === "pending_review" ? 5000 : false),
  });

  const status = q.data?.order.status;
  useEffect(() => {
    if (status === "paid") {
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["ledger"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    }
  }, [status, qc]);

  if (q.isLoading) return <MobileShell nav={false}><BrandLoader /></MobileShell>;
  if (q.isError) return <MobileShell nav={false}><DataError retry={() => void q.refetch()} /></MobileShell>;
  if (!q.data) {
    return (
      <MobileShell nav={false}>
        <PageHeader title="ชำระเงิน" back />
        <p className="surface p-4 text-sm text-muted-foreground">ไม่พบรายการนี้</p>
      </MobileShell>
    );
  }
  const { order, payload, payeeName } = q.data;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const f = input.files?.[0];
    if (!f || !user) return;
    if (!f.type.startsWith("image/")) return toast.error("แนบไฟล์รูปภาพสลิปเท่านั้น");
    if (f.size > 5 * 1024 * 1024) return toast.error("ไฟล์ใหญ่เกิน 5MB");
    setUploading(true);
    try {
      const ext = f.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${user.id}/${order.id}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("slips").upload(path, f, { contentType: f.type });
      if (up.error) return toast.error("อัปโหลดสลิปไม่สำเร็จ");
      const r = await sendSlip({ data: { orderId: order.id, slipPath: path } });
      if (!r.ok) { q.refetch(); return toast.error(r.message); }
      toast.success(r.message);
      q.refetch();
    } catch {
      toast.error("เชื่อมต่อไม่สำเร็จ ลองส่งสลิปอีกครั้ง");
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  if (order.status === "paid" || order.status === "refund_requested" || order.status === "refunded") {
    return (
      <MobileShell nav={false}>
        <div className="animate-pop flex flex-col items-center pt-10 text-center">
          <CheckCircle2 className="size-20 text-success" />
          <h1 className="mt-3 text-2xl text-foreground">{order.status === "refunded" ? "คืนเงินแล้ว" : "ชำระเงินสำเร็จ!"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{order.package_name} · ฿{order.total_thb}</p>
          {order.status !== "refunded" && <p className="mt-3 flex items-center gap-1 font-display text-3xl text-primary"><Coins className="size-7 text-gold" /> +{order.coins.toLocaleString()}</p>}
          {order.status === "refund_requested" && <p className="mt-2 text-xs text-muted-foreground">ส่งคำขอคืนเงินแล้ว รอทีมงานตรวจสอบ</p>}
          <div className="mt-8 grid w-full gap-2">
            <ResumePendingButton />
            <Button asChild variant="soft"><Link to="/home">กลับหน้าหลัก</Link></Button>
            <Button asChild variant="soft"><Link to="/wallet">ดูกระเป๋าเครดิต</Link></Button>
            {order.status === "paid" && (
              <Button variant="ghost" size="sm" onClick={async () => { const r = await refund({ data: { orderId: order.id } }); if (r.ok) { toast.success("ส่งคำขอคืนเงินแล้ว"); q.refetch(); } else toast.error(r.message); }}>
                มีปัญหา? ขอคืนเงิน
              </Button>
            )}
          </div>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell nav={false}>
      <PageHeader title="สแกนจ่ายพร้อมเพย์" subtitle={order.package_name} back />
      <section className="surface mb-4 flex flex-col items-center p-5">
        <p className="text-xs text-muted-foreground">ยอดชำระ</p>
        <p className="font-display text-3xl text-primary">฿{order.total_thb.toLocaleString()}</p>
        {payload ? (
          <div className="mt-3 rounded-lg bg-card p-3 ring-1 ring-border">
            <QRCodeSVG value={payload} size={220} level="M" />
          </div>
        ) : (
          <p className="mt-3 text-sm text-destructive">ยังไม่ได้ตั้งค่าบัญชีรับเงิน</p>
        )}
        {payeeName && <p className="mt-2 text-sm text-foreground">ชื่อบัญชี: {payeeName}</p>}
        <p className="mt-1 text-center text-xs text-muted-foreground">เปิดแอปธนาคาร สแกน QR แล้วโอนตามยอดนี้</p>
      </section>

      {order.status === "pending_review" ? (
        <section className="surface flex items-center gap-3 p-4">
          <Clock className="size-8 text-gold-foreground" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">กำลังตรวจสอบสลิป</p>
            <p className="text-xs text-muted-foreground">เหรียญจะเข้าบัญชีอัตโนมัติเมื่อยืนยันแล้ว หน้านี้จะอัปเดตเอง</p>
          </div>
        </section>
      ) : (
        <>
          {order.status === "rejected" && (
            <p className="mb-3 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <XCircle className="size-4" /> สลิปไม่ผ่าน: {order.admin_note ?? "กรุณาแนบใหม่"}
            </p>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <Button variant="hero" size="xl" className="w-full" onClick={() => fileRef.current?.click()} disabled={uploading || !payload}>
            <Upload /> {uploading ? "กำลังอัปโหลด..." : "แนบสลิปการโอน"}
          </Button>
        </>
      )}
    </MobileShell>
  );
}
