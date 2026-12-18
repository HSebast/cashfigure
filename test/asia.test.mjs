import test from 'node:test';
import assert from 'node:assert/strict';
import { sgCpfContribution, sgStampDuty, sgTdsr, sgHdbLoan, sgSrs, sip, lumpsum, ppf, fd, rd, inGst, hra, gratuity, epf, nps, ssy } from '../src/asia.js';
import { buildAsiaPages, ASIA_LINKS } from '../src/content/asia.js';
import { EM_REGIONS } from '../src/content/emerging.js';

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('CPF 2027: $6,000 at 30 is $1,200 + $1,020; ceilings and senior rates (CPF Board)', () => {
  const r = sgCpfContribution({ monthly: 6000, age: 30 });
  assert.equal(r.monthly.employee, 1200);
  assert.equal(r.monthly.employer, 1020);
  near(r.monthly.oa + r.monthly.sa + r.monthly.ma, 2220, 0.01);
  near(r.monthly.oa, 2220 * 0.6217, 0.02);
  // OW ceiling $8,000: 37% of $8,000 = $2,960.
  assert.equal(sgCpfContribution({ monthly: 12000, age: 30 }).monthly.total, 2960);
  // AW ceiling: 102,000 - 96,000 = 6,000 of bonus attracts CPF.
  assert.equal(sgCpfContribution({ monthly: 8000, bonus: 20000, age: 30 }).aw, 6000);
  // Above 55 to 60: 35.5% in 2027, 34% in 2026.
  assert.equal(sgCpfContribution({ monthly: 5000, age: 58, year: 2027 }).monthly.total, 1775);
  assert.equal(sgCpfContribution({ monthly: 5000, age: 58, year: 2026 }).monthly.total, 1700);
  assert.equal(sgCpfContribution({ monthly: 5000, age: 62, year: 2027 }).monthly.total, 1300);
  // Employee share rounded down: 20% of 3,333 = 666.6 -> 666; total 37% = 1,233.21 -> 1,233.
  const odd = sgCpfContribution({ monthly: 3333, age: 30 });
  assert.equal(odd.monthly.employee, 666);
  assert.equal(odd.monthly.employer, 567);
});

test('Stamp duty: BSD bands and ABSD (IRAS)', () => {
  assert.equal(sgStampDuty({ price: 1000000 }).bsd, 24600); // 1,800 + 3,600 + 19,200
  assert.equal(sgStampDuty({ price: 1500000 }).bsd, 44600);
  assert.equal(sgStampDuty({ price: 3500000 }).bsd, 24600 + 20000 + 75000 + 30000);
  assert.equal(sgStampDuty({ price: 1000000, count: 2 }).absd, 200000);
  assert.equal(sgStampDuty({ price: 1000000, buyer: 'pr' }).absd, 50000);
  assert.equal(sgStampDuty({ price: 1000000, buyer: 'foreigner' }).absd, 600000);
  assert.equal(sgStampDuty({ price: 1000000, buyer: 'citizen', count: 3 }).absdRate, 0.3);
});

test('TDSR and MSR (MAS, HDB)', () => {
  const p = sgTdsr({ income: 10000 });
  assert.equal(p.maxPayment, 5500);
  assert.equal(p.stress, 4);
  near(p.maxLoan, 1152036, 1); // PV of 5,500 a month, 360 months at 4%
  const h = sgTdsr({ income: 8000, type: 'hdb-bank' });
  assert.equal(h.maxPayment, 2400);
  assert.equal(h.limitedBy, 'MSR');
  assert.equal(sgTdsr({ income: 8000, type: 'hdb-hdb', rate: 2.6 }).stress, 3);
  assert.equal(sgTdsr({ income: 5000, debts: 3000 }).maxPayment, 0);
});

test('HDB loan: 75% of $500,000 at 2.6% over 25 years', () => {
  const r = sgHdbLoan({});
  assert.equal(r.loan, 375000);
  near(r.payment, 1701.26, 0.01);
  assert.equal(r.incomeNeeded, 5671);
  assert.equal(sgHdbLoan({ ltv: 90 }).loan, 375000); // capped at 75%
});

test('SRS: $15,300 at $120,000 with $19,200 CPF relief saves $1,759.50 (11.5% band)', () => {
  const r = sgSrs({});
  assert.equal(r.taxBefore, 5627);
  assert.equal(r.saving, 1759.5);
  assert.equal(sgSrs({ contribution: 20000 }).used, 15300);
  assert.equal(sgSrs({ residency: 'foreigner', contribution: 40000 }).used, 35700);
});

test('SIP and lumpsum match the standard formulas', () => {
  near(sip({}).value, 2323390.76, 0.5); // 10,000 × [(1.01^120 − 1)/0.01] × 1.01
  assert.equal(sip({}).invested, 1200000);
  assert.ok(sip({ stepUp: 10 }).value > sip({}).value);
  near(lumpsum({}).value, 310584.82, 0.01);
});

test('PPF ₹1.5 lakh × 15 years at 7.1%, SSY at 8.2%', () => {
  near(ppf({}).value, 4068209, 1);
  assert.equal(ppf({ yearly: 200000 }).deposit, 150000);
  const s = ssy({});
  near(s.value, 7182119, 1);
  assert.equal(s.invested, 2250000);
  assert.equal(s.maturityYear, 2047);
});

test('FD and RD compound quarterly', () => {
  near(fd({ amount: 100000, rate: 7, months: 12 }).value, 107185.9, 0.01);
  assert.equal(fd({ amount: 1000000, rate: 7, months: 12 }).tds, true);
  assert.equal(fd({ amount: 1000000, rate: 7, months: 12, senior: true }).tds, false);
  near(rd({ monthly: 5000, rate: 7, months: 12 }).value, 62310.66, 0.01);
});

test('GST split and removal', () => {
  const a = inGst({ amount: 1000, rate: 18 });
  assert.deepEqual([a.tax, a.cgst, a.sgst, a.gross], [180, 90, 90, 1180]);
  assert.equal(inGst({ amount: 1180, rate: 18, mode: 'remove' }).net, 1000);
});

test('HRA: least of the three limits, 8 metro cities at 50%', () => {
  const r = hra({ basic: 50000, hraReceived: 25000, rent: 30000, metro: true });
  assert.equal(r.annual.exempt, 300000); // rent − 10% = 25,000 = HRA; 50% = 25,000
  const n = hra({ basic: 50000, hraReceived: 25000, rent: 30000, metro: false });
  assert.equal(n.annual.exempt, 240000); // 40% of 50,000 = 20,000
  assert.equal(n.annual.taxable, 60000);
});

test('Gratuity: 15/26 rule, 6-month rounding, ₹20 lakh tax-free', () => {
  assert.equal(gratuity({ salary: 50000, years: 10 }).amount, 288462);
  assert.equal(gratuity({ salary: 26000, years: 10, months: 7 }).counted, 11);
  assert.equal(gratuity({ salary: 26000, years: 10, months: 6 }).counted, 10);
  assert.equal(gratuity({ salary: 50000, years: 4 }).amount, 0);
  assert.ok(gratuity({ salary: 50000, years: 2, fixedTerm: true }).amount > 0);
  const big = gratuity({ salary: 500000, years: 30 });
  assert.equal(big.taxFree, 2000000);
  assert.equal(gratuity({ salary: 30000, years: 10, covered: false }).amount, 150000);
});

test('EPF: employer share split into EPS (₹1,250 max) and EPF', () => {
  const r = epf({ basic: 30000 });
  assert.deepEqual(r.monthly, { employee: 3600, employer: 2350, eps: 1250 });
  assert.deepEqual(epf({ basic: 10000 }).monthly, { employee: 1200, employer: 367, eps: 833 });
  assert.ok(r.value > r.employeeTotal + r.employerTotal);
});

test('NPS: at least 20% annuity, full withdrawal at ₹8 lakh or less', () => {
  const r = nps({ annuityPct: 10 });
  assert.equal(r.annuityPct, 20);
  assert.equal(r.raisedToMin, true);
  const small = nps({ monthly: 1000, age: 55, annuityPct: 0 });
  assert.equal(small.full, true);
  assert.equal(small.lumpSum, small.corpus);
  near(nps({}).pension, nps({}).annuity * 0.06 / 12, 0.01);
});

test('Asia pages: one per calculator, linked from the country menus', () => {
  const p = buildAsiaPages();
  assert.equal(p.sg.length, 6);
  assert.equal(p.in.length, 11);
  for (const pg of [...p.sg, ...p.in]) {
    assert.match(pg.title, /calculator/i);
    assert.ok(pg.description.length > 80 && pg.description.length < 330, pg.path);
    assert.ok(!/NaN|undefined/.test(pg.calc + pg.body + pg.description), pg.path);
  }
  for (const [, h] of ASIA_LINKS.sg) assert.ok(EM_REGIONS.sg.links.some(([, x]) => x === h));
  for (const [, h] of ASIA_LINKS.in) assert.ok(EM_REGIONS.in.links.some(([, x]) => x === h));
});
