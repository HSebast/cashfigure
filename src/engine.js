// Paycheck engine. Pure functions, no DOM. Runs in the browser and in Node (tests, build-time examples).
import { FEDERAL, YEARS } from './data/federal.js';
import { STATES } from './data/states.js';
import { BONUS_RULES } from './data/bonus-rules.js';

export const FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  biweekly: { label: 'Every two weeks (bi-weekly)', perYear: 26 },
  semimonthly: { label: 'Twice a month (semi-monthly)', perYear: 24 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Annually', perYear: 1 },
};

export const FILING_STATUSES = {
  single: 'Single (or married filing separately)',
  mfj: 'Married filing jointly',
  hoh: 'Head of household',
};

const round2 = (n) => Math.round(n * 100) / 100;

export function taxFromBrackets(taxable, brackets) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

export function marginalRate(taxable, brackets) {
  for (const [upper, rate] of brackets) if (taxable <= upper) return rate;
  return brackets[brackets.length - 1][1];
}

export function federalData(year) {
  return FEDERAL[year] || FEDERAL[YEARS[YEARS.length - 1]];
}

// Qualified overtime premium deduction ("no tax on overtime", 2025-2028).
export function overtimeDeduction(premium, magi, status, fed) {
  if (!premium || premium <= 0) return 0;
  const cap = fed.overtimeDeductionCap[status];
  const start = fed.overtimePhaseoutStart[status];
  const reduction = Math.max(0, Math.ceil((magi - start) / 1000)) * 100;
  return Math.max(0, Math.min(premium, cap) - reduction);
}

export function federalIncomeTax({ year, status, wages, otPremium = 0, children = 0, otherDependents = 0, applyOvertimeDeduction = true }) {
  const fed = federalData(year);
  const otDed = applyOvertimeDeduction ? overtimeDeduction(otPremium, wages, status, fed) : 0;
  const taxable = Math.max(0, wages - fed.standardDeduction[status] - otDed);
  const brackets = fed.brackets[status];
  const before = taxFromBrackets(taxable, brackets);
  // Child tax credit + credit for other dependents, phased out $50 per $1,000 over the threshold.
  let credits = children * fed.childTaxCredit + otherDependents * fed.otherDependentCredit;
  const over = Math.max(0, wages - fed.ctcPhaseoutStart[status]);
  credits = Math.max(0, credits - Math.ceil(over / 1000) * 50);
  const tax = Math.max(0, before - credits);
  return { tax, taxable, before, overtimeDeduction: otDed, credits: Math.min(credits, before), marginal: marginalRate(taxable, brackets), standardDeduction: fed.standardDeduction[status] };
}

function stateYear(st, year) {
  const years = st.tax.years;
  return years[year] || years[Math.max(...Object.keys(years).map(Number))];
}

/**
 * State income tax on the year's state wages.
 * exemptions: total exemption count (Ohio / Illinois style). filers/children/otherDependents: used by 'general'.
 */
export function stateIncomeTax({ state, year, status, wages, exemptions = 1, filers, children = 0, otherDependents = 0, fedTax = 0 }) {
  const st = STATES[state];
  if (!st || st.tax.type === 'none') return { tax: 0, provisional: false };
  const y = stateYear(st, year);
  if (st.tax.type === 'ohio') {
    const per = y.exemptions.find(([max]) => wages <= max)[1];
    const taxable = Math.max(0, wages - per * exemptions);
    const tax = taxable <= y.zeroBracket ? 0 : y.baseTax + (taxable - y.zeroBracket) * y.rate;
    return { tax, taxable, provisional: !!y.provisional };
  }
  if (st.tax.type === 'flat-exemption') {
    const allowed = wages <= y.exemptionIncomeLimit[status] ? y.exemption * exemptions : 0;
    const taxable = Math.max(0, wages - allowed);
    return { tax: taxable * y.rate, taxable, provisional: !!y.provisional };
  }
  if (st.tax.type === 'general') {
    const people = filers ?? (status === 'mfj' ? 2 : 1);
    const deps = children + otherDependents;
    const fedStd = federalData(year).standardDeduction;
    // ctx is handed to the optional per-state hook functions (Alabama, Connecticut, Oregon, Wisconsin...).
    const ctx = { wages, status, people, deps, children, otherDependents, fedTax, fedStd: fedStd[status], year };
    const std = y.standardDeductionFn ? y.standardDeductionFn(ctx)
      : y.standardDeduction === 'federal' ? fedStd[status] : (y.standardDeduction?.[status] || 0);
    const exemptDeps = y.dependentExemptionSkipFirst ? Math.max(0, deps - 1) : deps;
    const exemptions = y.exemptionsFn ? y.exemptionsFn(ctx)
      : (typeof y.personalExemption === 'object' ? y.personalExemption[status] : (y.personalExemption || 0) * people)
        + (y.dependentExemption || 0) * exemptDeps
        + (y.childExemptionExtra || 0) * children;
    const fedDeduction = y.federalTaxDeductionFn ? y.federalTaxDeductionFn(ctx) : 0;
    const taxable = Math.max(0, wages - std - exemptions - fedDeduction);
    let tax = y.rate != null ? taxable * y.rate : taxFromBrackets(taxable, y.brackets[status]);
    if (y.surtax) {
      const t = typeof y.surtax.threshold === 'object' ? y.surtax.threshold[status] : y.surtax.threshold;
      if (taxable > t) tax += (taxable - t) * y.surtax.rate;
    }
    if (y.addTaxFn) tax += y.addTaxFn({ ...ctx, taxable, tax });
    const credits = y.creditsFn ? y.creditsFn({ ...ctx, taxable, tax })
      : (y.personalCredit?.[status] || 0)
        + (y.dependentCredit || 0) * otherDependents
        + (y.childCredit ?? y.dependentCredit ?? 0) * children;
    let extraCredit = 0;
    if (y.utahCredit) {
      // Utah taxpayer tax credit: 6% of (federal standard deduction + dependent exemptions), phased out above a threshold.
      const u = y.utahCredit;
      extraCredit = Math.max(0, u.rate * (fedStd[status] + u.dependentExemption * deps) - u.phaseRate * Math.max(0, wages - u.threshold[status]));
    }
    return { tax: Math.max(0, tax - credits - extraCredit), taxable, provisional: !!y.provisional };
  }
  return { tax: 0, provisional: false };
}

/** Employee-paid state payroll premiums (CA SDI, WA PFML, WA Cares, PA UC...). */
export function statePayrollTaxes({ state, year, wages }) {
  const st = STATES[state];
  if (!st || !st.payroll) return { total: 0, items: [] };
  const list = st.payroll[year] || st.payroll[Math.max(...Object.keys(st.payroll).map(Number))];
  const items = list.map((p) => ({ label: p.label, amount: Math.min(wages, p.wageCap ?? Infinity) * p.rate }));
  return { total: items.reduce((a, b) => a + b.amount, 0), items };
}

export function stateFlatSupplementalRate(state, year) {
  const st = STATES[state];
  if (!st || st.tax.type === 'none') return 0;
  const y = stateYear(st, year);
  return y.supplementalRate ?? y.rate ?? 0;
}

/**
 * Annual gross pay from inputs.
 * mode 'salary': salary (annual)
 * mode 'hourly': rate * hoursPerWeek * weeks + overtime (hours/week at multiplier)
 */
export function grossFromInputs({ mode = 'salary', salary = 0, rate = 0, hoursPerWeek = 40, overtimeHours = 0, overtimeMultiplier = 1.5, weeksPerYear = 52 }) {
  if (mode === 'hourly') {
    const regular = rate * hoursPerWeek * weeksPerYear;
    const overtime = rate * overtimeMultiplier * overtimeHours * weeksPerYear;
    // Premium = the part above the regular rate (the "half" in time-and-a-half).
    const otPremium = rate * Math.max(0, overtimeMultiplier - 1) * overtimeHours * weeksPerYear;
    return { annualGross: regular + overtime, regular, overtime, otPremium };
  }
  return { annualGross: salary, regular: salary, overtime: 0, otPremium: 0 };
}

/**
 * Full paycheck calculation. All money inputs are annual except where noted.
 */
export function calculatePaycheck(input) {
  const {
    year, state = 'texas', status = 'single', frequency = 'biweekly',
    pretax401kPct = 0, pretaxHealthPerCheck = 0, children = 0, otherDependents = 0,
    stateExemptions, localRatePct = 0, applyOvertimeDeduction = true, postTaxPerCheck = 0,
  } = input;
  const fed = federalData(year);
  const periods = FREQUENCIES[frequency].perYear;
  const g = grossFromInputs(input);
  const gross = g.annualGross;

  const k401 = Math.min(gross * (pretax401kPct / 100), gross);
  const health = Math.min(pretaxHealthPerCheck * periods, gross - k401);
  const fedWages = Math.max(0, gross - k401 - health); // 401(k) and section 125 reduce income tax wages
  const ficaWages = Math.max(0, gross - health); // 401(k) does NOT reduce FICA wages

  const fit = federalIncomeTax({ year, status, wages: fedWages, otPremium: g.otPremium, children, otherDependents, applyOvertimeDeduction });
  const socialSecurity = Math.min(ficaWages, fed.socialSecurityWageBase) * fed.socialSecurityRate;
  const medicare = ficaWages * fed.medicareRate + Math.max(0, ficaWages - fed.additionalMedicareThreshold) * fed.additionalMedicareRate;

  const defaultExemptions = 1 + (status === 'mfj' ? 1 : 0) + children + otherDependents;
  // Some states (Pennsylvania) tax 401(k) deferrals; all exclude pre-tax health insurance.
  const stateWages = STATES[state]?.retirementTaxable ? ficaWages : fedWages;
  const sit = stateIncomeTax({ state, year, status, wages: stateWages, exemptions: stateExemptions ?? defaultExemptions, children, otherDependents, fedTax: fit.tax });
  const stp = statePayrollTaxes({ state, year, wages: ficaWages });
  // Maryland county tax and NYC tax are charged on state taxable income; other local taxes on wages.
  const localBase = STATES[state]?.localTax?.onTaxable ? (sit.taxable ?? stateWages) : stateWages;
  const local = localBase * (localRatePct / 100);
  const postTax = postTaxPerCheck * periods;

  const totalTaxes = fit.tax + socialSecurity + medicare + sit.tax + stp.total + local;
  const net = gross - k401 - health - totalTaxes - postTax;

  const annual = {
    gross, federal: fit.tax, socialSecurity, medicare, state: sit.tax, statePayroll: stp.total, local,
    retirement: k401, health, postTax, totalTaxes, net,
  };
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, round2(v / periods)]));
  for (const k of Object.keys(annual)) annual[k] = round2(annual[k]);

  return {
    year: Number(year) in FEDERAL ? Number(year) : YEARS[YEARS.length - 1],
    periods, annual, perCheck,
    effectiveRate: gross > 0 ? totalTaxes / gross : 0,
    marginalFederal: fit.marginal,
    overtimeDeduction: round2(fit.overtimeDeduction),
    federalTaxable: round2(fit.taxable),
    stateProvisional: sit.provisional,
    statePayrollItems: stp.items.map((i) => ({ label: i.label, amount: round2(i.amount) })),
    hourly: g,
  };
}

/**
 * State income tax on a bonus: the state's flat supplemental rate when it publishes one, otherwise the
 * extra state tax the bonus adds at the worker's salary (aggregate method / flat-tax states).
 */
export function stateBonusTax({ state, year, bonus, salary = 60000, status = 'single', federal = 0 }) {
  const st = STATES[state];
  if (!st || st.tax.type === 'none' || bonus <= 0) return { amount: 0, method: 'none' };
  const rule = BONUS_RULES[state];
  if (rule && rule.rate) return { amount: bonus * rule.rate, method: 'flat', rate: rule.rate };
  if (rule && rule.fedShare) return { amount: federal * rule.fedShare, method: 'fedShare' };
  const ex = 1 + (status === 'mfj' ? 1 : 0);
  const base = stateIncomeTax({ state, year, status, wages: salary, exemptions: ex }).tax;
  const withBonus = stateIncomeTax({ state, year, status, wages: salary + bonus, exemptions: ex }).tax;
  return { amount: Math.max(0, withBonus - base), method: 'marginal' };
}

// Bonus / supplemental wages: flat 22% federal method (under $1M), FICA, and state flat rate.
export function calculateBonus({ year, state = 'texas', bonus = 0, ytdWages = 0, salary = 60000, status = 'single' }) {
  const fed = federalData(year);
  const federal = bonus * fed.supplementalRate;
  const stateIncome = stateBonusTax({ state, year, bonus, salary, status, federal });
  const ssRoom = Math.max(0, fed.socialSecurityWageBase - ytdWages);
  const socialSecurity = Math.min(bonus, ssRoom) * fed.socialSecurityRate;
  const overAddl = Math.max(0, ytdWages + bonus - Math.max(ytdWages, fed.additionalMedicareThreshold));
  const medicare = bonus * fed.medicareRate + overAddl * fed.additionalMedicareRate;
  // State payroll premiums on the bonus, respecting wage caps already reached this year.
  const payroll = statePayrollTaxes({ state, year, wages: ytdWages + bonus }).total - statePayrollTaxes({ state, year, wages: ytdWages }).total;
  const stateTax = stateIncome.amount + payroll;
  const net = bonus - federal - socialSecurity - medicare - stateTax;
  return {
    bonus, federal: round2(federal), socialSecurity: round2(socialSecurity), medicare: round2(medicare), state: round2(stateTax),
    stateIncome: round2(stateIncome.amount), statePayroll: round2(payroll), stateMethod: stateIncome.method, net: round2(net),
  };
}

export function salaryToHourly(salary, hoursPerWeek = 40, weeksPerYear = 52) {
  const hours = hoursPerWeek * weeksPerYear;
  return hours > 0 ? salary / hours : 0;
}

export function hourlyToSalary(rate, hoursPerWeek = 40, weeksPerYear = 52) {
  return rate * hoursPerWeek * weeksPerYear;
}

export function defaultYear(date = new Date()) {
  const y = date.getFullYear();
  if (FEDERAL[y]) return y;
  return y > YEARS[YEARS.length - 1] ? YEARS[YEARS.length - 1] : YEARS[0];
}

/**
 * Self-employed / 1099 estimate: self-employment tax, federal income tax (with half-SE deduction and
 * the 20% QBI deduction), state income tax, and quarterly estimated payments.
 */
export function calculateSelfEmployment({ year, status = 'single', state = 'texas', net = 0, w2Wages = 0, children = 0, applyQBI = true }) {
  const fed = federalData(year);
  const seBase = Math.max(0, net) * 0.9235;
  const ssRoom = Math.max(0, fed.socialSecurityWageBase - w2Wages);
  const seSocialSecurity = Math.min(seBase, ssRoom) * 0.124;
  const addlThreshold = status === 'mfj' ? 250000 : 200000;
  const seMedicare = seBase * 0.029 + Math.max(0, seBase - Math.max(0, addlThreshold - w2Wages)) * fed.additionalMedicareRate;
  const seTax = seSocialSecurity + seMedicare;
  const halfSE = (seSocialSecurity + seBase * 0.029) / 2;
  const agi = Math.max(0, net + w2Wages - halfSE);
  const taxableBeforeQBI = Math.max(0, agi - fed.standardDeduction[status]);
  // Simplified QBI: 20% of qualified business income, limited to 20% of taxable income.
  // Not applied above the income where service-business limits start to bite (~$200k single / ~$400k joint).
  const qbiLimit = status === 'mfj' ? 400000 : 200000;
  const qbi = applyQBI && taxableBeforeQBI <= qbiLimit ? Math.min(0.2 * Math.max(0, net - halfSE), 0.2 * taxableBeforeQBI) : 0;
  const fit = federalIncomeTax({ year, status, wages: agi - qbi, children });
  const sit = stateIncomeTax({ state, year, status, wages: STATES[state]?.qbiFlowsThrough ? agi - qbi : agi, exemptions: 1 + (status === 'mfj' ? 1 : 0) + children, children, fedTax: fit.tax });
  const total = seTax + fit.tax + sit.tax;
  return {
    net, seBase: round2(seBase), seSocialSecurity: round2(seSocialSecurity), seMedicare: round2(seMedicare), seTax: round2(seTax),
    halfSE: round2(halfSE), qbi: round2(qbi), agi: round2(agi), federal: round2(fit.tax), state: round2(sit.tax),
    total: round2(total), quarterly: round2(total / 4), setAsidePct: net > 0 ? total / net : 0, keep: round2(net - total),
    stateProvisional: sit.provisional,
  };
}
