// Checks the registry, the translations and the release data. Run it alone, or use its functions.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BUILDS, isReleaseUrl } from './lib/releases.mjs';
import { CONTENT, DEFAULTS, ROOT, readJson, readSettings, visible } from './lib/util.mjs';

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) && !Number.isNaN(Date.parse(v));

export function validateRegistry(registry) {
  const problems = [];
  const check = (ok, text) => ok || problems.push(text);
  const apps = registry?.applications;
  if (!Array.isArray(apps)) return ['applications.json has no list of applications'];
  check(apps.some((a) => !a.hidden && a.application_type === 'application'), 'applications.json has no application to show');
  for (const key of ['id', 'repository', 'website_order']) check(new Set(apps.map((a) => a[key])).size === apps.length, `the same ${key} is used twice`);
  for (const app of apps) {
    const at = app.id ?? '(no id)';
    check(/^[a-z0-9-]+$/.test(app.id ?? ''), `${at}: id`);
    for (const key of ['name', 'category', 'description_en', 'description_el', 'icon']) check(isText(app[key]), `${at}: ${key} is missing`);
    check(new RegExp(`^${registry.owner}/[\\w.-]+$`).test(app.repository ?? ''), `${at}: repository`);
    check(['application', 'library'].includes(app.application_type), `${at}: application_type`);
    check(app.release_tracking === (app.application_type === 'application'), `${at}: release_tracking`);
    check(app.application_type === 'library' || (isText(app.task_en) && isText(app.task_el)), `${at}: task`);
    check(Array.isArray(app.games) && app.games.length > 0, `${at}: games`);
    check(app.forum_url === null || /^https:\/\//.test(app.forum_url ?? ''), `${at}: forum_url`);
    check(isText(app.icon) && existsSync(join(ROOT, app.icon)), `${at}: icon file is missing`);
    if (app.extra_file) {
      for (const key of ['name', 'description_en', 'description_el']) check(isText(app.extra_file[key]), `${at}: extra_file ${key} is missing`);
      check(/^[a-z0-9-]+$/.test(app.extra_file.id ?? '') && !apps.some((a) => a.id === app.extra_file.id), `${at}: extra_file id`);
    }
    check(app.extra_file?.also_named === undefined || (Array.isArray(app.extra_file.also_named) && app.extra_file.also_named.every(isText)), `${at}: extra_file also_named`);
    check([undefined, true, false].includes(app.hidden), `${at}: hidden`);
    check(!Object.keys(app).some((k) => /^(version|latest|release_date)/.test(k)), `${at}: versions do not belong in the registry`);
  }
  return problems;
}

export function validateSettings(settings) {
  return Object.entries(DEFAULTS)
    .filter(([key, normal]) => (typeof normal === 'boolean' ? typeof settings[key] !== 'boolean' : !Number.isInteger(settings[key]) || settings[key] < 1 || settings[key] > 20))
    .map(([key]) => `settings.json: ${key}`);
}

export function validateTranslations({ en = {}, el = {} }, registry) {
  const problems = [];
  const slots = (text) => (String(text).match(/\{\w+\}/g) ?? []).sort().join();
  for (const key of new Set([...Object.keys(en), ...Object.keys(el)])) {
    if (!isText(en[key]) || !isText(el[key])) problems.push(`translation ${key} is missing in ${isText(en[key]) ? 'Greek' : 'English'}`);
    else if (slots(en[key]) !== slots(el[key])) problems.push(`translation ${key} has different {values}`);
  }
  for (const app of registry.applications) {
    for (const key of [`cat.${app.category}`, ...app.games.map((g) => `game.${g}`)]) if (!en[key]) problems.push(`translation ${key} is missing`);
  }
  return problems;
}

export function validateReleases(data, registry) {
  const problems = [];
  const check = (ok, text) => ok || problems.push(text);
  if (data?.schema !== 1 || !isDate(data.generated_at) || !Array.isArray(data.failed) || typeof data.repositories !== 'object') return ['releases.json does not have the expected form'];
  for (const app of registry.applications) {
    const r = data.repositories?.[app.id];
    if (!r) { problems.push(`${app.id}: missing`); continue; }
    check(['published', 'no_release', 'unavailable'].includes(r.status), `${app.id}: status`);
    check(new RegExp(`^${registry.owner}/[\\w.-]+$`, 'i').test(r.repository ?? ''), `${app.id}: repository`);
    check((r.status === 'published') === Boolean(r.release), `${app.id}: status and release disagree`);
    check(r.status === 'unavailable' || isDate(r.checked_at), `${app.id}: checked_at`);
    check(r.stale === false || data.failed.includes(app.id), `${app.id}: stale but not in the failed list`);
    check(Array.isArray(r.changes) && r.changes.every(isText), `${app.id}: changes`);
    for (const key of ['source_version', 'core_version']) check(r[key] === null || /^\d+(\.\d+)+/.test(r[key]), `${app.id}: ${key}`);
    const x = r.extra_file;
    if (x) {
      check(isText(x.name) && /^\d+\.\d+$/.test(x.version) && Number.isFinite(x.size) && x.size > 0, `${app.id}: extra file`);
      check(isReleaseUrl(x.url, registry.owner), `${app.id}: address of the extra file`);
      check(x.sha256 === null || /^[0-9a-f]{64}$/.test(x.sha256), `${app.id}: checksum of the extra file`);
    }
    if (!r.release) continue;
    check(isText(r.release.tag) && isText(r.release.name), `${app.id}: tag or name`);
    check(isDate(r.release.published_at), `${app.id}: published_at`);
    check(isReleaseUrl(r.release.url, registry.owner), `${app.id}: release address`);
    check(Array.isArray(r.release.assets), `${app.id}: assets`);
    for (const a of r.release.assets ?? []) {
      check(isText(a.name) && Number.isFinite(a.size) && a.size > 0 && (a.build === null || BUILDS.includes(a.build)), `${app.id}: file ${a.name}`);
      check(isReleaseUrl(a.url, registry.owner), `${app.id}: address of ${a.name}`);
      check(a.sha256 === null || /^[0-9a-f]{64}$/.test(a.sha256), `${app.id}: checksum of ${a.name}`);
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const registry = readJson(join(CONTENT, 'data/applications.json'));
  const releases = process.env.RELEASES_FILE || join(ROOT, 'data/releases.json');
  const problems = [
    ...validateRegistry(registry),
    ...validateTranslations(readJson(join(CONTENT, 'data/translations.json')), registry),
    ...validateSettings(readSettings()),
    ...(existsSync(releases) ? validateReleases(readJson(releases), visible(registry)) : []),
  ];
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`Valid: ${registry.applications.length} repositories, translations${existsSync(releases) ? ', release data' : ' (no release data yet)'}.`);
}
