# HireCostIndex (hirecostindex.com)

Cane Capital LLC — Global EOR, Multi-State Payroll & Contractor Compliance Cost Engine.

Static site built with **Astro** (static output, no client framework). Hosting target: **Vercel** or **GitHub Pages**. Domain/DNS: **Porkbun**.

## Stack
- Astro 7 static export to `dist/` (rebuildable, not committed)
- Plain modern CSS (`src/styles/global.css`): no UI framework, no external fonts or scripts
- Calculation engine: `src/lib/engine.mjs` (shared by build-time rendering, browser interactivity and tests)
- Data: `data/countries/*.json`, `data/states/*.json`, `data/us-federal.json`
- Outbound vendor links: `data/affiliates.json` (single config; `trackingUrl: null` until approved affiliate links are issued)

## Commands
```bash
npm install
npm run dev        # local dev server
npm run build      # builds dist/
npm run validate   # data schema + calculator math + routes + JSON-LD + internal links + content rules
npm run check      # build + validate
```

## Pages (21)
- `/` directory hub with search/filter and burden comparison table
- 10 country calculators: `/uk-employer-cost-calculator/`, `/germany-employer-cost-calculator/`, `/canada-employer-cost-calculator/`, `/india-employer-cost-calculator/`, `/brazil-employer-cost-calculator/`, `/mexico-employer-cost-calculator/`, `/poland-employer-cost-calculator/`, `/philippines-employer-cost-calculator/`, `/spain-employer-cost-calculator/`, `/australia-employer-cost-calculator/`
- 5 US state calculators: `/texas-payroll-tax-calculator/`, `/california-payroll-tax-calculator/`, `/florida-payroll-tax-calculator/`, `/new-york-payroll-tax-calculator/`, `/delaware-payroll-tax-calculator/`
- `/compare/deel-vs-remote-vs-oyster-vs-gusto/`
- `/about/`, `/disclosure/`, `/privacy/`, `/terms/`
- Plus `/sitemap.xml`, `/robots.txt` and `404.html`

## Deploy to Vercel
1. Push this repo to GitHub.
2. In Vercel: *Add New Project* and import the repo. Framework preset **Astro** (build `npm run build`, output `dist`). `vercel.json` is included.
3. Add `hirecostindex.com` (and `www`) under Project → Settings → Domains.
4. In Porkbun DNS, create exactly the records Vercel displays (typically an `A` record for the apex and a `CNAME` for `www`).
5. Once DNS verifies, submit `https://hirecostindex.com/sitemap.xml` to Google Search Console and Bing Webmaster Tools. Optionally enable IndexNow for Bing.

## Deploy to GitHub Pages (alternative)
1. Push to GitHub, then Settings → Pages → Source: **GitHub Actions**.
2. Use the official Astro GitHub Pages workflow (`withastro/action`), which builds and uploads `dist/`.
3. Set the custom domain `hirecostindex.com`; in Porkbun point the apex to GitHub Pages' addresses and `www` via CNAME to `<user>.github.io`.

## Nightly 1-page routine: adding a country or state
1. Copy the closest existing file, e.g. `data/countries/poland.json` to `data/countries/<slug>.json` (or `data/states/texas.json` for a US state).
2. Set `slug` (must equal the filename), `name`, `currency`, `locale`, `effectiveYear`, `lastVerifiedDate` (date of verification), `defaultSalary` and slider bounds.
3. Define `contributions` with supported formulas: `percent`, `percentAboveThreshold`, `percentOfBand`, `percentIfAtOrBelow`, `percentIfAbove`, `tieredBrackets`, `monthlyTableAnnualized`, `monthlyFloorCeilingPercent`, `spainSolidarity`. Optional items set `"optional": true`. Use `"base": "salaryPlusExtras"` when contributions also apply to mandatory extra payments.
4. Add `mandatoryExtras` (fraction of annual salary), `notes` and `sources` (official https URLs only). Never publish a rate without an official source.
5. Add hand-checked math cases to `scripts/validate-site.mjs`, and update its expected counts (10 countries / 5 states) as the portfolio grows.
6. Run `npm run check`. The route `/<slug>-employer-cost-calculator/` (or `/<slug>-payroll-tax-calculator/`), the sitemap entry and the homepage directory update automatically.
7. Commit and push; Vercel or GitHub Pages redeploys.

## Affiliate links
Edit `data/affiliates.json` and set `trackingUrl` for a vendor to the approved PartnerStack/Impact link. The site then uses it, appends the SubID (`subIdParam`, default `subid`) and marks the link `rel="sponsored nofollow noopener"`. While `trackingUrl` is `null`, links go to the vendor's official site.

## Data policy
Primary sources only. Each dataset carries `effectiveYear`, `lastVerifiedDate` and official source URLs. See `docs/data-sources.md` and `docs/nightly-routine.md`.
