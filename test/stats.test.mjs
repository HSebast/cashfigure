import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPanel } from '../src/panel.js';
import { bing, bingDate, bingTop, pickToSubmit, emptyStats, loadPriority, loadRequested } from '../scripts/stats.mjs';

const mk = (paths, indexed = []) => {
  const s = emptyStats();
  for (const p of paths) s.index[p] = { indexed: indexed.includes(p) };
  return s;
};
const sitemap = ['/', '/a/', '/b/', '/c/', '/x/', '/y/', '/z/'];

test('priority pages come first, in order, then the normal order', () => {
  const s = mk(sitemap);
  const { pages } = pickToSubmit(s, sitemap, '2026-12-17', ['/z/', '/y/']);
  assert.deepEqual(pages.slice(0, 2), ['/z/', '/y/']);
  assert.equal(pages.length, 7);
});

test('indexed or recently suggested priority pages are skipped', () => {
  const s = mk(sitemap, ['/z/']);
  s.suggested['/y/'] = '2026-12-16';
  const { pages } = pickToSubmit(s, sitemap, '2026-12-17', ['/z/', '/y/', '/x/']);
  assert.equal(pages[0], '/x/');
  assert.ok(!pages.includes('/z/') && !pages.includes('/y/'));
});

test('priority pages not inspected yet are still suggested; paths not in the sitemap are ignored', () => {
  const s = mk(['/a/']);
  const { pages } = pickToSubmit(s, [...sitemap], '2026-12-17', ['/nope/', '/x/']);
  assert.equal(pages[0], '/x/');
  assert.ok(!pages.includes('/nope/'));
});

test('no priority list keeps the old behaviour', () => {
  const s = mk(sitemap);
  assert.equal(pickToSubmit(s, sitemap, '2026-12-17', []).pages.length, 7);
});

test('data/priority.txt lists the state pages Google dropped first, then salary after tax, then hourly pay, then the Spanish-speaking countries, then the tax pages', () => {
  const all = loadPriority();
  const dropped = all.slice(0, 32);
  assert.ok(dropped.every((x) => /^\/(sales|property|capital-gains)-tax-calculator\/[a-z-]+\/$/.test(x)));
  const p = all.slice(32);
  assert.deepEqual(p.slice(0, 2), ['/ca/salary-after-tax/', '/salary-after-tax/']);
  assert.ok(p.slice(0, 10).every((x) => x.includes('/salary-after-tax/')));
  assert.equal(p[10], '/au/hourly-pay-calculator/35/');
  assert.equal(p[20], '/es/sueldo-neto/');
  assert.equal(p[30], '/cl/calculadora-sueldo-liquido/');
  assert.equal(p[40], '/co/calculadora-salario-neto/'); assert.equal(p[46], '/de/salary-calculator/'); assert.equal(p[56], '/tax-refund-calculator/');
});

test('pages requested by hand are skipped for 14 days', () => {
  const s = mk(sitemap);
  const { pages } = pickToSubmit(s, sitemap, '2026-12-17', ['/z/', '/y/', '/x/'], [['2026-12-16', '/z/']]);
  assert.equal(pages[0], '/y/');
  const later = mk(sitemap);
  assert.equal(pickToSubmit(later, sitemap, '2027-01-05', ['/z/'], [['2026-12-16', '/z/']]).pages[0], '/z/');
});

test('data/requested.txt parses', () => {
  assert.ok(loadRequested().every(([d, p]) => d.length === 10 && p.startsWith('/')));
});

test('Bing dates use the day in the offset Bing sends', () => {
  assert.equal(bingDate('/Date(1399014000000-0700)/'), '2014-05-02');
  assert.equal(bingDate('/Date(1399100400000)/'), '2014-05-03');
  assert.equal(bingDate(undefined), null);
});

test('Bing weekly rows are added up, with the position weighted by impressions', () => {
  const row = (ms, Clicks, Impressions, AvgImpressionPosition) => ({ Date: `/Date(${ms})/`, Query: 'https://cashfigure.com/a/', Clicks, Impressions, AvgImpressionPosition });
  const rows = [row(1399100400000, 1, 10, 4), row(1399705200000, 1, 30, 8), row(1390000000000, 9, 9, 1)];
  assert.deepEqual(bingTop(rows, '2014-05-01', 'page'), [{ page: 'https://cashfigure.com/a/', clicks: 2, impressions: 40, ctr: 5, position: 7 }]);
});

test('Bing data reaches the panel, and one failing call keeps the rest', async (t) => {
  const now = `/Date(${Date.now()})/`;
  const q = { Date: now, Clicks: 2, Impressions: 10, AvgImpressionPosition: 3 };
  const answers = {
    GetUserSites: [{ Url: 'https://other.com/', IsVerified: true }, { Url: 'https://cashfigure.com/', IsVerified: true }],
    GetRankAndTrafficStats: [{ Date: now, Clicks: 7, Impressions: 70 }],
    GetPageStats: [{ ...q, Query: 'https://cashfigure.com/a/' }],
    GetCrawlStats: [{ Date: now, InIndex: 321 }],
  };
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (u) => {
    const d = answers[new URL(u).pathname.split('/').at(-1)];
    return d ? Response.json({ d }) : Response.json({ ErrorCode: 1, Message: 'InternalError' }, { status: 400 });
  });
  const s = emptyStats();
  await bing(s, 'k');
  assert.equal(s.bing.site, 'https://cashfigure.com/');
  assert.equal(s.bing.topPages[0].page, '/a/');
  assert.deepEqual(s.bing.topQueries, []);
  const day = Object.keys(s.bing.days)[0];
  const html = renderPanel(s, { calculatorsToday: 1, sitemapPaths: [], today: day });
  assert.match(html, /Visitas desde Bing<\/div><div class="pnum">7</);
  assert.match(html, /321/);
  assert.match(renderPanel(emptyStats(), { calculatorsToday: 1, sitemapPaths: [], today: day }), /Falta conectar Bing/);
});
