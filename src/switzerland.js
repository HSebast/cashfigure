// Switzerland: tax at source (official cantonal tariffs), social insurance, pension fund, pillar 3a, mortgage affordability, unemployment benefit.
// Pure functions, used by the browser and the build. The tariffs are a separate file (src/data/ch-tariffs.js), loaded only on Swiss pages.
// UPDATE each December: CH below, and the tariffs with scripts/ch-tariffs.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

export const CH = {
  year: 2027, ahv: 5.3, alv: 1.1, alvCap: 148200, insurance: 1.5,
  bvgEntry: 23040, bvgCap: 92160, bvgDeduction: 26880, bvgMin: 3840, bvgInterest: 2, bvgConversion: 6.8,
  pillar3a: 7373, pillar3aNoFund: 36864, premium: 487.6,
  vat: { 8.1: '8.1% (standard)', 2.6: '2.6% (food, books, medicines)', 3.8: '3.8% (hotel stays)' },
  imputedRate: 5, upkeep: 1, mortgageRate: 1.5,
};
// code: [name, slug, main town, average adult health premium per month 2027]
export const CANTONS = {
  ZH: ['Zurich', 'zurich', 'Zurich', 477], BE: ['Bern', 'bern', 'Bern', 494], LU: ['Lucerne', 'lucerne', 'Lucerne', 422], UR: ['Uri', 'uri', 'Altdorf', 378], SZ: ['Schwyz', 'schwyz', 'Schwyz', 418],
  OW: ['Obwalden', 'obwalden', 'Sarnen', 387], NW: ['Nidwalden', 'nidwalden', 'Stans', 397], GL: ['Glarus', 'glarus', 'Glarus', 426], ZG: ['Zug', 'zug', 'Zug', 325], FR: ['Fribourg', 'fribourg', 'Fribourg', 465],
  SO: ['Solothurn', 'solothurn', 'Solothurn', 494], BS: ['Basel-Stadt', 'basel-stadt', 'Basel', 571], BL: ['Basel-Landschaft', 'basel-landschaft', 'Liestal', 545], SH: ['Schaffhausen', 'schaffhausen', 'Schaffhausen', 470], AR: ['Appenzell Ausserrhoden', 'appenzell-ausserrhoden', 'Herisau', 422],
  AI: ['Appenzell Innerrhoden', 'appenzell-innerrhoden', 'Appenzell', 340], SG: ['St. Gallen', 'st-gallen', 'St. Gallen', 427], GR: ['Graubünden', 'graubunden', 'Chur', 416], AG: ['Aargau', 'aargau', 'Aarau', 465], TG: ['Thurgau', 'thurgau', 'Frauenfeld', 433],
  TI: ['Ticino', 'ticino', 'Bellinzona', 604], VD: ['Vaud', 'vaud', 'Lausanne', 544], VS: ['Valais', 'valais', 'Sion', 461], NE: ['Neuchâtel', 'neuchatel', 'Neuchâtel', 559], GE: ['Geneva', 'geneva', 'Geneva', 611], JU: ['Jura', 'jura', 'Delémont', 551],
};
export const CH_FAMILY = { single: 'Single', married1: 'Married, one income', married2: 'Married, two incomes', parent: 'Single parent living with the child' };

let TARIFFS = null;
const decoded = {};
export const setTariffs = (t) => { TARIFFS = t; };
function points(canton, code) {
  const key = canton + code;
  if (!decoded[key]) {
    let x = 0, y = 0;
    decoded[key] = TARIFFS[canton][code].split(' ').map((s) => { const [, a, sign, b] = s.match(/^(\w+)([.-])(\w+)$/); x += parseInt(a, 36); y += (sign === '-' ? -1 : 1) * parseInt(b, 36); return [x, y]; });
  }
  return decoded[key];
}
/** Tariff code: A single, B married one income, C married two incomes, H single parent; children 0-3; Y/N church tax. */
export function chTariffCode({ canton, family = 'single', children = 0, church = false }) {
  const kids = Math.min(3, Math.max(0, Math.floor(children)));
  const group = family === 'married1' ? 'B' : family === 'married2' ? 'C' : family === 'parent' && kids ? 'H' : 'A';
  const base = `${group}${group === 'A' ? 0 : kids}`;
  const wanted = base + (church ? 'Y' : 'N');
  return TARIFFS[canton][wanted] ? wanted : base + (church ? 'N' : 'Y'); // some cantons publish a single version
}
/** Rate in percent for a gross monthly pay. */
export function chTaxRate({ monthly, ...o }) {
  const p = points(o.canton, chTariffCode(o)), x = Math.max(0, Math.ceil(monthly / 50) - 1);
  if (x >= p[p.length - 1][0]) return p[p.length - 1][1] / 100;
  let i = 0;
  while (p[i + 1][0] <= x) i++;
  const [[x0, y0], [x1, y1]] = [p[i], p[i + 1]];
  return (y0 + (y1 - y0) * (x - x0) / (x1 - x0)) / 100;
}
export function chWithholding(o) {
  const rate = chTaxRate(o), tax = r2(o.monthly * rate / 100);
  return { code: chTariffCode(o), rate: rate / 100, tax, yearly: tax * 12, monthly: o.monthly, net: r2(o.monthly - tax) };
}
export const chCreditRate = (age) => (age < 25 ? 0 : age < 35 ? 7 : age < 45 ? 10 : age < 55 ? 15 : age <= 65 ? 18 : 0);
/** Compulsory pension fund (BVG) minimum for a yearly salary. */
export function chPensionFund({ gross, age = 35 }) {
  const insured = gross < CH.bvgEntry ? 0 : Math.max(CH.bvgMin, Math.min(gross, CH.bvgCap) - CH.bvgDeduction);
  const rate = chCreditRate(age), credit = insured * rate / 100;
  return { insured, rate: rate / 100, credit, employee: credit / 2, employer: credit / 2 };
}
export function chPay({ gross = 100000, payments = 12, canton = 'ZH', family = 'single', children = 0, church = false, age = 35, insurance = CH.insurance, pension = 0 }) {
  const monthly = gross / 12;
  const ahv = gross * CH.ahv / 100, alv = Math.min(gross, CH.alvCap) * CH.alv / 100, other = Math.min(gross, CH.alvCap) * insurance / 100;
  const fund = pension ? pension * 12 : chPensionFund({ gross, age }).employee;
  const w = chWithholding({ monthly, canton, family, children, church });
  const tax = w.tax * 12, social = ahv + alv + other + fund, net = gross - social - tax;
  return { gross, monthly, code: w.code, taxRate: w.rate, tax: tax / 12, ahv: ahv / 12, alv: alv / 12, other: other / 12, fund: fund / 12, social: social / 12, net: net / 12, netYear: net, perPayment: net / payments, rate: gross ? 1 - net / gross : 0, taxYear: tax };
}
/** Pension fund savings at retirement with the legal minimum credits and interest. */
export function chFundProjection({ gross = 90000, age = 35, balance = 0, retireAge = 65, interest = CH.bvgInterest }) {
  let bal = balance;
  const yearly = [];
  for (let a = Math.floor(age); a < retireAge; a++) { bal = bal * (1 + interest / 100) + chPensionFund({ gross, age: a }).credit; yearly.push({ year: a + 1, balance: bal }); }
  return { ...chPensionFund({ gross, age }), balance: bal, pension: bal * CH.bvgConversion / 1200, yearly };
}
// The tariffs already deduct social insurance and job costs, so only about 82% of each extra franc of salary is taxed. A pillar 3a deposit is deducted in full.
const TAXED_SHARE = 0.82;
/** Pillar 3a: yearly tax saved (difference in tax at source) and savings at the end. */
export function ch3a({ gross = 100000, deposit = CH.pillar3a, canton = 'ZH', family = 'single', children = 0, years = 25, returnPct = 3, fund = true }) {
  const max = fund ? CH.pillar3a : Math.min(CH.pillar3aNoFund, gross * 0.2);
  const paid = Math.min(deposit, max);
  const tax = (g) => chWithholding({ monthly: Math.max(0, g) / 12, canton, family, children }).tax * 12;
  const saving = Math.max(0, tax(gross) - tax(gross - paid / TAXED_SHARE));
  let balance = 0;
  const yearly = [];
  for (let y = 1; y <= years; y++) { balance = (balance + paid) * (1 + returnPct / 100); yearly.push({ year: y, balance, saved: saving * y }); }
  return { max, paid, saving, cost: paid - saving, rate: paid ? saving / paid : 0, balance, contributed: paid * years, savedTotal: saving * years, yearly };
}
/** Swiss bank affordability test: 5% imputed interest + 1% upkeep + repayment to two thirds in 15 years, at most a third of gross income. */
export function chMortgage({ price = 1000000, own = 200000, income = 180000, ratePct = CH.mortgageRate }) {
  const loan = Math.max(0, price - own), second = Math.max(0, loan - price * 2 / 3), repay = second / 15;
  const upkeep = price * CH.upkeep / 100, imputed = loan * CH.imputedRate / 100 + upkeep + repay;
  const interest = loan * ratePct / 100;
  return { loan, ltv: price ? loan / price : 0, repay: repay / 12, upkeep: upkeep / 12, interest: interest / 12, monthly: (interest + repay + upkeep) / 12, imputed: imputed / 12, burden: income ? imputed / income : 0, incomeNeeded: imputed * 3, affordable: income > 0 && imputed <= income / 3 + 0.01 && own >= price * 0.2 - 0.01 };
}
export function chUnemployment({ monthly = 7000, children = false, age = 35, months = 24 }) {
  const insured = Math.min(monthly, CH.alvCap / 12);
  const rate = children || insured <= 3797 ? 0.8 : 0.7;
  const daily = r2(insured / 21.7 * rate);
  const days = months < 12 ? 0 : age < 25 && !children ? 200 : months >= 22 && age >= 55 ? 520 : months >= 18 ? 400 : 260;
  return { insured, rate, daily, benefit: r2(daily * 21.7), days, duration: days / 21.7, total: r2(daily * days), capped: monthly > CH.alvCap / 12 };
}
