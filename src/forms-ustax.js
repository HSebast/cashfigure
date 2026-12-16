// Forms for the tax refund, capital gains and property tax calculators (U.S. dollars).
import { select, num } from './forms.js';
import { FILING_STATUSES } from './engine.js';
import { STATE_LIST } from './data/states.js';
import { YEARS } from './data/federal.js';
import { PROPERTY_TAX, US_PROPERTY_TAX } from './data/housing.js';

const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const check = (name, label, on = false) => `<label class="check"><input type="checkbox" name="${name}"${on ? ' checked' : ''}> ${label}</label>`;
const yearOptions = () => Object.fromEntries(YEARS.map((y) => [y, `${y}`]));
const stateOptions = Object.fromEntries(STATE_LIST.map((s) => [s.slug, s.name]));
const STATUS3 = { single: FILING_STATUSES.single.replace(' (or married filing separately)', ''), mfj: FILING_STATUSES.mfj, hoh: FILING_STATUSES.hoh };

export function refundForm({ year }) {
  return `<form class="calc" data-calc="refund" data-touched="1" novalidate>
  <div class="grid">
    ${select('year', 'Tax year', yearOptions(), year)}
    ${select('status', 'Filing status', STATUS3, 'single')}
    ${num('wages', 'Wages (W-2 box 1)', 60000, { prefix: '$', step: '100', help: 'Total pay after 401(k) and pre-tax deductions, from your W-2.' })}
    ${num('withheld', 'Federal tax withheld (W-2 box 2)', 6500, { prefix: '$', step: '50', help: 'Add every job. Include estimated tax payments below.' })}
    ${num('children', 'Children under 17 (child tax credit)', 0, { step: '1' })}
    ${num('otherDependents', 'Other dependents', 0, { step: '1', help: 'Children 17 and older and other relatives ($500 credit).' })}
    ${select('eitcKids', 'Children for the earned income credit', { 0: 'None', 1: 'One', 2: 'Two', 3: 'Three or more' }, 0)}
    ${num('otherIncome', 'Other income', 0, { prefix: '$', step: '100', help: 'Interest, side jobs, unemployment, taxable gains.' })}
    ${num('adjustments', 'Adjustments to income', 0, { prefix: '$', step: '100', help: 'Traditional IRA, HSA, student loan interest.' })}
    ${num('itemized', 'Itemized deductions', 0, { prefix: '$', step: '100', help: 'Leave at 0 to take the standard deduction.' })}
    ${num('otherDeductions', 'Other deductions', 0, { prefix: '$', step: '100', help: 'Tips, overtime or senior deductions, if you qualify.' })}
    ${num('estimated', 'Estimated tax payments', 0, { prefix: '$', step: '100' })}
    ${num('otherCredits', 'Other refundable credits', 0, { prefix: '$', step: '50', help: 'American Opportunity credit (refundable part), premium tax credit.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label" data-out="label">Estimated federal refund</span><strong data-out="refund">$0</strong><span class="sub" data-out="sentence"></span></div>
  <table class="breakdown"><tbody>${rows([
    ['Adjusted gross income', 'agi'], ['Deduction', 'deduction'], ['Taxable income', 'taxable'], ['Tax before credits', 'before'], ['Child and dependent credits', 'ctc'],
    ['Income tax owed', 'tax'], ['Federal tax already paid', 'payments'], ['Earned income credit', 'eitc'], ['Additional child tax credit', 'actc'], ['Other credits', 'other'],
  ])}<tr class="net"><td data-out="resultLabel">Refund</td><td data-out="refund2"></td></tr></tbody></table>
  <p class="meta">Marginal rate: <b data-out="marginal"></b>. Estimate of your federal return only; state refunds are separate.</p>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function capGainsForm({ year, state = null }) {
  const stateField = state
    ? `<input type="hidden" name="state" value="${state}">`
    : select('state', 'State', stateOptions, 'texas');
  return `<form class="calc" data-calc="capgains" novalidate>
  <div class="grid">
    ${num('sale', 'Sale price', 60000, { prefix: '$', step: '500' })}
    ${num('basis', 'Purchase price (cost basis)', 10000, { prefix: '$', step: '500', help: 'What you paid, plus fees, commissions and improvements.' })}
    ${select('term', 'How long did you own it?', { long: 'More than 1 year (long-term)', short: '1 year or less (short-term)' }, 'long')}
    ${num('income', 'Your other income this year', 80000, { prefix: '$', step: '1000', help: 'Wages and other income before deductions, not counting this sale.' })}
    ${select('status', 'Filing status', STATUS3, 'single')}
    ${stateField}
    ${select('year', 'Tax year', yearOptions(), year)}
  </div>
  ${check('homeSale', 'This is the sale of my main home (up to $250,000 of gain, or $500,000 if married filing jointly, is tax-free)')}
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Capital gains tax</span><strong data-out="total">$0</strong><span class="sub">On a gain of <span data-out="gain"></span> · effective rate <span data-out="effective"></span></span></div>
  <table class="breakdown"><tbody>${rows([
    ['Capital gain', 'gain2'], ['Home sale exclusion', 'exclusion'], ['Taxable gain', 'taxableGain'], ['Federal capital gains tax', 'federal'], ['Net investment income tax (3.8%)', 'niit'], ['State tax on the gain', 'stateTax'],
  ])}<tr class="net"><td>Total tax</td><td data-out="total2"></td></tr>${rows([['You keep after tax', 'net', 'net']])}</tbody></table>
  <p class="meta" data-out="rate"></p>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function propertyTaxForm({ state = null } = {}) {
  const pct = ((state ? PROPERTY_TAX[state][0] : US_PROPERTY_TAX) * 100).toFixed(2);
  const stateField = state
    ? `<input type="hidden" name="state" value="${state}">`
    : select('state', 'State (sets the average rate)', { '': 'U.S. average', ...stateOptions }, '');
  return `<form class="calc" data-calc="proptax" novalidate>
  <div class="grid">
    ${num('value', 'Home value', 400000, { prefix: '$', step: '1000' })}
    ${stateField}
    ${num('ratePct', 'Property tax rate', pct, { suffix: '%', step: '0.01', help: 'Yearly tax as a share of home value. Filled in from the state average; use your county rate if you know it.' })}
    ${num('exemption', 'Homestead exemption', 0, { prefix: '$', step: '1000', help: 'Amount of value that is not taxed, if your state gives one.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Property tax per year</span><strong data-out="year">$0</strong><span class="sub"><span data-out="month"></span> a month</span></div>
  <table class="breakdown"><tbody>${rows([['Taxable value', 'taxable'], ['Property tax per month', 'month2'], ['Over 10 years', 'tenYears'], ['Compared with the U.S. average', 'vsUs']])}</tbody></table>
</div>`;
}
