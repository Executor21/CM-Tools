import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildOfAsset, changesOf, coreVersionOf, isReleaseUrl, readRelease, selectExtraFile, selectStable, versionOfTag } from '../scripts/lib/releases.mjs';

const release = (tag, date, more = {}) => ({ tag_name: tag, name: tag, draft: false, prerelease: false, published_at: date, html_url: `https://github.com/Executor21/CM-Scout/releases/tag/${tag}`, assets: [], ...more });

test('the newest stable release is chosen, whatever the order of the list', () => {
  const list = [release('CMScout4.7', '2026-12-20T10:00:00Z'), release('CMScout4.8', '2026-12-24T10:00:00Z'), release('CMScout4.6', '2026-12-10T10:00:00Z')];
  assert.equal(selectStable(list).tag_name, 'CMScout4.8');
});

test('drafts and prereleases are never chosen', () => {
  const list = [release('CMScout5.0', null, { draft: true }), release('CMScout4.9', '2026-12-25T10:00:00Z', { prerelease: true }), release('CMScout4.8', '2026-12-24T10:00:00Z')];
  assert.equal(selectStable(list).tag_name, 'CMScout4.8');
  assert.equal(selectStable(list.slice(0, 2)), null);
  assert.equal(selectStable([]), null);
});

test('the version is read from the tag, or not at all', () => {
  assert.equal(versionOfTag('CMDatabaseTool6.9'), '6.9');
  assert.equal(versionOfTag('CM3SeriesSuite2.7'), '2.7');
  assert.equal(versionOfTag('CMScout4.0.6'), '4.0.6');
  assert.equal(versionOfTag('RealPlayersEditor'), null);
  assert.equal(versionOfTag('CM3'), null);
});

test('the build is read from the real name of a file', () => {
  assert.equal(buildOfAsset('CM.Scout.4.8.x64.exe'), 'x64');
  assert.equal(buildOfAsset('CM Scout 4.8 Win7 x32.exe'), 'win7-x32');
  assert.equal(buildOfAsset('CM.Scout.4.8.Win7.x64.exe'), 'win7-x64');
  assert.equal(buildOfAsset('CM.Scout.4.8.Source.zip'), null);
  assert.equal(buildOfAsset('setup.exe'), null);
});

test('only release addresses of the owner pass', () => {
  assert.ok(isReleaseUrl('https://github.com/Executor21/CM-Scout/releases/download/a/b.exe', 'Executor21'));
  for (const url of ['http://github.com/Executor21/CM-Scout/releases/x', 'https://github.com.evil.example/Executor21/a/releases/x', 'https://github.com/other/CM-Scout/releases/x', 'https://github.com/Executor21/CM-Scout/archive/x.zip', 'javascript:alert(1)', undefined]) {
    assert.ok(!isReleaseUrl(url, 'Executor21'), String(url));
  }
});

test('files that are not ready or point elsewhere are left out', () => {
  const file = (name, more) => ({ name, state: 'uploaded', size: 5, browser_download_url: `https://github.com/Executor21/CM-Scout/releases/download/t/${name}`, ...more });
  const read = readRelease(release('CMScout4.8', '2026-12-24T10:00:00Z', { assets: [file('A.x64.exe'), file('A.x32.exe', { state: 'starter' }), file('A.Win7.x64.exe', { browser_download_url: 'https://example.com/a.exe' })] }), 'Executor21');
  assert.deepEqual(read.assets.map((a) => a.name), ['A.x64.exe']);
});

test('the extra file is the highest version in any stable release', () => {
  const pool = (tag, date, names, more) => release(tag, date, { ...more, assets: names.map((name) => ({ name, state: 'uploaded', size: 5, browser_download_url: `https://github.com/Executor21/CM-Database-Builder/releases/download/${tag}/${name}` })) });
  const pick = (...list) => selectExtraFile(list, 'Players And Staff Pool', 'Executor21');
  const old = pool('B4.2', '2026-12-27T10:00:00Z', ['Players.And.Staff.Pool.1.9.zip', 'B.x64.exe']);
  assert.equal(pick(pool('B4.3', '2026-12-28T10:00:00Z', ['B.x64.exe']), old).version, '1.9', 'a release without the file does not hide it');
  assert.equal(pick(old, pool('B4.1', '2026-12-26T10:00:00Z', ['Players And Staff Pool 2.0.zip'])).version, '2.0');
  assert.equal(pick(old, pool('B5.0', '2026-12-29T10:00:00Z', ['Players.And.Staff.Pool.3.0.zip'], { prerelease: true })).version, '1.9');
  assert.equal(pick(pool('B4.2', '2026-12-27T10:00:00Z', ['Players.And.Staff.Pool.zip', 'Other.1.4.zip'])), null);
});

test('a renamed extra file is found under all of its names', () => {
  const pool = (tag, date, name) => release(tag, date, { assets: [{ name, state: 'uploaded', size: 5, browser_download_url: `https://github.com/Executor21/CM-Database-Builder/releases/download/${tag}/${name}` }] });
  const list = [pool('B4.5', '2026-12-30T10:00:00Z', 'Players.And.Staff.Pool.1.9.zip'), pool('B4.6', '2026-12-31T10:00:00Z', 'CM.Players.And.Staff.Pool.2.0.zip')];
  const names = ['CM Players And Staff Pool', 'Players And Staff Pool'];
  assert.equal(selectExtraFile(list, names, 'Executor21').name, 'CM.Players.And.Staff.Pool.2.0.zip');
  assert.equal(selectExtraFile(list.slice(0, 1), names, 'Executor21').version, '1.9');
  assert.equal(selectExtraFile(list, 'Players And Staff Pool', 'Executor21').version, '1.9');
});

test('the changes come from the section of that version only', () => {
  const log = '# Changelog\n\n## 2.9\n- New thing.\n\n## 2.7\n- **Fix, Names:** it works now. More text.\n  - detail\n- Built on cm0102-core 1.7.\n\n## 2.6\n- Old.';
  assert.deepEqual(changesOf(log, '2.7'), ['Fix, Names: it works now.']);
  assert.deepEqual(changesOf(log, '3.0'), []);
});

test('the Core version comes from the copy inside the application', () => {
  assert.equal(coreVersionOf('# cm0102-core 1.9.0\n\nThis folder is a copy'), '1.9');
  assert.equal(coreVersionOf('{ "name": "cm0102-core", "version": "1.5.0" }'), '1.5');
  assert.equal(coreVersionOf('nothing'), null);
});
