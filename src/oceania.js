// More calculators for Australia and New Zealand: tax return, Medicare levy surcharge, sole trader tax, negative
// gearing, mortgage offset, personal loans, redundancy (both countries), rental yield (both), NZ income tax,
// secondary tax codes, holiday pay, tax refund and PIE tax. Pure functions, used in the browser and at build time.
// Figures: see the comments next to each constant.
import { incomeTax as auIncomeTax, lito, medicareLevy, helpRepayment } from './australia.js';
import { nzIncomeTax, accLevy, ietc } from './nz.js';
import { NZ_TAX, NZ_YEAR } from './data/nz.js';

const r2 = (n) => Math.round(n * 100) / 100;
const pos = (n) => Math.max(0, Number(n) || 0);

// ======================= Australia =======================

/** Income tax after the low income tax offset, plus Medicare levy. */
export const auTotalTax = (ti) => Math.max(0, auIncomeTax(ti) - lito(ti)) + medicareLevy(ti);

// ATO, Medicare levy surcharge thresholds 2026-27: singles $105,000 / $123,000 / $164,000; families double
// ($210,000 / $246,000 / $328,000), plus $1,500 for each dependent child after the first. Rates 1%, 1.25%, 1.5%.
export const AU_MLS = { single: [105000, 123000, 164000], family: [210000, 246000, 328000], perChild: 1500, rates: [0.01, 0.0125, 0.015], year: '2026–27' };

export function mlsRate(income, { family = false, children = 0 } = {}) {
  const base = family ? AU_MLS.family : AU_MLS.single;
  const add = family ? Math.max(0, Math.floor(children) - 1) * AU_MLS.perChild : 0;
  const t = base.map((x) => x + add);
  if (income <= t[0]) return { rate: 0, tier: 0, thresholds: t };
  const tier = income <= t[1] ? 1 : income <= t[2] ? 2 : 3;
  return { rate: AU_MLS.rates[tier - 1], tier, thresholds: t };
}

/** Medicare levy surcharge: family thresholds use combined income; the rate is charged on your own income. */
export function medicareSurcharge({ income = 120000, family = false, partnerIncome = 0, children = 0, premium = 1200 }) {
  const test = family ? pos(income) + pos(partnerIncome) : pos(income);
  const { rate, tier, thresholds } = mlsRate(test, { family, children });
  const you = pos(income) * rate, partner = family ? pos(partnerIncome) * rate : 0;
  const total = you + partner;
  return { rate, tier, thresholds, surcharge: r2(you), partner: r2(partner), total: r2(total), premium: pos(premium), saving: r2(total - pos(premium)), cheaper: total > pos(premium), headroom: r2(Math.max(0, thresholds[0] - test)) };
}

/** Tax return estimate: tax payable on taxable income against the tax your employer withheld. */
export function auTaxReturn({ income = 85000, withheld = 18000, deductions = 1500, privateCover = true, help = false, family = false, children = 0 }) {
  const taxable = Math.max(0, pos(income) - pos(deductions));
  const gross = auIncomeTax(taxable), offset = Math.min(gross, lito(taxable));
  const tax = gross - offset, medicare = medicareLevy(taxable);
  const mls = privateCover ? 0 : taxable * mlsRate(taxable, { family, children }).rate;
  const helpRepay = help ? helpRepayment(taxable) : 0;
  const payable = tax + medicare + mls + helpRepay;
  const refund = pos(withheld) - payable;
  const noDed = auTotalTax(pos(income));
  return { taxable: r2(taxable), tax: r2(tax), lito: r2(offset), medicare: r2(medicare), mls: r2(mls), help: r2(helpRepay), payable: r2(payable), refund: r2(refund), owe: refund < 0, deductionSaving: r2(noDed - auTotalTax(taxable)) };
}

// ATO small business income tax offset: 16% of the income tax on net small business income, up to $1,000 a year,
// for sole traders with aggregated turnover under $5 million.
export const AU_SBITO = { rate: 0.16, max: 1000 };

export function soleTraderTax({ profit = 80000, otherIncome = 0, smallBusiness = true }) {
  const p = Math.max(0, Number(profit) || 0), other = pos(otherIncome);
  const taxable = p + other;
  const before = auTotalTax(taxable), withoutBiz = auTotalTax(other);
  const basic = auIncomeTax(taxable);
  const sbito = smallBusiness && taxable > 0 ? Math.min(AU_SBITO.max, basic * (p / taxable) * AU_SBITO.rate) : 0;
  const total = Math.max(0, before - sbito);
  const onBusiness = Math.max(0, total - withoutBiz);
  return { taxable: r2(taxable), incomeTax: r2(Math.max(0, basic - Math.min(basic, lito(taxable)))), medicare: r2(medicareLevy(taxable)), sbito: r2(sbito), total: r2(total), onBusiness: r2(onBusiness), setAside: p > 0 ? onBusiness / p * 100 : 0, quarterly: r2(onBusiness / 4), net: r2(p - onBusiness), avgPct: taxable > 0 ? total / taxable * 100 : 0, marginalPct: (auTotalTax(taxable + 1) - auTotalTax(taxable)) * 100 };
}

/** Negative gearing: a rental loss reduces the tax on your salary. */
export function negativeGearing({ salary = 100000, weeklyRent = 550, interest = 30000, expenses = 6000, depreciation = 5000 }) {
  const rent = pos(weeklyRent) * 52;
  const cash = rent - pos(interest) - pos(expenses);
  const net = cash - pos(depreciation);
  const before = auTotalTax(pos(salary)), after = auTotalTax(Math.max(0, pos(salary) + net));
  const taxChange = before - after; // positive = tax saved
  const afterTax = cash + taxChange;
  return { rent: r2(rent), cash: r2(cash), net: r2(net), negative: net < 0, taxSaved: r2(taxChange), afterTax: r2(afterTax), weekly: r2(afterTax / 52), marginalPct: (auTotalTax(pos(salary)) - auTotalTax(Math.max(0, pos(salary) - 1))) * 100 };
}

/** Months to repay a loan when an offset balance (growing by monthlyAdd) reduces the interest each month. */
function offsetRun(loan, i, payment, offset, monthlyAdd, maxMonths) {
  let bal = loan, off = offset, interest = 0, m = 0;
  while (bal > 0.005 && m < maxMonths) {
    const int = Math.max(0, bal - off) * i;
    interest += int;
    bal = bal + int - payment;
    off += monthlyAdd; m++;
  }
  return { months: m, interest };
}

export function mortgageOffset({ loan = 600000, ratePct = 6, years = 30, offset = 30000, monthlyAdd = 500 }) {
  const n = Math.round(pos(years) * 12), i = pos(ratePct) / 100 / 12, L = pos(loan);
  const payment = n <= 0 ? 0 : i === 0 ? L / n : L * i / (1 - Math.pow(1 + i, -n));
  const base = offsetRun(L, i, payment, 0, 0, n + 1);
  const withOff = offsetRun(L, i, payment, pos(offset), pos(monthlyAdd), n + 1);
  const saved = base.interest - withOff.interest;
  return { payment: r2(payment), interest: r2(base.interest), interestWith: r2(withOff.interest), saved: r2(saved), months: withOff.months, monthsSaved: Math.max(0, base.months - withOff.months), firstYear: r2(Math.min(L, pos(offset)) * pos(ratePct) / 100), aftertaxEquivalent: pos(ratePct) };
}

/** Personal loan repayments with an upfront establishment fee and a monthly fee; the real rate includes the fees. */
export function personalLoan({ amount = 20000, ratePct = 11, months = 60, establishmentFee = 250, monthlyFee = 10, frequency = 'monthly' }) {
  const A = pos(amount), n = Math.max(1, Math.round(pos(months))), i = pos(ratePct) / 100 / 12;
  const payment = i === 0 ? A / n : A * i / (1 - Math.pow(1 + i, -n));
  const outflow = payment + pos(monthlyFee);
  const totalRepaid = outflow * n + pos(establishmentFee);
  const received = A - pos(establishmentFee);
  // Solve for the monthly rate that makes what you receive equal to the payments (bisection).
  let lo = 0, hi = 1;
  const pv = (r) => (r === 0 ? outflow * n : outflow * (1 - Math.pow(1 + r, -n)) / r);
  if (received > 0 && pv(0) > received) { for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (pv(mid) > received) lo = mid; else hi = mid; } } else { lo = hi = 0; }
  const per = { weekly: 52, fortnightly: 26, monthly: 12 }[frequency] || 12;
  return { payment: r2(payment), perPeriod: r2(outflow * 12 / per), totalInterest: r2(payment * n - A), fees: r2(pos(establishmentFee) + pos(monthlyFee) * n), totalRepaid: r2(totalRepaid), realRatePct: ((lo + hi) / 2) * 12 * 100, perYear: per };
}

// Fair Work Act, National Employment Standards: redundancy pay by complete years of continuous service
// (none under 1 year, and none from small business employers with fewer than 15 employees).
export const AU_REDUNDANCY_WEEKS = [[1, 4], [2, 6], [3, 7], [4, 8], [5, 10], [6, 11], [7, 13], [8, 14], [9, 16], [10, 12]];
// ATO 2026-27: genuine redundancy tax-free amount $13,598 plus $6,801 for each complete year of service. The rest is an
// employment termination payment: up to the $270,000 ETP cap taxed at 32% (17% from age 60), including Medicare levy;
// above the cap 47%.
export const AU_GENUINE = { base: 13598, perYear: 6801, etpCap: 270000, under60: 0.32, over60: 0.17, above: 0.47, year: '2026–27' };

export function nesWeeks(years) {
  const y = Math.floor(pos(years));
  if (y < 1) return 0;
  let w = 0;
  for (const [min, weeks] of AU_REDUNDANCY_WEEKS) if (y >= min) w = weeks;
  return w;
}

export function auRedundancy({ weeklyPay = 1800, years = 6, payout = 0, age60 = false, genuine = true }) {
  const y = Math.floor(pos(years));
  const weeks = nesWeeks(y);
  const nes = weeks * pos(weeklyPay);
  const total = pos(payout) > 0 ? pos(payout) : nes;
  const taxFreeLimit = genuine ? AU_GENUINE.base + AU_GENUINE.perYear * y : 0;
  const taxFree = Math.min(total, taxFreeLimit);
  const etp = total - taxFree;
  const low = Math.min(etp, AU_GENUINE.etpCap), high = etp - low;
  const tax = low * (age60 ? AU_GENUINE.over60 : AU_GENUINE.under60) + high * AU_GENUINE.above;
  return { weeks, nes: r2(nes), total: r2(total), taxFreeLimit: r2(taxFreeLimit), taxFree: r2(taxFree), etp: r2(etp), tax: r2(tax), net: r2(total - tax), effectivePct: total > 0 ? tax / total * 100 : 0, belowNes: pos(payout) > 0 && pos(payout) < nes };
}

// ======================= Shared =======================

/** Gross and net rental yield. */
export function rentalYield({ price = 750000, weeklyRent = 650, expenses = 9000, vacancyWeeks = 2 }) {
  const P = pos(price), gross = pos(weeklyRent) * 52, collected = pos(weeklyRent) * Math.max(0, 52 - pos(vacancyWeeks));
  const net = collected - pos(expenses);
  return { gross: r2(gross), collected: r2(collected), net: r2(net), grossPct: P > 0 ? gross / P * 100 : 0, netPct: P > 0 ? net / P * 100 : 0, monthly: r2(net / 12), rentFor5: P > 0 ? r2(P * 0.05 / 52) : 0 };
}

// ======================= New Zealand =======================

const nzT = () => NZ_TAX[NZ_YEAR];
/** Income tax plus ACC earners' levy (what PAYE takes on salary and wages). */
export const nzPaye = (x) => nzIncomeTax(pos(x)) + accLevy(pos(x));

export function nzIncomeTaxSummary({ income = 75000, ietcEligible = false }) {
  const I = pos(income);
  const credit = ietcEligible ? ietc(I) : 0;
  const tax = Math.max(0, nzIncomeTax(I) - credit), acc = accLevy(I);
  const bands = [];
  let lower = 0;
  for (const [upper, rate] of nzT().brackets) {
    const slice = Math.max(0, Math.min(I, upper) - lower);
    bands.push({ from: lower, to: upper, rate, slice: r2(slice), tax: r2(slice * rate) });
    lower = upper;
  }
  return { income: I, tax: r2(tax), acc: r2(acc), ietc: r2(credit), total: r2(tax + acc), net: r2(I - tax - acc), monthly: r2((I - tax - acc) / 12), avgPct: I > 0 ? (tax + acc) / I * 100 : 0, marginalPct: (nzPaye(I + 100) - nzPaye(I)), bands };
}

// Inland Revenue secondary tax codes (rates before ACC earners' levy; PAYE adds the 1.75% levy).
export const NZ_SECONDARY = [
  { code: 'SB', upTo: 15600, rate: 0.105 }, { code: 'S', upTo: 53500, rate: 0.175 }, { code: 'SH', upTo: 78100, rate: 0.30 },
  { code: 'ST', upTo: 180000, rate: 0.33 }, { code: 'SA', upTo: Infinity, rate: 0.39 },
];

/** The right secondary code is the band your total income from all jobs falls in. */
export const bestSecondaryCode = (total) => NZ_SECONDARY.find((c) => pos(total) <= c.upTo).code;

export function secondaryTax({ mainIncome = 50000, secondIncome = 15000, code = 'auto' }) {
  const main = pos(mainIncome), second = pos(secondIncome), total = main + second;
  const best = bestSecondaryCode(total);
  const use = NZ_SECONDARY.find((c) => c.code === (code === 'auto' ? best : code)) || NZ_SECONDARY[1];
  const accRate = nzT().acc.rate;
  const owed = nzPaye(total);
  const deducted = nzPaye(main) + second * (use.rate + accRate);
  const diff = deducted - owed;
  return { best, code: use.code, rate: use.rate, rateWithAcc: (use.rate + accRate) * 100, total: r2(total), owed: r2(owed), deducted: r2(deducted), diff: r2(diff), secondTax: r2(second * (use.rate + accRate)), secondNet: r2(second * (1 - use.rate - accRate)), perFortnight: r2(second * (1 - use.rate - accRate) / 26) };
}

// Inland Revenue: redundancy is taxed as a lump sum at the extra pay rate for annual earnings plus the payment, with no
// ACC earners' levy. There is no statutory redundancy pay in New Zealand; it depends on your employment agreement.
export function nzRedundancy({ salary = 80000, years = 5, weeksFirst = 4, weeksPerYear = 2, maxWeeks = 0, payout = 0 }) {
  const y = Math.floor(pos(years)), weekly = pos(salary) / 52;
  let weeks = y >= 1 ? pos(weeksFirst) + pos(weeksPerYear) * (y - 1) : 0;
  if (pos(maxWeeks) > 0) weeks = Math.min(weeks, pos(maxWeeks));
  const total = pos(payout) > 0 ? pos(payout) : weeks * weekly;
  const band = nzT().brackets.find(([upper]) => pos(salary) + total <= upper);
  const rate = band[1];
  const tax = total * rate;
  return { weeks: r2(weeks), weekly: r2(weekly), total: r2(total), rate, tax: r2(tax), net: r2(total - tax), yearEnd: r2(nzIncomeTax(pos(salary) + total) - nzIncomeTax(pos(salary))) };
}

// Holidays Act 2003 (in force until the Employment Leave Act starts on 6 August 2028): 4 weeks of annual holidays after
// 12 months; paid at the greater of ordinary weekly pay and average weekly earnings over the last 12 months. If you leave
// before your first anniversary, or for time since your last anniversary, you get 8% of gross earnings.
export const NZ_HOLIDAY = { weeks: 4, leaving: 0.08, publicHolidays: 12, newLawStarts: '6 August 2028' };

export function nzHolidayPay({ mode = 'leave', ordinaryWeekly = 1300, earnings12 = 70000, weeksTaken = 1, untakenWeeks = 0, sinceAnniversary = 0 }) {
  const awe = pos(earnings12) / 52;
  const weeklyRate = Math.max(pos(ordinaryWeekly), awe);
  if (mode === 'final') {
    const untaken = pos(untakenWeeks) * weeklyRate;
    const accrued = pos(sinceAnniversary) * NZ_HOLIDAY.leaving;
    return { mode, weeklyRate: r2(weeklyRate), awe: r2(awe), untaken: r2(untaken), accrued: r2(accrued), pay: r2(untaken + accrued), usesAwe: awe > pos(ordinaryWeekly) };
  }
  return { mode, weeklyRate: r2(weeklyRate), awe: r2(awe), daily: r2(weeklyRate / 5), pay: r2(weeklyRate * pos(weeksTaken)), year: r2(weeklyRate * NZ_HOLIDAY.weeks), usesAwe: awe > pos(ordinaryWeekly) };
}

// Inland Revenue: donations tax credit is a third of donations of $5 or more, up to your taxable income.
export function nzTaxRefund({ mode = 'known', income = 60000, paye = 12500, salary = 90000, weeksWorked = 30, donations = 0, ietcEligible = false }) {
  let I, deducted;
  if (mode === 'partyear') {
    const share = Math.min(52, pos(weeksWorked)) / 52;
    I = pos(salary) * share;
    deducted = nzPaye(pos(salary)) * share; // PAYE treats each pay as if you earned it all year
  } else { I = pos(income); deducted = pos(paye); }
  const credit = ietcEligible ? ietc(I) : 0;
  const owed = Math.max(0, nzIncomeTax(I) - credit) + accLevy(I);
  const donation = Math.min(pos(donations), I) / 3;
  const refund = deducted - owed + donation;
  return { income: r2(I), deducted: r2(deducted), owed: r2(owed), donation: r2(donation), ietc: r2(credit), refund: r2(refund), owe: refund < 0 };
}

// Inland Revenue prescribed investor rates from 1 April 2025, using either of the last two tax years:
// 10.5% if taxable income was $15,600 or less and taxable income plus PIE income $53,500 or less;
// 17.5% if taxable income was $53,500 or less and taxable plus PIE income $78,100 or less; otherwise 28%.
export const NZ_PIR = [{ rate: 0.105, taxable: 15600, total: 53500 }, { rate: 0.175, taxable: 53500, total: 78100 }, { rate: 0.28, taxable: Infinity, total: Infinity }];

export function pirFor(taxable, pie) {
  return NZ_PIR.find((p) => pos(taxable) <= p.taxable && pos(taxable) + pos(pie) <= p.total).rate;
}

export function pieTax({ taxable = 50000, pieIncome = 2000, taxable2 = -1, pieIncome2 = -1, balance = 0, chosen = 'auto' }) {
  let pir = pirFor(taxable, pieIncome);
  if (taxable2 >= 0) pir = Math.min(pir, pirFor(taxable2, pieIncome2 >= 0 ? pieIncome2 : pieIncome));
  const use = chosen === 'auto' ? pir : Number(chosen);
  const tax = pos(pieIncome) * use;
  const marginal = nzIncomeTax(pos(taxable) + pos(pieIncome)) - nzIncomeTax(pos(taxable));
  const correct = pos(pieIncome) * pir;
  return { pir, used: use, tax: r2(tax), correct: r2(correct), marginal: r2(marginal), saved: r2(marginal - correct), tooLow: use < pir, tooHigh: use > pir, extra: r2(Math.max(0, tax - correct)), shortfall: r2(Math.max(0, correct - tax)), net: r2(pos(pieIncome) - tax) };
}
