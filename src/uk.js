// UK take-home pay, property transaction tax and mortgage repayments. Pure functions, used in the browser and at build time.
import { UK_TAX, UK_YEAR, UK_FREQUENCIES, UK_NATIONS, PROPERTY_TAX, UK_MORTGAGE } from './data/uk.js';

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

export function personalAllowance(income, year = UK_YEAR) {
  const t = UK_TAX[year];
  return Math.max(0, t.personalAllowance - Math.max(0, income - t.taperFrom) / 2);
}

export function ukIncomeTax(income, { scotland = false, year = UK_YEAR } = {}) {
  const t = UK_TAX[year];
  const taxable = Math.max(0, income - personalAllowance(income, year));
  return bandTax(taxable, scotland ? t.scotland : t.ruk);
}

export function nationalInsurance(earnings, year = UK_YEAR) {
  const n = UK_TAX[year].ni;
  return Math.max(0, Math.min(earnings, n.uel) - n.pt) * n.main + Math.max(0, earnings - n.uel) * n.upper;
}

export function studentLoan(earnings, plan, postgrad = false, year = UK_YEAR) {
  const t = UK_TAX[year];
  const p = t.studentLoans[plan];
  const main = p ? Math.max(0, earnings - p.threshold) * p.rate : 0;
  const pg = postgrad ? Math.max(0, earnings - t.postgrad.threshold) * t.postgrad.rate : 0;
  return main + pg;
}

/**
 * Take-home pay for a UK employee on the standard tax code (1257L).
 * scotland: Scottish taxpayer. mode 'salary' or 'hourly' (rate, hoursPerWeek, overtimeHours at overtimeRate x).
 * pensionPct: employee pension through a net pay arrangement (reduces income tax, not NI).
 * sacrifice: true if the pension is salary sacrifice (reduces NI and student loan too).
 */
export function calculateUkPay({
  year = UK_YEAR, frequency = 'monthly', scotland = false, mode = 'salary', salary = 0,
  rate = 0, hoursPerWeek = 37.5, overtimeHours = 0, overtimeRate = 1.5,
  pensionPct = 0, sacrifice = false, plan = 'none', postgrad = false,
}) {
  const gross = mode === 'hourly' ? (rate * hoursPerWeek + rate * overtimeRate * overtimeHours) * 52 : salary;
  const pension = gross * Math.min(Math.max(pensionPct, 0), 100) / 100;
  const niPay = sacrifice ? gross - pension : gross;
  const taxablePay = gross - pension;
  const tax = ukIncomeTax(taxablePay, { scotland, year });
  const ni = nationalInsurance(niPay, year);
  const loan = studentLoan(niPay, plan, postgrad, year);
  const net = gross - pension - tax - ni - loan;
  const annual = { gross, tax, ni, studentLoan: loan, pension, net };
  const n = UK_FREQUENCIES[frequency].perYear;
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / n)]));
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const f = (x) => ukIncomeTax(x, { scotland, year }) + nationalInsurance(x, year);
  return {
    annual, perCheck,
    allowance: personalAllowance(taxablePay, year),
    effectiveRate: gross ? (tax + ni) / gross : 0,
    marginalRate: f(taxablePay + 1) - f(taxablePay),
  };
}

/**
 * Property transaction tax on a home: SDLT (England, Northern Ireland), LBTT (Scotland) or LTT (Wales).
 * Returns { tax, standard, saving, firstTimeApplied, surcharge }.
 */
export function propertyTax({ nation, price, firstTime = false, additional = false }) {
  const t = PROPERTY_TAX[UK_NATIONS[nation].tax];
  const standard = bandTax(price, t.bands);
  let tax = standard, firstTimeApplied = false, surcharge = 0;
  if (additional) {
    const a = t.additional;
    if (a.surcharge) surcharge = price * a.surcharge;
    else if (a.flat) surcharge = price * a.flat;
    else if (a.bands) surcharge = bandTax(price, a.bands) - standard;
    tax = standard + surcharge;
  } else if (firstTime && t.firstTime && (!t.firstTime.maxPrice || price <= t.firstTime.maxPrice)) {
    const ft = bandTax(price, t.firstTime.bands);
    if (ft < standard) { tax = ft; firstTimeApplied = true; }
  }
  return { tax: r2(tax), standard: r2(standard), saving: r2(Math.max(0, standard - tax)), firstTimeApplied, surcharge: r2(surcharge) };
}

export function monthlyRepayment(loan, ratePct, years) {
  const n = years * 12, i = ratePct / 1200;
  if (loan <= 0) return 0;
  return i === 0 ? loan / n : (loan * i) / (1 - Math.pow(1 + i, -n));
}

export function ukMortgage({ nation, price, depositPct = 10, ratePct = UK_MORTGAGE.rate, years = 25, firstTime = false, additional = false, interestOnly = false }) {
  const deposit = price * depositPct / 100;
  const loan = Math.max(0, price - deposit);
  const payment = interestOnly ? loan * ratePct / 1200 : monthlyRepayment(loan, ratePct, years);
  const tax = propertyTax({ nation, price, firstTime, additional });
  return {
    deposit: r2(deposit), loan: r2(loan), payment: r2(payment), ltv: price ? loan / price : 0,
    tax, cashNeeded: r2(deposit + tax.tax),
    totalInterest: r2(interestOnly ? payment * years * 12 : payment * years * 12 - loan),
  };
}
