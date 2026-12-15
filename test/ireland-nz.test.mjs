import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateIePay, ieIncomeTax, usc, prsi, ieStampDuty, ieMortgage } from '../src/ireland.js';
import { calculateNzPay, nzIncomeTax, accLevy, ietc, nzStudentLoan, kiwisaver, nzMortgage } from '../src/nz.js';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('Ireland income tax 2026 and 2027 (Budget 2027)', () => {
  near(ieIncomeTax(50000, { year: 2027 }), 6450); // 20% of 46,500 + 40% of 3,500 - 4,250 credits
  near(ieIncomeTax(50000, { year: 2026 }), 7200); // 20% of 44,000 + 40% of 6,000 - 4,000
  near(ieIncomeTax(18000, { year: 2027 }), 0);
  // Married, one income: band 55,500 and double personal credit.
  near(ieIncomeTax(60000, { status: 'married', year: 2027 }), 55500 * 0.2 + 4500 * 0.4 - 2125 * 3);
  // Rent credit and single parent.
  near(ieIncomeTax(50000, { rent: true, year: 2027 }), 6450 - 1150);
  near(ieIncomeTax(50000, { status: 'singleParent', year: 2027 }), 50000 * 0.2 - 2125 * 2 - 1900);
});

test('Ireland USC and PRSI', () => {
  near(usc(13000, 2027), 0);
  near(usc(50000, 2027), 60.06 + 18288 * 0.02 + 19700 * 0.03);
  near(usc(50000, 2026), 60.06 + 16688 * 0.02 + 21300 * 0.03);
  near(usc(100000, 2027), 60.06 + 365.76 + 39744 * 0.03 + 29956 * 0.08);
  near(prsi(18000, 2027), 0); // under €352 a week
  near(prsi(20800, 2027), (400 * 0.043875 - 4) * 52); // €400 a week, PRSI credit of €4
  near(prsi(50000, 2027), 50000 * 0.043875);
});

test('Ireland take-home pay', () => {
  const r = calculateIePay({ salary: 50000, frequency: 'monthly', year: 2027 });
  near(r.annual.net, 50000 - 6450 - 1016.82 - 2193.75);
  near(r.perCheck.net, r.annual.net / 12, 0.01);
  const p = calculateIePay({ salary: 50000, pensionPct: 10, frequency: 'annual', year: 2027 });
  near(p.annual.tax, 45000 * 0.2 - 4250); // pension relieved for income tax
  near(p.annual.usc, r.annual.usc); // but not for USC
});

test('Ireland stamp duty and mortgage', () => {
  near(ieStampDuty(400000), 4000);
  near(ieStampDuty(1200000), 14000);
  near(ieStampDuty(2000000), 50000);
  const m = ieMortgage({ price: 400000, depositPct: 10, ratePct: 3.6, years: 30, income: 80000 });
  near(m.loan, 360000);
  near(m.payment, 1636.7, 1);
  near(m.maxLoan, 320000);
});

test('New Zealand PAYE, ACC, IETC and student loan (2026/27)', () => {
  near(nzIncomeTax(70000), 1638 + 6632.5 + 4950);
  near(nzIncomeTax(200000), 1638 + 6632.5 + 7380 + 33627 + 7800);
  near(accLevy(70000), 1225);
  near(accLevy(200000), 156641 * 0.0175);
  near(ietc(50000), 520);
  near(ietc(68000), 260);
  near(ietc(70000), 0);
  near(ietc(20000), 0);
  near(nzStudentLoan(50000), 3104.64);
});

test('New Zealand take-home pay', () => {
  const r = calculateNzPay({ salary: 70000, frequency: 'fortnightly' });
  near(r.annual.net, 70000 - 13220.5 - 1225 - 2450);
  near(r.employer.net, 2450 * 0.7); // ESCT 30%
  const n = calculateNzPay({ salary: 50000, kiwisaverPct: 0, studentLoan: true, ietcEligible: true, frequency: 'annual' });
  near(n.annual.tax, nzIncomeTax(50000) - 520);
  near(n.annual.studentLoan, 3104.64);
  near(n.employer.gross, 0);
  const h = calculateNzPay({ mode: 'hourly', rate: 25, hoursPerWeek: 40, frequency: 'weekly' });
  near(h.annual.gross, 52000);
});

test('KiwiSaver and NZ mortgage', () => {
  const k = kiwisaver({ age: 64, retireAge: 65, balance: 0, salary: 50000, employeePct: 3.5, employerPct: 3.5, returnPct: 0 });
  near(k.contributed, 1750);
  near(k.government, 260.72);
  near(k.employer, 1750 * (1 - 0.175));
  near(k.balance, 1750 + 260.72 + 1443.75);
  const rich = kiwisaver({ age: 40, retireAge: 41, salary: 200000, returnPct: 0 });
  near(rich.government, 0);
  const m = nzMortgage({ price: 500000, depositPct: 0, ratePct: 6, years: 30, frequency: 'monthly' });
  near(m.payment, 2997.75, 0.01);
  const f = nzMortgage({ price: 500000, depositPct: 0, ratePct: 6, years: 30, frequency: 'fortnightly' });
  assert.ok(f.payment < m.payment / 2 + 5 && f.totalInterest < m.totalInterest);
});
