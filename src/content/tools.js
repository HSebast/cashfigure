// Pages: amortization, home affordability, sales tax by state, inflation, refinance, mortgage payoff,
// debt-to-income and credit card interest. U.S. pages plus Canadian, Australian and UK versions where the rules differ.
import { STATE_LIST } from '../data/states.js';
import { SALES_TAX, SALES_TAX_SOURCE } from '../data/sales-tax.js';
import { NEIGHBORS, NO_BORDER, GROCERY, CLOTHING, HOLIDAYS, HOLIDAYS_YEAR } from '../data/state-local.js';
import { CPI, CPI_US_LATEST_MONTH, CPI_PARTIAL, CPI_RATES } from '../data/cpi.js';
import { MORTGAGE_RATES } from '../data/housing.js';
import { CA_MORTGAGE } from '../data/canada-housing.js';
import { AU_MORTGAGE } from '../data/australia-housing.js';
import { UK_MORTGAGE } from '../data/uk.js';
import { amortization, extraPayment, refinance, affordFor, affordMultiple, dti, cardInterest, inflation, salesTax, cpiYears } from '../tools.js';
import { amortForm, affordUsForm, affordCaForm, affordAuForm, affordUkForm, salesTaxForm, inflationForm, refinanceForm, extraPaymentForm, dtiForm, cardInterestForm } from '../forms-tools.js';
import { fitTitle, fitDesc } from './seo.js';

export const P = {
  amort: '/amortization-calculator/',
  afford: '/how-much-house-can-i-afford/',
  sales: '/sales-tax-calculator/',
  inflation: '/inflation-calculator/',
  refi: '/refinance-calculator/',
  payoff: '/mortgage-payoff-calculator/',
  dti: '/debt-to-income-ratio-calculator/',
  card: '/credit-card-interest-calculator/',
  caAmort: '/ca/amortization-calculator/',
  caAfford: '/ca/mortgage-affordability-calculator/',
  caInflation: '/ca/inflation-calculator/',
  caCard: '/ca/credit-card-interest-calculator/',
  auBorrow: '/au/borrowing-power-calculator/',
  auInflation: '/au/inflation-calculator/',
  auCard: '/au/credit-card-interest-calculator/',
  ukAfford: '/uk/mortgage-affordability-calculator/',
  ukInflation: '/uk/inflation-calculator/',
  ukCard: '/uk/credit-card-interest-calculator/',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (sym, loc) => ({ m0: (n) => sym + Math.round(n).toLocaleString(loc), m2: (n) => sym + n.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });
export const USD = money('$', 'en-US'), CAD = money('$', 'en-CA'), AUD = money('$', 'en-AU'), GBP = money('£', 'en-GB'), EUR = money('€', 'en-IE'), NZD = money('$', 'en-NZ');
export const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
export const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const pct = (n, d = 2) => `${(+n).toFixed(d).replace(/\.?0+$/, '')}%`;
export const linkList = (title, list, current) => `<section><h2>${title}</h2><ul class="link-grid">${list.filter(([, h]) => h !== current).map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul></section>`;
export const yrs = (m) => { const y = Math.floor(m / 12), r = m % 12; return `${y} year${y === 1 ? '' : 's'}${r ? ` ${r} month${r === 1 ? '' : 's'}` : ''}`; };

const US_LINKS = [
  ['Mortgage calculator', '/mortgage-calculator/'], ['How much house can I afford?', P.afford], ['Amortization calculator', P.amort],
  ['Refinance calculator', P.refi], ['Mortgage payoff calculator', P.payoff], ['Debt-to-income ratio calculator', P.dti],
  ['Rent vs. buy calculator', '/rent-vs-buy-calculator/'], ['Credit card interest calculator', P.card], ['Credit card payoff calculator', '/credit-card-payoff-calculator/'],
  ['Loan calculator', '/loan-calculator/'], ['Sales tax calculator', P.sales], ['Inflation calculator', P.inflation],
];
const RATE = MORTGAGE_RATES.thirty;

// ---------- amortization ----------
function amortPage({ path, cur, fmt, country, rate, semi, crumbs, region, links }) {
  const ex = amortization({ principal: 300000, ratePct: rate, years: semi ? 25 : 30, compounding: semi ? 'semi' : 'monthly' });
  const years = semi ? 25 : 30;
  const first = ex.monthly[0];
  const half = ex.yearly.findIndex((y) => y.balance <= 150000) + 1;
  const rowsHtml = [5, 10, 15, 20, 25, 30].filter((y) => y <= years).map((y) => { const r = ex.yearly[y - 1]; return tr([y, fmt.m0(ex.yearly.slice(0, y).reduce((s, x) => s + x.principal, 0)), fmt.m0(ex.yearly.slice(0, y).reduce((s, x) => s + x.interest, 0)), fmt.m0(r.balance)]); }).join('');
  const termRows = (semi ? [15, 20, 25, 30] : [10, 15, 20, 30]).map((t) => { const a = amortization({ principal: 300000, ratePct: rate, years: t, compounding: semi ? 'semi' : 'monthly' }); return tr([`${t} years`, fmt.m2(a.payment), fmt.m0(a.totalInterest)]); }).join('');
  const ca = region === 'ca';
  return {
    path, region,
    title: ca ? 'Mortgage Amortization Calculator Canada – Schedule & Payments' : 'Amortization Calculator – Loan & Mortgage Amortization Schedule',
    h1: ca ? 'Mortgage amortization calculator (Canada)' : 'Amortization Calculator',
    description: `Free amortization calculator${ca ? ' for Canadian mortgages' : ''} with your monthly payment and a full year-by-year and month-by-month schedule${ca ? ', using semi-annual compounding' : ''}. ${fmt.m0(300000)} over ${years} years at ${rate}% costs ${fmt.m2(ex.payment)} a month.`,
    lead: `Enter a loan amount, rate and term to see how every payment splits between principal and interest, and how fast the balance falls${ca ? '. Canadian fixed-rate mortgages compound twice a year, which this calculator handles' : ''}.`,
    calc: amortForm({ cur, principal: 300000, ratePct: rate, years, semi }),
    body: `<section><h2>Example: ${fmt.m0(300000)} at ${rate}% over ${years} years</h2>
<p>The payment is <b>${fmt.m2(ex.payment)}</b> a month. In the first month, ${fmt.m2(first.interest)} goes to interest and only ${fmt.m2(first.principal)} to the balance. You owe half the loan only after about <b>${half} years</b>, and the total interest is ${fmt.m0(ex.totalInterest)}.</p>
${table(['After', 'Principal paid', 'Interest paid', 'Balance left'], rowsHtml)}</section>
<section><h2>How the term changes the cost</h2>${table(['Term', 'Monthly payment', 'Total interest'], termRows)}<p class="note">${fmt.m0(300000)} at ${rate}%.</p></section>
<section><h2>What amortization means</h2><p>An amortizing loan is paid off with equal payments. Each month, interest is charged on the balance left, and the rest of the payment lowers the balance. Early on the balance is high, so most of the payment is interest; near the end almost all of it is principal.</p>
<p>The payment formula is: payment = loan × r ÷ (1 − (1 + r)<sup>−n</sup>), where r is the monthly interest rate and n the number of payments.${ca ? ' For a Canadian fixed-rate mortgage, the yearly rate is compounded twice a year, so r = (1 + rate ÷ 2)<sup>1/6</sup> − 1. This makes the payment a little lower than with monthly compounding.' : ''}</p>
<p>Extra payments go straight to the principal, which cuts the interest charged in every later month. Add an amount in the calculator to see the time and interest you save.</p></section>
${linkList('More calculators', links, path)}`,
    faq: [
      { q: 'What is an amortization schedule?', a: 'A table that lists every payment on a loan, with how much goes to interest, how much to principal and the balance left afterwards.' },
      { q: `How much of my first payment is interest?`, a: `On a ${fmt.m0(300000)} loan at ${rate}% over ${years} years, ${fmt.m2(first.interest)} of the first ${fmt.m2(ex.payment)} payment is interest (${Math.round(first.interest / ex.payment * 100)}%).` },
      ...(ca ? [{ q: 'What is the maximum amortization in Canada?', a: 'Insured mortgages (less than 20% down) can be amortized over at most 25 years, or 30 years for first-time buyers and buyers of new builds since December 15, 2024. Uninsured mortgages are usually up to 30 years.' }]
        : [{ q: 'Does an extra payment reduce my monthly payment?', a: 'No. On a fixed-rate loan the payment stays the same; extra payments shorten the loan and cut the total interest.' }]),
    ],
    crumbs, group: region === 'us' ? 'money' : region,
  };
}

// ---------- affordability ----------
function usAffordPage() {
  const base = { debts: 500, ratePct: RATE, years: 30, taxPct: 0.9, insuranceYear: 1800, otherMonthly: 0, ratio: '28/36' };
  const rowsHtml = [50000, 75000, 100000, 125000, 150000, 200000].map((income) => {
    const a = affordFor('us', { ...base, income, debts: 0, down: income * 0.5 });
    const b = affordFor('us', { ...base, income, debts: 500, down: income * 0.5 });
    return tr([USD.m0(income), USD.m0(income * 0.5), USD.m0(a.price), USD.m0(b.price), USD.m0(a.payment)]);
  }).join('');
  const ex = affordFor('us', { ...base, income: 100000, down: 60000 });
  return {
    path: P.afford,
    title: 'How Much House Can I Afford? Home Affordability Calculator',
    h1: 'How Much House Can I Afford?',
    description: `Find the home price you can afford from your income, debts, down payment and today's ${RATE}% mortgage rate, using the 28/36 rule lenders use. With $100,000 income the answer is about ${USD.m0(ex.price)}.`,
    lead: 'Enter your income, monthly debts and down payment. The calculator finds the highest price whose full payment (with property tax, insurance and PMI) fits the limits lenders use.',
    calc: affordUsForm({ rate: RATE }),
    body: `<section><h2>How much house you can afford by income</h2>${table(['Income', 'Down payment', 'No other debts', 'With $500/month of debts', 'Payment (no debts)'], rowsHtml)}
<p class="note">28/36 rule, 30-year fixed at ${RATE}% (${MORTGAGE_RATES.source}, ${MORTGAGE_RATES.asOf}), 0.9% property tax, $1,800 a year of insurance, down payment of half a year's income.</p></section>
<section><h2>The 28/36 rule</h2><ul>
<li><b>28% front-end ratio:</b> your housing payment (principal, interest, property tax, insurance, PMI and HOA) should be no more than 28% of your gross monthly income.</li>
<li><b>36% back-end ratio:</b> housing plus all other debt payments should be no more than 36%. Many lenders go to 43%, and FHA loans to 31%/43% or higher with strong files.</li>
<li>The lower of the two limits decides your budget. That is why a car payment can lower the price you can afford by tens of thousands of dollars.</li></ul>
<p>Lenders also look at your credit score, savings left after closing, and job history. Being approved for a payment does not mean it is comfortable: check it against your take-home pay with the <a href="/paycheck-calculator/">paycheck calculator</a>.</p></section>
<section><h2>Ways to afford more house</h2><ul><li>Pay off a car loan or card balances to free up room in the 36% limit.</li><li>Save a 20% down payment to avoid PMI.</li><li>Shop rates: 0.5 points lower adds several percent to the price you can afford.</li><li>Look at states with low property tax; see the <a href="/mortgage-calculator/">mortgage calculator by state</a>.</li></ul></section>
${linkList('More home and money calculators', US_LINKS, P.afford)}`,
    faq: [
      { q: 'How much house can I afford on $100,000 a year?', a: `About ${USD.m0(ex.price)} with $60,000 down, $500 a month of other debts and a ${RATE}% rate, using the 28/36 rule. The full payment would be about ${USD.m0(ex.payment)} a month.` },
      { q: 'What percentage of my income should go to a mortgage?', a: 'The common guideline is no more than 28% of gross monthly income for the full housing payment, and no more than 36% for all debts including housing.' },
      { q: 'Does the down payment change how much I can afford?', a: 'Yes. It adds to the price directly, and with 20% or more down you avoid PMI, which leaves more of the budget for the loan.' },
    ],
    crumbs: [['How much house can I afford?', null]], group: 'money',
  };
}

function caAffordPage(links) {
  const rate = CA_MORTGAGE.rate;
  const base = { debts: 0, ratePct: rate, years: 25, taxPct: 1, otherMonthly: 150 };
  const rowsHtml = [60000, 80000, 100000, 120000, 150000, 200000].map((income) => {
    const a = affordFor('ca', { ...base, income, down: 50000 });
    const b = affordFor('ca', { ...base, income, down: 100000 });
    return tr([CAD.m0(income), CAD.m0(a.price), CAD.m0(b.price), CAD.m0(b.payment)]);
  }).join('');
  const ex = affordFor('ca', { ...base, income: 120000, debts: 400, down: 80000 });
  const testRate = Math.max(rate + 2, 5.25);
  return {
    path: P.caAfford, region: 'ca',
    title: 'Mortgage Affordability Calculator Canada – How Much House Can I Afford?',
    h1: 'Mortgage affordability calculator (Canada)',
    description: `How much house can you afford in Canada? Uses the GDS/TDS ratios, the ${testRate.toFixed(2)}% stress test, minimum down payment rules and CMHC insurance. A $120,000 household income buys about ${CAD.m0(ex.price)}.`,
    lead: 'Find the highest price you can qualify for with Canadian lender rules: debt service ratios, the mortgage stress test, the minimum down payment and CMHC insurance.',
    calc: affordCaForm({ rate }),
    body: `<section><h2>How much house you can afford by income</h2>${table(['Household income', '$50,000 down', '$100,000 down', 'Payment ($100,000 down)'], rowsHtml)}
<p class="note">No other debts, ${rate}% 5-year fixed (${esc(CA_MORTGAGE.rateSource)}), qualified at ${testRate.toFixed(2)}%, 25-year amortization, 1% property tax, $150 heating. CMHC premium added to the loan below 20% down.</p></section>
<section><h2>How Canadian lenders decide</h2><ol class="steps">
<li><b>Stress test:</b> you must qualify at the higher of your contract rate + 2% or 5.25%, even though you pay the real rate.</li>
<li><b>GDS ratio (39%):</b> mortgage payment, property tax, heating and half of condo fees must be under 39% of gross income.</li>
<li><b>TDS ratio (44%):</b> those housing costs plus all other debt payments must be under 44%.</li>
<li><b>Minimum down payment:</b> 5% of the first $500,000 and 10% of the rest; 20% for homes of $1.5 million or more.</li>
<li><b>CMHC insurance:</b> with less than 20% down, a premium of 2.8% to 4% of the loan is added to the mortgage.</li></ol></section>
${linkList('More Canadian calculators', links, P.caAfford)}`,
    faq: [
      { q: 'How much house can I afford on $120,000 a year in Canada?', a: `About ${CAD.m0(ex.price)} with $80,000 down and $400 a month of other debts, qualifying at the ${testRate.toFixed(2)}% stress-test rate. The real payment at ${rate}% would be about ${CAD.m0(ex.payment)} a month including property tax and heating.` },
      { q: 'What is the mortgage stress test?', a: `Federally regulated lenders check that you could still pay if rates rose: you qualify at the greater of your rate plus 2 points or 5.25%. At a ${rate}% rate, that is ${testRate.toFixed(2)}%.` },
      { q: 'What are GDS and TDS?', a: 'Gross debt service is housing costs as a share of gross income (limit 39%). Total debt service adds all other debts (limit 44%). These are the CMHC limits; many lenders use the same.' },
    ],
    crumbs: [['Canada', '/ca/paycheck-calculator/'], ['Mortgage affordability calculator', null]], group: 'ca',
  };
}

function auBorrowPage(links) {
  const rate = AU_MORTGAGE.rate;
  const rowsHtml = [80000, 100000, 120000, 150000, 200000, 250000].map((income) => {
    const a = affordFor('au', { income, debts: 0, down: 0, ratePct: rate, years: 30, share: 30 });
    const b = affordFor('au', { income, debts: 0, down: 0, ratePct: rate, years: 30, share: 35 });
    return tr([AUD.m0(income), AUD.m0(a.loan), AUD.m0(b.loan), AUD.m0(a.payment)]);
  }).join('');
  const ex = affordFor('au', { income: 150000, debts: 300, down: 100000, ratePct: rate, years: 30, share: 30 });
  return {
    path: P.auBorrow, region: 'au',
    title: 'Borrowing Power Calculator Australia – How Much Can I Borrow?',
    h1: 'Borrowing power calculator (Australia)',
    description: `How much can you borrow for a home loan in Australia? Includes the 3% APRA serviceability buffer. A $150,000 household income can borrow about ${AUD.m0(ex.loan)} at ${rate}%.`,
    lead: 'Estimate how much a bank may lend you, and the property price that means with your deposit. Banks test your repayments at your rate plus a 3% buffer.',
    calc: affordAuForm({ rate }),
    body: `<section><h2>How much you can borrow by income</h2>${table(['Household income', 'Borrow (30% of income)', 'Borrow (35% of income)', 'Repayment at ' + rate + '%'], rowsHtml)}
<p class="note">No other debts, 30-year loan, repayments tested at ${(rate + 3).toFixed(2)}% (${rate}% + 3% buffer). ${esc(AU_MORTGAGE.rateSource)}.</p></section>
<section><h2>How banks work out your borrowing power</h2><ul>
<li><b>Serviceability buffer:</b> APRA requires banks to check you could still pay if the rate were 3 points higher.</li>
<li><b>Living expenses:</b> banks use your declared spending or the Household Expenditure Measure (HEM), whichever is higher. This calculator uses a share of gross income as a simple stand-in.</li>
<li><b>Credit cards count by their limit,</b> not the balance: banks assume about 3% of the limit as a monthly repayment, so cancelling unused cards raises borrowing power.</li>
<li><b>Deposit:</b> under 20%, lenders mortgage insurance (LMI) is usually charged. Check <a href="/au/stamp-duty-calculator/">stamp duty</a> too, since it comes out of your savings.</li></ul></section>
${linkList('More Australian calculators', links, P.auBorrow)}`,
    faq: [
      { q: 'How much can I borrow on $150,000?', a: `About ${AUD.m0(ex.loan)} with $300 a month of other repayments, using 30% of gross income tested at ${(rate + 3).toFixed(2)}%. With a $100,000 deposit that buys a property of about ${AUD.m0(ex.price)} before stamp duty.` },
      { q: 'What is the 3% serviceability buffer?', a: 'Since 2021 APRA has told banks to assess new home loans at the loan rate plus at least 3 percentage points, so borrowers can cope with rate rises.' },
    ],
    crumbs: [['Australia', '/au/pay-calculator/'], ['Borrowing power calculator', null]], group: 'au',
  };
}

function ukAffordPage(links) {
  const rate = UK_MORTGAGE.rate;
  const rowsHtml = [30000, 45000, 60000, 80000, 100000, 120000].map((income) => tr([GBP.m0(income), ...[4, 4.5, 5].map((m) => GBP.m0(income * m)), GBP.m0(affordMultiple({ income, multiple: 4.5, ratePct: rate, years: 25 }).payment)])).join('');
  const ex = affordMultiple({ income: 60000, multiple: 4.5, deposit: 30000, ratePct: rate, years: 25 });
  return {
    path: P.ukAfford, region: 'uk',
    title: 'Mortgage Affordability Calculator UK – How Much Can I Borrow?',
    h1: 'Mortgage affordability calculator (UK)',
    description: `How much can you borrow for a mortgage in the UK? Most lenders offer 4 to 4.5 times income. On £60,000 that is about ${GBP.m0(ex.loan)}, or ${GBP.m0(ex.payment)} a month at ${rate}%.`,
    lead: 'See how much UK lenders may let you borrow based on your income, the home you could buy with your deposit, and what the monthly repayments would be.',
    calc: affordUkForm({ rate }),
    body: `<section><h2>How much you can borrow by income</h2>${table(['Income', '4× income', '4.5× income', '5× income', 'Repayment at 4.5×'], rowsHtml)}
<p class="note">Repayment mortgage over 25 years at ${rate}% (${esc(UK_MORTGAGE.rateSource)}).</p></section>
<section><h2>How UK lenders decide</h2><ul>
<li><b>Income multiple:</b> most lenders cap the loan at about 4.5 times household income. The Bank of England limits loans above 4.5 times to a small share of each lender's new mortgages, so 5 to 5.5 times is offered mainly to higher earners and some professions.</li>
<li><b>Affordability check:</b> lenders also look at your monthly spending, debts and childcare, and test whether you could still pay if rates rose.</li>
<li><b>Deposit:</b> 5% is the minimum for most lenders, but 10% to 15% or more gets much better rates. Budget for <a href="/uk/stamp-duty-calculator/">Stamp Duty</a> as well.</li></ul></section>
${linkList('More UK calculators', links, P.ukAfford)}`,
    faq: [
      { q: 'How much can I borrow on £60,000?', a: `About ${GBP.m0(ex.loan)} at 4.5 times income. With a £30,000 deposit that buys a home of about ${GBP.m0(ex.price)}, with repayments of ${GBP.m0(ex.payment)} a month over 25 years at ${rate}%.` },
      { q: 'Do lenders use joint income?', a: 'Yes. For a joint mortgage, lenders add both incomes and apply the multiple to the total, after looking at both applicants’ debts and spending.' },
    ],
    crumbs: [['United Kingdom', '/uk/take-home-pay-calculator/'], ['Mortgage affordability calculator', null]], group: 'uk',
  };
}

// ---------- sales tax ----------
const combined = (slug) => +(SALES_TAX[slug][0] + SALES_TAX[slug][1]).toFixed(3);
function salesRank() {
  const list = STATE_LIST.filter((s) => s.slug !== 'washington-dc').sort((a, b) => combined(b.slug) - combined(a.slug));
  return Object.fromEntries(list.map((s, i) => [s.slug, i + 1]));
}
/** What the state exempts: groceries, clothing and sales tax holidays. */
function salesExemptions(st) {
  if (combined(st.slug) <= 0) return '';
  if (st.slug === 'alaska') return '<section><h2>Groceries and clothing in Alaska</h2><p>With no state sales tax, there is no statewide exemption either. Each city or borough that charges a sales tax decides what is taxed, so rules differ from town to town.</p></section>';
  const holidays = HOLIDAYS[st.slug];
  const grocery = GROCERY[st.slug] || `Most groceries for home are exempt from ${st.name} sales tax. Prepared food, and in many states candy and soft drinks, is taxed.`;
  const clothing = CLOTHING[st.slug] || `${st.name} taxes clothing at the regular rate${holidays && holidays.some(([, what]) => /[Cc]lothing/.test(what)) ? ', except during its sales tax holiday' : ' all year'}.`;
  return `<section><h2>What is tax-free in ${esc(st.name)}?</h2><ul><li><b>Groceries.</b> ${esc(grocery)}</li><li><b>Clothing.</b> ${esc(clothing)}</li></ul>
${holidays ? `<h3>${esc(st.name)} sales tax holidays in ${HOLIDAYS_YEAR}</h3><p>What was tax-free on each date:</p><ul>${holidays.map(([d, w]) => `<li><b>${d}:</b> ${esc(w)}</li>`).join('')}</ul><p class="note">Price limits are per item. Dates change every year, so check the state revenue department before you shop. Source: Tax Foundation, Sales Tax Holidays by State, ${HOLIDAYS_YEAR}.</p>` : `<p>${esc(st.name)} did not hold a sales tax holiday in ${HOLIDAYS_YEAR}.</p>`}</section>`;
}
/** Average combined rate next door, and what the gap is worth. */
function salesNeighbors(st) {
  const mine = combined(st.slug);
  const list = NEIGHBORS[st.slug].map((slug) => ({ slug, name: STATE_LIST.find((x) => x.slug === slug).name, rate: combined(slug) })).sort((a, b) => a.rate - b.rate);
  const low = list[0], high = list[list.length - 1];
  const gap = (r) => Math.round((r - mine) * 1000) / 100;
  const line = low.rate < mine
    ? `${low.name} has the lowest average rate of the group: a $1,000 purchase there costs about ${USD.m2(-gap(low.rate))} less in tax than in ${st.name}.`
    : `${st.name} has the lowest average rate of the group. The same $1,000 purchase costs about ${USD.m2(gap(high.rate))} more in tax in ${high.name}.`;
  const border = !NO_BORDER.includes(st.slug);
  return `<section><h2>${esc(st.name)} sales tax vs. ${border ? 'neighboring' : 'Pacific'} states</h2><p>${esc(line)}</p>
${table(['State', 'Average combined rate', 'Tax on $1,000', `Compared with ${esc(st.name)}`], list.map((n) => tr([`<a href="${P.sales}${n.slug}/">${esc(n.name)}</a>`, pct(n.rate, 3), USD.m2(n.rate * 10), gap(n.rate) === 0 ? 'Same' : `${USD.m2(Math.abs(gap(n.rate)))} ${gap(n.rate) > 0 ? 'more' : 'less'}`])).join(''))}
${border && mine > 0 && low.rate < mine ? '<p class="note">Shopping across the border does not always avoid the tax: most states charge use tax on items you bring home, and cars are normally taxed where you register them.</p>' : ''}</section>`;
}
function salesStatePage(st, rank) {
  const [state, local, maxLocal] = SALES_TAX[st.slug];
  const rate = combined(st.slug);
  const none = rate <= 0;
  const amounts = [10, 50, 100, 500, 1000, 30000];
  const rowsHtml = amounts.map((a) => tr([USD.m2(a), USD.m2(salesTax({ amount: a, ratePct: rate }).tax), USD.m2(salesTax({ amount: a, ratePct: rate }).gross)])).join('');
  const t100 = salesTax({ amount: 100, ratePct: rate });
  const rankText = st.slug === 'washington-dc' ? '' : ` That is the ${rank === 1 ? 'highest' : `${rank}${['th', 'st', 'nd', 'rd'][((rank % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][rank % 100] || 'th'} highest`} combined rate of the 50 states.`;
  const localText = local > 0.005 ? `Cities and counties add an average of ${pct(local)} (up to ${pct(maxLocal, 4)}), for an average combined rate of <b>${pct(rate, 3)}</b>.` : 'There are no local sales taxes, so the rate is the same everywhere in the state.';
  const intro = none
    ? (local > 0 ? `${st.name} has no statewide sales tax, but many cities and boroughs charge their own: the average local rate is ${pct(local)} and the highest is ${pct(maxLocal)}.` : `${st.name} has no general sales tax at all, so you pay no sales tax on most purchases.`)
    : `The ${st.name} state sales tax rate is <b>${pct(state, 4)}</b>. ${localText}${rankText}`;
  return {
    path: `${P.sales}${st.slug}/`,
    title: fitTitle(`${st.name} Sales Tax Calculator 2026`, `${pct(rate, 3)} Avg Rate, Free`, `${pct(rate, 3)} Avg Rate`, 'Free'),
    h1: `${st.name} Sales Tax Calculator`,
    description: none && local <= 0 ? `${st.name} has no sales tax. Use the free calculator to add or remove sales tax for any other rate.` : fitDesc(`Free ${st.name} sales tax calculator: ${pct(state, 4)} state rate plus local taxes, ${pct(rate, 3)} combined on average. Tax on $100 is about ${USD.m2(t100.tax)}.`, 'Add or remove tax in one click.'),
    lead: `Add ${st.name} sales tax to a price, or find how much tax is included in a total. The rate is filled in with the state rate plus the average local rate.`,
    calc: salesTaxForm({ state: st.slug }),
    body: `<section><h2>${esc(st.name)} sales tax rate</h2><p>${intro}</p>
${table(['', 'Rate'], [tr(['State rate', pct(state, 4)]), tr(['Average local rate', pct(Math.max(0, local), 3)]), tr(['Average combined rate', `<b>${pct(rate, 3)}</b>`]), tr(['Highest local rate', pct(maxLocal, 4)])].join(''))}
<p class="note">Source: ${esc(SALES_TAX_SOURCE)}. Local rates are population-weighted averages; the rate at a store depends on its city and county.</p></section>
${none && local <= 0 ? '' : `<section><h2>Sales tax on common amounts in ${esc(st.name)}</h2>${table(['Price', 'Sales tax', 'Total'], rowsHtml)}<p class="note">At the average combined rate of ${pct(rate, 3)}.</p></section>`}
${salesExemptions(st)}
${salesNeighbors(st)}
${none && local <= 0 ? '' : `<section><h2>How to calculate sales tax</h2><p>Sales tax = price × rate. At ${pct(rate, 3)}, multiply the price by ${(rate / 100).toFixed(5).replace(/0+$/, '')}. To find the price before tax from a total, divide the total by ${(1 + rate / 100).toFixed(5).replace(/0+$/, '')}.</p></section>`}
<section><h2>More ${esc(st.name)} calculators</h2><ul class="link-grid"><li><a href="/paycheck-calculator/${st.slug}/">${esc(st.name)} paycheck calculator</a></li><li><a href="/mortgage-calculator/${st.slug}/">${esc(st.name)} mortgage calculator</a></li><li><a href="/auto-loan-calculator/">Auto loan calculator with sales tax</a></li><li><a href="${P.sales}">Sales tax by state</a></li></ul></section>`,
    faq: [
      { q: `What is the sales tax rate in ${st.name}?`, a: none ? (local > 0 ? `${st.name} has no state sales tax, but local governments charge an average of ${pct(local)}.` : `${st.name} does not have a general sales tax.`) : `The state rate is ${pct(state, 4)}. With local taxes the average combined rate is ${pct(rate, 3)}, and the highest local add-on is ${pct(maxLocal, 4)}.` },
      ...(none && local <= 0 ? [] : [{ q: `How much is the sales tax on $100 in ${st.name}?`, a: `About ${USD.m2(t100.tax)} at the average combined rate of ${pct(rate, 3)}, for a total of ${USD.m2(t100.gross)}.` }]),
    ],
    crumbs: [['Sales tax calculator', P.sales], [st.name, null]], group: 'state-sales',
  };
}
function salesHub(rank) {
  const sorted = [...STATE_LIST].sort((a, b) => combined(b.slug) - combined(a.slug));
  const rowsHtml = sorted.map((s) => tr([`<a href="${P.sales}${s.slug}/">${esc(s.name)}</a>`, pct(SALES_TAX[s.slug][0], 4), pct(Math.max(0, SALES_TAX[s.slug][1]), 3), `<b>${pct(combined(s.slug), 3)}</b>`])).join('');
  const top = sorted[0];
  return {
    path: P.sales,
    title: 'Sales Tax Calculator 2026 – Free, Rates for All 50 States',
    h1: 'Sales Tax Calculator',
    description: `Free sales tax calculator: add or remove sales tax in one click with 2026 rates for every U.S. state, from 0% in Oregon to ${pct(combined(top.slug), 3)} in ${top.name}.`,
    lead: 'Pick a state to fill in its average combined rate, or type your exact local rate. Works both ways: add tax to a price, or find the tax inside a total.',
    calc: salesTaxForm(),
    body: `<section><h2>Sales tax rates by state (2026)</h2>${table(['State', 'State rate', 'Avg. local rate', 'Combined'], rowsHtml)}
<p class="note">Source: ${esc(SALES_TAX_SOURCE)}. California, Utah and Virginia include mandatory statewide local taxes in the state rate.</p></section>
<section><h2>How sales tax works</h2><p>States set a base rate, and most let cities, counties and special districts add their own. The rate you pay depends on where you buy (or where an online order is delivered). Many states exempt or reduce tax on groceries and prescription drugs. Five states have no statewide sales tax: Alaska (local taxes only), Delaware, Montana, New Hampshire and Oregon.</p></section>
${linkList('More calculators', US_LINKS, P.sales)}`,
    faq: [
      { q: 'Which state has the highest sales tax?', a: `${top.name}, with an average combined state and local rate of ${pct(combined(top.slug), 3)}. California has the highest state-level rate at 7.25%.` },
      { q: 'How do I remove sales tax from a total?', a: 'Divide the total by 1 plus the tax rate. For example, $108.25 at 8.25% is $108.25 ÷ 1.0825 = $100 before tax, so the tax is $8.25.' },
    ],
    crumbs: [['Sales tax calculator', null]], group: 'money',
  };
}

// ---------- inflation ----------
const COUNTRY_CPI = {
  us: { fmt: USD, cur: 'usd', name: 'U.S.', src: `Bureau of Labor Statistics CPI-U (yearly averages; the latest year uses the months published to ${CPI_US_LATEST_MONTH})` },
  ca: { fmt: CAD, cur: 'cad', name: 'Canadian', src: 'Statistics Canada consumer price index via the World Bank (yearly averages)' },
  au: { fmt: AUD, cur: 'aud', name: 'Australian', src: 'Australian Bureau of Statistics CPI via the World Bank (yearly averages)' },
  uk: { fmt: GBP, cur: 'gbp', name: 'UK', src: 'Office for National Statistics CPI, series D7BT (yearly averages; 2026 is the average of January to November). Years before 1988 use the World Bank series' },
  ie: { fmt: EUR, cur: 'eur', name: 'Irish', src: 'Central Statistics Office CPI via the World Bank (yearly averages)' },
  nz: { fmt: NZD, cur: 'nzd', name: 'New Zealand', src: 'Stats NZ CPI via the World Bank (yearly averages)' },
};
export function inflationPage({ path, country, region, title, h1, crumbs, links, extra = '', faq = [] }) {
  const c = COUNTRY_CPI[country];
  const years = cpiYears(country);
  const last = years[years.length - 1];
  const fullLast = CPI_PARTIAL[country] ? last - 1 : last;
  const from = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2015, 2020].filter((y) => CPI[country][y]);
  const sums = [1, 10, 100, 1000];
  const sumRows = years.filter((y) => y >= 1950 && y % 5 === 0 && y < fullLast).map((y) => tr([y, ...sums.map((amount) => c.fmt.m2(inflation({ amount, from: y, to: last, country }).value))])).join('');
  const rowsHtml = from.map((y) => { const r = inflation({ amount: 100, from: y, to: last, country }); return tr([y, c.fmt.m2(r.value), `${r.change.toFixed(0)}%`, `${r.yearly.toFixed(1)}%`]); }).join('');
  const recent = years.filter((y) => y > fullLast - 10 && y <= fullLast).map((y) => tr([y, `${(CPI_RATES[country]?.[y] ?? (CPI[country][y] / CPI[country][y - 1] - 1) * 100).toFixed(1)}%`])).join('');
  const ex = inflation({ amount: 100, from: 2000, to: last, country });
  const ex70 = inflation({ amount: 10, from: 1970, to: last, country });
  return {
    path, region, title, h1,
    description: `Free ${c.name} inflation calculator: see what money from any year since ${years[0]} is worth today. ${c.fmt.m0(100)} in 2000 has the same buying power as ${c.fmt.m2(ex.value)} in ${last}.`,
    lead: `Compare the value of money between any two years from ${years[0]} to ${last}, using official consumer price index data.`,
    calc: inflationForm({ country, cur: c.cur, from: 2000 }),
    body: `<section><h2>What ${c.fmt.m0(100)} from the past is worth in ${last}</h2>${table(['Year', `Value in ${last}`, 'Total inflation', 'Average per year'], rowsHtml)}</section>
<section><h2>Old money in ${last} money: ${sums.map((n) => c.fmt.m0(n)).join(', ')}</h2>${table(['Year', ...sums.map((n) => `${c.fmt.m0(n)} then`)], sumRows)}<p class="note">Multiply for other amounts: for ${c.fmt.m0(5000)}, take five times the ${c.fmt.m0(1000)} column. The calculator covers every year from ${years[0]}.</p></section>
<section><h2>Inflation rate by year</h2>${table(['Year', 'Inflation (yearly average CPI)'], recent)}<p class="note">Source: ${esc(c.src)}.</p></section>
${extra}
<section><h2>How the inflation calculator works</h2><p>Value today = amount × CPI in the later year ÷ CPI in the earlier year. The consumer price index tracks the price of a typical basket of goods and services, so the result is what you would need to buy the same things. Your own inflation can differ if you spend more on rent, food or energy than the average household.</p></section>
${linkList('More calculators', links, path)}`,
    faq: [
      { q: `How much is ${c.fmt.m0(100)} from 2000 worth today?`, a: `About ${c.fmt.m2(ex.value)} in ${last}, based on the yearly average consumer price index. Prices rose ${ex.change.toFixed(0)}% in total, or ${ex.yearly.toFixed(1)}% a year on average.` },
      { q: `How much is ${c.fmt.m0(10)} from 1970 worth today?`, a: `About ${c.fmt.m2(ex70.value)} in ${last}. Something that cost ${c.fmt.m0(10)} in 1970 would cost about that much now if its price followed average inflation.` },
      ...faq,
    ],
    crumbs, group: region === 'us' ? 'money' : region,
  };
}

// ---------- refinance, payoff, DTI ----------
function refiPage() {
  const ex = refinance({ balance: 300000, currentRatePct: 7.5, remainingYears: 27, newRatePct: 6.25, newYears: 30, closingCosts: 6000 });
  const ex15 = refinance({ balance: 300000, currentRatePct: 7.5, remainingYears: 27, newRatePct: 5.6, newYears: 15, closingCosts: 6000 });
  const rowsHtml = [0.5, 0.75, 1, 1.5, 2].map((drop) => { const r = refinance({ balance: 300000, currentRatePct: 7.5, remainingYears: 27, newRatePct: 7.5 - drop, newYears: 27, closingCosts: 6000 }); return tr([`${drop} points`, USD.m2(r.monthlySavings), r.breakEven ? yrs(r.breakEven) : '-', USD.m0(r.lifetimeSavings)]); }).join('');
  return {
    path: P.refi,
    title: 'Refinance Calculator – Should I Refinance My Mortgage?',
    h1: 'Mortgage Refinance Calculator',
    description: `See your new payment, monthly savings and break-even point after closing costs. Refinancing $300,000 from 7.5% to 6.25% saves about ${USD.m0(ex.monthlySavings)} a month and pays back $6,000 of costs in ${ex.breakEven} months.`,
    lead: 'Compare your current mortgage with a new one: the monthly savings, how long it takes to earn back the closing costs, and the interest you save over the life of the loan.',
    calc: refinanceForm(),
    body: `<section><h2>Is refinancing worth it?</h2><p>Refinancing makes sense when you will keep the home longer than the break-even time: closing costs ÷ monthly savings. With $6,000 of costs and ${USD.m0(ex.monthlySavings)} of savings a month, that is ${ex.breakEven} months.</p>
${table(['Rate drop', 'Monthly savings', 'Break-even', 'Lifetime interest saved'], rowsHtml)}
<p class="note">$300,000 balance at 7.5% with 27 years left, refinanced into a 27-year loan (same payoff date) with $6,000 of closing costs.</p></section>
<section><h2>Watch the term</h2><p>Resetting to a new 30-year loan lowers the payment the most but adds years of interest. In the default example, the payment drops by ${USD.m0(ex.monthlySavings)} and you still save ${USD.m0(ex.lifetimeSavings)} in total. A 15-year refinance at 5.6% raises the payment by ${USD.m0(-ex15.monthlySavings)} but saves ${USD.m0(ex15.lifetimeSavings)} of interest.</p>
<p>Current 30-year rates average ${RATE}% (${MORTGAGE_RATES.source}, ${MORTGAGE_RATES.asOf}).</p></section>
${linkList('More mortgage calculators', US_LINKS, P.refi)}`,
    faq: [
      { q: 'How much does it cost to refinance?', a: 'Closing costs are usually 2% to 5% of the loan: appraisal, title, lender fees and any points. You can pay them up front or add them to the new loan.' },
      { q: 'How much does the rate need to drop to refinance?', a: 'A common rule of thumb is at least 0.5 to 1 percentage point, but what matters is the break-even time compared with how long you will keep the loan.' },
    ],
    crumbs: [['Refinance calculator', null]], group: 'money',
  };
}
function payoffPage() {
  const rowsHtml = [100, 200, 300, 500, 1000].map((x) => { const r = extraPayment({ principal: 320000, ratePct: RATE, years: 30, extraMonthly: x }); return tr([USD.m0(x), yrs(r.months), yrs(r.monthsSaved), USD.m0(r.interestSaved)]); }).join('');
  const ex = extraPayment({ principal: 320000, ratePct: RATE, years: 30, extraMonthly: 200 });
  const once = extraPayment({ principal: 320000, ratePct: RATE, years: 30, extraYearly: ex.payment });
  return {
    path: P.payoff,
    title: 'Mortgage Payoff Calculator – Extra Payment Savings',
    h1: 'Mortgage Payoff Calculator',
    description: `See how extra mortgage payments cut your interest and payoff date. On a $320,000 loan at ${RATE}%, $200 extra a month saves ${USD.m0(ex.interestSaved)} and ${yrs(ex.monthsSaved)}.`,
    lead: 'Add an extra amount each month, once a year or as a lump sum, and see how much sooner you will own your home and how much interest you will save.',
    calc: extraPaymentForm(),
    body: `<section><h2>What extra payments save</h2>${table(['Extra per month', 'Paid off in', 'Time saved', 'Interest saved'], rowsHtml)}
<p class="note">$320,000, 30-year fixed at ${RATE}%, regular payment ${USD.m2(ex.payment)}.</p></section>
<section><h2>Ways to pay off a mortgage early</h2><ul>
<li><b>One extra payment a year</b> (or half a payment every two weeks) pays off this loan ${yrs(once.monthsSaved)} early and saves ${USD.m0(once.interestSaved)}.</li>
<li><b>Round up</b> your payment to the next $100.</li>
<li><b>Put windfalls on the principal:</b> tax refunds, bonuses or raises.</li>
<li>Tell your servicer the extra amount is for <b>principal only</b>, and check there is no prepayment penalty.</li></ul>
<p>Paying early is a guaranteed return equal to your mortgage rate. If your rate is low, investing the extra money or paying off higher-interest debt first may be better.</p></section>
${linkList('More mortgage calculators', US_LINKS, P.payoff)}`,
    faq: [
      { q: 'How much does $200 extra a month save on a mortgage?', a: `On a $320,000 loan at ${RATE}% over 30 years, about ${USD.m0(ex.interestSaved)} of interest, and the loan is paid off ${yrs(ex.monthsSaved)} sooner.` },
      { q: 'Is it better to pay extra monthly or once a year?', a: 'Monthly is slightly better because the balance falls sooner, but the difference is small. What matters most is the total extra you pay.' },
    ],
    crumbs: [['Mortgage payoff calculator', null]], group: 'money',
  };
}
function dtiPage() {
  const ex = dti({ income: 75000, housing: 1600, car: 450, student: 250, cards: 100 });
  const rowsHtml = [40000, 60000, 80000, 100000, 150000].map((inc) => tr([USD.m0(inc), USD.m0(inc / 12), USD.m0(inc / 12 * 0.36), USD.m0(inc / 12 * 0.43), USD.m0(inc / 12 * 0.5)])).join('');
  return {
    path: P.dti,
    title: 'Debt-to-Income Ratio Calculator – What Is My DTI?',
    h1: 'Debt-to-Income Ratio Calculator',
    description: 'Calculate your debt-to-income ratio (DTI) the way mortgage lenders do, with both the front-end (housing) and back-end (all debts) ratios, and see how much room you have.',
    lead: 'Add up your monthly debt payments and compare them with your gross income. Lenders use this ratio to decide how much you can borrow.',
    calc: dtiForm(),
    body: `<section><h2>What is a good debt-to-income ratio?</h2><ul>
<li><b>36% or less:</b> good. Most lenders are comfortable, and you have room for savings.</li>
<li><b>37% to 43%:</b> acceptable for most mortgages. 43% is the usual maximum for a qualified mortgage.</li>
<li><b>44% to 50%:</b> high. FHA and some other programs may still approve you with strong credit or savings.</li>
<li><b>Over 50%:</b> most lenders will decline new credit.</li></ul>
<p>The <b>front-end ratio</b> counts only housing (rent or mortgage, property tax, insurance, HOA); lenders like it under 28% to 31%.</p></section>
<section><h2>Maximum monthly debts by income</h2>${table(['Income', 'Gross per month', 'At 36%', 'At 43%', 'At 50%'], rowsHtml)}</section>
<section><h2>What counts as debt</h2><p>Count minimum required payments: mortgage or rent, car loans, student loans, minimum credit card payments, personal loans, child support and alimony. Do not count utilities, phone, insurance (other than in your mortgage payment), groceries or other living costs. Use income before tax.</p></section>
${linkList('More calculators', US_LINKS, P.dti)}`,
    faq: [
      { q: 'How do I calculate my debt-to-income ratio?', a: `Divide your total monthly debt payments by your gross monthly income and multiply by 100. For example, $2,400 of debts on a $75,000 salary ($6,250 a month) is a DTI of ${ex.back.toFixed(1)}%.` },
      { q: 'What DTI do I need for a mortgage?', a: 'Usually 43% or less, including the new mortgage payment. Conventional loans can go to 45% to 50% with strong credit, and FHA loans also allow higher ratios in some cases.' },
    ],
    crumbs: [['Debt-to-income ratio calculator', null]], group: 'money',
  };
}

// ---------- credit card interest ----------
export function cardPage({ path, region, cur, fmt, apr, title, h1, crumbs, links, extra = '', faq = [], aprNote }) {
  const rowsHtml = [500, 1000, 2500, 5000, 10000].map((b) => { const r = cardInterest({ balance: b, aprPct: apr }); return tr([fmt.m0(b), fmt.m2(r.thisMonth), fmt.m0(r.perYear), r.never ? '-' : yrs(r.months), r.never ? '-' : fmt.m0(r.totalInterest)]); }).join('');
  const aprRows = [15, 20, 25, 30].map((a) => tr([`${a}%`, fmt.m2(cardInterest({ balance: 3000, aprPct: a }).thisMonth), fmt.m0(3000 * a / 100)])).join('');
  const ex = cardInterest({ balance: 3000, aprPct: apr });
  return {
    path, region, title, h1,
    description: `Work out how much interest your credit card charges each month from your balance and APR, and how long the minimum payment takes. ${fmt.m0(3000)} at ${apr}% costs about ${fmt.m2(ex.thisMonth)} in interest a month.`,
    lead: 'Enter your balance and APR to see this month’s interest, the daily rate and what paying only the minimum really costs.',
    calc: cardInterestForm({ cur, apr }),
    body: `<section><h2>Interest by balance at ${apr}% APR</h2>${table(['Balance', 'Interest per month', 'Interest per year', 'Payoff with minimum payments', 'Total interest'], rowsHtml)}
<p class="note">${aprNote} Minimum payment: 1% of the balance plus interest, at least ${fmt.m0(25)}. No new purchases.</p></section>
<section><h2>How credit card interest is calculated</h2><ol class="steps">
<li><b>Daily rate</b> = APR ÷ 365. At ${apr}% that is ${(apr / 365).toFixed(4)}% a day.</li>
<li><b>Average daily balance:</b> the balance at the end of each day in the billing cycle, averaged.</li>
<li><b>Interest</b> = average daily balance × daily rate × days in the cycle.</li></ol>
<p>If you pay the full statement balance by the due date, most cards charge no interest on purchases (the grace period). Cash advances usually start charging interest straight away.</p>
${table(['APR', 'Monthly interest on ' + fmt.m0(3000), 'Yearly interest'], aprRows)}</section>
${extra}
${linkList('More calculators', links, path)}`,
    faq: [
      { q: `How much interest will I pay on ${fmt.m0(3000)}?`, a: `At ${apr}% APR, about ${fmt.m2(ex.thisMonth)} for a 30-day month. Paying only the minimum, it takes ${yrs(ex.months)} to clear and costs ${fmt.m0(ex.totalInterest)} in interest.` },
      { q: 'How can I avoid credit card interest?', a: 'Pay the full statement balance every month by the due date. If you carry a balance, pay as much over the minimum as you can, or move it to a 0% balance transfer card and clear it before the offer ends.' },
      ...faq,
    ],
    crumbs, group: region === 'us' ? 'money' : region,
  };
}

export function buildToolPages() {
  const CA_L = [['Canada paycheck calculator', '/ca/paycheck-calculator/'], ['Canada mortgage calculator', '/ca/mortgage-calculator/'], ['Mortgage affordability', P.caAfford], ['Amortization calculator', P.caAmort], ['Inflation calculator', P.caInflation], ['Credit card interest', P.caCard], ['TFSA calculator', '/ca/tfsa-calculator/'], ['GST/HST calculator', '/ca/sales-tax-calculator/']];
  const AU_L = [['Australian pay calculator', '/au/pay-calculator/'], ['Mortgage calculator', '/au/mortgage-calculator/'], ['Borrowing power', P.auBorrow], ['Stamp duty calculator', '/au/stamp-duty-calculator/'], ['Inflation calculator', P.auInflation], ['Credit card interest', P.auCard], ['Super calculator', '/au/super-calculator/']];
  const UK_L = [['UK take-home pay', '/uk/take-home-pay-calculator/'], ['UK mortgage calculator', '/uk/mortgage-calculator/'], ['Mortgage affordability', P.ukAfford], ['Stamp Duty calculator', '/uk/stamp-duty-calculator/'], ['Inflation calculator', P.ukInflation], ['Credit card interest', P.ukCard], ['Pension calculator', '/uk/pension-calculator/']];
  const rank = salesRank();
  const us = [
    amortPage({ path: P.amort, cur: 'usd', fmt: USD, rate: RATE, semi: false, crumbs: [['Amortization calculator', null]], region: 'us', links: US_LINKS }),
    usAffordPage(), salesHub(rank), ...STATE_LIST.map((s) => salesStatePage(s, rank[s.slug])),
    inflationPage({ path: P.inflation, country: 'us', region: 'us', title: 'Inflation Calculator – Value of the U.S. Dollar Since 1913', h1: 'Inflation Calculator', crumbs: [['Inflation calculator', null]], links: US_LINKS,
      faq: [{ q: 'What was the inflation rate in 2025?', a: `Average consumer prices in 2025 were ${((CPI.us[2025] / CPI.us[2024] - 1) * 100).toFixed(1)}% higher than in 2024 (CPI-U yearly average).` }] }),
    refiPage(), payoffPage(), dtiPage(),
    cardPage({ path: P.card, region: 'us', cur: 'usd', fmt: USD, apr: 22, title: 'Credit Card Interest Calculator – Monthly Interest & Payoff', h1: 'Credit Card Interest Calculator', crumbs: [['Credit card interest calculator', null]], links: US_LINKS, aprNote: 'U.S. credit card APRs average a little over 20% (Federal Reserve).' }),
  ].map((p) => ({ region: 'us', ...p }));
  return {
    us,
    ca: [
      amortPage({ path: P.caAmort, cur: 'cad', fmt: CAD, rate: CA_MORTGAGE.rate, semi: true, crumbs: [['Canada', '/ca/paycheck-calculator/'], ['Amortization calculator', null]], region: 'ca', links: CA_L }),
      caAffordPage(CA_L),
      inflationPage({ path: P.caInflation, country: 'ca', region: 'ca', title: 'Inflation Calculator Canada – Value of the Canadian Dollar', h1: 'Inflation calculator (Canada)', crumbs: [['Canada', '/ca/paycheck-calculator/'], ['Inflation calculator', null]], links: CA_L,
        extra: '<section><h2>Inflation in Canada</h2><p>The Bank of Canada aims to keep inflation at 2%, the middle of a 1% to 3% target range. Many benefits, tax brackets and the TFSA limit are indexed to CPI each year.</p></section>' }),
      cardPage({ path: P.caCard, region: 'ca', cur: 'cad', fmt: CAD, apr: 20.99, title: 'Credit Card Interest Calculator Canada', h1: 'Credit card interest calculator (Canada)', crumbs: [['Canada', '/ca/paycheck-calculator/'], ['Credit card interest calculator', null]], links: CA_L, aprNote: 'Most Canadian credit cards charge 19.99% to 20.99% on purchases.',
        faq: [{ q: 'What is the minimum payment on a Canadian credit card?', a: 'It varies by issuer, often a few percent of the balance or interest plus a small share of the balance, with a minimum of about $10. Check your statement for the exact formula; this calculator uses 1% plus interest.' }] }),
    ],
    au: [
      auBorrowPage(AU_L),
      inflationPage({ path: P.auInflation, country: 'au', region: 'au', title: 'Inflation Calculator Australia – Value of the Australian Dollar', h1: 'Inflation calculator (Australia)', crumbs: [['Australia', '/au/pay-calculator/'], ['Inflation calculator', null]], links: AU_L,
        extra: '<section><h2>Inflation in Australia</h2><p>The Reserve Bank of Australia targets inflation of 2% to 3% on average. The Age Pension and many payments are indexed to CPI twice a year.</p></section>' }),
      cardPage({ path: P.auCard, region: 'au', cur: 'aud', fmt: AUD, apr: 20.99, title: 'Credit Card Interest Calculator Australia', h1: 'Credit card interest calculator (Australia)', crumbs: [['Australia', '/au/pay-calculator/'], ['Credit card interest calculator', null]], links: AU_L, aprNote: 'Standard Australian credit cards charge about 20% on purchases.' }),
    ],
    uk: [
      ukAffordPage(UK_L),
      inflationPage({ path: P.ukInflation, country: 'uk', region: 'uk', title: 'Inflation Calculator UK – Value of the Pound Over Time', h1: 'Inflation calculator (UK)', crumbs: [['United Kingdom', '/uk/take-home-pay-calculator/'], ['Inflation calculator', null]], links: UK_L,
        extra: '<section><h2>Inflation in the UK</h2><p>The Bank of England has a 2% CPI inflation target. Older contracts and student loans may use RPI instead, which usually runs higher than CPI.</p><p>CPI rose 3.6% in the 12 months to November 2026. The biggest recent jump was 2022, when prices rose 9.1% on average. Before February 1971 the pound was divided into 20 shillings and 240 pence: enter 10 shillings as £0.50 and one shilling as £0.05.</p></section>' }),
      cardPage({ path: P.ukCard, region: 'uk', cur: 'gbp', fmt: GBP, apr: 24.9, title: 'Credit Card Interest Calculator UK', h1: 'Credit card interest calculator (UK)', crumbs: [['United Kingdom', '/uk/take-home-pay-calculator/'], ['Credit card interest calculator', null]], links: UK_L, aprNote: 'Many UK credit cards have a representative APR around 25%.' }),
    ],
  };
}

export const TOOL_LINKS = [['How much house can I afford?', P.afford], ['Amortization calculator', P.amort], ['Refinance calculator', P.refi], ['Mortgage payoff calculator', P.payoff], ['Debt-to-income ratio', P.dti], ['Credit card interest', P.card], ['Sales tax calculator', P.sales], ['Inflation calculator', P.inflation]];
