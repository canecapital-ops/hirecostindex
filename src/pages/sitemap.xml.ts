import type { APIRoute } from 'astro';
import { countries, states, countryPath, statePath, COMPARE_PATH } from '../lib/data.mjs';

// /embed/ is intentionally excluded: it is noindex,follow (iframe embed widget), and listing it
// in sitemap.xml triggers Search Console "Submitted URL marked 'noindex'" errors.
export const GET: APIRoute = () => {
  const paths = ['/', ...countries.map(countryPath), ...states.map(statePath), COMPARE_PATH, '/about/', '/disclosure/', '/privacy/', '/terms/', '/data/', '/compare/deel-vs-remote/', '/compare/gusto-vs-rippling/', '/compare/deel-vs-oyster/',
    '/compare/california-vs-texas-vs-florida-vs-new-york-employer-cost/',
    '/compare/uk-vs-germany-vs-spain-vs-poland-employer-cost/',
    '/compare/us-vs-canada-vs-mexico-vs-brazil-employer-cost/', '/updates/', '/advertise/', '/employee-true-cost-calculator/', '/1099-vs-w2-cost-calculator/'];
  const changed26 = ['/', '/updates/', '/compare/deel-vs-oyster/'];
  const changed21 = ['/compare/gusto-vs-rippling/', '/employee-true-cost-calculator/', '/1099-vs-w2-cost-calculator/'];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => {
      const mod = changed26.includes(p) ? '2026-12-26' : (changed21.includes(p) ? '2026-12-21' : '2026-12-20');
      return '  <url><loc>https://hirecostindex.com' + p + '</loc><lastmod>' + mod + '</lastmod></url>';
    }).join('\n') +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
