// Paycheck engine. Pure functions, no DOM. Runs in the browser and in Node (tests, build-time examples).
import { FEDERAL, YEARS } from './data/federal.js';
import { STATES } from './data/states.js';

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

export function stateIncomeTax({ state, year, status, wages, exemptions = 1 }) {
  const st = STATES[state];
  if (!st || st.tax.type === 'none') return { tax: 0, provisional: false };
  const years = st.tax.years;
  const y = years[year] || years[Math.max(...Object.keys(years).map(Number))];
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
  if (st.tax.type === 'brackets') {
    const taxable = Math.max(0, wages - (y.standardDeduction?.[status] || 0) - (y.exemption || 0) * exemptions);
    return { tax: taxFromBrackets(taxable, y.brackets[status]), taxable, provisional: !!y.provisional };
  }
  return { tax: 0, provisional: false };
}

export function stateFlatSupplementalRate(state, year) {
  const st = STATES[state];
  if (!st || st.tax.type === 'none') return 0;
  const years = st.tax.years;
  const y = years[year] || years[Math.max(...Object.keys(years).map(Number))];
  return y.rate || 0;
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
  const sit = stateIncomeTax({ state, year, status, wages: fedWages, exemptions: stateExemptions ?? defaultExemptions });
  const local = fedWages * (localRatePct / 100);
  const postTax = postTaxPerCheck * periods;

  const totalTaxes = fit.tax + socialSecurity + medicare + sit.tax + local;
  const net = gross - k401 - health - totalTaxes - postTax;

  const annual = {
    gross, federal: fit.tax, socialSecurity, medicare, state: sit.tax, local,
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
    hourly: g,
  };
}

// Bonus / supplemental wages: flat 22% federal method (under $1M), FICA, and state flat rate.
export function calculateBonus({ year, state = 'texas', bonus = 0, ytdWages = 0 }) {
  const fed = federalData(year);
  const federal = bonus * fed.supplementalRate;
  const ssRoom = Math.max(0, fed.socialSecurityWageBase - ytdWages);
  const socialSecurity = Math.min(bonus, ssRoom) * fed.socialSecurityRate;
  const overAddl = Math.max(0, ytdWages + bonus - Math.max(ytdWages, fed.additionalMedicareThreshold));
  const medicare = bonus * fed.medicareRate + overAddl * fed.additionalMedicareRate;
  const stateTax = bonus * stateFlatSupplementalRate(state, year);
  const net = bonus - federal - socialSecurity - medicare - stateTax;
  return { bonus, federal: round2(federal), socialSecurity: round2(socialSecurity), medicare: round2(medicare), state: round2(stateTax), net: round2(net) };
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
