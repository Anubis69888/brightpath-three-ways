<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture
- AI calls, credit charges and payments run only in server functions (src/lib/*.functions.ts); Google models use the user-provided GOOGLE_API_KEY directly when configured, other models use Lovable AI Gateway, and coin changes go through the apply_credit DB function so balances stay atomic.
- Guests keep history in localStorage keyed by device id; it is imported into the account on first sign-in.
- Answer format is independent of credit/depth mode; compact formats use one validated option and persist in session context/result JSON so saved answers and revisions preserve the format without schema changes.
- New question flows opt into intent-based answer layouts: general has one answer, deep has three validated sections stored in result JSON; legacy and toolkit results keep their existing format so saved history stays readable.

- Shared app navigation adapts from a bottom bar on small screens to a desktop sidebar; page-specific content stays in the existing TanStack routes so layout changes do not alter data or payment flows.
- Define visual roles in src/styles.css and reuse design-system controls across user/admin screens so themes, focus states, and selection states remain consistent.

- Condition chips on /context come from a free AI suggestion (suggestTags, cheapest model, no credit charge) with keyword/scenario chips as instant fallback; why: fast first paint, AI refines after typing pauses.
- Loading states use BrandLoader (mascot animation) and the router's defaultPendingComponent; QueryClient defaults staleTime 60s and router preloads on intent; why: one recognisable loading look and instant-feeling navigation.
- Public settings are read through get_public_settings with an explicit price/quota projection; only admins read the base settings table, and public promotions must be active and current, so internal configuration and unpublished campaigns are not exposed.
- Guest quota identity is server-issued in a signed HttpOnly cookie; consume_guest_quota atomically applies the existing device/network ceilings, so caller-chosen local device IDs cannot inspect or reset another guest's quota.
- Global DataStatus reports active-query loading, offline and retryable failures; list/detail screens distinguish errors from empty results, so failed reads never silently resemble missing records.
- PWA offline support is generated with vite-plugin-pwa and registered only through the guarded PwaProvider wrapper; preview/dev never registers /sw.js, and navigations use NetworkFirst excluding /~oauth so stale HTML cannot strand preview or signed-in users.
- Slip auto-check: Gemini reads the slip, pure rules in src/lib/slip-rules.ts decide; only a full match auto-credits, anything doubtful stays for admin review; duplicate slip image hash/ref are unique in orders. Why: free checks without bank API while blocking reused/fake slips.
- Admin screens build from src/components/admin/AdminUI (AdminPageHeader, collapsible Panel/ItemRow, StatusPill); why: every admin section and record opens/closes the same way and looks consistent.
