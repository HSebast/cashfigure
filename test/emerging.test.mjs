import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inIncomeTax, inSalary, zaIncomeTax, zaPay, sgIncomeTax, sgPay, sgCarLoan } from '../src/emerging.js';

test('India new regime: zero tax up to ₹12.75 lakh salary, slabs and cess above', () => {
  assert.equal(inIncomeTax({ income: 1275000 }).total, 0);
  assert.equal(inIncomeTax({ income: 1500000 }).total, 97500);
  // Marginal relief just above ₹12 lakh taxable: tax limited to the income above the limit (plus cess).
  assert.equal(inIncomeTax({ income: 1285000 }).total, Math.round(10000 * 1.04));
  // Surcharge marginal relief at ₹50 lakh.
  assert.equal(inIncomeTax({ income: 5100000 }).surcharge, 17500);
});

test('India old regime with 80C', () => {
  const t = inIncomeTax({ income: 1500000, regime: 'old', c80: 150000 });
  assert.equal(t.taxable, 1300000);
  assert.equal(t.total, Math.round((12500 + 100000 + 300000 * 0.3) * 1.04));
});

test('India in-hand salary from CTC', () => {
  const r = inSalary({ ctc: 1200000 });
  assert.equal(r.annual.pf, 21600);
  assert.equal(r.annual.tax, 0);
  assert.equal(r.annual.net, 1200000 - 21600 - 21600 - 2500);
});

test('South Africa 2026/27 tax and take-home', () => {
  assert.equal(zaIncomeTax({ income: 99000 }).total, 0);
  assert.equal(zaIncomeTax({ income: 420000 }).total, 73617);
  const p = zaPay({ monthly: 30000 });
  assert.equal(p.perCheck.tax, 4681);
  assert.equal(p.perCheck.uif, 177.12);
  assert.ok(zaIncomeTax({ income: 420000, medicalMembers: 2 }).total < 73617);
});

test('Singapore CPF and resident tax', () => {
  const r = sgPay({ monthly: 6000, bonusMonths: 1 });
  assert.equal(r.annual.cpf, 15600);
  assert.equal(r.annual.tax, 2048);
  assert.equal(r.monthlyAfterCpf, 4800);
  // CPF stops at the $8,000 ordinary wage ceiling.
  assert.equal(sgPay({ monthly: 12000 }).cpf.monthlyEmployee, 1600);
  assert.equal(sgIncomeTax({ income: 20000 }).total, 0);
  const car = sgCarLoan({ price: 100000, downPct: 0, ratePct: 2.78, years: 7 });
  assert.equal(car.interest, 19460);
  assert.ok(car.eir > 5 && car.eir < 5.4);
});
