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

  return (
    <div className="admin-page min-h-screen bg-background lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-5 text-sidebar-foreground lg:flex">
        <div className="mb-6 flex items-center gap-2">
          <img src={mascot} alt="" className="size-10 rounded-lg" />
          <div>
            <p className="font-display text-lg">ChatBuddy</p>
            <p className="text-xs opacity-60">Admin Dashboard</p>
          </div>
        </div>
        <nav className="grid gap-1">
          {NAV.map((n) => {
            const active = path === n.to;
            return (
              <Link key={n.to} to={n.to} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm", active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "hover:bg-sidebar-accent")}>
                <n.icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <Link to="/home" className="mt-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm opacity-70 hover:opacity-100"><ArrowLeft className="size-4" /> กลับแอป</Link>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar px-4 pt-3 text-sidebar-foreground lg:hidden">
          <div className="mb-2 flex items-center gap-2">
            <Link to="/home" aria-label="กลับแอป"><ArrowLeft className="size-5" /></Link>
            <p className="font-display">ChatBuddy Admin</p>
          </div>
          <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 pb-2">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs", path === n.to ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-sidebar-accent")}>
                <n.icon className="size-3.5" /> {n.short}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
