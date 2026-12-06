import { DataError } from "@/components/app/DataStatus";
import { InlineLoader } from "@/components/app/BrandLoader";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Coins, Ticket, LifeBuoy, Zap, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { SignInCard } from "@/components/app/SignInCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { ORDER_STATUS, useFlashSale, useFreeQuota, useLedger, useMyOrders, usePackages, useSettings, useWallet } from "@/lib/queries";
import { borrowCredits, redeemCode } from "@/lib/wallet.functions";
import { flashPrice } from "@/lib/rules";
import { ResumePendingButton } from "@/components/app/ResumePendingButton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "กระเป๋าเครดิตและแพ็กเกจ — ChatBuddy" },
      { name: "description", content: "เติมเหรียญรายครั้งไม่มีวันหมดอายุ เลือกแพ็กเกจตามช่วงชีวิต ใช้โค้ดส่วนลด และยืมเหรียญฉุกเฉิน" },
      { property: "og:title", content: "กระเป๋าเครดิตและแพ็กเกจ — ChatBuddy" },
      { property: "og:description", content: "เหรียญไม่มีวันหมดอายุ เริ่มต้น 50 เหรียญ ฿29" },
    ],
  }),
  component: WalletPage,
});

const THEME: Record<string, string> = { sky: "bg-gradient-sky", rose: "bg-gradient-rose", gold: "bg-gradient-gold", violet: "bg-gradient-violet" };

function WalletPage() {
  const { user } = useAuth();
  const wallet = useWallet();
  const quota = useFreeQuota();
  const packages = usePackages();
  const sale = useFlashSale();
  const ledger = useLedger();
  const orders = useMyOrders();
  const settings = useSettings();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const redeem = useServerFn(redeemCode);
  const borrow = useServerFn(borrowCredits);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [borrowBusy, setBorrowBusy] = useState(false);

  const topups = (packages.data ?? []).filter((p) => p.kind === "topup");
  const bundles = (packages.data ?? []).filter((p) => p.kind === "bundle");

  async function applyCode() {
    if (!code.trim()) return;
    setBusy(true);
    try {
      const r = await redeem({ data: { code: code.trim() } });
      if (!r.ok) return toast.error(r.message);
      if (r.kind === "credit") {
        toast.success(`รับ ${r.amount} เหรียญจากโค้ด ${r.code} แล้ว!`);
        qc.invalidateQueries({ queryKey: ["wallet"] });
        qc.invalidateQueries({ queryKey: ["ledger"] });
        setCode("");
      } else {
        sessionStorage.setItem("cb_discount_code", r.code);
        toast.success(`โค้ดลด ฿${r.amount} พร้อมใช้ เลือกแพ็กเกจแล้วไปชำระเงินได้เลย`);
      }
    } catch {
      toast.error("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  async function doBorrow() {
    setBorrowBusy(true);
    try {
      const r = await borrow();
      if (!r.ok) return toast.error(r.message);
      toast.success(`ยืมฉุกเฉิน ${r.amount} เหรียญแล้ว เติมครั้งหน้าจะหักคืนอัตโนมัติ`);
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["ledger"] });
    } catch {
      toast.error("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBorrowBusy(false);
    }
  }

  function buy(id: string) {
    if (!user) {
      navigate({ to: "/auth", search: { redirect: "/wallet" } });
      return;
    }
    navigate({ to: "/checkout", search: { pkg: id } });
  }

  return (
    <MobileShell>
      <PageHeader title="กระเป๋าเครดิต" subtitle="เหรียญไม่มีวันหมดอายุ" />

      {!user ? (
        <div className="mb-4"><SignInCard title="สมัครเพื่อมีกระเป๋าเหรียญ" desc="สมัครฟรีรับทันที 20 เหรียญ" redirect="/wallet" /></div>
      ) : (
        <section className="mb-4 rounded-lg bg-hero p-5 text-primary-foreground shadow-glow">
          <p className="text-sm opacity-80">เหรียญคงเหลือ</p>
          <p className="flex items-center gap-2 font-display text-4xl"><Coins className="size-8 text-gold" /> {(wallet.data?.balance ?? 0).toLocaleString()}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-primary-foreground/15 px-2.5 py-1">ฟรีวันนี้ {quota.data?.remaining ?? "–"}/{quota.data?.limit ?? "–"}</span>
            {(wallet.data?.borrowed ?? 0) > 0 && <span className="rounded-full bg-gold/30 px-2.5 py-1">ค้างคืนฉุกเฉิน {wallet.data?.borrowed}</span>}
          </div>
        </section>
      )}

      {user && <div className="mb-4 empty:hidden"><ResumePendingButton /></div>}

      {sale.data && (
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-gradient-gold p-3 text-gold-foreground shadow-soft">
          <Zap className="size-5" />
          <div className="flex-1 text-sm"><b>{sale.data.title}</b> ลด {sale.data.discount_percent}% ทุกแพ็ก ถึง {new Date(sale.data.ends_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}</div>
        </div>
      )}

      <h2 className="mb-2 text-base text-foreground">เติมรายครั้ง</h2>
      {packages.isLoading && <InlineLoader label="กำลังโหลดแพ็กเกจ..." />}
      {packages.isError && <DataError retry={() => void packages.refetch()} />}
      {!packages.isLoading && !packages.isError && topups.length === 0 && <p className="surface mb-5 p-5 text-sm text-muted-foreground">ยังไม่มีแพ็กเติมเหรียญที่เปิดขาย</p>}
      <div className="mb-5 grid grid-cols-2 gap-2.5">
        {topups.map((p) => {
          const price = flashPrice(p.price_thb, sale.data?.discount_percent);
          return (
            <Button variant="ghost" key={p.id} onClick={() => buy(p.id)} className="surface h-auto min-h-36 relative flex flex-col items-center gap-1 p-4 transition-transform active:scale-[0.98]">
              {p.badge && <span className="absolute -top-2 rounded-full bg-gradient-primary px-2 py-0.5 text-[10px] text-primary-foreground">{p.badge}</span>}
              <span className="text-xs font-medium text-primary">{p.name}</span>
              <Coins className="size-7 text-gold" />
              <span className="font-display text-lg text-foreground">{p.coins.toLocaleString()} เหรียญ</span>
              <span className="text-sm text-primary">
                {price !== p.price_thb && <s className="mr-1 text-muted-foreground">฿{p.price_thb}</s>}฿{price}
              </span>
              {p.description && <span className="whitespace-normal text-center text-[11px] leading-snug text-muted-foreground">{p.description}</span>}
            </Button>
          );
        })}
      </div>

      <h2 className="mb-2 text-base text-foreground">แพ็กเกจตามช่วงชีวิต</h2>
      {!packages.isLoading && !packages.isError && bundles.length === 0 && <p className="surface mb-5 p-5 text-sm text-muted-foreground">ยังไม่มีแพ็กเกจช่วงชีวิตที่เปิดขาย</p>}
      <div className="mb-5 grid gap-2.5">
        {bundles.map((p) => {
          const price = flashPrice(p.price_thb, sale.data?.discount_percent);
          return (
            <Button variant="ghost" key={p.id} onClick={() => buy(p.id)} className={cn(THEME[p.theme] ?? "bg-gradient-violet", "h-auto whitespace-normal flex items-center gap-3 rounded-lg border border-border p-4 text-left shadow-none transition-transform active:scale-[0.99]")}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-display text-foreground">{p.name}</p>
                  {p.badge && <span className="rounded-full bg-card px-2 py-0.5 text-[10px] text-primary">{p.badge}</span>}
                </div>
                <p className="text-xs text-foreground/70">{p.description}</p>
                <p className="mt-1 text-sm text-foreground">{p.coins.toLocaleString()} เหรียญ</p>
              </div>
              <span className="rounded-lg bg-card px-3 py-2 text-center font-display text-primary">
                {price !== p.price_thb && <s className="block text-[11px] text-muted-foreground">฿{p.price_thb}</s>}฿{price}
              </span>
            </Button>
          );
        })}
      </div>

      {user && (
        <>
          <section className="surface mb-3 p-4">
            <h2 className="mb-2 flex items-center gap-2 text-sm text-foreground"><Ticket className="size-4 text-primary" /> โค้ดส่วนลด / รับเหรียญฟรี</h2>
            <div className="flex gap-2">
              <Input value={code} maxLength={40} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="กรอกโค้ด" />
              <Button onClick={applyCode} disabled={busy}>ใช้โค้ด</Button>
            </div>
          </section>

          <section className="surface mb-5 flex items-center gap-3 p-4">
            <LifeBuoy className="size-8 shrink-0 text-rose" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">ยืมเหรียญฉุกเฉิน</p>
              <p className="text-xs text-muted-foreground">ยืมได้ {settings.data?.borrow_amount ?? 20} เหรียญ หักคืนอัตโนมัติตอนเติมครั้งถัดไป</p>
            </div>
            <Button variant="gold" size="sm" onClick={doBorrow} disabled={borrowBusy || (wallet.data?.borrowed ?? 0) > 0}>{borrowBusy ? "กำลังยืม..." : "ยืมเลย"}</Button>
          </section>

          {(orders.data?.length ?? 0) > 0 && (
            <section className="mb-5">
              <h2 className="mb-2 text-base text-foreground">รายการชำระเงิน</h2>
              <div className="grid gap-2">
                {(orders.data ?? []).map((o) => {
                  const st = ORDER_STATUS[o.status] ?? { label: o.status, tone: "muted" as const };
                  return (
                    <Link key={o.id} to="/checkout" search={{ order: o.id }} className="surface flex items-center gap-3 p-3">
                      <div className="flex-1">
                        <p className="text-sm text-foreground">{o.package_name}</p>
                        <p className="text-[11px] text-muted-foreground">{new Date(o.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })} · ฿{o.total_thb}</p>
                      </div>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px]",
                        st.tone === "ok" && "bg-success text-success-foreground",
                        st.tone === "warn" && "bg-gradient-gold text-gold-foreground",
                        st.tone === "bad" && "bg-destructive text-destructive-foreground",
                        st.tone === "muted" && "bg-secondary text-secondary-foreground")}>{st.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <section id="history">
            <h2 className="mb-2 text-base text-foreground">ประวัติเหรียญ</h2>
            {ledger.isLoading ? <InlineLoader /> : ledger.isError ? <DataError retry={() => void ledger.refetch()} /> : (ledger.data?.length ?? 0) === 0 ? (
              <p className="surface p-4 text-center text-sm text-muted-foreground">ยังไม่มีรายการ</p>
            ) : (
              <div className="surface divide-y divide-border">
                {(ledger.data ?? []).map((l) => (
                  <div key={l.id} className="flex items-center gap-3 px-4 py-2.5">
                    {l.delta > 0 ? <ArrowDownLeft className="size-4 text-success" /> : <ArrowUpRight className="size-4 text-rose" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-foreground">{l.description ?? l.kind}</p>
                      <p className="text-[11px] text-muted-foreground">{new Date(l.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}</p>
                    </div>
                    <span className={cn("font-display text-sm", l.delta > 0 ? "text-success" : "text-rose")}>{l.delta > 0 ? "+" : ""}{l.delta}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </MobileShell>
  );
}
