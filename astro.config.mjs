import { defineConfig } from 'astro/config';

// Static site for Vercel or GitHub Pages. Trailing slashes keep URLs stable.
export default defineConfig({
  site: 'https://hirecostindex.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
});
