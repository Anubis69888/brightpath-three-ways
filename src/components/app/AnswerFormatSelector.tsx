import { ListChecks, BadgeCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AnswerFormat } from "@/lib/answer-formats";

const choices = [
  { value: "standard", label: "ทางเลือก", Icon: ListChecks },
  { value: "yes_no", label: "ใช่ / ไม่", Icon: BadgeCheck },
  { value: "quick", label: "ตอบเร็ว", Icon: Zap },
] as const;

export function AnswerFormatSelector({ value, onChange }: { value: AnswerFormat; onChange: (value: AnswerFormat) => void }) {
  return (
    <div role="group" aria-label="รูปแบบคำตอบ" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {choices.map(({ value: format, label, Icon }) => (
        <Button key={format} type="button" size="sm" variant={value === format ? "outline" : "ghost"} aria-pressed={value === format} onClick={() => onChange(format)} className="h-10 min-w-0 gap-1 whitespace-nowrap rounded-md px-1.5 text-xs shadow-none">
          <Icon />{label}
        </Button>
      ))}
    </div>
  );
}