import type { APIRoute } from 'astro';
import { countries, states, countryPath, statePath, COMPARE_PATH } from '../lib/data.mjs';

export const GET: APIRoute = () => {
  const paths = ['/', ...countries.map(countryPath), ...states.map(statePath), COMPARE_PATH, '/about/', '/disclosure/', '/privacy/', '/terms/', '/data/', '/compare/deel-vs-remote/', '/compare/gusto-vs-rippling/', '/updates/', '/embed/', '/employee-true-cost-calculator/', '/1099-vs-w2-cost-calculator/'];
  const changed = ['/', '/updates/', '/compare/gusto-vs-rippling/', '/employee-true-cost-calculator/', '/1099-vs-w2-cost-calculator/'];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => '  <url><loc>https://hirecostindex.com' + p + '</loc><lastmod>' + (changed.includes(p) ? '2026-12-21' : '2026-12-20') + '</lastmod></url>').join('\n') +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
