// Forms for the seller fee, YouTube, raise, freelance rate, break-even and NPV/IRR calculators (U.S. dollars).
import { select, num } from './forms.js';
import { PAYPAL, EBAY } from './data/fees.js';

const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const warn = '<p class="meta warn" data-out="warn" hidden></p>';
const check = (name, label, on = false) => `<label class="check"><input type="checkbox" name="${name}"${on ? ' checked' : ''}> ${label}</label>`;
const radios = (name, aria, list) => `<div class="mode" role="radiogroup" aria-label="${aria}">${list.map(([v, l], i) => `<label><input type="radio" name="${name}" value="${v}"${i ? '' : ' checked'}> ${l}</label>`).join('')}</div>`;

export function paypalForm() {
  return `<form class="calc" data-calc="paypal" novalidate>
  ${radios('mode', 'Direction', [['receive', 'Fee on a payment I receive'], ['ask', 'How much to ask for']])}
  <div class="grid">
    ${num('amount', 'Amount', 100, { prefix: '$', step: '0.01' })}
    ${select('type', 'Payment type', Object.fromEntries(Object.entries(PAYPAL.types).map(([k, t]) => [k, t.label])), 'checkout')}
  </div>
  ${check('international', 'The buyer is outside the U.S. (+1.5%)')}
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">PayPal fee</span><strong data-out="fee">$0</strong><span class="sub" data-out="sentence"></span></div>
  <table class="breakdown"><tbody>${rows([['Buyer pays', 'charge'], ['PayPal fee', 'fee2'], ['You receive', 'net', 'net'], ['Fee rate', 'rate']])}</tbody></table>
</div>`;
}

const sellerResults = (extra) => `<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Your profit</span><strong data-out="profit">$0</strong><span class="sub">Fees <span data-out="fees"></span> (<span data-out="feePct"></span> of the sale) · margin <span data-out="margin"></span></span></div>
  <table class="breakdown"><tbody>${rows(extra)}</tbody></table>
</div>`;

export function ebayForm() {
  return `<form class="calc" data-calc="ebay" novalidate>
  <div class="grid">
    ${num('price', 'Sale price', 50, { prefix: '$', step: '0.01' })}
    ${num('shipping', 'Shipping charged to buyer', 8, { prefix: '$', step: '0.01' })}
    ${select('category', 'Category', Object.fromEntries(Object.entries(EBAY.categories).map(([k, c]) => [k, c.label])), 'most')}
    ${num('taxPct', 'Buyer sales tax', 7, { suffix: '%', step: '0.01', help: 'eBay charges its fee on the total including tax.' })}
    ${num('itemCost', 'What the item cost you', 20, { prefix: '$', step: '0.01' })}
    ${num('shippingCost', 'Your shipping cost', 8, { prefix: '$', step: '0.01' })}
    ${num('promotedPct', 'Promoted listing ad rate', 0, { suffix: '%', step: '0.5' })}
  </div>
  ${check('international', 'International buyer without eBay International Shipping (+1.65%)')}
  ${check('belowStandard', 'My seller level is below standard (+6% on the final value fee)')}
</form>${sellerResults([['Final value fee', 'fvf'], ['Per-order fee', 'orderFee'], ['International fee', 'intl'], ['Promoted listing fee', 'promoted'], ['Total eBay fees', 'fees2', 'net']])}`;
}

export function etsyForm() {
  return `<form class="calc" data-calc="etsy" novalidate>
  <div class="grid">
    ${num('price', 'Item price', 30, { prefix: '$', step: '0.01' })}
    ${num('shipping', 'Shipping charged to buyer', 5, { prefix: '$', step: '0.01' })}
    ${num('taxPct', 'Buyer sales tax', 7, { suffix: '%', step: '0.01', help: 'Payment processing is charged on the total including tax.' })}
    ${num('itemCost', 'Materials and labor', 8, { prefix: '$', step: '0.01' })}
    ${num('shippingCost', 'Your shipping cost', 5, { prefix: '$', step: '0.01' })}
    ${select('offsite', 'Sale from an Offsite Ad?', { none: 'No', small: 'Yes: 15% (shop sales under $10,000 a year)', large: 'Yes: 12% (shop sales over $10,000 a year)' }, 'none')}
  </div>
</form>${sellerResults([['Listing fee', 'listing'], ['Transaction fee (6.5%)', 'transaction'], ['Payment processing (3% + $0.25)', 'processing'], ['Offsite Ads fee', 'ads'], ['Total Etsy fees', 'fees2', 'net']])}`;
}

export function youtubeForm() {
  return `<form class="calc" data-calc="youtube" novalidate>
  <div class="grid">
    ${num('dailyViews', 'Long-form video views per day', 10000, { step: '100' })}
    ${num('rpm', 'RPM (your earnings per 1,000 views)', 3, { prefix: '$', step: '0.1', help: 'Often $1 to $5; finance, tech and business channels earn $8 to $15 or more.' })}
    ${num('shortsDaily', 'Shorts views per day', 0, { step: '1000' })}
    ${num('shortsRpm', 'Shorts RPM', 0.07, { prefix: '$', step: '0.01', help: 'Usually $0.03 to $0.10.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Estimated earnings per month</span><strong data-out="month">$0</strong><span class="sub"><span data-out="year"></span> a year</span></div>
  <table class="breakdown"><tbody>${rows([['Per day', 'day'], ['Per month', 'month2'], ['Per year', 'year2', 'net']])}</tbody></table>
</div>`;
}

export function raiseForm() {
  return `<form class="calc" data-calc="raise" novalidate>
  ${radios('mode', 'Raise type', [['percent', 'I know the raise %'], ['amount', 'I know my new salary']])}
  <div class="grid">
    ${num('salary', 'Current salary per year', 60000, { prefix: '$', step: '500', help: 'Hourly? Multiply by 2,080 (40 hours × 52 weeks).' })}
    <div data-mode="percent">${num('raisePct', 'Raise', 4, { suffix: '%', step: '0.1' })}</div>
    <div data-mode="amount" hidden>${num('newSalary', 'New salary per year', 64000, { prefix: '$', step: '500' })}</div>
    ${select('periods', 'Paychecks per year', { 52: 'Weekly (52)', 26: 'Every two weeks (26)', 24: 'Twice a month (24)', 12: 'Monthly (12)' }, 26)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">New salary</span><strong data-out="newSalary">$0</strong><span class="sub"><span data-out="increase"></span> more a year (<span data-out="pct"></span>)</span></div>
  <table class="breakdown"><tbody>${rows([['More per month', 'perMonth'], ['More per paycheck (before tax)', 'perCheck'], ['More per hour (40-hour week)', 'perHour'], ['New hourly rate', 'newHourly']])}</tbody></table>
  ${warn}
</div>`;
}

export function freelanceForm() {
  return `<form class="calc" data-calc="freelance" novalidate>
  <div class="grid">
    ${num('income', 'Take-home income you want per year', 70000, { prefix: '$', step: '1000' })}
    ${num('expenses', 'Business costs per year', 8000, { prefix: '$', step: '500', help: 'Health insurance, software, equipment, office, accountant.' })}
    ${num('taxPct', 'Taxes (self-employment + income tax)', 30, { suffix: '%', step: '1' })}
    ${num('hoursWeek', 'Billable hours per week', 30, { step: '1', help: 'Not hours worked: admin and sales time is unpaid.' })}
    ${num('weeksOff', 'Weeks off per year (vacation, sick, holidays)', 6, { step: '1' })}
    ${num('profitPct', 'Safety margin', 10, { suffix: '%', step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Minimum hourly rate</span><strong data-out="hourly">$0</strong><span class="sub">Day rate (8 hours) <span data-out="day"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Revenue you need per year', 'revenue'], ['Billable hours per year', 'hours'], ['Per week', 'week'], ['Per month', 'month']])}</tbody></table>
</div>`;
}

export function breakEvenForm() {
  return `<form class="calc" data-calc="breakeven" novalidate>
  <div class="grid">
    ${num('fixed', 'Fixed costs (per month or in total)', 10000, { prefix: '$', step: '100', help: 'Rent, salaries, software: costs that do not change with sales.' })}
    ${num('price', 'Price per unit', 50, { prefix: '$', step: '0.01' })}
    ${num('variable', 'Variable cost per unit', 20, { prefix: '$', step: '0.01', help: 'Materials, shipping, payment fees per sale.' })}
    ${num('targetProfit', 'Target profit (optional)', 0, { prefix: '$', step: '100' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Break-even point</span><strong data-out="units">0</strong><span class="sub">units, or <span data-out="revenue"></span> in sales</span></div>
  <table class="breakdown"><tbody>${rows([['Contribution margin per unit', 'margin'], ['Contribution margin ratio', 'marginPct'], ['Units for your target profit', 'targetUnits']])}</tbody></table>
  ${warn}
</div>`;
}

export function cashFlowForm({ focus = 'npv' } = {}) {
  return `<form class="calc" data-calc="cashflow" novalidate>
  <div class="grid">
    ${num('initial', 'Initial investment', 10000, { prefix: '$', step: '100' })}
    ${num('ratePct', 'Discount rate', 8, { suffix: '%', step: '0.1', help: focus === 'npv' ? 'Your required return or cost of capital.' : 'Used for NPV only.' })}
    <label class="field"><span>Cash flows for year 1, 2, 3…</span><div class="input"><input type="text" name="flows" value="3000, 4000, 4000, 3500" inputmode="decimal"></div><small>Separate with commas. Use a minus sign for a year with a loss.</small></label>
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">${focus === 'npv' ? 'Net present value' : 'Internal rate of return'}</span><strong data-out="${focus}">0</strong><span class="sub" data-out="verdict"></span></div>
  <table class="breakdown"><tbody>${rows([[focus === 'npv' ? 'IRR' : 'NPV at the discount rate', focus === 'npv' ? 'irr' : 'npv'], ['Payback period', 'payback'], ['Total cash in minus investment', 'total']])}</tbody></table>
</div>`;
}
