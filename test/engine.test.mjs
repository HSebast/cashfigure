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

const stp = (state, wages, extra = {}) => stateIncomeTax({ state, year: 2026, status: 'single', wages, fedTax: 5020, ...extra }).tax;

test('Batch 4 states 2026: hand-checked $60k single (federal tax $5,020)', () => {
  near(stp('alabama', 60000), 10 + 100 + (60000 - 2500 - 1500 - 5020 - 3000) * 0.05);
  near(stp('arkansas', 60000), 112 + 144 + 353.6 + (57530 - 26399) * 0.037 - 29, 0.01);
  near(stp('connecticut', 60000), (200 + 1800 + 10000 * 0.055 + 25) * 0.9);
  near(stp('delaware', 60000), 66 + 195 + 480 + 260 + (56750 - 25000) * 0.0555 - 110);
  near(stp('washington-dc', 60000), 400 + 1800 + 3900 * 0.065);
  near(stp('hawaii', 60000), 134.4 + 153.6 + 264 + 307.2 + 816 + 864 + 2856 * 0.076);
  near(stp('maine', 60000), 27400 * 0.058 + 11600 * 0.0675);
  near(stp('maryland', 60000), 20 + 30 + 40 + (53450 - 3000) * 0.0475);
  near(stp('massachusetts', 60000), (60000 - 4400 - 2000) * 0.05);
  near(stp('minnesota', 60000), 33310 * 0.0535 + (44700 - 33310) * 0.068);
  near(stp('new-jersey', 60000), 280 + 262.5 + 175 + (59000 - 40000) * 0.05525);
  near(stp('new-york', 60000), 331.5 + 140.8 + 113.3 + (52000 - 13900) * 0.054);
  near(stp('oregon', 60000), 4550 * 0.0475 + 6850 * 0.0675 + (52070 - 11400) * 0.0875 - 263);
  near(stp('rhode-island', 60000), (60000 - 11200 - 5250) * 0.0375);
  near(stp('south-carolina', 60000), 597 + (60000 - 15000 * 35 / 55 - 30000) * 0.0521);
  near(stp('vermont', 60000), (60000 - 7850 - 5400) * 0.0335);
  near(stp('wisconsin', 60000), 15110 * 0.035 + (60000 - (13960 - 0.12 * 39880) - 700 - 15110) * 0.044);
});

test('Batch 4 special rules', () => {
  // Connecticut exemption phase-out: full $15,000 at $30,000, gone at $44,000.
  near(stp('connecticut', 30000), (200 + (15000 - 10000) * 0.045) * (1 - 0.15));
  // Oregon: no exemption credit above $100k single; federal subtraction gone at $145k.
  near(stp('oregon', 150000, { fedTax: 25000 }), 4550 * 0.0475 + 6850 * 0.0675 + (125000 - 11400) * 0.0875 + (150000 - 2910 - 125000) * 0.099);
  // South Carolina deduction fully phased out above $95,000 single.
  near(stp('south-carolina', 100000), 597 + 70000 * 0.0521);
  // Maryland exemption drops to $1,600 between $100k and $125k (single).
  near(stp('maryland', 110000), 90 + (100000 - 3000) * 0.0475 + (110000 - 3350 - 1600 - 100000) * 0.05);
  // Vermont 3% minimum tax above $150,000 never lets tax fall below 3% of income.
  assert.ok(stp('vermont', 200000) >= 0.03 * 200000);
  // Payroll: NY disability capped at $31.20; NJ UI cap; HI TDI cap $390.
  near(statePayrollTaxes({ state: 'new-york', year: 2026, wages: 60000 }).total, 31.2 + 60000 * 0.00432);
  near(statePayrollTaxes({ state: 'new-jersey', year: 2026, wages: 60000 }).total, 44800 * 0.00425 + 60000 * 0.0042);
  near(statePayrollTaxes({ state: 'hawaii', year: 2026, wages: 100000 }).total, 390);
  // Alabama deducts the full federal income tax through the paycheck engine.
  const al = calculatePaycheck({ year: 2026, state: 'alabama', status: 'single', frequency: 'annual', mode: 'salary', salary: 60000 });
  near(al.annual.state, stp('alabama', 60000));
});

test('Maryland county tax applies to Maryland taxable income', () => {
  const r = calculatePaycheck({ year: 2026, state: 'maryland', status: 'single', frequency: 'annual', mode: 'salary', salary: 60000, localRatePct: 3.2 });
  near(r.annual.local, (60000 - 3350 - 3200) * 0.032);
});

import { LABOR, minimumWage } from '../src/data/labor.js';
import { STATE_LIST } from '../src/data/states.js';
import { buildPages } from '../src/content/pages.js';

test('labor data covers every state and DC', () => {
  for (const st of STATE_LIST) {
    assert.ok(LABOR[st.slug], `missing labor data for ${st.slug}`);
    assert.ok(minimumWage(st.slug, 2026) >= 7.25 && minimumWage(st.slug, 2027) >= minimumWage(st.slug, 2026), st.slug);
  }
  assert.equal(minimumWage('california', 2026), 16.9);
  assert.equal(minimumWage('california', 2027), 17.4);
  assert.equal(minimumWage('wyoming', 2026), 7.25); // state $5.15, federal applies
  assert.equal(minimumWage('washington', 2028), 17.73); // falls back to latest known year
});

test('per-state hourly and overtime pages: one per jurisdiction, unique titles', () => {
  const pages = buildPages(2026);
  const hourly = pages.filter((p) => p.group === 'state-hourly');
  const ot = pages.filter((p) => p.group === 'state-overtime');
  assert.equal(hourly.length, STATE_LIST.length);
  assert.equal(ot.length, STATE_LIST.length);
  const titles = new Set(pages.map((p) => p.title));
  assert.equal(titles.size, pages.length);
  const paths = new Set(pages.map((p) => p.path));
  assert.equal(paths.size, pages.length);
  const ca = ot.find((p) => p.path === '/overtime-calculator/california/');
  assert.match(ca.body, /after 8 hours in a workday/);
  assert.match(ca.body, /Daily overtime example/);
});

test('bonus: state flat rate, regular-rate states, Vermont share of federal, payroll caps', () => {
  const ca = calculateBonus({ year: 2026, state: 'california', bonus: 5000, ytdWages: 50000, salary: 60000 });
  near(ca.stateIncome, 511.5); // 10.23%
  near(ca.statePayroll, 65); // CA SDI 1.3%, no cap
  const il = calculateBonus({ year: 2026, state: 'illinois', bonus: 5000, ytdWages: 50000, salary: 60000 });
  near(il.stateIncome, 247.5); // 4.95% flat
  const vt = calculateBonus({ year: 2026, state: 'vermont', bonus: 5000, ytdWages: 50000 });
  near(vt.stateIncome, 330); // 30% of $1,100 federal
  const tx = calculateBonus({ year: 2026, state: 'texas', bonus: 5000, ytdWages: 50000 });
  near(tx.state, 0);
  // New York SDI is capped at $31.20 a year; someone past the cap pays none on the bonus.
  const ny = calculateBonus({ year: 2026, state: 'new-york', bonus: 5000, ytdWages: 50000 });
  assert.ok(ny.statePayroll < 5000 * 0.00432 + 0.01, `NY payroll on bonus ${ny.statePayroll}`);
});

test('bonus and 1099 state pages only where the state taxes income', () => {
  const pages = buildPages(2026);
  const taxed = STATE_LIST.filter((s) => s.tax.type !== 'none').length;
  assert.equal(pages.filter((p) => p.group === 'state-bonus').length, taxed);
  assert.equal(pages.filter((p) => p.group === 'state-1099').length, taxed);
  assert.ok(!pages.some((p) => p.path === '/bonus-tax-calculator/texas/'));
});

import { monthlyPayment, amortize, mortgage, affordablePrice, compound, cardPayoff, cardPaymentFor, retirement, rentVsBuy } from '../src/finance.js';
import { PROPERTY_TAX } from '../src/data/housing.js';

test('loan and mortgage math', () => {
  near(monthlyPayment(300000, 7, 360), 1995.91);
  near(monthlyPayment(12000, 0, 12), 1000);
  const a = amortize({ principal: 300000, ratePct: 7, years: 30 });
  assert.equal(a.months, 360);
  near(a.totalInterest, 1995.91 * 360 - 300000, 2);
  assert.ok(amortize({ principal: 300000, ratePct: 7, years: 30, extraMonthly: 200 }).months < 360);
  const m = mortgage({ price: 400000, downPct: 10, ratePct: 7, propertyTaxPct: 1.2, insuranceYear: 1200 });
  near(m.tax, 400); near(m.insurance, 100); near(m.pmi, 150); // 0.5% of $360,000 / 12
  const p = affordablePrice({ monthlyBudget: 2500, ratePct: 7, propertyTaxPct: 1 });
  assert.ok(mortgage({ price: p, ratePct: 7, propertyTaxPct: 1, insuranceYear: 1800 * p / 400000 }).total <= 2500);
});

test('savings, card payoff, 401(k), rent vs buy', () => {
  const c = compound({ principal: 1000, monthly: 0, ratePct: 12, years: 1, compounding: 12 });
  near(c.balance, 1126.83);
  const card = cardPayoff({ balance: 1000, aprPct: 12, payment: 1010 });
  assert.equal(card.months, 1); near(card.totalInterest, 10);
  assert.ok(cardPayoff({ balance: 5000, aprPct: 24, payment: 50 }).neverPaysOff);
  near(cardPaymentFor({ balance: 12000, aprPct: 0, months: 12 }), 1000);
  const r = retirement({ age: 64, retireAge: 65, salary: 1000000, contribPct: 50, matchPct: 0, returnPct: 0, year: 2026 });
  near(r.you, 24500 + 8000); // capped at the 2026 limit plus age-50 catch-up
  const rb = rentVsBuy({ price: 400000, ratePct: 7, rent: 2000, horizon: 10 });
  assert.equal(rb.yearly.length, 10);
  for (const s of STATE_LIST) assert.ok(PROPERTY_TAX[s.slug], `property tax for ${s.slug}`);
});
