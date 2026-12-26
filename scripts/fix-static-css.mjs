// Post-build: static pages copied from public/ (e.g. /support/, /washington-contractor-license-renewal/)
// reference hashed /_astro/*.css files. When a referenced file no longer exists after a rebuild,
// repoint it to the current main stylesheet (largest :root bundle) or drop it if a same-kind bundle is already linked.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const astroDir = path.join(dist, '_astro');
if (!fs.existsSync(astroDir)) process.exit(0);
const cssFiles = fs.readdirSync(astroDir).filter((f) => f.endsWith('.css'));
const read = (f) => fs.readFileSync(path.join(astroDir, f), 'utf8');
const kind = (css) => {
  if (/^\s*(@font-face|:root)/.test(css) || css.includes(':root{')) return 'main';
  if (css.includes('.cc-network')) return 'network';
  if (css.includes('.kit-news')) return 'kit';
  if (css.includes('.cc-fresh')) return 'fresh';
  return 'other:' + css.slice(0, 40);
};
const mainCss = cssFiles.filter((f) => kind(read(f)) === 'main').sort((a, b) => read(b).length - read(a).length)[0];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
let fixed = 0;
for (const file of walk(dist)) {
  let html = fs.readFileSync(file, 'utf8');
  const refs = [...html.matchAll(/<link[^>]*href="(\/_astro\/[^"]+\.css)"[^>]*>/g)];
  const missing = refs.filter((m) => !fs.existsSync(path.join(dist, m[1])));
  if (!missing.length) continue;
  const present = refs.filter((m) => fs.existsSync(path.join(dist, m[1]))).map((m) => path.basename(m[1]));
  const presentKinds = new Set(present.map((f) => kind(read(f))));
  for (const m of missing) {
    if (mainCss && !presentKinds.has('main')) {
      html = html.replace(m[0], m[0].replace(m[1], '/_astro/' + mainCss));
      presentKinds.add('main');
      console.log(`  ${path.relative(dist, file)}: ${m[1]} -> /_astro/${mainCss}`);
    } else {
      html = html.replace(m[0], '');
      console.log(`  ${path.relative(dist, file)}: removed stale ${m[1]}`);
    }
    fixed++;
  }
  fs.writeFileSync(file, html);
}
console.log(`fix-static-css: ${fixed} stale stylesheet reference(s) fixed`);
