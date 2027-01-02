// India, South Africa and Singapore: official tax data and the take-home pay / income tax maths.
// Shared by the build (page tables) and the browser (calculators), so both always match.
//
// Sources:
// - India: Finance Act 2025 slabs, unchanged by Budget 2026 for FY 2026-27 (AY 2027-28), first year of the Income-tax Act 2025.
// - South Africa: SARS rates of tax for individuals, 2027 tax year (1 March 2026 - 28 February 2027), Budget 2026.
// - Singapore: IRAS resident tax rates from YA 2024 (no rebate announced for YA 2027), CPF rates from 1 January 2026.

const r2 = (n) => Math.round(n * 100) / 100;

export function bandTax(amount, bands) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of bands) {
    if (amount <= lower) break;
    tax += (Math.min(amount, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}
const marginalOf = (amount, bands) => (bands.find(([upper]) => amount <= upper) || bands[bands.length - 1])[1];

// ---------------- India ----------------

export const IN_TAX = {
  label: 'FY 2026-27', ay: 'AY 2027-28',
  newSlabs: [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]],
  newStd: 75000, newRebateLimit: 1200000, newRebateMax: 60000,
  oldSlabs: {
    below60: [[250000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]],
    senior: [[300000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]],
    superSenior: [[500000, 0], [1000000, 0.2], [Infinity, 0.3]],
  },
  oldStd: 50000, oldRebateLimit: 500000, oldRebateMax: 12500,
  cess: 0.04,
  surcharge: [[5000000, 0.1], [10000000, 0.15], [20000000, 0.25], [50000000, 0.37]],
  newSurchargeCap: 0.25,
  limits: { c80: 150000, nps: 50000, homeInterest: 200000 },
  pf: { rate: 0.12, wageCap: 15000 },
  professionalTax: 2500,
  homeLoanRate: 8.5, carLoanRate: 9.5,
};

function inSurcharge(income, tax, slabsTax, regime) {
  // Surcharge on tax, with marginal relief at each threshold: tax + surcharge may not exceed
  // the tax (with surcharge) at the threshold plus the income above the threshold.
  let rate = 0, threshold = 0;
  for (const [lim, r] of IN_TAX.surcharge) if (income > lim) { rate = r; threshold = lim; }
  if (regime === 'new') rate = Math.min(rate, IN_TAX.newSurchargeCap);
  if (!rate) return 0;
  let s = tax * rate;
  const prevRate = IN_TAX.surcharge.filter(([lim]) => lim < threshold).reduce((a, [, r]) => r, 0);
  const atThreshold = slabsTax(threshold) * (1 + (regime === 'new' ? Math.min(prevRate, IN_TAX.newSurchargeCap) : prevRate));
  s = Math.min(s, Math.max(0, atThreshold + (income - threshold) - tax));
  return s;
}

/**
 * Income tax for a resident individual in India. income: gross salary or total income for the year.
 * Old regime deductions: c80 (80C), d80 (80D health insurance), nps (80CCD(1B)), hra (exempt HRA), homeInterest (section 24b), other.
 */
export function inIncomeTax({ income = 0, regime = 'new', age = 'below60', salaried = true, c80 = 0, d80 = 0, nps = 0, hra = 0, homeInterest = 0, other = 0, professionalTax = 0 }) {
  const T = IN_TAX, L = T.limits;
  let std = 0, deductions = 0, slabs;
  if (regime === 'new') {
    std = salaried ? Math.min(T.newStd, income) : 0;
    slabs = T.newSlabs;
  } else {
    std = salaried ? Math.min(T.oldStd, income) : 0;
    deductions = Math.min(c80, L.c80) + d80 + Math.min(nps, L.nps) + hra + Math.min(homeInterest, L.homeInterest) + other + professionalTax;
    slabs = T.oldSlabs[age] || T.oldSlabs.below60;
  }
  const taxable = Math.max(0, income - std - deductions);
  const slabsTax = (x) => bandTax(x, slabs);
  let base = slabsTax(taxable);
  let rebate = 0;
  if (regime === 'new') {
    if (taxable <= T.newRebateLimit) rebate = Math.min(base, T.newRebateMax);
    else rebate = Math.max(0, base - (taxable - T.newRebateLimit)); // marginal relief just above ₹12 lakh
  } else if (taxable <= T.oldRebateLimit) rebate = Math.min(base, T.oldRebateMax);
  const afterRebate = Math.max(0, base - rebate);
  const surcharge = inSurcharge(taxable, afterRebate, slabsTax, regime);
  const cess = (afterRebate + surcharge) * T.cess;
  const total = Math.round(afterRebate + surcharge + cess);
  const m = afterRebate > 0 ? marginalOf(taxable, slabs) * (1 + T.cess) : 0;
  return { regime, std, deductions, taxable, base: r2(base), rebate: r2(rebate), surcharge: r2(surcharge), cess: r2(cess), total, effectiveRate: income ? total / income : 0, marginalRate: m };
}

/**
 * In-hand salary from CTC. The CTC includes the employer's PF share; the employee PF comes out of gross pay.
 * pf: 'capped' (12% of basic up to ₹15,000 a month), 'full' (12% of full basic) or 'none'.
 */
export function inSalary({ ctc = 1200000, basicPct = 50, pf = 'capped', professionalTax = IN_TAX.professionalTax, regime = 'new', ...ded }) {
  const basic = ctc * basicPct / 100;
  const pfBase = pf === 'none' ? 0 : pf === 'capped' ? Math.min(basic, IN_TAX.pf.wageCap * 12) : basic;
  const employerPf = pfBase * IN_TAX.pf.rate;
  const gross = Math.max(0, ctc - employerPf);
  const employeePf = pfBase * IN_TAX.pf.rate;
  const c80 = regime === 'old' ? (ded.c80 || 0) + employeePf : 0;
  const t = inIncomeTax({ income: gross, regime, ...ded, c80, professionalTax: regime === 'old' ? professionalTax : 0 });
  const annual = { ctc, employerPf, gross, tax: t.total, pf: employeePf, professionalTax, net: gross - t.total - employeePf - professionalTax };
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const monthly = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / 12)]));
  return { annual, perCheck: monthly, tax: t, effectiveRate: ctc ? t.total / ctc : 0, marginalRate: t.marginalRate };
}

/** Best regime for a given salary and old-regime deductions. */
export function inCompare(o) {
  const n = inIncomeTax({ ...o, regime: 'new' }), old = inIncomeTax({ ...o, regime: 'old' });
  return { new: n, old, better: n.total <= old.total ? 'new' : 'old', saving: Math.abs(n.total - old.total) };
}

// ---------------- South Africa ----------------

export const ZA_TAX = {
  label: '2026/27', taxYear: '2027 tax year', period: '1 March 2026 to 28 February 2027',
  brackets: [[245100, 0.18], [383100, 0.26], [530200, 0.31], [695800, 0.36], [887000, 0.39], [1878600, 0.41], [Infinity, 0.45]],
  rebates: { primary: 17820, secondary: 9765, tertiary: 3249 },
  thresholds: { under65: 99000, age65: 153250, age75: 171300 },
  medical: { first2: 376, extra: 254 },
  uif: { rate: 0.01, ceiling: 17712 },
  retirement: { pct: 0.275, cap: 430000 },
  interestExempt: { under65: 23800, age65: 34500 },
  prime: 10.75, repo: 7.25,
};

export function zaMedicalCredit(members) {
  const m = Math.max(0, Math.floor(members));
  return (Math.min(m, 2) * ZA_TAX.medical.first2 + Math.max(0, m - 2) * ZA_TAX.medical.extra) * 12;
}

/** Annual income tax for an individual. age: 'under65' | 'age65' | 'age75'. retirement: yearly RA/pension contributions. */
export function zaIncomeTax({ income = 0, age = 'under65', medicalMembers = 0, retirement = 0, other = 0 }) {
  const T = ZA_TAX;
  const totalIncome = income + other;
  const retireDeduction = Math.min(retirement, T.retirement.pct * totalIncome, T.retirement.cap);
  const taxable = Math.max(0, totalIncome - retireDeduction);
  const gross = bandTax(taxable, T.brackets);
  const rebate = T.rebates.primary + (age !== 'under65' ? T.rebates.secondary : 0) + (age === 'age75' ? T.rebates.tertiary : 0);
  const medical = zaMedicalCredit(medicalMembers);
  const afterRebate = Math.max(0, gross - rebate);
  const total = Math.max(0, afterRebate - medical);
  return { taxable, retireDeduction, gross: r2(gross), rebate, medical: Math.min(medical, afterRebate), total: r2(total), effectiveRate: totalIncome ? total / totalIncome : 0, marginalRate: total > 0 ? marginalOf(taxable, T.brackets) : 0 };
}

/** Monthly take-home pay: PAYE (annualised), UIF and retirement contributions. */
export function zaPay({ monthly = 30000, bonus = 0, age = 'under65', medicalMembers = 0, retirementPct = 0 }) {
  const salary = monthly * 12;
  const retirement = salary * retirementPct / 100;
  const t = zaIncomeTax({ income: salary + bonus, age, medicalMembers, retirement });
  const uif = Math.min(monthly, ZA_TAX.uif.ceiling) * ZA_TAX.uif.rate * 12;
  const annual = { gross: salary + bonus, tax: t.total, uif, retirement, net: salary + bonus - t.total - uif - retirement };
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / 12)]));
  return { annual, perCheck, tax: t, effectiveRate: annual.gross ? (t.total + uif) / annual.gross : 0, marginalRate: t.marginalRate };
}

// ---------------- Singapore ----------------

export const SG_TAX = {
  label: 'YA 2027', incomeYear: 2026,
  bands: [[20000, 0], [30000, 0.02], [40000, 0.035], [80000, 0.07], [120000, 0.115], [160000, 0.15], [200000, 0.18], [240000, 0.19], [280000, 0.195], [320000, 0.2], [500000, 0.22], [1000000, 0.23], [Infinity, 0.24]],
  earnedIncomeRelief: { below55: 1000, age55: 6000, age60: 8000 },
  reliefCap: 80000,
  cpf: {
    owCeiling: 8000, annualCeiling: 102000,
    // [employee, employer] for monthly wages above $750, from 1 January 2026.
    rates: { below55: [0.2, 0.17], age55: [0.18, 0.16], age60: [0.125, 0.125], age65: [0.075, 0.09], over70: [0.05, 0.075] },
  },
  hdbRate: 2.6, mortgageRate: 3, stressRate: 4, carFlatRate: 2.78,
};
const sgEir = (age) => (age === 'below55' ? SG_TAX.earnedIncomeRelief.below55 : age === 'age55' ? SG_TAX.earnedIncomeRelief.age55 : SG_TAX.earnedIncomeRelief.age60);

/** Resident income tax. reliefs: other personal reliefs (spouse, child, SRS...). cpfRelief: employee CPF contributions. */
export function sgIncomeTax({ income = 0, age = 'below55', cpfRelief = 0, reliefs = 0 }) {
  const relief = Math.min(SG_TAX.reliefCap, Math.min(sgEir(age), income) + cpfRelief + reliefs);
  const chargeable = Math.max(0, income - relief);
  const total = r2(bandTax(chargeable, SG_TAX.bands));
  return { relief, chargeable, total, effectiveRate: income ? total / income : 0, marginalRate: marginalOf(chargeable, SG_TAX.bands) };
}

/** CPF on monthly ordinary wages and yearly bonus (additional wages), with the OW and annual ceilings. */
export function sgCpf({ monthly = 0, bonus = 0, age = 'below55' }) {
  const [ee, er] = SG_TAX.cpf.rates[age] || SG_TAX.cpf.rates.below55;
  const ow = Math.min(monthly, SG_TAX.cpf.owCeiling);
  const awCeiling = Math.max(0, SG_TAX.cpf.annualCeiling - ow * 12);
  const aw = Math.min(bonus, awCeiling);
  const monthlyEe = Math.floor(ow * ee);
  return { monthlyEmployee: monthlyEe, monthlyEmployer: Math.round(ow * (ee + er)) - monthlyEe, employee: monthlyEe * 12 + Math.floor(aw * ee), employer: (Math.round(ow * (ee + er)) - monthlyEe) * 12 + Math.round(aw * er), rates: [ee, er] };
}

/** Take-home pay for a Singapore employee. cpf=false for foreigners (no CPF). Tax is paid the following year. */
export function sgPay({ monthly = 6000, bonusMonths = 1, age = 'below55', cpf = true, reliefs = 0 }) {
  const bonus = monthly * bonusMonths;
  const c = cpf ? sgCpf({ monthly, bonus, age }) : { monthlyEmployee: 0, monthlyEmployer: 0, employee: 0, employer: 0, rates: [0, 0] };
  const gross = monthly * 12 + bonus;
  const t = sgIncomeTax({ income: gross, age, cpfRelief: c.employee, reliefs });
  const annual = { gross, cpf: c.employee, tax: t.total, net: gross - c.employee - t.total };
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / 12)]));
  return { annual, perCheck, cpf: c, tax: t, monthlyAfterCpf: r2(monthly - c.monthlyEmployee), effectiveRate: gross ? t.total / gross : 0, marginalRate: t.marginalRate };
}

/** Singapore car loans are quoted as a flat rate: interest = loan × rate × years. Also returns the effective interest rate (EIR). */
export function sgCarLoan({ price = 150000, downPct = 30, ratePct = SG_TAX.carFlatRate, years = 7 }) {
  const loan = Math.max(0, price * (1 - downPct / 100));
  const n = Math.round(years * 12);
  const interest = loan * ratePct / 100 * years;
  const payment = n ? (loan + interest) / n : 0;
  let lo = 0, hi = 1; // monthly rate that makes the payments worth the loan today
  for (let k = 0; k < 80 && loan > 0 && interest > 0; k++) {
    const mid = (lo + hi) / 2;
    const pv = payment * (1 - Math.pow(1 + mid, -n)) / mid;
    if (pv > loan) lo = mid; else hi = mid;
  }
  const eir = interest > 0 ? (lo + hi) / 2 * 12 * 100 : 0;
  return { loan, interest: r2(interest), payment: r2(payment), total: r2(loan + interest), eir };
}

/** Max loan-to-value on a Singapore car loan: 70% if the OMV is $20,000 or less, 60% above. */
export const sgCarMaxLtv = (omv) => (omv <= 20000 ? 70 : 60);

// ---------------- Netherlands ----------------
// Box 1 rates include the national insurance premiums (premies volksverzekeringen), below the AOW age.
// 2027 figures (Belastingplan 2027, adopted 15 December 2026; Belastingdienst arbeidskorting table 2027; Nieuwsbrief Loonheffingen 2027).
// Box 3 returns on savings and debts are provisional until early 2028. UPDATE each December.

export const NL_TAX = {
  label: '2027', year: 2027,
  brackets: [[39337, 0.3584], [80819, 0.3802], [Infinity, 0.495]],
  ahk: { max: 3164, start: 30910, rate: 0.0634 },
  ak: { b1: 12438, r1: 0.08273, b2: 26865, r2: 0.30297, b3: 47784, r3: 0.01869, max: 5791, phaseOut: 0.0651 },
  mortgageDeductionRate: 0.3802,
  box2: { limit: 68843, low: 0.235, high: 0.29 },
  box3: { exempt: 60280, savings: 0.0127, other: 0.0638, debts: 0.0285, debtThreshold: 3900, rate: 0.36 },
  // New rulings: 27% and the higher norm. Started in 2024: 27% with the old (indexed) norm. Started before 2024: 30% with the old norm.
  ruling: { pct: 27, norm: 53887, normYoung: 40961, cap: 273000, oldPct: 30, oldNorm: 49262, oldNormYoung: 37446 },
  vat: { high: 21, low: 9 },
  mortgageRate: 3.8, carRate: 7,
};

/** General tax credit (algemene heffingskorting), based on total income, below the AOW age. */
export const nlAhk = (income) => {
  const a = NL_TAX.ahk;
  return Math.max(0, income <= a.start ? a.max : a.max - a.rate * (income - a.start));
};
/** Labour tax credit (arbeidskorting), based on income from work, below the AOW age. */
export const nlAk = (income) => {
  const k = NL_TAX.ak;
  if (income <= 0) return 0;
  if (income <= k.b1) return k.r1 * income;
  const a1 = k.r1 * k.b1;
  if (income <= k.b2) return a1 + k.r2 * (income - k.b1);
  const a2 = a1 + k.r2 * (k.b2 - k.b1);
  if (income <= k.b3) return Math.min(k.max, a2 + k.r3 * (income - k.b2));
  return Math.max(0, k.max - k.phaseOut * (income - k.b3));
};

/**
 * Box 1 income tax for someone below the AOW age. income: taxable income from work (after the 30% allowance and pension).
 * mortgageInterest: deductible mortgage interest (hypotheekrenteaftrek); relief is limited to the second bracket rate, so the part above bracket 2 gets less than the top rate.
 */
export function nlIncomeTax({ income = 0, mortgageInterest = 0 }) {
  const T = NL_TAX;
  const ded = Math.min(Math.max(0, mortgageInterest), Math.max(0, income));
  const taxable = Math.max(0, income - ded);
  const topStart = T.brackets[1][0];
  const inTop = Math.min(ded, Math.max(0, income - topStart));
  const bracketTax = bandTax(taxable, T.brackets) + inTop * (T.brackets[2][1] - T.mortgageDeductionRate);
  const ahk = Math.min(nlAhk(taxable), bracketTax), ak = Math.min(nlAk(income), Math.max(0, bracketTax - ahk));
  const total = Math.max(0, bracketTax - ahk - ak);
  return { income, deduction: ded, taxable, bracketTax: r2(bracketTax), ahk: r2(ahk), ak: r2(ak), total: Math.round(total), effectiveRate: income ? total / income : 0, marginalRate: marginalOf(taxable, T.brackets) };
}

/** Expat ("30%") ruling: the tax-free allowance, limited so the taxable salary stays above the salary norm. oldNorm: ruling started before 2025. */
export function nlRuling({ gross = 0, pct = NL_TAX.ruling.pct, young = false, oldNorm = Number(pct) === NL_TAX.ruling.oldPct }) {
  const R = NL_TAX.ruling;
  const norm = oldNorm ? (young ? R.oldNormYoung : R.oldNorm) : (young ? R.normYoung : R.norm);
  const allowance = Math.max(0, Math.min(gross * pct / 100, gross - norm, R.cap * pct / 100));
  return { allowance: r2(allowance), norm, taxableSalary: r2(gross - allowance) };
}

/** Gross-to-net salary. ruling: 'none' | 'new' (27%) | 'from2024' (27%, old norm) | 'before2024' (30%, old norm). pensionPct: employee pension contribution (deducted before tax). */
export function nlPay({ gross = 60000, ruling = 'none', young = false, pensionPct = 0 }) {
  const rl = ruling === 'none' ? { allowance: 0, norm: 0, taxableSalary: gross } : nlRuling({ gross, young, pct: ruling === 'before2024' ? NL_TAX.ruling.oldPct : NL_TAX.ruling.pct, oldNorm: ruling !== 'new' });
  const pension = gross * pensionPct / 100;
  const income = Math.max(0, rl.taxableSalary - pension);
  const t = nlIncomeTax({ income });
  const annual = { gross, allowance: rl.allowance, pension, tax: t.total, net: gross - pension - t.total };
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / 12)]));
  return { annual, perCheck, tax: t, ruling: rl, effectiveRate: gross ? t.total / gross : 0, marginalRate: t.marginalRate };
}

/** Box 2: income from a substantial interest (5% or more of a company). Fiscal partners share the lower-rate band. */
export function nlBox2({ income = 0, partner = false }) {
  const B = NL_TAX.box2, limit = B.limit * (partner ? 2 : 1);
  const low = Math.min(income, limit), high = Math.max(0, income - limit);
  const total = low * B.low + high * B.high;
  return { low: r2(low * B.low), high: r2(high * B.high), total: r2(total), effectiveRate: income ? total / income : 0 };
}

/** Box 3 (savings and investments): deemed return on net assets above the tax-free allowance. */
export function nlBox3({ savings = 0, other = 0, debts = 0, partner = false }) {
  const B = NL_TAX.box3, k = partner ? 2 : 1;
  const debtsAbove = Math.max(0, debts - B.debtThreshold * k);
  const base = savings + other - debtsAbove;
  const deemed = savings * B.savings + other * B.other - debtsAbove * B.debts;
  const exempt = B.exempt * k;
  const taxableReturn = base > exempt && deemed > 0 ? deemed * (base - exempt) / base : 0;
  const tax = taxableReturn * B.rate;
  return { base: r2(base), exempt, deemed: r2(Math.max(0, deemed)), taxableReturn: r2(taxableReturn), total: r2(tax), effectiveRate: base > 0 ? tax / base : 0, deemedRate: base > 0 ? Math.max(0, deemed) / base : 0 };
}
