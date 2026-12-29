// Daily stats for the private dashboard at /panel/ (run by .github/workflows/stats.yml after `npm run build`).
// Writes data/stats.json with:
//   calculators  – number of calculator pages live each day (from dist/build-info.json)
//   google       – clicks and impressions from Google per day, top pages and top searches (Search Console API)
//   index        – which sitemap pages Google has indexed (URL Inspection API) -> "pages to submit today"
//   bing         – clicks and impressions from Bing per day, pages in its index, top pages and searches (Bing Webmaster API, optional)
//   visits       – total visits per day from every source (Cloudflare Web Analytics, optional)
// Zero dependencies. Every source is optional: a missing secret skips that part, it never fails the run.
//
// Secrets (GitHub repo -> Settings -> Secrets and variables -> Actions):
//   GSC_SERVICE_ACCOUNT  JSON key of a Google service account added as a user of the Search Console property
//   or, instead of the service account, Seba's own Google account (OAuth):
//   GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REFRESH_TOKEN  (refresh token with the webmasters.readonly scope)
//   GSC_SITE             optional; defaults to sc-domain:cashfigure.com, then https://cashfigure.com/
//   BING_API_KEY         optional; Bing Webmaster Tools -> Settings -> API access
//   CF_API_TOKEN, CF_ACCOUNT_ID, CF_SITE_TAG   optional; Cloudflare Web Analytics (Account Analytics: Read)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createSign } from 'node:crypto';

const ROOT = new URL('../', import.meta.url);
const FILE = new URL('data/stats.json', ROOT);
const SITE_URL = 'https://cashfigure.com';
const START = '2026-12-12'; // day 0: first pages went live

// Dates are counted in Seba's time zone (UTC-3).
export const today = (d = new Date()) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10);
export const daysAgo = (n) => today(new Date(Date.now() - n * 86400e3));

export function emptyStats() {
  return { updated: null, calculators: {}, google: { days: {}, topPages: [], topQueries: [], site: null }, bing: { days: {}, topPages: [], topQueries: [], site: null }, index: {}, visits: {}, submit: { date: null, pages: [] }, suggested: {} };
}

export function loadStats() {
  if (!existsSync(FILE)) return emptyStats();
  return { ...emptyStats(), ...JSON.parse(readFileSync(FILE, 'utf8')) };
}

// ---------- Google auth (service account -> OAuth access token) ----------
const b64url = (s) => Buffer.from(s).toString('base64url');
async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = createSign('RSA-SHA256').update(`${head}.${claims}`).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${sig}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`Google token: ${JSON.stringify(j)}`);
  return j.access_token;
}

// Same token from Seba's own Google account: exchanges the long-lived refresh token for an access token.
export async function oauthToken({ GSC_CLIENT_ID: client_id, GSC_CLIENT_SECRET: client_secret, GSC_REFRESH_TOKEN: refresh_token }) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id, client_secret, refresh_token: refresh_token.trim() }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`Google token: ${JSON.stringify(j)}`);
  return j.access_token;
}

export async function gPost(token, url, body) {
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const j = await r.json();
  if (!r.ok) { const e = new Error(`${r.status} ${JSON.stringify(j.error || j).slice(0, 300)}`); e.status = r.status; throw e; }
  return j;
}

const pathOf = (u) => u.replace(SITE_URL, '') || '/';

async function searchConsole(stats, token) {
  const candidates = [process.env.GSC_SITE, 'sc-domain:cashfigure.com', `${SITE_URL}/`].filter(Boolean);
  const query = (site, body) => gPost(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, { dataState: 'all', ...body });
  let site;
  let days;
  for (const s of candidates) {
    try { days = await query(s, { startDate: START, endDate: today(), dimensions: ['date'] }); site = s; break; }
    catch (e) { if (e.status !== 403 && e.status !== 404) throw e; console.log(`Search Console: no access to ${s}`); }
  }
  if (!site) throw new Error('the service account has no access to the Search Console property (add its email as a user)');
  stats.google.site = site;
  for (const r of days.rows || []) stats.google.days[r.keys[0]] = { clicks: r.clicks, impressions: r.impressions };
  const window = { startDate: daysAgo(28), endDate: today() };
  const row = (r) => ({ clicks: r.clicks, impressions: r.impressions, ctr: +(r.ctr * 100).toFixed(1), position: +r.position.toFixed(1) });
  const pages = await query(site, { ...window, dimensions: ['page'], rowLimit: 1000 });
  stats.google.topPages = (pages.rows || []).map((r) => ({ page: pathOf(r.keys[0]), ...row(r) }));
  const queries = await query(site, { ...window, dimensions: ['query'], rowLimit: 100 });
  stats.google.topQueries = (queries.rows || []).map((r) => ({ query: r.keys[0], ...row(r) }));
  // When did Google last read the sitemap, and how many URLs did it see? (read-only, shown on the panel)
  try {
    const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
    const j = await r.json();
    const sm = (j.sitemap || []).find((x) => x.path.endsWith('/sitemap.xml'));
    stats.google.sitemap = sm ? { lastDownloaded: (sm.lastDownloaded || '').slice(0, 10) || null, urls: +(sm.contents || []).find((c) => c.type === 'web')?.submitted || 0, errors: +sm.errors || 0 } : null;
  } catch (e) { console.log(`Search Console sitemaps: ${e.message}`); }
  console.log(`Search Console (${site}): ${Object.keys(stats.google.days).length} days, ${stats.google.topPages.length} pages, ${stats.google.topQueries.length} searches`);
  return site;
}

// Checks pages Google has not indexed yet (indexed ones are re-checked weekly). Quota: 2,000 a day.
async function inspect(stats, token, site, sitemapPaths) {
  const week = daysAgo(7);
  const todo = sitemapPaths.filter((p) => { const s = stats.index[p]; return !s || !s.indexed || s.checked < week; }).slice(0, 1500);
  // 5 requests at a time, and stop after 12 minutes so the run always finishes and saves; the rest goes tomorrow.
  const deadline = Date.now() + 12 * 60e3;
  let n = 0;
  let stop = false;
  const queue = [...todo];
  async function worker() {
    while (!stop && queue.length && Date.now() < deadline) {
      const p = queue.shift();
      try {
        const j = await gPost(token, 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: SITE_URL + p, siteUrl: site });
        const r = j.inspectionResult?.indexStatusResult || {};
        stats.index[p] = { indexed: r.verdict === 'PASS', state: r.coverageState || '', crawled: r.lastCrawlTime ? r.lastCrawlTime.slice(0, 10) : null, checked: today() };
        n++;
      } catch (e) {
        if (e.status === 429) { console.log('URL Inspection: quota reached'); stop = true; }
        else console.log(`URL Inspection ${p}: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  if (queue.length) console.log(`URL Inspection: ${queue.length} pages left for the next run`);
  for (const p of Object.keys(stats.index)) if (!sitemapPaths.includes(p)) delete stats.index[p];
  console.log(`URL Inspection: checked ${n} pages, ${Object.values(stats.index).filter((s) => s.indexed).length} indexed`);
}

// ---------- Bing Webmaster API ----------
// Dates come as "/Date(1399100400000-0700)/" (midnight in Bing's time zone; the offset is sometimes missing).
export function bingDate(s) {
  const m = /Date\((-?\d+)(?:([+-])(\d\d)(\d\d))?\)/.exec(s || '');
  if (!m) return null;
  const offset = m[2] ? (m[2] === '-' ? -1 : 1) * (+m[3] * 60 + +m[4]) * 60e3 : 0;
  return new Date(+m[1] + offset).toISOString().slice(0, 10);
}

// Bing gives one row per week and per page or search: adds up the rows since `since`, most clicks first.
export function bingTop(rows, since, key, name = (q) => q) {
  const by = {};
  for (const r of rows || []) {
    if ((bingDate(r.Date) || '') < since || !r.Query) continue;
    const k = name(r.Query);
    const t = (by[k] ||= { clicks: 0, impressions: 0, sum: 0 });
    t.clicks += r.Clicks; t.impressions += r.Impressions; t.sum += r.AvgImpressionPosition * r.Impressions;
  }
  return Object.entries(by).filter(([, t]) => t.impressions)
    .map(([k, t]) => ({ [key]: k, clicks: t.clicks, impressions: t.impressions, ctr: +(t.clicks / t.impressions * 100).toFixed(1), position: +(t.sum / t.impressions).toFixed(1) }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 100);
}

export async function bing(stats, apikey = process.env.BING_API_KEY?.trim()) {
  if (!apikey) return console.log('Bing: not configured, skipped');
  const get = async (method, params = {}) => {
    const r = await fetch(`https://ssl.bing.com/webmaster/api.svc/json/${method}?${new URLSearchParams({ ...params, apikey })}`, { signal: AbortSignal.timeout(30000) });
    const text = await r.text();
    let j;
    try { j = JSON.parse(text); } catch { throw new Error(`${method}: ${r.status}, not JSON`); }
    if (!r.ok || j.ErrorCode) throw new Error(`${method}: ${r.status} ${j.Message || ''}`);
    return j.d || [];
  };
  const site = (await get('GetUserSites')).find((s) => s.IsVerified && /^(https?:\/\/)?(www\.)?cashfigure\.com\/?$/.test(s.Url))?.Url;
  if (!site) throw new Error('cashfigure.com is not a verified site of the account that owns BING_API_KEY');
  const b = (stats.bing = { ...emptyStats().bing, ...stats.bing, site });
  // Each part on its own: if one call fails, the others are still saved.
  const part = async (method, save) => {
    try { save(await get(method, { siteUrl: site })); } catch (e) { console.log(`::warning::Bing ${e.message}`); }
  };
  const since = daysAgo(28);
  await part('GetRankAndTrafficStats', (rows) => {
    for (const r of rows) { const d = bingDate(r.Date); if (d >= START) b.days[d] = { clicks: r.Clicks, impressions: r.Impressions }; }
  });
  await part('GetPageStats', (rows) => { b.topPages = bingTop(rows, since, 'page', pathOf); });
  await part('GetQueryStats', (rows) => { b.topQueries = bingTop(rows, since, 'query'); });
  await part('GetCrawlStats', (rows) => {
    const last = rows.map((r) => ({ date: bingDate(r.Date), pages: r.InIndex })).filter((r) => r.date).sort((x, y) => x.date.localeCompare(y.date)).at(-1);
    if (last) b.inIndex = last;
  });
  console.log(`Bing (${site}): ${Object.keys(b.days).length} days, ${b.topPages.length} pages, ${b.topQueries.length} searches, ${b.inIndex?.pages ?? '?'} in index`);
}

async function cloudflare(stats) {
  const { CF_API_TOKEN: tok, CF_ACCOUNT_ID: acc, CF_SITE_TAG: tag } = process.env;
  if (!tok || !acc || !tag) return console.log('Cloudflare Web Analytics: not configured, skipped');
  const query = `query($a:String!,$t:String!,$s:Date!,$e:Date!){viewer{accounts(filter:{accountTag:$a}){rumPageloadEventsAdaptiveGroups(limit:1000,filter:{siteTag:$t,date_geq:$s,date_leq:$e}){sum{visits}dimensions{date}}}}}`;
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { a: acc, t: tag, s: daysAgo(30), e: today() } }),
  });
  const j = await r.json();
  if (j.errors?.length) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  const rows = j.data.viewer.accounts[0]?.rumPageloadEventsAdaptiveGroups || [];
  for (const row of rows) stats.visits[row.dimensions.date] = row.sum.visits;
  console.log(`Cloudflare Web Analytics: ${rows.length} days`);
}

export // Biggest US states first, so the first pages submitted are the ones with the most searches.
const BIG = ['california', 'texas', 'florida', 'new-york', 'pennsylvania', 'illinois', 'ohio', 'georgia', 'north-carolina', 'michigan', 'new-jersey', 'virginia', 'washington', 'arizona', 'tennessee', 'massachusetts', 'indiana', 'maryland', 'missouri', 'colorado'];
const rankBig = (p) => { const i = BIG.findIndex((s) => p.includes(`/${s}/`)); return i < 0 ? BIG.length : i; };

// Optional list of paths to request first (one per line, # for comments). Missing file = normal order.
export function loadPriority() {
  try { return readFileSync(new URL('data/priority.txt', ROOT), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')); }
  catch { return []; }
}

// Pages Seba requested by hand outside the panel's list ("YYYY-MM-DD /path/" per line, # for comments).
// They count as suggested on that date, so the panel doesn't offer them again for 14 days.
export function loadRequested() {
  try {
    return readFileSync(new URL('data/requested.txt', ROOT), 'utf8').split('\n').map((l) => l.trim().split(/\s+/))
      .filter(([d, p]) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && p?.startsWith('/'));
  } catch { return []; }
}

// The 10 pages to request indexing for today: not indexed yet, never suggested in the last 14 days
// (Seba requests them by hand, and Google takes days to reflect it), hubs first, then big states.
export function pickToSubmit(stats, sitemapPaths, day = today(), priority = loadPriority(), requested = loadRequested()) {
  if (stats.submit?.date === day && stats.submit.pages.length) return stats.submit;
  for (const [d, p] of requested) if (!stats.suggested[p] || stats.suggested[p] < d) stats.suggested[p] = d;
  const since = today(new Date(new Date(day + 'T12:00:00Z').getTime() - 14 * 86400e3));
  for (const [p, d] of Object.entries(stats.suggested)) if (d < since) delete stats.suggested[p];
  const impr = Object.fromEntries((stats.google.topPages || []).map((r) => [r.page, r.impressions]));
  const depth = (p) => p.split('/').filter(Boolean).length;
  const open = (p) => !stats.suggested[p] && !stats.index[p]?.indexed;
  // Priority pages (data/priority.txt, in order) go first; once indexed they drop out and the normal order takes over.
  const inSitemap = new Set(sitemapPaths);
  const first = priority.filter((p) => inSitemap.has(p) && open(p)).slice(0, 10);
  const rest = sitemapPaths.filter((p) => stats.index[p] && !stats.index[p].indexed && !stats.suggested[p] && !first.includes(p))
    .sort((a, b) => depth(a) - depth(b) || (impr[b] || 0) - (impr[a] || 0) || rankBig(a) - rankBig(b) || a.localeCompare(b))
    .slice(0, 10 - first.length);
  const pages = [...first, ...rest];
  for (const p of pages) stats.suggested[p] = day;
  stats.submit = { date: day, pages };
  return stats.submit;
}

export async function main() {
  const stats = loadStats();
  const dist = new URL('dist/', ROOT);
  const info = JSON.parse(readFileSync(new URL('build-info.json', dist), 'utf8'));
  stats.calculators[today()] = info.calculators;
  const sitemapPaths = [...readFileSync(new URL('sitemap.xml', dist), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => pathOf(m[1]));

  const env = process.env;
  if (env.GSC_REFRESH_TOKEN || env.GSC_SERVICE_ACCOUNT) {
    try {
      const token = env.GSC_REFRESH_TOKEN ? await oauthToken(env) : await googleToken(JSON.parse(env.GSC_SERVICE_ACCOUNT));
      const site = await searchConsole(stats, token);
      await inspect(stats, token, site, sitemapPaths);
    } catch (e) { console.log(`::warning::Search Console: ${e.message}`); }
  } else console.log('Search Console: no Google credentials set, skipped');
  try { await bing(stats); } catch (e) { console.log(`::warning::Bing: ${e.message}`); }
  try { await cloudflare(stats); } catch (e) { console.log(`::warning::Cloudflare: ${e.message}`); }

  if (Object.keys(stats.index).length) pickToSubmit(stats, sitemapPaths);
  stats.updated = new Date().toISOString();
  mkdirSync(new URL('data/', ROOT), { recursive: true });
  writeFileSync(FILE, JSON.stringify(stats, null, 1) + '\n');
  console.log(`Saved data/stats.json: ${info.calculators} calculators today`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
