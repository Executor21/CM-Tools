// Builds the static site into _site/: every page in English and in Greek (under /el/).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DOCS, PAGES, renderPage } from './lib/pages.mjs';
import { CONTENT, ROOT, SITE_URL, readJson, readSettings, visible } from './lib/util.mjs';
import { validateRegistry, validateReleases, validateSettings, validateTranslations } from './validate-data.mjs';

const OUT = process.env.OUT_DIR || join(ROOT, '_site');
const RELEASES = process.env.RELEASES_FILE || join(ROOT, 'data/releases.json');

const whole = readJson(join(CONTENT, 'data/applications.json'));
const registry = visible(whole);
const settings = readSettings();
const translations = readJson(join(CONTENT, 'data/translations.json'));
if (!existsSync(RELEASES)) {
  console.error('data/releases.json is missing. Run "npm run fetch" first.');
  process.exit(1);
}
const releases = readJson(RELEASES);
const problems = [...validateRegistry(whole), ...validateSettings(settings), ...validateTranslations(translations, registry), ...validateReleases(releases, registry)];
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const doc = (lang, name) => readFileSync(join(CONTENT, 'docs', lang, `${name}.md`), 'utf8');
const write = (path, text) => {
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), text);
};

rmSync(OUT, { recursive: true, force: true });
for (const folder of ['assets', 'css', 'js']) cpSync(join(ROOT, folder), join(OUT, folder), { recursive: true });
write('data/applications.json', `${JSON.stringify(registry, null, 2)}\n`);
cpSync(join(CONTENT, 'data/translations.json'), join(OUT, 'data/translations.json'));
cpSync(RELEASES, join(OUT, 'data/releases.json'));

const all = [...PAGES, ...DOCS];
for (const lang of ['en', 'el']) {
  for (const page of all) write(`${lang === 'el' ? 'el/' : ''}${page.path}index.html`, renderPage({ page, lang, registry, translations, releases, settings, doc }));
}
write('404.html', renderPage({ page: { id: 'e404', path: '' }, lang: 'en', registry, translations, releases, settings, doc }));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  ['', 'el/'].flatMap((l) => all.map((p) => `<url><loc>${SITE_URL}${l}${p.path}</loc></url>`)).join('\n')}\n</urlset>\n`);
console.log(`Built ${all.length * 2 + 1} pages in ${OUT} for ${SITE_URL}`);
