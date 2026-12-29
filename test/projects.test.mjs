import test from 'node:test';
import assert from 'node:assert/strict';
import { encrypt, decrypt, collect } from '../scripts/projects.mjs';
import { today } from '../scripts/stats.mjs';
import { gained, render } from '../assets/projects.js';

test('the saved file only opens with the password', async () => {
  const box = await encrypt({ name: 'Secreto' }, 'una clave bien larga');
  assert.ok(!JSON.stringify(box).includes('Secreto'));
  assert.deepEqual(await decrypt(box, 'una clave bien larga'), { name: 'Secreto' });
  await assert.rejects(decrypt(box, 'otra clave bien larga'));
});

test('views gained in a period come from the running totals', () => {
  const v = { '2026-12-01': 100, '2026-12-20': 150, '2026-12-28': 400 };
  assert.deepEqual(gained(v, '2026-12-22'), { n: 250, since: null });
  assert.deepEqual(gained(v, '2026-11-01'), { n: 300, since: '2026-12-01' });
  assert.equal(gained({ '2026-12-28': 5 }, '2026-12-22'), null);
});

test('two Bing accounts, a site without access and a missing channel', async (t) => {
  const now = `/Date(${Date.now()})/`;
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    const u = new URL(url), m = u.pathname.split('/').at(-1);
    if (u.host === 'oauth2.googleapis.com') return Response.json({ access_token: 't' });
    if (m === 'sites') return Response.json({ siteEntry: [{ siteUrl: 'sc-domain:a.com', permissionLevel: 'siteOwner' }, { siteUrl: 'https://b.net/', permissionLevel: 'siteUnverifiedUser' }] });
    if (m === 'query') return Response.json({ rows: [{ keys: [JSON.parse(o.body).dimensions[0] === 'date' ? today() : 'https://a.com/x/'], clicks: 3, impressions: 30, position: 4 }] });
    if (m === 'GetUserSites') return Response.json({ d: [{ Url: u.searchParams.get('apikey') === 'k2' ? 'https://b.net/' : 'https://a.com/', IsVerified: true }] });
    if (m === 'GetRankAndTrafficStats') return Response.json({ d: [{ Date: now, Clicks: 5, Impressions: 50 }] });
    if (m === 'channels') return Response.json(u.searchParams.get('forHandle') === '@uno' ? { items: [{ snippet: { title: 'Uno' }, statistics: { viewCount: '900', subscriberCount: '7', videoCount: '3' } }] } : {});
    return Response.json({ d: [] });
  });
  const env = { GSC_REFRESH_TOKEN: 'r', BING_API_KEY: 'k1', BING_API_KEY_2: 'k2', YOUTUBE_API_KEY: 'y' };
  const old = { projects: [{ name: 'A', youtube: [{ handle: '@uno', views: { '2026-01-01': 100 } }] }] };
  const { data, count } = await collect([{ name: 'A', site: 'a.com', youtube: ['https://www.youtube.com/@uno', '@dos'] }, { name: '<B>', site: 'www.b.net' }], old, env);
  const [a, b] = data.projects;
  assert.equal(a.google.days[today()].clicks, 3);
  assert.equal(a.google.pages[0].name, '/x/');
  assert.equal(b.google.status, 'no-access');
  assert.equal(Object.values(b.bing.days)[0].clicks, 5);
  assert.equal(a.youtube[0].views['2026-01-01'], 100);
  assert.equal(a.youtube[1].status, 'not-found');
  assert.deepEqual(count, { Google: { ok: 1, all: 2 }, Bing: { ok: 2, all: 2 }, YouTube: { ok: 1, all: 2 } });
  const html = render(data, 28);
  assert.match(html, /la cuenta conectada no tiene acceso/);
  assert.match(html, /\+800/);
  assert.ok(!html.includes('<B>'));
});

test('without secrets everything says it is not connected and nothing breaks', async () => {
  const { data } = await collect([{ name: 'A', site: 'a.com', youtube: ['@uno'] }], null, {});
  assert.equal(data.projects[0].google.status, 'not-set');
  assert.match(render(data, 7), /falta conectar/);
});

test('TikTok and Instagram come from Buffer, go to their project and survive a failing key', async (t) => {
  let down = false;
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    if (down) return Response.json({}, { status: 500 });
    const { query } = JSON.parse(o.body);
    if (query.includes('organizations {')) return Response.json({ data: { account: { organizations: [{ id: 'o' }] } } });
    if (query.includes('channels(input')) return Response.json({ data: { channels: [{ id: 't', name: 'uno.ar', service: 'tiktok' }, { id: 'x', name: 'uno_ar', service: 'twitter' }] } });
    const second = query.includes('after:');
    return Response.json({ data: { posts: { edges: [{ node: { id: second ? 'b' : 'a', metrics: [{ type: 'views', value: second ? 5 : 100 }] } }], pageInfo: { endCursor: 'c', hasNextPage: !second } } } });
  });
  const env = { BUFFER_API_KEY: 'k' };
  const first = await collect([{ name: 'Uno' }, { name: 'Dos' }], null, env);
  const [c] = first.data.projects[0].social;
  assert.equal(c.views[today()], 105);
  assert.equal(c.videos, 2);
  assert.equal(first.data.projects[1].social, undefined);
  assert.match(render(first.data, 7), /Vistas en TikTok/);
  down = true;
  const { data } = await collect([{ name: 'Uno' }], first.data, env);
  assert.equal(data.projects[0].social[0].views[today()], 105);
  assert.equal(data.projects[0].social[0].status, 'error');
});
