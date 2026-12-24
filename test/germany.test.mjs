import test from 'node:test';
import assert from 'node:assert/strict';
import { dePay, deSocial, deTariff, deIncomeTax, deUnemployment, deBuying, deMortgage, deCapitalGains, deSoli } from '../src/germany.js';
import { buildGermanyPages, DE_AMOUNTS } from '../src/content/germany.js';

const near = (a, b, eps = 0.02) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test('Germany: wage tax and social insurance match published 2026 payslips', () => {
  const r = dePay({ gross: 4000, period: 'month', year: 2026 });
  assert.equal(r.tax, 524.5); assert.equal(r.social, 870); assert.equal(r.net, 2605.5);
  // Highest unemployment benefit 2026 by class, as published (preliminary rounding differs by cents).
  near(deUnemployment({ gross: 200000, year: 2026 }).benefit, 2797.83, 0.5);
  near(deUnemployment({ gross: 200000, year: 2026, taxClass: 3, child: true }).benefit, 3610.62, 0.5);
  near(deUnemployment({ gross: 200000, year: 2026, taxClass: 5 }).benefit, 2416.57, 0.5);
});

test('Germany: midijob, minijob, ceilings and childless surcharge', () => {
  assert.equal(deSocial({ monthly: 700, year: 2026, children: 1 }).total, 29.37);
  assert.equal(deSocial({ monthly: 1200, children: 1 }).total, 175.45);
  assert.equal(deSocial({ monthly: 600 }).total, 21.6);
  const top = deSocial({ monthly: 20000 });
  assert.equal(top.pension, 823.05); assert.equal(top.health, 557.81); assert.equal(top.care, 172.13);
  assert.equal(deSocial({ monthly: 5000 }).care, 135); assert.equal(deSocial({ monthly: 5000, children: 1 }).care, 90);
  assert.equal(deSocial({ monthly: 5000, children: 3 }).care, 65);
});

test('Germany: tariff is continuous, soli, couples', () => {
  assert.equal(deTariff(12348), 0); assert.equal(deTariff(17799), 1034); assert.equal(deTariff(100000), 30864);
  for (const x of [12348, 17799, 69878, 277825]) assert.ok(deTariff(x + 1) - deTariff(x) <= 1, String(x));
  assert.equal(deSoli(20350), 0); near(deSoli(30000), 1148.35); near(deSoli(100000), 5500);
  assert.equal(deIncomeTax({ income: 100000, married: true }).tax, 2 * deTariff(50000));
  let last = 0;
  for (let g = 8000; g < 200000; g += 500) for (const c of [1]) { const n = dePay({ gross: g, taxClass: c }).net; if (g > 25000) assert.ok(n > last, `net falls at ${g}`); last = n; }
});

test('Germany: buying costs, mortgage, capital gains', () => {
  assert.equal(deBuying({ price: 400000, state: 'BY', notaryPct: 2, agentPct: 0 }).costs, 22000);
  const m = deMortgage({}); assert.equal(m.payment, 1475); near(m.left, 226762, 1);
  assert.equal(deMortgage({ repayPct: 0 }).years, null);
  assert.equal(deCapitalGains({}).total, 1055);
  assert.equal(deCapitalGains({ fund: 'equity' }).taxable, 2500);
  near(deCapitalGains({ gain: 5000, church: 9 }).tax, 4000 / 4.09, 0.01);
});

test('Germany pages: unique, no broken numbers', () => {
  const p = buildGermanyPages();
  assert.equal(p.length, 11 + DE_AMOUNTS.length);
  assert.equal(new Set(p.map((x) => x.path)).size, p.length); assert.equal(new Set(p.map((x) => x.title)).size, p.length);
  for (const x of p) { assert.ok(!/NaN|undefined|Infinity/.test(x.body + x.description + x.calc + x.lead + JSON.stringify(x.faq)), x.path); assert.ok(x.title.length <= 72 && x.description.length <= 175, `${x.path} ${x.title.length} ${x.description.length}`); }
});
