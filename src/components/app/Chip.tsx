import type { ReactNode } from "react";
import { Glyph } from "@/components/app/Glyph";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <Button variant="ghost"
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-auto min-h-10 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-all",
        active ? "border-primary bg-secondary text-secondary-foreground" : "border-border bg-card text-foreground hover:border-primary/40",
        className,
      )}
    >
      {active && <Check className="size-3.5" />}
      {children}
    </Button>
  );
}

export function ChoiceCard({ active, onClick, emoji, title, desc }: { active?: boolean; onClick?: () => void; emoji: string; title: string; desc?: string }) {
  return (
    <Button variant="ghost"
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-auto min-h-32 whitespace-normal relative flex flex-col items-center justify-center gap-2 rounded-lg border bg-card p-3 text-center transition-all",
        active ? "border-primary bg-secondary ring-1 ring-primary" : "border-border hover:border-primary/40",
      )}
    >
      {active && <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" /></span>}
      <Glyph e={emoji} />
      <span className="text-sm font-medium text-foreground">{title}</span>
      {desc && <span className="text-[11px] leading-tight text-muted-foreground">{desc}</span>}
    </Button>
  );
}
