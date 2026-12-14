import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCanadaPaycheck, pensionContributions, federalBpa, ontarioHealthPremium, provincialTax } from '../src/canada.js';
import { CA_FEDERAL, PROVINCE_LIST } from '../src/data/canada.js';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const F = CA_FEDERAL[2027];

test('CPP 2027: maximums match CRA T4127 Table 8.3 / 8.6', () => {
  const max = pensionContributions(200000, F.cpp);
  near(max.first, 4209.0);
  near(max.second, 428.0);
  near(max.base, 3477.0); // base CPP maximum (4.75%)
  const qpp = pensionContributions(200000, F.qpp);
  near(qpp.first, 4611.6);
  near(qpp.base, 3879.6);
});

test('EI and QPIP 2027 maximums', () => {
  const on = calculateCanadaPaycheck({ year: 2027, province: 'ontario', mode: 'salary', salary: 150000 });
  near(on.annual.ei, 1161.12);
  const qc = calculateCanadaPaycheck({ year: 2027, province: 'quebec', mode: 'salary', salary: 150000 });
  near(qc.annual.ei, 913.32);
  near(qc.annual.qpip, 455.8);
});

test('Federal basic personal amount phase-out', () => {
  near(federalBpa(100000, F), 16879);
  near(federalBpa(186157 + 79046 / 2, F), 16879 - 1665 / 2);
  near(federalBpa(300000, F), 15214);
});

test('Ontario Health Premium steps', () => {
  near(ontarioHealthPremium(20000), 0);
  near(ontarioHealthPremium(22000), 120);
  near(ontarioHealthPremium(30000), 300);
  near(ontarioHealthPremium(60000), 600);
  near(ontarioHealthPremium(100000), 750);
  near(ontarioHealthPremium(250000), 900);
});

test('Ontario $60,000 salary 2027: hand-worked', () => {
  const r = calculateCanadaPaycheck({ year: 2027, province: 'ontario', frequency: 'biweekly', mode: 'salary', salary: 60000 });
  // CPP: (60,000 - 3,500) x 5.75% = 3,248.75; base part 2,683.75, enhanced 565.00 (deductible)
  near(r.annual.cpp, 3248.75);
  // EI: 60,000 x 1.64% = 984
  near(r.annual.ei, 984);
  // Taxable 59,435. Federal: 59,435 x 14% = 8,320.90 - 14% x (16,879 + 1,540 + 2,683.75 + 984) = 5,228.76
  near(r.annual.federal, 5228.76);
  // Ontario: 55,023 x 5.05% + 4,412 x 9.15% = 3,182.36 - 5.05% x (13,261 + 2,683.75 + 984) = 2,327.46
  near(r.annual.provincial, 2327.46);
  near(r.annual.healthPremium, 600);
  near(r.annual.net, 60000 - 5228.76 - 2327.46 - 600 - 3248.75 - 984);
});

test('Ontario surtax applies above $5,940 of basic tax', () => {
  const t = provincialTax('ontario', 2027, { taxable: 150000, netIncome: 150000, employment: 150000, credits: 0, dependants: 0, fedBpa: 16879 });
  // basic = 55,023x5.05% + 55,026x9.15% + 39,951x11.16% - 13,261x5.05% = 2,778.66 + 5,034.88 + 4,458.53 - 669.68
  const basic = 2778.6615 + 5034.879 + 4458.5316 - 669.6805;
  near(t.tax, basic + (basic - 5940) * 0.2 + (basic - 7603) * 0.36, 0.05);
});

test('Ontario tax reduction removes tax at low income', () => {
  const r = calculateCanadaPaycheck({ year: 2027, province: 'ontario', mode: 'salary', salary: 18000 });
  near(r.annual.provincial, 0);
});

test('Alberta $60,000: single 8% bracket', () => {
  const r = calculateCanadaPaycheck({ year: 2027, province: 'alberta', mode: 'salary', salary: 60000 });
  // 59,435 x 8% - 8% x (23,225 + 2,683.75 + 984) = 4,754.80 - 2,151.42 = 2,603.38
  near(r.annual.provincial, 2603.38);
});

test('B.C. tax reduction phases out at 3.56%', () => {
  const low = calculateCanadaPaycheck({ year: 2027, province: 'british-columbia', mode: 'salary', salary: 25000 });
  near(low.annual.provincial, 0);
  const r = calculateCanadaPaycheck({ year: 2027, province: 'british-columbia', mode: 'salary', salary: 60000 });
  // above $44,952 the reduction is gone: 50,363 x 5.6% + 9,072 x 7.7% - 5.6% x (13,216 + 2,683.75 + 984)
  near(r.annual.provincial, 2820.328 + 698.544 - 945.49, 0.05);
});

test('Quebec $60,000: abatement, QPP, QPIP, deduction for workers', () => {
  const r = calculateCanadaPaycheck({ year: 2027, province: 'quebec', mode: 'salary', salary: 60000 });
  // QPP (60,000 - 3,500) x 6.30% = 3,559.50; base 2,994.50; enhanced 565.00
  near(r.annual.cpp, 3559.5);
  near(r.annual.ei, 60000 * 0.0129);
  near(r.annual.qpip, 60000 * 0.0043);
  // Federal: 59,435 x 14% - 14% x (16,879 + 1,540 + 2,994.50 + 774 + 258) = 8,320.90 - 3,142.43 = 5,178.47; x (1 - 16.5%)
  near(r.annual.federal, (8320.9 - 0.14 * (16879 + 1540 + 2994.5 + 774 + 258)) * 0.835);
  // Quebec: taxable 59,435 - 1,495 = 57,940 -> 56,055 x 14% + 1,885 x 19% - 14% x 19,549
  near(r.annual.provincial, 7847.7 + 358.15 - 2736.86);
});

test('Every province produces a sensible take-home for $60,000', () => {
  for (const p of PROVINCE_LIST) {
    const r = calculateCanadaPaycheck({ year: 2027, province: p.slug, mode: 'salary', salary: 60000 });
    assert.ok(r.annual.net > 42000 && r.annual.net < 50000, `${p.name}: ${r.annual.net}`);
  }
});

test('Hourly: rate x hours x 52 plus overtime at 1.5x', () => {
  const r = calculateCanadaPaycheck({ year: 2027, province: 'ontario', mode: 'hourly', rate: 20, hoursPerWeek: 40, overtimeHours: 5, frequency: 'weekly' });
  near(r.annual.gross, 20 * 40 * 52 + 30 * 5 * 52);
});
