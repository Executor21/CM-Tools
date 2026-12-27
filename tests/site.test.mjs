// Runs the real scripts against a small stand-in for the GitHub API.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';
import { ROOT, readJson } from '../scripts/lib/util.mjs';

const run = promisify(execFile);
const registry = readJson(join(ROOT, 'data/applications.json'));
const dir = mkdtempSync(join(tmpdir(), 'cm-tools-'));
const RELEASES = join(dir, 'releases.json');
let server;
let api;
const down = new Set(); // repositories that answer with an error
const methods = new Set();

const NAUGHTY = 'CM Start Year <img src=x onerror=alert(1)> 2.8';
const files = (repo, tag, names) => names.map((name) => ({ name, state: 'uploaded', size: 70e6, digest: `sha256:${'a'.repeat(64)}`, browser_download_url: `https://github.com/Executor21/${repo}/releases/download/${tag}/${name}` }));
const release = (repo, tag, date, names, more = {}) => ({ tag_name: tag, name: tag, draft: false, prerelease: false, published_at: date, html_url: `https://github.com/Executor21/${repo}/releases/tag/${tag}`, assets: files(repo, tag, names), ...more });
const ALL = ['A.x64.exe', 'A.x32.exe', 'A.Win7.x64.exe', 'A.Win7.x32.exe', 'A.Source.zip'];
const LISTS = {
  'CM-Scout': (r) => [release(r, 'CMScout5.0', '2026-12-26T00:00:00Z', ALL, { prerelease: true }), release(r, 'CMScout4.8', '2026-12-24T00:00:00Z', ALL)],
  'CM-Save-Editor': (r) => [release(r, 'CMSaveEditor0.9', '2026-12-24T00:00:00Z', ['A.x64.exe'])], // builds are missing
  'CM-Patch-Manager': (r) => [release(r, 'CMPatchManager2.0', '2026-12-24T00:00:00Z', [])], // no files
  'CM-Database-Builder': (r) => [release(r, 'B4.3', '2026-12-25T00:00:00Z', ALL), release(r, 'B4.2', '2026-12-24T00:00:00Z', [...ALL, 'Players.And.Staff.Pool.1.4.zip'])],
  'CM-Tactic-Ranks': () => [], // no release
  'CM-Start-Year': (r) => [release(r, 'Odd', '2026-12-24T00:00:00Z', ALL, { name: NAUGHTY })], // no version in the tag
};

before(async () => {
  server = createServer((request, response) => {
    methods.add(request.method);
    const [, , , repo, ...rest] = request.url.split('?')[0].split('/');
    const send = (code, body) => { response.writeHead(code); response.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    if (down.has(repo) || down.has('*')) return send(502, 'down');
    if (!rest.length) return send(200, { full_name: `Executor21/${repo}`, private: false, default_branch: 'main' });
    if (rest[0] === 'releases') return send(200, (LISTS[repo] ?? ((r) => [release(r, 'App1.2', '2026-12-23T00:00:00Z', ALL)]))(repo));
    if (rest.at(-1) === 'package.json' && rest.length === 2) return send(200, '{"version":"9.9.0"}');
    if (rest.at(-1) === 'VENDORED.md') return send(200, '# cm0102-core 1.4.0');
    return send(404, {});
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  api = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); rmSync(dir, { recursive: true, force: true }); });

const script = (name, env = {}) => run(process.execPath, [join(ROOT, 'scripts', name)], {
  env: { PATH: process.env.PATH, GITHUB_API_URL: api, RETRY_MS: '1', RELEASES_FILE: RELEASES, PREVIOUS_RELEASES: RELEASES, OUT_DIR: join(dir, 'site'), SITE_URL: 'https://example.org/CM-Tools/', ...env },
});
const page = (path) => readFileSync(join(dir, 'site', path, 'index.html'), 'utf8');
const article = (html, id) => new RegExp(`<article class="\\w+" id="${id}"[\\s\\S]*?</article>`).exec(html)[0];

test('the ten repositories are read, only with GET', async () => {
  await script('fetch-releases.mjs');
  const data = readJson(RELEASES);
  assert.equal(Object.keys(data.repositories).length, 10);
  assert.deepEqual(data.failed, []);
  assert.deepEqual([...methods], ['GET']);
  assert.equal(data.repositories['cm-scout'].release.tag, 'CMScout4.8', 'the prerelease 5.0 is not shown');
  assert.equal(data.repositories['cm-tactic-ranks'].status, 'no_release');
  assert.equal(data.repositories['cm0102-core'].release, null);
  assert.equal(data.repositories['cm-start-year'].release.version, null);
});

test('missing releases, missing files and odd names are shown as they are', async () => {
  await script('build-site.mjs');
  const html = page('downloads');
  assert.match(article(html, 'cm-tactic-ranks'), /No published release yet/);
  assert.match(article(html, 'cm-patch-manager'), /This release has no Windows files/);
  const partial = article(html, 'cm-save-editor');
  assert.equal(partial.match(/class="button/g).length, 1);
  assert.match(partial, /Not every Windows build/);
  assert.doesNotMatch(html, /Source\.zip/);
  assert.doesNotMatch(html, /CMScout5\.0/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x/);
  for (const folder of ['', 'el/']) {
    assert.match(article(page(`${folder}downloads`), 'cm-database-builder'), /id="players-and-staff-pool"[\s\S]*B4\.2\/Players\.And\.Staff\.Pool\.1\.4\.zip"/);
    assert.match(article(page(`${folder}applications`), 'cm-database-builder'), /downloads\/#players-and-staff-pool"/);
  }
  assert.match(article(html, 'cm0102-core'), /Development library/);
});

test('a repository that fails keeps its last valid data and the site says so', async () => {
  down.add('CM-Scout');
  await script('fetch-releases.mjs');
  const scout = readJson(RELEASES).repositories['cm-scout'];
  assert.equal(scout.stale, true);
  assert.equal(scout.release.tag, 'CMScout4.8');
  await script('build-site.mjs');
  assert.match(page('downloads'), /last refresh from GitHub failed for: CM Scout\./);
  assert.match(page('el/downloads'), /απέτυχε για: CM Scout\./);
});

test('without earlier data a failure is shown as a failure, not as "no release"', async () => {
  await script('fetch-releases.mjs', { PREVIOUS_RELEASES: join(dir, 'none.json') });
  assert.equal(readJson(RELEASES).repositories['cm-scout'].status, 'unavailable');
  await script('build-site.mjs');
  const scout = article(page('downloads'), 'cm-scout');
  assert.match(scout, /could not be loaded/);
  assert.match(scout, /CM-Scout\/releases"/);
  down.clear();
});

test('when nothing can be read, nothing is written', async () => {
  const old = readFileSync(RELEASES, 'utf8');
  down.add('*');
  await assert.rejects(script('fetch-releases.mjs'), /could not be read at all/);
  assert.equal(readFileSync(RELEASES, 'utf8'), old);
  down.clear();
});

test('damaged release data stops the build', async () => {
  const data = readJson(RELEASES);
  data.repositories['cm-start-year'].release.assets[0].url = 'https://example.com/bad.exe';
  const bad = join(dir, 'bad.json');
  writeFileSync(bad, JSON.stringify(data));
  await assert.rejects(script('build-site.mjs', { RELEASES_FILE: bad }), /cm-start-year: address of A\.x64\.exe/);
});

test('every page exists in both languages and every inner link and anchor leads somewhere', async () => {
  await script('fetch-releases.mjs');
  await script('build-site.mjs');
  const site = join(dir, 'site');
  const pages = readdirSync(site, { recursive: true }).filter((f) => f.endsWith('index.html'));
  assert.equal(pages.length, 20);
  for (const file of pages) {
    const html = readFileSync(join(site, file), 'utf8');
    const greek = file.startsWith('el');
    assert.match(html, new RegExp(`<html lang="${greek ? 'el' : 'en'}">`));
    assert.match(html, /<p class="visits"[^>]* hidden>/, `${file}: the counter stays hidden until it has a number`);
    assert.equal(html.match(/<h1/g).length, 1, `${file}: one h1`);
    assert.doesNotMatch(html, /undefined|\{\w+\}|NaN/, file);
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
      if (/^https:/.test(href)) continue;
      const [path, anchor] = href.split('#');
      let target = path ? resolve(site, dirname(file), path) : join(site, file);
      if (existsSync(join(target, 'index.html'))) target = join(target, 'index.html');
      assert.ok(existsSync(target), `${file}: ${href}`);
      if (anchor) assert.ok(readFileSync(target, 'utf8').includes(`id="${decodeURIComponent(anchor)}"`), `${file}: ${href}`);
    }
    for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="noopener noreferrer"/);
  }
  for (const app of registry.applications) {
    for (const [lang, folder] of [['en', ''], ['el', 'el/']]) {
      const card = article(page(`${folder}applications`), app.id);
      assert.ok(card.includes(`https://github.com/${app.repository}"`), `${app.id}: repository link`);
      assert.ok(card.includes(app[`description_${lang}`].slice(0, 40)), `${app.id}: ${lang} description`);
      if (app.release_tracking) assert.ok(card.includes(`https://github.com/${app.repository}/releases"`), `${app.id}: all releases`);
    }
  }
});
