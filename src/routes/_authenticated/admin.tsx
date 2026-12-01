import { BrandLoader } from "@/components/app/BrandLoader";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { BarChart3, Bot, Package, Users, ArrowLeft, ShieldAlert } from "lucide-react";
import { useIsAdmin } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import mascot from "@/assets/mascot.webp";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "แดชบอร์ดผู้ดูแล — ChatBuddy" },
      { name: "description", content: "ระบบหลังบ้าน ChatBuddy สำหรับผู้ดูแล" },
      { property: "og:title", content: "แดชบอร์ดผู้ดูแล — ChatBuddy" },
      { property: "og:description", content: "ระบบหลังบ้าน ChatBuddy" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "ภาพรวม & ต้นทุน AI", short: "ภาพรวม", icon: BarChart3 },
  { to: "/admin/prompts", label: "Prompt & โมเดล", short: "Prompt", icon: Bot },
  { to: "/admin/packages", label: "แพ็กเกจ & โปรโมชั่น", short: "แพ็กเกจ", icon: Package },
  { to: "/admin/users", label: "ผู้ใช้ & ความปลอดภัย", short: "ผู้ใช้", icon: Users },
] as const;

function AdminLayout() {
  const isAdmin = useIsAdmin();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (isAdmin.isLoading) return <div className="grid min-h-screen place-items-center bg-app"><BrandLoader label="กำลังตรวจสอบสิทธิ์..." /></div>;
  if (!isAdmin.data) {
    return (
      <div className="grid min-h-screen place-items-center bg-app p-6 text-center">
        <div className="surface max-w-sm p-6">
          <ShieldAlert className="mx-auto size-10 text-destructive" />
          <h1 className="mt-2 text-xl text-foreground">ไม่มีสิทธิ์เข้าถึง</h1>
          <p className="mt-1 text-sm text-muted-foreground">หน้านี้สำหรับผู้ดูแลระบบเท่านั้น</p>
          <Button asChild variant="soft" className="mt-4"><Link to="/profile">กลับโปรไฟล์</Link></Button>
        </div>
      </div>
    );
  }

  const current = NAV.find((n) => n.to === path) ?? NAV[0];
  return (
    <div className="admin-page min-h-screen bg-app lg:flex">
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 flex-col border-r border-sidebar-border bg-card/80 px-4 py-6 text-sidebar-foreground backdrop-blur lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <img src={mascot} alt="" className="size-10 rounded-xl ring-1 ring-border" />
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight">ChatBuddy</p>
            <p className="text-xs text-muted-foreground">หลังบ้านผู้ดูแล</p>
          </div>
        </div>
        <p className="mb-2 px-3 text-[11px] font-medium tracking-wide text-muted-foreground">เมนู</p>
        <nav className="grid gap-1">
          {NAV.map((n) => {
            const active = path === n.to;
            return (
              <Link key={n.to} to={n.to} className={cn("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors", active ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                {active && <span className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}
                <n.icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
          ทุกส่วนกดหัวข้อเพื่อเปิดหรือปิดได้
          <Link to="/home" className="mt-2 flex items-center gap-2 font-medium text-foreground hover:text-primary"><ArrowLeft className="size-4" /> กลับไปที่แอป</Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-border bg-card/90 px-4 pt-3 backdrop-blur lg:hidden">
          <div className="mb-3 flex items-center gap-3">
            <Link to="/home" aria-label="กลับแอป" className="grid size-9 place-items-center rounded-xl bg-muted"><ArrowLeft className="size-4" /></Link>
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">หลังบ้านผู้ดูแล</p>
              <p className="truncate font-display leading-tight">{current.label}</p>
            </div>
          </div>
          <nav className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-3">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors", path === n.to ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                <n.icon className="size-3.5" /> {n.short}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
