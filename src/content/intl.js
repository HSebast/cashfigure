// Country tools that fill the gaps in /ca/, /au/ and /uk/: sales tax (GST/HST, GST, VAT), car loans, RRSP, TFSA,
// super, UK pension and statutory redundancy pay. Each page targets the "<topic> calculator" search people type.
import { select, num } from '../forms.js';
import {
  CA_SALES_TAX, RRSP, TFSA_LIMITS, TFSA_YEAR, AU_SUPER, UK_PENSION, UK_REDUNDANCY, VAT_RATES, AU_GST_RATE,
  addRemoveTax, caSalesTax, caSalesTaxRate, carLoan, rrsp, tfsa, tfsaRoom, superBalance, ukPension, redundancyPay,
} from '../intl.js';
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

const money = (sym, loc) => ({
  m0: (n) => sym + Math.round(n).toLocaleString(loc),
  m2: (n) => sym + n.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
});
const CAD = money('$', 'en-CA'), AUD = money('$', 'en-AU'), GBP = money('£', 'en-GB');
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const form = (calc, fields, results, extra = '') => `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${fields.join('\n    ')}
  </div>${extra}
</form>
<div class="results" aria-live="polite">
${results}
</div>`;
const headline = (label, key, sub = '') => `  <div class="headline"><span class="label">${label}</span><strong data-out="${key}">-</strong>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
const breakdown = (list) => `  <table class="breakdown"><tbody>${rows(list)}</tbody></table>`;
const schedule = (head) => `  <div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody data-out-html="schedule"></tbody></table></div>`;
const warn = '  <p class="meta warn" data-out="warn" hidden></p>';
const check = (name, label, checked = false) => `\n  <label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}> ${label}</label>`;
const links = (title, list, self) => `<section><h2>${title}</h2><ul class="link-grid">${list.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

const CA_LINKS = [['Canada paycheck calculator', CA_BASE], ['Sales tax calculator (GST/HST)', CA_SALES], ['Car loan calculator', CA_CAR], ['RRSP calculator', CA_RRSP], ['TFSA calculator', CA_TFSA], ['Mortgage calculator', CA_MORTGAGE_BASE]];
const AU_LINKS = [['Pay calculator', AU_PAY], ['GST calculator', AU_GST], ['Car loan calculator', AU_CAR], ['Super calculator', AU_SUPER_PATH], ['Salary after tax', AU_SALARY], ['Stamp duty calculator', AU_DUTY], ['Mortgage calculator', AU_MORTGAGE_BASE]];
const UK_LINKS = [['Take-home pay calculator', UK_PAY], ['VAT calculator', UK_VAT], ['Car finance calculator', UK_CAR], ['Pension calculator', UK_PENSION_PATH], ['Redundancy pay calculator', UK_REDUNDANCY_PATH], ['Salary after tax', UK_SALARY], ['Stamp Duty calculator', UK_STAMP], ['Mortgage calculator', UK_MORTGAGE_BASE]];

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
  const sym = country === 'uk' ? '£' : '$';
  const ca = country === 'ca';
  const fields = [
    num('price', ca ? 'Vehicle price' : 'Car price', ca ? 40000 : country === 'au' ? 40000 : 25000, { prefix: sym, step: '500' }),
    num('deposit', country === 'uk' ? 'Deposit' : 'Down payment', ca ? 5000 : country === 'au' ? 5000 : 3000, { prefix: sym, step: '100' }),
    num('tradeIn', country === 'uk' ? 'Part-exchange value' : 'Trade-in value', 0, { prefix: sym, step: '500' }),
    num('ratePct', country === 'uk' ? 'APR' : 'Interest rate', ca ? 7 : country === 'au' ? 8.5 : 9.9, { suffix: '%', step: '0.1', help: country === 'uk' ? 'The representative APR on the finance quote.' : 'Use the rate your lender or dealer quotes. Your credit history and the age of the car change it most.' }),
    select('months', 'Term', { 24: '2 years (24 months)', 36: '3 years (36 months)', 48: '4 years (48 months)', 60: '5 years (60 months)', 72: '6 years (72 months)', 84: '7 years (84 months)' }, ca ? 72 : country === 'uk' ? 48 : 60),
  ];
  if (ca) {
    fields.push(select('province', 'Province or territory', PROVINCE_OPTIONS, 'ontario'));
    fields.push(num('fees', 'Dealer fees, licence and registration', 1000, { prefix: '$', step: '50' }));
  } else {
    fields.push(num('balloonPct', country === 'uk' ? 'Final (balloon) payment, PCP' : 'Balloon payment', 0, { suffix: '% of price', step: '1', help: country === 'uk' ? 'Leave at 0 for hire purchase (HP). PCP deals usually leave 30% to 50% of the price as an optional final payment.' : 'A lump sum due at the end that lowers the repayments. Common on novated leases and business car loans.' }));
    fields.push(num('fees', country === 'uk' ? 'Fees (admin, option to purchase)' : 'Establishment and other fees', country === 'uk' ? 10 : 400, { prefix: sym, step: '10' }));
  }
  return form(`${country}-car`, fields, [
    headline('Monthly repayment', 'payment', `Amount borrowed <span data-out="loan"></span>`),
    breakdown([...(ca ? [['Sales tax (<span data-out="taxRate"></span>)', 'tax']] : [[country === 'uk' ? 'Optional final payment' : 'Balloon payment at the end', 'balloon']]), ['Total interest', 'totalInterest'], ['Total cost of the car (deposit, interest and fees included)', 'totalCost', 'net']]),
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

export function buildIntlPages() {
  return {
    ca: [caSalesPage(), caCarPage(), rrspPage(), tfsaPage()].map((p) => ({ ...p, region: 'ca', group: 'ca' })),
    au: [auGstPage(), auCarPage(), superPage()].map((p) => ({ ...p, region: 'au', group: 'au' })),
    uk: [ukVatPage(), ukCarPage(), ukPensionPage(), redundancyPage()].map((p) => ({ ...p, region: 'uk', group: 'uk' })),
  };
}
