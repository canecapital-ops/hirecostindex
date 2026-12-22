#!/usr/bin/env node
// Validates data files, calculator math, built routes, JSON-LD, internal links and content rules.
import fs from 'node:fs';
import path from 'node:path';
import { computeEmployerCost, mexicoEmployerCost } from '../src/lib/engine.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('  FAIL: ' + msg); } };
const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const listJson = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.json'));

console.log('1) Data schema validation');
const countries = listJson('data/countries').map((f) => [f, readJson(path.join(ROOT, 'data/countries', f))]);
const states = listJson('data/states').map((f) => [f, readJson(path.join(ROOT, 'data/states', f))]);
ok(countries.length === 10, 'expected 10 country files, got ' + countries.length);
ok(states.length === 8, 'expected 8 state files, got ' + states.length);
const expectedCountries = ['uk','germany','canada','india','brazil','mexico','poland','philippines','spain','australia'];
const expectedStates = ['texas','california','florida','new-york','delaware','georgia','illinois','north-carolina'];
for (const s of expectedCountries) ok(countries.some(([f, d]) => d.slug === s), 'missing country ' + s);
for (const s of expectedStates) ok(states.some(([f, d]) => d.slug === s), 'missing state ' + s);

const formulas = new Set(['percent','percentAboveThreshold','percentOfBand','percentIfAtOrBelow','percentIfAbove','tieredBrackets','monthlyTableAnnualized','monthlyFloorCeilingPercent','fixedMonthlyIfAbove','spainSolidarity']);
for (const [f, d] of [...countries, ...states]) {
  const tag = f + ': ';
  for (const k of ['slug','name','currency','effectiveYear','lastVerifiedDate','defaultSalary','summary','sources']) ok(d[k] !== undefined && d[k] !== '', tag + 'missing ' + k);
  ok(['2026-12-20','2026-12-21'].includes(d.lastVerifiedDate), tag + 'lastVerifiedDate must be 2026-12-20 or 2026-12-21');
  ok(f === d.slug + '.json', tag + 'filename must match slug');
  ok(Array.isArray(d.sources) && d.sources.length >= 1, tag + 'needs sources');
  for (const s of d.sources || []) {
    ok(typeof s.name === 'string' && s.name.length > 3, tag + 'source missing name');
    ok(/^https:\/\//.test(s.url || ''), tag + 'source URL must be https: ' + s.url);
  }
  if (d.engine === 'mexico') {
    ok(d.mexicoParams && d.mexicoParams.umaDaily === 117.31, tag + 'mexico params');
  } else {
    ok(Array.isArray(d.contributions) && d.contributions.length >= 1, tag + 'needs contributions');
    for (const c of d.contributions || []) {
      ok(formulas.has(c.formula), tag + 'unknown formula ' + c.formula + ' on ' + c.id);
      ok(!!c.rateLabel && !!c.agency, tag + 'contribution ' + c.id + ' needs rateLabel and agency');
    }
  }
  for (const x of d.mandatoryExtras || []) ok(x.fractionOfAnnualSalary > 0 && x.fractionOfAnnualSalary < 0.5, tag + 'bad extra fraction ' + x.id);
}
const fed = readJson(path.join(ROOT, 'data/us-federal.json'));
ok(fed.contributions.find((c) => c.id === 'ss').params.cap === 184500, 'federal SS wage base 184,500');
for (const [f, d] of states) {
  ok(d.contributions.some((c) => c.id === 'ss') && d.contributions.some((c) => c.id === 'futa'), f + ': must include federal SS and FUTA');
  ok(d.suta && d.suta.newEmployerRate > 0 && d.suta.wageBase > 0, f + ': suta block');
}

console.log('2) Calculator math tests (known values)');
const C = Object.fromEntries(countries.map(([, d]) => [d.slug, d]));
const S = Object.fromEntries(states.map(([, d]) => [d.slug, d]));
const contrib = (d, s) => computeEmployerCost(d, s).contributionsTotal;
// UK: £45,000 -> NIC 15% x 40,000 = 6,000; pension 3% x (45,000-6,240) = 1,162.80
ok(near(contrib(C.uk, 45000), 7162.80), 'UK 45k');
ok(near(contrib(C.uk, 4000), 0), 'UK below thresholds = 0');
ok(near(contrib(C.uk, 80000), 0.15 * 75000 + 0.03 * (50270 - 6240)), 'UK 80k pension capped at UEL');
// Germany: 60,000 x 21.30%
ok(near(contrib(C.germany, 60000), 12780), 'Germany 60k');
ok(near(contrib(C.germany, 150000), 101400 * 0.1075 + 69750 * 0.1055), 'Germany ceilings');
// Canada: 80,000 -> CPP 4,230.45 + CPP2 216 + EI 1,572.30
ok(near(contrib(C.canada, 80000), 4230.45 + 216 + 1572.30), 'Canada 80k');
ok(near(contrib(C.canada, 100000), 4230.45 + 416 + 1572.30), 'Canada 100k max');
// India: 12,00,000 -> PF capped 3,00,000 x 13% = 39,000; no ESI
ok(near(contrib(C.india, 1200000), 39000), 'India 12L');
ok(near(contrib(C.india, 240000), 240000 * 0.13 + 240000 * 0.0325), 'India ESI eligible');
// Brazil: base 72,000 + 6,000 + 8,000 = 86,000 x 31.5% = 27,090; extras 14,000
{
  const r = computeEmployerCost(C.brazil, 72000);
  ok(near(r.extrasTotal, 14000), 'Brazil extras');
  ok(near(r.contributionsTotal, 27090), 'Brazil contributions');
  ok(near(r.totalCost, 113090), 'Brazil total');
}
// Mexico: 120,000/yr (10,000/mo) -> monthly ~2,624 (published 30-day example 2,613.94; 365-day basis)
{
  const r = computeEmployerCost(C.mexico, 120000);
  ok(near(r.meta.cyvRate, 0.06026, 1e-9), 'Mexico CYV bracket 6.026%');
  ok(near(r.contributionsTotal / 12, 2624, 3), 'Mexico monthly employer cost ~2,624, got ' + (r.contributionsTotal / 12).toFixed(2));
  ok(near(r.extrasTotal, 120000 * (15 + 3) / 365, 0.5), 'Mexico aguinaldo + prima');
  const hi = mexicoEmployerCost(5000000, C.mexico.mexicoParams);
  ok(near(hi.sbcDaily, 25 * 117.31), 'Mexico SBC capped at 25 UMA');
}
// Poland: 120,000 x (9.76+6.5+1.67+2.45+0.10)% = 24,576
ok(near(contrib(C.poland, 120000), 24576), 'Poland 120k');
ok(near(contrib(C.poland, 400000), 282600 * 0.1626 + 400000 * 0.0422), 'Poland 30x cap');
// Philippines: monthly 40,000 -> SSS 3,530; PhilHealth 1,000; Pag-IBIG 200 => 4,730/mo
ok(near(contrib(C.philippines, 480000), 4730 * 12), 'Philippines 480k');
ok(near(contrib(C.philippines, 120000), (1010 + 250 + 200) * 12), 'Philippines 120k (MSC 10,000; PhilHealth at floor)');
ok(near(computeEmployerCost(C.philippines, 480000).extrasTotal, 40000), 'Philippines 13th month');
// Spain: 35,000 x 32.15%
ok(near(contrib(C.spain, 35000), 11252.5), 'Spain 35k');
ok(near(contrib(C.spain, 100000), 61214.40 * 0.3215 + (67335.84 - 61214.40) * 0.0096 + (91821.60 - 67335.84) * 0.0104 + (100000 - 91821.60) * 0.0122), 'Spain solidarity');
// Australia: 12%
ok(near(contrib(C.australia, 95000), 11400), 'Australia 95k');
ok(near(contrib(C.australia, 300000), 270830 * 0.12), 'Australia MCB cap');
// US states at $75,000: SS 4,650 + Medicare 1,087.50 + FUTA 42
const base = 4650 + 1087.5 + 42;
ok(near(contrib(S.texas, 75000), base + 9000 * 0.027), 'Texas');
ok(near(contrib(S.california, 75000), base + 7000 * 0.034 + 7), 'California');
ok(near(contrib(S.florida, 75000), base + 7000 * 0.027), 'Florida');
ok(near(contrib(S['new-york'], 75000), base + 17600 * 0.041 + 17600 * 0.00075), 'New York');
ok(near(contrib(S.delaware, 75000), base + 14500 * 0.01), 'Delaware');
ok(near(contrib(S.texas, 250000), 184500 * 0.062 + 250000 * 0.0145 + 42 + 243), 'Texas SS wage base cap');
ok(near(computeEmployerCost(S.texas, 0).totalCost, 0), 'zero salary');
// New Dec 21 states at $75,000
ok(near(contrib(S.georgia, 75000), base + 9500 * 0.027), 'Georgia');
ok(near(contrib(S.illinois, 75000), base + 14250 * 0.0335), 'Illinois');
ok(near(contrib(S['north-carolina'], 75000), base + 34200 * 0.01), 'North Carolina');

console.log('3) Built output: routes, JSON-LD, links, content rules');
ok(fs.existsSync(DIST), 'dist/ exists (run npm run build first)');
const expectedRoutes = [
  '/',
  ...expectedCountries.map((s) => '/' + s + '-employer-cost-calculator/'),
  ...expectedStates.map((s) => '/' + s + '-payroll-tax-calculator/'),
  '/compare/deel-vs-remote-vs-oyster-vs-gusto/',
  '/about/', '/disclosure/', '/privacy/', '/terms/',
];
const fileFor = (route) => path.join(DIST, route, 'index.html');
const html = {};
for (const r of expectedRoutes) {
  const f = fileFor(r);
  ok(fs.existsSync(f), 'missing route ' + r);
  if (fs.existsSync(f)) html[r] = fs.readFileSync(f, 'utf8');
}
ok(expectedRoutes.length === 24, 'expected 24 routes');
const calcRoutes = expectedRoutes.filter((r) => r.includes('calculator'));
for (const r of calcRoutes) {
  const h = html[r] || '';
  const lds = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } });
  ok(lds.every(Boolean) && lds.length >= 4, r + ' JSON-LD blocks parse');
  const types = lds.filter(Boolean).map((x) => x['@type']);
  for (const t of ['WebSite', 'SoftwareApplication', 'FAQPage', 'BreadcrumbList']) ok(types.includes(t), r + ' missing JSON-LD ' + t);
  ok(/<link rel="canonical" href="https:\/\/hirecostindex\.com\//.test(h), r + ' canonical');
  ok(/id="salary"/.test(h), r + ' calculator input present');
  ok(/Primary sources/.test(h), r + ' sources section');
  ok(/Cane Capital LLC/.test(h), r + ' entity');
}
for (const r of ['/', '/compare/deel-vs-remote-vs-oyster-vs-gusto/']) {
  const h = html[r] || '';
  ok(/application\/ld\+json/.test(h), r + ' has JSON-LD');
}
// sitemap + robots
const sm = fs.existsSync(path.join(DIST, 'sitemap.xml')) ? fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8') : '';
for (const r of expectedRoutes) ok(sm.includes('<loc>https://hirecostindex.com' + r + '</loc>'), 'sitemap missing ' + r);
const rb = fs.existsSync(path.join(DIST, 'robots.txt')) ? fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8') : '';
ok(rb.includes('Sitemap: https://hirecostindex.com/sitemap.xml'), 'robots.txt sitemap line');

// internal links
let linkCount = 0;
const allHtml = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) allHtml.push(p); } };
if (fs.existsSync(DIST)) walk(DIST);
for (const f of allHtml) {
  const h = fs.readFileSync(f, 'utf8');
  for (const m of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
    let u = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(u)) continue;
    if (u.startsWith('#')) continue;
    linkCount++;
    u = u.split('#')[0].split('?')[0];
    let target;
    if (u.startsWith('/')) {
      target = u.endsWith('/') ? path.join(DIST, u, 'index.html') : path.join(DIST, u);
      if (!fs.existsSync(target) && fs.existsSync(path.join(DIST, u, 'index.html'))) target = path.join(DIST, u, 'index.html');
    } else {
      target = path.join(path.dirname(f), u);
    }
    ok(fs.existsSync(target), 'broken internal link ' + m[1] + ' in ' + path.relative(DIST, f));
  }
}
console.log('   checked ' + linkCount + ' internal links across ' + allHtml.length + ' HTML files');

// content rules: no Cloudflare, no LinkedIn, no fake affiliate ids; scan source + dist (excluding node_modules)
const scanRoots = ['src', 'data', 'public', 'scripts', 'docs', 'dist', 'astro.config.mjs', 'README.md', 'package.json'];
const banned = [/cloudflare/i, /linkedin/i];
const scan = (p) => {
  if (!fs.existsSync(p)) return;
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const e of fs.readdirSync(p)) scan(path.join(p, e)); return; }
  if (!/\.(html|css|js|mjs|ts|astro|json|md|txt|xml|svg)$/.test(p)) return;
  if (p.endsWith('validate-site.mjs')) return;
  const s = fs.readFileSync(p, 'utf8').replace(/<a class="cc-share-btn li"[\s\S]*?<\/a>/g, '');
  for (const b of banned) ok(!b.test(s), 'banned term ' + b + ' in ' + path.relative(ROOT, p));
};
scanRoots.forEach((r) => scan(path.join(ROOT, r)));
const aff = readJson(path.join(ROOT, 'data/affiliates.json'));
for (const [k, v] of Object.entries(aff.vendors)) {
  ok(v.trackingUrl === null || /^https:\/\//.test(v.trackingUrl), 'affiliate trackingUrl for ' + k);
  ok(/^https:\/\//.test(v.officialUrl), 'officialUrl for ' + k);
}

console.log('\n' + (failures === 0 ? 'PASS' : 'FAIL') + ': ' + (checks - failures) + '/' + checks + ' checks passed');
process.exit(failures === 0 ? 0 : 1);
