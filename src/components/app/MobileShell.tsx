import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BottomNav } from "./BottomNav";

export function MobileShell({ children, nav = true, className }: { children: ReactNode; nav?: boolean; className?: string }) {
  return (
    <div className={cn("app-layout min-h-screen bg-app", nav && "app-layout--nav")}>
      <main className={cn("app-page app-main relative min-h-screen animate-page-in", !nav && "app-main--focus", className)}>
        {children}
      </main>
      {nav && <BottomNav />}
    </div>
  );
}
