import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Where data/ and docs/ are. The tests use a copy of their own, so a change of the texts never breaks them. */
export const CONTENT = process.env.CONTENT_DIR || ROOT;

/** What data/settings.json may say, with what holds when it says nothing. */
export const DEFAULTS = { visit_counter: true, home_board: true, home_tasks: true, home_latest: true, home_featured: true, home_about: true, latest_count: 5, checksums: true, forum_links: true };
export function readSettings() {
  const path = join(CONTENT, 'data/settings.json');
  return { ...DEFAULTS, ...(existsSync(path) ? readJson(path) : {}) };
}

/** The registry as the visitors see it, without the applications that are marked "hidden". */
export const visible = (registry) => ({ ...registry, applications: registry.applications.filter((a) => !a.hidden) });

const [owner = 'Executor21', repo = 'CM-Tools'] = (process.env.GITHUB_REPOSITORY || '').split('/').filter(Boolean);
/** The public address of the site. Set SITE_URL when it gets a domain of its own. */
export const SITE_URL = (process.env.SITE_URL || `https://${owner.toLowerCase()}.github.io/${repo}`).replace(/\/*$/, '/');

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
