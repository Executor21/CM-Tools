// The pages of the site as HTML. Every value that comes from data goes through escapeHtml.
import { BUILDS } from './releases.mjs';
import { markdown } from './markdown.mjs';
import { SITE_URL, escapeHtml as h } from './util.mjs';

// Free counter without an account (https://v2.jasoncameron.dev/abacus). js/app.js does the counting.
const COUNTER = { origin: 'https://abacus.jasoncameron.dev', key: 'executor21-cm-tools/visits' };

export const PAGES = [
  { id: 'home', path: '' },
  { id: 'applications', path: 'applications/' },
  { id: 'downloads', path: 'downloads/' },
  { id: 'documentation', path: 'documentation/' },
  { id: 'compatibility', path: 'compatibility/' },
  { id: 'development', path: 'development/' },
];
export const DOCS = ['installation', 'getting-started', 'overview', 'faq'].map((id) => ({ id, path: `documentation/${id}/`, doc: true }));
const PATHS = Object.fromEntries([...PAGES, ...DOCS].map((p) => [p.id, p.path]));
const TITLES = { home: 'site.tagline', applications: 'apps.title', downloads: 'dl.title', documentation: 'docs.title', compatibility: 'compat.title', development: 'dev.title', e404: 'e404.title' };
const INTROS = { home: 'site.description', applications: 'apps.intro', downloads: 'dl.intro', documentation: 'docs.intro', compatibility: 'compat.intro', development: 'dev.intro', e404: 'e404.text' };
// The tactics board of the home page, from the goalkeeper to the attack. "join" is the free place.
// An application that is not here takes a place in the shortest line after the goalkeeper.
const TEAM = [['cm0102-core'], ['cm-start-year', 'cm-database-tool', 'cm-database-builder', 'cm-patch-manager'], ['cm-save-editor', 'join', 'cm-real-players-editor'], ['cm-tactic-ranks', 'cm-scout', 'cm3-series-suite']];

export function renderPage(site) {
  const { page, lang, registry, translations, releases, settings, doc } = site;
  const text = translations[lang];
  const apps = [...registry.applications].sort((a, b) => a.website_order - b.website_order);
  const tools = apps.filter((a) => a.application_type === 'application');
  const t = (key, values = {}) => {
    if (!(key in text)) throw new Error(`No translation for ${key}`);
    return h(text[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? ''));
  };
  const info = (app) => releases.repositories[app.id];
  const describe = (app) => h(app[`description_${lang}`]);
  const date = (iso) => new Intl.DateTimeFormat(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
  const size = (bytes) => `${(bytes / 1048576).toFixed(0)} MB`;

  // Links inside the site are relative, so it works under any address. 404.html is served from everywhere and needs whole ones.
  const inLang = lang === 'el' ? 'el/' : '';
  const root = page.id === 'e404' ? SITE_URL : '../'.repeat((inLang + page.path).split('/').length - 1) || './';
  const to = (id) => `${root}${inLang}${PATHS[id]}`;
  const other = `${root}${lang === 'el' ? '' : 'el/'}${page.path}`;
  const ext = (href, label, cls = '') => `<a href="${h(href)}" target="_blank" rel="noopener noreferrer"${cls ? ` class="${cls}"` : ''}>${label}</a>`;
  const mdLink = (href, label) => {
    if (!href.startsWith('page:')) return ext(href, label);
    if (!(href.slice(5) in PATHS)) throw new Error(`Unknown page ${href}`);
    return `<a href="${to(href.slice(5))}">${label}</a>`;
  };
  const repoUrl = (app) => `https://github.com/${info(app).repository}`;
  const icon = (app, px) => `<img src="${root}${h(app.icon)}" alt="" width="${px}" height="${px}">`;

  const filesOf = (app) => (info(app).release?.assets ?? []).filter((a) => a.build).sort((a, b) => BUILDS.indexOf(a.build) - BUILDS.indexOf(b.build));
  const fileButton = (app, file, main) => {
    const v = info(app).release.version ?? info(app).release.name;
    const label = t('rel.download_for', { app: app.name, v, build: text[`build.${file.build}`], size: size(file.size) });
    return `<a class="button${main ? '' : ' quiet'}" href="${h(file.url)}" aria-label="${label}"><span>${t(`build.${file.build}`)}</span><small>${size(file.size)}</small></a>`;
  };
  // A file that goes with an application. It shows by itself once a release has it.
  const extraOf = (app) => app.extra_file && info(app).extra_file;
  const extraFile = (app) => {
    const file = extraOf(app);
    if (!file) return '';
    const name = h(app.extra_file.name);
    return `<section class="extra" id="${h(app.extra_file.id)}"><h3>${name}</h3><p class="hint">${h(app.extra_file[`description_${lang}`])}</p>
<a class="button quiet" href="${h(file.url)}" aria-label="${t('rel.download_file', { name: app.extra_file.name, v: file.version, size: size(file.size) })}"><span>${t('rel.download')} ${h(file.version)}</span><small>${size(file.size)}</small></a></section>`;
  };
  const versionLine = (app) => {
    const r = info(app);
    if (app.application_type === 'library') return `<p class="version">${r.source_version ? `<strong>${t('rel.library_version', { v: r.source_version })}</strong> ` : ''}<span>${t('rel.library')}</span></p>`;
    if (r.status === 'published') return `<p class="version"><strong>${r.release.version ? t('rel.version', { v: r.release.version }) : h(r.release.name)}</strong> <time datetime="${h(r.release.published_at)}">${t('rel.released', { date: date(r.release.published_at) })}</time></p>`;
    return `<p class="version"><span>${t(r.status === 'no_release' ? 'rel.none' : 'rel.unavailable')}</span></p>`;
  };
  const linksOf = (app) => {
    const r = info(app);
    const url = repoUrl(app);
    return [
      extraOf(app) && page.id !== 'downloads' && `<a href="${to('downloads')}#${h(app.extra_file.id)}">${h(app.extra_file.name)}</a>`,
      r.release && ext(r.release.url, t('rel.latest')),
      app.release_tracking && ext(`${url}/releases`, t('rel.all')),
      ext(r.release ? `${url}/tree/${encodeURIComponent(r.release.tag)}` : url, r.release?.version ? t('rel.source_release', { v: r.release.version }) : t('rel.source')),
      ext(url, t('rel.repository')),
      settings.forum_links && app.forum_url && ext(app.forum_url, t('rel.forum')),
    ].filter(Boolean).map((a) => `<li>${a}</li>`).join('');
  };

  const card = (app) => {
    const files = filesOf(app);
    const first = files.find((f) => f.build === 'x64') ?? files[0];
    return `<article class="card" id="${h(app.id)}" data-category="${h(app.category)}">
<header>${icon(app, 64)}<div><h2>${h(app.name)}</h2><p class="category">${t(`cat.${app.category}`)}</p></div></header>
<p>${describe(app)}</p>
<ul class="games">${app.games.map((g) => `<li>${t(`game.${g}`)}</li>`).join('')}</ul>
${versionLine(app)}
<div class="actions">${first ? `${fileButton(app, first, true)}<a class="button quiet" href="${to('downloads')}#${h(app.id)}">${t('rel.more_builds')}</a>` : ext(info(app).release?.url ?? (app.release_tracking ? `${repoUrl(app)}/releases` : repoUrl(app)), t('rel.view_github'), 'button quiet')}</div>
<ul class="links">${linksOf(app)}</ul>
</article>`;
  };

  const board = TEAM.map((line) => line.filter((id) => id === 'join' || apps.some((a) => a.id === id)));
  for (const app of apps) if (!board.flat().includes(app.id)) board.slice(1).reduce((a, b) => (b.length < a.length ? b : a)).push(app.id);

  const names = (ids) => ids.map((id) => apps.find((a) => a.id === id)?.name).filter(Boolean).join(', ');
  const stale = releases.failed.filter((id) => releases.repositories[id]?.stale);
  const lost = releases.failed.filter((id) => releases.repositories[id]?.status === 'unavailable');
  const notice = `${stale.length ? `<p class="notice" role="status">${t('status.stale', { apps: names(stale) })}</p>` : ''}${lost.length ? `<p class="notice" role="status">${t('status.unavailable', { apps: names(lost) })}</p>` : ''}`;
  const checked = `<p class="checked">${t('status.checked', { date: date(releases.generated_at) })}</p>`;
  const top = (extra = '') => `<div class="top"><h1>${t(TITLES[page.id])}</h1><p class="lead">${t(INTROS[page.id], { apps: tools.length })}</p>${extra}</div>`;
  const byDate = tools.filter((a) => info(a).release).sort((a, b) => Date.parse(info(b).release.published_at) - Date.parse(info(a).release.published_at));

  const views = {
    home: () => `<section class="hero"><div class="wrap">
<div class="pitch-text"><h1>${t('home.title')}</h1><p class="lead">${t('home.intro', { apps: tools.length })}</p>
<div class="actions"><a class="button" href="${to('downloads')}"><span>${t('home.cta_download')}</span></a><a class="button quiet" href="${to('applications')}"><span>${t('home.cta_apps')}</span></a></div></div>
${settings.home_board ? `<nav class="pitch" aria-label="${t('home.pitch_label')}">
<svg viewBox="0 0 600 640" preserveAspectRatio="none" aria-hidden="true"><path class="stripe" d="M0 0h600v80H0zM0 160h600v80H0zM0 320h600v80H0zM0 480h600v80H0z"/><g fill="none" vector-effect="non-scaling-stroke"><path d="M14 14h572v612H14zM14 320h572M160 14v96h280V14M240 14v36h120V14M160 626v-96h280v96M240 626v-36h120v36M250 110a60 60 0 0 0 100 0M250 530a60 60 0 0 1 100 0"/><circle cx="300" cy="320" r="76"/></g></svg>
${[...board].reverse().map((line) => `<ul>${line.map((id) => {
    if (id === 'join') return `<li><a class="free" href="${to('development')}#${lang === 'el' ? 'βοηθησε' : 'contribute'}"><span aria-hidden="true">+</span>${t('home.join')}</a></li>`;
    const app = apps.find((a) => a.id === id);
    return `<li><a href="${to('applications')}#${h(id)}">${icon(app, 60)}${h(app.name.replace(/^(CM0102|CM3|CM) (?=Core|Series|\w)/, (m) => (m === 'CM ' ? '' : m)))}</a></li>`;
  }).join('')}</ul>`).join('\n')}
</nav>` : ''}</div></section>
${settings.home_tasks ? `<section><div class="wrap"><h2>${t('home.tasks_title')}</h2><ul class="tasks">${tools.map((a) => `<li><a href="${to('applications')}#${h(a.id)}">${icon(a, 44)}<span><strong>${h(a[`task_${lang}`])}</strong><small>${h(a.name)}</small></span></a></li>`).join('')}</ul></div></section>` : ''}
${settings.home_latest ? `<section class="tint"><div class="wrap"><h2>${t('home.latest_title')}</h2>${notice}
<ol class="latest">${byDate.slice(0, settings.latest_count).map((a) => `<li><a href="${to('downloads')}#${h(a.id)}">${icon(a, 40)}<strong>${h(a.name)}</strong><span class="number">${h(info(a).release.version ?? info(a).release.name)}</span><time datetime="${h(info(a).release.published_at)}">${h(date(info(a).release.published_at))}</time></a></li>`).join('') || `<li>${t('rel.unavailable')}</li>`}</ol>
<p><a class="button quiet" href="${to('downloads')}"><span>${t('home.latest_all')}</span></a></p>${checked}</div></section>` : ''}
${settings.home_featured && apps.some((a) => a.featured) ? `<section><div class="wrap"><h2>${t('home.featured_title')}</h2><div class="cards">${apps.filter((a) => a.featured).map(card).join('\n').replaceAll('<h2>', '<h3>').replaceAll('</h2>', '</h3>').replaceAll('<article class="card" id="', '<article class="card" id="featured-')}</div></div></section>` : ''}
${settings.home_about ? `<section class="tint"><div class="wrap split"><div><h2>${t('home.eco_title')}</h2><p>${t('home.eco_1')}</p><p>${t('home.eco_2')}</p></div>
<div><h2>${t('home.github_title')}</h2><ul class="links tall"><li>${ext(`https://github.com/${registry.owner}`, t('home.github_owner'))}</li><li>${ext(`https://github.com/${registry.owner}/CM-Tools`, t('home.github_site'))}</li>${apps.map((a) => `<li>${ext(repoUrl(a), h(a.name))}</li>`).join('')}</ul></div></div></section>` : ''}`,

    applications: () => `<div class="wrap">${top()}${notice}
<div class="filter" role="group" aria-label="${t('apps.filter')}" hidden><button type="button" data-filter="" aria-pressed="true">${t('apps.all')}</button>${[...new Set(apps.map((a) => a.category))].map((c) => `<button type="button" data-filter="${h(c)}" aria-pressed="false">${t(`cat.${c}`)}</button>`).join('')}</div>
<div class="cards">${apps.map(card).join('\n')}</div>${checked}</div>`,

    downloads: () => `<div class="wrap">${top()}${notice}
<section class="which"><h2>${t('dl.which_title')}</h2><dl>${[['x64', 'x64'], ['x32', 'x32'], ['win7-x64', 'w7x64'], ['win7-x32', 'w7x32']].map(([b, k]) => `<div><dt>${t(`build.${b}`)}</dt><dd>${t(`dl.which_${k}`)}</dd></div>`).join('')}</dl></section>
<div class="downloads">${apps.map((app) => {
    const r = info(app);
    const files = filesOf(app);
    const sums = [...files, extraOf(app)].filter((f) => f?.sha256);
    return `<article class="download" id="${h(app.id)}"><header>${icon(app, 56)}<div><h2>${h(app.name)}</h2>${r.status === 'unavailable' && app.release_tracking ? '' : versionLine(app)}</div></header>
<div>${files.length ? `<div class="files">${files.map((f) => fileButton(app, f, f.build === 'x64')).join('')}</div>${files.length < BUILDS.length ? `<p class="hint">${t('rel.partial')}</p>` : ''}`
    : app.release_tracking ? `<p class="hint">${t(r.release ? 'rel.no_assets' : r.status === 'no_release' ? 'rel.none' : 'rel.unavailable')}</p><p>${ext(r.release?.url ?? `${repoUrl(app)}/releases`, t('rel.view_github'), 'button quiet')}</p>`
      : `<p class="hint">${describe(app)}</p>`}
${extraFile(app)}<ul class="links">${linksOf(app)}</ul>
${settings.checksums && sums.length ? `<details><summary>${t('dl.checksums')}</summary><p class="hint">${t('dl.checksums_intro')}</p><dl class="sums">${sums.map((f) => `<div><dt>${h(f.name)}</dt><dd><code>${h(f.sha256)}</code></dd></div>`).join('')}</dl></details>` : ''}</div></article>`;
  }).join('\n')}</div>${checked}</div>`,

    documentation: () => `<div class="wrap">${top()}<ul class="guides">${DOCS.map((d) => {
    const source = doc(lang, d.id);
    return `<li><a href="${to(d.id)}"><strong>${h(/^# (.+)/m.exec(source)[1])}</strong><span>${[...source.matchAll(/^## (.+)/gm)].slice(0, 5).map((m) => h(m[1].replace(/^\d+\. /, ''))).join(' · ')}</span></a></li>`;
  }).join('')}<li><a href="${to('downloads')}"><strong>${t('dl.title')}</strong><span>${t('dl.which_title')} · ${t('dl.checksums')}</span></a></li><li><a href="${to('compatibility')}"><strong>${t('compat.title')}</strong><span>${t('compat.intro')}</span></a></li></ul></div>`,

    compatibility: () => {
      const library = apps.find((a) => a.application_type === 'library');
      const core = library && info(library);
      const inside = (a) => (info(a).core_version ? h(info(a).core_version) : t(a.core_version_file ? 'compat.unknown' : 'compat.no_core'));
      return `<div class="wrap">${top()}${notice}
<div class="table" tabindex="0" role="region" aria-label="${t('compat.title')}"><table><thead><tr>${['app', 'release', 'core', 'games'].map((k) => `<th scope="col">${t(`compat.${k}`)}</th>`).join('')}</tr></thead><tbody>
${tools.map((a) => `<tr><th scope="row"><a href="${to('applications')}#${h(a.id)}">${icon(a, 32)}${h(a.name)}</a></th><td data-label="${t('compat.release')}">${info(a).release ? h(info(a).release.version ?? info(a).release.name) : t('compat.none')}</td><td data-label="${t('compat.core')}">${inside(a)}</td><td data-label="${t('compat.games')}">${a.games.map((g) => t(`game.${g}`)).join(', ')}</td></tr>`).join('\n')}</tbody></table></div>
${core?.source_version ? `<p class="hint">${t('compat.core_note', { v: core.source_version })}</p>` : ''}${checked}
<div class="prose">${markdown(doc(lang, 'compatibility'), mdLink)}</div></div>`;
    },

    development: () => {
      const newer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); return x[0] - y[0] || x[1] - y[1]; };
      const state = (a) => {
        const r = info(a);
        if (a.application_type === 'library') return t('dev.state_library');
        if (!r.release) return t(r.status === 'no_release' ? 'rel.none' : 'compat.unknown');
        if (!r.source_version || !r.release.version) return t('compat.unknown');
        return newer(r.source_version, r.release.version) > 0 ? `<strong>${t('dev.state_ahead', { v: r.source_version })}</strong>` : t('dev.state_same');
      };
      return `<div class="wrap">${top()}${notice}<h2 id="status">${t('dev.status_title')}</h2>
<div class="table" tabindex="0" role="region" aria-label="${t('dev.status_title')}"><table><thead><tr>${['compat.app', 'dev.published', 'dev.source', 'dev.state', 'dev.links'].map((k) => `<th scope="col">${t(k)}</th>`).join('')}</tr></thead><tbody>
${apps.map((a) => `<tr><th scope="row"><a href="${to('applications')}#${h(a.id)}">${icon(a, 32)}${h(a.name)}</a></th><td data-label="${t('dev.published')}">${h(info(a).release?.version ?? '–')}</td><td data-label="${t('dev.source')}">${h(info(a).source_version ?? '–')}</td><td data-label="${t('dev.state')}">${state(a)}</td><td data-label="${t('dev.links')}">${ext(repoUrl(a), t('rel.repository'))}</td></tr>`).join('\n')}</tbody></table></div>${checked}
<h2 id="changes">${t('dev.changes_title')}</h2><p class="hint">${t('dev.changes_note')}</p>
<div class="changes">${byDate.filter((a) => info(a).changes.length).map((a) => `<article><h3>${h(a.name)} ${h(info(a).release.version)}</h3><ul lang="en">${info(a).changes.map((c) => `<li>${h(c)}</li>`).join('')}</ul><p>${ext(`${repoUrl(a)}/blob/${encodeURIComponent(info(a).release.tag)}/CHANGELOG.md`, t('dev.changelog'))}</p></article>`).join('\n')}</div>
<div class="prose">${markdown(doc(lang, 'development'), mdLink)}</div></div>`;
    },

    e404: () => `<div class="wrap">${top(`<p><a class="button" href="${to('home')}"><span>${t('e404.home')}</span></a></p>`)}</div>`,
  };

  let title = page.doc ? h(/^# (.+)/m.exec(doc(lang, page.id))[1]) : t(TITLES[page.id]);
  const description = page.doc ? t('docs.intro') : t(INTROS[page.id], { apps: tools.length });
  const body = page.doc
    ? `<div class="wrap guide"><nav aria-label="${t('docs.nav')}"><p><a href="${to('documentation')}">${t('docs.back')}</a></p><ul>${DOCS.map((d) => `<li><a href="${to(d.id)}"${d.id === page.id ? ' aria-current="page"' : ''}>${h(/^# (.+)/m.exec(doc(lang, d.id))[1])}</a></li>`).join('')}</ul></nav><div class="prose">${markdown(doc(lang, page.id), mdLink)}</div></div>`
    : views[page.id]();
  title = page.id === 'home' ? `CM Tools: ${title}` : `${title} | CM Tools`;
  const address = `${SITE_URL}${inLang}${page.path}`;
  const current = page.doc ? 'documentation' : page.id;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; font-src 'self'; connect-src ${settings.visit_counter ? COUNTER.origin : "'none'"}; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b1320">
${page.id === 'e404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${h(address)}">
<link rel="alternate" hreflang="en" href="${h(SITE_URL + page.path)}">
<link rel="alternate" hreflang="el" href="${h(`${SITE_URL}el/${page.path}`)}">
<link rel="alternate" hreflang="x-default" href="${h(SITE_URL + page.path)}">
<meta property="og:url" content="${h(address)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="CM Tools">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${h(SITE_URL)}assets/logo/social.png">
<meta property="og:locale" content="${lang === 'el' ? 'el_GR' : 'en_GB'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/logo/logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/logo/icon-180.png">
<link rel="preload" href="${root}assets/fonts/sofia-sans-${lang === 'el' ? 'greek' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}css/style.css">
<script src="${root}js/language.js"></script>
<script src="${root}js/app.js" defer></script>
</head>
<body>
<a class="skip" href="#content">${t('nav.skip')}</a>
<header class="bar"><div class="wrap">
<a class="brand" href="${to('home')}"><img src="${root}assets/logo/logo.svg" alt="" width="36" height="36">CM Tools</a>
<button type="button" class="menu" aria-expanded="false" aria-controls="menu">${t('nav.menu')}</button>
<nav id="menu" aria-label="${t('nav.label')}"><ul>${PAGES.map((p) => `<li><a href="${to(p.id)}"${p.id === current ? ' aria-current="page"' : ''}>${t(`nav.${p.id}`)}</a></li>`).join('')}</ul></nav>
<div class="language" role="group" aria-label="${t('lang.label')}">${[['en', 'EN', 'English'], ['el', 'EL', 'Ελληνικά']].map(([code, short, name]) => `<a href="${code === lang ? '#content' : other}" lang="${code}" hreflang="${code}" data-language="${code}" title="${name}" aria-label="${name}"${code === lang ? ' aria-current="true"' : ''}>${short}</a>`).join('')}</div>
</div></header>
<main id="content">
${body}
</main>
<footer><div class="wrap"><p>${t('footer.license')} ${ext(`https://github.com/${registry.owner}`, 'GitHub')}</p><p>${t('footer.trademark')}</p>${page.id === 'e404' || !settings.visit_counter ? '' : `<p class="visits" data-origin="${COUNTER.origin}" data-key="${COUNTER.key}" hidden>${t('footer.visits')} <strong></strong></p>`}<p>© 2026 Executor21</p></div></footer>
</body>
</html>
`;
}
