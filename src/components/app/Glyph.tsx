import {
  MessageCircleHeart, HelpCircle, BatteryLow, CalendarX2, Wallet, Sparkles, MessagesSquare, Scale,
  Briefcase, Laptop, GraduationCap, Palmtree, Target, HeartHandshake, Smile, Wind, Zap, Dumbbell,
  LifeBuoy, Rocket, BookOpen, Bird, Mail, Timer, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const MAP: Record<string, LucideIcon> = {
  "💬": MessageCircleHeart, "🤔": HelpCircle, "😩": BatteryLow, "🗓️": CalendarX2, "💸": Wallet,
  "✨": Sparkles, "🗨️": MessagesSquare, "⚖️": Scale, "💼": Briefcase, "🧑‍💻": Laptop,
  "🎓": GraduationCap, "🏝️": Palmtree, "🎯": Target, "🤗": HeartHandshake, "😜": Smile,
  "😮‍💨": Wind, "⚡": Zap, "💪": Dumbbell, "🛟": LifeBuoy, "🚀": Rocket, "📚": BookOpen,
  "🕊️": Bird, "📩": Mail, "⏱️": Timer,
};

/** Renders a soft icon bubble in place of an emoji code. */
export function Glyph({ e, size = "md", className }: { e?: string | undefined; size?: "sm" | "md" | "lg"; className?: string }) {
  const Icon = (e && MAP[e]) || Sparkles;
  const box = size === "sm" ? "size-9 rounded-lg" : size === "lg" ? "size-14 rounded-lg" : "size-11 rounded-lg";
  const ic = size === "sm" ? "size-4" : size === "lg" ? "size-7" : "size-5";
  return (
    <span className={cn("grid shrink-0 place-items-center bg-secondary text-secondary-foreground", box, className)}>
      <Icon className={ic} strokeWidth={1.7} />
    </span>
  );
}
