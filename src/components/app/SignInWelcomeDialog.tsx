import { useEffect } from "react";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import mascot from "@/assets/mascot.webp";

/** Shown once, right after a sign-in, on top of the page the user landed on. */
export function SignInWelcomeDialog() {
  const { justSignedIn, dismissWelcome } = useAuth();
  const hydrated = useHydrated();
  const navigate = useNavigate();

  // A sign-in that comes back to the splash page continues to the home page,
  // but only once the page has finished hydrating.
  useEffect(() => {
    if (!hydrated || !justSignedIn) return;
    if (window.location.pathname !== "/") return;
    navigate({ to: "/home", replace: true });
  }, [hydrated, justSignedIn, navigate]);

  return (
    <Dialog open={justSignedIn} onOpenChange={(open) => { if (!open) dismissWelcome(); }}>
      <DialogContent className="w-[calc(100vw-2.5rem)] max-w-sm rounded-3xl border border-border bg-card p-6 shadow-soft">
        <img src={mascot} alt="" className="mx-auto size-20 rounded-2xl object-cover shadow-card" />
        <DialogHeader className="items-center text-center">
          <DialogTitle className="font-display text-xl text-foreground">เข้าสู่ระบบแล้ว 💜</DialogTitle>
          <DialogDescription className="text-center text-sm">
            ยินดี่ต้อนรับ หน้าหลักเก็บประวัติ เหรียญ และสูตรสำเร็จของคุณไวท้ีนนี้
          </DialogDescription>
        </DialogHeader>
        <Button variant="hero" size="lg" className="w-full" onClick={dismissWelcome}>
          เริ่่มตั้่น
        </Button>
      </DialogContent>
    </Dialog>
  );
}
