import type { APIRoute } from 'astro';
import { countries, states, countryPath, statePath, COMPARE_PATH } from '../lib/data.mjs';

export const GET: APIRoute = () => {
  const paths = ['/', ...countries.map(countryPath), ...states.map(statePath), COMPARE_PATH, '/about/', '/disclosure/', '/privacy/', '/terms/'];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => '  <url><loc>https://hirecostindex.com' + p + '</loc><lastmod>2026-12-20</lastmod></url>').join('\n') +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
