import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const guestSession = z.object({
  title: z.string().max(200),
  scenario: z.string().max(40),
  problem: z.string().max(2000),
  context: z.record(z.string(), z.unknown()),
  result: z.record(z.string(), z.unknown()),
  rating: z.enum(["work", "not"]).nullable().optional(),
  saved: z.boolean().optional(),
  category: z.string().max(40),
  created_at: z.string().max(40),
});

export const importGuestSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ sessions: z.array(guestSession).max(50) }).parse(input))
  .handler(async ({ data, context }) => {
    if (!data.sessions.length) return { imported: 0 };
    const { normalizeResult } = await import("./ai.server");
    const rows = data.sessions
      .map((s) => ({ ...s, result: normalizeResult(s.result) }))
      .filter((s) => s.result)
      .map((s) => ({
        user_id: context.userId,
        title: s.title,
        scenario: s.scenario,
        problem: s.problem,
        context: JSON.parse(JSON.stringify(s.context)),
        result: JSON.parse(JSON.stringify(s.result)),
        rating: s.rating ?? null,
        saved: s.saved ?? false,
        category: s.category,
        mode: "free",
        created_at: s.created_at,
      }));
    const { error } = await context.supabase.from("sessions").insert(rows);
    if (error) throw new Error("import failed");
    return { imported: rows.length };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const id = context.userId;
    await Promise.all([
      db.from("sessions").delete().eq("user_id", id),
      db.from("daily_usage").delete().eq("subject", `u:${id}`),
      db.from("promo_redemptions").delete().eq("user_id", id),
    ]);
    await db.from("wallets").delete().eq("user_id", id);
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) return { ok: false as const };
    return { ok: true as const };
  });
