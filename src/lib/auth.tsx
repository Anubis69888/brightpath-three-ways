import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { guestStore } from "./guest";
import { importGuestSessions } from "./account.functions";

const SIGNIN_INTENT_KEY = "cb_signin_intent";

/** Mark that this tab is starting a sign-in, so the welcome dialog only appears for a real sign-in. */
export function markSignInIntent() {
  try { sessionStorage.setItem(SIGNIN_INTENT_KEY, "1"); } catch { /* storage unavailable */ }
}

export function clearSignInIntent() {
  try { sessionStorage.removeItem(SIGNIN_INTENT_KEY); } catch { /* storage unavailable */ }
}

function takeSignInIntent() {
  try {
    const v = sessionStorage.getItem(SIGNIN_INTENT_KEY);
    if (v) sessionStorage.removeItem(SIGNIN_INTENT_KEY);
    return Boolean(v);
  } catch {
    return false;
  }
}

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  justSignedIn: boolean;
  dismissWelcome: () => void;
}

const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  justSignedIn: false,
  dismissWelcome: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    loading: true,
    justSignedIn: false,
    dismissWelcome: () => {},
  });
  const router = useRouter();
  const queryClient = useQueryClient();
  const migrating = useRef(false);
  const welcomed = useRef(false);
  const welcomeOpen = useRef(false);
  const pendingPersona = useRef(false);

  function revealWelcome() {
    if (welcomed.current) return;
    if (!takeSignInIntent()) return;
    welcomed.current = true;
    welcomeOpen.current = true;
    setState((s) => ({ ...s, justSignedIn: true }));
  }

  function dismissWelcome() {
    welcomeOpen.current = false;
    setState((s) => ({ ...s, justSignedIn: false }));
    if (pendingPersona.current) {
      pendingPersona.current = false;
      void router.navigate({ to: "/persona" });
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setState((s) => ({ ...s, session: data.session, user: data.session?.user ?? null, loading: false }));
      if (data.session) revealWelcome();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setState((s) => ({ ...s, session, user: session?.user ?? null, loading: false }));
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      if (event === "SIGNED_IN" && session && !migrating.current) {
        revealWelcome();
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
      if (welcomeOpen.current) {
        pendingPersona.current = true;
        return;
      }
      router.navigate({ to: "/persona" });
    }
  }

  return <AuthContext.Provider value={{ ...state, dismissWelcome }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
