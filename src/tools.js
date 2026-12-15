// Math for the amortization, affordability, refinance, extra payment, debt-to-income, credit card interest,
// inflation and sales tax calculators. Shared by the build (example tables) and the browser (live results).
import { CPI } from './data/cpi.js';
import { CA_MORTGAGE } from './data/canada-housing.js';

const r2 = (n) => Math.round(n * 100) / 100;

/** Monthly interest rate. Canadian fixed mortgages compound twice a year ("semi"); everything else monthly. */
export function monthlyRate(ratePct, compounding = 'monthly') {
  const r = ratePct / 100;
  return compounding === 'semi' ? Math.pow(1 + r / 2, 1 / 6) - 1 : r / 12;
}

/** Payment for a loan at monthly rate i over n months. */
export function paymentAt(principal, i, n) {
  if (principal <= 0 || n <= 0) return 0;
  return i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));
}

/** Loan amount a monthly payment supports at monthly rate i over n months. */
export function principalFor(payment, i, n) {
  if (payment <= 0 || n <= 0) return 0;
  return i === 0 ? payment * n : (payment * (1 - Math.pow(1 + i, -n))) / i;
}

/**
 * Full amortization schedule, month by month and year by year.
 * Extra payments: a fixed amount every month, an amount once a year (in month 12, 24…) and a one-off lump sum in month 1.
 */
export function amortization({ principal, ratePct, years, extraMonthly = 0, extraYearly = 0, lumpSum = 0, compounding = 'monthly' }) {
  const n = Math.round(years * 12);
  const i = monthlyRate(ratePct, compounding);
  const payment = paymentAt(principal, i, n);
  let bal = principal, m = 0, totalInterest = 0;
  const monthly = [], yearly = [];
  let yInt = 0, yPrin = 0;
  while (bal > 0.005 && m < 1200) {
    m++;
    const interest = bal * i;
    const extra = extraMonthly + (m % 12 === 0 ? extraYearly : 0) + (m === 1 ? lumpSum : 0);
    const prin = Math.min(bal, payment - interest + extra);
    bal -= prin; totalInterest += interest; yInt += interest; yPrin += prin;
    monthly.push({ month: m, payment: r2(prin + interest), interest: r2(interest), principal: r2(prin), balance: r2(Math.max(0, bal)) });
    if (m % 12 === 0 || bal <= 0.005) {
      yearly.push({ year: Math.ceil(m / 12), interest: r2(yInt), principal: r2(yPrin), balance: r2(Math.max(0, bal)) });
      yInt = 0; yPrin = 0;
    }
  }
  return { payment: r2(payment), months: m, totalInterest: r2(totalInterest), totalPaid: r2(principal + totalInterest), monthly, yearly };
}

/** What extra payments save compared with the regular schedule. */
export function extraPayment({ principal, ratePct, years, extraMonthly = 0, extraYearly = 0, lumpSum = 0, compounding = 'monthly' }) {
  const base = amortization({ principal, ratePct, years, compounding });
  const fast = amortization({ principal, ratePct, years, extraMonthly, extraYearly, lumpSum, compounding });
  return {
    payment: base.payment, baseMonths: base.months, months: fast.months, monthsSaved: base.months - fast.months,
    baseInterest: base.totalInterest, interest: fast.totalInterest, interestSaved: r2(base.totalInterest - fast.totalInterest),
  };
}

/**
 * Refinance: compares keeping the current loan with a new one. Closing costs are paid up front, or rolled into the new loan.
 * Break-even: months until the monthly savings repay the closing costs.
 */
export function refinance({ balance, currentRatePct, remainingYears, newRatePct, newYears = 30, closingCosts = 0, rollCosts = false }) {
  const oldA = amortization({ principal: balance, ratePct: currentRatePct, years: remainingYears });
  const newLoan = balance + (rollCosts ? closingCosts : 0);
  const newA = amortization({ principal: newLoan, ratePct: newRatePct, years: newYears });
  const savings = oldA.payment - newA.payment;
  const upfront = rollCosts ? 0 : closingCosts;
  const breakEven = savings > 0 && closingCosts > 0 ? Math.ceil(closingCosts / savings) : savings > 0 ? 0 : null;
  const lifetime = r2(oldA.totalInterest - (newA.totalInterest + upfront));
  return { oldPayment: oldA.payment, newPayment: newA.payment, monthlySavings: r2(savings), breakEven, oldInterest: oldA.totalInterest, newInterest: newA.totalInterest, newLoan: r2(newLoan), lifetimeSavings: lifetime };
}

/**
 * How much home a household can afford with lender payment-to-income ratios.
 * front: share of gross monthly income for housing (payment + property tax + insurance + HOA/heating).
 * back: share of gross income for housing plus all other debt payments.
 * assessRatePct: the rate the lender tests the payment at (stress test); the real payment uses ratePct.
 * pmiPct: yearly mortgage insurance on the loan below 20% down (U.S.). insurancePremiums: Canadian CMHC table, added to the loan.
 */
export function affordability({ income, debts = 0, down, ratePct, assessRatePct = ratePct, years = 30, front = 28, back = 36, taxPct = 0, insuranceYear = 0, otherMonthly = 0, pmiPct = 0, insurancePremiums = null, compounding = 'monthly', minDown = null }) {
  const gross = income / 12;
  const budget = Math.max(0, Math.min(gross * front / 100, gross * back / 100 - debts));
  const n = Math.round(years * 12);
  const iTest = monthlyRate(assessRatePct, compounding), iReal = monthlyRate(ratePct, compounding);
  const cost = (price) => {
    let loan = Math.max(0, price - down);
    const ltv = price > 0 ? loan / price : 0;
    let premium = 0;
    if (insurancePremiums && ltv > 0.8) {
      const row = insurancePremiums.find(([max]) => ltv <= max + 1e-9);
      premium = row ? loan * row[1] : Infinity;
      loan += premium;
    }
    const pmi = pmiPct && ltv > 0.8 ? loan * pmiPct / 100 / 12 : 0;
    const extras = price * taxPct / 100 / 12 + insuranceYear / 12 + otherMonthly + pmi;
    return { loan, premium, pmi, extras, test: paymentAt(loan, iTest, n) + extras, real: paymentAt(loan, iReal, n) + extras };
  };
  let lo = down, hi = down + 50_000_000;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    const ok = cost(mid).test <= budget && (!minDown || down >= minDown(mid));
    if (ok) lo = mid; else hi = mid;
  }
  const price = Math.floor(lo / 1000) * 1000;
  const c = cost(price);
  return { budget: r2(budget), price, loan: r2(c.loan), premium: r2(c.premium), payment: r2(c.real), testPayment: r2(c.test), pmi: r2(c.pmi), extras: r2(c.extras), frontLimit: r2(gross * front / 100), backLimit: r2(gross * back / 100 - debts) };
}

/** Canadian minimum down payment: 5% of the first $500,000, 10% of the rest; 20% from $1.5 million (no insurance). */
export function caMinDown(price) {
  const m = CA_MORTGAGE.minDown;
  if (price >= CA_MORTGAGE.insuredPriceCap) return price * m.uninsuredRate;
  return Math.min(price, m.firstTier) * m.firstRate + Math.max(0, price - m.firstTier) * m.secondRate;
}

/** Country rules on top of affordability(): U.S. ratios and PMI, Canadian GDS/TDS and stress test, Australian buffer. */
export function affordFor(country, d) {
  const years = Number(d.years) || 30;
  if (country === 'ca') {
    const testRate = Math.max(d.ratePct + 2, 5.25);
    return { testRate, ...affordability({ ...d, years, front: 39, back: 44, assessRatePct: testRate, compounding: 'semi', insurancePremiums: CA_MORTGAGE.premiums, minDown: caMinDown }) };
  }
  if (country === 'au') {
    const testRate = d.ratePct + 3;
    const share = Number(d.share) || 30;
    return { testRate, ...affordability({ ...d, years, front: share, back: share, assessRatePct: testRate }) };
  }
  const [front, back] = String(d.ratio || '28/36').split('/').map(Number);
  return affordability({ ...d, years, front, back, pmiPct: 0.5 });
}

/** UK / Ireland style: lenders cap the loan at a multiple of income. */
export function affordMultiple({ income, multiple = 4.5, deposit = 0, ratePct, years = 25, debts = 0 }) {
  // Lenders reduce the loan for regular debt payments: roughly a year of payments times the multiple.
  const loan = Math.max(0, income * multiple - debts * 12 * multiple);
  const i = monthlyRate(ratePct);
  return { loan: r2(loan), price: r2(loan + deposit), payment: r2(paymentAt(loan, i, Math.round(years * 12))), stressPayment: r2(paymentAt(loan, monthlyRate(ratePct + 3), Math.round(years * 12))) };
}

/** Debt-to-income ratio. front: housing only; back: all monthly debts. */
export function dti({ income, housing = 0, car = 0, student = 0, cards = 0, other = 0 }) {
  const gross = income / 12;
  const total = housing + car + student + cards + other;
  const back = gross > 0 ? total / gross * 100 : 0;
  const front = gross > 0 ? housing / gross * 100 : 0;
  const rating = back <= 36 ? 'good' : back <= 43 ? 'ok' : back <= 50 ? 'high' : 'very-high';
  return { gross: r2(gross), total: r2(total), front: r2(front), back: r2(back), rating, room36: r2(gross * 0.36 - total), room43: r2(gross * 0.43 - total) };
}

/**
 * Credit card interest. Cards charge a daily rate (APR ÷ 365) on the average daily balance.
 * payment: fixed monthly payment (0 = minimum payment of minPct% of the balance plus interest, at least minFloor).
 */
export function cardInterest({ balance, aprPct, days = 30, payment = 0, minPct = 1, minFloor = 25 }) {
  const daily = aprPct / 100 / 365;
  const thisMonth = balance * daily * days;
  let bal = balance, interest = 0, m = 0, first = 0;
  const pay = (b, int) => (payment > 0 ? payment : Math.max(Math.min(minFloor, b + int), b * minPct / 100 + int));
  while (bal > 0.005 && m < 1200) {
    const int = bal * (aprPct / 100 / 12);
    const p = Math.min(bal + int, pay(bal, int));
    if (m === 0) first = p;
    if (p <= int + 0.001) return { daily: daily * 100, thisMonth: r2(thisMonth), perYear: r2(balance * aprPct / 100), firstPayment: r2(p), months: Infinity, totalInterest: Infinity, never: true };
    bal = bal + int - p; interest += int; m++;
  }
  return { daily: daily * 100, thisMonth: r2(thisMonth), perYear: r2(balance * aprPct / 100), firstPayment: r2(first), months: m, totalInterest: r2(interest), never: false };
}

/** Inflation between two years using yearly average CPI. */
export function inflation({ amount, from, to, country = 'us' }) {
  const s = CPI[country];
  const a = s[from], b = s[to];
  if (!a || !b) return null;
  const value = amount * b / a;
  const years = Math.abs(to - from);
  return { value: r2(value), change: r2((b / a - 1) * 100), yearly: years ? r2((Math.pow(b / a, 1 / years) - 1) * 100) : 0, years };
}

export function cpiYears(country = 'us') {
  return Object.keys(CPI[country]).map(Number).sort((x, y) => x - y);
}

/** Sales tax on a price (add) or the tax inside a total (remove). */
export function salesTax({ amount, ratePct, mode = 'add' }) {
  const net = mode === 'add' ? amount : amount / (1 + ratePct / 100);
  const tax = net * ratePct / 100;
  return { net: r2(net), tax: r2(tax), gross: r2(net + tax) };
}

/** UK write-off periods in years (England/Wales plans; Plan 4 is Scotland). */
export const STUDENT_WRITE_OFF = { plan1: 25, plan2: 30, plan4: 30, plan5: 40, postgrad: 30 };

/**
 * Student loan payoff with income-based repayments (UK plans, Australian HELP, NZ student loan).
 * repayFor(income): the compulsory repayment for a year's income. Income grows each year; the balance grows with
 * interest or indexation. Stops when repaid or written off.
 */
export function studentLoanPayoff({ balance, income, ratePct = 0, growthPct = 3, writeOffYears = 0, repayFor }) {
  let bal = balance, inc = income, paid = 0, y = 0;
  const rows = [];
  while (bal > 0.5 && y < 60 && (!writeOffYears || y < writeOffYears)) {
    y++;
    bal *= 1 + ratePct / 100;
    const pay = Math.min(bal, repayFor(inc));
    bal -= pay; paid += pay;
    rows.push({ year: y, income: r2(inc), repaid: r2(pay), balance: r2(Math.max(0, bal)) });
    inc *= 1 + growthPct / 100;
  }
  return { years: y, totalPaid: r2(paid), writtenOff: bal > 0.5 ? r2(bal) : 0, cleared: bal <= 0.5, firstYear: rows[0] ? rows[0].repaid : 0, rows };
}
