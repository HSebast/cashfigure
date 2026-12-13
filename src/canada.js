// Canadian paycheck engine. Pure functions, no DOM. Runs in the browser and in Node (tests, build-time examples).
// Estimates the year's income tax the way a tax return would (annual brackets and non-refundable credits),
// plus CPP/QPP, EI and QPIP payroll contributions, then divides by the number of pay periods.
import { CA_FEDERAL, CA_YEARS, PROVINCES } from './data/canada.js';

export const CA_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  biweekly: { label: 'Every two weeks (bi-weekly)', perYear: 26 },
  semimonthly: { label: 'Twice a month (semi-monthly)', perYear: 24 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Annually', perYear: 1 },
};

const round2 = (n) => Math.round(n * 100) / 100;

export function caTaxFromBrackets(taxable, brackets) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

function marginal(taxable, brackets) {
  for (const [upper, rate] of brackets) if (taxable <= upper) return rate;
  return brackets[brackets.length - 1][1];
}

export function caYear(year) {
  return CA_FEDERAL[year] ? Number(year) : CA_YEARS[CA_YEARS.length - 1];
}

export function caDefaultYear(date = new Date()) {
  const y = date.getFullYear();
  if (CA_FEDERAL[y]) return y;
  return y > CA_YEARS[CA_YEARS.length - 1] ? CA_YEARS[CA_YEARS.length - 1] : CA_YEARS[0];
}

/** Federal basic personal amount: reduced between the 4th and 5th bracket thresholds. */
export function federalBpa(netIncome, fed) {
  const { max, min, phaseStart, phaseEnd } = fed.bpa;
  if (netIncome <= phaseStart) return max;
  if (netIncome >= phaseEnd) return min;
  return max - ((netIncome - phaseStart) * (max - min)) / (phaseEnd - phaseStart);
}

/** Ontario Health Premium on taxable income (not indexed). */
export function ontarioHealthPremium(ti) {
  if (ti <= 20000) return 0;
  if (ti <= 36000) return Math.min(300, (ti - 20000) * 0.06);
  if (ti <= 48000) return Math.min(450, 300 + (ti - 36000) * 0.06);
  if (ti <= 72000) return Math.min(600, 450 + (ti - 48000) * 0.25);
  if (ti <= 200000) return Math.min(750, 600 + (ti - 72000) * 0.25);
  return Math.min(900, 750 + (ti - 200000) * 0.25);
}

/** CPP or QPP contributions on employment income: first tier (base + first additional) and second tier. */
export function pensionContributions(wages, plan) {
  const first = Math.max(0, Math.min(wages, plan.ympe) - plan.exemption) * plan.rate;
  const second = Math.max(0, Math.min(wages, plan.yampe) - plan.ympe) * plan.rate2;
  const base = first * (plan.baseRate / plan.rate); // part that earns a tax credit
  const enhanced = first - base + second; // part that is deducted from income
  return { first, second, total: first + second, base, enhanced };
}

/**
 * Provincial or territorial income tax.
 * ctx: { taxable, netIncome, employment, credits: { base CPP/QPP + EI (+ QPIP) }, dependants, fedBpa }
 */
export function provincialTax(slug, year, ctx) {
  const p = PROVINCES[slug];
  const y = p.years[year] || p.years[Math.max(...Object.keys(p.years).map(Number))];
  const lowest = y.brackets[0][1];
  const before = caTaxFromBrackets(ctx.taxable, y.brackets);

  if (y.quebec) {
    // Quebec: own return. Deduction for workers lowers taxable income; basic amount credit at 14%.
    const deduction = Math.min(y.quebec.workerDeductionMax, ctx.employment * y.quebec.workerDeductionRate);
    const ti = Math.max(0, ctx.taxable - deduction);
    const tax = Math.max(0, caTaxFromBrackets(ti, y.brackets) - y.bpa * lowest);
    return { tax, healthPremium: 0, marginal: marginal(ti, y.brackets), source: y.source };
  }

  let bpa = y.bpa === 'federal' ? ctx.fedBpa : y.bpa;
  if (y.bpaPhaseOut) {
    const { start, end } = y.bpaPhaseOut;
    if (ctx.netIncome >= end) bpa = 0;
    else if (ctx.netIncome > start) bpa *= (end - ctx.netIncome) / (end - start);
  }
  let creditBase = bpa + ctx.credits;
  if (y.canadaEmploymentAmount) creditBase += Math.min(CA_FEDERAL[year].canadaEmploymentAmount, ctx.employment);
  const credits = creditBase * lowest;
  let tax = Math.max(0, before - credits);

  if (y.albertaSupplemental) {
    tax = Math.max(0, tax - Math.max(0, credits - y.albertaSupplemental.threshold) * y.albertaSupplemental.rate);
  }
  if (y.surtax) {
    const basic = tax;
    for (const [threshold, rate] of y.surtax) tax += Math.max(0, basic - threshold) * rate;
  }
  if (y.taxReduction) {
    const r = 2 * (y.taxReduction.basic + y.taxReduction.perDependant * (ctx.dependants || 0)) - tax;
    tax = Math.max(0, tax - Math.max(0, r));
  }
  if (y.bcReduction) {
    const r = Math.max(0, y.bcReduction.max - Math.max(0, ctx.netIncome - y.bcReduction.phaseStart) * y.bcReduction.rate);
    tax = Math.max(0, tax - r);
  }
  const healthPremium = y.healthPremium ? ontarioHealthPremium(ctx.taxable) : 0;
  return { tax, healthPremium, marginal: marginal(ctx.taxable, y.brackets), source: y.source };
}

/** Annual gross from salary or hourly inputs (overtime at the multiplier). */
export function caGross({ mode = 'salary', salary = 0, rate = 0, hoursPerWeek = 40, overtimeHours = 0, overtimeMultiplier = 1.5, weeksPerYear = 52 }) {
  if (mode === 'hourly') return rate * hoursPerWeek * weeksPerYear + rate * overtimeMultiplier * overtimeHours * weeksPerYear;
  return salary;
}

/**
 * Full Canadian paycheck. Money inputs are annual except the per-paycheck fields.
 * pretaxPensionPct: RRSP / registered pension contributions taken from pay (lower income tax, not CPP/EI).
 */
export function calculateCanadaPaycheck(input) {
  const {
    province = 'ontario', frequency = 'biweekly', pretaxPensionPct = 0, dependants = 0, postTaxPerCheck = 0,
  } = input;
  const year = caYear(input.year);
  const fed = CA_FEDERAL[year];
  const periods = CA_FREQUENCIES[frequency].perYear;
  const gross = caGross(input);
  const isQc = province === 'quebec';

  const pension = pensionContributions(gross, isQc ? fed.qpp : fed.cpp);
  const ei = Math.min(gross, fed.ei.maxInsurable) * (isQc ? fed.ei.quebecRate : fed.ei.rate);
  const qpip = isQc ? Math.min(gross, fed.qpip.maxInsurable) * fed.qpip.rate : 0;
  const rrsp = Math.min(gross, gross * (pretaxPensionPct / 100));

  const taxable = Math.max(0, gross - rrsp - pension.enhanced);
  const netIncome = taxable;

  // Federal
  const fedBpa = federalBpa(netIncome, fed);
  const cea = Math.min(fed.canadaEmploymentAmount, gross);
  const payrollCredits = pension.base + ei + qpip;
  const fedBefore = caTaxFromBrackets(taxable, fed.brackets);
  let federal = Math.max(0, fedBefore - (fedBpa + cea + payrollCredits) * fed.creditRate);
  if (isQc) federal *= 1 - fed.quebecAbatement;

  // Provincial / territorial
  const prov = provincialTax(province, year, { taxable, netIncome, employment: gross, credits: pension.base + ei, dependants, fedBpa });

  const postTax = postTaxPerCheck * periods;
  const annual = {
    gross,
    federal,
    provincial: prov.tax,
    healthPremium: prov.healthPremium,
    cpp: pension.total,
    ei,
    qpip,
    retirement: rrsp,
    postTax,
  };
  annual.totalTaxes = annual.federal + annual.provincial + annual.healthPremium + annual.cpp + annual.ei + annual.qpip;
  annual.net = gross - rrsp - annual.totalTaxes - postTax;

  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, round2(v / periods)]));
  for (const k of Object.keys(annual)) annual[k] = round2(annual[k]);
  const fedMarginal = marginal(taxable, fed.brackets) * (isQc ? 1 - fed.quebecAbatement : 1);

  return {
    year, periods, annual, perCheck, taxable: round2(taxable),
    effectiveRate: gross > 0 ? (annual.federal + annual.provincial + annual.healthPremium) / gross : 0,
    marginalCombined: fedMarginal + prov.marginal,
    pensionLabel: isQc ? 'QPP' : 'CPP',
  };
}
