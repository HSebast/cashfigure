// Canada mortgage pages (/ca/mortgage-calculator/): hub with a province picker and one page per province/territory.
import { PROVINCES, PROVINCE_LIST } from '../data/canada.js';
import { CA_MORTGAGE, TRANSFER_TAX } from '../data/canada-housing.js';
import { canadaMortgage, landTransferTax, minimumDown, CA_PAYMENT_FREQUENCIES } from '../canada-mortgage.js';
import { calculateCanadaPaycheck } from '../canada.js';
import { select, num } from '../forms.js';
import { CA_BASE } from './canada.js';

export const CA_MORTGAGE_BASE = '/ca/mortgage-calculator/';
const cad0 = (n) => '$' + Math.round(n).toLocaleString('en-CA');
const pct = (n) => (n * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RATE = CA_MORTGAGE.rate;
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;

export function canadaMortgageForm({ province = null } = {}) {
  const p = province ? PROVINCES[province] : null;
  const provField = p
    ? `<input type="hidden" name="province" value="${p.slug}">`
    : select('province', 'Province or territory', Object.fromEntries(PROVINCE_LIST.map((x) => [x.slug, x.name])), 'ontario');
  const torontoField = !p || p.slug === 'ontario'
    ? `<label class="check" data-toronto><input type="checkbox" name="toronto"> The home is in the City of Toronto (adds the municipal land transfer tax)</label>`
    : '';
  return `<form class="calc" data-calc="ca-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Home price', 600000, { prefix: '$', step: '1000' })}
    ${num('downPct', 'Down payment', 20, { suffix: '%', step: '1', help: 'Minimum 5% on the first $500,000 and 10% on the rest.' })}
    ${num('ratePct', 'Interest rate', RATE, { suffix: '%', step: '0.01', help: `5-year fixed, ${CA_MORTGAGE.rateSource}.` })}
    ${select('years', 'Amortization', { 25: '25 years', 30: '30 years', 20: '20 years', 15: '15 years' }, 25)}
    ${select('frequency', 'Payment frequency', Object.fromEntries(Object.entries(CA_PAYMENT_FREQUENCIES).map(([k, v]) => [k, v.label])), 'monthly')}
    ${provField}
  </div>
  <label class="check"><input type="checkbox" name="firstTime"> First-time home buyer (land transfer tax rebates)</label>
  ${torontoField}
  <details class="more">
    <summary>Property tax &amp; condo fees</summary>
    <div class="grid">
      ${num('propertyTaxYear', 'Property tax per year', 0, { prefix: '$', step: '100', help: 'Check your city’s rate; adds to the monthly total.' })}
      ${num('condoMonthly', 'Condo fees per month', 0, { prefix: '$', step: '10' })}
    </div>
  </details>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Mortgage payment <span data-out="freqLabel">per month</span></span><strong data-out="payment">$0</strong><span class="sub">Mortgage <span data-out="loan"></span> · <span data-out="years"></span> amortization</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Down payment</td><td data-out="down"></td></tr>
    <tr data-row="premium"><td>Mortgage default insurance (CMHC), added to the loan</td><td data-out="premium"></td></tr>
    <tr><td data-out="lttLabel">Land transfer tax</td><td data-out="ltt"></td></tr>
    <tr data-row="premiumTax"><td>Sales tax on the insurance premium (paid at closing)</td><td data-out="premiumTax"></td></tr>
    <tr class="net"><td>Cash needed at closing (before legal fees)</td><td data-out="cash"></td></tr>
    <tr data-row="monthlyTotal"><td>Monthly cost with property tax and condo fees</td><td data-out="monthlyTotal"></td></tr>
  </tbody></table>
  <p class="meta">Total interest over the amortization: <b data-out="totalInterest"></b><span data-out="lttNote"></span></p>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

function paymentRows(slug, prices) {
  return prices.map((price) => {
    const minPct = Math.ceil((minimumDown(price) / price) * 1000) / 10;
    const a = canadaMortgage({ province: slug, price, downPct: 20 });
    const b = canadaMortgage({ province: slug, price, downPct: minPct });
    return `<tr><td>${cad0(price)}</td><td>${cad0(a.payment)}</td><td>${minPct}% (${cad0(b.down)})</td><td>${cad0(b.premium)}</td><td>${cad0(b.payment)}</td></tr>`;
  }).join('');
}

function lttRows(slug, prices) {
  const t = TRANSFER_TAX[slug];
  return prices.map((price) => {
    const l = landTransferTax({ province: slug, price });
    const ft = landTransferTax({ province: slug, price, firstTime: true });
    const tor = t.toronto ? landTransferTax({ province: slug, price, toronto: true }) : null;
    return `<tr><td>${cad0(price)}</td><td>${cad0(l.total)}</td>${t.firstTime ? `<td>${cad0(ft.total)}</td>` : ''}${tor ? `<td>${cad0(tor.total)}</td>` : ''}</tr>`;
  }).join('');
}

function affordRows(slug, year) {
  return [60000, 80000, 100000, 150000].map((salary) => {
    // Stress test: payment at the higher of 5.25% and the contract rate + 2%, kept within 32% of gross income.
    const qual = Math.max(5.25, RATE + 2);
    const budget = (salary / 12) * 0.32;
    let lo = 0, hi = 3000000;
    for (let k = 0; k < 50; k++) {
      const mid = (lo + hi) / 2;
      const m = canadaMortgage({ province: slug, price: mid, downPct: 20, ratePct: qual });
      if (m.payment > budget) hi = mid; else lo = mid;
    }
    const take = calculateCanadaPaycheck({ year, province: slug, frequency: 'monthly', mode: 'salary', salary }).perCheck.net;
    return `<tr><td>${cad0(salary)}</td><td>${cad0(take)}</td><td>${cad0(budget)}</td><td><b>${cad0(Math.floor(lo / 1000) * 1000)}</b></td></tr>`;
  }).join('');
}

const PRICES = [300000, 400000, 500000, 600000, 750000, 1000000];

const provLinks = () => `<ul class="link-grid">${PROVINCE_LIST.map((p) => `<li><a href="${CA_MORTGAGE_BASE}${p.slug}/">${esc(p.name)} mortgage calculator</a></li>`).join('')}</ul>`;

const commonFaq = [
  { q: 'How much down payment do I need in Canada?', a: 'At least 5% of the first $500,000 of the price and 10% of the part between $500,000 and $1.5 million. Homes of $1.5 million or more need 20% down. With less than 20% down you must buy mortgage default insurance (CMHC or a private insurer), which is added to your mortgage.' },
  { q: 'How much is CMHC insurance?', a: 'The premium is a percentage of the mortgage: 4.00% with 5% to 9.99% down, 3.10% with 10% to 14.99% down and 2.80% with 15% to 19.99% down. An insured 30-year amortization, available to first-time buyers and buyers of new builds, adds 0.20%. In Ontario, Quebec and Saskatchewan, provincial sales tax on the premium is due in cash at closing.' },
  { q: 'Why are Canadian mortgage payments calculated differently?', a: 'By law, fixed-rate mortgages in Canada compound interest twice a year, not monthly. The monthly rate is therefore a little lower than the posted rate divided by 12. This calculator uses that method, so its payments match what Canadian lenders quote.' },
];

function provincePage(p, year) {
  const t = TRANSFER_TAX[p.slug];
  const ex = canadaMortgage({ province: p.slug, price: 500000, downPct: 20 });
  const ex5 = canadaMortgage({ province: p.slug, price: 500000, downPct: 5 });
  const ltt500 = landTransferTax({ province: p.slug, price: 500000 });
  const ltt500ft = landTransferTax({ province: p.slug, price: 500000, firstTime: true });
  const lttHead = ['Home price', t.type === 'brackets' || t.type === 'flat' ? 'Transfer tax' : 'Fee', ...(t.firstTime ? ['First-time buyer'] : []), ...(t.toronto ? ['In Toronto (both taxes)'] : [])];
  const faq = [
    {
      q: `How much is land transfer tax in ${p.name}?`,
      a: t.type === 'none'
        ? t.note
        : `On a $500,000 home in ${p.name} the ${t.name.replace(/^./, (c) => c.toLowerCase())} is about ${cad0(ltt500.total)}${t.firstTime ? `, or ${cad0(ltt500ft.total)} for an eligible first-time buyer` : ''}. ${t.note}`,
    },
    {
      q: `What is the mortgage payment on a $500,000 house in ${p.name}?`,
      a: `With 20% down (${cad0(ex.down)}), a 25-year amortization and a ${RATE}% five-year fixed rate, the payment is about ${cad0(ex.payment)} a month. With the minimum 5% down, CMHC insurance of ${cad0(ex5.premium)} is added to the loan and the payment rises to about ${cad0(ex5.payment)}.`,
    },
    ...commonFaq,
  ];
  const body = `
<section><h2>Land transfer tax in ${esc(p.name)}</h2><p>${esc(t.note)}</p>
${t.type === 'none' ? '' : `${table(lttHead, lttRows(p.slug, PRICES))}<p class="note">Rules in force for ${year}. Legal fees, title insurance and adjustments are extra.</p>`}</section>
<section><h2>Mortgage payments in ${esc(p.name)}</h2>
${table(['Home price', 'Monthly, 20% down', 'Minimum down', 'CMHC premium', 'Monthly, minimum down'], paymentRows(p.slug, PRICES))}
<p class="note">25-year amortization, ${RATE}% five-year fixed (${esc(CA_MORTGAGE.rateSource)}), interest compounded semi-annually. Insurance premium added to the mortgage. Excludes property tax and condo fees.</p></section>
<section><h2>How much house can you afford in ${esc(p.name)}?</h2>
${table(['Salary', `Take-home / month in ${esc(p.name)}`, 'Mortgage budget (32% of gross)', 'Home price, 20% down'], affordRows(p.slug, year))}
<p class="note">Lenders test your payment at the higher of 5.25% and your rate plus 2% (the federal stress test) and usually keep housing costs under about 32% to 39% of gross income. ${year} take-home pay from the <a href="${CA_BASE}${p.slug}/">${esc(p.name)} paycheck calculator</a>. Property tax, heating and other debts lower the amount.</p></section>
<section><h2>Other provinces and territories</h2>${provLinks()}</section>`;
  return {
    path: `${CA_MORTGAGE_BASE}${p.slug}/`,
    title: `${p.name} Mortgage Calculator ${year} – Payment, CMHC & Land Transfer Tax`,
    h1: `${p.name} Mortgage Calculator`,
    description: `Free ${p.name} mortgage calculator. See your payment, CMHC insurance, ${t.type === 'none' ? 'closing costs' : 'land transfer tax'} and cash needed at closing. A $500,000 home with 20% down costs about ${cad0(ex.payment)} a month.`,
    lead: `Work out your ${p.name} mortgage payment with Canadian semi-annual compounding, plus CMHC insurance, ${t.type === 'none' ? 'closing costs' : esc(t.name)} and the cash you need at closing.`,
    calc: canadaMortgageForm({ province: p.slug }),
    body, faq,
    crumbs: [['Canada', CA_BASE], ['Mortgage calculator', CA_MORTGAGE_BASE], [p.name, null]],
  };
}

export function buildCanadaMortgagePages(year) {
  const cmp = PROVINCE_LIST.map((p) => ({ p, l: landTransferTax({ province: p.slug, price: 500000 }), m: canadaMortgage({ province: p.slug, price: 500000, downPct: 20 }) }))
    .sort((a, b) => b.l.total - a.l.total);
  const hub = {
    path: CA_MORTGAGE_BASE,
    title: `Canada Mortgage Calculator ${year} – Payment, CMHC & Land Transfer Tax`,
    h1: 'Canada Mortgage Calculator',
    description: 'Free Canadian mortgage calculator with semi-annual compounding, CMHC insurance, land transfer tax by province and the cash you need at closing.',
    lead: 'Pick your province or territory to see your mortgage payment, CMHC insurance, land transfer tax and the cash you need at closing.',
    calc: canadaMortgageForm(),
    body: `<section><h2>Mortgage calculators by province and territory</h2>${provLinks()}</section>
<section><h2>Land transfer tax on a $500,000 home</h2>
${table(['Province or territory', 'Transfer tax or fee', 'Monthly payment, 20% down'], cmp.map(({ p, l, m }) => `<tr><td><a href="${CA_MORTGAGE_BASE}${p.slug}/">${esc(p.name)}</a></td><td>${l.hasTax ? cad0(l.total) : 'Small fee'}</td><td>${cad0(m.payment)}</td></tr>`).join(''))}
<p class="note">Buyer who is not a first-time buyer. Ontario without the Toronto municipal tax; Nova Scotia at the Halifax rate. 25-year amortization at ${RATE}%.</p></section>`,
    faq: commonFaq,
    crumbs: [['Canada', CA_BASE], ['Mortgage calculator', null]],
  };
  return [hub, ...PROVINCE_LIST.map((p) => provincePage(p, year))].map((pg) => ({ ...pg, region: 'ca', group: 'ca' }));
}

export function canadaMortgageMethodology() {
  return `<section id="canada-mortgage"><h2>Canada mortgage calculators</h2><ol class="steps">
<li>Fixed-rate payments use semi-annual compounding, as required by the Interest Act: the monthly rate is (1 + rate/2)^(1/6) − 1. Accelerated bi-weekly payments are half the monthly payment, paid 26 times a year.</li>
<li>With less than 20% down, the CMHC premium for the loan-to-value ratio is added to the mortgage (0.20% more for an insured amortization over 25 years). Provincial sales tax on the premium in Ontario (8%), Quebec (9%) and Saskatchewan (6%) is added to the cash needed at closing.</li>
<li>The minimum down payment is 5% of the first $500,000 and 10% of the rest, up to the $1.5 million insured price cap; 20% above it.</li>
<li>Land transfer taxes and title fees use each province's schedule, with first-time buyer rebates in Ontario, Toronto, B.C. and P.E.I.</li>
</ol>
<ul>${PROVINCE_LIST.map((p) => `<li><b>${esc(p.name)}:</b> ${esc(TRANSFER_TAX[p.slug].note)}</li>`).join('')}<li><b>Mortgage insurance:</b> CMHC premium schedule; Department of Finance Canada mortgage rules in force since December 15, 2024. <b>Reference rate:</b> ${esc(CA_MORTGAGE.rateSource)}.</li></ul></section>`;
}
