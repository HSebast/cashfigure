// Country tools that fill the gaps in /ca/, /au/ and /uk/: sales tax (GST/HST, GST, VAT), car loans, RRSP, TFSA,
// super, UK pension and statutory redundancy pay. Each page targets the "<topic> calculator" search people type.
import { select, num } from '../forms.js';
import {
  CA_SALES_TAX, RRSP, TFSA_LIMITS, TFSA_YEAR, AU_SUPER, UK_PENSION, UK_REDUNDANCY, VAT_RATES, AU_GST_RATE,
  addRemoveTax, caSalesTax, caSalesTaxRate, carLoan, rrsp, tfsa, tfsaRoom, superBalance, ukPension, redundancyPay,
  UK_CGT, UK_DIVIDEND, UK_CLASS4, CA_INCLUSION, ukCapitalGains, ukDividendTax, ukSelfEmployed, caCapitalGains, auCapitalGains,
} from '../intl.js';
import { compound } from '../finance.js';
import { compoundForm } from '../forms-money.js';
import { CA_BASE } from './canada.js';
import { CA_MORTGAGE_BASE } from './canada-mortgage.js';
import { AU_PAY, AU_SALARY, AU_MORTGAGE_BASE, AU_DUTY } from './australia.js';
import { UK_PAY, UK_SALARY, UK_MORTGAGE_BASE, UK_STAMP } from './uk.js';

export const CA_SALES = '/ca/sales-tax-calculator/';
export const CA_CAR = '/ca/car-loan-calculator/';
export const CA_RRSP = '/ca/rrsp-calculator/';
export const CA_TFSA = '/ca/tfsa-calculator/';
export const AU_GST = '/au/gst-calculator/';
export const AU_CAR = '/au/car-loan-calculator/';
export const AU_SUPER_PATH = '/au/super-calculator/';
export const UK_VAT = '/uk/vat-calculator/';
export const UK_CAR = '/uk/car-finance-calculator/';
export const UK_PENSION_PATH = '/uk/pension-calculator/';
export const UK_REDUNDANCY_PATH = '/uk/redundancy-pay-calculator/';
export const CA_COMPOUND = '/ca/compound-interest-calculator/';
export const AU_COMPOUND = '/au/compound-interest-calculator/';
export const UK_COMPOUND = '/uk/compound-interest-calculator/';
export const CA_CGT = '/ca/capital-gains-tax-calculator/';
export const AU_CGT = '/au/capital-gains-tax-calculator/';
export const UK_CGT_PATH = '/uk/capital-gains-tax-calculator/';
export const UK_DIV = '/uk/dividend-tax-calculator/';
export const UK_SE = '/uk/self-employed-tax-calculator/';

export const money = (sym, loc) => ({
  m0: (n) => sym + Math.round(n).toLocaleString(loc),
  m2: (n) => sym + n.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
});
const CAD = money('$', 'en-CA'), AUD = money('$', 'en-AU'), GBP = money('£', 'en-GB');
export const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
export const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
export const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
export const form = (calc, fields, results, extra = '') => `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${fields.join('\n    ')}
  </div>${extra}
</form>
<div class="results" aria-live="polite">
${results}
</div>`;
export const headline = (label, key, sub = '') => `  <div class="headline"><span class="label">${label}</span><strong data-out="${key}">-</strong>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
export const breakdown = (list) => `  <table class="breakdown"><tbody>${rows(list)}</tbody></table>`;
export const schedule = (head) => `  <div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody data-out-html="schedule"></tbody></table></div>`;
export const warn = '  <p class="meta warn" data-out="warn" hidden></p>';
export const check = (name, label, checked = false) => `\n  <label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}> ${label}</label>`;
export const links = (title, list, self) => `<section><h2>${title}</h2><ul class="link-grid">${list.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

const CA_LINKS = [['Canada paycheck calculator', CA_BASE], ['Sales tax calculator (GST/HST)', CA_SALES], ['Car loan calculator', CA_CAR], ['RRSP calculator', CA_RRSP], ['TFSA calculator', CA_TFSA], ['Compound interest calculator', CA_COMPOUND], ['Capital gains tax calculator', CA_CGT], ['Mortgage calculator', CA_MORTGAGE_BASE]];
const AU_LINKS = [['Pay calculator', AU_PAY], ['GST calculator', AU_GST], ['Car loan calculator', AU_CAR], ['Super calculator', AU_SUPER_PATH], ['Compound interest calculator', AU_COMPOUND], ['Capital gains tax calculator', AU_CGT], ['Salary after tax', AU_SALARY], ['Stamp duty calculator', AU_DUTY], ['Mortgage calculator', AU_MORTGAGE_BASE]];
const UK_LINKS = [['Take-home pay calculator', UK_PAY], ['VAT calculator', UK_VAT], ['Car finance calculator', UK_CAR], ['Pension calculator', UK_PENSION_PATH], ['Redundancy pay calculator', UK_REDUNDANCY_PATH], ['Compound interest calculator', UK_COMPOUND], ['Capital gains tax calculator', UK_CGT_PATH], ['Dividend tax calculator', UK_DIV], ['Self-employed tax calculator', UK_SE], ['Salary after tax', UK_SALARY], ['Stamp Duty calculator', UK_STAMP], ['Mortgage calculator', UK_MORTGAGE_BASE]];

const PROVINCE_OPTIONS = Object.fromEntries(Object.entries(CA_SALES_TAX).map(([k, p]) => [k, p.name]));
const caRateLabel = (p) => (p.hst ? `${p.hst}% HST` : p.pst ? `${p.gst}% GST + ${p.pst}% ${p.pstName}` : `${p.gst}% GST`);

// ---------- forms ----------

export const caSalesForm = () => form('ca-sales', [
  num('amount', 'Amount', 100, { prefix: '$', step: '0.01' }),
  select('province', 'Province or territory', PROVINCE_OPTIONS, 'ontario'),
  select('mode', 'The amount is', { add: 'Before tax (add tax)', remove: 'Including tax (remove tax)' }, 'add'),
], [
  headline('<span data-out="grossLabel">Total with tax</span>', 'headline', 'Tax rate <span data-out="rate"></span>'),
  breakdown([['Price before tax', 'net'], ['<span data-out="gstLabel">GST</span>', 'gst'], ['<span data-out="pstLabel">PST</span>', 'pst'], ['Total tax', 'tax'], ['Total with tax', 'gross', 'net']]),
].join('\n'));

const vatForm = (calc, ratesField, sym) => form(calc, [
  num('amount', 'Amount', 100, { prefix: sym, step: '0.01' }),
  ratesField,
  select('mode', 'The amount is', { add: `Net (add ${calc === 'uk-vat' ? 'VAT' : 'GST'})`, remove: `Gross (remove ${calc === 'uk-vat' ? 'VAT' : 'GST'})` }, 'add'),
], [
  headline('<span data-out="grossLabel">Total</span>', 'headline'),
  breakdown([[calc === 'uk-vat' ? 'Net amount (excluding VAT)' : 'Price excluding GST', 'net'], [calc === 'uk-vat' ? 'VAT' : 'GST', 'tax'], [calc === 'uk-vat' ? 'Gross amount (including VAT)' : 'Price including GST', 'gross', 'net']]),
].join('\n'));
export const ukVatForm = () => vatForm('uk-vat', select('rate', 'VAT rate', VAT_RATES, 20), '£');
export const auGstForm = () => vatForm('au-gst', '<input type="hidden" name="rate" value="10">', '$');

export const carForm = (country) => {
  const sym = country === 'uk' ? '£' : country === 'ch' ? 'CHF ' : (country === 'ie' || country === 'nl' || country === 'de') ? '€' : country === 'za' ? 'R' : '$';
  const ca = country === 'ca';
  // Defaults per country: [price, deposit, rate, term in months].
  const d = { ca: [40000, 5000, 7, 72], au: [40000, 5000, 8.5, 60], uk: [25000, 3000, 9.9, 48], ie: [30000, 5000, 7.9, 60], nz: [30000, 5000, 11.9, 60], za: [350000, 35000, 12.75, 72], nl: [30000, 5000, 7, 60], de: [30000, 5000, 6, 60], ch: [35000, 7000, 6, 60] }[country];
  const fields = [
    num('price', ca ? 'Vehicle price' : 'Car price', d[0], { prefix: sym, step: '500' }),
    num('deposit', country === 'uk' || country === 'ie' || country === 'nz' || country === 'za' || country === 'nl' || country === 'de' || country === 'ch' ? 'Deposit' : 'Down payment', d[1], { prefix: sym, step: '100' }),
    num('tradeIn', country === 'uk' ? 'Part-exchange value' : 'Trade-in value', 0, { prefix: sym, step: '500' }),
    num('ratePct', country === 'uk' || country === 'ie' ? 'APR' : 'Interest rate', d[2], { suffix: '%', step: '0.1', help: country === 'uk' ? 'The representative APR on the finance quote.' : 'Use the rate your lender or dealer quotes. Your credit history and the age of the car change it most.' }),
    select('months', 'Term', { 24: '2 years (24 months)', 36: '3 years (36 months)', 48: '4 years (48 months)', 60: '5 years (60 months)', 72: '6 years (72 months)', 84: '7 years (84 months)' }, d[3]),
  ];
  if (ca) {
    fields.push(select('province', 'Province or territory', PROVINCE_OPTIONS, 'ontario'));
    fields.push(num('fees', 'Dealer fees, licence and registration', 1000, { prefix: '$', step: '50' }));
  } else {
    fields.push(num('balloonPct', country === 'uk' || country === 'ie' ? 'Final (balloon) payment, PCP' : 'Balloon payment', 0, { suffix: '% of price', step: '1', help: country === 'uk' || country === 'ie' ? 'Leave at 0 for hire purchase (HP). PCP deals usually leave 30% to 50% of the price as an optional final payment.' : country === 'za' ? 'A residual (balloon) of up to about 35% lowers the instalment but is due in full at the end.' : 'A lump sum due at the end that lowers the repayments. Common on novated leases and business car loans.' }));
    fields.push(num('fees', country === 'uk' ? 'Fees (admin, option to purchase)' : 'Establishment and other fees', country === 'uk' ? 10 : country === 'za' ? 1200 : country === 'de' || country === 'ch' ? 0 : 400, { prefix: sym, step: '10' }));
  }
  return form(`${country}-car`, fields, [
    headline('Monthly repayment', 'payment', `Amount borrowed <span data-out="loan"></span>`),
    breakdown([...(ca ? [['Sales tax (<span data-out="taxRate"></span>)', 'tax']] : [[country === 'uk' || country === 'ie' ? 'Optional final payment' : 'Balloon payment at the end', 'balloon']]), ['Total interest', 'totalInterest'], ['Total cost of the car (deposit, interest and fees included)', 'totalCost', 'net']]),
  ].join('\n'));
};

export const rrspForm = () => form('ca-rrsp', [
  select('province', 'Province or territory', PROVINCE_OPTIONS, 'ontario'),
  num('income', 'Yearly employment income', 75000, { prefix: '$', step: '1000' }),
  num('contribution', 'RRSP contribution this year', 5000, { prefix: '$', step: '100' }),
  num('balance', 'RRSP balance today', 10000, { prefix: '$', step: '1000' }),
  num('years', 'Years until you retire', 25, { step: '1' }),
  num('returnPct', 'Expected yearly return', 6, { suffix: '%', step: '0.1' }),
], [
  headline('Your tax refund', 'refund', '<span data-out="refundPct"></span> of what you put in · marginal rate <span data-out="marginal"></span>'),
  breakdown([['Your RRSP deduction limit (18% of income, max ' + CAD.m0(RRSP.limit) + ')', 'limit'], ['RRSP balance at retirement (same contribution every year)', 'balance', 'net'], ['Total contributions', 'contributed']]),
  warn,
  schedule(['Year', 'RRSP balance', 'Total contributed']),
].join('\n'));

export const tfsaForm = () => form('ca-tfsa', [
  num('birthYear', 'Year you were born', 1990, { step: '1' }),
  num('contributed', 'Total contributed since you opened a TFSA', 20000, { prefix: '$', step: '500' }),
  num('withdrawn', 'Total withdrawn before this year', 0, { prefix: '$', step: '500', help: 'Withdrawals are added back to your room on January 1 of the next year.' }),
  num('balance', 'TFSA balance today', 25000, { prefix: '$', step: '500' }),
  num('yearly', 'Contribution per year from now', 7500, { prefix: '$', step: '500' }),
  num('years', 'Years to grow', 20, { step: '1' }),
  num('returnPct', 'Expected yearly return', 6, { suffix: '%', step: '0.1' }),
], [
  headline(`Your TFSA contribution room in ${TFSA_YEAR}`, 'room', 'Eligible since <span data-out="start"></span> · total room <span data-out="total"></span>'),
  breakdown([['TFSA balance at the end (tax-free)', 'balance', 'net'], ['Your new contributions', 'contributed'], ['Tax-free growth', 'growth']]),
  warn,
  schedule(['Year', 'TFSA balance', 'Contributed']),
].join('\n'));

export const superForm = () => form('au-super', [
  num('age', 'Your age', 30, { step: '1' }),
  num('retireAge', 'Retirement age', 67, { step: '1' }),
  num('balance', 'Super balance today', 50000, { prefix: '$', step: '1000' }),
  num('salary', 'Yearly salary (before super)', 90000, { prefix: '$', step: '1000' }),
  num('sgPct', 'Employer contribution (super guarantee)', AU_SUPER.sg, { suffix: '%', step: '0.5' }),
  num('sacrifice', 'Extra salary sacrifice per year', 0, { prefix: '$', step: '500', help: 'Before-tax contributions, taxed 15% in the fund instead of at your marginal rate.' }),
  num('returnPct', 'Investment return', 7, { suffix: '%', step: '0.1', help: 'Balanced funds have returned about 7% a year after tax over the long term.' }),
  num('feesPct', 'Fees', 0.8, { suffix: '%', step: '0.05' }),
  num('wageGrowthPct', 'Salary growth per year', 3.5, { suffix: '%', step: '0.1' }),
  num('inflationPct', 'Inflation', 2.5, { suffix: '%', step: '0.1' }),
], [
  headline('Super at retirement (today’s dollars)', 'today', 'About <span data-out="balance"></span> in future dollars'),
  breakdown([['Contributions this year (employer + salary sacrifice)', 'concessional'], ['Income it could pay per year (5% drawdown)', 'drawdown', 'net'], ['Years to retirement', 'years']]),
  warn,
  schedule(['Year', 'Super balance', 'Contributions after 15% tax']),
].join('\n'));

export const ukPensionForm = () => form('uk-pension', [
  num('age', 'Your age', 30, { step: '1' }),
  num('retireAge', 'Retirement age', 68, { step: '1' }),
  num('pot', 'Pension pot today', 20000, { prefix: '£', step: '1000' }),
  num('salary', 'Salary', 40000, { prefix: '£', step: '1000' }),
  num('employeePct', 'Your contribution', 5, { suffix: '%', step: '0.5' }),
  num('employerPct', 'Employer contribution', 3, { suffix: '%', step: '0.5' }),
  num('returnPct', 'Investment growth', 5, { suffix: '%', step: '0.1' }),
  num('feesPct', 'Charges', 0.5, { suffix: '%', step: '0.05' }),
  num('wageGrowthPct', 'Pay rises per year', 3, { suffix: '%', step: '0.1' }),
  num('inflationPct', 'Inflation', 2.5, { suffix: '%', step: '0.1' }),
], [
  headline('Pension pot at retirement (today’s money)', 'today', 'About <span data-out="balance"></span> in future pounds'),
  breakdown([['You pay in each year', 'employee'], ['Of which tax relief', 'relief'], ['Your employer pays in', 'employer'], ['Tax-free lump sum (25%)', 'lumpSum'], ['Yearly income from the rest (4% drawdown)', 'income'], ['Plus full new State Pension', 'state'], ['Total retirement income per year', 'totalIncome', 'net']]),
  schedule(['Year', 'Pension pot', 'Total paid in']),
].join('\n'), check('qualifyingOnly', `Contributions are on qualifying earnings only (${GBP.m0(UK_PENSION.qeLower)} to ${GBP.m0(UK_PENSION.qeUpper)}), like most auto-enrolment schemes`) + check('scotland', 'I am a Scottish taxpayer'));

export const redundancyForm = () => form('uk-redundancy', [
  num('age', 'Your age', 40, { step: '1' }),
  num('years', 'Full years with your employer', 10, { step: '1' }),
  num('weeklyPay', 'Weekly pay before tax', 700, { prefix: '£', step: '10', help: 'Your normal gross weekly pay. Salary ÷ 52.' }),
], [
  headline('Statutory redundancy pay', 'pay', '<span data-out="weeks"></span> weeks × <span data-out="week"></span> a week'),
  breakdown([['Years of service that count (max 20)', 'counted'], ['Weekly pay used (capped at <span data-out="cap"></span>)', 'week2'], ['Tax-free (up to £30,000)', 'taxFree', 'net']]),
  warn,
].join('\n'), check('northernIreland', 'I work in Northern Ireland'));

export const caCgtForm = () => form('ca-cgt', [
  select('province', 'Province or territory', PROVINCE_OPTIONS, 'ontario'),
  num('income', 'Other income this year (employment)', 75000, { prefix: '$', step: '1000' }),
  num('gain', 'Capital gain (sale price minus cost and fees)', 20000, { prefix: '$', step: '500' }),
], [
  headline('Tax on the gain', 'tax', '<span data-out="effective"></span> of the gain'),
  breakdown([['Taxable capital gain (50%)', 'taxableGain'], ['You keep after tax', 'net', 'net']]),
].join('\n'));

export const auCgtForm = () => form('au-cgt', [
  num('income', 'Taxable income from other sources', 90000, { prefix: '$', step: '1000' }),
  num('gain', 'Capital gain (sale price minus cost base)', 20000, { prefix: '$', step: '500' }),
], [
  headline('Tax on the gain', 'tax', '<span data-out="effective"></span> of the gain'),
  breakdown([['Net capital gain added to your income', 'netGain'], ['You keep after tax', 'net', 'net']]),
].join('\n'), check('held12', 'I owned the asset for at least 12 months (50% discount)', true));

export const ukCgtForm = () => form('uk-cgt', [
  num('income', 'Taxable income (salary, pension, etc.)', 40000, { prefix: '£', step: '1000' }),
  num('gain', 'Capital gain', 20000, { prefix: '£', step: '500' }),
  num('losses', 'Capital losses to offset', 0, { prefix: '£', step: '500' }),
], [
  headline('Capital Gains Tax to pay', 'tax', '<span data-out="effective"></span> of the gain'),
  breakdown([['Gain after £3,000 annual exempt amount', 'taxable'], ['Taxed at 18%', 'atBasic'], ['Taxed at 24%', 'atHigher'], ['You keep after tax', 'keep', 'net']]),
].join('\n'));

export const ukDivForm = () => form('uk-dividend', [
  num('income', 'Salary and other income (not dividends)', 30000, { prefix: '£', step: '1000', help: 'Company directors often take a salary of £12,570.' }),
  num('dividends', 'Dividends', 5000, { prefix: '£', step: '500' }),
], [
  headline('Dividend tax', 'tax', '<span data-out="effective"></span> of your dividends'),
  breakdown([['Dividend allowance (0%)', 'allowance'], ['Covered by your personal allowance', 'pa'], ['Basic rate dividends (10.75%)', 'basic'], ['Higher rate dividends (35.75%)', 'higher'], ['Additional rate dividends (39.35%)', 'additional'], ['Dividends after tax', 'net', 'net']]),
].join('\n'));

export const ukSeForm = () => form('uk-se', [
  num('turnover', 'Turnover (income from self-employment)', 50000, { prefix: '£', step: '1000' }),
  num('expenses', 'Allowable expenses', 10000, { prefix: '£', step: '500', help: 'Or the £1,000 trading allowance if your expenses are lower.' }),
], [
  headline('Take-home after tax', 'net', '<span data-out="monthly"></span> a month · set aside <span data-out="setAside"></span> of profit'),
  breakdown([['Profit', 'profit'], ['Income Tax', 'tax'], ['Class 4 National Insurance', 'class4'], ['Voluntary Class 2 NI', 'class2'], ['Total to pay HMRC', 'total', 'net']]),
].join('\n'), check('scotland', 'I am a Scottish taxpayer') + check('voluntaryClass2', 'Pay voluntary Class 2 NI (£3.65 a week) to protect my State Pension'));

// ---------- pages ----------

function caSalesPage() {
  const rowsHtml = Object.values(CA_SALES_TAX).map((p, i) => {
    const slug = Object.keys(CA_SALES_TAX)[i];
    const r = caSalesTax({ amount: 100, province: slug });
    return tr([p.name, p.hst ? `${p.hst}% HST` : `${p.gst}% GST`, p.pst ? `${p.pst}% ${p.pstName}` : '–', `<b>${r.rate}%</b>`, CAD.m2(r.gross)]);
  }).join('');
  const on = caSalesTax({ amount: 100, province: 'ontario' });
  const qc = caSalesTax({ amount: 100, province: 'quebec' });
  const back = caSalesTax({ amount: 113, province: 'ontario', mode: 'remove' });
  return {
    path: CA_SALES,
    title: `Sales Tax Calculator Canada ${TFSA_YEAR} – GST, HST, PST & QST by Province`,
    h1: 'Sales tax calculator (Canada)',
    description: `Free Canadian sales tax calculator. Add or remove GST, HST, PST or QST for any province: $100 in Ontario is ${CAD.m2(on.gross)} with 13% HST, in Quebec ${CAD.m2(qc.gross)} with GST and QST.`,
    lead: 'Add sales tax to a price, or work it back out of a total. Pick a province or territory and see the GST, HST and provincial tax separately.',
    calc: caSalesForm(),
    body: `<section><h2>Sales tax rates by province (${TFSA_YEAR})</h2>${table(['Province or territory', 'GST / HST', 'Provincial tax', 'Total rate', '$100 + tax'], rowsHtml)}
<p class="note">Rates from the Canada Revenue Agency and provincial finance ministries. Some goods, like basic groceries and prescription drugs, are zero-rated or exempt.</p></section>
<section><h2>How to calculate sales tax</h2><ol class="steps">
<li><b>Add tax:</b> price × (1 + rate). $100 in Ontario: 100 × 1.13 = ${CAD.m2(on.gross)}.</li>
<li><b>Remove tax:</b> total ÷ (1 + rate). $113 including HST: 113 ÷ 1.13 = ${CAD.m2(back.net)} before tax, so the HST is ${CAD.m2(back.tax)}.</li>
<li><b>GST + PST provinces:</b> both taxes are charged on the price before tax, so the rates simply add up (Quebec: 5% + 9.975% = 14.975%).</li></ol></section>
${links('More Canadian calculators', CA_LINKS, CA_SALES)}`,
    faq: [
      { q: 'What is the difference between GST, HST and PST?', a: 'GST is the 5% federal goods and services tax charged everywhere in Canada. HST (harmonized sales tax) combines the GST and the provincial tax into one rate in Ontario, Nova Scotia, New Brunswick, Newfoundland and Labrador and Prince Edward Island. British Columbia, Saskatchewan and Manitoba charge their own PST (RST in Manitoba) and Quebec charges QST on top of the GST.' },
      { q: 'What is the sales tax in Ontario?', a: `13% HST: 5% federal and 8% provincial. $100 plus tax is ${CAD.m2(on.gross)}.` },
      { q: 'Which province has the lowest sales tax?', a: 'Alberta, Yukon, the Northwest Territories and Nunavut charge only the 5% GST, with no provincial sales tax.' },
      { q: 'How do I take the HST out of a price?', a: `Divide the total by 1 plus the rate. For 13% HST, divide by 1.13: $113 becomes ${CAD.m2(back.net)} before tax and ${CAD.m2(back.tax)} of HST.` },
    ],
    crumbs: [['Canada', CA_BASE], ['Sales tax calculator', null]],
  };
}

function ukVatPage() {
  const vatRows = [10, 50, 100, 250, 500, 1000, 5000].map((a) => { const r = addRemoveTax(a, 20); const b = addRemoveTax(a, 20, 'remove'); return tr([GBP.m2(a), GBP.m2(r.tax), `<b>${GBP.m2(r.gross)}</b>`, GBP.m2(b.net), GBP.m2(b.tax)]); }).join('');
  const b120 = addRemoveTax(120, 20, 'remove');
  return {
    path: UK_VAT,
    title: 'VAT Calculator UK – Add or Remove VAT at 20%',
    h1: 'VAT calculator',
    description: 'Free UK VAT calculator. Add VAT to a net price or remove VAT from a gross price at 20%, 5% or 0%. £100 plus VAT is £120.00; £120 including VAT is £100.00 net.',
    lead: 'Add VAT to a price or take it off a total in one step, at the UK standard rate of 20% or the reduced rate of 5%.',
    calc: ukVatForm(),
    body: `<section><h2>VAT at 20%: quick table</h2>${table(['Amount', 'VAT to add', 'Gross (inc. VAT)', 'Net if amount includes VAT', 'VAT included'], vatRows)}</section>
<section><h2>VAT formulas</h2><ol class="steps">
<li><b>Add VAT at 20%:</b> multiply the net price by 1.2. £100 × 1.2 = £120.</li>
<li><b>Remove VAT at 20%:</b> divide the gross price by 1.2. £120 ÷ 1.2 = ${GBP.m2(b120.net)}, so the VAT is ${GBP.m2(b120.tax)}. A quick way to find the VAT in a gross price is to divide it by 6.</li>
<li><b>Reduced rate 5%:</b> multiply by 1.05 to add, divide by 1.05 to remove.</li></ol></section>
<section><h2>UK VAT rates</h2>${table(['Rate', 'VAT', 'Applies to (examples)'], [tr(['Standard', '20%', 'Most goods and services']), tr(['Reduced', '5%', 'Home energy, children’s car seats, some energy-saving installations']), tr(['Zero', '0%', 'Most food, children’s clothes, books and newspapers'])].join(''))}
<p class="note">Businesses must register for VAT when taxable turnover goes over £90,000 in 12 months (HMRC).</p></section>
${links('More UK calculators', UK_LINKS, UK_VAT)}`,
    faq: [
      { q: 'How do I calculate VAT at 20%?', a: 'To add VAT, multiply the net amount by 1.2. To remove VAT from a gross amount, divide by 1.2. The VAT inside a gross price is the gross price divided by 6.' },
      { q: 'Why can’t I just take 20% off to remove VAT?', a: `Because VAT is 20% of the net price, not of the gross. Taking 20% off £120 gives £96, but the correct net price is ${GBP.m2(b120.net)} (£120 ÷ 1.2).` },
      { q: 'What is the VAT registration threshold?', a: 'Since 1 April 2024 a business must register for VAT if its taxable turnover goes over £90,000 in a rolling 12-month period, or is expected to in the next 30 days.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['VAT calculator', null]],
  };
}

function auGstPage() {
  const gstRows = [10, 50, 100, 250, 500, 1000, 5000].map((a) => { const r = addRemoveTax(a, AU_GST_RATE); const b = addRemoveTax(a, AU_GST_RATE, 'remove'); return tr([AUD.m2(a), AUD.m2(r.tax), `<b>${AUD.m2(r.gross)}</b>`, AUD.m2(b.net), AUD.m2(b.tax)]); }).join('');
  const b110 = addRemoveTax(110, 10, 'remove');
  return {
    path: AU_GST,
    title: 'GST Calculator Australia – Add or Remove 10% GST',
    h1: 'GST calculator (Australia)',
    description: 'Free Australian GST calculator. Add 10% GST to a price or work out the GST included in a total. $100 plus GST is $110.00; the GST in $110 is $10.00 (divide by 11).',
    lead: 'Add GST to a price, or find the GST included in a total, at Australia’s 10% rate.',
    calc: auGstForm(),
    body: `<section><h2>GST quick table</h2>${table(['Amount', 'GST to add', 'Price inc. GST', 'Price ex. GST if amount includes GST', 'GST included'], gstRows)}</section>
<section><h2>GST formulas</h2><ol class="steps">
<li><b>Add GST:</b> price × 1.1. $100 × 1.1 = $110.</li>
<li><b>GST included in a price:</b> price ÷ 11. $110 ÷ 11 = ${AUD.m2(b110.tax)}.</li>
<li><b>Price excluding GST:</b> price ÷ 1.1. $110 ÷ 1.1 = ${AUD.m2(b110.net)}.</li></ol>
<p class="note">Businesses must register for GST when their turnover is $75,000 or more ($150,000 for non-profits). Taxi and ride-share drivers must register from the first dollar (ATO). Basic food, most health and education services are GST-free.</p></section>
${links('More Australian calculators', AU_LINKS, AU_GST)}`,
    faq: [
      { q: 'How do I calculate GST in Australia?', a: 'GST is 10% of the price before GST. Multiply by 1.1 to add it. To find the GST already included in a price, divide the price by 11.' },
      { q: 'Why divide by 11 and not take 10% off?', a: `Because the GST is 10% of the price before GST. On $110, 10% would be $11, but the GST is ${AUD.m2(b110.tax)} ($110 ÷ 11) and the price before GST is ${AUD.m2(b110.net)}.` },
      { q: 'When do I need to register for GST?', a: 'When your business has a GST turnover of $75,000 or more a year ($150,000 for non-profit organisations), or if you provide taxi or ride-sourcing services.' },
    ],
    crumbs: [['Australia', AU_PAY], ['GST calculator', null]],
  };
}

function carRowsTable(country, m0, extra = {}) {
  return [10000, 20000, 30000, 40000, 50000].map((loan) => tr([m0(loan), ...[36, 48, 60, 72].map((months) => m0(carLoan({ price: loan, ratePct: extra.rate, months }).payment))])).join('');
}

function caCarPage() {
  const ex = carLoan({ price: 40000, deposit: 5000, taxPct: 13, fees: 1000, ratePct: 7, months: 72 });
  const provRows = Object.entries(CA_SALES_TAX).map(([slug, p]) => { const t = caSalesTaxRate(slug); const r = carLoan({ price: 40000, deposit: 5000, taxPct: t, fees: 1000, ratePct: 7, months: 72 }); return tr([p.name, `${t}%`, CAD.m0(r.tax), `<b>${CAD.m2(r.payment)}</b>`]); }).join('');
  return {
    path: CA_CAR,
    title: 'Car Loan Calculator Canada – Monthly Payment With Tax by Province',
    h1: 'Car loan calculator (Canada)',
    description: `Free Canadian car loan calculator with GST/HST/PST for your province. A $40,000 car in Ontario with $5,000 down at 7% over 72 months is about ${CAD.m0(ex.payment)} a month.`,
    lead: 'Work out your monthly car payment in Canada, including the sales tax for your province, dealer fees and your trade-in.',
    calc: carForm('ca'),
    body: `<section><h2>Monthly payment on a $40,000 car by province</h2>${table(['Province or territory', 'Sales tax', 'Tax on the car', 'Monthly payment'], provRows)}
<p class="note">$5,000 down, $1,000 in fees, 7% over 72 months. Used cars bought privately are taxed differently in some provinces (for example Ontario charges 13% RST on the greater of the price and the wholesale value).</p></section>
<section><h2>Monthly payment by loan amount (7%)</h2>${table(['Amount financed', '36 months', '48 months', '60 months', '72 months'], carRowsTable('ca', CAD.m0, { rate: 7 }))}</section>
${links('More Canadian calculators', CA_LINKS, CA_CAR)}`,
    faq: [
      { q: 'Is sales tax included in a car loan in Canada?', a: 'Usually yes. The dealer adds GST/HST and any PST to the price, and most buyers finance the tax with the car. This calculator adds the tax for your province to the amount borrowed.' },
      { q: 'Does a trade-in reduce sales tax?', a: 'In most provinces you pay sales tax only on the price minus your trade-in. In British Columbia the PST applies to the full price in some cases; check with your dealer.' },
      { q: 'What is a good car loan rate in Canada?', a: 'New-car promotional rates from manufacturers can be 0% to 5%. Bank and dealer rates for used cars are often 7% to 10%, and higher with weaker credit. Longer terms like 84 months cost much more interest.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Car loan calculator', null]],
  };
}

function auCarPage() {
  const ex = carLoan({ price: 40000, deposit: 5000, fees: 400, ratePct: 8.5, months: 60 });
  const bal = carLoan({ price: 40000, deposit: 5000, fees: 400, ratePct: 8.5, months: 60, balloonPct: 30 });
  return {
    path: AU_CAR,
    title: 'Car Loan Calculator Australia – Repayments With Balloon',
    h1: 'Car loan calculator (Australia)',
    description: `Free Australian car loan calculator. See monthly repayments, total interest and the effect of a balloon payment. $35,000 at 8.5% over 5 years is about ${AUD.m0(ex.payment)} a month.`,
    lead: 'Work out your car loan repayments, the interest you will pay and how a balloon payment changes them.',
    calc: carForm('au'),
    body: `<section><h2>Monthly repayments by loan amount (8.5%)</h2>${table(['Amount borrowed', '3 years', '4 years', '5 years', '6 years'], carRowsTable('au', AUD.m0, { rate: 8.5 }))}</section>
<section><h2>What a balloon payment does</h2><p>On a $40,000 car with $5,000 down over 5 years at 8.5%, repayments are ${AUD.m0(ex.payment)} a month with no balloon. With a 30% balloon they fall to ${AUD.m0(bal.payment)}, but you still owe ${AUD.m0(bal.balloon)} at the end and pay ${AUD.m0(bal.totalInterest - ex.totalInterest)} more interest in total.</p></section>
${links('More Australian calculators', AU_LINKS, AU_CAR)}`,
    faq: [
      { q: 'What is a good car loan interest rate in Australia?', a: 'Secured new-car loans from banks and online lenders are often around 6.5% to 9%, used and unsecured loans higher. Always compare the comparison rate, which includes fees.' },
      { q: 'What is a balloon payment?', a: 'A lump sum due at the end of the loan. It lowers your regular repayments, but you pay interest on it for the whole term and must pay it out, refinance it or sell the car at the end.' },
      { q: 'Is stamp duty included?', a: 'No. Motor vehicle stamp duty is charged by your state when you register the car; dealers usually include it in the drive-away price. Enter the drive-away price as the car price.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Car loan calculator', null]],
  };
}

function ukCarPage() {
  const hp = carLoan({ price: 25000, deposit: 3000, fees: 10, ratePct: 9.9, months: 48 });
  const pcp = carLoan({ price: 25000, deposit: 3000, fees: 10, ratePct: 9.9, months: 48, balloonPct: 40 });
  return {
    path: UK_CAR,
    title: 'Car Finance Calculator UK – HP & PCP Monthly Payments',
    h1: 'Car finance calculator',
    description: `Free UK car finance calculator for HP and PCP. A £25,000 car with £3,000 deposit at 9.9% APR over 4 years is about ${GBP.m0(hp.payment)} a month on HP, or ${GBP.m0(pcp.payment)} on PCP with a 40% final payment.`,
    lead: 'Compare hire purchase (HP) and personal contract purchase (PCP): see the monthly payment, the optional final payment and the total cost.',
    calc: carForm('uk'),
    body: `<section><h2>HP vs PCP on a £25,000 car</h2>${table(['', 'Hire purchase (HP)', 'PCP (40% final payment)'], [tr(['Monthly payment', `<b>${GBP.m2(hp.payment)}</b>`, `<b>${GBP.m2(pcp.payment)}</b>`]), tr(['Final payment to own the car', '£0', GBP.m0(pcp.balloon)]), tr(['Total interest', GBP.m0(hp.totalInterest), GBP.m0(pcp.totalInterest)]), tr(['Total cost if you keep the car', GBP.m0(hp.totalCost), GBP.m0(pcp.totalCost)])].join(''))}
<p class="note">£3,000 deposit, 9.9% APR, 48 months. On PCP you can hand the car back instead of paying the final amount, subject to mileage and condition.</p></section>
<section><h2>Monthly payments by amount borrowed (9.9% APR, HP)</h2>${table(['Amount borrowed', '3 years', '4 years', '5 years', '6 years'], carRowsTable('uk', GBP.m0, { rate: 9.9 }))}</section>
${links('More UK calculators', UK_LINKS, UK_CAR)}`,
    faq: [
      { q: 'What is the difference between HP and PCP?', a: 'With hire purchase you pay off the whole price over the term and own the car at the end. With PCP part of the price is left as an optional final payment (the balloon or GMFV), so monthly payments are lower, but you pay interest on that amount too and must pay it, part-exchange or hand the car back.' },
      { q: 'What APR should I expect on car finance?', a: 'Dealer finance often ranges from 0% promotional deals on new cars to 9% to 15% APR on used cars. Your credit score has the biggest effect.' },
      { q: 'Can I end my car finance early?', a: 'Yes. Under the Consumer Credit Act you can settle early at any time, and you can usually hand the car back once you have paid half of the total amount payable (voluntary termination).' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Car finance calculator', null]],
  };
}

function rrspPage() {
  const incRows = [50000, 75000, 100000, 150000, 200000].map((income) => tr([CAD.m0(income), ...['ontario', 'british-columbia', 'alberta', 'quebec'].map((province) => CAD.m0(rrsp({ province, income, contribution: 5000 }).refund))])).join('');
  const ex = rrsp({ province: 'ontario', income: 75000, contribution: 5000, balance: 10000, years: 25, returnPct: 6 });
  return {
    path: CA_RRSP,
    title: `RRSP Calculator ${RRSP.year} – Tax Refund & Retirement Savings`,
    h1: 'RRSP calculator',
    description: `Free RRSP calculator for ${RRSP.year}: see the tax refund from your contribution and how your RRSP grows. $5,000 on a $75,000 Ontario salary gives about ${CAD.m0(ex.refund)} back.`,
    lead: `See how much tax your RRSP contribution saves in your province, your ${RRSP.year} deduction limit and what your RRSP could grow to by retirement.`,
    calc: rrspForm(),
    body: `<section><h2>Tax refund on a $5,000 RRSP contribution (${RRSP.year})</h2>${table(['Income', 'Ontario', 'British Columbia', 'Alberta', 'Quebec'], incRows)}
<p class="note">Federal and provincial income tax saved, for employment income. Your refund also depends on tax already withheld and other credits.</p></section>
<section><h2>RRSP contribution limit ${RRSP.year}</h2><p>You can deduct up to 18% of last year’s earned income, to a maximum of <b>${CAD.m0(RRSP.limit)}</b> for ${RRSP.year} (${CAD.m0(33810)} for 2026), minus any pension adjustment from a workplace plan, plus unused room from past years. Your exact room is on your Notice of Assessment and in CRA My Account. Over-contributions above a $2,000 buffer are taxed 1% a month.</p></section>
${links('More Canadian calculators', CA_LINKS, CA_RRSP)}`,
    faq: [
      { q: 'How much tax will I save with an RRSP?', a: `Your contribution is deducted from your taxable income, so you save tax at your marginal rate. On a $75,000 salary in Ontario, a $5,000 contribution saves about ${CAD.m0(ex.refund)}.` },
      { q: `What is the RRSP limit for ${RRSP.year}?`, a: `18% of your ${RRSP.year - 1} earned income up to ${CAD.m0(RRSP.limit)}, less your pension adjustment, plus carried-forward room.` },
      { q: 'RRSP or TFSA?', a: 'An RRSP usually wins if your tax rate today is higher than it will be in retirement, since you get the deduction now and pay tax on withdrawals later. A TFSA is better at lower incomes and for money you may need before retirement, because withdrawals are tax-free and the room comes back.' },
      { q: 'When is the RRSP deadline?', a: 'Contributions made in the first 60 days of the year can be deducted on the previous year’s tax return. For the 2026 tax year the deadline is March 1, 2027.' },
    ],
    crumbs: [['Canada', CA_BASE], ['RRSP calculator', null]],
  };
}

function tfsaPage() {
  const limitRows = Object.entries(TFSA_LIMITS).map(([y, l]) => tr([y, CAD.m0(l)])).join('');
  const full = tfsaRoom({ birthYear: 1980 });
  const ageRows = [1980, 1991, 1995, 2000, 2005, 2009].map((by) => { const r = tfsaRoom({ birthYear: by }); return tr([by, r.start, `<b>${CAD.m0(r.total)}</b>`]); }).join('');
  const g = tfsa({ balance: 0, yearly: 7500, years: 20, returnPct: 6 });
  return {
    path: CA_TFSA,
    title: `TFSA Calculator ${TFSA_YEAR} – Contribution Room & Growth`,
    h1: 'TFSA calculator',
    description: `Free TFSA calculator: work out your ${TFSA_YEAR} contribution room and how much your TFSA can grow tax-free. The ${TFSA_YEAR} limit is ${CAD.m0(TFSA_LIMITS[TFSA_YEAR])}; total room since 2009 is ${CAD.m0(full.total)}.`,
    lead: `Find your TFSA contribution room for ${TFSA_YEAR} from the year you were born and what you have put in, then see how it grows tax-free.`,
    calc: tfsaForm(),
    body: `<section><h2>Total TFSA room in ${TFSA_YEAR} by year of birth</h2>${table(['Born in', 'Eligible since', `Total room ${TFSA_YEAR}`], ageRows)}
<p class="note">For someone who has never contributed and has lived in Canada since turning 18.</p></section>
<section><h2>TFSA limits by year</h2>${table(['Year', 'Annual limit'], limitRows)}</section>
<section><h2>What ${CAD.m0(7500)} a year can grow to</h2><p>Putting ${CAD.m0(7500)} a year into a TFSA earning 6% grows to about <b>${CAD.m0(g.balance)}</b> in 20 years, of which ${CAD.m0(g.growth)} is growth you never pay tax on.</p></section>
${links('More Canadian calculators', CA_LINKS, CA_TFSA)}`,
    faq: [
      { q: `What is the TFSA limit for ${TFSA_YEAR}?`, a: `${CAD.m0(TFSA_LIMITS[TFSA_YEAR])}, up from ${CAD.m0(TFSA_LIMITS[TFSA_YEAR - 1])} in ${TFSA_YEAR - 1}. The limit is indexed to inflation in $500 steps.` },
      { q: 'What is the total TFSA contribution room?', a: `${CAD.m0(full.total)} in ${TFSA_YEAR} for someone who was 18 or older in 2009 and has never contributed.` },
      { q: 'Do withdrawals give back TFSA room?', a: 'Yes, but not right away. Anything you withdraw is added back to your room on January 1 of the following year. Re-contributing it in the same year can cause an over-contribution, taxed at 1% a month.' },
      { q: 'How do I check my exact TFSA room?', a: 'Log in to CRA My Account. Note that the CRA figure is updated once a year and may not include this year’s transactions.' },
    ],
    crumbs: [['Canada', CA_BASE], ['TFSA calculator', null]],
  };
}

function superPage() {
  const ageRows = [[25, 20000, 70000], [30, 50000, 90000], [35, 80000, 100000], [40, 120000, 110000], [45, 170000, 120000], [50, 230000, 130000]].map(([age, balance, salary]) => {
    const r = superBalance({ age, balance, salary });
    return tr([age, AUD.m0(balance), AUD.m0(salary), `<b>${AUD.m0(r.today)}</b>`, AUD.m0(r.drawdown)]);
  }).join('');
  const ex = superBalance({});
  const exS = superBalance({ sacrifice: 5000 });
  return {
    path: AU_SUPER_PATH,
    title: `Super Calculator ${AU_SUPER.year} – How Much Super Will I Have?`,
    h1: 'Super calculator',
    description: `Free Australian superannuation calculator for ${AU_SUPER.year}. Project your super balance at retirement with the ${AU_SUPER.sg}% super guarantee and salary sacrifice. 30 with $50,000 on $90,000: about ${AUD.m0(ex.today)} at 67 in today’s dollars.`,
    lead: `Estimate your super balance at retirement with your employer’s ${AU_SUPER.sg}% contributions, extra salary sacrifice, fees and investment returns.`,
    calc: superForm(),
    body: `<section><h2>Projected super at 67 by age (today’s dollars)</h2>${table(['Age now', 'Super today', 'Salary', 'Super at 67', 'Income per year (5%)'], ageRows)}
<p class="note">${AU_SUPER.sg}% super guarantee, 7% return less 0.8% fees, wages rising 3.5% a year, 2.5% inflation, 15% contributions tax.</p></section>
<section><h2>Salary sacrifice makes a big difference</h2><p>Adding $5,000 a year of salary sacrifice to the example above lifts your super at 67 from ${AUD.m0(ex.today)} to <b>${AUD.m0(exS.today)}</b> in today’s dollars. Salary sacrifice is taxed at 15% in the fund instead of your marginal rate.</p></section>
<section><h2>Super rates and caps ${AU_SUPER.year}</h2>${table(['', AU_SUPER.year], [tr(['Super guarantee rate', `${AU_SUPER.sg}%`]), tr(['Concessional (before-tax) cap', AUD.m0(AU_SUPER.concessionalCap)]), tr(['Non-concessional (after-tax) cap', AUD.m0(AU_SUPER.nonConcessionalCap)]), tr(['Tax on concessional contributions', '15%']), tr(['Preservation age', '60'])].join(''))}
<p class="note">Source: ATO key superannuation rates and thresholds.</p></section>
${links('More Australian calculators', AU_LINKS, AU_SUPER_PATH)}`,
    faq: [
      { q: 'How much super should I have at my age?', a: 'There is no single number, but ASFA estimates a single homeowner needs about $595,000 at 67 for a comfortable retirement, or about $100,000 for a modest one alongside the Age Pension.' },
      { q: `What is the super guarantee rate in ${AU_SUPER.year}?`, a: `${AU_SUPER.sg}% of your ordinary time earnings, paid by your employer on top of your salary. From 1 July 2026 employers must pay it at the same time as your wages (payday super).` },
      { q: 'How much can I salary sacrifice into super?', a: `All before-tax contributions, including your employer’s, count towards the ${AUD.m0(AU_SUPER.concessionalCap)} concessional cap in ${AU_SUPER.year}. You may be able to use unused cap amounts from the previous five years if your balance is under $500,000.` },
    ],
    crumbs: [['Australia', AU_PAY], ['Super calculator', null]],
  };
}

function ukPensionPage() {
  const ageRows = [[25, 5000, 30000], [30, 20000, 40000], [35, 40000, 45000], [40, 70000, 50000], [45, 100000, 55000], [50, 150000, 60000]].map(([age, pot, salary]) => {
    const r = ukPension({ age, pot, salary });
    return tr([age, GBP.m0(pot), GBP.m0(salary), `<b>${GBP.m0(r.today)}</b>`, GBP.m0(r.income + r.state)]);
  }).join('');
  const ex = ukPension({});
  return {
    path: UK_PENSION_PATH,
    title: `Pension Calculator UK ${UK_PENSION.year} – How Much Will My Pension Be?`,
    h1: 'Pension calculator',
    description: `Free UK pension calculator. See your pension pot at retirement, tax relief, the 25% tax-free lump sum and your income with the State Pension. Age 30 on £40,000 with 5% + 3%: about ${GBP.m0(ex.today)} at 68 in today’s money.`,
    lead: 'Project your workplace or personal pension at retirement, including tax relief and your employer’s contributions, and see the income it could give with the State Pension.',
    calc: ukPensionForm(),
    body: `<section><h2>Projected pension pot at 68 (today’s money)</h2>${table(['Age now', 'Pot today', 'Salary', 'Pot at 68', 'Yearly income with State Pension'], ageRows)}
<p class="note">5% employee and 3% employer contributions on full salary, 5% growth less 0.5% charges, pay rising 3% a year, 2.5% inflation. Income is 4% of the pot after the tax-free lump sum, plus the full new State Pension of ${GBP.m2(UK_PENSION.statePensionWeekly)} a week.</p></section>
<section><h2>Pension rules ${UK_PENSION.year}</h2>${table(['', UK_PENSION.year], [tr(['Annual allowance', GBP.m0(UK_PENSION.annualAllowance)]), tr(['Full new State Pension', `${GBP.m2(UK_PENSION.statePensionWeekly)} a week (${GBP.m0(UK_PENSION.statePensionWeekly * 52)} a year)`]), tr(['Auto-enrolment minimum', `8% of qualifying earnings (${GBP.m0(UK_PENSION.qeLower)} to ${GBP.m0(UK_PENSION.qeUpper)}), at least 3% from the employer`]), tr(['Tax-free lump sum', `25%, up to ${GBP.m0(UK_PENSION.lumpSumAllowance)}`]), tr(['Earliest access age', '55 (57 from April 2028)'])].join(''))}</section>
${links('More UK calculators', UK_LINKS, UK_PENSION_PATH)}`,
    faq: [
      { q: 'How much pension tax relief do I get?', a: `Pension contributions get tax relief at your highest rate of income tax: 20% for basic-rate taxpayers, 40% higher rate and 45% additional rate (Scottish rates differ). On a £40,000 salary, paying 5% costs you ${GBP.m0(ex.netCost)} a year after ${GBP.m0(ex.relief)} of tax relief.` },
      { q: 'How much do I need in my pension?', a: 'The Pensions and Lifetime Savings Association estimates a single person needs about £13,400 a year for a minimum, £31,700 for a moderate and £43,900 for a comfortable retirement. The full State Pension covers about £12,500 of that.' },
      { q: 'How much can I take tax-free?', a: `Usually 25% of your pension pot, up to a lifetime limit of ${GBP.m0(UK_PENSION.lumpSumAllowance)}. The rest is taxed as income when you draw it.` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Pension calculator', null]],
  };
}

function redundancyPage() {
  const ageRows = [25, 30, 35, 40, 45, 50, 55, 60].map((age) => tr([age, ...[2, 5, 10, 15, 20].map((years) => { const r = redundancyPay({ age, years, weeklyPay: 1000 }); return r.eligible && years <= age - 16 ? `${r.weeks}` : '–'; })])).join('');
  const ex = redundancyPay({ age: 45, years: 10, weeklyPay: 700 });
  return {
    path: UK_REDUNDANCY_PATH,
    title: 'Redundancy Pay Calculator UK 2026/27 – Statutory Redundancy',
    h1: 'Redundancy pay calculator',
    description: `Free statutory redundancy pay calculator for 2026/27. Weekly pay is capped at £${UK_REDUNDANCY.capGB} (£${UK_REDUNDANCY.capNI} in Northern Ireland). Age 45 with 10 years on £700 a week: ${GBP.m0(ex.pay)}.`,
    lead: `Work out the statutory redundancy pay you are entitled to by law, with the weekly pay cap from ${UK_REDUNDANCY.since}.`,
    calc: redundancyForm(),
    body: `<section><h2>How statutory redundancy pay is worked out</h2><ol class="steps">
<li><b>Half a week’s pay</b> for each full year you worked while under 22.</li>
<li><b>One week’s pay</b> for each full year you worked aged 22 to 40.</li>
<li><b>One and a half week’s pay</b> for each full year you worked aged 41 or older.</li>
<li>Only the last <b>20 years</b> count, and weekly pay is capped at <b>£${UK_REDUNDANCY.capGB}</b> (£${UK_REDUNDANCY.capNI} in Northern Ireland), so the most you can get is ${GBP.m0(UK_REDUNDANCY.capGB * 30)}.</li>
<li>You need at least <b>2 years</b> of continuous service with your employer.</li></ol></section>
<section><h2>Weeks of pay by age and service</h2>${table(['Age', '2 years', '5 years', '10 years', '15 years', '20 years'], ageRows)}
<p class="note">Multiply the weeks by your weekly pay (up to £${UK_REDUNDANCY.capGB}). Your contract may give you more than the legal minimum.</p></section>
${links('More UK calculators', UK_LINKS, UK_REDUNDANCY_PATH)}`,
    faq: [
      { q: 'Is redundancy pay taxed?', a: 'The first £30,000 of a redundancy payment is tax-free. Your normal pay, holiday pay and payment in lieu of notice are taxed as usual.' },
      { q: `What is the maximum statutory redundancy pay in 2026/27?`, a: `${GBP.m0(UK_REDUNDANCY.capGB * 30)} in England, Scotland and Wales (30 weeks × £${UK_REDUNDANCY.capGB}) and ${GBP.m0(UK_REDUNDANCY.capNI * 30)} in Northern Ireland.` },
      { q: 'Who qualifies for statutory redundancy pay?', a: 'Employees with at least 2 years of continuous service who are dismissed because of redundancy. You may lose it if you turn down suitable alternative work without good reason.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Redundancy pay calculator', null]],
  };
}

export function compoundPage({ path, sym, fmt, country, crumbs, linksTitle, linkList, title, h1, extra, faq, calc }) {
  const ex = compound({ principal: 10000, monthly: 500, ratePct: 7, years: 20 });
  const rowsHtml = [3, 4, 5, 7, 10].map((r) => tr([`${r}%`, ...[5, 10, 20, 30].map((y) => fmt(compound({ principal: 10000, monthly: 0, ratePct: r, years: y }).balance))])).join('');
  const monthlyRows = [100, 250, 500, 1000].map((m) => tr([fmt(m), ...[10, 20, 30].map((y) => fmt(compound({ monthly: m, ratePct: 5, years: y }).balance))])).join('');
  return {
    path, title, h1,
    description: `Free compound interest calculator for ${country}. See how savings and investments grow with monthly deposits. ${fmt(10000)} plus ${fmt(500)} a month at 7% grows to about ${fmt(ex.balance)} in 20 years.`,
    lead: 'See how your savings grow when interest earns interest. Add a starting amount, monthly deposits and a rate.',
    calc: compoundForm({ sym, calc: calc || `compound-${sym === '£' ? 'gbp' : country === 'Canada' ? 'cad' : 'aud'}` }),
    body: `<section><h2>What ${fmt(10000)} grows to</h2>${table(['Rate', '5 years', '10 years', '20 years', '30 years'], rowsHtml)}
<p class="note">One-off deposit, interest compounded monthly.</p></section>
<section><h2>Monthly saving at 5%</h2>${table(['Each month', '10 years', '20 years', '30 years'], monthlyRows)}</section>
${extra}
<section><h2>Compound interest formula</h2><p>A = P × (1 + r/n)<sup>n×t</sup>, where P is the starting amount, r the yearly rate, n the number of times interest is added each year and t the years. With regular deposits, each deposit grows the same way from the date it is made.</p></section>
${links(linksTitle, linkList, path)}`,
    faq: [
      { q: 'What is compound interest?', a: 'Interest calculated on your deposit plus the interest it has already earned. Over long periods it grows much faster than simple interest, which is paid only on the original amount.' },
      { q: 'How long does it take to double my money?', a: 'Divide 72 by the yearly rate (the rule of 72). At 4% it takes about 18 years, at 6% about 12 years and at 8% about 9 years.' },
      ...faq,
    ],
    crumbs,
  };
}

function caCompoundPage() {
  return compoundPage({ path: CA_COMPOUND, sym: '$', fmt: CAD.m0, country: 'Canada', title: 'Compound Interest Calculator Canada – Savings, GIC & TFSA Growth', h1: 'Compound interest calculator (Canada)',
    crumbs: [['Canada', CA_BASE], ['Compound interest calculator', null]], linksTitle: 'More Canadian calculators', linkList: CA_LINKS,
    extra: `<section><h2>Where Canadians earn compound interest</h2><p>High-interest savings accounts and GICs at banks and credit unions are covered by CDIC (or provincial deposit insurance) up to $100,000 per category. Interest is taxed as income unless you hold it in a <a href="${CA_TFSA}">TFSA</a> or <a href="${CA_RRSP}">RRSP</a>, where it compounds tax-free or tax-deferred.</p></section>`,
    faq: [{ q: 'Is compound interest taxed in Canada?', a: 'Interest earned outside a registered account is fully taxable every year, even if it stays in the account (GIC interest is reported yearly). Inside a TFSA it is tax-free; inside an RRSP it is taxed only when you withdraw.' }] });
}
function auCompoundPage() {
  return compoundPage({ path: AU_COMPOUND, sym: '$', fmt: AUD.m0, country: 'Australia', title: 'Compound Interest Calculator Australia – Savings & Term Deposits', h1: 'Compound interest calculator (Australia)',
    crumbs: [['Australia', AU_PAY], ['Compound interest calculator', null]], linksTitle: 'More Australian calculators', linkList: AU_LINKS,
    extra: `<section><h2>Where Australians earn compound interest</h2><p>High-interest savings accounts and term deposits with banks are protected by the Financial Claims Scheme up to $250,000 per person per bank. Interest is added to your taxable income each year. Super compounds at a lower 15% tax rate; see the <a href="${AU_SUPER_PATH}">super calculator</a>.</p></section>`,
    faq: [{ q: 'Is interest taxed in Australia?', a: 'Yes. Interest from savings accounts and term deposits is part of your assessable income and taxed at your marginal rate, plus the Medicare levy.' }] });
}
function ukCompoundPage() {
  return compoundPage({ path: UK_COMPOUND, sym: '£', fmt: GBP.m0, country: 'the UK', title: 'Compound Interest Calculator UK – Savings & ISA Growth', h1: 'Compound interest calculator (UK)',
    crumbs: [['United Kingdom', UK_PAY], ['Compound interest calculator', null]], linksTitle: 'More UK calculators', linkList: UK_LINKS,
    extra: `<section><h2>Where UK savers earn compound interest</h2><p>Savings accounts and cash ISAs are protected by the FSCS up to £85,000 per person per bank. You can save £20,000 a year into ISAs, where interest and investment growth are tax-free. Outside an ISA, the Personal Savings Allowance covers £1,000 of interest for basic-rate taxpayers and £500 for higher-rate taxpayers.</p></section>`,
    faq: [{ q: 'Do I pay tax on savings interest in the UK?', a: 'Only above your Personal Savings Allowance: £1,000 a year for basic-rate taxpayers, £500 for higher-rate and nothing for additional-rate taxpayers. Interest in an ISA is always tax-free.' }] });
}

function caCgtPage() {
  const ex = caCapitalGains({});
  const provRows = ['ontario', 'british-columbia', 'alberta', 'quebec', 'manitoba', 'nova-scotia'].map((province) => tr([CA_SALES_TAX[province].name, ...[50000, 100000, 200000].map((income) => CAD.m0(caCapitalGains({ province, income, gain: 10000 }).tax))])).join('');
  return {
    path: CA_CGT,
    title: 'Capital Gains Tax Calculator Canada 2027 – By Province',
    h1: 'Capital gains tax calculator (Canada)',
    description: `Free Canadian capital gains tax calculator for 2027. Half of your gain is taxable at your federal and provincial rate. A $20,000 gain on a $75,000 Ontario income costs about ${CAD.m0(ex.tax)} in tax.`,
    lead: 'Work out the tax on a capital gain from shares, ETFs, crypto or a property that is not your home, in any province or territory.',
    calc: caCgtForm(),
    body: `<section><h2>Tax on a $10,000 capital gain by province</h2>${table(['Province', 'Income $50,000', 'Income $100,000', 'Income $200,000'], provRows)}
<p class="note">Federal and provincial tax on $5,000 of taxable gain (50% inclusion), on top of employment income.</p></section>
<section><h2>How capital gains are taxed in Canada</h2><ol class="steps">
<li><b>Capital gain</b> = sale price − adjusted cost base − selling costs.</li>
<li><b>Taxable capital gain</b> = 50% of the gain. It is added to your other income for the year.</li>
<li>It is taxed at your <b>marginal federal and provincial rate</b>. Capital losses can offset gains this year, three years back or any year in the future.</li>
<li>Gains inside a <a href="${CA_TFSA}">TFSA</a> are tax-free, and the sale of your principal residence is usually exempt.</li></ol></section>
${links('More Canadian calculators', CA_LINKS, CA_CGT)}`,
    faq: [
      { q: 'What is the capital gains inclusion rate in Canada?', a: `${CA_INCLUSION * 100}%. The government cancelled the proposed increase to two-thirds in March 2025, so half of every capital gain is taxable.` },
      { q: 'Do I pay capital gains tax when I sell my home?', a: 'Usually not. The principal residence exemption covers your home for each year it was your principal residence. You must still report the sale on Schedule 3 of your return.' },
      { q: 'Are crypto gains taxed as capital gains?', a: 'Usually yes, when you sell or trade crypto as an investment. If you trade often as a business, the CRA may treat the profit as business income, which is fully taxable.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Capital gains tax calculator', null]],
  };
}

function auCgtPage() {
  const ex = auCapitalGains({});
  const incRows = [45000, 90000, 135000, 190000, 250000].map((income) => tr([AUD.m0(income), AUD.m0(auCapitalGains({ income, gain: 20000 }).tax), AUD.m0(auCapitalGains({ income, gain: 20000, held12: false }).tax)])).join('');
  return {
    path: AU_CGT,
    title: 'Capital Gains Tax Calculator Australia 2026–27 – With 50% Discount',
    h1: 'Capital gains tax calculator (Australia)',
    description: `Free Australian CGT calculator for 2026–27 with the 50% discount. A $20,000 gain held over 12 months on a $90,000 income costs about ${AUD.m0(ex.tax)} in tax and Medicare levy.`,
    lead: 'Work out the capital gains tax on shares, crypto or an investment property, with or without the 50% CGT discount.',
    calc: auCgtForm(),
    body: `<section><h2>Tax on a $20,000 capital gain (2026–27)</h2>${table(['Other taxable income', 'Held 12 months or more', 'Held less than 12 months'], incRows)}
<p class="note">Resident individual rates, low income tax offset and 2% Medicare levy.</p></section>
<section><h2>How CGT works in Australia</h2><ol class="steps">
<li><b>Capital gain</b> = what you sold it for − its cost base (purchase price plus costs like stamp duty and brokerage).</li>
<li>Subtract any <b>capital losses</b>. If you held the asset for at least 12 months, halve what is left (<b>50% discount</b>).</li>
<li>The net capital gain is added to your taxable income and taxed at your <b>marginal rate plus the Medicare levy</b>.</li>
<li>Your main residence is usually exempt. Super funds get a one-third discount instead of a half.</li></ol></section>
${links('More Australian calculators', AU_LINKS, AU_CGT)}`,
    faq: [
      { q: 'What is the CGT discount?', a: 'Australian resident individuals and trusts who hold an asset for at least 12 months pay tax on only 50% of the gain. Companies get no discount and super funds get 33⅓%.' },
      { q: 'Is there a CGT rate in Australia?', a: 'No separate rate. Your net capital gain is added to your income and taxed at your marginal rate, from 0% to 45% plus the 2% Medicare levy.' },
      { q: 'Do I pay CGT when I sell my home?', a: 'Not if it was your main residence for the whole time you owned it. Partial exemptions apply if you rented it out or used it to earn income.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Capital gains tax calculator', null]],
  };
}

function ukCgtPage() {
  const ex = ukCapitalGains({});
  const incRows = [20000, 40000, 50270, 80000, 130000].map((income) => tr([GBP.m0(income), ...[10000, 50000, 100000].map((gain) => GBP.m0(ukCapitalGains({ income, gain }).tax))])).join('');
  return {
    path: UK_CGT_PATH,
    title: 'Capital Gains Tax Calculator UK 2026/27 – 18% and 24% Rates',
    h1: 'Capital Gains Tax calculator',
    description: `Free UK Capital Gains Tax calculator for 2026/27. £${UK_CGT.exempt.toLocaleString('en-GB')} tax-free, then 18% or 24% depending on your income. A £20,000 gain on a £40,000 salary costs ${GBP.m0(ex.tax)}.`,
    lead: 'Work out the Capital Gains Tax on shares, funds, crypto or a second property, using the 2026/27 rates and annual exempt amount.',
    calc: ukCgtForm(),
    body: `<section><h2>Capital Gains Tax by income and gain (2026/27)</h2>${table(['Taxable income', 'Gain £10,000', 'Gain £50,000', 'Gain £100,000'], incRows)}</section>
<section><h2>How CGT is worked out</h2><ol class="steps">
<li>Take your gains for the tax year and subtract allowable losses.</li>
<li>Subtract the <b>£${UK_CGT.exempt.toLocaleString('en-GB')} annual exempt amount</b>.</li>
<li>Any part that fits in your unused basic rate band (up to ${GBP.m0(50270)} of total income) is taxed at <b>18%</b>; the rest at <b>24%</b>. The same rates apply to residential property and other assets, and in Scotland.</li>
<li>Gains in an ISA or pension and on your main home are tax-free.</li></ol></section>
${links('More UK calculators', UK_LINKS, UK_CGT_PATH)}`,
    faq: [
      { q: 'What are the Capital Gains Tax rates for 2026/27?', a: '18% for gains within the basic rate band and 24% above it. Business Asset Disposal Relief rose to 18% from 6 April 2026.' },
      { q: 'How much can I gain tax-free?', a: `£${UK_CGT.exempt.toLocaleString('en-GB')} a year (the annual exempt amount). It cannot be carried forward.` },
      { q: 'When do I pay CGT on property?', a: 'For UK residential property you must report and pay within 60 days of completion using the HMRC property account. Other gains are reported on your Self Assessment return by 31 January after the tax year.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Capital Gains Tax calculator', null]],
  };
}

function ukDivPage() {
  const dirRows = [10000, 20000, 30000, 40000, 50000].map((d) => { const r = ukDividendTax({ income: 12570, dividends: d }); return tr([GBP.m0(d), GBP.m0(r.tax), `<b>${GBP.m0(12570 + r.net)}</b>`]); }).join('');
  const ex = ukDividendTax({});
  return {
    path: UK_DIV,
    title: 'Dividend Tax Calculator UK 2026/27 – New 10.75% and 35.75% Rates',
    h1: 'Dividend tax calculator',
    description: `Free UK dividend tax calculator for 2026/27 with the new 10.75% and 35.75% rates and £500 allowance. £5,000 of dividends on a £30,000 salary costs ${GBP.m2(ex.tax)}.`,
    lead: 'Work out the tax on your dividends from shares or your own limited company, with the higher dividend rates that started on 6 April 2026.',
    calc: ukDivForm(),
    body: `<section><h2>Company director: £12,570 salary plus dividends</h2>${table(['Dividends', 'Dividend tax', 'Total take-home'], dirRows)}
<p class="note">A salary at the personal allowance pays no income tax. Corporation Tax is paid by the company before dividends.</p></section>
<section><h2>Dividend tax rates 2026/27</h2>${table(['Band', 'Dividend rate'], [tr(['Dividend allowance (first £500)', '0%']), tr(['Basic rate', `${(UK_DIVIDEND.basic * 100).toFixed(2)}%`]), tr(['Higher rate', `${(UK_DIVIDEND.higher * 100).toFixed(2)}%`]), tr(['Additional rate', `${(UK_DIVIDEND.additional * 100).toFixed(2)}%`])].join(''))}
<p class="note">Dividends are taxed on top of your other income, using the UK bands also for Scottish taxpayers.</p></section>
${links('More UK calculators', UK_LINKS, UK_DIV)}`,
    faq: [
      { q: 'What changed for dividend tax in April 2026?', a: 'The basic and higher dividend rates each went up by 2 percentage points, to 10.75% and 35.75%. The additional rate stayed at 39.35% and the dividend allowance stayed at £500.' },
      { q: 'Do dividends use up my personal allowance?', a: 'Yes. Any personal allowance your salary does not use covers dividends first, then the £500 allowance applies, then the dividend rates.' },
      { q: 'Do I pay National Insurance on dividends?', a: 'No. That is why many company directors take a small salary and the rest as dividends.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Dividend tax calculator', null]],
  };
}

function ukSePage() {
  const profitRows = [15000, 25000, 35000, 50000, 75000, 100000].map((p) => { const r = ukSelfEmployed({ turnover: p, expenses: 0 }); return tr([GBP.m0(p), GBP.m0(r.tax), GBP.m0(r.class4), `<b>${GBP.m0(r.net)}</b>`, `${r.setAside.toFixed(1)}%`]); }).join('');
  const ex = ukSelfEmployed({});
  return {
    path: UK_SE,
    title: 'Self-Employed Tax Calculator UK 2026/27 – Income Tax & NI',
    h1: 'Self-employed tax calculator',
    description: `Free UK self-employed tax calculator for 2026/27. See Income Tax and Class 4 National Insurance on your profit and how much to set aside. £40,000 profit: ${GBP.m0(ex.total)} tax, ${GBP.m0(ex.net)} take-home.`,
    lead: 'Work out the Income Tax and National Insurance on your sole trader profit for 2026/27, and how much to put aside for your Self Assessment bill.',
    calc: ukSeForm(),
    body: `<section><h2>Tax on self-employed profit (2026/27)</h2>${table(['Profit', 'Income Tax', 'Class 4 NI', 'Take-home', 'Set aside'], profitRows)}
<p class="note">England, Wales and Northern Ireland rates, standard personal allowance, no other income.</p></section>
<section><h2>National Insurance for the self-employed</h2><p>Class 4 NI is <b>${UK_CLASS4.main * 100}%</b> on profits between ${GBP.m0(UK_CLASS4.lower)} and ${GBP.m0(UK_CLASS4.upper)} and <b>${UK_CLASS4.upper2 * 100}%</b> above. Class 2 is no longer compulsory: with profits over £7,105 you get National Insurance credits automatically; below that you can pay £3.65 a week voluntarily to protect your State Pension.</p></section>
<section><h2>Paying your tax</h2><p>You pay through Self Assessment by 31 January after the tax year. If your bill is over £1,000 you also make two <b>payments on account</b> towards next year, on 31 January and 31 July, each half of this year’s bill. Your first year can therefore need up to 150% of the bill.</p></section>
${links('More UK calculators', UK_LINKS, UK_SE)}`,
    faq: [
      { q: 'How much tax do I pay when self-employed?', a: `Income Tax at 20%, 40% or 45% on profit above the £12,570 personal allowance, plus Class 4 NI. On £40,000 profit that is ${GBP.m0(ex.tax)} Income Tax and ${GBP.m0(ex.class4)} NI.` },
      { q: 'How much should I save for tax?', a: 'Setting aside 20% to 30% of your profit usually covers it for basic-rate taxpayers. Remember payments on account in your first years.' },
      { q: 'What is the trading allowance?', a: 'You can earn £1,000 a year from self-employment tax-free without registering. If your income is higher, you can deduct £1,000 instead of your real expenses.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Self-employed tax calculator', null]],
  };
}

export function buildIntlPages() {
  return {
    ca: [caSalesPage(), caCarPage(), rrspPage(), tfsaPage(), caCompoundPage(), caCgtPage()].map((p) => ({ ...p, region: 'ca', group: 'ca' })),
    au: [auGstPage(), auCarPage(), superPage(), auCompoundPage(), auCgtPage()].map((p) => ({ ...p, region: 'au', group: 'au' })),
    uk: [ukVatPage(), ukCarPage(), ukPensionPage(), redundancyPage(), ukCompoundPage(), ukCgtPage(), ukDivPage(), ukSePage()].map((p) => ({ ...p, region: 'uk', group: 'uk' })),
  };
}
