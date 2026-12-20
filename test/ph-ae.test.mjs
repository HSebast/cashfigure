import test from 'node:test';
import assert from 'node:assert/strict';
import { phSss, phPhilhealth, phPagibig, phPay, phTax, phSelfEmployed, ph13th, phOvertime, phSeparation, phRetirement, flatLoan, aeGratuity, aeMortgage, aeTransferCosts, aeCorporateTax, aeOvertime, aeLeave, zakat, aePersonalLoan } from '../src/ph-ae.js';
import { buildPhAePages } from '../src/content/ph-ae.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('Philippines: SSS, PhilHealth, Pag-IBIG 2026', () => {
  assert.deepEqual([phSss(4000).msc, phSss(5249).msc, phSss(5250).msc, phSss(30000).msc, phSss(80000).msc], [5000, 5000, 5500, 30000, 35000]);
  assert.equal(phSss(35000).ee, 1750); assert.equal(phSss(35000).er, 3500); assert.equal(phSss(35000).ec, 30); assert.equal(phSss(10000).ec, 10);
  assert.equal(phPhilhealth(25000).ee, 625); assert.equal(phPhilhealth(5000).total, 500); assert.equal(phPhilhealth(200000).ee, 2500);
  assert.equal(phPagibig(25000).ee, 200); assert.equal(phPagibig(1500).ee, 15); assert.equal(phPagibig(1500).er, 30);
});

test('Philippines: TRAIN tax table and take-home pay', () => {
  assert.equal(phTax(250000), 0); assert.equal(phTax(400000), 22500); assert.equal(phTax(600000), 62500);
  assert.equal(phTax(2000000), 402500); assert.equal(phTax(8000000), 2202500);
  const r = phPay({ monthly: 30000 });
  assert.equal(r.contributions.employee, 2450); // 1,500 + 750 + 200
  near(r.monthlyTax, 1007.5); // 15% × (27,550 × 12 − 250,000) / 12
  near(r.monthlyNet, 26542.5);
  assert.equal(r.bonusTax, 0); // 13th month under ₱90,000
  assert.ok(phPay({ monthly: 100000 }).bonusTax > 0);
});

test('Philippines: 8%, 13th month, overtime, separation, retirement', () => {
  const s = phSelfEmployed({ sales: 1000000, expenses: 300000 });
  assert.equal(s.eight, 60000); assert.equal(s.best, 'eight');
  assert.equal(ph13th({ monthly: 25000, months: 6 }).pay, 12500);
  assert.equal(ph13th({ monthly: 100000 }).taxable, 10000);
  const o = phOvertime({ daily: 800, day: 'regular', hours: 8, otHours: 1 });
  assert.equal(o.regular, 1600); assert.equal(o.ot, 260);
  assert.equal(phSeparation({ monthly: 30000, years: 5, months: 6 }).pay, 180000);
  assert.equal(phSeparation({ monthly: 30000, years: 0, cause: 'closure' }).pay, 30000);
  near(phRetirement({ monthly: 26000, years: 10 }).pay, 225000);
  const f = flatLoan({ principal: 800000, flatPct: 6, months: 60 });
  near(f.payment, 17333.33); assert.ok(f.apr > 10 && f.apr < 12);
});

test('UAE: gratuity, mortgage costs, corporate tax, overtime, leave, zakat', () => {
  assert.equal(aeGratuity({ basic: 8000, years: 4 }).gratuity, 22400);
  assert.equal(aeGratuity({ basic: 12000, years: 8 }).gratuity, 78000);
  assert.equal(aeGratuity({ basic: 10000, years: 0, months: 11 }).gratuity, 0);
  assert.equal(aeGratuity({ basic: 10000, years: 40 }).gratuity, 240000);
  const c = aeTransferCosts({ price: 2000000 });
  assert.equal(c.transfer, 80000); assert.equal(c.trustee, 4200); assert.equal(c.agentFee, 42000);
  const m = aeMortgage({ price: 2000000, downPct: 15 });
  assert.equal(m.ltvOk, false); assert.equal(m.minDown, 400000);
  assert.equal(aeMortgage({ price: 6000000, buyer: 'national', downPct: 25 }).ltvOk, true);
  assert.equal(aeCorporateTax({ revenue: 5000000, profit: 1000000 }).tax, 56250);
  assert.equal(aeCorporateTax({ revenue: 2000000, profit: 1000000 }).tax, 0);
  assert.equal(aeOvertime({ basic: 6000, hours: 10 }).total, 312.5);
  assert.equal(aeLeave({ basic: 8000, housing: 3000, days: 30 }).leavePay, 11000);
  assert.equal(zakat({ cash: 100000, goldPrice: 500 }).due, 2500);
  assert.equal(zakat({ cash: 40000, goldPrice: 500 }).due, 0);
  assert.equal(aePersonalLoan({ amount: 100000, salary: 3000 }).dbrOk, false);
});

test('Philippines and UAE pages: unique paths, titles and an H1 per page', () => {
  const P = buildPhAePages();
  const all = [...P.ph, ...P.ae];
  assert.equal(new Set(all.map((p) => p.path)).size, all.length);
  assert.equal(new Set(all.map((p) => p.title)).size, all.length);
  for (const p of all) { assert.ok(p.h1 && p.calc && p.description.length > 50, p.path); assert.ok(!/NaN|undefined|Infinity/.test(p.body + p.description + p.calc), p.path); }
  assert.equal(P.ae.length, 12); assert.equal(P.ph.length, 16 + 13);
});
