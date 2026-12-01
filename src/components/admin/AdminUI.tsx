import { useState, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/** Page title block shared by every admin screen. */
export function AdminPageHeader({ eyebrow, title, hint, actions }: { eyebrow: string; title: string; hint?: string | undefined; actions?: ReactNode }) {
  return (
    <header className="mb-6 grid gap-3 border-b border-border pb-5 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-primary">{eyebrow}</p>
        <h1 className="mt-1 font-display text-2xl text-foreground">{title}</h1>
        {hint && <p className="mt-1 max-w-xl text-sm text-muted-foreground">{hint}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** A section card that can be opened and closed. */
export function Panel({ icon: Icon, title, hint, count, tone, defaultOpen = true, children, className }: {
  icon: LucideIcon; title: string; hint?: string | undefined; count?: number | string | undefined; tone?: "warn" | "bad" | undefined; defaultOpen?: boolean; children: ReactNode; className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className={cn("admin-panel overflow-hidden rounded-2xl border border-border bg-card", className)}>
      <CollapsibleTrigger className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring sm:px-5">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone === "bad" ? "bg-destructive/10 text-destructive" : tone === "warn" ? "bg-gold/20 text-gold-foreground" : "bg-secondary text-primary")}>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate text-[15px] font-medium text-foreground">{title}</span>
            {count !== undefined && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{count}</span>}
          </span>
          {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <span className="hidden sm:inline">{open ? "ซ่อน" : "ดู"}</span>
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border px-4 py-4 sm:px-5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** One record inside a panel that expands to show details. */
export function ItemRow({ title, meta, aside, children, defaultOpen = false }: { title: ReactNode; meta?: ReactNode | undefined; aside?: ReactNode | undefined; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className={cn("rounded-xl border transition-colors", open ? "border-primary/30 bg-secondary/40" : "border-border bg-background/60")}>
      <CollapsibleTrigger className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3 text-left">
        <span className="min-w-0">
          <span className="block truncate text-sm text-foreground">{title}</span>
          {meta && <span className="block truncate text-xs text-muted-foreground">{meta}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {aside}
          <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border/70 px-3.5 py-3">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

const TONES = {
  ok: "bg-success/12 text-success",
  warn: "bg-gold/20 text-gold-foreground",
  bad: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
} as const;

export function StatusPill({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium", TONES[tone])}><span className="size-1.5 rounded-full bg-current" />{children}</span>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1 text-xs text-muted-foreground">{label}{children}</label>;
}
