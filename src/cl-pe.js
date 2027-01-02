// Chile (/cl/) and Peru (/pe/) rules, used by the build and by the browser.
// Update CL each month if possible (UTM, UF) and when the minimum wage or AFP fees change; PE each January (UIT) and quarterly (RAM).
import { loan, mxNum, esNum } from './es-mx.js';

const pos = (n) => Math.max(0, Number(n) || 0);
const round2 = (n) => Math.round(n * 100) / 100;

// ======================= Chile =======================

export const CL = {
  year: 2027, period: 'enero de 2027',
  utm: 73239, uf: 41750.95, ufDate: '9 de enero de 2027', // last UF published
  minWage: 553553, // UPDATE: the January 2027 adjustment is due by decree before 15 January 2027 (Ley 21.830)
  capUf: 90, afcCapUf: 135.2, // new caps apply from February 2027; caps for AFP and health, and for unemployment insurance
  // Commission on top of the 10% that goes to the worker's own account.
  afp: { uno: ['Uno', 0.46], modelo: ['Modelo', 0.58], planvital: ['PlanVital', 1.16], habitat: ['Habitat', 1.27], capital: ['Capital', 1.44], cuprum: ['Cuprum', 1.44], provida: ['ProVida', 1.45] },
  health: 7, afc: 0.6,
  employer: { pension: 3.5, afc: 2.4, afcFixed: 3, accident: 0.93 },
  // Impuesto único de segunda categoría, monthly: [from UTM, rate %, amount to subtract in UTM]
  tax: [[0, 0, 0], [13.5, 4, 0.54], [30, 8, 1.74], [50, 13.5, 4.49], [70, 23, 11.14], [90, 30.4, 17.8], [120, 35, 23.32], [310, 40, 38.82]],
  week: 42, overtime: 50, vat: 19,
  mortgageRate: 4.5,
};
export const CL_CAP = CL.capUf * CL.uf;
export const CL_BONUS_CAP = 4.75 * CL.minWage / 12;

/** Monthly impuesto único on the taxable base (after pension, health and unemployment insurance). */
export function clTax(base) {
  const utms = pos(base) / CL.utm;
  const i = CL.tax.findLastIndex(([from]) => utms > from);
  const [from, rate, minus] = CL.tax[Math.max(0, i)];
  return { base: pos(base), utms, from: from * CL.utm, rate, rebate: minus * CL.utm, tax: pos(pos(base) * rate / 100 - minus * CL.utm) };
}

/** Take-home pay from the monthly taxable gross (sueldo bruto imponible). bonus: non-taxable meal and transport allowances. */
export function clNetPay({ monthly = 1000000, afp = 'habitat', contract = 'indefinido', bonus = 0 }) {
  const gross = pos(monthly);
  const capped = Math.min(gross, CL_CAP);
  const [name, fee] = CL.afp[afp];
  const pension = capped * (10 + fee) / 100;
  const health = capped * CL.health / 100;
  const afc = contract === 'indefinido' ? Math.min(gross, CL.afcCapUf * CL.uf) * CL.afc / 100 : 0;
  const tax = clTax(gross - pension - health - afc);
  const net = gross - pension - health - afc - tax.tax + pos(bonus);
  const e = CL.employer;
  const employer = capped * (e.pension + e.accident) / 100 + Math.min(gross, CL.afcCapUf * CL.uf) * (contract === 'indefinido' ? e.afc : e.afcFixed) / 100;
  return { monthly: gross, afpName: name, afpRate: 10 + fee, pension, health, afc, tax, bonus: pos(bonus), net, yearly: net * 12, deductions: gross + pos(bonus) - net, rate: gross ? (gross + pos(bonus) - net) / gross : 0, employer };
}

/** Gratificación legal, art. 50: 25% of pay with a yearly cap of 4.75 minimum wages, paid monthly. */
export function clBonus({ base = 600000 }) {
  const quarter = pos(base) * 0.25;
  const bonus = Math.min(quarter, CL_BONUS_CAP);
  return { base: pos(base), quarter, cap: CL_BONUS_CAP, bonus, capped: quarter > CL_BONUS_CAP, gross: pos(base) + bonus, yearly: bonus * 12 };
}

/** Overtime with the 28-day method of the Dirección del Trabajo. */
export function clOvertime({ base = 800000, hours = 10, week = CL.week, surcharge = CL.overtime }) {
  const hour = pos(week) ? pos(base) / 30 * 28 / (4 * pos(week)) : 0;
  const extra = hour * (1 + pos(surcharge) / 100);
  return { hour, extra, pay: extra * pos(hours), factor: pos(base) ? extra / pos(base) : 0 };
}

/**
 * Finiquito. Severance and notice are due when the employer ends the contract for "necesidades de la empresa" (art. 161).
 * Holidays: 15 working days a year; working days become calendar days at 7/5.
 */
export function clSettlement({ monthly = 1000000, years = 3, months = 0, reason = 'necesidades', notice = 'no', daysWorked = 0, sinceMonths = 6, pendingDays = 0 }) {
  const pay = pos(monthly), y = Math.floor(pos(years));
  const base = Math.min(pay, CL_CAP);
  const due = reason === 'necesidades';
  const paidYears = due && y >= 1 ? Math.min(11, y + (pos(months) > 6 ? 1 : 0)) : 0;
  const severance = base * paidYears;
  const noticePay = due && notice === 'no' ? base : 0;
  const workDays = Math.min(12, pos(sinceMonths)) * 1.25 + pos(pendingDays);
  const holidays = workDays * 7 / 5 * pay / 30;
  const salary = Math.min(30, pos(daysWorked)) * pay / 30;
  return { paidYears, severance, noticePay, workDays, holidays, salary, total: severance + noticePay + holidays + salary, capped: due && pay > CL_CAP, topYears: due && y + (pos(months) > 6 ? 1 : 0) > 11 };
}

/** Mortgage in UF. Banks usually want the payment under 25% of income. */
export function clMortgage({ price = 3000, downPct = 20, ratePct = CL.mortgageRate, years = 25, uf = CL.uf }) {
  const down = pos(price) * Math.min(100, pos(downPct)) / 100;
  const amount = pos(price) - down;
  const r = loan({ amount, ratePct: pos(ratePct), months: Math.max(1, pos(years)) * 12 });
  return { down, loan: amount, payment: r.payment, pesos: r.payment * pos(uf), downPesos: down * pos(uf), interest: r.interest, income: r.payment * pos(uf) * 4 };
}

// ======================= Perú =======================

export const PE = {
  year: 2027, uit: 5700, minWage: 1230,
  onp: 13, insurance: 1.12, insuranceCap: 12732.7, // UPDATE: cap of October-December 2026, the SBS sets a new one each quarter; prima de seguro y remuneración máxima asegurable
  // Pension options: [label, % of pay that the AFP charges on top of the 10%]
  pension: { saldo: ['AFP por saldo', 0], onp: ['ONP', 0], habitat: ['Habitat (flujo)', 1.47], integra: ['Integra (flujo)', 1.55], prima: ['Prima (flujo)', 1.6], profuturo: ['Profuturo (flujo)', 1.69] },
  // Renta de quinta: [up to UIT, rate %] after subtracting 7 UIT
  tax: [[5, 8], [20, 14], [35, 17], [45, 20], [Infinity, 30]], exemptUit: 7,
  essalud: 9, eps: 6.75, vat: 18, mortgageRate: 8,
};
export const PE_FAMILY = PE.minWage * 0.1;

/** Renta de quinta categoría for a full year of work. extra: other yearly income from the same job, such as utilidades. */
export function peTax({ monthly = 3000, pays = 14, extra = 0 }) {
  const gross = pos(monthly) * pos(pays) + pos(extra);
  const exempt = PE.exemptUit * PE.uit;
  const base = pos(gross - exempt);
  let tax = 0, from = 0, marginal = 0;
  const parts = [];
  for (const [to, rate] of PE.tax) {
    const top = to * PE.uit;
    const part = pos(Math.min(base, top) - from);
    if (part) { tax += part * rate / 100; marginal = rate; parts.push([rate, part, part * rate / 100]); }
    from = top;
  }
  return { gross, exempt, base, tax, marginal, parts, monthly: tax / 12, rate: gross ? tax / gross : 0 };
}

export function pePension(pay, pension = 'saldo') {
  const p = pos(pay);
  if (pension === 'onp') return { fund: p * PE.onp / 100, fee: 0, insurance: 0, total: p * PE.onp / 100 };
  const fund = p * 0.1, fee = p * PE.pension[pension][1] / 100, insurance = Math.min(p, PE.insuranceCap) * PE.insurance / 100;
  return { fund, fee, insurance, total: fund + fee + insurance };
}

/** Take-home pay of a normal month (without July and December gratificaciones). */
export function peNetPay({ monthly = 3000, pension = 'saldo', family = 'no' }) {
  const allowance = family === 'yes' ? PE_FAMILY : 0;
  const gross = pos(monthly) + allowance;
  const pen = pePension(gross, pension);
  const tax = peTax({ monthly: gross });
  const net = gross - pen.total - tax.monthly;
  return { monthly: gross, allowance, pension: pen, tax, net, fortnight: net / 2, deductions: gross - net, rate: gross ? (gross - net) / gross : 0, essalud: Math.max(gross, PE.minWage) * PE.essalud / 100 };
}

const familyPay = (monthly, family) => pos(monthly) + (family === 'yes' ? PE_FAMILY : 0);

/** July or December gratificación: one pay for a full semester plus the 9% bonus (6.75% with EPS). */
export function peBonus({ monthly = 3000, months = 6, family = 'no', eps = 'no' }) {
  const pay = familyPay(monthly, family);
  const bonus = pay * Math.min(6, Math.floor(pos(months))) / 6;
  const extra = bonus * (eps === 'yes' ? PE.eps : PE.essalud) / 100;
  return { pay, bonus, extra, total: bonus + extra };
}

/** CTS of one semester (deposits in May and November). */
export function peCts({ monthly = 3000, months = 6, days = 0, family = 'no' }) {
  const pay = familyPay(monthly, family);
  const base = pay + pay / 6;
  const m = Math.min(6, Math.floor(pos(months)));
  const byMonths = base / 12 * m, byDays = m === 6 ? 0 : base / 360 * Math.min(29, pos(days));
  return { pay, sixth: pay / 6, base, byMonths, byDays, total: byMonths + byDays };
}

/** Liquidación de beneficios sociales when the job ends. */
export function peSettlement({ monthly = 3000, family = 'no', ctsMonths = 3, bonusMonths = 3, holidayMonths = 6, pendingDays = 0, reason = 'renuncia', years = 2, months = 0 }) {
  const pay = familyPay(monthly, family);
  const cts = peCts({ monthly: pay, months: ctsMonths }).total;
  const b = peBonus({ monthly: pay, months: bonusMonths });
  const holidays = pay / 12 * Math.min(12, pos(holidayMonths)) + pay / 30 * pos(pendingDays);
  const raw = pay * 1.5 * (Math.floor(pos(years)) + Math.min(11, pos(months)) / 12);
  const severance = reason === 'despido' ? Math.min(raw, pay * 12) : 0;
  return { pay, cts, bonus: b.bonus, extra: b.extra, holidays, severance, capped: severance > 0 && raw > pay * 12, total: cts + b.total + holidays + severance };
}

/** Overtime in one day: 25% more for the first two hours, 35% more after that. */
export function peOvertime({ monthly = 3000, first = 10, later = 0 }) {
  const hour = pos(monthly) / 240;
  return { hour, hour25: hour * 1.25, hour35: hour * 1.35, pay25: hour * 1.25 * pos(first), pay35: hour * 1.35 * pos(later), total: hour * (1.25 * pos(first) + 1.35 * pos(later)) };
}

/** Peruvian lenders quote the effective yearly rate (TEA). */
export const teaToNominal = (tea) => 1200 * ((1 + pos(tea) / 100) ** (1 / 12) - 1);
export const peLoan = ({ amount = 10000, tea = 30, months = 24, feePct = 0 }) => loan({ amount: pos(amount), ratePct: teaToNominal(tea), months: Math.max(1, pos(months)), feePct: pos(feePct) });
export function peMortgage({ price = 400000, downPct = 20, tea = PE.mortgageRate, years = 20 }) {
  const down = pos(price) * Math.min(100, pos(downPct)) / 100;
  const amount = pos(price) - down;
  const r = peLoan({ amount, tea, months: Math.max(1, pos(years)) * 12 });
  return { down, loan: amount, payment: r.payment, interest: r.interest, income: r.payment / 0.3 };
}

// ---------- formats ----------
const sign = (sym, n, txt) => (n < 0 ? '-' : '') + sym + txt;
export const clp0 = (n) => { const v = Math.round(n); return sign('$', v, esNum(Math.abs(v))); };
export const uf2 = (n) => esNum(n, 2) + '\u00a0UF';
export const clPct = (n, d = 1, pctValue = false) => esNum(pctValue ? n : n * 100, d) + '\u00a0%';
export const pen0 = (n) => { const v = Math.round(n); return sign('S/\u00a0', v, mxNum(Math.abs(v))); };
export const pen2 = (n) => { const v = round2(n); return sign('S/\u00a0', v, mxNum(Math.abs(v), 2)); };
export const pePct = (n, d = 1, pctValue = false) => mxNum(pctValue ? n : n * 100, d) + '\u00a0%';
