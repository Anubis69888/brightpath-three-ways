import type { ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

export function PageHeader({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="mb-4 flex items-center gap-3">
      {back && (
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/home" }))}
          className="group grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-primary shadow-card transition-all duration-150 hover:border-primary/40 hover:bg-secondary active:scale-90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          aria-label="ย้อนกลับ"
        >
          <ChevronLeft className="size-6 transition-transform duration-150 group-hover:-translate-x-0.5" strokeWidth={2.5} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl text-foreground">{title}</h1>
        {subtitle && <p className="mt-0.5 truncate text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}
