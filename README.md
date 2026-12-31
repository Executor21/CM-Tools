# CM Tools

The home of CM Tools, open source Windows tools for Championship Manager 01/02.

**Website: https://executor21.github.io/CM-Tools/** (English and Greek)

| Tool | What it does |
|---|---|
| [CM Scout](https://github.com/Executor21/CM-Scout) | Finds players and staff in saved games and databases |
| [CM Database Tool](https://github.com/Executor21/CM-Database-Tool) | Edits, checks and repairs databases |
| [CM Database Builder](https://github.com/Executor21/CM-Database-Builder) | Builds new databases |
| [CM Save Editor](https://github.com/Executor21/CM-Save-Editor) | Edits saved games |
| [CM Start Year](https://github.com/Executor21/CM-Start-Year) | Changes the year in which the game starts |
| [CM Patch Manager](https://github.com/Executor21/CM-Patch-Manager) | Puts patches in the game and takes them out |
| [CM Real Players Editor](https://github.com/Executor21/CM-Real-Players-Editor) | Edits the real players file of Bosman Edition |
| [CM Tactic Ranks](https://github.com/Executor21/CM-Tactic-Ranks) | Ranks 5,065 tactics |
| [CM3 Series Suite](https://github.com/Executor21/CM3-Series-Suite) | Tools for CM 98/99, 99/00 and 00/01 |
| [CM0102 Core](https://github.com/Executor21/CM0102-Tools-Core) | The library that the applications share |

Each tool has its own repository and releases. This repository holds only the website. It reads the others and never changes them.

## Ελληνικά

Εδώ είναι ο κώδικας του site των CM Tools. Κάθε εφαρμογή έχει δικό της repository και δικές της εκδόσεις, και το site μόνο τις διαβάζει. Μετά από μια νέα έκδοση το site ανανεώνεται μόνο του μέσα στην ημέρα. Για αμέσως: **Actions**, **Update releases and deploy the site**, **Run workflow**.

## How It Works

1. `scripts/fetch-releases.mjs` reads every repository in `data/applications.json` with the GitHub REST API and writes `data/releases.json`: the latest stable release, its files with their real addresses, the Core version inside it, and its changes. Drafts and prereleases are left out.
2. `scripts/validate-data.mjs` checks the registry, the translations and the release data.
3. `scripts/build-site.mjs` writes the finished pages to `_site/`.
4. `.github/workflows/update-releases.yml` runs all this every day, on request, and after a change on `main`, and puts the result on GitHub Pages.

The pages are complete HTML in both languages, so they work without JavaScript and nothing has to load after the page. There are no dependencies and no cookies.

The only request to another site is the visit counter at the bottom of the pages, [Abacus](https://v2.jasoncameron.dev/abacus), a free open source service that needs no account. A browser counts once a day, however many pages it opens; the date of the last count stays in the browser. Only the published site counts, not a copy on your PC. If the service does not answer, the line is not shown. The service deletes a counter that nobody has opened for six months. Its address is in `scripts/lib/pages.mjs`.

`data/releases.json` is not in the repository, because every run makes it again. If GitHub does not answer for one repository, its last valid data is taken from the live site, the page says so, and the run ends red. If nothing can be read, nothing is published and the live site stays as it is.

## Change Something

| What | Where |
|---|---|
| An application, its description or its order | `data/applications.json` |
| An application that must not be seen on the site for now | `"hidden": true` in `data/applications.json` (the file itself is public) |
| Parts of the first page, number of latest releases, checksums, forum links, visit counter | `data/settings.json` |
| An extra file that goes with an application, such as CM Players And Staff Pool | `extra_file` in `data/applications.json` |
| Texts of the interface | `data/translations.json` |
| Guides, compatibility notes, roadmap, credits | `docs/en/` and `docs/el/` |
| Look | `css/style.css` |
| Pages | `scripts/lib/pages.mjs` |

The tests use the copy of the texts in `tests/content/`, not these files.

Versions, dates and download links are never written by hand.

An extra file is found by its name, `CM Players And Staff Pool x.y.zip` (GitHub writes the spaces as dots), or by one of its older names in `also_named`, in any stable release of its application. The highest version is shown, so it does not have to be uploaded again with every release. Until there is one, nothing is shown.

If a repository is renamed, GitHub sends the old address to the new one, and the site shows the new name by itself.

## Run It On Your PC

Needs Node.js 22 or newer.

```
npm run fetch
npm test
npm run build
npm run serve
```

Then open http://localhost:8080. Without a `GITHUB_TOKEN`, GitHub allows 60 requests an hour, and one `fetch` needs about 45.

## Publish It Once

**Settings**, **Pages**, **Source: GitHub Actions**. Then **Actions**, **Update releases and deploy the site**, **Run workflow**. For a domain of your own, add the repository variable `SITE_URL` with its address.

GitHub stops scheduled runs in a public repository after 60 days without a commit. It sends an email first, and one button in **Actions** starts them again.

## Licence

MIT, © 2026 Executor21. The icons belong to the applications. The typeface is Sofia Sans, under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`). Championship Manager is a trademark of its owners.
