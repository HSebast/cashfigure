import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildUkPages } from '../src/content/uk.js';
import { buildAustraliaPages } from '../src/content/australia.js';
import { buildNzPages } from '../src/content/nz.js';
import { buildIrelandPages } from '../src/content/ireland.js';
import { buildHourlyRatePages, buildScotlandSalaryPages } from '../src/content/hourly-after-tax.js';
import { HOURLY_RATES, SCOTLAND_AMOUNTS, UK_SCOTLAND_SALARY } from '../src/data/hourly-rates.js';
import { TITLE_MAX, DESC_MAX } from '../src/content/seo.js';

const all = {
  uk: [...buildUkPages(), ...buildHourlyRatePages('uk'), ...buildScotlandSalaryPages()],
  au: [...buildAustraliaPages(), ...buildHourlyRatePages('au')],
  nz: [...buildNzPages(), ...buildHourlyRatePages('nz')],
  ie: [...buildIrelandPages(), ...buildHourlyRatePages('ie')],
};

test('hourly rate and Scotland pages: all built, unique, fit in Google and have no broken numbers', () => {
  for (const [region, pages] of Object.entries(all)) {
    const paths = new Set(pages.map((p) => p.path));
    assert.equal(paths.size, pages.length, region);
    const mine = pages.filter((p) => /hourly-pay-calculator\/\d+\/$/.test(p.path) || p.path.startsWith(UK_SCOTLAND_SALARY));
    assert.equal(mine.length, HOURLY_RATES[region].length + (region === 'uk' ? SCOTLAND_AMOUNTS.length : 0));
    for (const p of mine) {
      assert.ok(p.title.length <= TITLE_MAX, p.title);
      assert.ok(p.description.length <= DESC_MAX, p.description);
      assert.doesNotMatch(JSON.stringify(p), /NaN|undefined|[$£€]-|Infinity/, p.path);
      for (const [, h] of p.body.matchAll(/href="([^"]+)"/g)) assert.ok(paths.has(h), `${p.path} -> ${h}`);
    }
  }
});

test('£20 an hour in the UK matches the tax worked out by hand', () => {
  // 20 x 37.5 x 52 = 39,000. Tax 20% of 26,430 = 5,286. NI 8% of 26,430 = 2,114.40. Net 31,599.60, 607.68 a week.
  assert.match(all.uk.find((p) => p.path === '/uk/hourly-pay-calculator/20/').lead, /£608 a week .*£39,000 a year before tax and £31,600 after/);
});

test('$35 an hour in Australia matches the tax worked out by hand', () => {
  // 35 x 38 x 52 = 69,160. Tax 15% of 26,800 + 30% of 24,160 = 11,268. Medicare 1,383.20. No LITO. Net 56,508.80.
  assert.match(all.au.find((p) => p.path === '/au/hourly-pay-calculator/35/').lead, /\$69,160 a year before tax and \$56,509 after/);
});
