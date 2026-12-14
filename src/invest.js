// Investing and savings math: investment growth, retirement plan, savings goal, CD, APY, simple interest,
// ROI, CAGR, dividends and FIRE. Runs at build time (example tables) and in the browser (live results).

const r2 = (n) => Math.round(n * 100) / 100;
/** Monthly rate that compounds to a yearly effective rate. */
const monthlyOf = (annualPct) => Math.pow(1 + annualPct / 100, 1 / 12) - 1;

/**
 * Investment growth with regular contributions. ratePct is a yearly effective return.
 * frequency: 'monthly' or 'yearly'. timing: 'start' or 'end' of each period.
 */
export function investment({ initial = 0, contribution = 0, frequency = 'monthly', ratePct = 0, years = 10, timing = 'end', inflationPct = 0 }) {
  const n = Math.max(0, Math.round(years));
  const g = monthlyOf(ratePct);
  const yearly = [];
  let bal = initial, put = initial;
  for (let y = 1; y <= n; y++) {
    for (let m = 0; m < 12; m++) {
      const pay = frequency === 'yearly' ? (m === 0 ? contribution : 0) : contribution;
      if (timing === 'start') bal += pay;
      bal *= 1 + g;
      if (timing !== 'start') bal += pay;
      put += pay;
    }
    yearly.push({ year: y, balance: r2(bal), contributed: r2(put), growth: r2(bal - put) });
  }
  const real = bal / Math.pow(1 + inflationPct / 100, n);
  return { balance: r2(bal), contributed: r2(put), growth: r2(bal - put), real: r2(real), yearly };
}

/**
 * Retirement plan in today's dollars: contributions rise with inflation, so everything is shown in today's money.
 * Need = present value (at retirement) of the yearly income gap after Social Security/pension, paid until lifeExpectancy.
 */
export function retirementPlan({ age = 35, retireAge = 65, lifeExpectancy = 90, savings = 50000, monthly = 750, returnPct = 7, retireReturnPct = 5, inflationPct = 2.5, income = 60000, otherIncome = 20000 }) {
  const realPre = (1 + returnPct / 100) / (1 + inflationPct / 100) - 1;
  const realPost = (1 + retireReturnPct / 100) / (1 + inflationPct / 100) - 1;
  const yearsToGo = Math.max(0, Math.round(retireAge - age));
  const yearsIn = Math.max(1, Math.round(lifeExpectancy - retireAge));
  const g = Math.pow(1 + realPre, 1 / 12) - 1;
  const months = yearsToGo * 12;
  const growth = Math.pow(1 + g, months);
  const annuityFV = g === 0 ? months : (growth - 1) / g;
  const projected = savings * growth + monthly * annuityFV;
  const gap = Math.max(0, income - otherIncome);
  // Withdrawals at the start of each retirement year (annuity-due).
  const needed = realPost === 0 ? gap * yearsIn : gap * (1 - Math.pow(1 + realPost, -yearsIn)) / realPost * (1 + realPost);
  const shortfall = Math.max(0, needed - projected);
  const extraMonthly = months > 0 && shortfall > 0 ? shortfall / annuityFV : 0;
  // How long the projected savings last if you withdraw the gap each year.
  let bal = projected, lasts = 0;
  if (gap === 0) lasts = Infinity;
  else while (bal >= gap && lasts < 100) { bal = (bal - gap) * (1 + realPost); lasts++; }
  return {
    projected: r2(projected), nominal: r2(projected * Math.pow(1 + inflationPct / 100, yearsToGo)), needed: r2(needed),
    shortfall: r2(shortfall), surplus: r2(Math.max(0, projected - needed)), extraMonthly: r2(extraMonthly),
    lastsYears: lasts, runsOutAge: lasts === Infinity ? null : retireAge + lasts, onTrack: projected >= needed, gap: r2(gap), yearsIn,
  };
}

/** Monthly deposit needed to reach a savings goal. apyPct is the yearly effective rate. */
export function savingsGoal({ goal = 20000, initial = 0, apyPct = 4, years = 3 }) {
  const n = Math.max(1, Math.round(years * 12));
  const g = monthlyOf(apyPct);
  const fromStart = initial * Math.pow(1 + g, n);
  const factor = g === 0 ? n : (Math.pow(1 + g, n) - 1) / g;
  const monthly = Math.max(0, (goal - fromStart) / factor);
  const deposits = monthly * n;
  return { monthly: r2(monthly), deposits: r2(deposits + initial), interest: r2(Math.max(goal, fromStart) - deposits - initial), months: n, reachedAlready: fromStart >= goal };
}

/** Certificate of deposit: ending balance after a term in months, given the APY. */
export function cd({ deposit = 10000, apyPct = 4, months = 12 }) {
  const balance = deposit * Math.pow(1 + apyPct / 100, months / 12);
  return { balance: r2(balance), interest: r2(balance - deposit) };
}

/** APY from an APR (nominal rate) compounded n times a year, and back. */
export function apyFromApr(aprPct, n = 12) {
  if (n === Infinity) return (Math.exp(aprPct / 100) - 1) * 100;
  return (Math.pow(1 + aprPct / 100 / n, n) - 1) * 100;
}
export function aprFromApy(apyPct, n = 12) {
  if (n === Infinity) return Math.log(1 + apyPct / 100) * 100;
  return (Math.pow(1 + apyPct / 100, 1 / n) - 1) * n * 100;
}

/** Simple interest (on the principal only), with the compound-interest result for comparison. */
export function simpleInterest({ principal = 10000, ratePct = 5, years = 5 }) {
  const interest = principal * ratePct / 100 * years;
  const compoundBal = principal * Math.pow(1 + ratePct / 100, years);
  return { interest: r2(interest), total: r2(principal + interest), compoundInterest: r2(compoundBal - principal), difference: r2(compoundBal - principal - interest) };
}

/** Compound annual growth rate between two values. */
export function cagr({ start, end, years }) {
  if (start <= 0 || years <= 0 || end < 0) return 0;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

/** Return on investment, total and annualized. */
export function roi({ invested, returned, years = 0 }) {
  if (invested <= 0) return { gain: 0, roiPct: 0, annualPct: 0 };
  const gain = returned - invested;
  return { gain: r2(gain), roiPct: (gain / invested) * 100, annualPct: years > 0 ? cagr({ start: invested, end: returned, years }) : null };
}

/**
 * Dividend investing: yield stays constant on the share price, so dividends grow with the price.
 * drip: reinvest dividends. Contributions are added monthly.
 */
export function dividends({ initial = 10000, monthly = 0, yieldPct = 4, priceGrowthPct = 4, years = 20, drip = true }) {
  const n = Math.max(0, Math.round(years));
  const gp = monthlyOf(priceGrowthPct);
  const yearly = [];
  let value = initial, cash = 0, put = initial, totalDiv = 0;
  for (let y = 1; y <= n; y++) {
    let yearDiv = 0;
    for (let m = 0; m < 12; m++) {
      const div = value * yieldPct / 100 / 12;
      yearDiv += div;
      if (drip) value += div; else cash += div;
      value = value * (1 + gp) + monthly;
      put += monthly;
    }
    totalDiv += yearDiv;
    yearly.push({ year: y, value: r2(value), dividends: r2(yearDiv), contributed: r2(put) });
  }
  return { value: r2(value), cash: r2(cash), contributed: r2(put), totalDividends: r2(totalDiv), annualIncome: r2(value * yieldPct / 100), monthlyIncome: r2(value * yieldPct / 100 / 12), yearly };
}

/** FIRE (financial independence): target = yearly spending / withdrawal rate; years to reach it at a real return. */
export function fire({ expenses = 40000, savings = 50000, annualSavings = 25000, returnPct = 5, withdrawalPct = 4 }) {
  const target = expenses / (withdrawalPct / 100);
  const g = monthlyOf(returnPct);
  let bal = savings, m = 0;
  while (bal < target && m < 100 * 12) { bal = bal * (1 + g) + annualSavings / 12; m++; }
  return { target: r2(target), months: bal >= target ? m : null, years: bal >= target ? m / 12 : null, progressPct: Math.min(100, (savings / target) * 100) };
}
