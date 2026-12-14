// Money math for the loan, mortgage, savings, credit card, 401(k) and rent-vs-buy calculators.
// Runs at build time (tables on the pages) and in the browser (live results).
import { RETIREMENT_LIMITS } from './data/housing.js';

const r2 = (n) => Math.round(n * 100) / 100;

/** Fixed monthly payment for a fully amortizing loan. */
export function monthlyPayment(principal, annualRatePct, months) {
  if (principal <= 0 || months <= 0) return 0;
  const i = annualRatePct / 100 / 12;
  if (i === 0) return principal / months;
  return (principal * i) / (1 - Math.pow(1 + i, -months));
}

/** Amortize a loan with an optional extra monthly payment. Returns totals and a yearly schedule. */
export function amortize({ principal, ratePct, years, extraMonthly = 0 }) {
  const months = Math.round(years * 12);
  const payment = monthlyPayment(principal, ratePct, months);
  const i = ratePct / 100 / 12;
  let bal = principal, totalInterest = 0, m = 0;
  const yearly = [];
  let yInt = 0, yPrin = 0;
  while (bal > 0.005 && m < 1200) {
    const interest = bal * i;
    const prin = Math.min(bal, payment - interest + extraMonthly);
    bal -= prin; totalInterest += interest; m++;
    yInt += interest; yPrin += prin;
    if (m % 12 === 0 || bal <= 0.005) {
      yearly.push({ year: Math.ceil(m / 12), interest: r2(yInt), principal: r2(yPrin), balance: r2(Math.max(0, bal)) });
      yInt = 0; yPrin = 0;
    }
  }
  return { payment: r2(payment), months: m, totalInterest: r2(totalInterest), totalPaid: r2(principal + totalInterest), yearly };
}

/** Full monthly mortgage payment: principal & interest, property tax, insurance, PMI and HOA. */
export function mortgage({ price, downPct = 20, ratePct, years = 30, propertyTaxPct = 0.9, insuranceYear = 1800, hoaMonthly = 0, pmiPct = 0.5, extraMonthly = 0 }) {
  const down = price * (downPct / 100);
  const loan = Math.max(0, price - down);
  const a = amortize({ principal: loan, ratePct, years, extraMonthly });
  const tax = (price * propertyTaxPct) / 100 / 12;
  const insurance = insuranceYear / 12;
  // PMI on conventional loans with less than 20% down; it can be dropped at 78% loan-to-value.
  const pmi = downPct < 20 ? (loan * pmiPct) / 100 / 12 : 0;
  const total = a.payment + tax + insurance + pmi + hoaMonthly;
  return { down: r2(down), loan: r2(loan), principalInterest: a.payment, tax: r2(tax), insurance: r2(insurance), pmi: r2(pmi), hoa: r2(hoaMonthly), total: r2(total), totalInterest: a.totalInterest, months: a.months, yearly: a.yearly };
}

/** Highest home price whose full monthly payment fits a budget (binary search). */
export function affordablePrice({ monthlyBudget, downPct = 20, ratePct, years = 30, propertyTaxPct = 0.9, insuranceYear = 1800, hoaMonthly = 0, pmiPct = 0.5 }) {
  let lo = 0, hi = 10_000_000;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    const m = mortgage({ price: mid, downPct, ratePct, years, propertyTaxPct, insuranceYear: insuranceYear * (mid / 400000), hoaMonthly, pmiPct });
    if (m.total > monthlyBudget) hi = mid; else lo = mid;
  }
  return Math.floor(lo / 1000) * 1000;
}

/** Compound growth with monthly contributions. compounding: times per year (1, 4, 12, 365). */
export function compound({ principal = 0, monthly = 0, ratePct = 0, years = 10, compounding = 12 }) {
  const yearly = [];
  let bal = principal, contributed = principal;
  const perMonthGrowth = Math.pow(1 + ratePct / 100 / compounding, compounding / 12);
  for (let y = 1; y <= Math.round(years); y++) {
    for (let m = 0; m < 12; m++) { bal = bal * perMonthGrowth + monthly; contributed += monthly; }
    yearly.push({ year: y, balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed) });
  }
  return { balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed), yearly };
}

/** Credit card payoff with a fixed monthly payment. */
export function cardPayoff({ balance, aprPct, payment }) {
  const i = aprPct / 100 / 12;
  if (payment <= balance * i) return { months: Infinity, totalInterest: Infinity, neverPaysOff: true, minPayment: r2(balance * i + 1) };
  let bal = balance, interest = 0, m = 0;
  while (bal > 0.005 && m < 1200) { const int = bal * i; interest += int; bal = bal + int - payment; m++; }
  return { months: m, totalInterest: r2(interest), totalPaid: r2(balance + interest), neverPaysOff: false };
}

/** Monthly payment needed to clear a card balance in a set number of months. */
export function cardPaymentFor({ balance, aprPct, months }) {
  return r2(monthlyPayment(balance, aprPct, months));
}

/** 401(k) projection: yearly salary growth, employer match, IRS limit (latest known year carried forward). */
export function retirement({ age = 30, retireAge = 65, salary = 60000, contribPct = 6, matchPct = 50, matchUpToPct = 6, balance = 0, returnPct = 6, raisePct = 3, year = 2026 }) {
  const years = Math.max(0, Math.round(retireAge - age));
  const limitYears = Object.keys(RETIREMENT_LIMITS).map(Number);
  const yearly = [];
  let bal = balance, sal = salary, you = 0, employer = 0;
  for (let k = 0; k < years; k++) {
    const y = year + k, a = age + k;
    const L = RETIREMENT_LIMITS[Math.min(Math.max(y, limitYears[0]), limitYears[limitYears.length - 1])];
    const limit = L.k401 + (a >= 60 && a <= 63 ? L.catchUp60to63 : a >= 50 ? L.catchUp50 : 0);
    const yours = Math.min(sal * contribPct / 100, limit);
    const match = Math.min(contribPct, matchUpToPct) / 100 * sal * (matchPct / 100);
    bal = bal * (1 + returnPct / 100) + (yours + match) * (1 + returnPct / 100 / 2); // contributions arrive through the year
    you += yours; employer += match;
    yearly.push({ age: a + 1, balance: r2(bal), you: r2(you), employer: r2(employer) });
    sal *= 1 + raisePct / 100;
  }
  return { balance: r2(bal), you: r2(you), employer: r2(employer), growth: r2(bal - balance - you - employer), yearly, monthlyIncome4pct: r2(bal * 0.04 / 12) };
}

/**
 * Rent vs. buy: compares net worth after N years. The buyer owns home equity minus selling costs;
 * the renter invests the down payment, closing costs and any monthly savings versus owning.
 */
export function rentVsBuy({ price, downPct = 20, ratePct, years = 30, propertyTaxPct = 0.9, insuranceYear = 1800, maintenancePct = 1, hoaMonthly = 0, appreciationPct = 3, rent, rentIncreasePct = 3, investPct = 6, closingPct = 3, sellingPct = 6, horizon = 10 }) {
  const m = mortgage({ price, downPct, ratePct, years, propertyTaxPct, insuranceYear, hoaMonthly });
  const yearly = [];
  let home = price, renterPortfolio = m.down + price * closingPct / 100, rentNow = rent, breakEven = null;
  const i = ratePct / 100 / 12, n = years * 12;
  let bal = m.loan, ownCostTotal = 0, rentTotal = 0;
  for (let y = 1; y <= horizon; y++) {
    let ownYear = 0;
    for (let k = 0; k < 12; k++) {
      const monthIdx = (y - 1) * 12 + k;
      const pi = monthIdx < n ? m.principalInterest : 0;
      if (monthIdx < n) bal -= pi - bal * i;
      const owner = pi + (home * propertyTaxPct / 100 + insuranceYear + home * maintenancePct / 100) / 12 + hoaMonthly + (bal > price * 0.78 ? m.pmi : 0);
      ownYear += owner;
      renterPortfolio = renterPortfolio * (1 + investPct / 100 / 12) + (owner - rentNow);
      rentTotal += rentNow;
    }
    ownCostTotal += ownYear;
    home *= 1 + appreciationPct / 100;
    rentNow *= 1 + rentIncreasePct / 100;
    const buyerWorth = home * (1 - sellingPct / 100) - Math.max(0, bal);
    yearly.push({ year: y, buyer: r2(buyerWorth), renter: r2(renterPortfolio), home: r2(home), balance: r2(Math.max(0, bal)) });
    if (breakEven === null && buyerWorth > renterPortfolio) breakEven = y;
  }
  const last = yearly[yearly.length - 1];
  return { monthlyOwn: m.total, firstYearMaintenance: r2(price * maintenancePct / 100 / 12), buyer: last.buyer, renter: last.renter, winner: last.buyer > last.renter ? 'buy' : 'rent', breakEven, yearly, ownCostTotal: r2(ownCostTotal), rentTotal: r2(rentTotal) };
}

/**
 * Auto loan: most states charge sales tax on the price minus the trade-in; taxOnTradeIn=false taxes the full price
 * (a few states, such as California and Virginia, give no trade-in credit).
 * Fees and tax are financed; negative equity on the trade-in (owed > value) is rolled into the loan.
 */
export function autoLoan({ price = 35000, downPayment = 5000, tradeIn = 0, tradeOwed = 0, taxPct = 6, fees = 800, ratePct = 7, months = 60, taxOnTradeIn = true, extraMonthly = 0 }) {
  const taxable = taxOnTradeIn ? Math.max(0, price - tradeIn) : price;
  const tax = taxable * taxPct / 100;
  const loan = Math.max(0, price + tax + fees - downPayment - tradeIn + tradeOwed);
  const a = amortize({ principal: loan, ratePct, years: months / 12, extraMonthly });
  return { tax: r2(tax), loan: r2(loan), payment: a.payment, totalInterest: a.totalInterest, months: a.months, totalCost: r2(downPayment + tradeIn - tradeOwed + loan + a.totalInterest), upfront: r2(downPayment) };
}
