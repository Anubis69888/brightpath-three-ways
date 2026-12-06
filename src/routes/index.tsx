import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ShieldCheck, Zap, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SocialButtons } from "@/components/app/SocialButtons";
import { useAuth } from "@/lib/auth";
import hero from "@/assets/hero-girl-cat.webp";
import { consumeAuthRedirect } from "@/lib/auth-redirect";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChatBuddy — เพื่อนคู่คิด ช่วยตัดสินใจทุกเรื่อง" },
      { name: "description", content: "เริ่มใช้ ChatBuddy ได้ทันทีไม่ต้องสมัคร ผู้ช่วย AI ที่ให้ทางออก 3 ระดับ จบในหน้าเดียว" },
      { property: "og:title", content: "ChatBuddy — เพื่อนคู่คิด ช่วยตัดสินใจทุกเรื่อง" },
      { property: "og:description", content: "ผู้ช่วย AI ที่ให้ทางออก 3 ระดับ จบในหน้าเดียว เริ่มใช้ได้ทันทีโหมด Guest" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Splash,
});

function Splash() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate({ to: consumeAuthRedirect(), replace: true });
  }, [user, loading, navigate]);
  return (
    <div className="min-h-screen bg-background">
      <main>
        <section className="relative mx-auto h-[min(58svh,520px)] min-h-64 max-w-5xl overflow-hidden">
          <img src={hero} alt="สาวน้อยกอดแมวอย่างมีความสุข" className="absolute inset-0 size-full object-cover object-[center_38%]" />
          <div className="cover-shade absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 px-6 pb-7 text-ink-foreground sm:px-10 sm:pb-10">
            <p className="mb-2 text-sm">เพื่อนคู่คิดในทุกวัน</p>
            <h1 className="text-5xl leading-tight sm:text-6xl">ChatBuddy.</h1>
            <p className="mt-3 text-base text-ink-foreground/90">คุยได้ทุกเรื่อง ค่อย ๆ หาทางไปด้วยกัน</p>
          </div>
        </section>
        <section className="mx-auto max-w-lg px-5 pb-8 pt-6 sm:pt-8">
          <Button asChild variant="hero" size="xl" className="w-full">
            <Link to="/home">{user ? "ไปหน้าหลัก" : "เริ่มคุยกับบัดดี้"}<Zap className="size-5" /></Link>
          </Button>
          {!user && (
            <>
              <p className="mb-5 mt-3 text-center text-xs text-muted-foreground">เริ่มได้เลย ไม่ต้องสมัครก่อน</p>
              <SocialButtons row />
              <Button asChild variant="link" className="mt-3 w-full"><Link to="/auth"><Mail /> ใช้อีเมลเข้าสู่ระบบ / สมัครฟรี</Link></Button>
            </>
          )}
          <div className="mt-5 flex items-center justify-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" />{user ? "พื้นที่ส่วนตัวสำหรับเรื่องราวของคุณ" : "ประวัติ Guest จะย้ายเข้าบัญชีเมื่อเข้าสู่ระบบ"}
          </div>
        </section>
      </main>
    </div>
  );
}
