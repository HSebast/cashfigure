// More Singapore and India calculators: CPF contributions, stamp duty (BSD + ABSD), TDSR/MSR, HDB loan, SRS tax savings;
// SIP, lumpsum, PPF, FD, RD, GST, HRA exemption, gratuity, EPF, NPS and Sukanya Samriddhi.
// Shared by the build (page tables) and the browser (calculators), so both always match.
//
// Sources (checked December 2026):
// - CPF Board: contribution rates from 1 January 2026 and 1 January 2027 (senior worker increases, Budget 2025 and 2026),
//   allocation rate tables for 2026 and 2027, OW ceiling $8,000 a month, annual salary ceiling $102,000.
// - IRAS: BSD from 15 February 2023, ABSD from 27 April 2023; SRS caps $15,300 (citizens/PRs) and $35,700 (foreigners).
// - MAS / HDB: TDSR 55%, MSR 30%, 4% medium-term rate floor for bank loans (3% for HDB loans), HDB loan LTV 75% (from 20 August 2024), HDB rate 2.6%.
// - India: PPF 7.1% and Sukanya Samriddhi 8.2% (Ministry of Finance, October-December 2026 quarter); EPF 8.25% for FY 2025-26 (EPFO);
//   GST rates after the 22 September 2025 reform; HRA metro list from the Income-tax Rules 2026 (8 cities at 50%);
//   gratuity under the Code on Social Security 2020, tax-free up to ₹20 lakh; NPS exit rules (PFRDA, December 2025): at least 20% annuity.
import { bandTax, sgIncomeTax, SG_TAX } from './emerging.js';

const r2 = (n) => Math.round(n * 100) / 100;
const pmt = (principal, ratePct, months) => {
  const i = ratePct / 100 / 12;
  if (!months) return 0;
  return i ? principal * i / (1 - Math.pow(1 + i, -months)) : principal / months;
};
const pvOf = (payment, ratePct, months) => {
  const i = ratePct / 100 / 12;
  if (!months) return 0;
  return i ? payment * (1 - Math.pow(1 + i, -months)) / i : payment * months;
};

// ======================= Singapore =======================

export const SG_CPF = {
  owCeiling: 8000, annualCeiling: 102000,
  // Contribution rates [employee, employer] for monthly wages above $750 (citizens and 3rd-year PRs).
  rates: {
    2026: { below55: [0.2, 0.17], age55: [0.18, 0.16], age60: [0.125, 0.125], age65: [0.075, 0.09], over70: [0.05, 0.075] },
    2027: { below55: [0.2, 0.17], age55: [0.19, 0.165], age60: [0.13, 0.13], age65: [0.075, 0.09], over70: [0.05, 0.075] },
  },
  // Allocation ratios [OA, SA or RA, MA] of the total contribution.
  alloc: {
    2026: { 35: [0.6217, 0.1621, 0.2162], 45: [0.5677, 0.1891, 0.2432], 50: [0.5136, 0.2162, 0.2702], 55: [0.4055, 0.3108, 0.2837], 60: [0.353, 0.3382, 0.3088], 65: [0.14, 0.44, 0.42], 70: [0.0607, 0.303, 0.6363], 999: [0.08, 0.08, 0.84] },
    2027: { 35: [0.6217, 0.1621, 0.2162], 45: [0.5677, 0.1891, 0.2432], 50: [0.5136, 0.2162, 0.2702], 55: [0.4055, 0.3108, 0.2837], 60: [0.3382, 0.3661, 0.2957], 65: [0.1347, 0.4615, 0.4038], 70: [0.0607, 0.303, 0.6363], 999: [0.08, 0.08, 0.84] },
  },
};
export const sgAgeBand = (age) => (age <= 55 ? 'below55' : age <= 60 ? 'age55' : age <= 65 ? 'age60' : age <= 70 ? 'age65' : 'over70');

/** CPF on one month's wages: total rounded to the nearest dollar, employee share rounded down, employer pays the rest. */
function cpfOn(wage, ee, er) {
  const total = Math.round(wage * (ee + er));
  const employee = Math.floor(wage * ee);
  return { total, employee, employer: total - employee };
}

/**
 * CPF contributions and how they are split between the accounts.
 * monthly: ordinary wages; bonus: additional wages for the year; age in years; year 2026 or 2027.
 */
export function sgCpfContribution({ monthly = 6000, bonus = 0, age = 30, year = 2027 }) {
  const y = SG_CPF.rates[year] ? year : 2027;
  const [ee, er] = SG_CPF.rates[y][sgAgeBand(age)];
  const ow = Math.min(monthly, SG_CPF.owCeiling);
  const awCeiling = Math.max(0, SG_CPF.annualCeiling - ow * 12);
  const aw = Math.min(bonus, awCeiling);
  const m = cpfOn(ow, ee, er), b = cpfOn(aw, ee, er);
  const allocKey = Object.keys(SG_CPF.alloc[y]).map(Number).find((k) => age <= k);
  const [oa, sa, ma] = SG_CPF.alloc[y][allocKey];
  const split = (total) => { const s = r2(total * sa), md = r2(total * ma); return { oa: r2(total - s - md), sa: s, ma: md }; };
  const annualTotal = m.total * 12 + b.total;
  return {
    year: y, rates: [ee, er], ratesPct: [ee * 100, er * 100, (ee + er) * 100], retirementAccount: age > 55,
    ow, aw, awCeiling, capped: monthly > SG_CPF.owCeiling || bonus > awCeiling,
    monthly: { ...m, ...split(m.total), takeHome: r2(monthly - m.employee) },
    bonusCpf: b,
    annual: { total: annualTotal, employee: m.employee * 12 + b.employee, employer: m.employer * 12 + b.employer, ...split(annualTotal) },
  };
}

export const SG_GST = 9;

// Buyer's stamp duty for residential property, from 15 February 2023.
export const SG_BSD = [[180000, 0.01], [360000, 0.02], [1000000, 0.03], [1500000, 0.04], [3000000, 0.05], [Infinity, 0.06]];
// Additional buyer's stamp duty from 27 April 2023: [1st, 2nd, 3rd and later] residential property.
export const SG_ABSD = { citizen: [0, 0.2, 0.3], pr: [0.05, 0.3, 0.35], foreigner: [0.6, 0.6, 0.6], entity: [0.65, 0.65, 0.65] };

/** Stamp duty when buying a home. buyer: citizen | pr | foreigner | entity; count: 1, 2 or 3 (3 = third or later). */
export function sgStampDuty({ price = 1000000, buyer = 'citizen', count = 1 }) {
  const bsd = Math.floor(bandTax(price, SG_BSD));
  const rates = SG_ABSD[buyer] || SG_ABSD.citizen;
  const absdRate = rates[Math.min(Math.max(1, Math.round(count)), 3) - 1];
  const absd = Math.floor(price * absdRate);
  return { bsd, absd, absdRate, total: bsd + absd, pctOfPrice: price ? (bsd + absd) / price * 100 : 0, bsdPct: price ? bsd / price * 100 : 0 };
}

export const SG_LOAN_RULES = { tdsr: 0.55, msr: 0.3, bankFloor: 4, hdbFloor: 3, hdbLtv: 75, bankLtv: 75, hdbMaxYears: 25 };

/**
 * TDSR and MSR: the biggest home loan the rules allow.
 * income: gross monthly income; debts: other monthly debt repayments; type: private | hdb-bank | hdb-hdb.
 * The loan is tested at the higher of your rate and the floor (4% for bank loans, 3% for HDB loans).
 */
export function sgTdsr({ income = 10000, debts = 0, rate = 3, years = 30, type = 'private' }) {
  const R = SG_LOAN_RULES;
  const floor = type === 'hdb-hdb' ? R.hdbFloor : R.bankFloor;
  const stress = Math.max(rate, floor);
  const tdsrRoom = Math.max(0, income * R.tdsr - debts);
  const msrRoom = type === 'private' ? Infinity : income * R.msr;
  const maxPayment = Math.min(tdsrRoom, msrRoom);
  const n = Math.round(years * 12);
  const maxLoan = pvOf(maxPayment, stress, n);
  return {
    stress, floor, tdsrRoom: r2(tdsrRoom), msrRoom: msrRoom === Infinity ? null : r2(msrRoom), maxPayment: r2(maxPayment),
    maxLoan: Math.floor(maxLoan), limitedBy: msrRoom < tdsrRoom ? 'MSR' : 'TDSR',
    actualPayment: r2(pmt(maxLoan, rate, n)), priceAt75: Math.floor(maxLoan / 0.75),
  };
}

/** HDB concessionary loan: up to 75% of the price, 2.6% a year, up to 25 years; MSR 30% of gross monthly income. */
export function sgHdbLoan({ price = 500000, ltv = 75, rate = SG_TAX.hdbRate, years = 25, income = 7000 }) {
  const loan = price * Math.min(ltv, SG_LOAN_RULES.hdbLtv) / 100;
  const n = Math.round(Math.min(years, SG_LOAN_RULES.hdbMaxYears) * 12);
  const payment = pmt(loan, rate, n);
  const msr = income ? payment / income : 0;
  return {
    loan, downpayment: price - loan, payment: r2(payment), totalInterest: r2(payment * n - loan), totalPaid: r2(payment * n),
    msrPct: msr * 100, incomeNeeded: Math.ceil(payment / SG_LOAN_RULES.msr), withinMsr: msr <= SG_LOAN_RULES.msr,
    stressPayment: r2(pmt(loan, Math.max(rate, SG_LOAN_RULES.hdbFloor), n)),
  };
}

export const SG_SRS = { citizen: 15300, foreigner: 35700, penalty: 0.05 };

/** SRS tax savings this year. income: assessable income; reliefs: other reliefs already claimed (CPF relief, spouse, child...). */
export function sgSrs({ income = 120000, reliefs = 19200, contribution = 15300, residency = 'citizen', age = 'below55' }) {
  const cap = residency === 'foreigner' ? SG_SRS.foreigner : SG_SRS.citizen;
  const used = Math.min(contribution, cap);
  const before = sgIncomeTax({ income, age, cpfRelief: 0, reliefs });
  const after = sgIncomeTax({ income, age, cpfRelief: 0, reliefs: reliefs + used });
  const saving = r2(before.total - after.total);
  return {
    cap, used, overCap: contribution > cap, taxBefore: before.total, taxAfter: after.total, saving,
    savingPct: used ? saving / used * 100 : 0, marginalPct: before.marginalRate * 100,
    reliefCapHit: after.relief >= SG_TAX.reliefCap, roomLeft: Math.max(0, cap - used),
  };
}

// ======================= India =======================

export const IN_RATES = {
  ppf: 7.1, ssy: 8.2, epf: 8.25, quarter: 'October-December 2026',
  ppfMax: 150000, ppfMin: 500, ssyMax: 150000, ssyMin: 250,
  epsWageCap: 15000, epsRate: 0.0833, pfRate: 0.12,
  gst: [0, 0.25, 3, 5, 18, 40],
  hraMetros: ['Delhi', 'Mumbai', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad', 'Pune', 'Ahmedabad'],
  gratuityTaxFree: 2000000,
  npsAnnuityMin: 20, npsFullWithdrawal: 800000,
  fdTds: 50000, fdTdsSenior: 100000,
};

/** Monthly SIP: invested at the start of each month, returns compounded monthly. stepUp: yearly % increase of the SIP. */
export function sip({ monthly = 10000, rate = 12, years = 10, stepUp = 0 }) {
  const i = rate / 100 / 12, n = Math.round(years * 12);
  let value = 0, invested = 0, amt = monthly;
  const yearly = [];
  for (let m = 1; m <= n; m++) {
    value = (value + amt) * (1 + i);
    invested += amt;
    if (m % 12 === 0 || m === n) {
      yearly.push({ year: Math.ceil(m / 12), invested: r2(invested), value: r2(value) });
      if (m % 12 === 0) amt *= 1 + stepUp / 100;
    }
  }
  return { invested: r2(invested), value: r2(value), returns: r2(value - invested), yearly };
}

/** One-time (lumpsum) investment compounded yearly. */
export function lumpsum({ amount = 100000, rate = 12, years = 10 }) {
  const yearly = [];
  for (let y = 1; y <= years; y++) yearly.push({ year: y, invested: amount, value: r2(amount * Math.pow(1 + rate / 100, y)) });
  const value = r2(amount * Math.pow(1 + rate / 100, years));
  return { invested: amount, value, returns: r2(value - amount), multiple: amount ? value / amount : 0, yearly };
}

/** PPF: yearly deposit made by 5 April earns interest for the whole year, compounded yearly. 15 years, extendable in 5-year blocks. */
export function ppf({ yearly = 150000, rate = IN_RATES.ppf, years = 15 }) {
  const dep = Math.min(yearly, IN_RATES.ppfMax);
  let bal = 0;
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const interest = (bal + dep) * rate / 100;
    bal += dep + interest;
    rows.push({ year: y, deposit: dep, interest: r2(interest), balance: r2(bal) });
  }
  const invested = dep * years;
  return { deposit: dep, overMax: yearly > IN_RATES.ppfMax, invested, value: r2(bal), interest: r2(bal - invested), yearly: rows };
}

/** Bank fixed deposit, interest compounded quarterly (cumulative FD). months: tenure. */
export function fd({ amount = 100000, rate = 7, months = 12, senior = false }) {
  const value = amount * Math.pow(1 + rate / 400, months / 3);
  const interest = value - amount;
  const perYear = months ? interest / (months / 12) : 0;
  const tdsLimit = senior ? IN_RATES.fdTdsSenior : IN_RATES.fdTds;
  return { value: r2(value), interest: r2(interest), effectiveYield: (Math.pow(1 + rate / 400, 4) - 1) * 100, perYear: r2(perYear), tds: perYear > tdsLimit, tdsLimit };
}

/** Recurring deposit, banks' method: each instalment compounds quarterly until maturity. */
export function rd({ monthly = 5000, rate = 7, months = 12 }) {
  let value = 0;
  for (let k = 0; k < months; k++) value += monthly * Math.pow(1 + rate / 400, (months - k) / 3);
  const invested = monthly * months;
  return { invested, value: r2(value), interest: r2(value - invested) };
}

/** GST: add to or remove from a price. Within a state the tax is split equally into CGST and SGST; between states it is IGST. */
export function inGst({ amount = 1000, rate = 18, mode = 'add' }) {
  const net = mode === 'add' ? amount : amount / (1 + rate / 100);
  const tax = net * rate / 100;
  return { net: r2(net), tax: r2(tax), gross: r2(net + tax), cgst: r2(tax / 2), sgst: r2(tax / 2) };
}

/**
 * HRA exemption (old regime): the least of HRA received, rent minus 10% of salary, and 50% of salary in the 8 metro cities (40% elsewhere).
 * salary: basic + DA per month.
 */
export function hra({ basic = 50000, hraReceived = 20000, rent = 25000, metro = true }) {
  const a = hraReceived, b = Math.max(0, rent - 0.1 * basic), c = basic * (metro ? 0.5 : 0.4);
  const exempt = Math.min(a, b, c);
  const which = exempt === a ? 'actual HRA received' : exempt === b ? 'rent minus 10% of salary' : `${metro ? 50 : 40}% of salary`;
  return { monthly: { exempt: r2(exempt), taxable: r2(hraReceived - exempt) }, annual: { exempt: r2(exempt * 12), taxable: r2((hraReceived - exempt) * 12) }, limits: { actual: a * 12, rentMinus: r2(b * 12), pctSalary: c * 12 }, which };
}

/**
 * Gratuity. covered (by the Code on Social Security): 15/26 × last monthly wages × years, a part year over 6 months counts as a year.
 * Not covered: half a month's average wages × completed years. Eligible after 5 years (1 year for fixed-term employees).
 */
export function gratuity({ salary = 50000, years = 10, months = 0, covered = true, fixedTerm = false }) {
  const service = years + months / 12;
  const counted = covered ? years + (months > 6 ? 1 : 0) : years;
  const eligible = service >= (fixedTerm ? 1 : 5);
  const raw = covered ? 15 / 26 * salary * (fixedTerm && service < 5 ? service : counted) : 15 / 30 * salary * counted;
  const amount = eligible ? Math.round(raw) : 0;
  const taxFree = Math.min(amount, IN_RATES.gratuityTaxFree);
  return { amount, counted: fixedTerm && service < 5 ? r2(service) : counted, eligible, taxFree, taxable: amount - taxFree, perYear: Math.round(covered ? 15 / 26 * salary : salary / 2) };
}

/**
 * EPF corpus at retirement. Employee 12% of basic + DA; employer 12%, of which 8.33% of wages up to ₹15,000 goes to the pension scheme (EPS).
 * Interest at the EPF rate, worked out monthly and added once a year. raise: yearly salary increase %.
 */
export function epf({ basic = 30000, age = 30, retireAge = 58, rate = IN_RATES.epf, raise = 5, balance = 0 }) {
  let bal = balance, sal = basic, employeeTotal = 0, employerTotal = 0, epsTotal = 0;
  const yrs = Math.max(0, Math.round(retireAge - age));
  const i = rate / 100 / 12;
  const yearly = [];
  let first;
  for (let y = 1; y <= yrs; y++) {
    const ee = Math.round(sal * IN_RATES.pfRate);
    const eps = Math.round(Math.min(sal, IN_RATES.epsWageCap) * IN_RATES.epsRate);
    const er = Math.round(sal * IN_RATES.pfRate) - eps;
    if (y === 1) first = { employee: ee, employer: er, eps };
    let interest = 0;
    for (let m = 0; m < 12; m++) { bal += ee + er; interest += bal * i; }
    bal += interest;
    employeeTotal += ee * 12; employerTotal += er * 12; epsTotal += eps * 12;
    yearly.push({ year: y, age: age + y, balance: r2(bal) });
    sal *= 1 + raise / 100;
  }
  const contributed = employeeTotal + employerTotal + balance;
  first = first || { employee: Math.round(basic * IN_RATES.pfRate), eps: Math.round(Math.min(basic, IN_RATES.epsWageCap) * IN_RATES.epsRate), employer: 0 };
  return { value: r2(bal), employeeTotal, employerTotal, epsTotal, interest: r2(bal - contributed), monthly: first, years: yrs, yearly };
}

/** NPS: monthly contributions until 60, then at least 20% buys an annuity (all can be withdrawn if the corpus is ₹8 lakh or less). */
export function nps({ monthly = 5000, age = 30, retireAge = 60, rate = 10, annuityPct = 40, annuityRate = 6, stepUp = 0 }) {
  const years = Math.max(0, retireAge - age);
  const s = sip({ monthly, rate, years, stepUp });
  const corpus = s.value;
  const full = corpus <= IN_RATES.npsFullWithdrawal;
  const pctA = full ? Math.max(0, Math.min(100, annuityPct)) : Math.max(IN_RATES.npsAnnuityMin, Math.min(100, annuityPct));
  const annuity = corpus * pctA / 100;
  return { invested: s.invested, corpus, returns: s.returns, annuityPct: pctA, annuity: r2(annuity), lumpSum: r2(corpus - annuity), pension: r2(annuity * annuityRate / 100 / 12), years, full, raisedToMin: !full && annuityPct < IN_RATES.npsAnnuityMin, yearly: s.yearly };
}

/** Sukanya Samriddhi: yearly deposits for 15 years, matures 21 years after opening; interest compounded yearly. */
export function ssy({ yearly = 150000, rate = IN_RATES.ssy, girlAge = 1, startYear = 2026 }) {
  const dep = Math.min(Math.max(yearly, 0), IN_RATES.ssyMax);
  let bal = 0;
  const rows = [];
  for (let y = 1; y <= 21; y++) {
    const d = y <= 15 ? dep : 0;
    const interest = (bal + d) * rate / 100;
    bal += d + interest;
    rows.push({ year: y, deposit: d, balance: r2(bal) });
  }
  const invested = dep * 15;
  return { deposit: dep, overMax: yearly > IN_RATES.ssyMax, invested, value: r2(bal), interest: r2(bal - invested), maturityYear: startYear + 21, maturityAge: girlAge + 21, eligible: girlAge < 10, yearly: rows };
}
