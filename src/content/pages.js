// Page factory: every calculator page on the site is generated from these definitions.
// To add all 50 states later: add entries to src/data/states.js; the state pages below are generated automatically.
import { STATES, STATE_LIST } from '../data/states.js';
import { FEDERAL } from '../data/federal.js';
import { calculatePaycheck, calculateBonus, federalIncomeTax, calculateSelfEmployment } from '../engine.js';
import { paycheckForm, bonusForm, convertForm, overtimeForm, federalForm, selfEmploymentForm } from '../forms.js';
import { stateHourlyPage, stateOvertimePage, relatedLinks, stateLinkGrid, hasStateTaxPages } from './state-tools.js';
import { stateBonusPage, stateSelfEmploymentPage } from './state-money.js';
import { buildMoneyPages } from './money.js';
import { buildInvestPages } from './invest.js';
import { fitTitle, fitDesc } from './seo.js';
import { usSalaryPath } from './salary-after-tax.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const YEAR_LABEL = Object.keys(FEDERAL).join(' & ');

function salaryExamples(state, year) {
  const hasState = STATES[state].tax.type !== 'none' || !!STATES[state].payroll;
  const rows = [30000, 40000, 50000, 60000, 75000, 100000, 150000].map((salary) => {
    const r = calculatePaycheck({ year, state, status: 'single', frequency: 'biweekly', mode: 'salary', salary });
    const href = usSalaryPath(salary, state);
    return `<tr><td>${href ? `<a href="${href}">${usd0(salary)}</a>` : usd0(salary)}</td><td>${usd0(r.annual.federal)}</td><td>${usd0(r.annual.socialSecurity + r.annual.medicare)}</td>${hasState ? `<td>${usd0(r.annual.state + r.annual.statePayroll)}</td>` : ''}<td><b>${usd0(r.annual.net)}</b></td><td>${usd0(r.perCheck.net)}</td></tr>`;
  });
  return `<div class="table-wrap"><table class="data">
<thead><tr><th>Salary</th><th>Federal tax</th><th>FICA</th>${hasState ? '<th>State taxes</th>' : ''}<th>Take-home / year</th><th>Every 2 weeks</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div>
<p class="note">${year} tax year, single filer, standard deduction, no 401(k) or other deductions${STATES[state].localTax ? ', no local income tax' : ''}.</p>`;
}

function hourlyExamples(state, year) {
  const rows = [12, 15, 18, 20, 25, 30, 40].map((rate) => {
    const r = calculatePaycheck({ year, state, status: 'single', frequency: 'weekly', mode: 'hourly', rate, hoursPerWeek: 40 });
    return `<tr><td>${'$' + rate.toFixed(2)}</td><td>${usd0(r.annual.gross)}</td><td><b>${usd0(r.perCheck.net)}</b></td><td>${usd0(r.annual.net)}</td></tr>`;
  });
  return `<div class="table-wrap"><table class="data">
<thead><tr><th>Hourly rate</th><th>Gross / year</th><th>Take-home / week</th><th>Take-home / year</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div>
<p class="note">${year} tax year, 40 hours a week, 52 weeks, single filer, standard deduction${STATES[state].localTax ? ', no local income tax' : ''}.</p>`;
}

export function bracketTable(year) {
  const f = FEDERAL[year];
  const rows = f.brackets.single.map(([upper, rate], i) => {
    const lo = (list) => (i === 0 ? 0 : list[i - 1][0] + 1);
    const range = (list) => (list[i][0] === Infinity ? `${usd0(lo(list))}+` : `${usd0(lo(list))} – ${usd0(list[i][0])}`);
    return `<tr><td>${Math.round(rate * 100)}%</td><td>${range(f.brackets.single)}</td><td>${range(f.brackets.mfj)}</td><td>${range(f.brackets.hoh)}</td></tr>`;
  });
  return `<div class="table-wrap"><table class="data">
<caption>${year} federal income tax brackets (taxable income)</caption>
<thead><tr><th>Rate</th><th>Single</th><th>Married filing jointly</th><th>Head of household</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div>
<p class="note">Standard deduction ${year}: ${usd0(f.standardDeduction.single)} single, ${usd0(f.standardDeduction.mfj)} married filing jointly, ${usd0(f.standardDeduction.hoh)} head of household. Source: ${f.source}.</p>`;
}

const ficaFaq = (year) => {
  const f = FEDERAL[year];
  return {
    q: 'How much Social Security and Medicare comes out of my paycheck?',
    a: `Social Security is 6.2% of your wages up to ${usd0(f.socialSecurityWageBase)} in ${year}, and Medicare is 1.45% of all wages. Once your wages pass $200,000 in a year, your employer also withholds an extra 0.9% Medicare tax. Together these are often called FICA taxes.`,
  };
};

function statePaycheckPage(st, year) {
  const noTax = st.tax.type === 'none';
  const ex = calculatePaycheck({ year, state: st.slug, status: 'single', frequency: 'biweekly', mode: 'salary', salary: 60000 });
  const lead = noTax
    ? `Use this free ${st.name} paycheck calculator to see your take-home pay after federal taxes. ${st.name} has no state income tax, so only federal income tax, Social Security and Medicare come out of your check. Works for salary and hourly jobs, updated for the ${YEAR_LABEL} tax years.`
    : `Use this free ${st.name} paycheck calculator to see your take-home pay after federal, ${st.name} state${st.localTax ? ' and local' : ''} taxes. Works for salary and hourly jobs, updated for the ${YEAR_LABEL} tax years.`;
  const faq = [
    {
      q: `How much is $60,000 a year after taxes in ${st.name}?`,
      a: `A single filer earning $60,000 in ${st.name} takes home about ${usd0(ex.annual.net)} a year in ${year}, or about ${usd0(ex.perCheck.net)} every two weeks. That is after ${usd0(ex.annual.federal)} of federal income tax, ${usd0(ex.annual.socialSecurity + ex.annual.medicare)} of Social Security and Medicare${noTax ? '' : ` and ${usd0(ex.annual.state)} of ${st.name} income tax`}${ex.annual.statePayroll ? ` and ${usd0(ex.annual.statePayroll)} of ${st.name} payroll premiums` : ''}.`,
    },
    {
      q: `Does ${st.name} have a state income tax?`,
      a: noTax ? st.facts[0] : st.facts[0] + ' ' + st.facts[1],
    },
    ficaFaq(year),
    {
      q: 'Why is my real paycheck a little different from this estimate?',
      a: 'Employers withhold using IRS Publication 15-T and the choices on your Form W-4, which can differ slightly from your actual yearly tax. Benefits, garnishments, and extra withholding you requested also change your check. Use this calculator as a close estimate and check your pay stub for exact amounts.',
    },
    {
      q: 'Is overtime still taxed?',
      a: 'From 2025 through 2028, the federal "no tax on overtime" deduction lets many workers deduct the extra half of time-and-a-half pay (up to $12,500, or $25,000 for married couples) from federal income tax. Social Security, Medicare and state taxes still apply. Turn the option on or off under "Deductions, dependents & more".',
    },
  ];
  const body = `
<section><h2>How your ${esc(st.name)} paycheck is calculated</h2>
<ol class="steps">
<li><b>Gross pay.</b> Your salary divided by the number of paychecks, or your hourly rate times your hours (overtime at 1.5×).</li>
<li><b>Pre-tax deductions.</b> 401(k) contributions and pre-tax health insurance lower the income that federal${noTax ? '' : ' and state'} tax is charged on.</li>
<li><b>Federal income tax.</b> The ${year} standard deduction is subtracted, then the IRS brackets below are applied and credits such as the child tax credit are subtracted.</li>
<li><b>FICA.</b> 6.2% Social Security (up to ${usd0(FEDERAL[year].socialSecurityWageBase)}) and 1.45% Medicare.</li>
<li><b>${noTax ? 'No state income tax.' : `${esc(st.name)} income tax.`}</b> ${esc(noTax ? st.facts[0] : st.facts[0])}</li>
${st.payroll ? `<li><b>State payroll premiums.</b> ${esc(st.facts.find((f) => /SDI|FAMLI|Paid Family|unemployment/.test(f)) || '')}</li>` : ''}
${st.localTax ? `<li><b>Local tax.</b> ${esc(st.localTax.help || st.localHelp)}</li>` : ''}
</ol></section>
<section><h2>${esc(st.name)} salary after taxes: examples</h2>${salaryExamples(st.slug, year)}</section>
<section><h2>${esc(st.name)} hourly pay after taxes: examples</h2>${hourlyExamples(st.slug, year)}</section>
<section><h2>What to know about ${esc(st.name)} payroll taxes</h2><ul>${st.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
<section><h2>Federal tax brackets used in this calculator</h2>${bracketTable(year)}</section>
${relatedLinks(st, 'paycheck')}`;
  return {
    path: `/paycheck-calculator/${st.slug}/`,
    title: fitTitle(`${st.name} Paycheck Calculator ${year}`, 'Free Take-Home Pay After Taxes', 'Free Take-Home Pay', 'Free'),
    h1: `${st.name} Paycheck Calculator`,
    description: fitDesc(`Free ${st.name} paycheck calculator for ${year}. A $60,000 salary takes home about ${usd0(calculatePaycheck({ year, state: st.slug, status: 'single', frequency: 'biweekly', mode: 'salary', salary: 60000 }).annual.net)} a year after taxes.`, noTax ? `${st.name} has no state income tax.` : 'Try your own salary or hourly pay.'),
    lead,
    calc: paycheckForm({ state: st.slug, mode: 'salary', year }),
    body,
    faq,
    group: 'state',
    navLabel: `${st.name} paycheck`,
    crumbs: [['Paycheck calculators', '/paycheck-calculator/'], [st.name, null]],
  };
}

export function buildPages(year) {
  const states = STATE_LIST.map((st) => statePaycheckPage(st, year));
  const hourlyStates = STATE_LIST.map((st) => stateHourlyPage(st, year, YEAR_LABEL));
  const overtimeStates = STATE_LIST.map((st) => stateOvertimePage(st, year, YEAR_LABEL));
  const hourlyLinks = stateLinkGrid(STATE_LIST, '/hourly-paycheck-calculator/', 'hourly pay');
  const overtimeLinks = stateLinkGrid(STATE_LIST, '/overtime-calculator/', 'overtime');
  const taxStates = STATE_LIST.filter(hasStateTaxPages);
  const bonusStates = taxStates.map((st) => stateBonusPage(st, year, YEAR_LABEL));
  const seStates = taxStates.map((st) => stateSelfEmploymentPage(st, year, YEAR_LABEL));
  const noTaxNames = STATE_LIST.filter((s) => !hasStateTaxPages(s)).map((s) => s.name).join(', ');
  const bonusLinks = stateLinkGrid(taxStates, '/bonus-tax-calculator/', 'bonus tax');
  const seLinks = stateLinkGrid(taxStates, '/self-employment-tax-calculator/', '1099 tax');
  const stateLinks = `<ul class="link-grid">${STATE_LIST.map((s) => `<li><a href="/paycheck-calculator/${s.slug}/">${esc(s.name)} paycheck calculator</a></li>`).join('')}</ul>`;
  const bonusEx = calculateBonus({ year, state: 'texas', bonus: 5000, ytdWages: 50000 });
  const fedEx = federalIncomeTax({ year, status: 'single', wages: 75000 });

  const pages = [
    {
      path: '/paycheck-calculator/',
      title: `Paycheck Calculator ${year} – Free Take-Home Pay by State`,
      h1: 'Paycheck Calculator',
      description: `Free paycheck calculator for ${YEAR_LABEL}. Pick your state and see your take-home pay after federal, state and FICA taxes, for salary or hourly pay.`,
      lead: 'Enter your pay and pick your state to see what lands in your bank account each payday, after federal income tax, Social Security, Medicare and state tax.',
      calc: paycheckForm({ mode: 'salary', year }),
      body: `<section><h2>Paycheck calculators by state</h2>${stateLinks}<p>Every state and Washington, D.C. is covered, each with its own 2026 tax rules.</p></section>
<section><h2>Federal tax brackets</h2>${bracketTable(year)}</section>`,
      faq: [ficaFaq(year), {
        q: 'Which states have no income tax on wages?',
        a: 'Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming do not tax wages. Washington does charge workers small payroll premiums for its long-term care and paid leave programs.',
      }],
      group: 'main', navLabel: 'Paycheck calculator',
      crumbs: [['Paycheck calculators', null]],
    },
    ...states,
    {
      path: '/hourly-paycheck-calculator/',
      title: `Hourly Paycheck Calculator ${year} – Free Take-Home Pay Per Hour`,
      h1: 'Hourly Paycheck Calculator',
      description: `Free hourly paycheck calculator for ${YEAR_LABEL}. Enter your hourly rate, hours and overtime to see your weekly take-home pay after taxes in your state.`,
      lead: 'Enter your hourly wage, the hours you work and any overtime to see your take-home pay per paycheck after federal, FICA and state taxes.',
      calc: paycheckForm({ mode: 'hourly', year }),
      body: `<section><h2>Hourly pay after taxes: examples (Texas, no state tax)</h2>${hourlyExamples('texas', year)}</section>
<section><h2>Hourly pay after taxes: examples (Illinois, 4.95% state tax)</h2>${hourlyExamples('illinois', year)}</section>
<section><h2>How hourly paychecks are calculated</h2><ol class="steps"><li>Regular pay = hourly rate × regular hours.</li><li>Overtime pay = hourly rate × 1.5 × overtime hours (federal law requires time-and-a-half for non-exempt workers after 40 hours in a week).</li><li>Taxes are figured on a yearly basis and divided back into each paycheck, so the result matches what you will owe for the year.</li></ol></section>
<section><h2>Hourly paycheck calculators by state</h2><p>Each state page shows its minimum wage, overtime rules and take-home pay for common hourly rates.</p>${hourlyLinks}</section>`,
      faq: [
        { q: 'How do I calculate my paycheck from my hourly rate?', a: 'Multiply your hourly rate by the hours you work in a pay period, add overtime at 1.5× your rate, then subtract federal income tax, Social Security (6.2%), Medicare (1.45%) and any state tax. This calculator does all of that for you.' },
        { q: 'How much is $20 an hour after taxes?', a: `Working 40 hours a week, $20 an hour is $41,600 a year before taxes. In a state with no income tax, such as Texas, a single filer takes home about ${usd0(calculatePaycheck({ year, state: 'texas', mode: 'hourly', rate: 20, hoursPerWeek: 40, frequency: 'weekly' }).perCheck.net)} a week in ${year}.` },
        ficaFaq(year),
      ],
      group: 'main', navLabel: 'Hourly paycheck',
      crumbs: [['Hourly paycheck calculator', null]],
    },
    ...hourlyStates,
    {
      path: '/salary-to-hourly-calculator/',
      title: 'Salary to Hourly Calculator – Convert Annual Salary to Hourly Wage',
      h1: 'Salary to Hourly Calculator',
      description: 'Convert any annual salary to an hourly wage, plus daily, weekly, bi-weekly and monthly pay. Free and instant.',
      lead: 'Turn a yearly salary into an hourly rate, and see what it means per day, week, paycheck and month.',
      calc: convertForm({ direction: 'salary-to-hourly' }),
      body: `<section><h2>Common salaries as hourly wages</h2><div class="table-wrap"><table class="data"><thead><tr><th>Salary</th><th>Hourly (40 h/week)</th><th>Monthly</th></tr></thead><tbody>${[30000, 40000, 50000, 60000, 70000, 80000, 100000, 120000].map((s) => `<tr><td>${usd0(s)}</td><td>$${(s / 2080).toFixed(2)}</td><td>${usd0(s / 12)}</td></tr>`).join('')}</tbody></table></div><p class="note">Based on 2,080 paid hours a year (40 hours × 52 weeks).</p></section>
<section><h2>The formula</h2><p>Hourly rate = annual salary ÷ (hours per week × paid weeks per year). A full-time year is usually 2,080 hours, so a quick shortcut is to divide the salary by 2,000 and adjust down slightly.</p></section>`,
      faq: [
        { q: 'How many work hours are in a year?', a: 'A full-time schedule of 40 hours a week for 52 weeks is 2,080 hours. If you take unpaid time off, use fewer weeks.' },
        { q: 'Is $60,000 a year good hourly pay?', a: '$60,000 a year is about $28.85 an hour for 2,080 hours of work.' },
      ],
      group: 'tools', navLabel: 'Salary to hourly',
      crumbs: [['Salary to hourly', null]],
    },
    {
      path: '/hourly-to-salary-calculator/',
      title: 'Hourly to Salary Calculator – What Is My Hourly Wage per Year?',
      h1: 'Hourly to Salary Calculator',
      description: 'Convert an hourly wage to an annual salary, plus monthly, bi-weekly and weekly pay. Free and instant.',
      lead: 'See what your hourly wage adds up to per year, month, paycheck and week.',
      calc: convertForm({ direction: 'hourly-to-salary' }),
      body: `<section><h2>Common hourly wages as yearly salaries</h2><div class="table-wrap"><table class="data"><thead><tr><th>Hourly</th><th>Yearly (40 h/week)</th><th>Monthly</th><th>Weekly</th></tr></thead><tbody>${[12, 15, 17, 18, 20, 22, 25, 30, 35, 40, 50].map((h) => `<tr><td>$${h}</td><td>${usd0(h * 2080)}</td><td>${usd0((h * 2080) / 12)}</td><td>${usd0(h * 40)}</td></tr>`).join('')}</tbody></table></div><p class="note">Before taxes. Use the <a href="/hourly-paycheck-calculator/">hourly paycheck calculator</a> for take-home pay.</p></section>`,
      faq: [
        { q: 'How much is $20 an hour per year?', a: '$20 an hour for 40 hours a week and 52 weeks is $41,600 a year before taxes.' },
        { q: 'How much is $25 an hour per year?', a: '$25 an hour full time is $52,000 a year before taxes, or about $4,333 a month.' },
      ],
      group: 'tools', navLabel: 'Hourly to salary',
      crumbs: [['Hourly to salary', null]],
    },
    {
      path: '/overtime-calculator/',
      title: `Overtime Pay Calculator ${year} – Free, With No Tax on Overtime`,
      h1: 'Overtime Pay Calculator',
      description: `Calculate time-and-a-half and double-time pay, and estimate how much the ${YEAR_LABEL} "no tax on overtime" deduction saves you in federal tax.`,
      lead: 'Find out what your overtime hours pay and how much federal income tax the new overtime deduction can save you.',
      calc: overtimeForm({ year }),
      body: `<section><h2>How overtime pay works</h2><p>Under the federal Fair Labor Standards Act, non-exempt employees must be paid at least 1.5 times their regular rate for hours over 40 in a workweek. Some employers or states also pay double time.</p></section>
<section><h2>The "no tax on overtime" deduction</h2><p>For tax years 2025 through 2028, workers can deduct the <b>premium part</b> of qualified overtime (the extra half in time-and-a-half) from federal taxable income. The deduction is capped at $12,500 a year ($25,000 for married couples filing jointly) and shrinks by $100 for every $1,000 of income above $150,000 ($300,000 joint). It does not reduce Social Security, Medicare or most state taxes. See also the <a href="/no-tax-on-overtime-calculator/">no tax on overtime calculator</a>.</p></section>
<section><h2>Overtime rules by state</h2><p>Most states follow the federal 40-hour rule, but Alaska, California, Colorado and Nevada also require daily overtime, and Kentucky has a seventh-day rule. Pick your state for its rules and what you keep after state tax.</p>${overtimeLinks}</section>`,
      faq: [
        { q: 'What is time and a half for $20 an hour?', a: 'Time and a half for $20 an hour is $30 an hour. Ten overtime hours would add $300 to your weekly pay before taxes.' },
        { q: 'Is all of my overtime pay tax-free?', a: 'No. Only the premium (the extra half) can be deducted, and only from federal income tax, up to the yearly cap. Social Security and Medicare still apply to all of it.' },
      ],
      group: 'tools', navLabel: 'Overtime',
      crumbs: [['Overtime calculator', null]],
    },
    ...overtimeStates,
    {
      path: '/no-tax-on-overtime-calculator/',
      title: `No Tax on Overtime Calculator ${YEAR_LABEL} – How Much Will You Save?`,
      h1: 'No Tax on Overtime Calculator',
      description: `Estimate your "no tax on overtime" deduction and federal tax savings for ${YEAR_LABEL}, based on your hourly rate and overtime hours.`,
      lead: 'Enter your hourly rate and the overtime you usually work to estimate your deduction and how much federal income tax it saves.',
      calc: overtimeForm({ year }),
      body: `<section><h2>Who qualifies</h2><ul><li>Non-exempt employees paid overtime required by the Fair Labor Standards Act (hours over 40 a week).</li><li>Single and head-of-household filers can deduct up to $12,500 a year; married couples filing jointly up to $25,000.</li><li>The deduction phases out above $150,000 of modified adjusted gross income ($300,000 joint).</li><li>You can take it whether or not you itemize. Married couples must file jointly to claim it.</li><li>It applies to tax years 2025 through 2028.</li></ul></section>
<section><h2>What counts</h2><p>Only the premium counts. If your rate is $20 and you earn $30 for an overtime hour, $10 of that hour is the qualified premium. Your employer reports qualified overtime on your W-2 or a separate statement.</p></section>`,
      faq: [
        { q: 'Does no tax on overtime affect my paycheck?', a: 'Not automatically. Employers still withhold federal income tax on overtime unless you lower withholding on Form W-4. Most people see the benefit as a bigger refund when they file.' },
        { q: 'Does the deduction reduce Social Security and Medicare?', a: 'No. FICA taxes still apply to all overtime pay. Many states also still tax it.' },
      ],
      group: 'tools', navLabel: 'No tax on overtime',
      crumbs: [['No tax on overtime', null]],
    },
    {
      path: '/bonus-tax-calculator/',
      title: `Bonus Tax Calculator ${year} – How Much of My Bonus Do I Keep?`,
      h1: 'Bonus Tax Calculator',
      description: `See how much of your bonus you keep after the 22% federal flat rate, Social Security, Medicare and state withholding (${YEAR_LABEL}).`,
      lead: 'Bonuses are usually withheld at a flat 22% for federal tax, plus FICA and state tax. See what you will actually receive.',
      calc: bonusForm({ year }),
      body: `<section><h2>How bonuses are taxed</h2><p>The IRS treats bonuses as supplemental wages. Most employers withhold a flat 22% federal income tax on bonuses up to $1 million, plus 6.2% Social Security (until you reach the yearly limit) and 1.45% Medicare. For example, a $5,000 bonus in Texas leaves about ${usd0(bonusEx.net)} after withholding.</p><p>Withholding is not your final tax. If your normal tax bracket is lower than 22%, you may get part of it back as a refund. If it is higher, you may owe a little more.</p></section>
<section><h2>Bonus tax by state</h2><p>Some states withhold a flat rate on bonuses (California 10.23%, New York 11.7%), while others tax them at your regular rate. ${noTaxNames} have no state income tax on bonuses; use the calculator above for those states.</p>${bonusLinks}</section>`,
      faq: [
        { q: 'Why is my bonus taxed so much?', a: 'Bonuses are often withheld at a flat 22% federal rate plus 7.65% FICA and any state tax, which can feel high. Your real tax is settled when you file your return.' },
        { q: 'Are bonuses taxed at a higher rate?', a: 'No. Bonuses are ordinary income. Only the withholding method is different. Your final tax depends on your total income for the year.' },
      ],
      group: 'tools', navLabel: 'Bonus tax',
      crumbs: [['Bonus tax calculator', null]],
    },
    ...bonusStates,
    {
      path: '/self-employment-tax-calculator/',
      title: `Self-Employment Tax Calculator ${year} – Free 1099 Estimate`,
      h1: '1099 Self-Employment Tax Calculator',
      description: `Free 1099 tax calculator for ${YEAR_LABEL}. Estimate self-employment tax, federal and state income tax, quarterly payments and how much of each payment to set aside.`,
      lead: 'Freelancers, gig workers and contractors pay their own taxes. Enter your net income to see how much to set aside and what to pay each quarter.',
      calc: selfEmploymentForm({ year }),
      body: (() => {
        const rows = [20000, 40000, 60000, 80000, 100000, 150000].map((net) => {
          const r = calculateSelfEmployment({ year, status: 'single', state: 'texas', net });
          return `<tr><td>${usd0(net)}</td><td>${usd0(r.seTax)}</td><td>${usd0(r.federal)}</td><td><b>${usd0(r.total)}</b></td><td>${pct1(r.setAsidePct)}</td><td>${usd0(r.quarterly)}</td></tr>`;
        }).join('');
        return `<section><h2>How much to set aside: examples</h2><div class="table-wrap"><table class="data"><thead><tr><th>Net income</th><th>Self-employment tax</th><th>Federal income tax</th><th>Total</th><th>Set aside</th><th>Per quarter</th></tr></thead><tbody>${rows}</tbody></table></div><p class="note">${year}, single filer in a state with no income tax (Texas), standard deduction, QBI deduction applied, no other income.</p></section>
<section><h2>How self-employment tax works</h2><ol class="steps">
<li><b>Self-employment tax base.</b> 92.35% of your net profit (this mirrors the employer half of payroll tax that an employee never sees).</li>
<li><b>Social Security: 12.4%</b> of that base, up to ${usd0(FEDERAL[year].socialSecurityWageBase)} in ${year} (minus any W-2 wages). <b>Medicare: 2.9%</b> with no limit, plus 0.9% above $200,000 ($250,000 joint).</li>
<li><b>Income tax.</b> Half of your self-employment tax is deducted, then the standard deduction and the 20% qualified business income deduction, and the IRS brackets apply.</li>
<li><b>Quarterly payments.</b> If you expect to owe $1,000 or more, the IRS expects estimated payments, usually due April 15, June 15, September 15 and January 15.</li></ol></section>
<section><h2>1099 tax calculators by state</h2><p>State income tax adds to what you set aside. ${noTaxNames} have no state income tax on self-employment income; the examples above (Texas) apply there.</p>${seLinks}</section>`;
      })(),
      faq: [
        { q: 'How much should I set aside for taxes on 1099 income?', a: `Many freelancers set aside 25% to 30% of their net income. For example, a single filer in Texas with ${usd0(60000)} of net self-employment income would owe about ${usd0(calculateSelfEmployment({ year, state: 'texas', net: 60000 }).total)} in ${year}, or ${pct1(calculateSelfEmployment({ year, state: 'texas', net: 60000 }).setAsidePct)}. States with an income tax add more.` },
        { q: 'What is the self-employment tax rate?', a: 'The self-employment tax rate is 15.3%: 12.4% for Social Security and 2.9% for Medicare, charged on 92.35% of your net earnings. High earners pay an extra 0.9% Medicare tax.' },
        { q: 'Do I have to pay quarterly estimated taxes?', a: 'Generally yes, if you expect to owe at least $1,000 for the year after withholding. Paying each quarter helps you avoid IRS underpayment penalties.' },
        { q: 'Can I deduct business expenses?', a: 'Yes. Enter your net income after business expenses such as supplies, software, mileage and a home office. Self-employment tax and income tax are figured on that net amount.' },
      ],
      group: 'tools', navLabel: '1099 tax',
      crumbs: [['1099 self-employment tax calculator', null]],
    },
    ...seStates,
    {
      path: '/federal-income-tax-calculator/',
      title: `Federal Income Tax Calculator ${YEAR_LABEL} – Brackets & Effective Rate`,
      h1: 'Federal Income Tax Calculator',
      description: `Estimate your ${YEAR_LABEL} federal income tax with the latest IRS brackets and standard deduction. See your effective and marginal tax rate.`,
      lead: 'Estimate your federal income tax for the year using the official IRS brackets, the standard deduction and the child tax credit.',
      calc: federalForm({ year }),
      body: `<section><h2>Example</h2><p>A single filer with $75,000 of wages in ${year} has ${usd0(fedEx.taxable)} of taxable income after the standard deduction and owes about ${usd0(fedEx.tax)} in federal income tax, an effective rate of ${pct1(fedEx.tax / 75000)}. Their marginal (top) bracket is ${pct1(fedEx.marginal)}.</p></section>
${Object.keys(FEDERAL).map((y) => `<section><h2>${y} federal tax brackets</h2>${bracketTable(Number(y))}</section>`).join('')}`,
      faq: [
        { q: 'What is the difference between marginal and effective tax rate?', a: 'Your marginal rate is the rate on your last dollar of income (your top bracket). Your effective rate is your total tax divided by your income, which is always lower because the first dollars are taxed at 10% and 12%.' },
        { q: 'What is the standard deduction?', a: `For ${year} it is ${usd0(FEDERAL[year].standardDeduction.single)} for single filers, ${usd0(FEDERAL[year].standardDeduction.mfj)} for married couples filing jointly and ${usd0(FEDERAL[year].standardDeduction.hoh)} for heads of household.` },
      ],
      group: 'tools', navLabel: 'Federal income tax',
      crumbs: [['Federal income tax calculator', null]],
    },
  ];
  return [...pages, ...buildMoneyPages(year, YEAR_LABEL), ...buildInvestPages()];
}
