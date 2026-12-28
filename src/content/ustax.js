// Pages: tax refund calculator, capital gains tax calculator (national + every state) and property tax calculator
// (national + every state). Figures come from data/ustax.js (IRS Rev. Proc. 2025-32 and 2026-35) and the state tax data.
import { PROPERTY_LOCAL } from './local-notes.js';
import { STATES, STATE_LIST } from '../data/states.js';
import { PROPERTY_TAX, US_PROPERTY_TAX } from '../data/housing.js';
import { federalData } from '../engine.js';
import { US_TAX, usTax, NIIT, HOME_EXCLUSION, LOSS_LIMIT, STATE_GAINS, PROPERTY_FACTS } from '../data/ustax.js';
import { PROPERTY_COUNTIES, COUNTY_SOURCE } from '../data/property-counties.js';
import { NEIGHBORS, NO_BORDER } from '../data/state-local.js';
import { taxRefund, capitalGains, homePropertyTax, stateGainTax } from '../ustax.js';
import { refundForm, capGainsForm, propertyTaxForm } from '../forms-ustax.js';
import { fitTitle, fitDesc } from './seo.js';

export const UT = { refund: '/tax-refund-calculator/', cgt: '/capital-gains-tax-calculator/', prop: '/property-tax-calculator/' };
export const UT_LINKS = [['Tax refund calculator', UT.refund], ['Capital gains tax calculator', UT.cgt], ['Property tax calculator', UT.prop]];

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const pct2 = (n) => (n * 100).toFixed(2) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const more = (current, extra = '') => `<section><h2>More tax calculators</h2><ul class="link-grid">${[...UT_LINKS, ['Federal income tax calculator', '/federal-income-tax-calculator/'], ['Paycheck calculator', '/paycheck-calculator/'], ['Bonus tax calculator', '/bonus-tax-calculator/'], ['1099 self-employment tax calculator', '/self-employment-tax-calculator/'], ['Mortgage calculator', '/mortgage-calculator/']].filter(([, h]) => h !== current).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}${extra}</ul></section>`;

// ---------- tax refund ----------
function refundPage(year, refundYear) {
  const ty = refundYear, fy = ty + 1;
  const fed = federalData(ty), t = usTax(ty);
  const ex = taxRefund({ year: ty, status: 'single', wages: 60000, withheld: 6500 });
  const kidsEx = taxRefund({ year: ty, status: 'mfj', wages: 45000, children: 2, eitcKids: 2, withheld: 2500 });
  const withholdRows = [3500, 4500, 5500, 6500, 7500, 8500].map((w) => {
    const r = taxRefund({ year: ty, status: 'single', wages: 60000, withheld: w });
    return tr([usd0(w), usd0(r.tax), r.refund >= 0 ? `<b>${usd0(r.refund)}</b> refund` : `${usd0(-r.refund)} owed`]);
  }).join('');
  const eitcRows = [0, 1, 2, 3].map((n) => tr([n === 3 ? 'Three or more' : n === 0 ? 'None' : n === 1 ? 'One' : 'Two', usd0(t.eitc.max[n]), usd0(t.eitc.earned[n]), usd0(t.eitc.endSingle[n] - 1), usd0(t.eitc.endJoint[n] - 1)])).join('');
  const keyRows = Object.keys(US_TAX).map((y) => { const f = federalData(Number(y)); const u = usTax(Number(y)); return tr([y, usd0(f.standardDeduction.single), usd0(f.standardDeduction.mfj), usd0(f.standardDeduction.hoh), usd0(f.childTaxCredit), usd0(u.refundableCtc), usd0(u.eitc.max[3])]); }).join('');
  return {
    path: UT.refund, group: 'tools', navLabel: 'Tax refund',
    title: `Tax Refund Calculator ${fy} – Estimate Your ${ty} Federal Refund`,
    h1: 'Tax Refund Calculator',
    description: `Estimate your federal tax refund for the ${ty} tax year (filed in ${fy}) with the latest IRS numbers, the child tax credit and the earned income credit. A single filer earning $60,000 with $6,500 withheld gets about ${usd0(ex.refund)} back.`,
    lead: `Enter your W-2 wages and the federal tax withheld to see whether you will get a refund or owe tax on your ${ty} return, filed in ${fy}.`,
    calc: refundForm({ year: ty }),
    body: `<section><h2>How a tax refund works</h2>
<p>A refund is the gap between what you already paid and what you owe. Your employer withholds federal tax from every paycheck. When you file, you work out your real tax for the year and subtract credits. If you paid more than that, the IRS sends the difference back. If you paid less, you owe it.</p>
<ol class="steps"><li>Start with your income and subtract adjustments (traditional IRA, HSA, student loan interest) to get adjusted gross income.</li>
<li>Subtract the standard deduction (${usd0(fed.standardDeduction.single)} single, ${usd0(fed.standardDeduction.mfj)} married filing jointly, ${usd0(fed.standardDeduction.hoh)} head of household for ${ty}) or your itemized deductions if they are larger.</li>
<li>Apply the tax brackets to the rest to get your tax before credits.</li>
<li>Subtract credits: the child tax credit (up to ${usd0(fed.childTaxCredit)} per child), the $500 credit for other dependents and others.</li>
<li>Compare what is left with the tax you already paid through withholding and estimated payments. Refundable credits, such as the earned income credit and the additional child tax credit, can push your refund above what you paid in.</li></ol></section>
<section><h2>Refund examples for ${ty}</h2>
<p>A single filer with $60,000 of wages and no dependents owes ${usd0(ex.tax)} in federal income tax for ${ty}. The refund depends on how much was withheld:</p>
${table(['Tax withheld', 'Tax owed', 'Result'], withholdRows)}
<p class="note">Single filer, $60,000 of W-2 wages, standard deduction, no other income or credits. Based on ${esc(t.source)}.</p>
<p>A married couple filing jointly with $45,000 of wages, two children and $2,500 withheld would owe no income tax, and would get about <b>${usd0(kidsEx.refund)}</b> back: ${usd0(kidsEx.actc)} from the additional child tax credit and ${usd0(kidsEx.eitc)} from the earned income credit.</p></section>
<section><h2>Earned income credit for ${ty}</h2>
${table(['Qualifying children', 'Maximum credit', 'Earned income for the maximum', 'Income limit, single', 'Income limit, married filing jointly'], eitcRows)}
<p class="note">The credit is refundable: you get it even if you owe no tax. Investment income must be ${usd0(t.eitc.investmentLimit)} or less. With no children you must be 25 to 64. The credit is lower than the maximum at higher incomes. Source: ${esc(t.source)}.</p></section>
<section><h2>Key figures by tax year</h2>
${table(['Tax year', 'Standard deduction, single', 'Married filing jointly', 'Head of household', 'Child tax credit', 'Refundable part', 'Earned income credit (3+ kids)'], keyRows)}
<p class="note">${Object.values(US_TAX).map((u) => esc(u.source)).join('; ')}.</p></section>
<section><h2>When will I get my refund?</h2>
<p>The IRS starts accepting ${ty} returns in late January ${fy}, and the filing deadline is in mid-April ${fy}. Most e-filed returns with direct deposit are paid within about three weeks. By law, the IRS cannot send refunds that include the earned income credit or the additional child tax credit before mid-February. Mistakes, missing information or identity checks can slow a return.</p></section>
<section><h2>How to get a bigger refund</h2><ul>
<li><b>Claim every credit you qualify for:</b> child tax credit, earned income credit, education credits and the saver's credit.</li>
<li><b>Contribute to a traditional IRA or HSA</b> before the filing deadline to lower your taxable income.</li>
<li><b>Itemize</b> if your mortgage interest, state and local taxes (up to the limit) and charitable gifts add up to more than the standard deduction.</li>
<li><b>Check your W-4.</b> A large refund means you lent the government money all year. Adjusting your withholding puts more in each paycheck. Our <a href="/paycheck-calculator/">paycheck calculator</a> shows the effect.</li></ul></section>
${more(UT.refund)}`,
    faq: [
      { q: 'How much will my tax refund be?', a: `It depends on your income, filing status, credits and how much tax was withheld. A single filer with $60,000 of wages and $6,500 withheld gets about ${usd0(ex.refund)} back for ${ty}. Use the calculator above with your own W-2 numbers.` },
      { q: 'Why is my refund smaller than last year?', a: 'Common reasons are less withholding, higher income, fewer dependents, or a credit that phased out or changed. Compare your W-2 box 2 and your credits with last year.' },
      { q: `What is the standard deduction for ${ty}?`, a: `${usd0(fed.standardDeduction.single)} for single filers, ${usd0(fed.standardDeduction.mfj)} for married couples filing jointly and ${usd0(fed.standardDeduction.hoh)} for heads of household (${esc(t.source)}).` },
      { q: 'Do I get a refund if I owe no tax?', a: `You can. The earned income credit and the additional child tax credit are refundable, so they are paid even when your income tax is zero. For ${ty} up to ${usd0(t.refundableCtc)} of the ${usd0(fed.childTaxCredit)} child tax credit is refundable per child.` },
      { q: 'Does this include my state refund?', a: 'No. It estimates your federal return only. State refunds depend on your state’s own rules and withholding.' },
    ],
    crumbs: [['Tax refund calculator', null]],
  };
}

// ---------- capital gains ----------
const gains = (o) => capitalGains({ income: 80000, status: 'single', state: 'texas', ...o });

function gainsHowStateTaxes(st) {
  const rule = STATE_GAINS[st.slug];
  if (rule) return rule.note;
  if (st.tax.type === 'none') return `${st.name} has no state income tax, so it does not tax capital gains.`;
  return `${st.name} taxes capital gains as ordinary income, at the same rates as wages. There is no lower rate for long-term gains.`;
}

function cgtPage(year, YEAR_LABEL) {
  const t = usTax(year), fed = federalData(year);
  const ex = gains({ year, income: 80000, basis: 10000, sale: 60000 });
  const exShort = gains({ year, income: 80000, basis: 10000, sale: 60000, longTerm: false });
  const incomeRows = [30000, 60000, 100000, 200000, 400000, 700000].map((income) => {
    const l = gains({ year, income, basis: 0, sale: 50000 });
    const s = gains({ year, income, basis: 0, sale: 50000, longTerm: false });
    return tr([usd0(income), usd0(l.federal + l.niit), pct1((l.federal + l.niit) / 50000), usd0(s.federal + s.niit), pct1((s.federal + s.niit) / 50000)]);
  }).join('');
  const rateRows = Object.keys(US_TAX).map(Number).map((y) => { const u = usTax(y); return tr([y, `Up to ${usd0(u.gainsZero.single)}`, `${usd0(u.gainsZero.single + 1)} to ${usd0(u.gainsFifteen.single)}`, `Over ${usd0(u.gainsFifteen.single)}`, `Up to ${usd0(u.gainsZero.mfj)}`, `${usd0(u.gainsZero.mfj + 1)} to ${usd0(u.gainsFifteen.mfj)}`, `Over ${usd0(u.gainsFifteen.mfj)}`]); }).join('');
  const stateTop = [...STATE_LIST].map((s) => [s, stateGainTax({ state: s.slug, year, income: 100000, gain: 50000 }).tax]).sort((a, b) => b[1] - a[1]);
  const homeEx = gains({ year, income: 100000, basis: 300000, sale: 700000, homeSale: true });
  return {
    path: UT.cgt, group: 'tools', navLabel: 'Capital gains tax',
    title: `Capital Gains Tax Calculator ${year} – Free, Short & Long Term`,
    h1: 'Capital Gains Tax Calculator',
    description: `Free capital gains tax calculator for ${year}: federal and state tax on stocks, crypto and real estate. Long-term rates are 0%, 15% or 20%. Includes all 50 states.`,
    lead: 'Enter what you paid and what you sold for to see your federal capital gains tax, the 3.8% net investment income tax and your state tax.',
    calc: capGainsForm({ year }),
    body: `<section><h2>Example</h2>
<p>You buy $10,000 of stock and sell it for $60,000 after more than a year. With $80,000 of other income as a single filer in ${year}, your $50,000 gain is taxed at the 15% long-term rate: <b>${usd0(ex.federal)}</b> of federal tax. If you had held it one year or less, the gain would be taxed as ordinary income: about <b>${usd0(exShort.federal)}</b>. Holding for more than a year saves ${usd0(exShort.federal - ex.federal)}.</p></section>
<section><h2>Long-term capital gains tax rates, ${year}</h2>
<p>Gains on assets held more than a year are taxed at 0%, 15% or 20%, depending on your <b>taxable income</b> (income after the standard deduction). Your gain is stacked on top of your other taxable income, so part of a gain can fall in more than one rate.</p>
${table(['Tax year', '0% (single)', '15% (single)', '20% (single)', '0% (married joint)', '15% (married joint)', '20% (married joint)'], rateRows)}
<p class="note">${Object.values(US_TAX).map((u) => esc(u.source)).join('; ')}. Head of household: 0% up to ${usd0(t.gainsZero.hoh)}, 15% up to ${usd0(t.gainsFifteen.hoh)} for ${year}.</p></section>
<section><h2>Short-term vs. long-term gains</h2>
<p>Short-term gains (assets held one year or less) are added to your income and taxed at your regular ${fed.brackets.single.map(([, r]) => `${Math.round(r * 100)}%`).join(', ')} bracket rates. The table shows the federal tax on a $50,000 gain at different incomes, including the 3.8% net investment income tax where it applies.</p>
${table(['Other income', 'Long-term gain tax', 'Rate', 'Short-term gain tax', 'Rate'], incomeRows)}
<p class="note">Single filer, ${year}, standard deduction, $50,000 gain, federal tax and NIIT only.</p></section>
<section><h2>3.8% net investment income tax</h2>
<p>High earners owe an extra 3.8% on investment income, including capital gains, when modified adjusted gross income is over ${usd0(NIIT.threshold.single)} (single or head of household) or ${usd0(NIIT.threshold.mfj)} (married filing jointly). It applies to the smaller of the gain or the amount over the threshold. These thresholds are not adjusted for inflation.</p></section>
<section><h2>Selling your home</h2>
<p>If you owned and lived in the home for at least two of the last five years, you can exclude up to ${usd0(HOME_EXCLUSION.single)} of gain (${usd0(HOME_EXCLUSION.mfj)} if married filing jointly). Selling a home bought for $300,000 for $700,000 leaves a taxable gain of ${usd0(homeEx.taxableGain)} for a single filer, taxed at ${homeEx.taxableGain > 0 ? '15%' : '0%'}. Tick the home sale box in the calculator to apply the exclusion.</p></section>
<section><h2>Other rules to know</h2><ul>
<li><b>Capital losses</b> offset gains dollar for dollar. If losses are larger, you can deduct up to ${usd0(LOSS_LIMIT)} a year against other income and carry the rest forward.</li>
<li><b>Cost basis</b> is what you paid plus fees and improvements. Higher basis means lower gain.</li>
<li><b>Cryptocurrency</b> is property: selling, trading or spending it creates a gain or loss.</li>
<li><b>Collectibles</b> such as art and coins are taxed up to 28%, and depreciation on rental property (unrecaptured section 1250 gain) up to 25%. This calculator does not include those special rates.</li>
<li><b>Inherited assets</b> usually get a stepped-up basis to their value on the date of death.</li></ul></section>
<section><h2>State capital gains tax</h2>
<p>Most states tax capital gains like other income. A few tax them more or less, and nine states have no income tax. Pick your state for its rules and examples:</p>
<ul class="link-grid">${STATE_LIST.map((s) => `<li><a href="${UT.cgt}${s.slug}/">${esc(s.name)} capital gains tax</a></li>`).join('')}</ul>
<p class="note">State tax on a $50,000 long-term gain with $100,000 of other income, single filer: highest in ${esc(stateTop[0][0].name)} (${usd0(stateTop[0][1])}), ${esc(stateTop[1][0].name)} (${usd0(stateTop[1][1])}) and ${esc(stateTop[2][0].name)} (${usd0(stateTop[2][1])}).</p></section>
${more(UT.cgt)}`,
    faq: [
      { q: 'How much is capital gains tax on a $50,000 gain?', a: `A single filer with $80,000 of other income pays ${usd0(ex.federal)} of federal tax on a $50,000 long-term gain in ${year} (15%), or about ${usd0(exShort.federal)} if it is a short-term gain taxed as ordinary income. State tax is extra.` },
      { q: 'What is the capital gains tax rate in ' + year + '?', a: `Long-term gains are taxed at 0%, 15% or 20%. For a single filer, 0% applies up to ${usd0(t.gainsZero.single)} of taxable income, 15% up to ${usd0(t.gainsFifteen.single)} and 20% above that. Short-term gains are taxed at ordinary rates from 10% to 37%.` },
      { q: 'How can I avoid capital gains tax?', a: 'Hold investments for more than a year, sell in a year when your income is low (the 0% rate), offset gains with losses, use retirement accounts such as a 401(k) or Roth IRA where gains grow tax-free or tax-deferred, and use the home sale exclusion if it applies.' },
      { q: 'Do I pay capital gains tax on crypto?', a: 'Yes. Selling crypto for dollars, trading it for another coin or using it to buy something creates a taxable gain or loss, taxed the same as stock.' },
      { q: 'Does this calculator include state tax?', a: 'Yes. Choose your state and it adds the state tax the gain creates, using each state’s own rules for capital gains.' },
    ],
    crumbs: [['Capital gains tax calculator', null]],
  };
}

const stateName = (slug) => STATE_LIST.find((s) => s.slug === slug).name;
const listWords = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** The state's place among all states, its tax at several incomes, and the same sale in the states next door. */
function cgtStateDetail(st, year) {
  const taxIn = (slug, over = {}) => gains({ year, income: 80000, basis: 0, sale: 50000, state: slug, ...over });
  const mine = taxIn(st.slug);
  const all = STATE_LIST.map((s) => taxIn(s.slug).state);
  const higher = all.filter((t) => t > mine.state + 0.5).length;
  const zero = all.filter((t) => t < 0.5).length;
  const place = mine.state < 0.5
    ? `${st.name} is one of ${zero} places (states and D.C.) where a $50,000 long-term gain creates no state tax.`
    : `On a $50,000 long-term gain, ${higher === 0 ? `no state charges more than ${st.name}` : `${higher} ${higher === 1 ? 'state charges' : 'states (counting D.C.) charge'} more than ${st.name}`}. State tax takes ${pct1(mine.state / 50000)} of the gain.`;
  const incomes = [40000, 80000, 150000, 300000].map((income) => {
    const l = taxIn(st.slug, { income }), s = taxIn(st.slug, { income, longTerm: false });
    return tr([usd0(income), usd0(l.state), `<b>${usd0(l.total)}</b>`, `<b>${usd0(s.total)}</b>`, usd0(s.total - l.total)]);
  }).join('');
  const near = NEIGHBORS[st.slug].map((slug) => ({ slug, name: stateName(slug), tax: taxIn(slug).state })).sort((a, b) => a.tax - b.tax);
  const free = near.filter((n) => n.tax < 0.5).map((n) => n.name);
  const border = !NO_BORDER.includes(st.slug);
  const nearRows = near.map((n) => { const d = n.tax - mine.state; return tr([`<a href="${UT.cgt}${n.slug}/">${esc(n.name)}</a>`, usd0(n.tax), Math.abs(d) < 0.5 ? 'Same' : `${usd0(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`]); }).join('');
  return `<section><h2>How your income changes the tax in ${esc(st.name)}</h2><p>${esc(place)} Your other income moves the total, because the gain is added on top of it.</p>
${table(['Other income', `${esc(st.name)} tax, long-term`, 'Total tax, long-term', 'Total tax, short-term', 'Saved by waiting a year'], incomes)}
<p class="note">Single filer, ${year}, $50,000 gain, standard deduction. Totals include federal tax and the 3.8% net investment income tax where it applies.</p></section>
<section><h2>The same gain in ${border ? 'neighboring' : 'Pacific'} states</h2><p>${free.length ? `Of the states listed, ${esc(listWords(free))} would charge no state tax on this gain. ` : ''}Stocks and crypto are normally taxed by the state where you live when you sell. Real estate is taxed by the state where the property is.</p>
${table(['State', 'State tax on a $50,000 long-term gain', `Compared with ${esc(st.name)}`], nearRows)}
<p class="note">Single filer, ${year}, $80,000 of other income. ${esc(st.name)}: ${usd0(mine.state)}.</p></section>`;
}

/** Median bill in the largest counties, plus the counties with the highest and lowest rates. */
const countyRate = ([, tax, value]) => tax / value;
const COUNTY_WORDS = { louisiana: ['parish', 'parishes'], alaska: ['borough', 'boroughs'], connecticut: ['planning region', 'planning regions'] };
const countyWords = (slug) => COUNTY_WORDS[slug] || ['county', 'counties'];
function propCounties(st) {
  const [one, many] = countyWords(st.slug);
  const d = PROPERTY_COUNTIES[st.slug];
  if (!d) return '';
  const capped = (c) => c[1] > 10000;
  const rows = d.big.map((c) => tr([esc(c[0]), capped(c) ? 'Over $10,000' : c[1] < 200 ? 'Under $200' : usd0(c[1]), c[2] > 2000000 ? 'Over $2,000,000' : usd0(c[2]), `<b>${capped(c) ? 'Over ' : c[1] < 200 ? 'Under ' : ''}${pct2(countyRate(c))}</b>`])).join('');
  const range = d.high && d.low
    ? `Among ${many} with at least 5,000 homeowners, ${d.high[0]} has the highest rate (${pct2(countyRate(d.high))}) and ${d.low[0]} the lowest (${pct2(countyRate(d.low))}). `
    : d.low ? `Among ${many} with at least 5,000 homeowners, ${d.low[0]} has the lowest rate, ${pct2(countyRate(d.low))} of home value. ` : '';
  return `<section><h2>${esc(st.name)} property tax by ${one}</h2><p>${esc(range)}Find your ${one} and type its rate into the calculator for a closer estimate.</p>
${table([one[0].toUpperCase() + one.slice(1), 'Median tax per year', 'Median home value', 'Tax as a share of value'], rows)}
<p class="note">${d.big.length === 10 ? `The 10 ${many} with the most homeowners. ` : ''}Share = median tax ÷ median home value, so it can differ from the state average above. Source: ${esc(COUNTY_SOURCE)}.</p></section>`;
}

/** Average rate next door, and the yearly gap on the same home. */
function propNeighbors(st) {
  const mine = PROPERTY_TAX[st.slug][0];
  const near = NEIGHBORS[st.slug].map((slug) => ({ slug, name: stateName(slug), rate: PROPERTY_TAX[slug][0] })).sort((a, b) => a.rate - b.rate);
  const border = !NO_BORDER.includes(st.slug);
  const below = near.filter((n) => n.rate < mine).length;
  const pos = below === 0 ? `${st.name} has the lowest average rate of the group` : below === near.length ? `${st.name} has the highest average rate of the group` : `${below} of these ${near.length} states ${below === 1 ? 'has' : 'have'} a lower average rate than ${st.name}`;
  return `<section><h2>${esc(st.name)} property tax vs. ${border ? 'neighboring' : 'Pacific'} states</h2><p>${esc(pos)}. This is the yearly tax on the same $400,000 home:</p>
${table(['State', 'Average rate', 'Tax on a $400,000 home', `Compared with ${esc(st.name)}`], near.map((n) => { const d = Math.round(400000 * (n.rate - mine)); return tr([`<a href="${UT.prop}${n.slug}/">${esc(n.name)}</a>`, pct2(n.rate), usd0(400000 * n.rate), d === 0 ? 'Same' : `${usd0(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`]); }).join(''))}</section>`;
}

function stateCgtPage(st, year, YEAR_LABEL) {
  const rule = STATE_GAINS[st.slug];
  const noTax = st.tax.type === 'none' && (!rule || rule.type !== 'wa');
  const base = { year, income: 80000, basis: 0, state: st.slug };
  const ex = gains({ ...base, sale: 50000 });
  const exS = gains({ ...base, sale: 50000, longTerm: false });
  const rows = [10000, 25000, 50000, 100000, 250000].map((g) => {
    const l = gains({ ...base, sale: g }), s = gains({ ...base, sale: g, longTerm: false });
    return tr([usd0(g), usd0(l.federal + l.niit), usd0(l.state), `<b>${usd0(l.total)}</b>`, usd0(s.federal + s.niit), usd0(s.state), `<b>${usd0(s.total)}</b>`]);
  }).join('');
  const how = gainsHowStateTaxes(st);
  const homeSale = gains({ ...base, income: 100000, basis: 300000, sale: 700000, homeSale: true });
  const faq = [
    { q: `Does ${st.name} have a capital gains tax?`, a: noTax ? `No. ${st.name} has no state income tax and no separate capital gains tax. You still owe federal capital gains tax.` : `${how}` },
    { q: `How much is capital gains tax on $50,000 in ${st.name}?`, a: `With $80,000 of other income, a single filer owes about ${usd0(ex.total)} in total on a $50,000 long-term gain in ${st.name}: ${usd0(ex.federal)} federal${ex.niit ? `, ${usd0(ex.niit)} net investment income tax` : ''} and ${usd0(ex.state)} state. A short-term gain costs about ${usd0(exS.total)}.` },
    { q: `Is there a state tax when I sell a house in ${st.name}?`, a: `The federal home sale exclusion (up to ${usd0(HOME_EXCLUSION.single)}, or ${usd0(HOME_EXCLUSION.mfj)} for couples) usually applies to the state return as well. Selling a home bought for $300,000 for $700,000 leaves a ${usd0(homeSale.taxableGain)} taxable gain for a single filer, with about ${usd0(homeSale.state)} of ${st.name} tax. ${rule && rule.type === 'wa' ? 'Washington exempts real estate from its capital gains tax.' : ''}`.trim() },
  ];
  return {
    path: `${UT.cgt}${st.slug}/`, group: 'state-cgt', navLabel: `${st.name} capital gains tax`,
    title: fitTitle(`${st.name} Capital Gains Tax Calculator ${year}`, 'Free, State + Federal', 'Free'),
    h1: `${st.name} Capital Gains Tax Calculator`,
    description: `Free ${st.name} capital gains tax calculator for ${year}: federal and state tax. ${noTax ? `${st.name} has no state tax on gains.` : `On a $50,000 long-term gain, state tax is about ${usd0(ex.state)}.`}`,
    lead: `See how much capital gains tax you owe in ${st.name}: federal long-term or short-term tax, the 3.8% net investment income tax and ${st.name} state tax.`,
    calc: capGainsForm({ year, state: st.slug }),
    body: `<section><h2>How ${esc(st.name)} taxes capital gains</h2><p>${esc(how)}</p>
<p>The federal rules apply on top: long-term gains (more than one year) are taxed at 0%, 15% or 20%, and short-term gains at your ordinary rate.</p></section>
<section><h2>Capital gains tax in ${esc(st.name)} by size of gain</h2>
${table(['Gain', 'Federal (long-term)', `${esc(st.name)} (long-term)`, 'Total long-term', 'Federal (short-term)', `${esc(st.name)} (short-term)`, 'Total short-term'], rows)}
<p class="note">Single filer, ${year}, $80,000 of other income, standard deduction, whole sale price treated as gain (no cost basis).</p></section>
${cgtStateDetail(st, year)}
${noTax ? '' : `<section><h2>${esc(st.name)} income tax</h2><p>${esc(st.facts[0])}</p></section>`}
<section><h2>More ${esc(st.name)} calculators</h2><ul class="link-grid">
<li><a href="/paycheck-calculator/${st.slug}/">${esc(st.name)} paycheck calculator</a></li>
<li><a href="${UT.prop}${st.slug}/">${esc(st.name)} property tax calculator</a></li>
<li><a href="/mortgage-calculator/${st.slug}/">${esc(st.name)} mortgage calculator</a></li>
<li><a href="${UT.cgt}">U.S. capital gains tax calculator</a></li></ul></section>`,
    faq,
    crumbs: [['Capital gains tax calculator', UT.cgt], [st.name, null]],
  };
}

// ---------- property tax ----------
function propPage() {
  const sorted = [...STATE_LIST].sort((a, b) => PROPERTY_TAX[b.slug][0] - PROPERTY_TAX[a.slug][0]);
  const rows = sorted.map((s) => { const r = PROPERTY_TAX[s.slug][0]; return `<tr><td><a href="${UT.prop}${s.slug}/">${esc(s.name)}</a></td><td>${pct2(r)}</td><td>${usd0(300000 * r)}</td><td>${usd0(400000 * r)}</td><td>${usd0(500000 * r)}</td></tr>`; }).join('');
  const hi = sorted[0], lo = sorted[sorted.length - 1];
  const ex = homePropertyTax({ value: 400000, ratePct: US_PROPERTY_TAX * 100 });
  return {
    path: UT.prop, group: 'money', navLabel: 'Property tax',
    title: 'Property Tax Calculator – Free Estimate for Every State',
    h1: 'Property Tax Calculator',
    description: `Free property tax calculator with each state's average rate. A $400,000 home pays about ${usd0(ex.year)} a year at the U.S. average of ${pct2(US_PROPERTY_TAX)}, from ${pct2(PROPERTY_TAX[lo.slug][0])} in ${lo.name} to ${pct2(PROPERTY_TAX[hi.slug][0])} in ${hi.name}.`.replace(/ with each state's average rate/, ''),
    lead: 'Enter your home value and pick your state to see your estimated property tax per year and per month. Add your own rate or a homestead exemption for a closer number.',
    calc: propertyTaxForm(),
    body: `<section><h2>Property tax by state</h2>
<p>Property tax is a yearly tax on the value of your home, set by your county, city and school district. The average effective rate in the U.S. is ${pct2(US_PROPERTY_TAX)} of home value. Select a state for details.</p>
${table(['State', 'Average rate', '$300,000 home', '$400,000 home', '$500,000 home'], rows)}
<p class="note">Mean effective property tax rate on owner-occupied homes, 2024. Source: Tax Foundation, Facts &amp; Figures 2026, from U.S. Census Bureau American Community Survey data. Your own bill depends on your county and school district.</p></section>
<section><h2>How property tax is figured</h2>
<ol class="steps"><li>The local assessor estimates the value of your home (the assessed value). Some places assess at a share of market value.</li>
<li>Exemptions, such as a homestead exemption, reduce the taxable value.</li>
<li>Your taxing districts (county, city, schools) set a rate, often written in mills (1 mill = $1 per $1,000 of value).</li>
<li>Taxable value × rate = your yearly bill, often paid through your mortgage escrow account.</li></ol>
<p>Property tax is also part of your monthly mortgage payment. Use the <a href="/mortgage-calculator/">mortgage calculator</a> to see the full cost of a home.</p></section>
<section><h2>Ways to lower your property tax</h2><ul>
<li><b>Apply for exemptions.</b> Homestead, senior, veteran and disability exemptions can cut the taxable value.</li>
<li><b>Appeal your assessment</b> if it is higher than similar homes nearby. Deadlines are short, often 30 to 90 days after the notice.</li>
<li><b>Check the details</b> on your assessment record, such as square footage, for errors.</li></ul></section>
${more(UT.prop)}`,
    faq: [
      { q: 'How much is property tax on a $400,000 house?', a: `At the U.S. average rate of ${pct2(US_PROPERTY_TAX)} it is about ${usd0(ex.year)} a year, or ${usd0(ex.month)} a month. It ranges from about ${usd0(400000 * PROPERTY_TAX[lo.slug][0])} a year in ${lo.name} to ${usd0(400000 * PROPERTY_TAX[hi.slug][0])} in ${hi.name}.` },
      { q: 'Which state has the highest property tax?', a: `${hi.name} has the highest average effective rate at ${pct2(PROPERTY_TAX[hi.slug][0])}, followed by ${sorted[1].name} (${pct2(PROPERTY_TAX[sorted[1].slug][0])}) and ${sorted[2].name} (${pct2(PROPERTY_TAX[sorted[2].slug][0])}).` },
      { q: 'Which state has the lowest property tax?', a: `${lo.name} has the lowest average effective rate at ${pct2(PROPERTY_TAX[lo.slug][0])}, followed by ${sorted[sorted.length - 2].name} and ${sorted[sorted.length - 3].name}.` },
      { q: 'Is property tax included in my mortgage payment?', a: 'Usually. Most lenders collect one-twelfth of the yearly bill each month in an escrow account and pay the county for you.' },
    ],
    crumbs: [['Property tax calculator', null]],
  };
}

function statePropPage(st) {
  const [rate, rank] = PROPERTY_TAX[st.slug];
  const ex = homePropertyTax({ value: 400000, ratePct: rate * 100 });
  const vsUs = rate - US_PROPERTY_TAX;
  const rankText = rank ? `the ${ordinal(rank)} highest in the country` : 'not ranked (District of Columbia)';
  const compare = Math.abs(vsUs) < 0.0005 ? 'about the same as the U.S. average' : vsUs > 0 ? `${pct2(vsUs)} points above the U.S. average of ${pct2(US_PROPERTY_TAX)}` : `${pct2(-vsUs)} points below the U.S. average of ${pct2(US_PROPERTY_TAX)}`;
  const rows = [150000, 250000, 350000, 500000, 750000, 1000000].map((v) => { const p = homePropertyTax({ value: v, ratePct: rate * 100 }); return tr([usd0(v), `<b>${usd0(p.year)}</b>`, usd0(p.month), p.vsUs >= 0 ? `${usd0(p.vsUs)} more` : `${usd0(-p.vsUs)} less`]); }).join('');
  const fact = PROPERTY_FACTS[st.slug];
  return {
    path: `${UT.prop}${st.slug}/`, group: 'state-property', navLabel: `${st.name} property tax`,
    title: fitTitle(`${st.name} Property Tax Calculator`, `${pct2(rate)} Avg Rate, Free`, `${pct2(rate)} Avg Rate`, 'Free'),
    h1: `${st.name} Property Tax Calculator`,
    description: fitDesc(`Free ${st.name} property tax calculator. At the ${pct2(rate)} average rate, a $400,000 home pays about ${usd0(ex.year)} a year (${usd0(ex.month)} a month).`, 'Enter your home value.'),
    lead: `Enter your home value to see your estimated ${st.name} property tax per year and per month, using the state's ${pct2(rate)} average rate. Change the rate to match your county.`,
    calc: propertyTaxForm({ state: st.slug }),
    body: `<section><h2>Property taxes in ${esc(st.name)}</h2>
<p>The average effective property tax rate in ${esc(st.name)} is <b>${pct2(rate)}</b> of home value per year, ${rankText}. That is ${compare}. On a $400,000 home, the average ${esc(st.name)} homeowner pays about <b>${usd0(ex.year)} a year</b>.</p>
${fact ? `<p>${esc(fact)}</p>` : ''}
${table(['Home value', `${esc(st.name)} property tax per year`, 'Per month', 'Compared with the U.S. average'], rows)}
<p class="note">${esc(st.name)} average effective rate of ${pct2(rate)} (2024, Tax Foundation from U.S. Census Bureau data). Actual bills vary by county, city and school district, and by exemptions.</p></section>
${propCounties(st)}
${PROPERTY_LOCAL[st.slug] ? PROPERTY_LOCAL[st.slug]() : ''}
${propNeighbors(st)}
<section><h2>Property tax and your mortgage</h2>
<p>Property tax is usually paid through your mortgage escrow account, so it is part of the monthly payment. See the full cost with the <a href="/mortgage-calculator/${st.slug}/">${esc(st.name)} mortgage calculator</a>, or find out how much house you can afford on your salary.</p></section>
<section><h2>More ${esc(st.name)} calculators</h2><ul class="link-grid">
<li><a href="/mortgage-calculator/${st.slug}/">${esc(st.name)} mortgage calculator</a></li>
<li><a href="/paycheck-calculator/${st.slug}/">${esc(st.name)} paycheck calculator</a></li>
<li><a href="${UT.cgt}${st.slug}/">${esc(st.name)} capital gains tax calculator</a></li>
<li><a href="${UT.prop}">Property tax by state</a></li></ul></section>`,
    faq: [
      { q: `What is the property tax rate in ${st.name}?`, a: `The average effective property tax rate in ${st.name} is ${pct2(rate)} of home value per year, ${rankText}. The U.S. average is ${pct2(US_PROPERTY_TAX)}.` },
      { q: `How much is property tax on a $400,000 house in ${st.name}?`, a: `About ${usd0(ex.year)} a year, or ${usd0(ex.month)} a month, at the state average. Your bill may be higher or lower depending on your county and school district.` },
      { q: `Is property tax high in ${st.name}?`, a: `It is ${compare}. ${rank ? `${st.name} ranks ${ordinal(rank)} of 50 states, where 1 is the highest.` : ''}`.trim() },
      ...(PROPERTY_COUNTIES[st.slug]?.high ? [{ q: `Which ${countyWords(st.slug)[0]} in ${st.name} has the highest property tax rate?`, a: `${PROPERTY_COUNTIES[st.slug].high[0]}, among ${countyWords(st.slug)[1]} with at least 5,000 homeowners: the median bill is ${usd0(PROPERTY_COUNTIES[st.slug].high[1])} a year on a median home value of ${usd0(PROPERTY_COUNTIES[st.slug].high[2])}, or ${pct2(countyRate(PROPERTY_COUNTIES[st.slug].high))}.` }] : []),
      { q: `How can I lower my property tax in ${st.name}?`, a: `Apply for every exemption you qualify for (homestead, senior, veteran or disability), and appeal your assessment with your county if it is higher than comparable homes. ${fact ? fact : ''}`.trim() },
    ],
    crumbs: [['Property tax calculator', UT.prop], [st.name, null]],
  };
}

export function buildUsTaxPages(year, YEAR_LABEL, refundYear) {
  return [
    refundPage(year, refundYear),
    cgtPage(year, YEAR_LABEL),
    ...STATE_LIST.map((s) => stateCgtPage(s, year, YEAR_LABEL)),
    propPage(),
    ...STATE_LIST.map((s) => statePropPage(s)),
  ];
}
