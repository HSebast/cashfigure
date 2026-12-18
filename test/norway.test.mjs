import { test } from 'node:test';
import assert from 'node:assert/strict';
import { norwayTax, holidayPay, norwayLoan, effectiveRate, borrowingCapacity, percent, nok0, noPct } from '../src/norway.js';
import { buildNorwayPages, NO, monthlyFor } from '../src/content/norway.js';
import { NO_KPI } from '../src/data/norway.js';

const plain = (s) => s.replace(/\u00a0/g, ' ');

test('Norwegian number formats use a non-breaking space and a decimal comma', () => {
  assert.equal(nok0(1234567), '1\u00a0234\u00a0567\u00a0kr');
  assert.equal(plain(noPct(0.145)), '14,5 %');
  assert.equal(plain(nok0(-500)), '-500 kr');
});

test('2026 tax on 600 000 kr: 22 % ordinary tax, bracket tax and 7.6 % national insurance (hand-worked)', () => {
  const r = norwayTax({ income: 600000, year: 2026 });
  assert.equal(r.minDeduction, 95700); // 46 % capped at 95 700
  assert.equal(r.ordinary, Math.round((600000 - 95700 - 114540) * 0.22 * 100) / 100);
  assert.equal(r.bracket, Math.round(((318300 - 226100) * 0.017 + (600000 - 318300) * 0.04) * 100) / 100);
  assert.equal(r.insurance, 45600);
  assert.ok(r.averageRate > 0.23 && r.averageRate < 0.25);
});

test('National insurance is zero under the floor and phased in at 25 % above it', () => {
  assert.equal(norwayTax({ income: 90000, year: 2026 }).insurance, 0);
  assert.equal(norwayTax({ income: 110000, year: 2026 }).insurance, Math.round((110000 - 99650) * 0.25 * 100) / 100);
});

test('2027 uses the budget agreement rates', () => {
  const r = norwayTax({ income: 2000000, year: 2027 });
  assert.equal(r.steps[4].rate, 0.179);
  assert.equal(r.insurance, 150000); // 7.5 %
});

test('Holiday pay: 10.2 %, 12 % with five weeks, +2.3 points over 60 on pay up to 6 G', () => {
  assert.equal(holidayPay({ base: 500000 }).total, 51000);
  assert.equal(holidayPay({ base: 500000, fiveWeeks: true }).total, 60000);
  const big = holidayPay({ base: 1000000, over60: true, g: 136549 });
  assert.equal(big.extra, Math.round(6 * 136549 * 0.023 * 100) / 100);
});

test('Annuity and serial loans', () => {
  const a = norwayLoan({ principal: 1000000, ratePct: 5, years: 25 });
  assert.ok(Math.abs(a.payment - 5845.9) < 1);
  const s = norwayLoan({ principal: 1200000, ratePct: 6, years: 10, type: 'serial' });
  assert.equal(s.payment, 16000); // 10 000 principal + 6 000 interest in month one
  assert.ok(s.lastPayment < 10100);
});

test('Effective rate is above the nominal rate when there are fees', () => {
  const e = effectiveRate({ principal: 100000, ratePct: 14, years: 5, setupFee: 950, monthlyFee: 45 });
  assert.ok(e > 0.155 && e < 0.17, String(e));
  assert.ok(Math.abs(effectiveRate({ principal: 100000, ratePct: 12, years: 5 }) - (Math.pow(1.01, 12) - 1)) < 1e-6);
});

test('Borrowing capacity: 5 x income, 10 % equity, stress test 3 points with 7 % minimum', () => {
  const r = borrowingCapacity({ income: 700000, debt: 100000, equity: 1000000, ratePct: 5 });
  assert.equal(r.loan, 3400000);
  assert.equal(r.limit, 'income');
  assert.equal(r.stressRate, 8);
  assert.equal(borrowingCapacity({ income: 700000, equity: 200000, ratePct: 3 }).loan, 1800000);
  assert.equal(borrowingCapacity({ income: 700000, equity: 200000, ratePct: 3 }).stressRate, 7);
});

test('Percentages and savings goal', () => {
  assert.equal(percent({ mode: 'of', a: 25, b: 800 }), 200);
  assert.equal(percent({ mode: 'share', a: 200, b: 800 }), 25);
  assert.equal(percent({ mode: 'change', a: 800, b: 1000 }), 25);
  assert.equal(Math.round(monthlyFor(120000, 0, 10, 0)), 1000);
});

test('KPI series from SSB covers 1979 to 2025 with 2015 = 100', () => {
  assert.equal(NO_KPI[2015], 100);
  assert.equal(NO_KPI[1979], 25.9);
  assert.ok(NO_KPI[2025] > 130);
});

test('14 Norwegian pages under /no/ with ASCII slugs and Norwegian titles', () => {
  const pages = buildNorwayPages();
  assert.equal(pages.length, 14);
  for (const p of pages) {
    assert.match(p.path, /^\/no\/[a-z-]+\/$/);
    assert.ok(p.title.includes('CashFigure') && p.h1 && p.description.length > 60, p.path);
    assert.equal(p.region, 'no');
  }
  assert.ok(pages.some((p) => p.path === NO.compound && p.h1 === 'Renters rente-kalkulator'));
});
