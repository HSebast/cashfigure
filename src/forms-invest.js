// Forms for the investing and savings calculators.
import { select, num } from './forms.js';

const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const form = (calc, fields, results) => `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${fields.join('\n    ')}
  </div>
</form>
<div class="results" aria-live="polite">
${results}
</div>`;
const headline = (label, key, sub = '') => `  <div class="headline"><span class="label">${label}</span><strong data-out="${key}">-</strong>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
const breakdown = (list) => `  <table class="breakdown"><tbody>${rows(list)}</tbody></table>`;
const schedule = (head) => `  <div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody data-out-html="schedule"></tbody></table></div>`;

export const investmentForm = () => form('investment', [
  num('initial', 'Starting amount', 10000, { prefix: '$', step: '100' }),
  num('contribution', 'Contribution', 500, { prefix: '$', step: '10' }),
  select('frequency', 'Contribute every', { monthly: 'Month', yearly: 'Year' }, 'monthly'),
  select('timing', 'Contributions made at the', { end: 'End of each period', start: 'Start of each period' }, 'end'),
  num('ratePct', 'Expected yearly return', 7, { suffix: '%', step: '0.1', help: 'The S&P 500 has returned about 10% a year on average since 1926 (about 7% after inflation).' }),
  num('years', 'Years to invest', 20, { step: '1' }),
  num('inflationPct', 'Inflation', 2.5, { suffix: '%', step: '0.1' }),
], [
  headline('Ending balance', 'balance', 'In today\'s money: <span data-out="real"></span>'),
  breakdown([['Starting amount', 'initial'], ['Total contributions', 'contribs'], ['Investment growth', 'growth', 'net']]),
  schedule(['Year', 'Balance', 'Total invested', 'Growth']),
].join('\n'));

export const retirementPlanForm = () => form('retireplan', [
  num('age', 'Your age', 35, { step: '1' }),
  num('retireAge', 'Retirement age', 65, { step: '1' }),
  num('lifeExpectancy', 'Plan until age', 90, { step: '1' }),
  num('savings', 'Retirement savings today', 50000, { prefix: '$', step: '1000', help: '401(k), IRA and other accounts for retirement.' }),
  num('monthly', 'Monthly savings', 750, { prefix: '$', step: '50', help: 'Include any employer match.' }),
  num('income', 'Yearly income you want in retirement', 60000, { prefix: '$', step: '1000', help: 'In today\'s dollars. Many people aim for 70% to 80% of their pay.' }),
  num('otherIncome', 'Social Security and pensions per year', 22000, { prefix: '$', step: '500', help: 'Your estimate is on your my Social Security statement at ssa.gov.' }),
  num('returnPct', 'Return before retirement', 7, { suffix: '%', step: '0.1' }),
  num('retireReturnPct', 'Return during retirement', 5, { suffix: '%', step: '0.1' }),
  num('inflationPct', 'Inflation', 2.5, { suffix: '%', step: '0.1' }),
], [
  headline('Savings at retirement (today\'s dollars)', 'projected', 'About <span data-out="nominal"></span> in future dollars'),
  breakdown([['Savings needed to fund your income', 'needed'], ['Yearly income your savings must cover', 'gap'], ['Your savings last until age', 'lastsTo'], ['<span data-out="verdictLabel">Shortfall</span>', 'verdict', 'net'], ['Extra monthly savings to close the gap', 'extraMonthly']]),
  '  <p class="meta">All amounts are in today\'s dollars: savings are assumed to rise with inflation each year.</p>',
].join('\n'));

export const savingsForm = () => form('savings', [
  num('goal', 'Savings goal', 20000, { prefix: '$', step: '500' }),
  num('initial', 'Already saved', 2000, { prefix: '$', step: '100' }),
  num('years', 'Years to reach it', 3, { step: '0.5' }),
  num('apyPct', 'Interest rate (APY)', 4, { suffix: '%', step: '0.05', help: 'Use your bank\'s APY. Online high-yield accounts pay much more than regular savings accounts.' }),
], [
  headline('Save each month', 'monthly', 'For <span data-out="months"></span> months'),
  breakdown([['Your deposits (including what you have)', 'deposits'], ['Interest earned', 'interest', 'net']]),
].join('\n'));

export const cdForm = () => form('cd', [
  num('deposit', 'Deposit', 10000, { prefix: '$', step: '100' }),
  num('apyPct', 'APY', 4.1, { suffix: '%', step: '0.01' }),
  select('months', 'Term', { 3: '3 months', 6: '6 months', 12: '1 year', 18: '18 months', 24: '2 years', 36: '3 years', 60: '5 years' }, 12),
], [
  headline('Balance at maturity', 'balance', 'Interest earned <span data-out="interest"></span>'),
  breakdown([['Interest earned', 'interest2'], ['Early withdrawal penalty (typical, 90 days of interest)', 'penalty']]),
].join('\n'));

export const apyForm = () => form('apy', [
  num('aprPct', 'Interest rate (APR)', 5, { suffix: '%', step: '0.01' }),
  select('n', 'Compounding', { 12: 'Monthly', 365: 'Daily', 4: 'Quarterly', 2: 'Twice a year', 1: 'Yearly', inf: 'Continuous' }, 12),
  num('deposit', 'Deposit (optional)', 10000, { prefix: '$', step: '100' }),
], [
  headline('APY', 'apy', 'Interest on your deposit after one year: <span data-out="interest"></span>'),
].join('\n'));

export const simpleInterestForm = () => form('simple', [
  num('principal', 'Principal', 10000, { prefix: '$', step: '100' }),
  num('ratePct', 'Yearly interest rate', 5, { suffix: '%', step: '0.01' }),
  num('years', 'Time in years', 5, { step: '0.25' }),
], [
  headline('Simple interest', 'interest', 'Total with principal <span data-out="total"></span>'),
  breakdown([['Compound interest (yearly) for comparison', 'compoundInterest'], ['Extra earned with compounding', 'difference', 'net']]),
].join('\n'));

export const roiForm = () => form('roi', [
  num('invested', 'Amount invested', 10000, { prefix: '$', step: '100' }),
  num('returned', 'Amount returned (final value)', 15000, { prefix: '$', step: '100' }),
  num('years', 'Investment length in years', 4, { step: '0.25', help: 'Needed for the annualized ROI.' }),
], [
  headline('ROI', 'roi', 'Gain <span data-out="gain"></span>'),
  breakdown([['Annualized ROI (per year)', 'annual', 'net']]),
].join('\n'));

export const cagrForm = () => form('cagr', [
  num('start', 'Beginning value', 10000, { prefix: '$', step: '100' }),
  num('end', 'Ending value', 20000, { prefix: '$', step: '100' }),
  num('years', 'Number of years', 5, { step: '0.25' }),
], [
  headline('CAGR', 'cagr', 'Total growth <span data-out="total"></span>'),
].join('\n'));

export const dividendForm = () => `<form class="calc" data-calc="dividend" novalidate>
  <div class="grid">
    ${num('initial', 'Starting investment', 10000, { prefix: '$', step: '100' })}
    ${num('monthly', 'Monthly contribution', 300, { prefix: '$', step: '10' })}
    ${num('yieldPct', 'Dividend yield', 4, { suffix: '%', step: '0.1' })}
    ${num('priceGrowthPct', 'Yearly share price growth', 4, { suffix: '%', step: '0.1' })}
    ${num('years', 'Years', 20, { step: '1' })}
  </div>
  <label class="check"><input type="checkbox" name="drip" checked> Reinvest dividends (DRIP)</label>
</form>
<div class="results" aria-live="polite">
${headline('Yearly dividend income at the end', 'annualIncome', 'About <span data-out="monthlyIncome"></span> a month')}
${breakdown([['Portfolio value', 'value'], ['Total you invested', 'contributed'], ['Dividends received over the period', 'totalDividends', 'net'], ['Dividends taken as cash', 'cash']])}
${schedule(['Year', 'Portfolio value', 'Dividends that year'])}
</div>`;

export const fireForm = () => form('fire', [
  num('expenses', 'Yearly spending in retirement', 40000, { prefix: '$', step: '1000' }),
  num('savings', 'Invested today', 50000, { prefix: '$', step: '1000' }),
  num('annualSavings', 'Amount you invest each year', 25000, { prefix: '$', step: '1000' }),
  num('returnPct', 'Return after inflation', 5, { suffix: '%', step: '0.1', help: 'Stocks have returned about 7% a year after inflation over the long run; 5% is a more cautious mix.' }),
  num('withdrawalPct', 'Safe withdrawal rate', 4, { suffix: '%', step: '0.1' }),
], [
  headline('Your FIRE number', 'target', 'You are <span data-out="progress"></span> of the way there'),
  breakdown([['Years to financial independence', 'years', 'net'], ['Lean FIRE (spend 30% less)', 'lean'], ['Fat FIRE (spend 50% more)', 'fat']]),
].join('\n'));
