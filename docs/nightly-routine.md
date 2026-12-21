# Nightly publishing routine (1 page per night)

Goal: add one verified, high-utility calculator page per night without lowering the primary-source standard.

1. Pick the next jurisdiction from the backlog (remaining countries / US states, then city or role variants).
2. Research employer-side statutory contributions from official sources only (tax authority, social-security agency, labour ministry, statute). Record URL for each figure.
3. Create the dataset JSON (see README "Nightly 1-page routine"). Include `effectiveYear`, `lastVerifiedDate`, `sources`, assumptions and exclusions.
4. Hand-calculate 2–3 known cases and add them to `scripts/validate-site.mjs`.
5. Run `npm run check`. Do not publish if validation fails.
6. Review the rendered page for clarity, citations, FAQ and internal links.
7. Commit and push. Hosting redeploys automatically. Submit the new URL through IndexNow / Search Console if configured.
8. Stay quiet unless there is a milestone or failure; log changes in git history.

Never: invent rates, URLs, prices or affiliate IDs; add gated forms.
