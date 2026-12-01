import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Glyph } from "@/components/app/Glyph";
import { ChevronRight, Coins } from "lucide-react";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { CoinBadge } from "@/components/app/CoinBadge";
import { useSettings } from "@/lib/queries";
import mascot from "@/assets/mascot.webp";

export const Route = createFileRoute("/toolkits")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "โหมดกู้วิกฤตเฉพาะทาง — ChatBuddy" },
      { name: "description", content: "จำลองแชทและความขัดแย้ง ตัดสินใจเด็ดขาด และเริ่มงานใน 3 นาที เครื่องมือเฉพาะทางเมื่อเจอสถานการณ์ยาก" },
      { property: "og:title", content: "โหมดกู้วิกฤตเฉพาะทาง — ChatBuddy" },
      { property: "og:description", content: "เครื่องมือเฉพาะทางเมื่อเจอสถานการณ์ยาก" },
    ],
  }),
  component: ToolkitsLayout,
});

export const TOOLS = [
  { key: "chat_sim", emoji: "🗨️", title: "จำลองแชทและความขัดแย้ง", desc: "ร่างข้อความตอบ ทำนายปฏิกิริยาอีกฝ่าย ก่อนส่งจริง", bg: "bg-gradient-rose" },
  { key: "tie_breaker", emoji: "⚖️", title: "ตัดสินใจเด็ดขาด", desc: "ลังเลระหว่างตัวเลือก? ให้คะแนนแล้วฟันธงให้", bg: "bg-gradient-violet" },
  { key: "starter", emoji: "⏱️", title: "เริ่มงานใน 3 นาที", desc: "ย่อยงานที่ไม่อยากทำให้เล็กจนเริ่มได้ทันที", bg: "bg-gradient-sky" },
] as const;

function ToolkitsLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path !== "/toolkits") return <Outlet />;
  return <ToolkitsIndex />;
}

function ToolkitsIndex() {
  const settings = useSettings();
  return (
    <MobileShell>
      <PageHeader title="กู้วิกฤตเฉพาะทาง" subtitle="เครื่องมือพิเศษ เมื่อเรื่องยากเกินกว่าคำตอบสั้น ๆ" right={<CoinBadge />} />
      <div className="mb-6 flex items-center gap-5 border-b border-border pb-6">
        <img src={mascot} alt="บัดดี้" className="size-20 shrink-0 rounded-lg object-cover" />
        <div><p className="font-display text-xl text-foreground">เรื่องยาก ไม่ต้องคิดคนเดียว</p><p className="mt-2 text-sm text-muted-foreground">ซ้อมก่อนคุยจริง ชั่งใจก่อนตัดสินใจ หรือเริ่มจากก้าวแรก</p></div>
      </div>
      <div className="grid gap-3">
        {TOOLS.map((t) => (
          <Link key={t.key} to="/toolkits/$tool" params={{ tool: t.key }} className="tool-row">
            <Glyph e={t.emoji} size="lg" className={t.bg} />
            <div className="min-w-0 flex-1">
              <p className="font-display text-base text-foreground">{t.title}</p>
              <p className="text-xs text-foreground/70">{t.desc}</p>
              <p className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Coins className="size-3" /> {settings.data?.cost_toolkit ?? 10} เหรียญ / ครั้ง
              </p>
            </div>
            <ChevronRight className="size-5 text-foreground/60" />
          </Link>
        ))}
      </div>
    </MobileShell>
  );
}
