import { useState } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { clearSignInIntent, markSignInIntent } from "@/lib/auth";
import { rememberAuthRedirect } from "@/lib/auth-redirect";

const GoogleLogo = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

export function SocialButtons({ onDone, row, redirectPath }: { onDone?: () => void; row?: boolean; redirectPath?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  async function go(provider: "google" | "apple") {
    setBusy(provider);
    markSignInIntent();
    rememberAuthRedirect(redirectPath);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    setBusy(null);
    if (result.error) {
      clearSignInIntent();
      toast.error("เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง");
      return;
    }
    if (result.redirected) return;
    onDone?.();
  }
  const base = "flex h-12 w-full items-center justify-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-all active:scale-[0.98] disabled:opacity-60";
  if (row) {
    const pill = "flex h-12 items-center justify-center gap-1.5 rounded-lg border border-border bg-card text-sm font-medium text-foreground shadow-card transition-all active:scale-[0.97] disabled:opacity-60";
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="outline" disabled={!!busy} onClick={() => go("google")} className={pill}><GoogleLogo /> Google</Button>
        <Button variant="outline" disabled={!!busy} onClick={() => go("apple")} className={pill}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] fill-current"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.65zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.09 1.75-.96 2.79 1.02.08 2.05-.52 2.68-1.27z"/></svg>
          Apple
        </Button>
      </div>
    );
  }
  return (
    <div className="grid gap-2.5">
      {/* Google brand colors per Google's sign-in branding guidelines */}
      <Button variant="outline" disabled={!!busy} onClick={() => go("google")} className={cn(base, "border border-border bg-card text-foreground")}>
        <GoogleLogo /> เข้าสู่ระบบด้วย Google
      </Button>
      {/* Apple black style per Apple HIG */}
      <Button variant="outline" disabled={!!busy} onClick={() => go("apple")} className={cn(base, "bg-ink text-ink-foreground")}>
        เข้าสู่ระบบด้วย Apple
      </Button>
    </div>
  );
}
