// "$70,000 after tax" pages for the US (/salary-after-tax/) and Canada (/ca/salary-after-tax/): a table hub, one page per
// salary comparing every state or province, and salary × state/province pages for the places in US_SAL_STATES / CA_SAL_PROVINCES.
// To add more: append to the lists below. Every number comes from src/engine.js and src/canada.js, the engines the browser uses.
import { STATES, STATE_LIST } from '../data/states.js';
import { YEARS } from '../data/federal.js';
import { PROVINCES, PROVINCE_LIST } from '../data/canada.js';
import { calculatePaycheck } from '../engine.js';
import { calculateCanadaPaycheck } from '../canada.js';
import { paycheckForm } from '../forms.js';
import { canadaPaycheckForm, CA_BASE, CA_HOURLY } from './canada.js';
import { fitTitle, fitDesc } from './seo.js';

export const US_SALARY = '/salary-after-tax/';
export const CA_SALARY = '/ca/salary-after-tax/';
export const SALARY_AMOUNTS = [30000, 35000, 40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 110000, 120000, 130000, 150000, 200000];
export const PLACE_AMOUNTS = [50000, 60000, 70000, 75000, 80000, 100000, 120000, 150000];
export const US_SAL_STATES = ['california', 'texas', 'florida', 'new-york', 'georgia', 'north-carolina', 'new-jersey', 'ohio', 'michigan', 'virginia'];
export const CA_SAL_PROVINCES = ['ontario', 'british-columbia', 'alberta', 'quebec', 'manitoba', 'saskatchewan'];

const m0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const m2 = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const table = (heads, rows) => `<div class="table-wrap"><table class="data"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const links = (items) => `<ul class="link-grid">${items.map(([t, h]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul>`;
const nearby = (list, amount) => { const i = list.indexOf(amount); return list.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== amount); };
const PERIODS = [['Year', 1], ['Month', 12], ['Two weeks', 26], ['Week', 52], ['Hour', 2080]];
const periodTable = (gross, net) => table(['Per', 'Before tax', 'After tax'], PERIODS.map(([l, d]) => [l, d === 1 ? m0(gross) : m2(gross / d), `<b>${d === 1 ? m0(net) : m2(net / d)}</b>`]));

/** Link to the most specific page that exists for a salary in a place, or null. Used by the state and province pages. */
export const usSalaryPath = (amount, state) => (US_SAL_STATES.includes(state) && PLACE_AMOUNTS.includes(amount) ? `${US_SALARY}${state}/${amount}/` : SALARY_AMOUNTS.includes(amount) ? `${US_SALARY}${amount}/` : null);
export const caSalaryPath = (amount, province) => (CA_SAL_PROVINCES.includes(province) && PLACE_AMOUNTS.includes(amount) ? `${CA_SALARY}${province}/${amount}/` : SALARY_AMOUNTS.includes(amount) ? `${CA_SALARY}${amount}/` : null);

// ---------- United States ----------

const us = (year, state, salary, extra = {}) => calculatePaycheck({ year, state, salary, status: 'single', frequency: 'annual', mode: 'salary', localRatePct: STATES[state].localTax?.default || 0, ...extra });
const usStateTax = (a) => a.state + a.statePayroll + a.local;
const isProvisional = (year) => STATE_LIST.some((s) => us(year, s.slug, 60000).stateProvisional);
const usNote = (year) => `${year} tax year, single filer, standard deduction, no 401(k) or other deductions. City and county income taxes are not included, except a typical 3.2% county tax in Maryland.${isProvisional(year) ? ` States that have not published ${year} brackets yet are shown with their latest published ones.` : ''}`;
const usRanking = (year, amount) => STATE_LIST.map((st) => ({ st, a: us(year, st.slug, amount).annual })).sort((x, y) => y.a.net - x.a.net || x.st.name.localeCompare(y.st.name));
const usRelated = (current) => links([['Paycheck calculator', '/paycheck-calculator/'], ['Salary to hourly calculator', '/salary-to-hourly-calculator/'], ['Federal income tax calculator', '/federal-income-tax-calculator/'], ['Salary after tax table', US_SALARY], ['Canada salary after tax', CA_SALARY]].filter(([, h]) => h !== current));
const yearsLine = (state, amount) => {
  const [a, b] = [YEARS[0], YEARS[YEARS.length - 1]];
  const [x, y] = [a, b].map((yr) => us(yr, state, amount).annual.net);
  const diff = Math.round(y - x);
  return `the same salary takes home ${m0(x)} in ${a} and ${m0(y)} in ${b}, ${diff === 0 ? 'no change' : `${m0(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`}, mainly because the IRS raises the tax brackets and the standard deduction each year.`;
};

function usHub(year) {
  const ex = us(year, 'texas', 70000).annual;
  const exCa = us(year, 'california', 70000).annual;
  return {
    path: US_SALARY,
    title: fitTitle(`Salary After Tax ${year}`, 'Take-Home Pay Table by Salary', 'Take-Home Pay'),
    h1: 'Salary after tax in the U.S.',
    description: fitDesc(`Take-home pay for salaries from $30,000 to $200,000 in ${year}, after federal tax, FICA and state tax.`, `$70,000 leaves ${m0(ex.net)} with no state tax.`),
    lead: `How much of your salary you keep after federal income tax, Social Security, Medicare and state tax in ${year}. Pick a salary to compare all 50 states.`,
    calc: paycheckForm({ mode: 'salary', year, salary: 70000 }),
    body: `<section><h2>Salary after tax table (${year})</h2>${table(['Salary', 'Federal tax', 'FICA', 'No state tax (Texas)', 'California', 'New York'], SALARY_AMOUNTS.map((s) => {
      const a = us(year, 'texas', s).annual;
      return [`<a href="${US_SALARY}${s}/">${m0(s)}</a>`, m0(a.federal), m0(a.socialSecurity + a.medicare), `<b>${m0(a.net)}</b>`, m0(us(year, 'california', s).annual.net), m0(us(year, 'new-york', s).annual.net)];
    }))}<p class="note">The last three columns are yearly take-home pay. ${usNote(year)}</p></section>
<section><h2>Salary after tax by state</h2>${US_SAL_STATES.map((s) => `<h3>${esc(STATES[s].name)}</h3>${links(PLACE_AMOUNTS.map((a) => [`${m0(a)} after taxes in ${STATES[s].name}`, `${US_SALARY}${s}/${a}/`]))}`).join('')}</section>
<section><h2>Related calculators</h2>${usRelated(US_SALARY)}</section>`,
    faq: [
      { q: 'How much is $70,000 a year after taxes?', a: `A single filer keeps ${m0(ex.net)} in ${year} in a state with no income tax, such as Texas or Florida, or ${m0(ex.net / 12)} a month. In California it is ${m0(exCa.net)}, after ${m0(usStateTax(exCa))} of state income tax and SDI.` },
      { q: 'Which taxes come out of a salary?', a: 'Federal income tax, Social Security (6.2%), Medicare (1.45%) and, in most states, state income tax. A few states also charge payroll premiums, and some cities and counties have their own income tax.' },
    ],
    crumbs: [['Paycheck calculators', '/paycheck-calculator/'], ['Salary after tax', null]],
    group: 'tools', navLabel: 'Salary after tax',
  };
}

function usAmountPage(amount, year) {
  const k = m0(amount);
  const r = us(year, 'texas', amount);
  const a = r.annual;
  const mfj = us(year, 'texas', amount, { status: 'mfj' }).annual;
  const k401 = us(year, 'texas', amount, { pretax401kPct: 5 }).annual;
  const raise = us(year, 'texas', amount + 1000).annual.net - a.net;
  const rank = usRanking(year, amount);
  const worst = rank[rank.length - 1];
  const fica = a.socialSecurity + a.medicare;
  return {
    path: `${US_SALARY}${amount}/`,
    title: fitTitle(`${k} After Taxes ${year}`, 'Take-Home Pay by State', 'Take-Home Pay'),
    h1: `${k} a year after taxes`,
    description: fitDesc(`${k} a year is ${m0(worst.a.net)} to ${m0(a.net)} after taxes in ${year}, depending on your state.`, `That is up to ${m0(a.net / 12)} a month. See all 50 states.`),
    lead: `On a ${k} salary, a single person takes home ${m0(a.net)} a year (${m0(a.net / 12)} a month) in ${year} in a state with no income tax. In other states it goes down to ${m0(worst.a.net)}. Find your state below.`,
    calc: paycheckForm({ mode: 'salary', year, salary: amount }),
    body: `<section><h2>${k} salary: monthly, weekly and hourly pay</h2>${periodTable(amount, a.net)}
<p class="note">Before state tax. ${m0(a.federal)} of federal income tax and ${m0(fica)} of Social Security and Medicare come out in ${year}, for a single filer with the standard deduction.</p></section>
<section><h2>${k} after taxes in every state</h2>${table(['State', 'State taxes', 'Take-home / year', 'Take-home / month', 'Every 2 weeks'], rank.map(({ st, a: x }) => {
      const own = US_SAL_STATES.includes(st.slug) && PLACE_AMOUNTS.includes(amount);
      return [`<a href="${own ? `${US_SALARY}${st.slug}/${amount}/` : `/paycheck-calculator/${st.slug}/`}">${esc(st.name)}</a>`, m0(usStateTax(x)), `<b>${m0(x.net)}</b>`, m0(x.net / 12), m0(x.net / 26)];
    }))}<p class="note">${usNote(year)} State taxes include employee-paid state payroll premiums.</p></section>
<section><h2>What changes your take-home pay</h2><ul>
<li><b>Married filing jointly on one income:</b> federal tax drops from ${m0(a.federal)} to ${m0(mfj.federal)}, so you keep ${m0(mfj.net)} before state tax.</li>
<li><b>Putting 5% into a 401(k):</b> ${m0(k401.retirement)} goes to retirement, but your pay only falls by ${m0(a.net - k401.net)} because federal tax is lower.</li>
<li><b>A $1,000 raise:</b> you keep about ${m0(raise)} of it before state tax. Your top federal bracket is ${Math.round(r.marginalFederal * 100)}%.</li>
<li><b>${YEARS[0]} or ${YEARS[YEARS.length - 1]}:</b> with no state tax, ${yearsLine('texas', amount)}</li></ul></section>
<section><h2>Nearby salaries</h2>${links([...nearby(SALARY_AMOUNTS, amount).map((x) => [`${m0(x)} after taxes`, `${US_SALARY}${x}/`]), ['All salaries', US_SALARY]])}</section>
<section><h2>Related calculators</h2>${links([['Paycheck calculator', '/paycheck-calculator/'], ['Salary to hourly calculator', '/salary-to-hourly-calculator/'], ['Federal income tax calculator', '/federal-income-tax-calculator/'], [`${k} after tax in Canada`, `${CA_SALARY}${amount}/`]])}</section>`,
    faq: [
      { q: `How much is ${k} a year after taxes per month?`, a: `${m0(a.net / 12)} a month in ${year} for a single filer in a state with no income tax, and ${m0(worst.a.net / 12)} a month in ${worst.st.name}, where ${k} is taxed the most.` },
      { q: `How much is ${k} a year per hour?`, a: `${m2(amount / 2080)} an hour before taxes, at 40 hours a week for 52 weeks. After federal taxes that is about ${m2(a.net / 2080)} an hour.` },
      { q: `How much federal tax do I pay on ${k}?`, a: `${m0(a.federal)} of federal income tax in ${year} as a single filer with the standard deduction, plus ${m0(fica)} of Social Security and Medicare. Together that is ${pct1(r.effectiveRate)} of your salary.` },
    ],
    crumbs: [['Paycheck calculators', '/paycheck-calculator/'], ['Salary after tax', US_SALARY], [k, null]],
    group: 'salary',
  };
}

function usStatePage(slug, amount, year) {
  const st = STATES[slug];
  const k = m0(amount);
  const r = us(year, slug, amount);
  const a = r.annual;
  const noTax = st.tax.type === 'none';
  const rank = usRanking(year, amount);
  // States with the same take-home pay share a position (all the states without income tax are tied).
  const pos = 1 + rank.filter((x) => Math.round(x.a.net) > Math.round(a.net)).length;
  const base = us(year, 'texas', amount).annual;
  const mfj = us(year, slug, amount, { status: 'mfj' }).annual;
  const k401 = us(year, slug, amount, { pretax401kPct: 5 }).annual;
  const raise = us(year, slug, amount + 1000).annual.net - a.net;
  const taxes = [['Federal income tax', a.federal], ['Social Security (6.2%)', a.socialSecurity], ['Medicare (1.45%)', a.medicare], ...(a.state ? [[`${st.name} income tax`, a.state]] : []), ...r.statePayrollItems.filter((i) => i.amount).map((i) => [i.label, i.amount])];
  const stateLine = noTax ? `${st.name} has no state income tax.` : `${st.name} income tax takes ${m0(a.state)}.`;
  const local = st.localTax ? ` Local income tax is not included: ${st.localTax.help || st.localHelp || 'some cities and counties charge one.'}` : '';
  const others = US_SAL_STATES.filter((s) => s !== slug).map((s) => [`${k} in ${STATES[s].name}`, `${US_SALARY}${s}/${amount}/`]);
  return {
    path: `${US_SALARY}${slug}/${amount}/`,
    title: fitTitle(`${k} After Taxes in ${st.name} ${year}`, 'Take-Home Pay', 'Net Pay'),
    h1: `${k} a year after taxes in ${st.name}`,
    description: fitDesc(`${k} a year in ${st.name} is ${m0(a.net)} after taxes in ${year}, or ${m0(a.net / 12)} a month and ${m0(a.net / 26)} every two weeks.`, stateLine),
    lead: `A single person earning ${k} in ${st.name} takes home ${m0(a.net)} a year in ${year}: ${m0(a.net / 12)} a month, or ${m0(a.net / 26)} every two weeks. ${stateLine}`,
    calc: paycheckForm({ state: slug, mode: 'salary', year, salary: amount }),
    body: `<section><h2>Where your ${k} goes</h2>${table(['', 'Per year', 'Per month', 'Share of pay'], [['Gross salary', m0(amount), m0(amount / 12), '100%'], ...taxes.map(([l, v]) => [esc(l), m0(v), m0(v / 12), pct1(v / amount)]), ['<b>Take-home pay</b>', `<b>${m0(a.net)}</b>`, `<b>${m0(a.net / 12)}</b>`, `<b>${pct1(a.net / amount)}</b>`]])}
<p class="note">${year} tax year, single filer, standard deduction, no 401(k) or other deductions.${r.stateProvisional ? ` ${esc(st.name)} has not published its ${year} figures yet, so its latest published ones are used.` : ''}${esc(local)}</p></section>
<section><h2>${k} in ${esc(st.name)} per month, week and hour</h2>${periodTable(amount, a.net)}</section>
<section><h2>How ${esc(st.name)} compares</h2><p>${noTax ? `${esc(st.name)} is one of the states where ${k} goes furthest: with no state income tax, only federal taxes come out.` : `On ${k}, ${esc(st.name)} ranks ${pos} of ${rank.length} (50 states and Washington, D.C.) for take-home pay. You keep ${m0(base.net - a.net)} a year less than in a state with no income tax.`} See <a href="${US_SALARY}${amount}/">${k} after taxes in every state</a>.</p>${links(others)}</section>
<section><h2>What changes your take-home pay in ${esc(st.name)}</h2><ul>
<li><b>Married filing jointly on one income:</b> you take home ${m0(mfj.net)}, ${m0(mfj.net - a.net)} more than a single filer.</li>
<li><b>Putting 5% into a 401(k):</b> ${m0(k401.retirement)} goes to retirement and your pay falls by ${m0(a.net - k401.net)}.</li>
<li><b>A $1,000 raise:</b> you keep about ${m0(raise)} of it.</li>
<li><b>${YEARS[0]} or ${YEARS[YEARS.length - 1]}:</b> ${yearsLine(slug, amount)}</li></ul></section>
<section><h2>${esc(st.name)} tax facts</h2><ul>${st.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
<section><h2>Other salaries in ${esc(st.name)}</h2>${links([...PLACE_AMOUNTS.filter((x) => x !== amount).map((x) => [`${m0(x)} after taxes in ${st.name}`, `${US_SALARY}${slug}/${x}/`]), [`${st.name} paycheck calculator`, `/paycheck-calculator/${slug}/`], [`${st.name} hourly paycheck calculator`, `/hourly-paycheck-calculator/${slug}/`]])}</section>`,
    faq: [
      { q: `How much is ${k} a year after taxes in ${st.name} per month?`, a: `About ${m0(a.net / 12)} a month, or ${m0(a.net / 26)} every two weeks, for a single filer in ${year}.` },
      { q: `How much tax do I pay on ${k} in ${st.name}?`, a: `${m0(a.totalTaxes)} in ${year}: ${m0(a.federal)} of federal income tax, ${m0(a.socialSecurity + a.medicare)} of Social Security and Medicare${noTax ? `, and no ${st.name} income tax` : `, and ${m0(a.state)} of ${st.name} income tax`}${a.statePayroll ? `, plus ${m0(a.statePayroll)} of state payroll premiums` : ''}. That is ${pct1(r.effectiveRate)} of your salary.` },
      { q: `How much is ${k} a year per hour in ${st.name}?`, a: `${m2(amount / 2080)} an hour before taxes and about ${m2(a.net / 2080)} after taxes, at 40 hours a week.` },
    ],
    crumbs: [['Paycheck calculators', '/paycheck-calculator/'], ['Salary after tax', US_SALARY], [k, `${US_SALARY}${amount}/`], [st.name, null]],
    group: 'salary',
  };
}

export function buildUsSalaryPages(year) {
  return [usHub(year), ...SALARY_AMOUNTS.map((a) => usAmountPage(a, year)), ...US_SAL_STATES.flatMap((s) => PLACE_AMOUNTS.map((a) => usStatePage(s, a, year)))];
}

// ---------- Canada ----------

const ca = (year, province, salary, extra = {}) => calculateCanadaPaycheck({ year, province, salary, frequency: 'annual', mode: 'salary', ...extra });
const caProv = (a) => a.provincial + a.healthPremium;
const caPayroll = (a) => a.cpp + a.ei + a.qpip;
const caNote = (year) => `${year} tax year, employment income only, basic personal amounts, no RRSP or other deductions.`;
const caRanking = (year, amount) => PROVINCE_LIST.map((p) => ({ p, a: ca(year, p.slug, amount).annual })).sort((x, y) => y.a.net - x.a.net);
const inProv = (p) => (/territories$/i.test(p.name) ? `the ${p.name}` : p.name);

function caHub(year) {
  const on = ca(year, 'ontario', 70000).annual;
  return {
    path: CA_SALARY,
    title: fitTitle(`Salary After Tax Canada ${year}`, 'Take-Home Pay by Salary', 'Take-Home Pay'),
    h1: 'Salary after tax in Canada',
    description: fitDesc(`Take-home pay for salaries from $30,000 to $200,000 in Canada in ${year}, by province, after income tax, CPP and EI.`, `$70,000 leaves ${m0(on.net)} in Ontario.`),
    lead: `How much of your salary you keep after federal tax, provincial tax, CPP and EI in ${year}. Pick a salary to compare every province and territory.`,
    calc: canadaPaycheckForm({ mode: 'salary', year, salary: 70000 }),
    body: `<section><h2>Salary after tax table (${year})</h2>${table(['Salary', 'Ontario', 'B.C.', 'Alberta', 'Quebec'], SALARY_AMOUNTS.map((s) => [`<a href="${CA_SALARY}${s}/">${m0(s)}</a>`, ...['ontario', 'british-columbia', 'alberta', 'quebec'].map((p) => m0(ca(year, p, s).annual.net))]))}
<p class="note">Yearly take-home pay. ${caNote(year)}</p></section>
<section><h2>Salary after tax by province</h2>${CA_SAL_PROVINCES.map((s) => `<h3>${esc(PROVINCES[s].name)}</h3>${links(PLACE_AMOUNTS.map((a) => [`${m0(a)} after tax in ${PROVINCES[s].name}`, `${CA_SALARY}${s}/${a}/`]))}`).join('')}</section>
<section><h2>Related calculators</h2>${links([['Canada paycheck calculator', CA_BASE], ['Canada hourly pay calculator', CA_HOURLY], ['Canada income tax calculator', '/ca/income-tax-calculator/'], ['RRSP calculator', '/ca/rrsp-calculator/'], ['U.S. salary after tax', US_SALARY]])}</section>`,
    faq: [
      { q: 'How much is $70,000 after tax in Canada?', a: `In ${year}, ${m0(on.net)} a year in Ontario (${m0(on.net / 12)} a month), ${m0(ca(year, 'british-columbia', 70000).annual.net)} in British Columbia, ${m0(ca(year, 'alberta', 70000).annual.net)} in Alberta and ${m0(ca(year, 'quebec', 70000).annual.net)} in Quebec.` },
      { q: 'What is deducted from a salary in Canada?', a: 'Federal income tax, provincial or territorial income tax, Canada Pension Plan contributions (Quebec Pension Plan in Quebec) and Employment Insurance premiums. Quebec workers also pay into the Quebec Parental Insurance Plan.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Salary after tax', null]],
  };
}

function caAmountPage(amount, year) {
  const k = m0(amount);
  const rank = caRanking(year, amount);
  const best = rank[0], worst = rank[rank.length - 1];
  const r = ca(year, 'ontario', amount);
  const a = r.annual;
  const rrsp = ca(year, 'ontario', amount, { pretaxPensionPct: 5 }).annual;
  const raise = ca(year, 'ontario', amount + 1000).annual.net - a.net;
  return {
    path: `${CA_SALARY}${amount}/`,
    title: fitTitle(`${k} After Tax in Canada ${year}`, 'Take-Home by Province', 'Take-Home Pay'),
    h1: `${k} after tax in Canada`,
    description: fitDesc(`${k} after tax in Canada is ${m0(worst.a.net)} to ${m0(best.a.net)} a year in ${year}, depending on your province.`, `In Ontario: ${m0(a.net / 12)} a month.`),
    lead: `A ${k} salary leaves ${m0(a.net)} a year (${m0(a.net / 12)} a month) in Ontario in ${year}, after income tax, CPP and EI. Across Canada it goes from ${m0(worst.a.net)} in ${inProv(worst.p)} to ${m0(best.a.net)} in ${inProv(best.p)}.`,
    calc: canadaPaycheckForm({ mode: 'salary', year, salary: amount }),
    body: `<section><h2>${k} after tax in every province and territory</h2>${table(['Province or territory', 'Income tax', 'CPP + EI', 'Take-home / year', 'Take-home / month', 'Every 2 weeks'], rank.map(({ p, a: x }) => {
      const own = CA_SAL_PROVINCES.includes(p.slug) && PLACE_AMOUNTS.includes(amount);
      return [`<a href="${own ? `${CA_SALARY}${p.slug}/${amount}/` : `${CA_BASE}${p.slug}/`}">${esc(p.name)}</a>`, m0(x.federal + caProv(x)), m0(caPayroll(x)), `<b>${m0(x.net)}</b>`, m0(x.net / 12), m0(x.net / 26)];
    }))}<p class="note">${caNote(year)} Income tax is federal plus provincial, with the Ontario Health Premium. Quebec contributions are QPP, EI and QPIP.</p></section>
<section><h2>${k} salary per month, week and hour (Ontario)</h2>${periodTable(amount, a.net)}</section>
<section><h2>What changes your take-home pay</h2><ul>
<li><b>Where you live:</b> the same ${k} is worth ${m0(best.a.net - worst.a.net)} a year more in ${esc(inProv(best.p))} than in ${esc(inProv(worst.p))}.</li>
<li><b>Putting 5% into an RRSP (Ontario):</b> ${m0(rrsp.retirement)} goes to your savings, but your pay only falls by ${m0(a.net - rrsp.net)} because you pay less income tax.</li>
<li><b>A $1,000 raise (Ontario):</b> you keep about ${m0(raise)} of it.</li></ul></section>
<section><h2>Nearby salaries</h2>${links([...nearby(SALARY_AMOUNTS, amount).map((x) => [`${m0(x)} after tax in Canada`, `${CA_SALARY}${x}/`]), ['All salaries', CA_SALARY]])}</section>
<section><h2>Related calculators</h2>${links([['Canada paycheck calculator', CA_BASE], ['Canada hourly pay calculator', CA_HOURLY], ['Canada income tax calculator', '/ca/income-tax-calculator/'], ['RRSP calculator', '/ca/rrsp-calculator/'], [`${k} after taxes in the U.S.`, `${US_SALARY}${amount}/`]])}</section>`,
    faq: [
      { q: `How much is ${k} after tax per month in Canada?`, a: `In ${year}: ${m0(a.net / 12)} a month in Ontario, ${['british-columbia', 'alberta', 'quebec'].map((s) => `${m0(ca(year, s, amount).annual.net / 12)} in ${PROVINCES[s].name}`).join(', ').replace(/, (\$[\d,]+ in Quebec)$/, ' and $1')}.` },
      { q: `How much tax do I pay on ${k} in Canada?`, a: `In Ontario, ${m0(a.federal)} of federal tax and ${m0(caProv(a))} of provincial tax (with the health premium) in ${year}, plus ${m0(a.cpp)} of CPP and ${m0(a.ei)} of EI. Other provinces charge different rates.` },
      { q: `How much is ${k} a year per hour?`, a: `${m2(amount / 2080)} an hour before tax, at 40 hours a week for 52 weeks, and about ${m2(a.net / 2080)} after tax in Ontario.` },
    ],
    crumbs: [['Canada', CA_BASE], ['Salary after tax', CA_SALARY], [k, null]],
  };
}

function caProvincePage(slug, amount, year) {
  const p = PROVINCES[slug];
  const isQc = slug === 'quebec';
  const k = m0(amount);
  const r = ca(year, slug, amount);
  const a = r.annual;
  const rank = caRanking(year, amount);
  const pos = rank.findIndex((x) => x.p.slug === slug) + 1;
  const ref = rank[pos === 1 ? rank.length - 1 : 0];
  const rrsp = ca(year, slug, amount, { pretaxPensionPct: 5 }).annual;
  const raise = ca(year, slug, amount + 1000).annual.net - a.net;
  const totalTax = a.totalTaxes;
  const rows = [['Federal income tax', a.federal], [`${p.name} income tax`, a.provincial], ...(a.healthPremium ? [['Ontario Health Premium', a.healthPremium]] : []), [`${r.pensionLabel} contributions`, a.cpp], ['EI premiums', a.ei], ...(a.qpip ? [['QPIP premiums', a.qpip]] : [])];
  return {
    path: `${CA_SALARY}${slug}/${amount}/`,
    title: fitTitle(`${k} After Tax in ${p.name} ${year}`, 'Take-Home Pay', 'Net Pay'),
    h1: `${k} after tax in ${p.name}`,
    description: fitDesc(`${k} after tax in ${p.name} is ${m0(a.net)} a year in ${year}, or ${m0(a.net / 12)} a month and ${m0(a.net / 26)} every two weeks.`, `After income tax, ${r.pensionLabel} and EI.`),
    lead: `A ${k} salary in ${p.name} leaves ${m0(a.net)} a year in ${year}: ${m0(a.net / 12)} a month, or ${m0(a.net / 26)} every two weeks. Income tax, ${r.pensionLabel} and EI${isQc ? ' and QPIP' : ''} take the other ${m0(totalTax)}.`.replace('QPP and EI and QPIP', 'QPP, EI and QPIP'),
    calc: canadaPaycheckForm({ province: slug, mode: 'salary', year, salary: amount }),
    body: `<section><h2>Where your ${k} goes</h2>${table(['', 'Per year', 'Per month', 'Share of pay'], [['Gross salary', m0(amount), m0(amount / 12), '100%'], ...rows.map(([l, v]) => [esc(l), m0(v), m0(v / 12), pct1(v / amount)]), ['<b>Take-home pay</b>', `<b>${m0(a.net)}</b>`, `<b>${m0(a.net / 12)}</b>`, `<b>${pct1(a.net / amount)}</b>`]])}
<p class="note">${caNote(year)}</p></section>
<section><h2>${k} in ${esc(p.name)} per month, week and hour</h2>${periodTable(amount, a.net)}</section>
<section><h2>How ${esc(p.name)} compares</h2><p>On ${k}, ${esc(p.name)} ranks ${pos} of ${rank.length} provinces and territories for take-home pay. You keep ${m0(Math.abs(ref.a.net - a.net))} a year ${pos === 1 ? 'more' : 'less'} than in ${esc(inProv(ref.p))}. See <a href="${CA_SALARY}${amount}/">${k} after tax in every province</a>.</p>${links(CA_SAL_PROVINCES.filter((s) => s !== slug).map((s) => [`${k} in ${PROVINCES[s].name}`, `${CA_SALARY}${s}/${amount}/`]))}</section>
<section><h2>What changes your take-home pay in ${esc(p.name)}</h2><ul>
<li><b>Putting 5% into an RRSP:</b> ${m0(rrsp.retirement)} goes to your savings and your pay falls by ${m0(a.net - rrsp.net)}, because you save ${m0(rrsp.retirement - (a.net - rrsp.net))} of income tax.</li>
<li><b>A $1,000 raise:</b> you keep about ${m0(raise)} of it.</li></ul></section>
<section><h2>${esc(p.name)} tax facts</h2><ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
<section><h2>Other salaries in ${esc(p.name)}</h2>${links([...PLACE_AMOUNTS.filter((x) => x !== amount).map((x) => [`${m0(x)} after tax in ${p.name}`, `${CA_SALARY}${slug}/${x}/`]), [`${p.name} paycheck calculator`, `${CA_BASE}${slug}/`], [`${p.name} hourly paycheck calculator`, `${CA_HOURLY}${slug}/`]])}</section>`,
    faq: [
      { q: `How much is ${k} after tax in ${p.name} per month?`, a: `About ${m0(a.net / 12)} a month, or ${m0(a.net / 26)} every two weeks, in ${year}.` },
      { q: `How much tax do I pay on ${k} in ${p.name}?`, a: `${m0(a.federal)} of federal income tax and ${m0(caProv(a))} of ${p.name} tax${a.healthPremium ? ' (including the Ontario Health Premium)' : ''} in ${year}. ${r.pensionLabel} and EI${a.qpip ? ', with QPIP,' : ''} take another ${m0(caPayroll(a))}.` },
      { q: `How much is ${k} a year per hour in ${p.name}?`, a: `${m2(amount / 2080)} an hour before tax and about ${m2(a.net / 2080)} after tax, at 40 hours a week.` },
    ],
    crumbs: [['Canada', CA_BASE], ['Salary after tax', CA_SALARY], [k, `${CA_SALARY}${amount}/`], [p.name, null]],
  };
}

export function buildCaSalaryPages(year) {
  return [caHub(year), ...SALARY_AMOUNTS.map((a) => caAmountPage(a, year)), ...CA_SAL_PROVINCES.flatMap((s) => PLACE_AMOUNTS.map((a) => caProvincePage(s, a, year)))]
    .map((p) => ({ ...p, region: 'ca', group: 'ca' }));
}
