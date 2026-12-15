// Irish take-home pay (income tax, USC, PRSI), stamp duty and mortgage repayments. Used in the browser and at build time.
import { IE_TAX, IE_YEAR, IE_FREQUENCIES, IE_STAMP_DUTY, IE_MORTGAGE } from './data/ireland.js';

const r2 = (n) => Math.round(n * 100) / 100;

function bandTax(amount, bands) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of bands) {
    if (amount <= lower) break;
    tax += (Math.min(amount, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/** Income tax after credits. status: single, married (one income) or singleParent. */
export function ieIncomeTax(income, { status = 'single', rent = false, year = IE_YEAR } = {}) {
  const t = IE_TAX[year];
  const band = t.band[status] ?? t.band.single;
  const gross = bandTax(Math.max(0, income), [[band, 0.2], [Infinity, 0.4]]);
  const c = t.credits;
  // The employee (PAYE) credit cannot be more than 20% of employment income.
  const credits = c.personal * (status === 'married' ? 2 : 1) + Math.min(c.employee, income * 0.2)
    + (status === 'singleParent' ? c.singleParent : 0) + (rent ? c.rent * (status === 'married' ? 2 : 1) : 0);
  return Math.max(0, gross - credits);
}

export function usc(income, year = IE_YEAR) {
  const u = IE_TAX[year].usc;
  return income <= u.exempt ? 0 : bandTax(income, u.bands);
}

/** Employee PRSI on yearly earnings, worked out week by week (same pay every week). */
export function prsi(income, year = IE_YEAR) {
  const p = IE_TAX[year].prsi;
  const week = income / 52;
  if (week <= p.exemptWeekly) return 0;
  const credit = week <= p.creditTo ? Math.max(0, p.creditMax - (week - p.exemptWeekly) / 6) : 0;
  return Math.max(0, week * p.rate - credit) * 52;
}

/**
 * Take-home pay for an Irish employee (PAYE). mode 'salary' or 'hourly'.
 * pensionPct: employee pension contribution, which gets income tax relief but not USC or PRSI relief.
 */
export function calculateIePay({
  year = IE_YEAR, frequency = 'monthly', status = 'single', mode = 'salary', salary = 0,
  rate = 0, hoursPerWeek = 39, overtimeHours = 0, overtimeRate = 1.5, pensionPct = 0, rent = false,
}) {
  year = Number(year) || IE_YEAR;
  const gross = mode === 'hourly' ? (rate * hoursPerWeek + rate * overtimeRate * overtimeHours) * 52 : salary;
  const pension = gross * Math.min(Math.max(pensionPct, 0), 100) / 100;
  const tax = ieIncomeTax(gross - pension, { status, rent, year });
  const uscAmt = usc(gross, year);
  const prsiAmt = prsi(gross, year);
  const net = gross - pension - tax - uscAmt - prsiAmt;
  const annual = { gross, tax, usc: uscAmt, prsi: prsiAmt, pension, net };
  const n = IE_FREQUENCIES[frequency].perYear;
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / n)]));
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const f = (x) => ieIncomeTax(x - pension, { status, rent, year }) + usc(x, year) + prsi(x, year);
  return {
    annual, perCheck,
    effectiveRate: gross ? (tax + uscAmt + prsiAmt) / gross : 0,
    marginalRate: f(gross + 100) / 100 - f(gross) / 100,
  };
}

export function ieStampDuty(price) {
  return r2(bandTax(price, IE_STAMP_DUTY));
}

/** Repayment per period for a loan over years with perYear payments a year. */
export function repayment(loan, ratePct, years, perYear = 12) {
  const n = years * perYear, i = ratePct / 100 / perYear;
  if (loan <= 0 || n <= 0) return 0;
  return i === 0 ? loan / n : (loan * i) / (1 - Math.pow(1 + i, -n));
}

/** Irish mortgage: repayments, stamp duty, and the Central Bank loan-to-income limit when income is given. */
export function ieMortgage({ price, depositPct = 10, ratePct = IE_MORTGAGE.rate, years = 30, income = 0, firstTime = true }) {
  const deposit = price * depositPct / 100;
  const loan = Math.max(0, price - deposit);
  const payment = repayment(loan, ratePct, years);
  const duty = ieStampDuty(price);
  const maxLoan = income > 0 ? income * (firstTime ? IE_MORTGAGE.lti.firstTime : IE_MORTGAGE.lti.secondTime) : 0;
  return {
    deposit: r2(deposit), loan: r2(loan), payment: r2(payment), ltv: price ? loan / price : 0,
    stampDuty: duty, cashNeeded: r2(deposit + duty), maxLoan: r2(maxLoan),
    totalInterest: r2(payment * years * 12 - loan),
  };
}
