// New Zealand take-home pay (PAYE, ACC, KiwiSaver, student loan, IETC), KiwiSaver projections and mortgage repayments.
import { NZ_TAX, NZ_YEAR, NZ_FREQUENCIES, NZ_MORTGAGE } from './data/nz.js';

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

export const nzIncomeTax = (income, year = NZ_YEAR) => bandTax(Math.max(0, income), NZ_TAX[year].brackets);

export function accLevy(income, year = NZ_YEAR) {
  const a = NZ_TAX[year].acc;
  return Math.min(Math.max(0, income), a.max) * a.rate;
}

export function ietc(income, year = NZ_YEAR) {
  const c = NZ_TAX[year].ietc;
  if (income < c.from) return 0;
  return Math.max(0, c.amount - Math.max(0, income - c.fullTo) * c.abate);
}

export function nzStudentLoan(income, year = NZ_YEAR) {
  const s = NZ_TAX[year].studentLoan;
  return Math.max(0, income - s.threshold) * s.rate;
}

/** ESCT rate for an employee, based on salary plus employer contributions. */
export function esctRate(income, employerPct, year = NZ_YEAR) {
  const total = income * (1 + employerPct / 100);
  return NZ_TAX[year].esct.find(([upper]) => total <= upper)[1];
}

/**
 * Take-home pay for a New Zealand employee on tax code M (or ME with the independent earner tax credit).
 * kiwisaverPct: employee KiwiSaver rate (0 if not a member). studentLoan: true for tax code M SL.
 */
export function calculateNzPay({
  year = NZ_YEAR, frequency = 'fortnightly', mode = 'salary', salary = 0, rate = 0, hoursPerWeek = 40,
  overtimeHours = 0, overtimeRate = 1.5, kiwisaverPct = 3.5, studentLoan = false, ietcEligible = false,
}) {
  const t = NZ_TAX[year];
  const gross = mode === 'hourly' ? (rate * hoursPerWeek + rate * overtimeRate * overtimeHours) * 52 : salary;
  const tax = Math.max(0, nzIncomeTax(gross, year) - (ietcEligible ? ietc(gross, year) : 0));
  const acc = accLevy(gross, year);
  const ks = gross * Math.max(0, kiwisaverPct) / 100;
  const sl = studentLoan ? nzStudentLoan(gross, year) : 0;
  const net = gross - tax - acc - ks - sl;
  const annual = { gross, tax, acc, kiwisaver: ks, studentLoan: sl, net };
  const n = NZ_FREQUENCIES[frequency].perYear;
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / n)]));
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  // Employer KiwiSaver: compulsory 3.5% when you contribute, less ESCT.
  const employerGross = kiwisaverPct > 0 ? gross * t.kiwisaver.employer / 100 : 0;
  const employerNet = employerGross * (1 - esctRate(gross, t.kiwisaver.employer, year));
  const f = (x) => nzIncomeTax(x, year) + accLevy(x, year);
  return {
    annual, perCheck,
    employer: { gross: r2(employerGross), net: r2(employerNet) },
    ietc: ietcEligible ? r2(ietc(gross, year)) : 0,
    effectiveRate: gross ? (tax + acc) / gross : 0,
    marginalRate: f(gross + 100) / 100 - f(gross) / 100,
  };
}

/**
 * KiwiSaver balance at retirement: employee and employer contributions, government contribution, growth.
 * returnPct is after fees and tax. Salary grows by salaryGrowthPct each year.
 */
export function kiwisaver({ age = 30, retireAge = 65, balance = 10000, salary = 70000, employeePct = 3.5, employerPct = 3.5, returnPct = 5, salaryGrowthPct = 2.5, year = NZ_YEAR }) {
  const t = NZ_TAX[year].kiwisaver;
  const years = Math.max(0, Math.round(retireAge - age));
  let bal = balance, pay = salary, contributed = 0, gov = 0, employer = 0;
  const yearly = [];
  for (let y = 1; y <= years; y++) {
    const own = pay * employeePct / 100;
    const emp = pay * employerPct / 100 * (1 - esctRate(pay, employerPct, year));
    const g = age + y - 1 >= 16 && pay <= t.govIncomeCap ? Math.min(own * t.govRate, t.govMax) : 0;
    const add = own + emp + g;
    bal = bal * (1 + returnPct / 100) + add * (1 + returnPct / 200);
    contributed += own; employer += emp; gov += g;
    yearly.push({ year: age + y, balance: r2(bal), contributed: r2(contributed + employer + gov) });
    pay *= 1 + salaryGrowthPct / 100;
  }
  const own0 = salary * employeePct / 100;
  return {
    balance: r2(bal), years, contributed: r2(contributed), employer: r2(employer), government: r2(gov),
    growth: r2(bal - balance - contributed - employer - gov),
    govThisYear: r2(salary <= t.govIncomeCap ? Math.min(own0 * t.govRate, t.govMax) : 0),
    // Value in today's dollars, using salary growth as a stand-in for inflation.
    today: r2(bal / Math.pow(1 + salaryGrowthPct / 100, years)),
    yearly,
  };
}

const PER_YEAR = { weekly: 52, fortnightly: 26, monthly: 12 };

/** NZ mortgage repayments weekly, fortnightly or monthly. NZ has no stamp duty. */
export function nzMortgage({ price, depositPct = 20, ratePct = NZ_MORTGAGE.rate, years = 30, frequency = 'monthly' }) {
  const deposit = price * depositPct / 100;
  const loan = Math.max(0, price - deposit);
  const perYear = PER_YEAR[frequency] || 12;
  const n = years * perYear, i = ratePct / 100 / perYear;
  const payment = loan <= 0 ? 0 : i === 0 ? loan / n : (loan * i) / (1 - Math.pow(1 + i, -n));
  return { deposit: r2(deposit), loan: r2(loan), payment: r2(payment), ltv: price ? loan / price : 0, totalInterest: r2(payment * n - loan), perYear };
}
