import test from 'node:test';
import assert from 'node:assert/strict';
import { pickToSubmit, emptyStats, loadPriority, loadRequested } from '../scripts/stats.mjs';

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
  assert.equal(p[40], '/de/salary-calculator/'); assert.equal(p[50], '/tax-refund-calculator/');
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
