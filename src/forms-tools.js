// Forms for amortization, affordability, sales tax, inflation, refinance, extra payment, DTI and credit card interest.
// Every form carries a hidden "cur" field so one browser handler can format USD, CAD, AUD or GBP.
import { select, num } from './forms.js';
import { STATE_LIST } from './data/states.js';
import { SALES_TAX } from './data/sales-tax.js';
import { cpiYears } from './tools.js';

const SYM = { usd: '$', cad: '$', aud: '$', gbp: '£' };
const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${value}">`;
const warn = '<p class="meta warn" data-out="warn" hidden></p>';

export function amortForm({ cur = 'usd', principal = 300000, ratePct = 7, years = 30, semi = false } = {}) {
  const s = SYM[cur];
  return `<form class="calc" data-calc="amort" novalidate>${hidden('cur', cur)}
  <div class="grid">
    ${num('principal', 'Loan amount', principal, { prefix: s, step: '1000' })}
    ${num('ratePct', 'Interest rate', ratePct, { suffix: '%', step: '0.01' })}
    ${num('years', semi ? 'Amortization (years)' : 'Loan term (years)', years, { step: '1' })}
    ${num('extraMonthly', 'Extra payment per month', 0, { prefix: s, step: '50' })}
    ${semi ? select('compounding', 'Compounding', { semi: 'Semi-annual (fixed-rate mortgage)', monthly: 'Monthly (variable rate, other loans)' }, 'semi') : hidden('compounding', 'monthly')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly payment</span><strong data-out="payment">${s}0</strong><span class="sub">Paid off in <span data-out="payoff"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Total interest', 'totalInterest'], ['Total of all payments', 'totalPaid'], ['Interest saved with extra payments', 'saved', 'net']])}
  </tbody></table>
  <h3>Amortization schedule by year</h3>
  <div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th>Principal paid</th><th>Interest paid</th><th>Balance</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
  <details><summary>Show the month-by-month schedule</summary><div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody data-out-html="monthly"></tbody></table></div></details>
</div>`;
}

const affordResults = (s, extraRows) => `<div class="results" aria-live="polite">
  <div class="headline"><span class="label">You can afford a home up to</span><strong data-out="price">${s}0</strong><span class="sub">Loan <span data-out="loan"></span> · payment <span data-out="payment"></span> a month</span></div>
  <table class="breakdown"><tbody>${rows(extraRows)}</tbody></table>
  ${warn}
</div>`;

export function affordUsForm({ rate = 7 } = {}) {
  return `<form class="calc" data-calc="afford" novalidate>${hidden('cur', 'usd')}${hidden('country', 'us')}
  <div class="grid">
    ${num('income', 'Household income per year (before tax)', 100000, { prefix: '$', step: '1000' })}
    ${num('debts', 'Other debt payments per month', 500, { prefix: '$', step: '50', help: 'Car, student loan, minimum card payments, child support.' })}
    ${num('down', 'Down payment', 60000, { prefix: '$', step: '1000' })}
    ${num('ratePct', 'Mortgage rate', rate, { suffix: '%', step: '0.01' })}
    ${select('years', 'Loan term', { 30: '30 years', 20: '20 years', 15: '15 years' }, 30)}
    ${num('taxPct', 'Property tax rate', 0.9, { suffix: '%', step: '0.01' })}
    ${num('insuranceYear', 'Homeowners insurance per year', 1800, { prefix: '$', step: '50' })}
    ${num('otherMonthly', 'HOA dues per month', 0, { prefix: '$', step: '10' })}
    ${select('ratio', 'Lender limits', { '28/36': 'Conservative (28% / 36%)', '31/43': 'FHA (31% / 43%)', '36/45': 'Stretch (36% / 45%)' }, '28/36')}
  </div>
</form>${affordResults('$', [['Maximum housing payment', 'budget'], ['Housing limit (front-end ratio)', 'frontLimit'], ['Housing limit after your other debts (back-end ratio)', 'backLimit'], ['Property tax, insurance, HOA and PMI in the payment', 'extras']])}`;
}

export function affordCaForm({ rate }) {
  return `<form class="calc" data-calc="afford" novalidate>${hidden('cur', 'cad')}${hidden('country', 'ca')}
  <div class="grid">
    ${num('income', 'Household income per year (before tax)', 120000, { prefix: '$', step: '1000' })}
    ${num('debts', 'Other debt payments per month', 400, { prefix: '$', step: '50', help: 'Car loan, student loan, 3% of credit card balances, lines of credit.' })}
    ${num('down', 'Down payment', 80000, { prefix: '$', step: '1000' })}
    ${num('ratePct', 'Mortgage rate', rate, { suffix: '%', step: '0.01', help: 'You must qualify at the higher of this rate + 2% or 5.25% (stress test).' })}
    ${select('years', 'Amortization', { 25: '25 years', 30: '30 years (first-time buyers, new builds or uninsured)' }, 25)}
    ${num('taxPct', 'Property tax rate', 1, { suffix: '%', step: '0.01' })}
    ${num('otherMonthly', 'Heating + half of condo fees per month', 150, { prefix: '$', step: '10' })}
  </div>
</form>${affordResults('$', [['Stress-test rate', 'testRate'], ['Payment at the stress-test rate', 'testPayment'], ['Maximum housing costs (GDS 39%)', 'frontLimit'], ['Maximum total debts (TDS 44%)', 'backLimit'], ['CMHC insurance added to the loan', 'premium']])}`;
}

export function affordAuForm({ rate }) {
  return `<form class="calc" data-calc="afford" novalidate>${hidden('cur', 'aud')}${hidden('country', 'au')}
  <div class="grid">
    ${num('income', 'Household income per year (before tax)', 150000, { prefix: '$', step: '1000' })}
    ${num('debts', 'Other loan repayments per month', 300, { prefix: '$', step: '50', help: 'Car loan, personal loans, and about 3% of your credit card limits.' })}
    ${num('down', 'Deposit', 100000, { prefix: '$', step: '1000' })}
    ${num('ratePct', 'Interest rate', rate, { suffix: '%', step: '0.01', help: 'Banks test your repayments at this rate + 3% (APRA serviceability buffer).' })}
    ${select('years', 'Loan term', { 30: '30 years', 25: '25 years' }, 30)}
    ${select('share', 'Share of gross income for repayments', { 30: '30% (common guide)', 35: '35% (stretch)' }, 30)}
  </div>
</form>${affordResults('$', [['Assessment rate (rate + 3%)', 'testRate'], ['Repayment at the assessment rate', 'testPayment'], ['Repayment budget per month', 'budget']])}`;
}

export function affordUkForm({ rate }) {
  return `<form class="calc" data-calc="afford-multiple" novalidate>${hidden('cur', 'gbp')}
  <div class="grid">
    ${num('income', 'Household income per year (before tax)', 60000, { prefix: '£', step: '1000', help: 'Add both incomes for a joint mortgage.' })}
    ${select('multiple', 'Income multiple', { 4: '4 times income', 4.5: '4.5 times (most lenders)', 5: '5 times', 5.5: '5.5 times (some lenders, high earners)' }, 4.5)}
    ${num('deposit', 'Deposit', 30000, { prefix: '£', step: '1000' })}
    ${num('debts', 'Other debt payments per month', 0, { prefix: '£', step: '50' })}
    ${num('ratePct', 'Mortgage rate', rate, { suffix: '%', step: '0.01' })}
    ${num('years', 'Mortgage term (years)', 25, { step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">You could buy a home up to</span><strong data-out="price">£0</strong><span class="sub">Mortgage <span data-out="loan"></span> · <span data-out="payment"></span> a month</span></div>
  <table class="breakdown"><tbody>${rows([['Monthly repayment', 'payment2'], ['Repayment if rates rise 3%', 'stressPayment'], ['Deposit as a share of the price', 'depositPct']])}</tbody></table>
</div>`;
}

export function salesTaxForm({ state = null } = {}) {
  const rate = state ? +(SALES_TAX[state][0] + SALES_TAX[state][1]).toFixed(3) : 7;
  const stateField = state ? hidden('state', state)
    : select('state', 'State', { '': 'Choose a state', ...Object.fromEntries(STATE_LIST.map((s) => [s.slug, s.name])) }, '', ' data-taxstate');
  return `<form class="calc" data-calc="sales-tax" novalidate>${hidden('cur', 'usd')}
  <div class="mode" role="radiogroup" aria-label="Add or remove tax">
    <label><input type="radio" name="mode" value="add" checked> Add tax to a price</label>
    <label><input type="radio" name="mode" value="remove"> Find the tax in a total</label>
  </div>
  <div class="grid">
    ${num('amount', 'Amount', 100, { prefix: '$', step: '0.01' })}
    ${stateField}
    ${num('ratePct', 'Sales tax rate', rate, { suffix: '%', step: '0.001', help: state ? 'State rate plus the average local rate. Use your city or county rate if you know it.' : 'Pick a state to fill in its average combined rate, or type your local rate.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Sales tax</span><strong data-out="tax">$0</strong><span class="sub">Total with tax <span data-out="gross"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Price before tax', 'net'], ['Sales tax', 'tax2'], ['Total with tax', 'gross2', 'net']])}</tbody></table>
</div>`;
}

export function inflationForm({ country = 'us', cur = 'usd', from = 2000 } = {}) {
  const years = cpiYears(country);
  const opts = Object.fromEntries(years.map((y) => [y, String(y)]));
  const last = years[years.length - 1];
  return `<form class="calc" data-calc="inflation" novalidate>${hidden('cur', cur)}${hidden('country', country)}
  <div class="grid">
    ${num('amount', 'Amount', 100, { prefix: SYM[cur], step: '0.01' })}
    ${select('from', 'In the year', opts, from)}
    ${select('to', 'Is worth in', opts, last)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Same buying power</span><strong data-out="value">${SYM[cur]}0</strong><span class="sub"><span data-out="sentence"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Total price change', 'change'], ['Average inflation per year', 'yearly'], ['Years', 'years']])}</tbody></table>
  ${warn}
</div>`;
}

export function refinanceForm() {
  return `<form class="calc" data-calc="refinance" novalidate>${hidden('cur', 'usd')}
  <div class="grid">
    ${num('balance', 'Current loan balance', 300000, { prefix: '$', step: '1000' })}
    ${num('currentRatePct', 'Current interest rate', 7.5, { suffix: '%', step: '0.01' })}
    ${num('remainingYears', 'Years left on current loan', 27, { step: '1' })}
    ${num('newRatePct', 'New interest rate', 6.25, { suffix: '%', step: '0.01' })}
    ${select('newYears', 'New loan term', { 30: '30 years', 20: '20 years', 15: '15 years', 10: '10 years' }, 30)}
    ${num('closingCosts', 'Closing costs', 6000, { prefix: '$', step: '100', help: 'Usually 2% to 5% of the loan.' })}
  </div>
  <label class="check"><input type="checkbox" name="rollCosts"> Add the closing costs to the new loan</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly savings</span><strong data-out="monthlySavings">$0</strong><span class="sub">Break-even in <span data-out="breakEven"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Current payment (principal &amp; interest)', 'oldPayment'], ['New payment', 'newPayment'], ['Interest left on current loan', 'oldInterest'], ['Interest on new loan', 'newInterest'], ['Lifetime savings after closing costs', 'lifetimeSavings', 'net']])}</tbody></table>
  ${warn}
</div>`;
}

export function extraPaymentForm() {
  return `<form class="calc" data-calc="extra" novalidate>${hidden('cur', 'usd')}
  <div class="grid">
    ${num('principal', 'Mortgage balance', 320000, { prefix: '$', step: '1000' })}
    ${num('ratePct', 'Interest rate', 7, { suffix: '%', step: '0.01' })}
    ${num('years', 'Years left', 30, { step: '1' })}
    ${num('extraMonthly', 'Extra each month', 200, { prefix: '$', step: '25' })}
    ${num('extraYearly', 'Extra once a year', 0, { prefix: '$', step: '100', help: 'A tax refund or bonus, for example.' })}
    ${num('lumpSum', 'One-time extra payment now', 0, { prefix: '$', step: '500' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Interest saved</span><strong data-out="interestSaved">$0</strong><span class="sub">Paid off <span data-out="timeSaved"></span> sooner</span></div>
  <table class="breakdown"><tbody>${rows([['Regular monthly payment', 'payment'], ['Payoff without extra payments', 'basePayoff'], ['Payoff with extra payments', 'payoff'], ['Total interest without extra payments', 'baseInterest'], ['Total interest with extra payments', 'interest', 'net']])}</tbody></table>
</div>`;
}

export function dtiForm() {
  return `<form class="calc" data-calc="dti" novalidate>${hidden('cur', 'usd')}
  <div class="grid">
    ${num('income', 'Gross income per year (before tax)', 75000, { prefix: '$', step: '1000' })}
    ${num('housing', 'Rent or mortgage payment', 1600, { prefix: '$', step: '50', help: 'Include property tax, insurance and HOA if you own.' })}
    ${num('car', 'Car loan payments', 450, { prefix: '$', step: '25' })}
    ${num('student', 'Student loan payments', 250, { prefix: '$', step: '25' })}
    ${num('cards', 'Credit card minimum payments', 100, { prefix: '$', step: '25' })}
    ${num('other', 'Other debts (personal loans, child support)', 0, { prefix: '$', step: '25' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Debt-to-income ratio</span><strong data-out="back">0%</strong><span class="sub" data-out="verdict"></span></div>
  <table class="breakdown"><tbody>${rows([['Gross monthly income', 'gross'], ['Total monthly debt payments', 'total'], ['Front-end ratio (housing only)', 'front'], ['Room left before 36%', 'room36'], ['Room left before 43%', 'room43']])}</tbody></table>
</div>`;
}

export function cardInterestForm({ cur = 'usd', apr = 22 } = {}) {
  const s = SYM[cur];
  return `<form class="calc" data-calc="card-interest" novalidate>${hidden('cur', cur)}
  <div class="grid">
    ${num('balance', 'Card balance', 3000, { prefix: s, step: '50' })}
    ${num('aprPct', 'APR (interest rate)', apr, { suffix: '%', step: '0.1' })}
    ${num('days', 'Days in billing cycle', 30, { step: '1' })}
    ${num('payment', 'Monthly payment (0 = minimum payment)', 0, { prefix: s, step: '10' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Interest this month</span><strong data-out="thisMonth">${s}0</strong><span class="sub">Daily rate <span data-out="daily"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Interest over a year if the balance stays the same', 'perYear'], ['First payment', 'firstPayment'], ['Time to pay off', 'time'], ['Total interest until paid off', 'totalInterest', 'net']])}</tbody></table>
  ${warn}
</div>`;
}
