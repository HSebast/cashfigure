// Forms for the money calculators (mortgage, loan, savings, credit card, 401(k), rent vs. buy).
import { select, num } from './forms.js';
import { STATES, STATE_LIST } from './data/states.js';
import { PROPERTY_TAX, MORTGAGE_RATES, US_PROPERTY_TAX } from './data/housing.js';

const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');

export function mortgageForm({ state = null } = {}) {
  const st = state ? STATES[state] : null;
  const taxPct = ((st ? PROPERTY_TAX[st.slug][0] : US_PROPERTY_TAX) * 100).toFixed(2);
  const stateField = st
    ? `<input type="hidden" name="state" value="${st.slug}">`
    : select('state', 'State (sets property tax)', { '': 'U.S. average', ...Object.fromEntries(STATE_LIST.map((s) => [s.slug, s.name])) }, '', ' data-taxstate');
  return `<form class="calc" data-calc="mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Home price', 400000, { prefix: '$', step: '1000' })}
    ${num('downPct', 'Down payment', 20, { suffix: '%', step: '1' })}
    ${num('ratePct', 'Interest rate', MORTGAGE_RATES.thirty, { suffix: '%', step: '0.01', help: `30-year average ${MORTGAGE_RATES.thirty}% (${MORTGAGE_RATES.source}, ${MORTGAGE_RATES.asOf}).` })}
    ${select('years', 'Loan term', { 30: '30 years', 20: '20 years', 15: '15 years', 10: '10 years' }, 30)}
    ${stateField}
    ${num('propertyTaxPct', 'Property tax rate', taxPct, { suffix: '%', step: '0.01', help: 'Yearly tax as a share of the home price. Filled in from the state average.' })}
    ${num('insuranceYear', 'Homeowners insurance per year', 1800, { prefix: '$', step: '50' })}
    ${num('hoaMonthly', 'HOA dues per month', 0, { prefix: '$', step: '10' })}
    ${num('extraMonthly', 'Extra principal per month', 0, { prefix: '$', step: '50' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly payment</span><strong data-out="total">$0</strong><span class="sub">Loan amount <span data-out="loan"></span> · paid off in <span data-out="payoff"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Principal &amp; interest', 'principalInterest'], ['Property tax', 'tax'], ['Homeowners insurance', 'insurance'], ['PMI (less than 20% down)', 'pmi'], ['HOA dues', 'hoa'], ['Total per month', 'total2', 'net']])}
  </tbody></table>
  <p class="meta">Total interest over the loan: <b data-out="totalInterest"></b> · Down payment: <b data-out="down"></b><span data-out="extraNote"></span></p>
</div>`;
}

export function loanForm() {
  return `<form class="calc" data-calc="loan" novalidate>
  <div class="grid">
    ${num('principal', 'Loan amount', 25000, { prefix: '$', step: '100' })}
    ${num('ratePct', 'Interest rate (APR)', 8, { suffix: '%', step: '0.01' })}
    ${num('years', 'Term in years', 5, { step: '0.5' })}
    ${num('extraMonthly', 'Extra payment per month', 0, { prefix: '$', step: '10' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly payment</span><strong data-out="payment">$0</strong><span class="sub">Total interest <span data-out="totalInterest"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Total of payments', 'totalPaid'], ['Months to pay off', 'months'], ['Interest saved with extra payments', 'saved', 'net']])}
  </tbody></table>
</div>`;
}

export function compoundForm({ sym = '$', calc = 'compound', principal = 10000, monthly = 500, ratePct = 7 } = {}) {
  return `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${num('principal', 'Starting amount', principal, { prefix: sym, step: '100' })}
    ${num('monthly', 'Monthly contribution', monthly, { prefix: sym, step: '10' })}
    ${num('ratePct', 'Yearly interest rate / return', ratePct, { suffix: '%', step: '0.1' })}
    ${num('years', 'Years', 20, { step: '1' })}
    ${select('compounding', 'Compounding', { 12: 'Monthly', 365: 'Daily', 4: 'Quarterly', 1: 'Yearly' }, 12)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Future balance</span><strong data-out="balance">${sym}0</strong><span class="sub">You put in <span data-out="contributed"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Your contributions', 'contributed2'], ['Interest earned', 'interest', 'net']])}
  </tbody></table>
  <div class="table-wrap"><table class="data"><thead><tr><th>Year</th><th>Balance</th><th>Interest earned</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
</div>`;
}

export function cardForm() {
  return `<form class="calc" data-calc="card" novalidate>
  <div class="grid">
    ${num('balance', 'Card balance', 5000, { prefix: '$', step: '50' })}
    ${num('aprPct', 'APR', 22, { suffix: '%', step: '0.1' })}
    ${num('payment', 'Monthly payment', 200, { prefix: '$', step: '10' })}
    ${num('months', 'Or: pay off in how many months?', 24, { step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Debt-free in</span><strong data-out="time">-</strong><span class="sub">Interest paid <span data-out="totalInterest"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Total paid', 'totalPaid'], ['Payment needed to finish in your target months', 'paymentFor', 'net'], ['Interest with that payment', 'interestFor']])}
  </tbody></table>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function retirementForm({ year }) {
  return `<form class="calc" data-calc="retirement" data-year="${year}" novalidate>
  <div class="grid">
    ${num('age', 'Your age', 30, { step: '1' })}
    ${num('retireAge', 'Retirement age', 65, { step: '1' })}
    ${num('salary', 'Yearly salary', 60000, { prefix: '$', step: '1000' })}
    ${num('contribPct', 'Your contribution', 6, { suffix: '%', step: '0.5' })}
    ${num('matchPct', 'Employer match', 50, { suffix: '%', step: '5', help: 'Share of your contribution the employer adds (50% = 50 cents per dollar).' })}
    ${num('matchUpToPct', 'Match up to', 6, { suffix: '% of pay', step: '0.5' })}
    ${num('balance', 'Current 401(k) balance', 0, { prefix: '$', step: '1000' })}
    ${num('returnPct', 'Yearly return', 6, { suffix: '%', step: '0.1' })}
    ${num('raisePct', 'Yearly raise', 3, { suffix: '%', step: '0.5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">401(k) at retirement</span><strong data-out="balance">$0</strong><span class="sub">About <span data-out="monthlyIncome"></span> a month using the 4% rule</span></div>
  <table class="breakdown"><tbody>
    ${rows([['Your contributions', 'you'], ['Employer match', 'employer'], ['Investment growth', 'growth', 'net']])}
  </tbody></table>
  <p class="meta">In today's money (after 2.5% inflation): <b data-out="real"></b>. Contributions are capped at the IRS limit, including catch-up contributions from age 50.</p>
</div>`;
}

export function rentBuyForm() {
  return `<form class="calc" data-calc="rentbuy" novalidate>
  <div class="grid">
    ${num('price', 'Home price', 400000, { prefix: '$', step: '1000' })}
    ${num('rent', 'Monthly rent for a similar home', 2200, { prefix: '$', step: '50' })}
    ${num('downPct', 'Down payment', 20, { suffix: '%', step: '1' })}
    ${num('ratePct', 'Mortgage rate', MORTGAGE_RATES.thirty, { suffix: '%', step: '0.01' })}
    ${num('horizon', 'Years you plan to stay', 10, { step: '1' })}
    ${num('propertyTaxPct', 'Property tax rate', (US_PROPERTY_TAX * 100).toFixed(2), { suffix: '%', step: '0.01' })}
    ${num('appreciationPct', 'Home price growth per year', 3, { suffix: '%', step: '0.1' })}
    ${num('rentIncreasePct', 'Rent increase per year', 3, { suffix: '%', step: '0.1' })}
    ${num('investPct', 'Return on invested savings', 6, { suffix: '%', step: '0.1' })}
    ${num('maintenancePct', 'Maintenance per year', 1, { suffix: '% of price', step: '0.1' })}
    ${num('insuranceYear', 'Homeowners insurance per year', 1800, { prefix: '$', step: '50' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Better choice over <span data-out="horizonLabel"></span></span><strong data-out="winner">-</strong><span class="sub" data-out="diff"></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Net worth if you buy (home equity after selling costs)', 'buyer'], ['Net worth if you rent and invest the difference', 'renter'], ['Monthly cost to own (first month, incl. maintenance)', 'own'], ['Buying pulls ahead after', 'breakEven', 'net']])}
  </tbody></table>
  <p class="meta">Assumes 3% closing costs to buy and 6% selling costs. The renter invests the down payment, closing costs and any monthly difference.</p>
</div>`;
}

export function autoLoanForm() {
  return `<form class="calc" data-calc="autoloan" novalidate>
  <div class="grid">
    ${num('price', 'Vehicle price', 35000, { prefix: '$', step: '500' })}
    ${num('downPayment', 'Down payment', 5000, { prefix: '$', step: '500' })}
    ${num('tradeIn', 'Trade-in value', 0, { prefix: '$', step: '500' })}
    ${num('tradeOwed', 'Amount owed on trade-in', 0, { prefix: '$', step: '500' })}
    ${num('ratePct', 'Interest rate (APR)', 7, { suffix: '%', step: '0.1', help: 'Use the rate from your lender or dealer. It depends mostly on your credit score and whether the car is new or used.' })}
    ${select('months', 'Loan term', { 36: '36 months (3 years)', 48: '48 months (4 years)', 60: '60 months (5 years)', 72: '72 months (6 years)', 84: '84 months (7 years)' }, 60)}
    ${num('taxPct', 'Sales tax', 6, { suffix: '%', step: '0.05', help: 'Your state plus local rate. Enter 0 if you pay the tax up front.' })}
    ${num('fees', 'Title, registration and dealer fees', 800, { prefix: '$', step: '50' })}
    ${num('extraMonthly', 'Extra payment per month', 0, { prefix: '$', step: '10' })}
  </div>
  <label class="check"><input type="checkbox" name="taxOnTradeIn" checked> My state taxes only the price minus the trade-in (most states)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly payment</span><strong data-out="payment">$0</strong><span class="sub">Loan amount <span data-out="loan"></span> · paid off in <span data-out="payoff"></span></span></div>
  <table class="breakdown"><tbody>
    ${rows([['Sales tax', 'tax'], ['Total interest', 'totalInterest'], ['Total cost of the car (incl. down payment, tax, fees, interest)', 'totalCost', 'net']])}
  </tbody></table>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}
