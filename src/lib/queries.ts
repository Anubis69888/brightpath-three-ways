import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { getDeviceId, guestStore, useGuestSessions } from "./guest";
import { getGuestQuota } from "./ai.functions";
import { bangkokDay, isFlashActive } from "./rules";
import type { SessionDTO } from "./types";
import { toast } from "sonner";

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_settings");
      if (error) throw error;
      return data?.[0] ?? null;
    },
    staleTime: 60_000,
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });
}

export function usePackages() {
  return useQuery({
    queryKey: ["packages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("packages").select("*").eq("active", true).order("sort");
      if (error) throw error;
      return data;
    },
  });
}

export function useFlashSale() {
  return useQuery({
    queryKey: ["flash-sale"],
    queryFn: async () => {
      const { data, error } = await supabase.from("flash_sales").select("*").eq("active", true).order("ends_at");
      if (error) throw error;
      return (data ?? []).find((s) => isFlashActive(s)) ?? null;
    },
  });
}

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useWallet() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wallet", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from("wallets").select("*").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useFreeQuota() {
  const { user, loading } = useAuth();
  const settings = useSettings();
  const profile = useProfile();
  const guestFn = useServerFn(getGuestQuota);
  return useQuery({
    queryKey: ["free-quota", user?.id ?? "guest"],
    enabled: !loading && (!user || (!!settings.data && profile.isFetched)),
    queryFn: async () => {
      if (!user) return guestFn({ data: { deviceId: getDeviceId() } });
      const limit = profile.data?.free_quota_override ?? settings.data?.free_quota_default ?? 3;
      const { data, error } = await supabase.from("daily_usage").select("free_used").eq("subject", `u:${user.id}`).eq("day", bangkokDay()).maybeSingle();
      if (error) throw error;
      return { limit, remaining: Math.max(0, limit - (data?.free_used ?? 0)) };
    },
  });
}

export function useSessions() {
  const { user, loading } = useAuth();
  const local = useGuestSessions();
  const q = useQuery({
    queryKey: ["sessions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("sessions").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data as unknown as SessionDTO[];
    },
  });
  if (!user) return { data: local, isLoading: loading, isError: false, refetch: q.refetch };
  return { data: q.data ?? [], isLoading: loading || q.isLoading, isError: q.isError, refetch: q.refetch };
}

export function useSessionById(id: string) {
  const { user, loading } = useAuth();
  const local = useGuestSessions();
  const q = useQuery({
    queryKey: ["session", id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("sessions").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return (data as unknown as SessionDTO) ?? null;
    },
  });
  const localHit = local.find((s) => s.id === id) ?? null;
  if (localHit) return { data: localHit, isLoading: false, isError: false, refetch: q.refetch };
  if (!user) return { data: null, isLoading: loading, isError: false, refetch: q.refetch };
  return { data: q.data ?? null, isLoading: loading || q.isLoading, isError: q.isError, refetch: q.refetch };
}

export function useSessionActions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["sessions"] });
    qc.invalidateQueries({ queryKey: ["session"] });
  };
  return {
    async update(s: SessionDTO, patch: Partial<Pick<SessionDTO, "rating" | "saved" | "title">>) {
      if (s.local || !user) return guestStore.update(s.id, patch);
      const { error } = await supabase.from("sessions").update(patch).eq("id", s.id);
      if (error) { toast.error("บันทึกไม่สำเร็จ ลองอีกครั้ง"); throw error; }
      refresh();
    },
    async remove(s: SessionDTO) {
      if (s.local || !user) return guestStore.remove(s.id);
      const { error } = await supabase.from("sessions").delete().eq("id", s.id);
      if (error) { toast.error("ลบไม่สำเร็จ ลองอีกครั้ง"); throw error; }
      refresh();
    },
  };
}

export function useIsAdmin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return !!data;
    },
  });
}

export function useLedger(limit = 30) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["ledger", user?.id, limit],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("credit_ledger").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(limit);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useMyOrders() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export const ORDER_STATUS: Record<string, { label: string; tone: "muted" | "warn" | "ok" | "bad" }> = {
  awaiting_slip: { label: "รอแนบสลิป", tone: "warn" },
  pending_review: { label: "รอตรวจสลิป", tone: "warn" },
  paid: { label: "สำเร็จ", tone: "ok" },
  rejected: { label: "สลิปไม่ผ่าน", tone: "bad" },
  refund_requested: { label: "ขอคืนเงิน", tone: "warn" },
  refunded: { label: "คืนเงินแล้ว", tone: "muted" },
};
