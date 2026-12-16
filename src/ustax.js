// Math for the tax refund, capital gains and property tax calculators. Shared by the build and the browser.
import { federalData, federalIncomeTax, stateIncomeTax, taxFromBrackets } from './engine.js';
import { STATES } from './data/states.js';
import { usTax, EITC_PHASE_IN, EITC_PHASE_OUT, ACTC_RATE, ACTC_FLOOR, NIIT, HOME_EXCLUSION, STATE_GAINS } from './data/ustax.js';

const r2 = (n) => Math.round(n * 100) / 100;
const status3 = (s) => (s === 'mfj' || s === 'hoh' ? s : 'single');

/** Earned income credit for the year. kids: number of qualifying children (3 means 3 or more). */
export function eitc({ year, status, kids = 0, earned = 0, agi = 0 }) {
  const t = usTax(year).eitc;
  const n = Math.min(3, Math.max(0, Math.floor(kids)));
  if (status === 'mfs' || earned <= 0) return 0;
  const joint = status === 'mfj';
  const start = (joint ? t.startJoint : t.startSingle)[n];
  const max = t.max[n];
  const phaseIn = earned >= t.earned[n] ? max : earned * EITC_PHASE_IN[n];
  const phaseOut = Math.max(0, max - Math.max(0, Math.max(earned, agi) - start) * EITC_PHASE_OUT[n]);
  return r2(Math.max(0, Math.min(phaseIn, phaseOut)));
}

/**
 * Federal refund estimate. Wages are box 1 of the W-2. Other credits are treated as refundable.
 * Returns refund (positive) or amountOwed (negative refund).
 */
export function taxRefund({ year, status = 'single', wages = 0, otherIncome = 0, adjustments = 0, itemized = 0, otherDeductions = 0, children = 0, otherDependents = 0, eitcKids = 0, withheld = 0, estimated = 0, otherCredits = 0 }) {
  const s = status3(status);
  const fed = federalData(year);
  const agi = Math.max(0, wages + otherIncome - adjustments);
  const std = fed.standardDeduction[s];
  const deduction = Math.max(std, itemized);
  const taxable = Math.max(0, agi - deduction - otherDeductions);
  const before = taxFromBrackets(taxable, fed.brackets[s]);
  const over = Math.max(0, agi - fed.ctcPhaseoutStart[s]);
  const ctcFull = children * fed.childTaxCredit;
  const total = Math.max(0, ctcFull + otherDependents * fed.otherDependentCredit - Math.ceil(over / 1000) * 50);
  const nonrefundable = Math.min(before, total);
  const ctcPart = Math.min(total, ctcFull);
  const unused = Math.max(0, Math.min(ctcPart, total - nonrefundable));
  const actc = Math.min(unused, children * usTax(year).refundableCtc, ACTC_RATE * Math.max(0, wages - ACTC_FLOOR));
  const eic = eitc({ year, status: s, kids: eitcKids, earned: wages, agi });
  const tax = before - nonrefundable;
  const payments = withheld + estimated;
  const credits = actc + eic + otherCredits;
  const result = payments + credits - tax;
  return {
    agi, deduction, standardDeduction: std, taxable, before, ctc: nonrefundable, tax, actc: r2(actc), eitc: eic, otherCredits, payments, credits,
    refund: r2(result), marginal: fed.brackets[s].find(([u]) => taxable <= u)[1],
  };
}

/** State tax on a capital gain: the extra state tax the gain adds on top of `income`. */
export function stateGainTax({ state, year, status = 'single', income = 0, gain = 0, longTerm = true }) {
  const st = STATES[state];
  const rule = STATE_GAINS[state];
  if (!st || gain <= 0) return { tax: 0, rule: 'none' };
  if (rule && rule.type === 'none') return { tax: 0, rule: 'none' };
  if (st.tax.type === 'none' && !(rule && rule.type === 'wa')) return { tax: 0, rule: 'none' };
  if (rule && rule.type === 'wa') {
    if (!longTerm) return { tax: 0, rule: 'wa' };
    const taxable = Math.max(0, gain - rule.deduction);
    return { tax: r2(Math.min(taxable, rule.upper) * rule.rate + Math.max(0, taxable - rule.upper) * rule.upperRate), rule: 'wa' };
  }
  const s = status3(status);
  const fed0 = federalIncomeTax({ year, status: s, wages: income }).tax;
  const fed1 = federalIncomeTax({ year, status: s, wages: income + gain }).tax;
  const at = (wages, fedTax) => stateIncomeTax({ state, year, status: s, wages, fedTax }).tax;
  const base = at(income, fed0);
  const ordinary = at(income + gain, fed1) - base;
  if (!rule || rule.type === 'ordinary') return { tax: r2(ordinary), rule: 'ordinary' };
  if (rule.type === 'exclude') {
    if (!longTerm) return { tax: r2(ordinary), rule: 'ordinary' };
    return { tax: r2(at(income + gain * (1 - rule.share), fed1) - base), rule: 'exclude' };
  }
  if (rule.type === 'cap') return { tax: r2(longTerm ? Math.min(ordinary, gain * rule.rate) : ordinary), rule: 'cap' };
  if (rule.type === 'flat') {
    const above = Math.max(0, Math.min(gain, income + gain - rule.surtax.threshold));
    return { tax: r2(gain * (longTerm ? rule.long : rule.short) + above * rule.surtax.rate), rule: 'flat' };
  }
  if (rule.type === 'surtax') {
    const over = rule.threshold === 1000000 ? Math.max(0, Math.min(gain, income + gain - rule.threshold)) : (income + gain > rule.threshold ? gain : 0);
    return { tax: r2(ordinary + over * rule.rate), rule: 'surtax' };
  }
  return { tax: r2(ordinary), rule: 'ordinary' };
}

/**
 * Capital gains tax on selling an asset: federal (short or long term), 3.8% net investment income tax and state tax.
 * income: other income for the year (wages etc.), before the standard deduction.
 */
export function capitalGains({ year, status = 'single', income = 0, basis = 0, sale = 0, longTerm = true, state = 'texas', homeSale = false }) {
  const s = status3(status);
  const fed = federalData(year);
  const t = usTax(year);
  const rawGain = sale - basis;
  const exclusion = homeSale && rawGain > 0 ? Math.min(rawGain, HOME_EXCLUSION[s]) : 0;
  const gain = Math.max(0, rawGain - exclusion);
  const before = Math.max(0, income - fed.standardDeduction[s]);
  let federal = 0, zeroPart = 0, fifteenPart = 0, twentyPart = 0;
  if (gain > 0) {
    if (!longTerm) {
      federal = taxFromBrackets(before + gain, fed.brackets[s]) - taxFromBrackets(before, fed.brackets[s]);
    } else {
      const top = before + gain;
      zeroPart = Math.max(0, Math.min(top, t.gainsZero[s]) - before);
      fifteenPart = Math.max(0, Math.min(top, t.gainsFifteen[s]) - Math.max(before, t.gainsZero[s]));
      twentyPart = gain - zeroPart - fifteenPart;
      federal = fifteenPart * 0.15 + twentyPart * 0.2;
    }
  }
  const niit = Math.max(0, Math.min(gain, income + gain - NIIT.threshold[s])) * NIIT.rate;
  const st = stateGainTax({ state, year, status: s, income, gain, longTerm });
  const total = federal + niit + st.tax;
  return {
    gain: r2(rawGain), taxableGain: r2(gain), exclusion: r2(exclusion), federal: r2(federal), niit: r2(niit), state: st.tax, stateRule: st.rule,
    total: r2(total), net: r2(sale - total), effective: gain > 0 ? total / gain : 0, zeroPart: r2(zeroPart), fifteenPart: r2(fifteenPart), twentyPart: r2(twentyPart),
    longTerm,
  };
}

/** Yearly and monthly property tax on a home. exemption is subtracted from the taxable value. */
export function homePropertyTax({ value = 0, ratePct = 0.9, exemption = 0, usRatePct = 0.9 }) {
  const taxable = Math.max(0, value - exemption);
  const year = taxable * ratePct / 100;
  return { taxable, year: r2(year), month: r2(year / 12), vsUs: r2(year - Math.max(0, value) * usRatePct / 100), tenYears: r2(year * 10) };
}
