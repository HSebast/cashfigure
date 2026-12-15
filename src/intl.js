// Country tools for Canada, Australia and the UK: sales tax (GST/HST, GST, VAT), car loans, RRSP, TFSA, super,
// UK pensions and statutory redundancy pay. Pure functions, used in the browser and at build time.
import { calculateCanadaPaycheck } from './canada.js';
import { ukIncomeTax } from './uk.js';

const r2 = (n) => Math.round(n * 100) / 100;

// ---------- figures (sources in the comments) ----------

// Canada sales tax, CRA "GST/HST calculator (and rates)" and provincial finance ministries. No change announced for 2027.
export const CA_SALES_TAX = {
  alberta: { name: 'Alberta', abbr: 'AB', gst: 5, pst: 0 },
  'british-columbia': { name: 'British Columbia', abbr: 'BC', gst: 5, pst: 7, pstName: 'PST' },
  manitoba: { name: 'Manitoba', abbr: 'MB', gst: 5, pst: 7, pstName: 'RST' },
  'new-brunswick': { name: 'New Brunswick', abbr: 'NB', hst: 15 },
  'newfoundland-and-labrador': { name: 'Newfoundland and Labrador', abbr: 'NL', hst: 15 },
  'northwest-territories': { name: 'Northwest Territories', abbr: 'NT', gst: 5, pst: 0 },
  'nova-scotia': { name: 'Nova Scotia', abbr: 'NS', hst: 14 },
  nunavut: { name: 'Nunavut', abbr: 'NU', gst: 5, pst: 0 },
  ontario: { name: 'Ontario', abbr: 'ON', hst: 13 },
  'prince-edward-island': { name: 'Prince Edward Island', abbr: 'PE', hst: 15 },
  quebec: { name: 'Quebec', abbr: 'QC', gst: 5, pst: 9.975, pstName: 'QST' },
  saskatchewan: { name: 'Saskatchewan', abbr: 'SK', gst: 5, pst: 6, pstName: 'PST' },
  yukon: { name: 'Yukon', abbr: 'YT', gst: 5, pst: 0 },
};

// CRA: RRSP dollar limit 2027 $35,390 (2026: $33,810), 18% of the previous year's earned income.
export const RRSP = { year: 2027, limit: 35390, pct: 18 };
// CRA TFSA annual dollar limits. 2027: $7,500 (CRA, November 2026).
export const TFSA_LIMITS = { 2009: 5000, 2010: 5000, 2011: 5000, 2012: 5000, 2013: 5500, 2014: 5500, 2015: 10000, 2016: 5500, 2017: 5500, 2018: 5500, 2019: 6000, 2020: 6000, 2021: 6000, 2022: 6000, 2023: 6500, 2024: 7000, 2025: 7000, 2026: 7000, 2027: 7500 };
export const TFSA_YEAR = 2027;

// ATO key super rates 2026-27: super guarantee 12%, concessional cap $32,500, non-concessional cap $130,000,
// 15% contributions tax, preservation age 60, Age Pension age 67.
export const AU_SUPER = { year: '2026–27', sg: 12, concessionalCap: 32500, nonConcessionalCap: 130000, contributionsTax: 0.15 };

// UK 2026/27: pension annual allowance £60,000; full new State Pension £241.30 a week from April 2026;
// auto-enrolment minimum 8% (at least 3% from the employer) of qualifying earnings £6,240 to £50,270;
// tax-free lump sum 25%, up to the £268,275 lump sum allowance.
export const UK_PENSION = { year: '2026/27', annualAllowance: 60000, statePensionWeekly: 241.30, qeLower: 6240, qeUpper: 50270, lumpSumAllowance: 268275 };
// Statutory redundancy pay from 6 April 2026 (Employment Rights (Increase of Limits) Order 2026): weekly pay cap
// £751 in Great Britain, £783 in Northern Ireland. At most 20 years count. First £30,000 of a redundancy payment is tax-free.
export const UK_REDUNDANCY = { capGB: 751, capNI: 783, maxYears: 20, taxFree: 30000, since: '6 April 2026' };

export const VAT_RATES = { 20: 'Standard rate (20%)', 5: 'Reduced rate (5%)', 0: 'Zero rate (0%)' };
export const AU_GST_RATE = 10;

// ---------- sales tax ----------

/** Add or remove a percentage tax. mode 'add': amount excludes tax. mode 'remove': amount includes tax. */
export function addRemoveTax(amount, ratePct, mode = 'add') {
  const net = mode === 'add' ? amount : amount / (1 + ratePct / 100);
  const tax = net * ratePct / 100;
  return { net: r2(net), tax: r2(tax), gross: r2(net + tax) };
}

export function caSalesTaxRate(province) {
  const p = CA_SALES_TAX[province];
  return p.hst ? p.hst : p.gst + p.pst;
}

/** Canadian sales tax for a province, split into GST/HST and PST/QST/RST. */
export function caSalesTax({ amount, province = 'ontario', mode = 'add' }) {
  const p = CA_SALES_TAX[province];
  const total = caSalesTaxRate(province);
  const r = addRemoveTax(amount, total, mode);
  const fed = p.hst ? r.tax : r2(r.net * p.gst / 100);
  return { ...r, rate: total, gst: fed, pst: r2(r.tax - fed), hst: !!p.hst, pstName: p.pstName || '' };
}

// ---------- car loans ----------

/** Car loan or PCP-style finance with an optional balloon (final) payment. Monthly repayments. */
export function carLoan({ price = 30000, deposit = 0, tradeIn = 0, taxPct = 0, taxOnTradeIn = true, fees = 0, ratePct = 8, months = 60, balloonPct = 0 }) {
  const taxable = Math.max(0, taxOnTradeIn ? price - tradeIn : price);
  const tax = taxable * taxPct / 100;
  const loan = Math.max(0, price + tax + fees - deposit - tradeIn);
  const balloon = Math.min(loan, price * balloonPct / 100);
  const i = ratePct / 100 / 12;
  const payment = months <= 0 ? 0 : i === 0 ? (loan - balloon) / months : (loan - balloon / Math.pow(1 + i, months)) * i / (1 - Math.pow(1 + i, -months));
  const totalPaid = payment * months + balloon;
  return { tax: r2(tax), loan: r2(loan), balloon: r2(balloon), payment: r2(payment), totalInterest: r2(totalPaid - loan), totalCost: r2(totalPaid + deposit + tradeIn) };
}

// ---------- growth helper ----------

/** Yearly growth with yearly contributions (added during the year, half a year of growth on them). */
function grow({ balance, years, contribution, contributionGrowthPct = 0, returnPct, contributionTax = 0 }) {
  let bal = balance, contributed = 0, c = contribution;
  const yearly = [];
  for (let y = 1; y <= years; y++) {
    const net = c * (1 - contributionTax);
    bal = bal * (1 + returnPct / 100) + net * (1 + returnPct / 200);
    contributed += net;
    yearly.push({ year: y, balance: r2(bal), contributed: r2(contributed) });
    c *= 1 + contributionGrowthPct / 100;
  }
  return { balance: r2(bal), contributed: r2(contributed), yearly };
}
const real = (amount, years, inflationPct) => amount / Math.pow(1 + inflationPct / 100, years);

// ---------- Canada: RRSP and TFSA ----------

/** RRSP: tax refund for this year's contribution and growth if you contribute the same amount every year. */
export function rrsp({ province = 'ontario', income = 75000, contribution = 5000, balance = 0, years = 25, returnPct = 6 }) {
  const limit = Math.min(RRSP.limit, income * RRSP.pct / 100);
  const pct = income > 0 ? Math.min(100, contribution / income * 100) : 0;
  const base = calculateCanadaPaycheck({ province, salary: income, frequency: 'annual' });
  const after = calculateCanadaPaycheck({ province, salary: income, frequency: 'annual', pretaxPensionPct: pct });
  const tax = (r) => r.annual.federal + r.annual.provincial + r.annual.healthPremium;
  const refund = tax(base) - tax(after);
  const g = grow({ balance, years, contribution, returnPct });
  return { limit: r2(limit), over: r2(Math.max(0, contribution - limit)), refund: r2(refund), refundPct: contribution > 0 ? refund / contribution * 100 : 0, marginalPct: base.marginalCombined * 100, ...g };
}

/** TFSA room: sum of yearly limits since the year you turned 18 (or 2009), minus contributions, plus past withdrawals. */
export function tfsaRoom({ birthYear = 1990, contributed = 0, withdrawn = 0, year = TFSA_YEAR }) {
  const start = Math.max(2009, birthYear + 18);
  let total = 0;
  for (let y = start; y <= year; y++) total += TFSA_LIMITS[y] || 0;
  return { start, total, room: Math.max(0, total - contributed + withdrawn), over: Math.max(0, contributed - withdrawn - total) };
}

export function tfsa({ birthYear = 1990, contributed = 0, withdrawn = 0, balance = 0, yearly = 7500, years = 20, returnPct = 6 }) {
  const room = tfsaRoom({ birthYear, contributed, withdrawn });
  const g = grow({ balance, years, contribution: yearly, returnPct });
  return { ...room, ...g, growth: r2(g.balance - balance - g.contributed) };
}

// ---------- Australia: super ----------

/** Super balance at retirement, in today's dollars. Employer SG plus salary sacrifice, both taxed 15% on the way in. */
export function superBalance({ age = 30, retireAge = 67, balance = 50000, salary = 90000, sgPct = AU_SUPER.sg, sacrifice = 0, returnPct = 7, feesPct = 0.8, wageGrowthPct = 3.5, inflationPct = 2.5 }) {
  const years = Math.max(0, Math.round(retireAge - age));
  const concessional = salary * sgPct / 100 + sacrifice;
  const g = grow({ balance, years, contribution: concessional, contributionGrowthPct: wageGrowthPct, returnPct: returnPct - feesPct, contributionTax: AU_SUPER.contributionsTax });
  const today = real(g.balance, years, inflationPct);
  return { years, concessional: r2(concessional), overCap: r2(Math.max(0, concessional - AU_SUPER.concessionalCap)), balance: g.balance, today: r2(today), drawdown: r2(today * 0.05), contributed: g.contributed, yearly: g.yearly };
}

// ---------- UK: pension and redundancy ----------

/** UK workplace pension pot. Contributions as % of salary (relief at source or net pay, both shown gross). */
export function ukPension({ age = 30, retireAge = 68, pot = 20000, salary = 40000, employeePct = 5, employerPct = 3, qualifyingOnly = false, returnPct = 5, feesPct = 0.5, wageGrowthPct = 3, inflationPct = 2.5, scotland = false }) {
  const years = Math.max(0, Math.round(retireAge - age));
  const base = qualifyingOnly ? Math.max(0, Math.min(salary, UK_PENSION.qeUpper) - UK_PENSION.qeLower) : salary;
  const employee = base * employeePct / 100;
  const employer = base * employerPct / 100;
  const relief = ukIncomeTax(salary, { scotland }) - ukIncomeTax(Math.max(0, salary - employee), { scotland });
  const g = grow({ balance: pot, years, contribution: employee + employer, contributionGrowthPct: wageGrowthPct, returnPct: returnPct - feesPct });
  const today = real(g.balance, years, inflationPct);
  const lump = Math.min(today * 0.25, UK_PENSION.lumpSumAllowance);
  const state = UK_PENSION.statePensionWeekly * 52;
  return { years, employee: r2(employee), employer: r2(employer), relief: r2(relief), netCost: r2(employee - relief), balance: g.balance, today: r2(today), lumpSum: r2(lump), income: r2((today - lump) * 0.04), state: r2(state), contributed: g.contributed, yearly: g.yearly };
}

/** Statutory redundancy pay: half a week's pay per year under 22, one week from 22 to 40, a week and a half from 41. */
export function redundancyPay({ age = 40, years = 10, weeklyPay = 700, northernIreland = false }) {
  const cap = northernIreland ? UK_REDUNDANCY.capNI : UK_REDUNDANCY.capGB;
  const week = Math.min(weeklyPay, cap);
  const counted = Math.min(Math.floor(years), UK_REDUNDANCY.maxYears, Math.max(0, Math.floor(age) - 15));
  if (Math.floor(years) < 2) return { eligible: false, weeks: 0, week, cap, counted: 0, pay: 0, max: cap * 30 };
  let weeks = 0;
  // Count back from the current age: each full year of service is taken at the age it was worked.
  for (let k = 0; k < counted; k++) {
    const a = Math.floor(age) - 1 - k;
    weeks += a >= 41 ? 1.5 : a >= 22 ? 1 : 0.5;
  }
  return { eligible: true, weeks, week, cap, counted, pay: r2(weeks * week), max: cap * 30 };
}
