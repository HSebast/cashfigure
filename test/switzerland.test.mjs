import test from 'node:test';
import assert from 'node:assert/strict';
import { CANTONS, setTariffs, chPay, chWithholding, chPensionFund, ch3a, chMortgage, chUnemployment } from '../src/switzerland.js';
import { CH_TARIFFS } from '../src/data/ch-tariffs.js';
import { buildSwitzerlandPages, CH_AMOUNTS } from '../src/content/switzerland.js';

setTariffs(CH_TARIFFS);
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test('Switzerland: Schwyz A0N matches the tariff published by the canton', () => {
  for (const [m, pct] of [[6000, 4.5], [8000, 5.79], [10000, 7.16]]) near(chWithholding({ monthly: m, canton: 'SZ' }).rate * 100, pct, 0.041);
});

test('Switzerland: every canton and family has a sensible tariff', () => {
  for (const canton of Object.keys(CANTONS)) for (const family of ['single', 'married1', 'married2', 'parent']) for (const children of [0, 1, 3, 6]) {
    // Below that, the official rate can fall as pay rises, because of the minimum tax.
    let last = 0;
    for (const monthly of [5000, 10000, 20000, 60000, 90000]) {
      const r = chWithholding({ monthly, canton, family, children }).rate;
      assert.ok(r >= last - 0.001 && r < 0.5, `${canton} ${family} ${children} ${monthly}: ${r}`); last = r;
    }
  }
});

test('Switzerland: social insurance, pension fund, net pay', () => {
  const r = chPay({ gross: 100000 });
  near(r.ahv, 441.67, 0.01); near(r.alv, 91.67, 0.01);
  near(r.net, r.monthly - r.tax - r.ahv - r.alv - r.fund - r.other, 0.011);
  near(chPay({ gross: 300000 }).alv, 148200 * 0.011 / 12, 0.01);
  assert.equal(chPensionFund({ gross: 23000, age: 40 }).employee, 0);
  assert.equal(chPensionFund({ gross: 24000, age: 40 }).insured, 3840);
  assert.equal(chPensionFund({ gross: 200000, age: 40 }).insured, 65280);
});

test('Switzerland: pillar 3a, mortgage test, unemployment', () => {
  assert.equal(ch3a({ deposit: 20000 }).paid, 7373);
  assert.equal(ch3a({ deposit: 20000, fund: false, gross: 50000 }).paid, 10000);
  assert.ok(ch3a({}).saving > 1000 && ch3a({}).saving < 2000);
  const m = chMortgage({});
  near(m.incomeNeeded, 176666.67, 0.01); assert.equal(m.affordable, true);
  assert.equal(chMortgage({ income: 170000 }).affordable, false); assert.equal(chMortgage({ own: 150000, income: 400000 }).affordable, false);
  assert.equal(chUnemployment({ monthly: 20000 }).insured, 12350);
  assert.equal(chUnemployment({ monthly: 3500 }).rate, 0.8); assert.equal(chUnemployment({}).rate, 0.7);
  assert.equal(chUnemployment({ months: 10 }).days, 0);
});

test('Switzerland: all pages, unique titles, no broken values', () => {
  const pages = buildSwitzerlandPages();
  assert.equal(pages.length, 26 + CH_AMOUNTS.length + 10);
  assert.equal(new Set(pages.map((p) => p.title)).size, pages.length);
  for (const p of pages) assert.doesNotMatch(JSON.stringify(p), /NaN|undefined|Infinity/, p.path);
});
