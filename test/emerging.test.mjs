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

test('Netherlands 2026 box 1, credits and net salary', async () => {
  const { nlIncomeTax, nlAk, nlAhk, nlPay, nlRuling, nlBox2, nlBox3 } = await import('../src/emerging.js');
  // Labour credit peaks at 5,685 at €45,592 and the general credit is zero at €78,426.
  assert.equal(Math.round(nlAk(45592)), 5685);
  assert.equal(Math.round(nlAk(11965)), 996);
  assert.equal(Math.round(nlAk(25845)), 5300);
  assert.equal(Math.round(nlAhk(78426)), 0);
  assert.equal(nlAhk(20000), 3115);
  // €60,000: 38,883 × 35.75% + 21,117 × 37.56% − credits.
  const t = nlIncomeTax({ income: 60000 });
  assert.equal(Math.round(t.bracketTax), Math.round(38883 * 0.3575 + 21117 * 0.3756));
  assert.equal(t.total, 15906);
  assert.equal(nlIncomeTax({ income: 0 }).total, 0);
  // Mortgage interest relief is capped at 37.56% in the top bracket.
  const noDed = nlIncomeTax({ income: 100000 }).total, ded = nlIncomeTax({ income: 100000, mortgageInterest: 10000 }).total;
  assert.ok(Math.abs((noDed - ded) - 10000 * 0.3756) < 400); // small change from the labour credit moving
  const p = nlPay({ gross: 60000 });
  assert.equal(p.annual.net, 60000 - p.annual.tax);
});

test('Netherlands 30% ruling: allowance, salary norm and cap', async () => {
  const { nlRuling, nlPay } = await import('../src/emerging.js');
  assert.equal(nlRuling({ gross: 100000 }).allowance, 30000);
  assert.equal(nlRuling({ gross: 100000, pct: 27 }).allowance, 27000);
  assert.equal(nlRuling({ gross: 40000 }).allowance, 0);              // below the norm
  assert.equal(nlRuling({ gross: 60000 }).allowance, 60000 - 48013);   // limited by the salary norm
  assert.equal(nlRuling({ gross: 500000 }).allowance, 78600);          // salary cap 262,000 × 30%
  assert.ok(nlPay({ gross: 100000, ruling: '30' }).annual.net > nlPay({ gross: 100000 }).annual.net);
});

test('Netherlands Box 2 and Box 3', async () => {
  const { nlBox2, nlBox3 } = await import('../src/emerging.js');
  assert.equal(nlBox2({ income: 68843 }).total, Math.round(68843 * 0.245 * 100) / 100);
  assert.equal(nlBox2({ income: 100000 }).total, Math.round((68843 * 0.245 + 31157 * 0.31) * 100) / 100);
  assert.equal(nlBox2({ income: 100000, partner: true }).total, 24500);
  assert.equal(nlBox3({ savings: 59357 }).total, 0);
  // €150,000 savings and investments: deemed return 100,000×1.28% + 50,000×6% = 4,280 on a base of 150,000.
  const b = nlBox3({ savings: 100000, other: 50000 });
  assert.equal(b.deemed, 4280);
  assert.equal(b.total, Math.round(4280 * (150000 - 59357) / 150000 * 0.36 * 100) / 100);
});
