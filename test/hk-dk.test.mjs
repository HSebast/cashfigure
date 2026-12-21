import test from 'node:test';
import assert from 'node:assert/strict';
import { hkMpf, hkSalariesTax, hkPay, hkStampDuty, hkMortgage, hkSeverance, hkProfitsTax, hkPropertyTax, hkPersonalLoan, dkTax, dkMarginal, dkHoliday, dkLoan, dkMortgage, dkMoms, dkSavings, dkPercent, dkk0, dkPct } from '../src/hk-dk.js';
import { buildHkPages } from '../src/content/hk.js';
import { buildDenmarkPages } from '../src/content/denmark.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('Hong Kong: MPF and salaries tax', () => {
  assert.equal(hkMpf(6000).ee, 0); assert.equal(hkMpf(6000).er, 300);
  assert.equal(hkMpf(20000).ee, 1000); assert.equal(hkMpf(50000).ee, 1500);
  const t = hkSalariesTax({ income: 400000 });
  assert.equal(t.mpfDeduction, 18000); assert.equal(t.allowances, 145000); assert.equal(t.tax, 22290); assert.equal(t.marginal, 0.17);
  assert.equal(hkSalariesTax({ income: 400000, year: '2025/26' }).tax, 21500); // 132,000 allowance, minus HK$3,000 reduction
  assert.equal(hkSalariesTax({ income: 150000 }).tax, 0);
  const rich = hkSalariesTax({ income: 10000000 });
  assert.equal(rich.usesStandard, true); near(rich.tax, 5000000 * 0.15 + (10000000 - 18000 - 5000000) * 0.16);
  assert.equal(hkSalariesTax({ income: 600000, married: true, children: 2, newborns: 1 }).allowances, 290000 + 140000 * 2 + 140000);
  near(hkPay({ monthly: 30000 }).monthlyAfterTax, 26784.17);
});

test('Hong Kong: stamp duty, mortgage, severance, profits and property tax, loans', () => {
  assert.deepEqual([3000000, 4200000, 5000000, 8000000, 20500000].map((p) => hkStampDuty(p).duty), [100, 40100, 112500, 240000, 800000]);
  assert.equal(hkStampDuty(4500000).duty, 67500);
  const m = hkMortgage({ price: 8000000, downPct: 30, ratePct: 3.5, years: 30 });
  assert.equal(m.loan, 5600000); near(m.payment, 25146.53, 1); assert.equal(m.ltvOk, true);
  assert.equal(hkMortgage({ price: 8000000, downPct: 10 }).ltvOk, false);
  assert.equal(hkSeverance({ monthly: 25000, years: 5 }).pay, 75000);
  assert.equal(hkSeverance({ monthly: 18000, years: 1, months: 6 }).pay, 0);
  assert.equal(hkSeverance({ monthly: 30000, years: 40 }).pay, 390000);
  assert.equal(hkSeverance({ monthly: 30000, years: 4, type: 'lsp' }).pay, 0);
  assert.equal(hkProfitsTax({ profit: 3000000 }).tax, 330000);
  assert.equal(hkProfitsTax({ profit: 1000000, type: 'unincorp' }).tax, 75000);
  assert.equal(hkPropertyTax({ rent: 240000, rates: 6000 }).tax, 28080);
  const l = hkPersonalLoan({ amount: 100000, flatMonthly: 0.25, months: 36 });
  near(l.payment, 3027.78); assert.ok(l.apr > 5.5 && l.apr < 6.2);
});

test('Denmark: tax 2026 and 2027', () => {
  const t = dkTax({ gross: 480000, year: 2026 });
  assert.equal(t.am, 38400); assert.equal(t.bf, 61200); assert.equal(t.job, 3100); near(t.monthlyNet, 26174.97);
  assert.equal(t.mellemskat, 0);
  const hi = dkTax({ gross: 1000000, year: 2026 });
  near(hi.mellemskat, (920000 - 641200) * 0.075); near(hi.topskat, (920000 - 777900) * 0.075);
  // Skatteloft: a high municipal rate trims mellemskat.
  assert.ok(dkTax({ gross: 1000000, year: 2026, kommune: 26.3 }).mellemskat < hi.mellemskat);
  near(dkMarginal({ gross: 1000000, year: 2026 }), 0.08 + 0.92 * (0.2505 + 0.1201 + 0.075 + 0.075), 0.001);
  assert.ok(dkTax({ gross: 480000, year: 2027 }).net > t.net);
  assert.equal(dkTax({ gross: 480000, year: 2026, kirke: true }).kirkeskat > 0, true);
});

test('Denmark: holiday pay, loans, mortgage, VAT, savings, percent, formats', () => {
  assert.equal(dkHoliday({ monthly: 35000, type: 'feriepenge' }).pay, 52500);
  assert.equal(dkHoliday({ monthly: 35000 }).pay, 4200);
  assert.equal(dkHoliday({ monthly: 30000, months: 6 }).days, 12.5);
  const l = dkLoan({ principal: 100000, ratePct: 9, years: 5, setupFee: 1000 });
  near(l.payment, 2075.84); assert.ok(l.aop > 9.38 && l.aop < 10.5);
  const m = dkMortgage({ price: 3000000, down: 150000 });
  assert.equal(m.realkredit, 2400000); assert.equal(m.bank, 450000); assert.equal(m.downOk, true);
  assert.equal(dkMortgage({ price: 3000000, down: 100000 }).downOk, false);
  assert.deepEqual(dkMoms({ amount: 1250, mode: 'remove' }), { net: 1000, moms: 250, gross: 1250 });
  assert.ok(dkSavings({ goal: 100000, years: 5, ratePct: 0 }).monthly === 1666.67);
  assert.equal(dkPercent({ mode: 'share', a: 30, b: 120 }), 25);
  assert.equal(dkk0(1234567), '1.234.567\u00a0kr.'); assert.equal(dkPct(0.145), '14,5\u00a0%');
});

test('Hong Kong and Denmark pages: unique paths and titles, no broken numbers', () => {
  const all = [...buildHkPages(), ...buildDenmarkPages()];
  assert.equal(new Set(all.map((p) => p.path)).size, all.length);
  assert.equal(new Set(all.map((p) => p.title)).size, all.length);
  for (const p of all) { assert.ok(p.h1 && p.calc && p.description.length > 50, p.path); assert.ok(!/NaN|undefined|Infinity/.test(p.body + p.description + p.calc), p.path); }
  assert.equal(all.filter((p) => p.region === 'hk').length, 11);
  assert.equal(all.filter((p) => p.region === 'dk').length, 10);
});
