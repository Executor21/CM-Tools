// A small reader of the GitHub REST API. It only ever sends GET.

const API = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const RETRY_MS = Number(process.env.RETRY_MS ?? 1500);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** The answer of the API, or null when it says 404. Anything else that is not an answer throws. */
export async function get(path, { raw = false } = {}) {
  let problem;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await wait(RETRY_MS * attempt);
    let response;
    try {
      response = await fetch(API + path, {
        headers: {
          accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
          'user-agent': 'cm-tools-website',
          'x-github-api-version': '2022-11-28',
          ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return raw ? await response.text() : await response.json();
    } catch (error) {
      problem = error.cause?.code || error.name;
      continue;
    }
    if (response.status === 404) return null;
    problem = `HTTP ${response.status}`;
    if (response.status < 500 && response.status !== 429) break;
  }
  throw new Error(`${path}: ${problem}`);
}
