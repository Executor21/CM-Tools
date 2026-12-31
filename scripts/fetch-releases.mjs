// Reads the repositories of the registry and writes data/releases.json.
// A repository that cannot be read keeps its last valid data, marked "stale". Nothing is made up.
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { get } from './lib/github.mjs';
import { changesOf, coreVersionOf, readRelease, selectExtraFile, selectStable } from './lib/releases.mjs';
import { CONTENT, ROOT, SITE_URL, readJson, visible } from './lib/util.mjs';
import { validateReleases } from './validate-data.mjs';

const OUT = process.env.RELEASES_FILE || join(ROOT, 'data/releases.json');
const registry = visible(readJson(join(CONTENT, 'data/applications.json')));
const twoPart = (version) => /^(\d+\.\d+)(\.0)?$/.exec(version ?? '')?.[1] ?? version ?? null;

async function readRepository(app) {
  const repo = await get(`/repos/${app.repository}`);
  if (!repo) throw new Error(`${app.repository} was not found`);
  // The name GitHub answers with, so a renamed repository shows its new name.
  const [owner] = repo.full_name.split('/');
  if (owner.toLowerCase() !== registry.owner.toLowerCase() || repo.private) throw new Error(`${app.repository} is not a public repository of ${registry.owner}`);
  const base = `/repos/${repo.full_name}`;
  const file = (path, ref) => get(`${base}/contents/${path}?ref=${encodeURIComponent(ref)}`, { raw: true });

  const list = await get(`${base}/releases?per_page=100`);
  if (!Array.isArray(list)) throw new Error('the list of releases is not a list');
  const stable = app.release_tracking ? selectStable(list) : null;
  const release = stable && readRelease(stable, owner);
  const manifest = await file('package.json', repo.default_branch);
  const changelog = release?.version ? await file('CHANGELOG.md', release.tag) : null;
  const core = release && app.core_version_file ? await file(app.core_version_file, release.tag) : null;

  return {
    status: release ? 'published' : 'no_release',
    stale: false,
    checked_at: new Date().toISOString(),
    repository: repo.full_name,
    source_version: manifest ? twoPart(JSON.parse(manifest).version) : null,
    core_version: core ? coreVersionOf(core) : null,
    changes: changelog ? changesOf(changelog, release.version) : [],
    release,
    ...(app.extra_file && { extra_file: selectExtraFile(list, [app.extra_file.name, ...(app.extra_file.also_named ?? [])], owner) }),
  };
}

/** The data of the last good run: a local file, or the copy on the live site. */
async function readPrevious() {
  try {
    const from = process.env.PREVIOUS_RELEASES || (existsSync(OUT) ? OUT : `${SITE_URL}data/releases.json`);
    let data;
    if (/^https?:/.test(from)) {
      const response = await fetch(from, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) return null;
      data = await response.json();
    } else data = readJson(from);
    const problems = validateReleases(data, registry);
    if (problems.length) console.log(`The previous data is not used: ${problems[0]}`);
    return problems.length ? null : data;
  } catch {
    return null;
  }
}

const results = await Promise.all(registry.applications.map(async (app) => {
  try {
    return [app, await readRepository(app)];
  } catch (error) {
    return [app, null, error.message];
  }
}));

const failed = results.filter(([, data]) => !data);
const previous = failed.length ? await readPrevious() : null;
const repositories = {};
for (const [app, data, problem] of results) {
  const old = previous?.repositories[app.id];
  repositories[app.id] = data ?? (old && old.status !== 'unavailable'
    ? { ...old, stale: true }
    : { status: 'unavailable', stale: false, checked_at: null, repository: app.repository, source_version: null, core_version: null, changes: [], release: null });
  const now = repositories[app.id];
  console.log(`${app.name.padEnd(24)} ${problem ? `FAILED (${problem}); ${now.stale ? 'kept the last valid data' : 'no earlier data'}` : now.release ? `${now.release.tag}, ${now.release.assets.length} files` : 'no release'}`);
  if (problem && process.env.GITHUB_ACTIONS) console.log(`::warning title=Release refresh failed::${app.name}: ${problem}`);
}

if (failed.length === results.length) {
  console.error('GitHub could not be read at all. Nothing was written, so the site that is live stays as it is.');
  process.exit(1);
}

const output = { schema: 1, generated_at: new Date().toISOString(), failed: failed.map(([app]) => app.id), repositories };
const problems = validateReleases(output, registry);
if (problems.length) {
  console.error(`The new data is not valid, nothing was written:\n${problems.join('\n')}`);
  process.exit(1);
}
writeFileSync(OUT, `${JSON.stringify(output, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `failed=${output.failed.join(' ')}\n`);
