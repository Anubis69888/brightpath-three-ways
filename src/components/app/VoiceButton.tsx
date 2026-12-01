import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { useVoiceInput } from "@/lib/use-voice";
import { cn } from "@/lib/utils";

/** Mic button that appends spoken Thai text via onText. */
export function VoiceButton({ onText, className }: { onText: (t: string) => void; className?: string }) {
  const voice = useVoiceInput(onText, () => toast.error("ไม่ได้ยินเสียง หรือยังไม่อนุญาตไมโครโฟน ลองอีกครั้งนะ"));
  return (
    <button
      type="button"
      onClick={() => (voice.supported ? voice.toggle() : toast.info("เบราว์เซอร์นี้ยังพิมพ์ด้วยเสียงไม่ได้ ลองเปิดใน Chrome หรือ Safari นะ"))}
      aria-label={voice.listening ? "หยุดฟัง" : "พูดแทนพิมพ์"}
      aria-pressed={voice.listening}
      className={cn(
        "relative grid size-10 shrink-0 place-items-center rounded-full border transition-all active:scale-90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
        voice.listening ? "border-destructive bg-destructive text-destructive-foreground" : "border-border bg-card text-primary hover:bg-secondary",
        className,
      )}
    >
      {voice.listening && <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />}
      {voice.listening ? <Square className="relative size-3.5 fill-current" /> : <Mic className="size-4" />}
    </button>
  );
}
