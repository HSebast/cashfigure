// Pages: budget (50/30/20), 52-week challenge, emergency fund, electricity cost, EV vs. gas, Social Security, RMD,
// Roth IRA, retirement withdrawal, currency converter (+ popular pairs) and forex pip value.
import { readFileSync } from 'node:fs';
import { SOCIAL_SECURITY as SS, RMD_TABLE } from '../data/retirement.js';
import { RETIREMENT_LIMITS } from '../data/housing.js';
import { budget, savingsChallenge, emergencyFund, electricity, evVsGas, socialSecurity, rmd, rothIra, withdrawal, convert, pipValue } from '../life.js';
import { budgetForm, challengeForm, emergencyForm, electricityForm, evForm, socialSecurityForm, rmdForm, rothForm, withdrawalForm, converterForm, pipForm } from '../forms-life.js';

export const FX = JSON.parse(readFileSync(new URL('../../data/fx.json', import.meta.url), 'utf8'));

export const L = {
  budget: '/budget-calculator/', challenge: '/52-week-savings-challenge/', emergency: '/emergency-fund-calculator/', electricity: '/electricity-cost-calculator/', ev: '/electric-vs-gas-car-calculator/',
  ss: '/social-security-calculator/', rmd: '/rmd-calculator/', roth: '/roth-ira-calculator/', withdrawal: '/retirement-withdrawal-calculator/',
  fx: '/currency-converter/', pip: '/pip-calculator/',
};
export const PAIRS = [['USD', 'CAD'], ['CAD', 'USD'], ['USD', 'EUR'], ['EUR', 'USD'], ['USD', 'GBP'], ['GBP', 'USD'], ['USD', 'AUD'], ['AUD', 'USD'], ['USD', 'MXN'], ['USD', 'INR'], ['USD', 'JPY'], ['USD', 'PHP'], ['GBP', 'EUR'], ['EUR', 'GBP'], ['GBP', 'AUD'], ['GBP', 'CAD'], ['AUD', 'NZD'], ['NZD', 'AUD'], ['CAD', 'INR'], ['AUD', 'INR']];
export const pairPath = (a, b) => `${L.fx}${a.toLowerCase()}-to-${b.toLowerCase()}/`;
export const BUDGET_LINKS = [['Budget calculator (50/30/20)', L.budget], ['52-week savings challenge', L.challenge], ['Emergency fund calculator', L.emergency], ['Electricity cost calculator', L.electricity], ['Electric vs. gas car', L.ev]];
export const RETIRE_LINKS = [['Social Security calculator', L.ss], ['RMD calculator', L.rmd], ['Roth IRA calculator', L.roth], ['Retirement withdrawal calculator', L.withdrawal], ['Retirement calculator', '/retirement-calculator/'], ['401(k) calculator', '/401k-calculator/'], ['FIRE calculator', '/fire-calculator/']];
export const FX_LINKS = [['Currency converter', L.fx], ...PAIRS.slice(0, 8).map(([a, b]) => [`${a} to ${b}`, pairPath(a, b)]), ['Forex pip calculator', L.pip]];

const usd = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const more = (title, list, current) => `<section><h2>${title}</h2><ul class="link-grid">${list.filter(([, h]) => h !== current).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
const page = (p) => ({ region: 'us', crumbs: [[p.h1, null]], ...p });
const yrs = (m) => { const y = Math.floor(m / 12), r = m % 12; return `${y} year${y === 1 ? '' : 's'}${r ? ` ${r} month${r === 1 ? '' : 's'}` : ''}`; };

// ---------- budget ----------
function budgetPage() {
  const rowsHtml = [2500, 3500, 5000, 7000, 10000].map((i) => { const b = budget({ income: i }); return tr([usd0(i), usd0(b.needs), usd0(b.wants), usd0(b.savings)]); }).join('');
  return page({
    path: L.budget, group: 'budget',
    title: 'Budget Calculator – 50/30/20 Rule Monthly Budget',
    h1: 'Budget Calculator (50/30/20 Rule)',
    description: 'Split your take-home pay with the 50/30/20 rule: 50% needs, 30% wants, 20% savings. See how your current spending compares and how much you save a year.',
    lead: 'Enter your monthly take-home pay to get a simple budget, then add what you spend today to see where you stand.',
    calc: budgetForm(),
    body: `<section><h2>The 50/30/20 budget by income</h2>${table(['Take-home pay / month', 'Needs (50%)', 'Wants (30%)', 'Savings (20%)'], rowsHtml)}</section>
<section><h2>How the 50/30/20 rule works</h2><ul>
<li><b>50% needs:</b> housing, utilities, groceries, insurance, transport, childcare and minimum debt payments.</li>
<li><b>30% wants:</b> restaurants, entertainment, travel, hobbies, subscriptions and upgrades.</li>
<li><b>20% savings:</b> emergency fund, retirement, investing and extra debt payments.</li></ul>
<p>Use take-home pay (after tax). If you do not know it, the <a href="/paycheck-calculator/">paycheck calculator</a> works it out for your state. Where rent is high, a 60/20/20 split can be more realistic; the important part is saving something every month.</p></section>
${more('More budgeting calculators', BUDGET_LINKS, L.budget)}`,
    faq: [
      { q: 'What is the 50/30/20 rule?', a: 'A simple budget: spend at most 50% of take-home pay on needs and 30% on wants, and put at least 20% toward savings and paying off debt.' },
      { q: 'How much should I save from $5,000 a month?', a: 'With the 50/30/20 rule, $1,000 a month, or $12,000 a year. Needs would be $2,500 and wants $1,500.' },
    ],
  });
}
function challengePage() {
  const c = savingsChallenge({});
  const rowsHtml = [[1, 1], [2, 2], [5, 5], [10, 10], [20, 20]].map(([s, st]) => { const r = savingsChallenge({ start: s, step: st }); return tr([usd0(s), usd0(r.biggest), usd0(r.total)]); }).join('');
  return page({
    path: L.challenge, group: 'budget',
    title: '52-Week Savings Challenge Calculator & Chart',
    h1: '52-Week Savings Challenge',
    description: `Plan the 52-week money challenge: save $1 in week 1, $2 in week 2 and so on to reach ${usd0(c.total)} in a year. Change the amounts and see the full weekly chart.`,
    lead: 'Pick a starting amount and how much to add each week. The chart shows every deposit and your running total.',
    calc: challengeForm(),
    body: `<section><h2>What different versions add up to</h2>${table(['Week 1', 'Week 52', 'Total after 52 weeks'], rowsHtml)}</section>
<section><h2>Tips to finish the challenge</h2><ul><li><b>Do it in reverse</b> if December is tight: the biggest deposits come early in the year.</li><li><b>Automate it</b> with a weekly transfer to a separate high-yield savings account.</li><li><b>Round it</b> to a fixed amount (for example ${usd0(c.monthlyAvg)} a month) if weekly changes are hard to track.</li></ul></section>
${more('More budgeting calculators', BUDGET_LINKS, L.challenge)}`,
    faq: [{ q: 'How much do you save with the 52-week challenge?', a: `${usd0(c.total)} with the classic version ($1 in week 1 up to $52 in week 52). Doubling every amount saves ${usd0(c.total * 2)}.` }],
  });
}
function emergencyPage() {
  const rowsHtml = [2000, 3000, 4000, 5000].map((e) => tr([usd0(e), ...[3, 6, 12].map((m) => usd0(emergencyFund({ expenses: e, months: m }).target))])).join('');
  return page({
    path: L.emergency, group: 'budget',
    title: 'Emergency Fund Calculator – How Much Should I Save?',
    h1: 'Emergency Fund Calculator',
    description: 'Find how much to keep in your emergency fund (3 to 6 months of essential expenses or more) and how long it will take to get there.',
    lead: 'Enter your essential monthly costs and what you have saved to get your target and a timeline.',
    calc: emergencyForm(),
    body: `<section><h2>Emergency fund targets</h2>${table(['Essential expenses / month', '3 months', '6 months', '12 months'], rowsHtml)}</section>
<section><h2>How big should it be?</h2><p>Most advice is 3 to 6 months of essential expenses. Aim higher (6 to 12 months) if you are self-employed, have one income, work in an unstable industry or support a family. Keep it in a high-yield savings account: safe, easy to reach and still earning interest. See the <a href="/savings-calculator/">savings calculator</a> to plan the deposits.</p></section>
${more('More budgeting calculators', BUDGET_LINKS, L.emergency)}`,
    faq: [{ q: 'How much should be in an emergency fund?', a: 'Enough to cover 3 to 6 months of essential expenses. With $3,000 of essentials a month, that is $9,000 to $18,000.' }],
  });
}
function electricityPage() {
  const list = [['Space heater', 1500, 8], ['Central air conditioner', 3500, 8], ['Window AC', 1000, 8], ['Refrigerator', 150, 24], ['Clothes dryer', 2500, 1], ['Gaming PC', 300, 4], ['TV', 120, 5], ['LED bulb', 10, 5]];
  const rowsHtml = list.map(([n, w, h]) => { const r = electricity({ watts: w, hours: h }); return tr([n, `${w.toLocaleString('en-US')} W`, h, usd(r.month), usd0(r.year)]); }).join('');
  return page({
    path: L.electricity, group: 'budget',
    title: 'Electricity Cost Calculator – Cost to Run Any Appliance',
    h1: 'Electricity Cost Calculator',
    description: 'Find how much it costs to run a space heater, air conditioner, PC or any appliance per hour, day, month and year from its watts and your electricity rate.',
    lead: 'Pick an appliance or enter its watts, how long you use it and your rate per kWh.',
    calc: electricityForm(),
    body: `<section><h2>Cost to run common appliances</h2>${table(['Appliance', 'Power', 'Hours / day', 'Per month', 'Per year'], rowsHtml)}<p class="note">At 17¢ per kWh. Fridges and ACs cycle on and off, so their real use is lower than their rated watts.</p></section>
<section><h2>Formula</h2><p>kWh = watts × hours ÷ 1,000. Cost = kWh × your rate. A 1,500 W heater running 1 hour uses 1.5 kWh, which costs about 26¢ at 17¢ per kWh. Your rate (including delivery charges) is on your power bill.</p></section>
${more('More budgeting calculators', BUDGET_LINKS, L.electricity)}`,
    faq: [{ q: 'How much does it cost to run a space heater?', a: 'A 1,500 W heater uses 1.5 kWh an hour: about 26¢ an hour at 17¢ per kWh, or about $31 a month at 8 hours a day.' }],
  });
}
function evPage() {
  const base = evVsGas({ priceDiff: 5000, maintenanceSave: 400 });
  const rowsHtml = [[2.8, 13], [3.2, 17], [3.8, 17], [4.5, 25], [5, 30]].map(([g, e]) => { const r = evVsGas({ gasPrice: g, ratePct: e, maintenanceSave: 0 }); return tr([usd(g), `${e}¢`, usd0(r.gas), usd0(r.ev), usd0(r.save)]); }).join('');
  return page({
    path: L.ev, group: 'budget',
    title: 'Electric vs. Gas Car Calculator – EV Savings Per Year',
    h1: 'Electric vs. Gas Car Calculator',
    description: `Compare the yearly fuel cost of an electric car and a gas car, and how long it takes to earn back a higher EV price. At 12,000 miles a year, an EV saves about ${usd0(base.save)} a year in this example.`,
    lead: 'Enter your miles, gas price and electricity rate to compare cost per mile and yearly savings.',
    calc: evForm(),
    body: `<section><h2>Yearly fuel cost: gas vs. electric</h2>${table(['Gas price', 'Electricity', 'Gas car (30 mpg)', 'EV (3.5 mi/kWh)', 'EV saves'], rowsHtml)}<p class="note">12,000 miles a year, 10% charging losses, home charging. Public fast charging often costs 2 to 3 times more.</p></section>
<section><h2>What else to count</h2><ul><li>EVs have no oil changes and less brake wear; maintenance is often a few hundred dollars a year cheaper.</li><li>Insurance and registration can cost more for an EV in some states.</li><li>A home Level 2 charger costs about $500 to $2,000 installed.</li><li>Compare loan payments with the <a href="/auto-loan-calculator/">auto loan calculator</a>.</li></ul></section>
${more('More budgeting calculators', BUDGET_LINKS, L.ev)}`,
    faq: [{ q: 'Is it cheaper to charge an EV than buy gas?', a: `Usually yes at home. At $3.20 a gallon and 17¢ per kWh, a 30 mpg car costs about ${base.gasPerMile.toFixed(1)}¢ a mile to fuel and an EV about ${base.evPerMile.toFixed(1)}¢.` }],
  });
}

// ---------- retirement ----------
function ssPage() {
  const rowsHtml = [30000, 50000, 70000, 100000, 150000, SS.taxMax].map((s) => { const r = socialSecurity({ salary: s }); return tr([usd0(s), usd0(r.at62), usd0(r.atFra), usd0(r.at70)]); }).join('');
  const ex = socialSecurity({ salary: 70000 });
  return page({
    path: L.ss, group: 'invest',
    title: `Social Security Calculator ${SS.year} – Estimate Your Benefits`,
    h1: 'Social Security Benefits Calculator',
    description: `Estimate your Social Security retirement benefit at 62, 67 and 70 from your earnings, using the ${SS.year} formula. Earning $70,000 a year, it is about ${usd0(ex.atFra)} a month at full retirement age.`,
    lead: 'A quick estimate of your monthly retirement benefit in today’s dollars, and how much claiming early or late changes it.',
    calc: socialSecurityForm(),
    body: `<section><h2>Estimated monthly benefit by earnings</h2>${table(['Yearly earnings', 'Claim at 62', 'At 67', 'At 70'], rowsHtml)}<p class="note">35 years of work, ${SS.year} formula, today's dollars. The maximum at full retirement age in ${SS.year} is ${usd0(SS.maxAtFra)}; the average retired worker gets about ${usd0(SS.average)} after the ${SS.cola}% COLA.</p></section>
<section><h2>How Social Security is calculated</h2><ol class="steps">
<li>Your highest 35 years of earnings, adjusted for wage growth, are averaged into a monthly figure (AIME). Earnings above the taxable maximum (${usd0(SS.taxMax)} in ${SS.year}) do not count.</li>
<li>Your full benefit (PIA) is 90% of the first ${usd0(SS.bendPoints[0])} of AIME, 32% up to ${usd0(SS.bendPoints[1])} and 15% above that.</li>
<li>Claiming at 62 cuts it by 30%; waiting past 67 adds 8% a year until 70.</li></ol>
<p>This is an estimate that assumes steady earnings. For your exact record, sign in to my Social Security at ssa.gov.</p></section>
${more('More retirement calculators', RETIRE_LINKS, L.ss)}`,
    faq: [
      { q: 'How much Social Security will I get if I make $70,000 a year?', a: `About ${usd0(ex.atFra)} a month at 67 if you earn that for 35 years, ${usd0(ex.at62)} at 62 or ${usd0(ex.at70)} at 70 (today's dollars).` },
      { q: 'Is it better to claim Social Security at 62 or 70?', a: `Waiting until 70 pays about 77% more per month than 62. In total, waiting comes out ahead if you live past about ${Math.ceil(ex.breakEven6270)}.` },
    ],
  });
}
function rmdPage() {
  const rowsHtml = [73, 75, 80, 85, 90, 95].map((a) => tr([a, RMD_TABLE[a], `${(100 / RMD_TABLE[a]).toFixed(2)}%`, usd0(rmd({ balance: 500000, age: a }).amount)])).join('');
  return page({
    path: L.rmd, group: 'invest',
    title: 'RMD Calculator – Required Minimum Distribution by Age',
    h1: 'RMD Calculator',
    description: 'Calculate your required minimum distribution from a traditional IRA or 401(k) with the IRS Uniform Lifetime Table, and project future RMDs.',
    lead: 'Enter last year’s December 31 balance and your age this year to get this year’s RMD and a projection.',
    calc: rmdForm(),
    body: `<section><h2>Uniform Lifetime Table</h2>${table(['Age', 'Divisor', 'Share of balance', 'RMD on $500,000'], rowsHtml)}<p class="note">IRS Publication 590-B. Use the Joint Life table instead if your spouse is the only beneficiary and more than 10 years younger.</p></section>
<section><h2>RMD rules</h2><ul><li>RMDs start at age 73 (75 for people born in 1960 or later). The first one can wait until April 1 of the next year, but then you take two in one year.</li><li>The deadline is December 31 each year. Missing it costs a 25% excise tax on the shortfall (10% if fixed within two years).</li><li>Roth IRAs have no RMDs for the original owner; Roth 401(k)s no longer do either since 2024.</li><li>Withdrawals are taxed as ordinary income.</li></ul></section>
${more('More retirement calculators', RETIRE_LINKS, L.rmd)}`,
    faq: [{ q: 'How is the RMD calculated?', a: `Divide the account balance on December 31 of last year by the IRS divisor for your age. At 75 the divisor is ${RMD_TABLE[75]}, so a $500,000 IRA must pay out about ${usd0(500000 / RMD_TABLE[75])}.` }],
  });
}
function rothPage() {
  const limit = (RETIREMENT_LIMITS[2027] || RETIREMENT_LIMITS[2026]).ira;
  const rowsHtml = [25, 30, 35, 40, 45, 50].map((a) => { const r = rothIra({ age: a, yearly: limit, balance: 0 }); return tr([a, usd0(r.contributed), usd0(r.balance)]); }).join('');
  const ex = rothIra({ age: 30, yearly: limit, balance: 0 });
  return page({
    path: L.roth, group: 'invest',
    title: 'Roth IRA Calculator – Tax-Free Retirement Growth',
    h1: 'Roth IRA Calculator',
    description: `See how a Roth IRA grows tax-free by retirement and how it compares with a taxable account. Maxing it out (${usd0(limit)} a year) from 30 to 65 at 7% grows to about ${usd0(ex.balance)}.`,
    lead: 'Enter your age, contributions and expected return to see your Roth IRA balance at retirement.',
    calc: rothForm({ limit }),
    body: `<section><h2>Maxing out a Roth IRA until 65</h2>${table(['Start age', 'You contribute', 'Balance at 65'], rowsHtml)}<p class="note">${usd0(limit)} a year at 7%, starting from $0.</p></section>
<section><h2>Roth IRA rules</h2><ul><li>Contributions are made with after-tax money; growth and qualified withdrawals after 59½ are tax-free.</li><li>The limit is ${usd0(limit)} a year, plus $1,100 from age 50, and you need earned income at least equal to what you put in.</li><li>Direct contributions phase out at higher incomes; a backdoor Roth conversion is the usual workaround.</li><li>You can withdraw your contributions (not the growth) at any time without tax or penalty.</li></ul></section>
${more('More retirement calculators', RETIRE_LINKS, L.roth)}`,
    faq: [{ q: 'How much will my Roth IRA be worth?', a: `Contributing ${usd0(limit)} a year from 30 to 65 at a 7% return grows to about ${usd0(ex.balance)}, all tax-free, from ${usd0(ex.contributed)} of contributions.` }],
  });
}
function withdrawalPage() {
  const rowsHtml = [500000, 1000000, 1500000, 2000000].map((b) => tr([usd0(b), ...[3000, 5000, 8000].map((m) => { const r = withdrawal({ balance: b, monthly: m }); return r.months === Infinity ? '60+ years' : yrs(r.months); })])).join('');
  const ex = withdrawal({ balance: 1000000, monthly: 5000 });
  return page({
    path: L.withdrawal, group: 'invest',
    title: 'Retirement Withdrawal Calculator – How Long Will My Money Last?',
    h1: 'Retirement Withdrawal Calculator',
    description: `Find how long your retirement savings will last with monthly withdrawals that rise with inflation. $1 million at $5,000 a month lasts about ${yrs(ex.months)} at a 5% return.`,
    lead: 'Enter your savings, monthly withdrawal, expected return and inflation to see how many years your money lasts.',
    calc: withdrawalForm(),
    body: `<section><h2>How long savings last</h2>${table(['Savings', '$3,000 / month', '$5,000 / month', '$8,000 / month'], rowsHtml)}<p class="note">5% yearly return, withdrawals rising 3% a year.</p></section>
<section><h2>The 4% rule</h2><p>Withdrawing 4% of your savings in the first year, then raising the amount with inflation, has historically lasted at least 30 years in most markets. On $1 million that is $40,000 a year, or about $3,333 a month. Retiring early or with a large share in bonds may call for 3% to 3.5%.</p></section>
${more('More retirement calculators', RETIRE_LINKS, L.withdrawal)}`,
    faq: [{ q: 'How long will $1 million last in retirement?', a: `At $5,000 a month rising 3% a year and a 5% return, about ${yrs(ex.months)}. To last 30 years, start at about ${usd0(ex.safe30)} a month.` }],
  });
}

// ---------- currency ----------
const fmtC = (n, c) => `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2 })} ${c}`;
function fxHub() {
  const majors = ['EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN', 'INR', 'CHF', 'CNY', 'NZD'];
  const rowsHtml = majors.map((c) => tr([`${c} – ${FX.names[c]}`, fmtC(FX.rates[c], c), fmtC(1 / FX.rates[c], 'USD')])).join('');
  return page({
    path: L.fx, group: 'fx',
    title: 'Currency Converter – Exchange Rates Today',
    h1: 'Currency Converter',
    description: `Free currency converter for ${Object.keys(FX.names).length} currencies with daily exchange rates: US dollar, euro, pound, Canadian and Australian dollar, peso, rupee and more.`,
    lead: 'Convert between major world currencies with daily reference rates. Swap the direction with one click.',
    calc: converterForm({ fx: FX }),
    body: `<section><h2>US dollar exchange rates (${FX.date})</h2>${table(['Currency', '1 USD =', '1 unit ='], rowsHtml)}</section>
<section><h2>Popular conversions</h2><ul class="link-grid">${PAIRS.map(([a, b]) => `<li><a href="${pairPath(a, b)}">${a} to ${b}</a></li>`).join('')}</ul></section>
<section><h2>Why your bank's rate is different</h2><p>These are mid-market reference rates. Banks, card issuers and exchange counters add a margin of about 1% to 4% (airport kiosks often more), and some charge a foreign transaction fee on top. Cards with no foreign transaction fees and services that use the mid-market rate cost the least.</p></section>
${more('More tools', [['Forex pip calculator', L.pip], ['Inflation calculator', '/inflation-calculator/']], L.fx)}`,
    faq: [{ q: 'How often are the rates updated?', a: 'Once a day. Rates move during the day, so treat the result as a close estimate rather than the exact price you will be quoted.' }],
  });
}
function pairPage([a, b]) {
  const r = convert({ amount: 1, from: a, to: b, rates: FX.rates });
  const amounts = [1, 2, 5, 10, 15, 20, 25, 50, 75, 100, 150, 200, 250, 500, 1000, 1500, 2000, 5000, 10000];
  const lakh = [a, b].includes('INR');
  const back = [1, 5, 10, 20, 50, 100, 500, 1000, 5000, 10000, 50000, ...(lakh ? [100000, 500000, 1000000] : [])];
  const margins = [0, 1, 2, 3, 4];
  const feeRows = [100, 500, 1000, 5000].map((n) => tr([fmtC(n, a), ...margins.map((m) => fmtC(n * r.rate * (1 - m / 100), b))])).join('');
  const rowsA = amounts.map((n) => tr([fmtC(n, a), fmtC(n * r.rate, b)])).join('');
  const rowsB = back.map((n) => tr([fmtC(n, b), fmtC(n * r.inverse, a)])).join('');
  const reverse = PAIRS.some(([x, y]) => x === b && y === a) ? `<li><a href="${pairPath(b, a)}">${b} to ${a}</a></li>` : '';
  return page({
    path: pairPath(a, b), group: 'fx-pair',
    title: `${a} to ${b} – Convert ${FX.names[a]} to ${FX.names[b]}`,
    h1: `${a} to ${b} Converter`,
    description: `Convert ${FX.names[a]}s to ${FX.names[b]}s. 1 ${a} = ${r.rate.toPrecision(5)} ${b} and 100 ${a} = ${fmtC(100 * r.rate, b)} (daily rate, ${FX.date}).`,
    lead: `Convert ${a} to ${b} at today's reference rate: 1 ${a} = ${r.rate.toPrecision(5)} ${b}.`,
    calc: converterForm({ fx: FX, from: a, to: b, amount: 100 }),
    body: `<section><h2>${a} to ${b}</h2>${table([a, b], rowsA)}</section>
<section><h2>${b} to ${a}</h2>${table([b, a], rowsB)}<p class="note">Reference rate from ${FX.date}. ${lakh ? ' 1 lakh = 100,000 and 10 lakh = 1,000,000.' : ''}</p></section>
<section><h2>What you really get after fees</h2><p>Banks, cards and transfer services usually build a margin of 1% to 4% into their rate. Compare the amount you are offered with this table to see how much you are paying:</p>${table(['You send', ...margins.map((m) => m ? `${m}% margin` : 'No margin')], feeRows)}<p class="note">Some services also charge a fixed fee per transfer. On ${fmtC(1000, a)}, each 1% of margin costs about ${fmtC(10 * r.rate, b)}.</p></section>
<section><h2>More conversions</h2><ul class="link-grid">${reverse}<li><a href="${L.fx}">All currencies</a></li>${PAIRS.filter(([x, y]) => (x === a || y === a) && !(x === a && y === b) && !(x === b && y === a)).slice(0, 6).map(([x, y]) => `<li><a href="${pairPath(x, y)}">${x} to ${y}</a></li>`).join('')}</ul></section>`,
    faq: [
      { q: `How much is 100 ${a} in ${b}?`, a: `About ${fmtC(100 * r.rate, b)} at the ${FX.date} reference rate. Expect a little less from a bank or exchange service after their margin.` },
      { q: `How much is 1,000 ${a} in ${b}?`, a: `About ${fmtC(1000 * r.rate, b)} at the ${FX.date} reference rate. With a 3% margin you would get about ${fmtC(970 * r.rate, b)}.` },
      ...(lakh ? [{ q: `How much is 1 lakh rupees in ${a === 'INR' ? b : a}?`, a: `1 lakh is 100,000 rupees, about ${a === 'INR' ? fmtC(100000 * r.rate, b) : fmtC(100000 * r.inverse, a)} at the ${FX.date} reference rate.` }] : []),
      { q: `How much is 1 ${b} in ${a}?`, a: `1 ${b} = ${r.inverse.toPrecision(5)} ${a}.` },
    ],
    crumbs: [['Currency converter', L.fx], [`${a} to ${b}`, null]],
  });
}
function pipPage() {
  const pairs = [['EUR', 'USD'], ['GBP', 'USD'], ['USD', 'JPY'], ['USD', 'CAD'], ['AUD', 'USD'], ['EUR', 'GBP']];
  const rowsHtml = pairs.map(([b, q]) => tr([`${b}/${q}`, ...[1, 0.1, 0.01].map((l) => usd(pipValue({ base: b, quote: q, lots: l, rates: FX.rates }).perPip))])).join('');
  return page({
    path: L.pip, group: 'fx',
    title: 'Pip Calculator – Forex Pip Value by Lot Size',
    h1: 'Forex Pip Calculator',
    description: 'Calculate the value of a pip for any major currency pair and lot size, and your profit or loss in pips, in your account currency.',
    lead: 'Choose a pair, your position size and account currency to see what each pip is worth.',
    calc: pipForm({ fx: FX }),
    body: `<section><h2>Pip value in US dollars</h2>${table(['Pair', 'Standard lot (1.0)', 'Mini lot (0.1)', 'Micro lot (0.01)'], rowsHtml)}<p class="note">Rates from ${FX.date}.</p></section>
<section><h2>How pip value is calculated</h2><p>A pip is 0.0001 for most pairs and 0.01 for yen pairs. Pip value = pip size × units traded, in the quote currency, converted to your account currency. For any pair quoted in US dollars (EUR/USD, GBP/USD), one pip on a standard lot is always $10.</p>
<p>Forex trading with leverage is risky: most retail accounts lose money. Size positions so a stop-loss costs only a small share of your account.</p></section>
${more('More tools', [['Currency converter', L.fx], ['ROI calculator', '/roi-calculator/']], L.pip)}`,
    faq: [{ q: 'How much is 1 pip worth?', a: 'On a standard lot (100,000 units) of a pair quoted in USD, $10. A mini lot is $1 and a micro lot $0.10. Other pairs depend on the exchange rate.' }],
  });
}

export function buildLifePages() {
  return [budgetPage(), challengePage(), emergencyPage(), electricityPage(), evPage(), ssPage(), rmdPage(), rothPage(), withdrawalPage(), fxHub(), ...PAIRS.map(pairPage), pipPage()];
}
