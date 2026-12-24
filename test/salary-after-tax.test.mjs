import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildUsSalaryPages, buildCaSalaryPages, usSalaryPath, caSalaryPath, US_SALARY, CA_SALARY } from '../src/content/salary-after-tax.js';
import { TITLE_MAX, DESC_MAX } from '../src/content/seo.js';
import { YEARS } from '../src/data/federal.js';

const sets = [...YEARS.map((y) => ['us', buildUsSalaryPages(y)]), ['ca', buildCaSalaryPages(2027)]];

test('salary pages: unique paths, titles and descriptions that fit in Google, no broken numbers', () => {
  for (const [, pages] of sets) {
    for (const key of ['path', 'title', 'h1', 'description']) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length, key);
    for (const p of pages) {
      assert.ok(p.title.length <= TITLE_MAX, p.title);
      assert.ok(p.description.length <= DESC_MAX, p.description);
      assert.doesNotMatch(JSON.stringify(p), /NaN|undefined|\$-|null\/|Infinity/, p.path);
    }
  }
});

test('$70,000 in Texas for 2026 matches the tax worked out by hand', () => {
  // Taxable 70,000 - 16,100 = 53,900: 1,240 + 4,560 + 22% of 3,500 = 6,570. FICA 7.65% = 5,355. Net 58,075.
  const p = buildUsSalaryPages(2026).find((x) => x.path === `${US_SALARY}texas/70000/`);
  assert.match(p.lead, /takes home \$58,075 a year in 2026/);
});

test('every link between salary pages goes to a page that exists', () => {
  const all = new Set(sets.flatMap(([, pages]) => pages.map((p) => p.path)));
  for (const [, pages] of sets) for (const p of pages) for (const [, h] of p.body.matchAll(/href="([^"]*salary-after-tax[^"]*)"/g)) assert.ok(all.has(h), `${p.path} -> ${h}`);
  assert.equal(usSalaryPath(100000, 'texas'), `${US_SALARY}texas/100000/`);
  assert.equal(usSalaryPath(100000, 'ohio'), `${US_SALARY}ohio/100000/`);
  assert.equal(usSalaryPath(40000, 'texas'), `${US_SALARY}40000/`);
  assert.equal(caSalaryPath(60000, 'yukon'), `${CA_SALARY}60000/`);
  assert.equal(caSalaryPath(33333, 'yukon'), null);
});
