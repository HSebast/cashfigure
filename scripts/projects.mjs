// Data for the private page /proyectos/: Google, Bing and YouTube numbers of all of Seba's projects.
// Run by .github/workflows/stats.yml. This repo and its Actions logs are PUBLIC, so:
//   - the result is saved encrypted in data/projects.enc.json (AES-256-GCM, key from PANEL_PASSWORD with PBKDF2);
//   - the list of projects lives in a secret, not here;
//   - logs only say how many sources worked, never names, addresses or numbers.
//
// Secrets (GitHub repo -> Settings -> Secrets and variables -> Actions):
//   PANEL_PASSWORD         password of the page, at least 14 characters. Changing it starts the YouTube history again.
//   PANEL_PROJECTS         JSON: [{"name":"…","site":"example.com","youtube":["@handle"]}]  (site and youtube are optional)
//   GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REFRESH_TOKEN   the same ones scripts/stats.mjs uses
//   BING_API_KEY, BING_API_KEY_2   one key per Bing account; the second is optional
//   YOUTUBE_API_KEY        Google Cloud API key with YouTube Data API v3 enabled
//   BUFFER_API_KEY, BUFFER_API_KEY_2   one key per Buffer account, for TikTok and Instagram. A channel belongs
//                          to the project whose name its handle starts with (cuantu.ar -> Cuantu).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
import { today, daysAgo, oauthToken, gPost, bingDate, bingTop } from './stats.mjs';

const FILE = new URL('../data/projects.enc.json', import.meta.url);
const ITERATIONS = 1_000_000;
export const MIN_PASSWORD = 14;

// ---------- encryption (assets/projects.js does the opposite in the browser) ----------
const b64 = (b) => Buffer.from(b).toString('base64');
const un64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
async function keyFor(password, salt, iterations) {
  const raw = await wc.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encrypt(data, password) {
  const salt = wc.getRandomValues(new Uint8Array(16));
  const iv = wc.getRandomValues(new Uint8Array(12));
  const box = await wc.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(password, salt, ITERATIONS), new TextEncoder().encode(JSON.stringify(data)));
  return { v: 1, iterations: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(box) };
}
export async function decrypt(box, password) {
  const plain = await wc.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, await keyFor(password, un64(box.salt), box.iterations), un64(box.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

// ---------- sources. Each returns new data, or throws; `code` is what the page explains to Seba ----------
const fail = (code) => Object.assign(new Error(code), { code });
const host = (u) => u.replace(/^sc-domain:/, '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '').toLowerCase();
const pathOf = (u) => u.replace(/^https?:\/\/[^/]+/, '') || '/';
const get = async (url, headers = {}) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ErrorCode) throw fail('error');
  return j;
};

async function google(token, site, old) {
  const list = (await get('https://searchconsole.googleapis.com/webmasters/v3/sites', { authorization: `Bearer ${token}` })).siteEntry || [];
  const mine = list.filter((s) => host(s.siteUrl) === site && s.permissionLevel !== 'siteUnverifiedUser');
  const prop = (mine.find((s) => s.siteUrl.startsWith('sc-domain:')) || mine[0])?.siteUrl;
  if (!prop) throw fail('no-access');
  const query = async (body) => (await gPost(token, `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(prop)}/searchAnalytics/query`, { dataState: 'all', endDate: today(), ...body })).rows || [];
  const row = (r) => ({ clicks: r.clicks, impressions: r.impressions, position: +r.position.toFixed(1) });
  const days = { ...old?.days };
  for (const r of await query({ startDate: daysAgo(90), dimensions: ['date'] })) days[r.keys[0]] = { clicks: r.clicks, impressions: r.impressions };
  const top = { startDate: daysAgo(28), rowLimit: 10 };
  return {
    days,
    pages: (await query({ ...top, dimensions: ['page'] })).map((r) => ({ name: pathOf(r.keys[0]), ...row(r) })),
    queries: (await query({ ...top, dimensions: ['query'] })).map((r) => ({ name: r.keys[0], ...row(r) })),
  };
}

async function bing(keys, site, old) {
  let broken = 0;
  for (const apikey of keys) {
    const call = async (method, params = {}) => (await get(`https://ssl.bing.com/webmaster/api.svc/json/${method}?${new URLSearchParams({ ...params, apikey })}`)).d || [];
    let sites;
    try { sites = await call('GetUserSites'); } catch { broken++; continue; }
    const siteUrl = sites.find((s) => s.IsVerified && host(s.Url) === site)?.Url;
    if (!siteUrl) continue;
    const days = { ...old?.days };
    for (const r of await call('GetRankAndTrafficStats', { siteUrl })) { const d = bingDate(r.Date); if (d) days[d] = { clicks: r.Clicks, impressions: r.Impressions }; }
    const top = async (method, name) => bingTop(await call(method, { siteUrl }), daysAgo(28), 'name', name).slice(0, 10);
    return { days, pages: await top('GetPageStats', pathOf), queries: await top('GetQueryStats') };
  }
  throw fail(broken ? 'error' : 'no-access');
}

async function youtube(key, handle, old) {
  const c = (await get(`https://www.googleapis.com/youtube/v3/channels?${new URLSearchParams({ part: 'snippet,statistics', forHandle: handle })}`, { 'x-goog-api-key': key })).items?.[0];
  if (!c) throw fail('not-found');
  const s = c.statistics;
  // YouTube only gives the running total: one value per day is kept, and the page subtracts them.
  return { title: c.snippet.title, views: { ...old?.views, [today()]: +s.viewCount || 0 }, subscribers: s.hiddenSubscriberCount ? null : +s.subscriberCount || 0, videos: +s.videoCount || 0 };
}

// Every TikTok and Instagram channel of one Buffer account, with the views of each post published through it.
const SOCIAL = ['tiktok', 'instagram'];
async function buffer(key) {
  const ask = async (query) => {
    const r = await fetch('https://api.buffer.com', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(30000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.errors || !j.data) throw fail('error');
    return j.data;
  };
  const out = [];
  for (const org of (await ask('{ account { organizations { id } } }')).account.organizations) {
    const organizationId = JSON.stringify(org.id);
    const channels = (await ask(`{ channels(input: { organizationId: ${organizationId} }) { id name service } }`)).channels.filter((c) => SOCIAL.includes(c.service));
    for (const c of channels) {
      const posts = [];
      let after = null;
      for (let page = 0; page < 20; page++) {
        const { edges, pageInfo } = (await ask(`{ posts(first: 100, ${after ? `after: ${JSON.stringify(after)}, ` : ''}input: { organizationId: ${organizationId}, filter: { status: [sent], channelIds: [${JSON.stringify(c.id)}] } }) { edges { node { id metrics { type value } } } pageInfo { endCursor hasNextPage } } }`)).posts;
        posts.push(...edges.map((e) => ({ id: e.node.id, views: e.node.metrics?.find((m) => m.type === 'views')?.value })));
        if (!pageInfo.hasNextPage) break;
        after = pageInfo.endCursor;
      }
      out.push({ service: c.service, handle: c.name, posts });
    }
  }
  return out;
}

const plain = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

export async function collect(projects, old, env = process.env) {
  const count = {};
  // A source that fails keeps its last numbers and says why.
  const source = async (kind, ready, prev, run) => {
    const c = (count[kind] ||= { ok: 0, all: 0 });
    c.all++;
    if (!ready) return { ...prev, status: 'not-set' };
    try { const r = await run(); c.ok++; return { ...r, status: 'ok' }; } catch (e) { return { ...prev, status: e.code && typeof e.code === 'string' ? e.code : 'error' }; }
  };
  let token = null;
  if (env.GSC_REFRESH_TOKEN) try { token = await oauthToken(env); } catch { token = 'bad'; }
  const keys = [env.BING_API_KEY, env.BING_API_KEY_2].map((k) => k?.trim()).filter(Boolean);
  const out = { updated: new Date().toISOString(), today: today(), projects: [] };
  const bufferKeys = [env.BUFFER_API_KEY, env.BUFFER_API_KEY_2].map((k) => k?.trim()).filter(Boolean);
  const channels = [];
  let broken = 0;
  for (const k of bufferKeys) {
    const c = (count.Buffer ||= { ok: 0, all: 0 });
    c.all++;
    try { channels.push(...await buffer(k)); c.ok++; } catch { broken++; }
  }
  out.buffer = !bufferKeys.length ? 'not-set' : broken ? 'error' : 'ok';
  for (const p of projects) {
    const was = old?.projects?.find((o) => o.name === p.name) || {};
    const r = { name: p.name };
    if (p.site) {
      r.site = host(p.site);
      r.google = await source('Google', token, was.google, () => google(token, r.site, was.google));
      r.bing = await source('Bing', keys.length, was.bing, () => bing(keys, r.site, was.bing));
    }
    if (p.youtube?.length) {
      r.youtube = [];
      for (const h of p.youtube) {
        const handle = `@${h.replace(/^.*@/, '').trim()}`;
        const prev = was.youtube?.find((c) => c.handle === handle);
        r.youtube.push({ handle, ...await source('YouTube', env.YOUTUBE_API_KEY, prev, () => youtube(env.YOUTUBE_API_KEY.trim(), handle, prev)), });
      }
    }
    // Views are added up post by post, so a post that Buffer stops returning keeps its last number.
    const social = channels.filter((c) => plain(c.handle).startsWith(plain(p.name))).map((c) => {
      const prev = was.social?.find((o) => o.service === c.service && o.handle === c.handle);
      const posts = { ...prev?.posts };
      for (const x of c.posts) posts[x.id] = x.views ?? posts[x.id] ?? 0;
      return { service: c.service, handle: c.handle, posts, videos: Object.keys(posts).length, views: { ...prev?.views, [today()]: Object.values(posts).reduce((a, b) => a + b, 0) }, status: 'ok' };
    });
    // With a key missing or failing, what was already there stays.
    if (out.buffer !== 'ok') social.push(...(was.social || []).filter((o) => !social.some((c) => c.service === o.service && c.handle === o.handle)).map((o) => ({ ...o, status: out.buffer })));
    if (social.length) r.social = social;
    out.projects.push(r);
  }
  return { data: out, count };
}

export async function main(env = process.env) {
  // Same cleanup as the page, so a stray space or line break in the secret does no harm.
  const password = env.PANEL_PASSWORD?.trim().normalize('NFC');
  if (!password || !env.PANEL_PROJECTS) return console.log('::notice::Projects page: PANEL_PASSWORD or PANEL_PROJECTS not set, skipped');
  // The encrypted file is public: a short password could be guessed by trying them all.
  if (password.length < MIN_PASSWORD) return console.log(`::warning::Projects page: PANEL_PASSWORD needs at least ${MIN_PASSWORD} characters, skipped`);
  let projects;
  try { projects = JSON.parse(env.PANEL_PROJECTS); if (!Array.isArray(projects) || !projects.every((p) => p.name)) throw 0; } catch { return console.log('::warning::Projects page: PANEL_PROJECTS is not valid JSON, skipped'); }
  let old = null;
  if (existsSync(FILE)) try { old = await decrypt(JSON.parse(readFileSync(FILE, 'utf8')), password); } catch { console.log('::warning::Projects page: the password changed, starting the history again'); }
  const { data, count } = await collect(projects, old, env);
  writeFileSync(FILE, JSON.stringify(await encrypt(data, password)) + '\n');
  console.log(`::notice::Projects page saved. Working: ${Object.entries(count).map(([k, c]) => `${k} ${c.ok}/${c.all}`).join(', ')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main().catch(() => console.log('::warning::Projects page: unexpected error, skipped'));
