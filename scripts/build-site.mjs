// Builds the static site into _site/: every page in English and in Greek (under /el/).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DOCS, PAGES, renderPage } from './lib/pages.mjs';
import { ROOT, SITE_URL, readJson } from './lib/util.mjs';
import { validateRegistry, validateReleases, validateTranslations } from './validate-data.mjs';

const OUT = process.env.OUT_DIR || join(ROOT, '_site');
const RELEASES = process.env.RELEASES_FILE || join(ROOT, 'data/releases.json');

const registry = readJson(join(ROOT, 'data/applications.json'));
const translations = readJson(join(ROOT, 'data/translations.json'));
if (!existsSync(RELEASES)) {
  console.error('data/releases.json is missing. Run "npm run fetch" first.');
  process.exit(1);
}
const releases = readJson(RELEASES);
const problems = [...validateRegistry(registry), ...validateTranslations(translations, registry), ...validateReleases(releases, registry)];
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const doc = (lang, name) => readFileSync(join(ROOT, 'docs', lang, `${name}.md`), 'utf8');
const write = (path, text) => {
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), text);
};

rmSync(OUT, { recursive: true, force: true });
for (const folder of ['assets', 'css', 'js']) cpSync(join(ROOT, folder), join(OUT, folder), { recursive: true });
for (const file of ['applications.json', 'translations.json']) cpSync(join(ROOT, 'data', file), join(OUT, 'data', file));
cpSync(RELEASES, join(OUT, 'data/releases.json'));

const all = [...PAGES, ...DOCS];
for (const lang of ['en', 'el']) {
  for (const page of all) write(`${lang === 'el' ? 'el/' : ''}${page.path}index.html`, renderPage({ page, lang, registry, translations, releases, doc }));
}
write('404.html', renderPage({ page: { id: 'e404', path: '' }, lang: 'en', registry, translations, releases, doc }));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  ['', 'el/'].flatMap((l) => all.map((p) => `<url><loc>${SITE_URL}${l}${p.path}</loc></url>`)).join('\n')}\n</urlset>\n`);
console.log(`Built ${all.length * 2 + 1} pages in ${OUT} for ${SITE_URL}`);
