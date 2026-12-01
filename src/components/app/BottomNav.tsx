import { Link, useRouterState } from "@tanstack/react-router";
import { Home, BookHeart, Wallet, UserRound, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import mascot from "@/assets/mascot.webp";

const items = [
  { to: "/home", label: "หน้าหลัก", icon: Home },
  { to: "/vault", label: "คลังของฉัน", icon: BookHeart },
  { to: "/toolkits", label: "กู้วิกฤต", icon: Sparkles, center: true },
  { to: "/wallet", label: "กระเป๋า", icon: Wallet },
  { to: "/profile", label: "โปรไฟล์", icon: UserRound },
] as const;

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav aria-label="เมนูหลัก" className="fixed inset-x-3 bottom-3 z-40 rounded-3xl border border-border bg-card/90 pb-[env(safe-area-inset-bottom)] shadow-card backdrop-blur-md lg:inset-y-4 lg:left-4 lg:right-auto lg:w-[232px] lg:p-5">
      <Link to="/home" className="mb-12 mt-3 hidden items-center gap-2.5 lg:flex">
        <img src={mascot} alt="" className="size-10 rounded-xl object-cover" />
        <span className="font-display text-xl text-foreground">ChatBuddy<span className="text-primary">.</span></span>
      </Link>
      <div className="mx-auto flex max-w-3xl items-center justify-around px-1.5 py-1.5 lg:grid lg:gap-2 lg:p-0">
        {items.map((it) => {
          const active = path === it.to || path.startsWith(it.to + "/");
          const Icon = it.icon;
          return (
            <Link key={it.to} to={it.to} aria-current={active ? "page" : undefined} className={cn("flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] sm:text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm", active ? "bg-secondary text-primary font-semibold shadow-soft" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Icon className="size-5 shrink-0" strokeWidth={active ? 2 : 1.6} />
              <span className="whitespace-nowrap">{it.label}</span>
            </Link>
          );
        })}
      </div>
      <div className="absolute bottom-8 left-5 right-5 hidden border-t border-border pt-4 lg:block">
        <p className="font-display text-sm text-foreground">เพื่อนคู่คิดในทุกวัน</p>
        <p className="mt-1 text-xs text-muted-foreground">ChatBuddy</p>
      </div>
    </nav>
  );
}
