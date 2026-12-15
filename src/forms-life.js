// Forms for budget, savings challenge, emergency fund, electricity, EV vs. gas, Social Security, RMD, Roth IRA,
// retirement withdrawal, currency converter and forex pip calculators.
import { select, num } from './forms.js';

const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const warn = '<p class="meta warn" data-out="warn" hidden></p>';
const check = (name, label, on = false) => `<label class="check"><input type="checkbox" name="${name}"${on ? ' checked' : ''}> ${label}</label>`;
const schedule = (head) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody data-out-html="schedule"></tbody></table></div>`;

export function budgetForm() {
  return `<form class="calc" data-calc="budget" novalidate>
  <div class="grid">
    ${num('income', 'Monthly take-home pay (after tax)', 5000, { prefix: '$', step: '50' })}
    ${num('needs', 'What you spend on needs now (optional)', 0, { prefix: '$', step: '50', help: 'Rent or mortgage, utilities, groceries, insurance, minimum debt payments, transport.' })}
    ${num('wants', 'What you spend on wants now (optional)', 0, { prefix: '$', step: '50', help: 'Eating out, entertainment, travel, subscriptions, shopping.' })}
    ${select('split', 'Budget rule', { '50/30/20': '50/30/20 (standard)', '60/20/20': '60/20/20 (high cost of living)', '70/20/10': '70/20/10', '80/20': '80/20 (save 20%, spend the rest)' }, '50/30/20')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Save each month</span><strong data-out="savings">$0</strong><span class="sub"><span data-out="yearSavings"></span> a year</span></div>
  <table class="breakdown"><tbody>${rows([['Needs', 'needsT'], ['Wants', 'wantsT'], ['Savings and extra debt payments', 'savings2', 'net']])}</tbody></table>
  <p class="meta" data-out="actual"></p>
</div>`;
}

export function challengeForm() {
  return `<form class="calc" data-calc="challenge" novalidate>
  <div class="grid">
    ${num('start', 'Week 1 amount', 1, { prefix: '$', step: '1' })}
    ${num('step', 'Increase each week', 1, { prefix: '$', step: '1' })}
    ${num('weeks', 'Weeks', 52, { step: '1' })}
  </div>
  ${check('reverse', 'Reverse it: start with the biggest week (easier in January, harder before the holidays)')}
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">You will save</span><strong data-out="total">$0</strong><span class="sub">Biggest week <span data-out="biggest"></span> · about <span data-out="monthlyAvg"></span> a month</span></div>
  ${schedule(['Week', 'Deposit', 'Total saved'])}
</div>`;
}

export function emergencyForm() {
  return `<form class="calc" data-calc="emergency" novalidate>
  <div class="grid">
    ${num('expenses', 'Essential expenses per month', 3000, { prefix: '$', step: '50', help: 'Housing, utilities, food, insurance, transport and minimum debt payments.' })}
    ${select('months', 'Months to cover', { 3: '3 months (stable job, two incomes)', 6: '6 months (recommended)', 9: '9 months', 12: '12 months (self-employed, one income)' }, 6)}
    ${num('saved', 'Already saved', 2000, { prefix: '$', step: '100' })}
    ${num('monthly', 'You can save per month', 300, { prefix: '$', step: '25' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Emergency fund goal</span><strong data-out="target">$0</strong><span class="sub">Still to save <span data-out="gap"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Months covered today', 'covered'], ['Time to reach the goal', 'time', 'net']])}</tbody></table>
</div>`;
}

export function electricityForm() {
  return `<form class="calc" data-calc="electricity" novalidate>
  <div class="grid">
    ${select('preset', 'Appliance (fills in the watts)', { '': 'Custom', 1500: 'Space heater (1,500 W)', 3500: 'Central air conditioner (3,500 W)', 1000: 'Window AC (1,000 W)', 150: 'Refrigerator (150 W average)', 2500: 'Clothes dryer (2,500 W)', 500: 'Dishwasher (500 W average)', 120: 'TV (120 W)', 300: 'Gaming PC (300 W)', 60: 'Laptop (60 W)', 7200: 'EV Level 2 charger (7,200 W)', 10: 'LED bulb (10 W)' }, '', ' data-preset')}
    ${num('watts', 'Power', 1500, { suffix: 'W', step: '10' })}
    ${num('hours', 'Hours used per day', 4, { step: '0.5' })}
    ${num('quantity', 'How many', 1, { step: '1' })}
    ${num('ratePct', 'Electricity rate', 17, { suffix: '¢/kWh', step: '0.1', help: 'Check your bill. U.S. homes pay roughly 13¢ to 40¢ depending on the state.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Cost per month</span><strong data-out="month">$0</strong><span class="sub"><span data-out="year"></span> a year</span></div>
  <table class="breakdown"><tbody>${rows([['Energy per day', 'kwhDay'], ['Cost per day', 'day'], ['Energy per year', 'kwhYear']])}</tbody></table>
</div>`;
}

export function evForm() {
  return `<form class="calc" data-calc="ev" novalidate>
  <div class="grid">
    ${num('miles', 'Miles driven per year', 12000, { step: '500' })}
    ${num('mpg', 'Gas car fuel economy', 30, { suffix: 'mpg', step: '1' })}
    ${num('gasPrice', 'Gas price', 3.2, { prefix: '$', suffix: '/gal', step: '0.01' })}
    ${num('miPerKwh', 'EV efficiency', 3.5, { suffix: 'mi/kWh', step: '0.1' })}
    ${num('ratePct', 'Electricity rate', 17, { suffix: '¢/kWh', step: '0.1' })}
    ${num('chargeLossPct', 'Charging losses', 10, { suffix: '%', step: '1' })}
    ${num('maintenanceSave', 'Maintenance saved per year with the EV', 400, { prefix: '$', step: '50' })}
    ${num('priceDiff', 'Extra price of the EV', 5000, { prefix: '$', step: '500' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">EV saves per year</span><strong data-out="save">$0</strong><span class="sub">Pays back the extra price in <span data-out="payback"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Gas per year', 'gas'], ['Electricity per year', 'ev'], ['Gas cost per mile', 'gasPerMile'], ['Electric cost per mile', 'evPerMile']])}</tbody></table>
</div>`;
}

export function socialSecurityForm() {
  return `<form class="calc" data-calc="socsec" novalidate>
  <div class="grid">
    ${num('salary', 'Your yearly earnings (typical, before tax)', 70000, { prefix: '$', step: '1000' })}
    ${num('years', 'Years you will have worked', 35, { step: '1', help: 'Benefits use your highest 35 years; fewer years count as zero.' })}
    ${select('claimAge', 'Age you claim benefits', Object.fromEntries([62, 63, 64, 65, 66, 67, 68, 69, 70].map((a) => [a, a === 67 ? '67 (full retirement age)' : String(a)])), 67)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Estimated monthly benefit</span><strong data-out="benefit">$0</strong><span class="sub">in today's dollars</span></div>
  <table class="breakdown"><tbody>${rows([['If you claim at 62', 'at62'], ['At full retirement age (67)', 'atFra'], ['At 70', 'at70'], ['Waiting until 70 pays off if you live past', 'breakEven'], ['Average indexed monthly earnings (AIME)', 'aime']])}</tbody></table>
</div>`;
}

export function rmdForm() {
  return `<form class="calc" data-calc="rmd" novalidate>
  <div class="grid">
    ${num('balance', 'Account balance on December 31 last year', 500000, { prefix: '$', step: '1000' })}
    ${num('age', 'Your age at the end of this year', 75, { step: '1' })}
    ${num('ratePct', 'Expected return (for the projection)', 5, { suffix: '%', step: '0.5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Required minimum distribution</span><strong data-out="amount">$0</strong><span class="sub">Balance ÷ <span data-out="factor"></span> (<span data-out="pct"></span> of the account)</span></div>
  ${schedule(['Age', 'Balance', 'Divisor', 'RMD'])}
  ${warn}
</div>`;
}

export function rothForm({ limit }) {
  return `<form class="calc" data-calc="roth" novalidate>
  <div class="grid">
    ${num('age', 'Current age', 30, { step: '1' })}
    ${num('retireAge', 'Retirement age', 65, { step: '1' })}
    ${num('balance', 'Current Roth IRA balance', 5000, { prefix: '$', step: '500' })}
    ${num('yearly', 'Contribution per year', limit, { prefix: '$', step: '100', help: `The IRA contribution limit is $${limit.toLocaleString('en-US')} a year (+$1,100 from age 50).` })}
    ${num('returnPct', 'Yearly return', 7, { suffix: '%', step: '0.5' })}
    ${num('taxPct', 'Tax on gains in a taxable account', 15, { suffix: '%', step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Roth IRA at retirement (tax-free)</span><strong data-out="balance">$0</strong><span class="sub">You put in <span data-out="contributed"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Tax-free growth', 'growth'], ['Same savings in a taxable account, after tax', 'taxable'], ['Roth advantage', 'advantage', 'net']])}</tbody></table>
  ${warn}
</div>`;
}

export function withdrawalForm() {
  return `<form class="calc" data-calc="withdrawal" novalidate>
  <div class="grid">
    ${num('balance', 'Retirement savings', 1000000, { prefix: '$', step: '10000' })}
    ${num('monthly', 'Monthly withdrawal', 5000, { prefix: '$', step: '100' })}
    ${num('returnPct', 'Yearly return', 5, { suffix: '%', step: '0.5' })}
    ${num('inflationPct', 'Raise withdrawals each year by (inflation)', 3, { suffix: '%', step: '0.5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Your money lasts</span><strong data-out="lasts">0</strong><span class="sub" data-out="sub"></span></div>
  <table class="breakdown"><tbody>${rows([['Highest withdrawal that lasts 30 years', 'safe30'], ['4% rule withdrawal', 'rule4']])}</tbody></table>
  ${schedule(['Year', 'Monthly withdrawal', 'Balance at year end'])}
</div>`;
}

const currencyOptions = (fx) => Object.fromEntries(Object.keys(fx.names).map((c) => [c, `${c} – ${fx.names[c]}`]));
export const fxData = (fx) => `<script type="application/json" id="fx-data">${JSON.stringify({ date: fx.date, rates: fx.rates })}</script>`;

export function converterForm({ fx, from = 'USD', to = 'EUR', amount = 100 }) {
  return `<form class="calc" data-calc="fx" novalidate>
  <div class="grid">
    ${num('amount', 'Amount', amount, { step: '0.01' })}
    ${select('from', 'From', currencyOptions(fx), from)}
    ${select('to', 'To', currencyOptions(fx), to)}
  </div>
  <button type="button" class="swap" data-swap>⇄ Swap currencies</button>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label" data-out="label">Converted</span><strong data-out="value">0</strong><span class="sub" data-out="rate"></span></div>
  <p class="meta">Daily reference rate from ${fx.date}. Banks and card companies add a margin, usually 1% to 4%.</p>
</div>${fxData(fx)}`;
}

export function pipForm({ fx }) {
  const pairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CAD', 'AUD/USD', 'NZD/USD', 'USD/CHF', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'USD/MXN'];
  return `<form class="calc" data-calc="pip" novalidate>
  <div class="grid">
    ${select('pair', 'Currency pair', Object.fromEntries(pairs.map((p) => [p, p])), 'EUR/USD')}
    ${num('lots', 'Position size (lots)', 1, { step: '0.01', help: '1 standard lot = 100,000 units; 0.1 = mini lot; 0.01 = micro lot.' })}
    ${num('pips', 'Pips gained or lost', 20, { step: '1' })}
    ${select('account', 'Account currency', { USD: 'USD', EUR: 'EUR', GBP: 'GBP', CAD: 'CAD', AUD: 'AUD' }, 'USD')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Value per pip</span><strong data-out="perPip">0</strong><span class="sub">Profit or loss on <span data-out="pipsLabel"></span>: <span data-out="total"></span></span></div>
  <p class="meta" data-out="note"></p>
</div>${fxData(fx)}`;
}
