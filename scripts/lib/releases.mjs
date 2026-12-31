// Pure rules: which release counts as the latest stable one, and what its files are.

export const BUILDS = ['x64', 'x32', 'win7-x64', 'win7-x32'];

/** The newest published release that is neither a draft nor a prerelease, or null. */
export function selectStable(releases) {
  return releases
    .filter((r) => r && r.draft === false && r.prerelease === false && !Number.isNaN(Date.parse(r.published_at)))
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0] ?? null;
}

/** "CMDatabaseTool6.9" -> "6.9". Null when the tag has no version: nothing is guessed. */
export function versionOfTag(tag) {
  return /(?:^|[^\d.])(\d+(?:\.\d+)+)$/.exec(tag)?.[1] ?? null;
}

/** Which Windows build a file is, from its real name. Null for anything else. */
export function buildOfAsset(name) {
  if (!/\.exe$/i.test(name)) return null;
  const arch = /(?:^|[ ._-])x(64|32)(?=[ ._-])/i.exec(name)?.[1];
  if (!arch) return null;
  return `${/(?:^|[ ._-])win7(?=[ ._-])/i.test(name) ? 'win7-' : ''}x${arch}`;
}

/** Only addresses of release files of this owner on github.com are accepted. */
export function isReleaseUrl(url, owner) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/');
    return u.protocol === 'https:' && u.host === 'github.com' && !u.username && !u.password &&
      parts[1]?.toLowerCase() === owner.toLowerCase() && parts[3] === 'releases';
  } catch {
    return false;
  }
}

export function readRelease(raw, owner) {
  if (typeof raw.tag_name !== 'string' || !raw.tag_name) throw new Error('release without a tag');
  if (!isReleaseUrl(raw.html_url, owner)) throw new Error('release with an unexpected address');
  const assets = (Array.isArray(raw.assets) ? raw.assets : [])
    .filter((a) => a && a.state === 'uploaded' && typeof a.name === 'string' &&
      Number.isFinite(a.size) && a.size > 0 && isReleaseUrl(a.browser_download_url, owner))
    .map((a) => ({
      name: a.name,
      build: buildOfAsset(a.name),
      size: a.size,
      sha256: /^sha256:([0-9a-f]{64})$/.exec(a.digest ?? '')?.[1] ?? null,
      url: a.browser_download_url,
    }));
  return {
    tag: raw.tag_name,
    name: raw.name || raw.tag_name,
    version: versionOfTag(raw.tag_name),
    published_at: raw.published_at,
    url: raw.html_url,
    assets,
  };
}

/**
 * The newest "<name> x.y.zip" (for any of the names, so a renamed file is still found) among the files of all stable releases, or null.
 * All of them, because an extra file is not uploaded again with every release. GitHub writes spaces as dots.
 */
export function selectExtraFile(releases, names, owner) {
  const words = [names].flat().map((name) => name.trim().split(/\s+/).map((w) => w.replace(/[^\w]/g, '\\$&')).join('[ ._-]+')).join('|');
  const pattern = new RegExp(`^(?:${words})[ ._-]+v?(\\d+)\\.(\\d+)\\.zip$`, 'i');
  return releases
    .filter((r) => r && r.draft === false && r.prerelease === false && !Number.isNaN(Date.parse(r.published_at)))
    .flatMap((r) => readRelease(r, owner).assets.map((a) => ({ file: a, version: pattern.exec(a.name)?.slice(1).map(Number), date: Date.parse(r.published_at) })))
    .filter((f) => f.version)
    .sort((a, b) => b.version[0] - a.version[0] || b.version[1] - a.version[1] || b.date - a.date)
    .map(({ file: { build, ...file }, version }) => ({ ...file, version: version.join('.') }))[0] ?? null;
}

/** The first sentence of every point under "## <version>" in a CHANGELOG.md. */
export function changesOf(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^##\\s+\\[?v?${version.replaceAll('.', '\\.')}\\]?(?![\\d.])`).test(l));
  if (start < 0) return [];
  const items = [];
  for (const line of lines.slice(start + 1)) {
    if (/^##?\s/.test(line)) break;
    const text = /^[-*]\s+(.+)/.exec(line)?.[1].replace(/\*\*|`/g, '');
    if (!text || /^(built on|shared library)\b/i.test(text)) continue;
    items.push(/^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text);
  }
  return items;
}

/** The version of CM0102 Core named in the copy that an application carries. */
export function coreVersionOf(text) {
  return /(?:cm0102-core |"version":\s*")(\d+\.\d+)/.exec(text)?.[1] ?? null;
}
