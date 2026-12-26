import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const [owner = 'Executor21', repo = 'CM-Tools'] = (process.env.GITHUB_REPOSITORY || '').split('/').filter(Boolean);
/** The public address of the site. Set SITE_URL when it gets a domain of its own. */
export const SITE_URL = (process.env.SITE_URL || `https://${owner.toLowerCase()}.github.io/${repo}`).replace(/\/*$/, '/');

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
