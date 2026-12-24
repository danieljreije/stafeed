# Stafeed

Two products share this repo. Both are vertical, swipeable feeds that hand buyers off to the merchant and never take payment.

- **Adfeed, the ad hub: the main product** since 2026-12-24 (ADR-0004). A free web feed of ads from every source we may use. Plan: issue #76. Code: `prototype/web-ad-feed/` (plain HTML, CSS and JavaScript, no build step); read its README first.
- **The phone app: paused, keep it.** Flutter + Riverpod. Plan: issue #1. Product spec: `docs/STAFEED_PRODUCT_SPEC.md`. Code: `lib/app/features/`; keep that feature-first layout.

Current status of both: `PROJECT_STATUS.md`

Rules for Adfeed:

- Every ad links to a real store where people can buy. No store link, no ad.
- The owner never checks single ads. They approve a source once; automatic checks and filters do the rest.
- The live site is published from the `prototype/web-ad-feed` branch. Work goes to `main`. Never push to or delete that branch without the owner's yes.

Rules for both:

- Never put secret keys (Shopify, Awin, Supabase secret or service role) in an app or a page.
- Label demo data honestly: Fixtures are not real commercial inventory, and the app shows a "sample data" marker when it runs on them.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `danieljreije/stafeed` (use `gh`; REST fallback when GraphQL is blocked). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` plus `docs/adr/` at the repo root. See `docs/agents/domain.md`.
