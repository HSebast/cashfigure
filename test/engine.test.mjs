import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePaycheck, calculateBonus, federalIncomeTax, stateIncomeTax, salaryToHourly, defaultYear } from '../src/engine.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('Texas $60k single 2026: hand-checked federal + FICA', () => {
  const r = calculatePaycheck({ year: 2026, state: 'texas', status: 'single', frequency: 'biweekly', mode: 'salary', salary: 60000 });
  // taxable 60,000 - 16,100 = 43,900 -> 1,240 + 31,500 * 12% = 5,020
  near(r.annual.federal, 5020);
  near(r.annual.socialSecurity, 3720);
  near(r.annual.medicare, 870);
  near(r.annual.state, 0);
  near(r.annual.net, 50390);
  near(r.perCheck.net, 50390 / 26);
});

test('2027 brackets and standard deduction', () => {
  // taxable 60,000 - 16,600 = 43,400 -> 1,280 + 30,600 * 12% = 4,952
  near(federalIncomeTax({ year: 2027, status: 'single', wages: 60000 }).tax, 4952);
  // MFJ $120k: taxable 86,800 -> 2,560 + 61,200*12% = 9,904
  near(federalIncomeTax({ year: 2027, status: 'mfj', wages: 120000 }).tax, 9904);
});

test('Ohio 2026: $332 + 2.75% over $26,050 after exemption', () => {
  // $60k -> exemption $2,150 -> taxable 57,850 -> 332 + 31,800 * 2.75% = 1,206.50
  near(stateIncomeTax({ state: 'ohio', year: 2026, status: 'single', wages: 60000, exemptions: 1 }).tax, 1206.5);
  near(stateIncomeTax({ state: 'ohio', year: 2026, status: 'single', wages: 25000, exemptions: 1 }).tax, 0);
});

test('Illinois 2026: 4.95% after $2,925 exemption, none above $250k', () => {
  near(stateIncomeTax({ state: 'illinois', year: 2026, status: 'single', wages: 60000, exemptions: 1 }).tax, (60000 - 2925) * 0.0495);
  near(stateIncomeTax({ state: 'illinois', year: 2026, status: 'single', wages: 300000, exemptions: 1 }).tax, 300000 * 0.0495);
});

test('Child tax credit reduces federal tax', () => {
  near(federalIncomeTax({ year: 2026, status: 'single', wages: 60000, children: 2 }).tax, 620);
});

test('401(k) lowers income tax but not FICA', () => {
  const r = calculatePaycheck({ year: 2026, state: 'texas', status: 'single', frequency: 'annual', mode: 'salary', salary: 60000, pretax401kPct: 10 });
  near(r.annual.retirement, 6000);
  near(r.annual.socialSecurity, 3720);
  near(r.annual.federal, 1240 + (60000 - 6000 - 16100 - 12400) * 0.12);
});

test('Social Security stops at the wage base', () => {
  const r = calculatePaycheck({ year: 2026, state: 'florida', status: 'single', frequency: 'annual', mode: 'salary', salary: 300000 });
  near(r.annual.socialSecurity, 184500 * 0.062);
  near(r.annual.medicare, 300000 * 0.0145 + 100000 * 0.009);
});

test('No tax on overtime deduction: $20/h, 10 OT hours/week', () => {
  const r = calculatePaycheck({ year: 2026, state: 'texas', status: 'single', frequency: 'weekly', mode: 'hourly', rate: 20, hoursPerWeek: 40, overtimeHours: 10 });
  near(r.annual.gross, 57200);
  near(r.overtimeDeduction, 5200);
  near(r.annual.federal, 4060);
  const off = calculatePaycheck({ year: 2026, state: 'texas', status: 'single', frequency: 'weekly', mode: 'hourly', rate: 20, hoursPerWeek: 40, overtimeHours: 10, applyOvertimeDeduction: false });
  near(off.annual.federal, 4684);
});

test('Bonus: 22% federal + FICA', () => {
  const b = calculateBonus({ year: 2026, state: 'texas', bonus: 5000, ytdWages: 50000 });
  near(b.net, 3517.5);
  near(calculateBonus({ year: 2026, state: 'illinois', bonus: 5000, ytdWages: 50000 }).state, 247.5);
});

test('Converters and default year', () => {
  near(salaryToHourly(62400), 30);
  assert.equal(defaultYear(new Date('2026-12-12')), 2026);
  assert.equal(defaultYear(new Date('2027-01-02')), 2027);
  assert.equal(defaultYear(new Date('2030-01-02')), 2027);
});
