import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  MoreVertical,
  PlusSquare,
  RefreshCw,
  Share,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/app/MobileShell";
import { usePwaInstall } from "@/lib/pwa-install";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import mascot from "@/assets/mascot.webp";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: "ติดตั้งแอป ChatBuddy — ใช้งานได้ทุกอุปกรณ์" },
      {
        name: "description",
        content:
          "ติดตั้ง ChatBuddy บน iPhone, Android หรือคอมพิวเตอร์ เปิดจากหน้าจอหลักและกลับเข้าหน้าที่เคยใช้แบบออฟไลน์",
      },
      { property: "og:title", content: "ติดตั้งแอป ChatBuddy" },
      {
        property: "og:description",
        content: "เพิ่ม ChatBuddy ลงหน้าจอหลัก เข้าถึงเพื่อนคู่คิดได้รวดเร็วบนทุกอุปกรณ์",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DownloadPage,
});

const benefits = [
  {
    icon: Smartphone,
    title: "เปิดได้ทันที",
    description: "เพิ่มไอคอนไว้บนหน้าจอหลัก ไม่ต้องค้นหาในเบราว์เซอร์",
  },
  {
    icon: WifiOff,
    title: "กลับมาออฟไลน์ได้",
    description: "เปิดแอปและหน้าที่เคยเข้าชมได้ แม้ไม่มีอินเทอร์เน็ต",
  },
  {
    icon: RefreshCw,
    title: "อัปเดตอัตโนมัติ",
    description: "รับเวอร์ชันล่าสุดเมื่อเชื่อมต่ออินเทอร์เน็ต โดยไม่ต้องผ่านแอปสโตร์",
  },
] as const;

function DownloadPage() {
  const { canInstall, installed, isIOS, isBrave, install } = usePwaInstall();
  const [pending, setPending] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  async function handleInstall() {
    setPending(true);
    try {
      const outcome = await install();
      if (outcome === "accepted") {
        toast.success("กำลังติดตั้ง ChatBuddy ลงบนอุปกรณ์ของคุณ");
      } else if (outcome === "dismissed") {
        toast.info("ยังไม่ได้ติดตั้ง คุณสามารถใช้เมนูของเบราว์เซอร์ได้ทุกเมื่อ");
        setShowGuide(true);
      } else {
        setShowGuide(true);
        toast.info(
          isIOS
            ? "บน iPhone หรือ iPad ให้ติดตั้งผ่านปุ่มแชร์ใน Safari"
            : isBrave
              ? "Brave บน Android ไม่รองรับปุ่มติดตั้งจากหน้าเว็บ โปรดใช้เมนู ⋮ แล้วเลือกเพิ่มลงหน้าจอหลัก"
              : "เปิดเมนูของเบราว์เซอร์ แล้วเลือกติดตั้งแอปหรือเพิ่มลงหน้าจอหลัก",
        );
        requestAnimationFrame(() =>
          document
            .getElementById("install-guide")
            ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
      }
    } catch {
      setShowGuide(true);
      toast.error("เปิดหน้าต่างติดตั้งไม่สำเร็จ กรุณาใช้ขั้นตอนด้านล่าง");
    } finally {
      setPending(false);
    }
  }

  return (
    <MobileShell nav={false}>
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img src={mascot} alt="" className="size-9 rounded-xl object-cover" />
          <span className="truncate font-display text-lg text-foreground">
            ChatBuddy<span className="text-primary">.</span>
          </span>
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link to="/home">
            <ArrowLeft /> กลับเข้าแอป
          </Link>
        </Button>
      </header>

      <section className="surface mb-6 overflow-hidden p-6 text-center sm:p-8">
        <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          แอปสำหรับทุกอุปกรณ์
        </span>
        <img
          src="/icons/pwa-192.png"
          alt="ไอคอนแอป ChatBuddy"
          className="mx-auto my-6 size-32 rounded-[28px] shadow-card sm:size-36"
        />
        <h1 className="text-balance text-3xl text-foreground sm:text-4xl">
          ติดตั้ง ChatBuddy
          <br />
          ไว้ข้างคุณ
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
          เพื่อนคู่คิดที่เข้าถึงได้ง่ายเหมือนแอปทั่วไป โดยไม่ต้องดาวน์โหลดจากแอปสโตร์
        </p>
        <Button
          type="button"
          variant={installed ? "soft" : "hero"}
          size="xl"
          className="mt-6 w-full sm:w-auto sm:min-w-64"
          onClick={() => void handleInstall()}
          disabled={installed || pending}
        >
          {installed ? <Check className="size-5" /> : <Download className="size-5" />}
          {installed
            ? "ติดตั้งบนอุปกรณ์นี้แล้ว"
            : pending
              ? "กำลังเปิดหน้าต่างติดตั้ง..."
              : "ติดตั้ง ChatBuddy"}
        </Button>
        <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
          {installed
            ? "เปิด ChatBuddy ได้จากไอคอนบนอุปกรณ์ของคุณ"
            : canInstall
              ? "อุปกรณ์นี้พร้อมติดตั้งแล้ว กดปุ่มเพื่อเปิดหน้าต่างติดตั้งได้ทันที"
              : isBrave
                ? "Brave บน Android ต้องติดตั้งผ่านเมนู ⋮ เนื่องจากเบราว์เซอร์ไม่เปิดสิทธิ์ให้ปุ่มในเว็บ"
                : "หากไม่เห็นหน้าต่างติดตั้ง ให้ทำตามขั้นตอนสำหรับอุปกรณ์ของคุณด้านล่าง"}
        </p>
      </section>

      <section aria-labelledby="benefits-title">
        <h2 id="benefits-title">ทำไมควรติดตั้งแอป</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {benefits.map(({ icon: Icon, title, description }) => (
            <article key={title} className="surface p-4">
              <span className="mb-3 grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                <Icon className="size-5" />
              </span>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="install-guide"
        className={cn("surface scroll-mt-6 p-5", showGuide && "border-primary")}
        aria-labelledby="guide-title"
      >
        <h2 id="guide-title" className="text-lg text-foreground">
          วิธีติดตั้งด้วยตัวเอง
        </h2>
        <p className="mb-4 text-xs text-muted-foreground">
          ขั้นตอนอาจต่างกันเล็กน้อยตามเบราว์เซอร์และรุ่นของอุปกรณ์
        </p>
        <div className="grid gap-3">
          <details className="rounded-2xl border border-border bg-muted/50 p-4" open={isIOS}>
            <summary className="cursor-pointer font-medium text-foreground">
              iPhone และ iPad
            </summary>
            <ol className="mt-3 grid gap-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary">
                  1
                </span>
                <span>
                  เปิดหน้านี้ใน <strong className="font-medium text-foreground">Safari</strong>
                </span>
              </li>
              <li className="flex gap-3">
                <Share className="size-5 shrink-0 text-primary" />
                <span>
                  แตะปุ่ม <strong className="font-medium text-foreground">แชร์</strong>{" "}
                  บนแถบเครื่องมือ
                </span>
              </li>
              <li className="flex gap-3">
                <PlusSquare className="size-5 shrink-0 text-primary" />
                <span>
                  เลือก <strong className="font-medium text-foreground">เพิ่มลงในหน้าจอโฮม</strong>{" "}
                  แล้วแตะ “เพิ่ม”
                </span>
              </li>
            </ol>
          </details>
          <details className="rounded-2xl border border-border bg-muted/50 p-4" open={!isIOS}>
            <summary className="cursor-pointer font-medium text-foreground">
              Android และคอมพิวเตอร์
            </summary>
            <ol className="mt-3 grid gap-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <MoreVertical className="size-5 shrink-0 text-primary" />
                <span>
                  {isBrave
                    ? "เปิดเมนู ⋮ ของ Brave"
                    : "เปิดเมนูของ Chrome หรือเบราว์เซอร์ที่ใช้อยู่"}
                </span>
              </li>
              <li className="flex gap-3">
                <Download className="size-5 shrink-0 text-primary" />
                <span>
                  เลือก <strong className="font-medium text-foreground">ติดตั้งแอป</strong> หรือ{" "}
                  <strong className="font-medium text-foreground">เพิ่มลงหน้าจอหลัก</strong>
                </span>
              </li>
              <li className="flex gap-3">
                <Check className="size-5 shrink-0 text-primary" />
                <span>ยืนยันการติดตั้ง แล้วเปิดจากไอคอน ChatBuddy</span>
              </li>
            </ol>
          </details>
        </div>
      </section>

      <aside className="mb-6 flex gap-3 rounded-2xl border border-border bg-secondary/60 p-4 text-xs text-secondary-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <p>
          <strong className="font-medium text-foreground">เรื่องการใช้งานออฟไลน์:</strong>{" "}
          แอปจะจำหน้าที่คุณเคยเปิดไว้ แต่การถาม AI การซิงก์บัญชี
          และการชำระเงินยังต้องใช้อินเทอร์เน็ต
        </p>
      </aside>
    </MobileShell>
  );
}
