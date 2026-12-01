import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { guestStore } from "./guest";
import { importGuestSessions } from "./account.functions";

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, user: null, loading: true });
  const router = useRouter();
  const queryClient = useQueryClient();
  const migrating = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setState({ session: data.session, user: data.session?.user ?? null, loading: false });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, user: session?.user ?? null, loading: false });
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      if (event === "SIGNED_IN" && session && !migrating.current) {
        migrating.current = true;
        // Defer so the auth client finishes its own state update first.
        setTimeout(() => void afterSignIn(session.user.id).finally(() => (migrating.current = false)), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function afterSignIn(userId: string) {
    const local = guestStore.list();
    if (local.length) {
      try {
        const res = await importGuestSessions({
          data: {
            sessions: local.map((s) => ({
              title: s.title, scenario: s.scenario, problem: s.problem,
              context: s.context as Record<string, unknown>,
              result: s.result as unknown as Record<string, unknown>,
              rating: s.rating, saved: s.saved, category: s.category, created_at: s.created_at,
            })),
          },
        });
        guestStore.clear();
        if (res.imported) toast.success(`ย้ายประวัติ ${res.imported} รายการจากโหมด Guest เข้าบัญชีแล้ว`);
        queryClient.invalidateQueries({ queryKey: ["sessions"] });
      } catch {
        // keep local copy; try again next sign-in
      }
    }
    if (sessionStorage.getItem("cb_persona_checked") === userId) return;
    sessionStorage.setItem("cb_persona_checked", userId);
    const { data: profile } = await supabase.from("profiles").select("persona_done").eq("id", userId).maybeSingle();
    if (profile && !profile.persona_done && window.location.pathname !== "/persona") {
      router.navigate({ to: "/persona" });
    }
  }

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
