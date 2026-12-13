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

import { calculateSelfEmployment, statePayrollTaxes } from '../src/engine.js';

const st = (state, wages, extra = {}) => stateIncomeTax({ state, year: 2026, status: 'single', wages, ...extra }).tax;

test('New states 2026: hand-checked $60k single', () => {
  near(st('california', 60000), 1056.74 + (60000 - 5900 - 42861) * 0.06 - 158); // FTB Schedule X, minus $158 credit
  near(st('north-carolina', 60000), (60000 - 12750) * 0.0399);
  near(st('georgia', 60000), (60000 - 15000) * 0.0499);
  near(st('michigan', 60000), (60000 - 5900) * 0.0425);
  near(st('indiana', 60000, { children: 1 }), (60000 - 1000 - 1000 - 1500) * 0.0295);
  near(st('virginia', 60000), 60 + 60 + 600 + (60000 - 8750 - 930 - 17000) * 0.0575);
  near(st('arizona', 60000, { children: 1 }), (60000 - 16100) * 0.025 - 125);
  near(st('pennsylvania', 60000), 60000 * 0.0307);
});

test('California Mental Health Services Tax over $1M', () => {
  const below = st('california', 1005900); // taxable exactly 1,000,000
  const above = st('california', 1105900); // +100k taxable
  near(above - below, 100000 * (0.123 + 0.01));
});

test('State payroll premiums: CA SDI, WA Paid Leave cap + WA Cares, PA UC', () => {
  near(statePayrollTaxes({ state: 'california', year: 2026, wages: 60000 }).total, 780);
  near(statePayrollTaxes({ state: 'california', year: 2027, wages: 60000 }).total, 840);
  near(statePayrollTaxes({ state: 'washington', year: 2026, wages: 60000 }).total, 60000 * 0.0113 * 0.7143 + 348);
  near(statePayrollTaxes({ state: 'washington', year: 2026, wages: 300000 }).total, 184500 * 0.0113 * 0.7143 + 300000 * 0.0058);
  near(statePayrollTaxes({ state: 'pennsylvania', year: 2026, wages: 60000 }).total, 42);
});

test('Pennsylvania taxes 401(k) deferrals', () => {
  const r = calculatePaycheck({ year: 2026, state: 'pennsylvania', status: 'single', frequency: 'annual', mode: 'salary', salary: 60000, pretax401kPct: 10 });
  near(r.annual.state, 60000 * 0.0307);
  const nc = calculatePaycheck({ year: 2026, state: 'north-carolina', status: 'single', frequency: 'annual', mode: 'salary', salary: 60000, pretax401kPct: 10 });
  near(nc.annual.state, (54000 - 12750) * 0.0399);
});

test('2027 scheduled state rate cuts', () => {
  near(stateIncomeTax({ state: 'north-carolina', year: 2027, status: 'single', wages: 60000 }).tax, (60000 - 12750) * 0.0349);
  near(stateIncomeTax({ state: 'indiana', year: 2027, status: 'single', wages: 60000 }).tax, 59000 * 0.029);
});

test('Self-employment: $60k net, single, Texas, 2026', () => {
  const r = calculateSelfEmployment({ year: 2026, status: 'single', state: 'texas', net: 60000 });
  near(r.seTax, 60000 * 0.9235 * 0.153);
  near(r.qbi, 0.2 * (60000 - r.halfSE - 16100), 0.02);
  near(r.federal, 1240 + (60000 - r.halfSE - r.qbi - 16100 - 12400) * 0.12, 0.02);
  near(r.total, r.seTax + r.federal, 0.02);
  // W-2 wages above the wage base: no Social Security part of SE tax
  near(calculateSelfEmployment({ year: 2026, net: 50000, w2Wages: 200000 }).seSocialSecurity, 0);
});

test('Batch 3 states 2026: hand-checked $60k single', () => {
  near(st('colorado', 60000), 43900 * 0.044);
  near(st('idaho', 60000), (43900 - 4811) * 0.053);
  near(st('iowa', 60000), 43900 * 0.038 - 40);
  near(st('kansas', 60000), 23000 * 0.052 + (60000 - 3605 - 9160 - 23000) * 0.0558);
  near(st('kentucky', 60000), (60000 - 3360) * 0.035);
  near(st('louisiana', 60000), (60000 - 12875) * 0.03);
  near(st('mississippi', 60000), (60000 - 2300 - 6000 - 10000) * 0.04);
  near(st('missouri', 60000), 262.86 + (43900 - 9436) * 0.047);
  near(st('montana', 60000), 43900 * 0.047);
  near(st('nebraska', 60000), 825.71 + (60000 - 8850 - 24760) * 0.0455 - 176, 0.01);
  near(st('new-mexico', 60000), 82.5 + 352 + 731 + (43900 - 33500) * 0.047);
  near(st('north-dakota', 60000), 0);
  near(st('north-dakota', 100000), (83900 - 48475) * 0.0195);
  near(st('oklahoma', 60000), 28.75 + 80.5 + (60000 - 6350 - 1000 - 7200) * 0.045);
  near(st('utah', 60000), 60000 * 0.0445 - (0.06 * 16100 - 0.013 * (60000 - 18213)));
  near(st('west-virginia', 60000), 211 + 421.5 + 474 + (58000 - 40000) * 0.0422);
});

test('Batch 3 special rules', () => {
  // Missouri DOR worked example: $35,000, married filing combined with working spouse uses the single deduction.
  near(st('missouri', 35000), 707.81, 0.2);
  // New Mexico: $4,000 deduction for each dependent after the first.
  near(st('new-mexico', 60000, { children: 3 }) , st('new-mexico', 52000), 0.01);
  // Alaska UI capped at $54,200; Colorado FAMLI employee half.
  near(statePayrollTaxes({ state: 'alaska', year: 2026, wages: 60000 }).total, 271);
  near(statePayrollTaxes({ state: 'colorado', year: 2026, wages: 60000 }).total, 264);
  // Utah credit fully phased out at high income.
  near(st('utah', 200000), 200000 * 0.0445);
});
