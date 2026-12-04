# ChatBuddy Roadmap

- [x] Restore the remixed app's free Gemini flow: seed missing settings/prompts and verify a real guest answer end to end.
- [x] Connect the user's Google AI Studio key server-side, use its free-tier Gemini models, and verify the guest answer flow with that key.
- [x] Add a dedicated /download page, install actions, branded icons, and guarded offline PWA support.
- [x] Capture the browser install prompt before hydration and make Brave Android's direct-install limitation clear.
- [ ] Verify real installation on a browser that exposes beforeinstallprompt; Brave Android requires its own Add to Home screen menu.
- [x] Audit loading/error states and requirement coverage; guest ask flow and guest pages verified in browser. Member sign-up, profile edit, checkout and admin flows not re-tested.
- [x] Restrict internal settings and inactive promotions; visitor access verified, basic scan clean.
- [x] Requirement checklist saved to Files (ChatBuddy-requirements-checklist.md).
- [ ] Privacy policy page — waits on the contact email.
- [ ] Seed AI prompts and add delete buttons for packages/codes; notifications are not built.
- [ ] PromptPay number and payee name are set; package prices still needed before a real payment test.
- [x] Role visibility and guest identity fixed.
- [ ] Guest AI rate limiting — waits on the user's tradeoff choice; 3 deep-scan findings about guest AI use stay open.

- [x] Refresh all user and admin screens with a calmer visual system; verify desktop/mobile layouts, navigation, and fixture-based saved-answer interactions. Live AI/checkout and account write verification remain unavailable because the remixed backend has no settings, prompts, packages, or test profile.

- [x] Add yes/no and quick answer selection, real AI responses, and saved result support; verify both flows.

- [x] Enable Lovable Cloud (database, auth, storage)
- [x] Design system + mascot/illustrations
- [x] Auth: guest (anonymous) start, Google/Apple/email, guest -> account upgrade
- [x] Schema: profiles, roles, wallet ledger, sessions/vault, packages, codes, orders/slips, settings, logs
- [x] App pages 1-10 (splash, persona, profile, home, context, result, toolkits, vault, wallet, checkout)
- [x] Real AI answers via Lovable AI gateway (credits deducted server-side)
- [x] Admin pages 11-14 (analytics, prompt/model, packages/campaigns, users/moderation)
- [x] Payments: PromptPay QR + slip upload reviewed by admin
- [ ] Real card / TrueMoney payment provider (next step — needs user confirmation)
- [ ] LINE login (not supported by Lovable Cloud)

## Current request
- [ ] Inventory every user/admin page, menu and interactive control against the stated requirements.
- [ ] Exercise visitor, signed-in user and admin flows in the browser; capture errors and broken controls.
- [ ] Fix verified functional gaps and add focused regression tests for changed rules.
- [ ] Re-run the full tests, inspect the build result and report any checks still requiring real third-party services.

## Completed immediately before this audit
- [x] Simplify question input to context, optional conditions and general/deep modes.
- [x] Use intent-based direct answers and validated three-part deep answers with a larger token budget.
- [x] Render direct answers and collapsed deep sections; verified real general/deep answers, saved-result reload and mobile layout using a temporary test account.
