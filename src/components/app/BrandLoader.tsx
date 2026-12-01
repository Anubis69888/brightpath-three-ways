import mascot from "@/assets/mascot.webp";
import { cn } from "@/lib/utils";

/** ChatBuddy's signature loader: the mascot bobs on a glowing pad while three heart-dots hop. */
export function BrandLoader({ label = "บัดดี้กำลังเตรียมให้...", className }: { label?: string; className?: string }) {
  return <BrandLoaderInner label={label} {...(className ? { className } : {})} />;
}

/** Compact inline version for lists and sections. */
export function InlineLoader({ label = "กำลังโหลด..." }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
      <img src={mascot} alt="" width={28} height={28} className="size-7 animate-buddy-bob" />
      <span className="flex gap-1" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-primary animate-buddy-dot" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
      <span>{label}</span>
    </div>
  );
}

function BrandLoaderInner({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("grid place-items-center gap-3 py-12 text-center", className)}>
      <div className="relative grid size-28 place-items-center">
        <span className="absolute inset-2 rounded-full bg-secondary animate-buddy-glow" />
        <span className="absolute inset-0 rounded-full border-2 border-dashed border-primary/30 animate-buddy-orbit" />
        <img src={mascot} alt="" width={80} height={80} className="relative size-20 animate-buddy-bob" />
        <span className="absolute bottom-1 h-2 w-12 rounded-full bg-primary/15 animate-buddy-shadow" />
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 rounded-full bg-primary animate-buddy-dot" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
