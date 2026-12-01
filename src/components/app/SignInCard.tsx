import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/mascot.webp";

export function SignInCard({ title = "เข้าสู่ระบบเพื่อใช้งานส่วนนี้", desc = "บัญชีช่วยเก็บเหรียญ ประวัติ และสูตรสำเร็จของคุณไว้ไม่หาย", redirect }: { title?: string; desc?: string; redirect?: string }) {
  return (
    <div className="surface flex items-center gap-3 rounded-3xl p-4">
      <img src={mascot} alt="" className="size-12 shrink-0 rounded-lg mix-blend-multiply" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm text-foreground">{title}</p>
        <p className="mb-2 text-xs text-muted-foreground">{desc}</p>
        <Button asChild size="sm" variant="hero">
          <Link to="/auth" search={{ redirect: redirect ?? "/home" }}>เข้าสู่ระบบ / สมัครฟรี</Link>
        </Button>
      </div>
    </div>
  );
}
