// Per-state bonus tax and 1099 (self-employment) pages, for states with an income tax.
// Numbers come from the state's tax rules; bonus withholding rules come from src/data/bonus-rules.js.
import { BONUS_LOCAL } from './local-notes.js';
import { BONUS_RULES, ESTIMATED_DATES } from '../data/bonus-rules.js';
import { calculateBonus, calculateSelfEmployment, calculatePaycheck, stateIncomeTax, stateBonusTax } from '../engine.js';
import { bonusForm, selfEmploymentForm } from '../forms.js';
import { relatedLinks } from './state-tools.js';
import { fitTitle, fitDesc } from './seo.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const pct0 = (n) => Math.round(n * 100) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** State tax on the next dollars at a given salary (single filer). */
function marginalState(slug, year, salary) {
  const a = stateIncomeTax({ state: slug, year, status: 'single', wages: salary, exemptions: 1 }).tax;
  const b = stateIncomeTax({ state: slug, year, status: 'single', wages: salary + 5000, exemptions: 1 }).tax;
  return (b - a) / 5000;
}

function bonusMethodText(st, year) {
  const rule = BONUS_RULES[st.slug];
  const m60 = marginalState(st.slug, year, 60000);
  const m150 = marginalState(st.slug, year, 150000);
  const flatTax = Math.abs(m60 - m150) < 0.0005;
  if (rule) return rule.how;
  if (flatTax) return `${st.name} has a flat income tax, so a bonus is taxed at the same ${+(m60 * 100).toFixed(2)}% as the rest of your pay. There is no separate bonus rate.`;
  return `${st.name} does not publish a separate bonus rate. Employers either add the bonus to a regular paycheck or withhold on it with the state's regular tables. Either way, your real ${st.name} tax on a bonus is the tax on your top dollars of income: about ${pct1(m60)} at a $60,000 salary and ${pct1(m150)} at $150,000.`;
}

export function stateBonusPage(st, year, YEAR_LABEL) {
  const rule = BONUS_RULES[st.slug];
  const ex = calculateBonus({ year, state: st.slug, bonus: 5000, ytdWages: 50000, salary: 60000 });
  const rows = [1000, 2500, 5000, 10000, 25000].map((bonus) => {
    const r = calculateBonus({ year, state: st.slug, bonus, ytdWages: 50000, salary: 60000 });
    return `<tr><td>${usd0(bonus)}</td><td>${usd0(r.federal)}</td><td>${usd0(r.socialSecurity + r.medicare)}</td><td>${usd0(r.state)}</td><td><b>${usd0(r.net)}</b></td><td>${pct0(r.net / bonus)}</td></tr>`;
  }).join('');

  // Withheld vs. what the bonus really adds to the state tax bill, at three salaries.
  const cmpRows = [40000, 75000, 150000].map((salary) => {
    const actual = stateBonusTax({ state: st.slug, year, bonus: 5000, salary, federal: 0 });
    const real = stateIncomeTax({ state: st.slug, year, status: 'single', wages: salary + 5000, exemptions: 1 }).tax - stateIncomeTax({ state: st.slug, year, status: 'single', wages: salary, exemptions: 1 }).tax;
    const withheld = rule && rule.fedShare ? 5000 * 0.22 * rule.fedShare : actual.amount;
    const diff = withheld - real;
    return `<tr><td>${usd0(salary)}</td><td>${usd0(withheld)}</td><td>${usd0(real)}</td><td>${Math.abs(diff) < 5 ? 'About even' : diff > 0 ? `${usd0(diff)} back` : `${usd0(-diff)} more due`}</td></tr>`;
  }).join('');
  const withholdingSection = rule
    ? `<section><h2>Bonus withholding vs. your real ${esc(st.name)} tax</h2>
<p>A flat bonus rate is only withholding. When you file, ${esc(st.name)} taxes the bonus at your normal rates, so you may get some back or owe a little more. For a $5,000 bonus:</p>
<div class="table-wrap"><table class="data"><thead><tr><th>Salary</th><th>${esc(st.name)} withheld</th><th>Real ${esc(st.name)} tax on the bonus</th><th>At tax time</th></tr></thead><tbody>${cmpRows}</tbody></table></div>
<p class="note">${year}, single filer, standard deduction. Real tax is the extra ${esc(st.name)} income tax the bonus adds to your year.</p></section>`
    : `<section><h2>${esc(st.name)} tax on a $5,000 bonus at different salaries</h2>
<div class="table-wrap"><table class="data"><thead><tr><th>Salary</th><th>${esc(st.name)} tax on the bonus</th><th>Rate on the bonus</th></tr></thead><tbody>${[40000, 75000, 150000, 300000].map((salary) => {
      const t = stateBonusTax({ state: st.slug, year, bonus: 5000, salary }).amount;
      return `<tr><td>${usd0(salary)}</td><td>${usd0(t)}</td><td>${pct1(t / 5000)}</td></tr>`;
    }).join('')}</tbody></table></div>
<p class="note">${year}, single filer, standard deduction. The rate is the extra ${esc(st.name)} income tax the bonus adds to your year${st.localTax ? ', not counting local tax' : ''}.</p></section>`;

  const faq = [
    { q: `How much is a $5,000 bonus after taxes in ${st.name}?`, a: `With a $60,000 salary, a $5,000 bonus in ${st.name} leaves about ${usd0(ex.net)} after ${usd0(ex.federal)} of federal withholding (22%), ${usd0(ex.socialSecurity + ex.medicare)} of Social Security and Medicare and ${usd0(ex.state)} of ${st.name} tax${ex.statePayroll ? ' and payroll premiums' : ''}.` },
    { q: `What is the ${st.name} bonus tax rate?`, a: bonusMethodText(st, year) },
    { q: 'Will I get my bonus withholding back?', a: `Possibly some of it. Withholding is a prepayment. When you file, your bonus is taxed with the rest of your income at your normal federal and ${st.name} rates. If your federal bracket is below 22%, part of the federal withholding comes back as a refund.` },
  ];

  const body = `
<section><h2>How ${esc(st.name)} taxes bonuses</h2>
<p>${esc(bonusMethodText(st, year))}</p>
<p>The federal government withholds a flat 22% on bonuses up to $1 million, plus 6.2% Social Security (until you reach the yearly limit) and 1.45% Medicare.${st.payroll ? ` ${esc(st.name)} payroll premiums (${esc(Object.values(st.payroll)[0].map((p) => p.label).join(', '))}) also apply to bonuses.` : ''}${st.localTax ? ` Local income tax may also apply: ${esc(st.localTax.help || st.localHelp)}` : ''}</p></section>
<section><h2>${esc(st.name)} bonus after taxes: examples</h2>
<div class="table-wrap"><table class="data"><thead><tr><th>Bonus</th><th>Federal (22%)</th><th>Social Security &amp; Medicare</th><th>${esc(st.name)}</th><th>You keep</th><th>Share kept</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">${year}, single filer with a $60,000 salary and $50,000 earned so far this year${st.localTax ? ', no local tax' : ''}.</p></section>
${withholdingSection}
${BONUS_LOCAL[st.slug] ? BONUS_LOCAL[st.slug](year) : ''}
${relatedLinks(st, 'bonus')}`;

  return {
    path: `/bonus-tax-calculator/${st.slug}/`,
    title: fitTitle(`${st.name} Bonus Tax Calculator ${year}`, `Keep ${usd0(ex.net)} of $5,000`, `Keep ${usd0(ex.net)} of $5k`, 'Free'),
    h1: `${st.name} Bonus Tax Calculator`,
    description: fitDesc(`Free ${st.name} bonus tax calculator. A $5,000 bonus leaves about ${usd0(ex.net)} after the 22% federal rate, FICA and ${st.name} tax.`, 'Enter yours to see exactly what you keep.'),
    lead: `Find out what your bonus is worth after federal, ${st.name} and FICA taxes. ${rule ? rule.how : bonusMethodText(st, year).split(/(?<!D\.C)\. /)[0].replace(/\.$/, '') + '.'}`,
    calc: bonusForm({ year, state: st.slug }),
    body,
    faq,
    group: 'state-bonus',
    navLabel: `${st.name} bonus`,
    crumbs: [['Bonus tax calculator', '/bonus-tax-calculator/'], [st.name, null]],
  };
}

export function stateSelfEmploymentPage(st, year, YEAR_LABEL) {
  const rows = [25000, 40000, 60000, 80000, 100000, 150000].map((net) => {
    const r = calculateSelfEmployment({ year, status: 'single', state: st.slug, net });
    return `<tr><td>${usd0(net)}</td><td>${usd0(r.seTax)}</td><td>${usd0(r.federal)}</td><td>${usd0(r.state)}</td><td><b>${usd0(r.total)}</b></td><td>${pct1(r.setAsidePct)}</td><td>${usd0(r.quarterly)}</td></tr>`;
  }).join('');
  const se60 = calculateSelfEmployment({ year, status: 'single', state: st.slug, net: 60000 });
  const w2 = calculatePaycheck({ year, state: st.slug, status: 'single', frequency: 'biweekly', mode: 'salary', salary: 60000 });
  const w2Taxes = w2.annual.totalTaxes;
  const payrollLabels = st.payroll ? Object.values(st.payroll)[0].map((p) => p.label).join(', ') : '';
  const estimated = ESTIMATED_DATES[st.slug] || `${st.name} collects its own estimated tax, separate from the IRS. Most states use the same April, June, September and January due dates as the federal schedule; check the ${st.name} tax agency for exact dates and the minimum amount that requires payments.`;
  const qbi = st.qbiFlowsThrough
    ? `${st.name} starts from federal taxable income, so the federal 20% qualified business income (QBI) deduction also lowers your ${st.name} tax.`
    : `${st.name} does not allow the federal 20% qualified business income (QBI) deduction, so your ${st.name} tax is figured on your net profit minus half of your self-employment tax.`;

  const faq = [
    { q: `How much should I set aside for taxes on 1099 income in ${st.name}?`, a: `A single filer with $60,000 of net self-employment income in ${st.name} owes about ${usd0(se60.total)} in ${year}: ${usd0(se60.seTax)} of self-employment tax, ${usd0(se60.federal)} of federal income tax and ${usd0(se60.state)} of ${st.name} income tax. That is ${pct1(se60.setAsidePct)} of net income, or about ${usd0(se60.quarterly)} per quarter.` },
    { q: `Do I pay ${st.name} income tax on 1099 income?`, a: `Yes. ${st.facts[0]} Self-employment income is taxed like wages, but no employer withholds it, so you pay it yourself with estimated payments. ${qbi}` },
    { q: `When are ${st.name} estimated tax payments due?`, a: estimated },
    { q: `Is it better to be a W-2 employee or 1099 in ${st.name}?`, a: `On the same $60,000, a W-2 employee in ${st.name} pays about ${usd0(w2Taxes)} in taxes, while a 1099 worker pays about ${usd0(se60.total)}, mainly because the self-employed pay both halves of Social Security and Medicare. Contractors can deduct business expenses, which often closes the gap.` },
  ];

  const body = `
<section><h2>How much to set aside in ${esc(st.name)}</h2>
<div class="table-wrap"><table class="data"><thead><tr><th>Net income</th><th>Self-employment tax</th><th>Federal income tax</th><th>${esc(st.name)} tax</th><th>Total</th><th>Set aside</th><th>Per quarter</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">${year}, single filer, standard deduction, federal QBI deduction applied, no other income${st.localTax ? ', no local tax' : ''}.</p></section>
<section><h2>${esc(st.name)} taxes for the self-employed</h2><ul>
<li><b>Income tax.</b> ${esc(st.facts[0])}</li>
<li><b>QBI deduction.</b> ${esc(qbi)}</li>
<li><b>Estimated payments.</b> ${esc(estimated)}</li>
${st.payroll ? `<li><b>State payroll programs.</b> Employees in ${esc(st.name)} pay ${esc(payrollLabels)}. Self-employed people do not pay these automatically; some programs let you opt in for coverage.</li>` : ''}
${st.localTax ? `<li><b>Local tax.</b> ${esc(st.localTax.help || st.localHelp)} Many local taxes also apply to self-employment income.</li>` : ''}
</ul></section>
<section><h2>1099 vs. W-2 in ${esc(st.name)}</h2>
<p>On the same $60,000, a W-2 employee in ${esc(st.name)} pays about <b>${usd0(w2Taxes)}</b> in total taxes for ${year}, while a 1099 contractor with $60,000 of net profit pays about <b>${usd0(se60.total)}</b>. The difference is mostly the employer half of Social Security and Medicare, which the self-employed pay themselves. Half of it is deductible, and business expenses lower your net profit before any tax is figured.</p></section>
${relatedLinks(st, '1099')}`;

  return {
    path: `/self-employment-tax-calculator/${st.slug}/`,
    title: fitTitle(`${st.name} Self-Employment Tax Calculator ${year}`, `Free 1099 Tool`, '1099', 'Free'),
    h1: `${st.name} 1099 Self-Employment Tax Calculator`,
    description: fitDesc(`Free ${st.name} 1099 tax calculator for ${year}. On $60,000 net, set aside about ${pct0(se60.setAsidePct)} for self-employment, federal and state tax.`, 'See your quarterly payments.'),
    lead: `Freelancers, contractors and gig workers in ${st.name} pay self-employment tax plus federal and ${st.name} income tax. Enter your net income to see how much to set aside and pay each quarter.`,
    calc: selfEmploymentForm({ year, state: st.slug }),
    body,
    faq,
    group: 'state-1099',
    navLabel: `${st.name} 1099`,
    crumbs: [['1099 self-employment tax calculator', '/self-employment-tax-calculator/'], [st.name, null]],
  };
}
