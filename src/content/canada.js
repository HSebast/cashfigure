// Canada section (/ca/): paycheck calculator for Canada, one page per province and territory, and an hourly page.
// Every number on these pages is computed from src/data/canada.js with the same engine the browser uses.
import { PROVINCES, PROVINCE_LIST, CA_FEDERAL } from '../data/canada.js';
import { calculateCanadaPaycheck, CA_FREQUENCIES } from '../canada.js';
import { select, num } from '../forms.js';
import { caSalaryPath } from './salary-after-tax.js';

const cad0 = (n) => '$' + Math.round(n).toLocaleString('en-CA');
const pct2 = (n) => (n * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const CA_BASE = '/ca/paycheck-calculator/';
export const CA_HOURLY = '/ca/hourly-paycheck-calculator/';

function caResultsBlock() {
  return `<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per paycheck</span></span><strong data-out="netPer">$0</strong><span class="sub"><span data-out="netAnnual">$0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per paycheck</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i>Federal income tax</td><td data-out="per.federal"></td><td data-out="annual.federal"></td></tr>
      <tr class="tax"><td><i class="dot st"></i><span data-out="provLabel">Provincial income tax</span></td><td data-out="per.provincial"></td><td data-out="annual.provincial"></td></tr>
      <tr class="tax" data-row="healthPremium"><td><i class="dot stp"></i>Ontario Health Premium</td><td data-out="per.healthPremium"></td><td data-out="annual.healthPremium"></td></tr>
      <tr class="tax"><td><i class="dot ss"></i><span data-out="pensionLabel">CPP</span> contributions</td><td data-out="per.cpp"></td><td data-out="annual.cpp"></td></tr>
      <tr class="tax"><td><i class="dot med"></i>EI premiums</td><td data-out="per.ei"></td><td data-out="annual.ei"></td></tr>
      <tr class="tax" data-row="qpip"><td><i class="dot loc"></i>QPIP premiums</td><td data-out="per.qpip"></td><td data-out="annual.qpip"></td></tr>
      <tr data-row="retirement"><td><i class="dot ret"></i>RRSP / pension (pre-tax)</td><td data-out="per.retirement"></td><td data-out="annual.retirement"></td></tr>
      <tr data-row="postTax"><td><i class="dot pt"></i>After-tax deductions</td><td data-out="per.postTax"></td><td data-out="annual.postTax"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
    </tbody>
  </table>
  <p class="meta">Income tax rate (average): <b data-out="effective"></b> · Combined marginal rate: <b data-out="marginal"></b></p>
</div>`;
}

/** Canadian paycheck form. province: fixed slug, or null for a dropdown. */
export function canadaPaycheckForm({ province = null, mode = 'salary', year, salary = 60000 }) {
  const p = province ? PROVINCES[province] : null;
  const provField = p
    ? `<input type="hidden" name="province" value="${p.slug}">`
    : select('province', 'Province or territory', Object.fromEntries(PROVINCE_LIST.map((x) => [x.slug, x.name])), 'ontario');
  return `<form class="calc" data-calc="ca-paycheck" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Annual salary', salary, { prefix: '$', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', 25, { prefix: '$', step: '0.01' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Regular hours per week', 40, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5', help: 'Paid at time-and-a-half.' })}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(CA_FREQUENCIES).map(([k, v]) => [k, v.label])), 'biweekly')}
    ${provField}
    <input type="hidden" name="year" value="${year}">
  </div>
  <details class="more">
    <summary>RRSP, deductions &amp; more</summary>
    <div class="grid">
      ${num('pretaxPensionPct', 'RRSP / pension contribution', 0, { suffix: '%', step: '0.5', help: 'Group RRSP or registered pension taken from your pay.' })}
      ${num('postTaxPerCheck', 'After-tax deductions per paycheck', 0, { prefix: '$', step: '1' })}
      ${num('dependants', 'Dependent children (Ontario only)', 0, { step: '1', help: 'Raises the Ontario tax reduction for lower incomes.' })}
    </div>
  </details>
</form>
${caResultsBlock()}`;
}

function bracketRows(brackets) {
  let lower = 0;
  return brackets.map(([upper, rate]) => {
    const range = upper === Infinity ? `${cad0(lower)}+` : `${cad0(lower)} – ${cad0(upper)}`;
    lower = upper;
    return `<tr><td>${pct2(rate)}</td><td>${range}</td></tr>`;
  }).join('');
}

function federalTable(year) {
  const f = CA_FEDERAL[year];
  return `<div class="table-wrap"><table class="data"><caption>${year} federal income tax brackets (taxable income)</caption>
<thead><tr><th>Rate</th><th>Taxable income</th></tr></thead><tbody>${bracketRows(f.brackets)}</tbody></table></div>
<p class="note">Basic personal amount ${cad0(f.bpa.max)} (reduced to ${cad0(f.bpa.min)} for net income above ${cad0(f.bpa.phaseEnd)}). Source: ${esc(f.source)}.</p>`;
}

function provinceTable(p, year) {
  const y = p.years[year];
  const bpa = y.bpa === 'federal' ? `${cad0(CA_FEDERAL[year].bpa.max)} (same as federal)` : cad0(y.bpa);
  return `<div class="table-wrap"><table class="data"><caption>${year} ${esc(p.name)} income tax brackets (taxable income)</caption>
<thead><tr><th>Rate</th><th>Taxable income</th></tr></thead><tbody>${bracketRows(y.brackets)}</tbody></table></div>
<p class="note">${esc(p.name)} basic personal amount: ${bpa}. Source: ${esc(y.source)}.</p>`;
}

function salaryExamples(province, year) {
  const rows = [30000, 40000, 50000, 60000, 75000, 100000, 150000].map((salary) => {
    const r = calculateCanadaPaycheck({ year, province, frequency: 'biweekly', mode: 'salary', salary });
    const a = r.annual;
    const href = caSalaryPath(salary, province);
    return `<tr><td>${href ? `<a href="${href}">${cad0(salary)}</a>` : cad0(salary)}</td><td>${cad0(a.federal)}</td><td>${cad0(a.provincial + a.healthPremium)}</td><td>${cad0(a.cpp + a.ei + a.qpip)}</td><td><b>${cad0(a.net)}</b></td><td>${cad0(r.perCheck.net)}</td></tr>`;
  });
  const isQc = province === 'quebec';
  return `<div class="table-wrap"><table class="data">
<thead><tr><th>Salary</th><th>Federal tax</th><th>${isQc ? 'Quebec tax' : 'Provincial tax'}</th><th>${isQc ? 'QPP, EI, QPIP' : 'CPP + EI'}</th><th>Take-home / year</th><th>Every 2 weeks</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div>
<p class="note">${year} tax year, employment income only, basic personal amounts, no RRSP or other deductions.</p>`;
}

export function hourlyExamples(province, year) {
  const rows = [17, 18, 20, 22, 25, 30, 40].map((rate) => {
    const r = calculateCanadaPaycheck({ year, province, frequency: 'weekly', mode: 'hourly', rate, hoursPerWeek: 40 });
    return `<tr><td>$${rate.toFixed(2)}</td><td>${cad0(r.annual.gross)}</td><td><b>${cad0(r.perCheck.net)}</b></td><td>${cad0(r.annual.net)}</td></tr>`;
  });
  return `<div class="table-wrap"><table class="data">
<thead><tr><th>Hourly rate</th><th>Gross / year</th><th>Take-home / week</th><th>Take-home / year</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div>
<p class="note">${year} tax year, 40 hours a week, 52 weeks, no RRSP or other deductions.</p>`;
}

function payrollFaq(year) {
  const f = CA_FEDERAL[year];
  return {
    q: 'How much CPP and EI comes off my paycheque?',
    a: `In ${year}, CPP is ${pct2(f.cpp.rate)} of your earnings between ${cad0(f.cpp.exemption)} and ${cad0(f.cpp.ympe)}, plus a second contribution (CPP2) of ${pct2(f.cpp.rate2)} on earnings between ${cad0(f.cpp.ympe)} and ${cad0(f.cpp.yampe)}. EI premiums are ${pct2(f.ei.rate)} of earnings up to ${cad0(f.ei.maxInsurable)} (${pct2(f.ei.quebecRate)} in Quebec). Once you reach those maximums, the deductions stop for the rest of the year.`,
  };
}

export const provLinks = (base, suffix) => `<ul class="link-grid">${PROVINCE_LIST.map((p) => `<li><a href="${base}${p.slug}/">${esc(p.name)} ${suffix}</a></li>`).join('')}</ul>`;

function provincePage(p, year, label) {
  const y = p.years[year];
  const isQc = p.slug === 'quebec';
  const ex = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'biweekly', mode: 'salary', salary: 60000 });
  const ex20 = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'weekly', mode: 'hourly', rate: 20, hoursPerWeek: 40 });
  const a = ex.annual;
  const top = y.brackets[y.brackets.length - 1][1];
  const faq = [
    {
      q: `How much is $60,000 a year after taxes in ${p.name}?`,
      a: `In ${year}, a $60,000 salary in ${p.name} leaves about ${cad0(a.net)} a year, or ${cad0(ex.perCheck.net)} every two weeks. That is after ${cad0(a.federal)} of federal income tax, ${cad0(a.provincial)} of ${isQc ? 'Quebec' : p.name} income tax${a.healthPremium ? `, ${cad0(a.healthPremium)} of Ontario Health Premium` : ''}, ${cad0(a.cpp)} of ${ex.pensionLabel} contributions and ${cad0(a.ei)} of EI premiums${a.qpip ? ` and ${cad0(a.qpip)} of QPIP premiums` : ''}.`,
    },
    {
      q: `How much is $20 an hour after taxes in ${p.name}?`,
      a: `Working 40 hours a week, $20 an hour is $41,600 a year before taxes. In ${p.name} you would take home about ${cad0(ex20.perCheck.net)} a week, or ${cad0(ex20.annual.net)} a year, in ${year}.`,
    },
    {
      q: `What are the ${p.name} income tax rates for ${year}?`,
      a: `${p.name} taxes income from ${pct2(y.brackets[0][1])} on the first ${cad0(y.brackets[0][0])} of taxable income up to ${pct2(top)} on the highest bracket. These rates are on top of federal income tax, which runs from 14% to 33%.`,
    },
    payrollFaq(year),
    {
      q: 'Why is my real paycheque a little different from this estimate?',
      a: 'Employers withhold using the CRA payroll formulas and the amounts you claim on your TD1 forms, which can differ slightly from your actual tax for the year. Benefits, union dues and other deductions also change your pay. Use this as a close estimate and check your pay stub for exact amounts.',
    },
  ];
  const body = `
<section><h2>How your ${esc(p.name)} paycheque is calculated</h2>
<ol class="steps">
<li><b>Gross pay.</b> Your salary divided by the number of pay periods, or your hourly rate times your hours (overtime at 1.5×).</li>
<li><b>${ex.pensionLabel} and EI.</b> ${isQc ? 'Quebec Pension Plan (6.30% up to $76,700, plus 4% up to $87,400), EI at 1.29% and the Quebec Parental Insurance Plan at 0.43%.' : 'Canada Pension Plan (5.75% between $3,500 and $76,700, plus 4% up to $87,400) and Employment Insurance (1.64% up to $70,800).'}</li>
<li><b>Federal income tax.</b> Federal brackets from 14% to 33%, minus credits for the basic personal amount, the Canada employment amount, and your ${ex.pensionLabel} and EI contributions.${isQc ? ' Quebec residents then get a 16.5% abatement.' : ''}</li>
<li><b>${isQc ? 'Quebec' : esc(p.name)} income tax.</b> ${esc(p.facts[0])}</li>
${y.healthPremium ? '<li><b>Ontario Health Premium.</b> Up to $900 a year, based on taxable income.</li>' : ''}
</ol></section>
<section><h2>${esc(p.name)} salary after taxes: examples</h2>${salaryExamples(p.slug, year)}</section>
<section><h2>${esc(p.name)} hourly pay after taxes: examples</h2>${hourlyExamples(p.slug, year)}</section>
<section><h2>What to know about ${esc(p.name)} payroll taxes</h2><ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
<section><h2>${esc(p.name)} tax brackets used in this calculator</h2>${provinceTable(p, year)}</section>
<section><h2>Federal tax brackets</h2>${federalTable(year)}</section>
<section><h2>More ${esc(p.name)} calculators</h2><ul class="link-grid"><li><a href="/ca/mortgage-calculator/${p.slug}/">${esc(p.name)} mortgage calculator</a></li><li><a href="${CA_HOURLY}${p.slug}/">${esc(p.name)} hourly paycheck calculator</a></li><li><a href="/ca/overtime-calculator/${p.slug}/">${esc(p.name)} overtime calculator</a></li></ul></section>
<section><h2>Other provinces and territories</h2>${provLinks(CA_BASE, 'paycheck calculator')}</section>`;
  return {
    path: `${CA_BASE}${p.slug}/`,
    title: `${p.name} Paycheck Calculator ${label} – Take-Home Pay After Tax`,
    h1: `${p.name} Paycheck Calculator`,
    description: `Free ${p.name} paycheque calculator for ${label}. See your take-home pay after federal and ${isQc ? 'Quebec' : 'provincial'} tax, ${ex.pensionLabel} and EI, for salary or hourly pay.`,
    lead: `Use this free ${p.name} paycheck calculator to see your take-home pay after federal tax, ${isQc ? 'Quebec' : p.name} tax, ${ex.pensionLabel} and EI. Works for salary and hourly jobs, updated with the official ${label} figures.`,
    calc: canadaPaycheckForm({ province: p.slug, mode: 'salary', year }),
    body,
    faq,
    crumbs: [['Canada', CA_BASE], [p.name, null]],
  };
}

export function buildCanadaPages(year) {
  const label = String(year);
  const comparison = PROVINCE_LIST.map((p) => ({ p, r: calculateCanadaPaycheck({ year, province: p.slug, frequency: 'biweekly', mode: 'salary', salary: 60000 }) }))
    .sort((x, y) => y.r.annual.net - x.r.annual.net);
  const compareTable = `<div class="table-wrap"><table class="data">
<thead><tr><th>Province or territory</th><th>Take-home / year</th><th>Every 2 weeks</th><th>Income tax rate</th></tr></thead>
<tbody>${comparison.map(({ p, r }) => `<tr><td><a href="${CA_BASE}${p.slug}/">${esc(p.name)}</a></td><td><b>${cad0(r.annual.net)}</b></td><td>${cad0(r.perCheck.net)}</td><td>${pct1(r.effectiveRate)}</td></tr>`).join('')}</tbody></table></div>
<p class="note">${year}, $60,000 salary, employment income only, no RRSP or other deductions. Income tax rate = federal and provincial income tax (and Ontario Health Premium) as a share of gross pay.</p>`;
  const best = comparison[0], worst = comparison[comparison.length - 1];
  const fed = CA_FEDERAL[year];
  const hub = {
    path: CA_BASE,
    title: `Canada Paycheck Calculator ${label} – Take-Home Pay by Province`,
    h1: 'Canada Paycheck Calculator',
    description: `Free Canadian paycheque calculator for ${label}. Pick your province or territory and see your take-home pay after federal and provincial tax, CPP and EI.`,
    lead: 'Enter your pay and pick your province or territory to see what lands in your bank account each payday, after federal tax, provincial tax, CPP and EI.',
    calc: canadaPaycheckForm({ mode: 'salary', year }),
    body: `<section><h2>Paycheck calculators by province and territory</h2>${provLinks(CA_BASE, 'paycheck calculator')}</section>
<section><h2>$60,000 after taxes in every province</h2>${compareTable}</section>
<section><h2>Federal tax brackets</h2>${federalTable(year)}</section>`,
    faq: [
      {
        q: 'Which province has the lowest income tax?',
        a: `On a $60,000 salary in ${year}, take-home pay is highest in ${best.p.name} (${cad0(best.r.annual.net)} a year) and lowest in ${worst.p.name} (${cad0(worst.r.annual.net)}). The ranking changes with income, so check your own salary in the calculator.`,
      },
      payrollFaq(year),
      {
        q: 'What is the basic personal amount?',
        a: `It is the income you can earn before paying income tax. In ${year} the federal amount is ${cad0(fed.bpa.max)} (lower for net income above ${cad0(fed.bpa.phaseStart)}), and each province and territory sets its own.`,
      },
    ],
    crumbs: [['Canada', null]],
  };
  const hourly = {
    path: CA_HOURLY,
    title: `Hourly Paycheck Calculator Canada ${label} – Free, After Tax`,
    h1: 'Hourly Paycheck Calculator (Canada)',
    description: `Free Canadian hourly pay calculator for ${label}. Enter your hourly wage, hours and overtime to see your weekly take-home pay after tax, CPP and EI in your province.`,
    lead: 'Enter your hourly wage, the hours you work and any overtime to see your take-home pay per paycheque after federal tax, provincial tax, CPP and EI.',
    calc: canadaPaycheckForm({ mode: 'hourly', year }),
    body: `<section><h2>Hourly pay after taxes: examples (Ontario)</h2>${hourlyExamples('ontario', year)}</section>
<section><h2>Hourly pay after taxes: examples (Alberta)</h2>${hourlyExamples('alberta', year)}</section>
<section><h2>How hourly paycheques are calculated</h2><ol class="steps"><li>Regular pay = hourly rate × regular hours.</li><li>Overtime pay = hourly rate × 1.5 × overtime hours. Most provinces require time and a half after 40 or 44 hours a week; some also have daily overtime rules.</li><li>Taxes, CPP and EI are figured on a yearly basis and divided back into each paycheque.</li></ol></section>
<section><h2>Hourly pay and minimum wage by province</h2>${provLinks(CA_HOURLY, 'hourly pay')}</section>`,
    faq: [
      { q: 'How do I calculate my paycheque from my hourly wage?', a: 'Multiply your hourly wage by the hours you work in a pay period, add overtime at 1.5× your wage, then subtract federal and provincial income tax, CPP and EI. This calculator does all of that for you.' },
      { q: 'How much is $25 an hour after taxes in Canada?', a: `Working 40 hours a week, $25 an hour is $52,000 a year before taxes. In Ontario you would take home about ${cad0(calculateCanadaPaycheck({ year, province: 'ontario', mode: 'hourly', rate: 25, hoursPerWeek: 40, frequency: 'weekly' }).perCheck.net)} a week in ${year}.` },
      payrollFaq(year),
    ],
    crumbs: [['Canada', CA_BASE], ['Hourly paycheck calculator', null]],
  };
  return [hub, ...PROVINCE_LIST.map((p) => provincePage(p, year, label)), hourly].map((pg) => ({ ...pg, region: 'ca', group: 'ca' }));
}

/** Short summary for the methodology page. */
export function canadaMethodology(year) {
  const rows = PROVINCE_LIST.map((p) => `<li><b>${esc(p.name)}:</b> ${esc(p.years[year].source)}.</li>`).join('');
  return `<section id="canada"><h2>Canada</h2><ol class="steps">
<li>Gross pay is turned into a yearly amount (salary, or hourly rate × hours × 52 weeks, with overtime at 1.5×).</li>
<li>CPP (or QPP in Quebec) is charged on earnings between the basic exemption and the yearly maximum, plus the second contribution (CPP2) up to the additional maximum. EI (and QPIP in Quebec) is charged up to the maximum insurable earnings.</li>
<li>Taxable income is gross pay minus RRSP or pension contributions taken from pay and the enhanced part of CPP/QPP, which is deductible.</li>
<li>Federal tax uses the CRA brackets minus non-refundable credits at the lowest rate: basic personal amount, Canada employment amount, base CPP/QPP contributions, EI and QPIP premiums. Quebec residents get the 16.5% federal abatement.</li>
<li>Provincial and territorial tax uses each jurisdiction's brackets and basic personal amount, plus the Ontario surtax, Ontario Health Premium and Ontario tax reduction, the B.C. tax reduction, the Manitoba basic amount phase-out and the Alberta supplemental credit. Quebec tax uses the deduction for workers and the basic personal amount.</li>
</ol>
<p>Not included: other credits and deductions you may claim on your return (tuition, medical, spousal and dependant amounts outside Ontario, union dues), low-income reductions in some provinces, and Quebec's health and refundable credits.</p>
<ul><li><b>Federal, CPP, EI:</b> ${esc(CA_FEDERAL[year].source)}.</li>${rows}</ul></section>`;
}

