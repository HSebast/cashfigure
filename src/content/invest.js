// Investing and savings calculators: investment, retirement, savings goal, CD, APY, simple interest, ROI, CAGR,
// dividends and FIRE. Each page targets the exact "<topic> calculator" search people type.
import { investment, retirementPlan, savingsGoal, cd, apyFromApr, simpleInterest, cagr, roi, dividends, fire } from '../invest.js';
import { investmentForm, retirementPlanForm, savingsForm, cdForm, apyForm, simpleInterestForm, roiForm, cagrForm, dividendForm, fireForm } from '../forms-invest.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const p1 = (n) => n.toFixed(1) + '%';
const p2 = (n) => n.toFixed(2) + '%';
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;

// Shared list so every investing page links to the others (and to compound interest and 401(k)).
export const INVEST_LINKS = [
  ['Investment calculator', '/investment-calculator/'],
  ['Compound interest calculator', '/compound-interest-calculator/'],
  ['Retirement calculator', '/retirement-calculator/'],
  ['401(k) calculator', '/401k-calculator/'],
  ['Savings calculator', '/savings-calculator/'],
  ['CD calculator', '/cd-calculator/'],
  ['APY calculator', '/apy-calculator/'],
  ['Simple interest calculator', '/simple-interest-calculator/'],
  ['ROI calculator', '/roi-calculator/'],
  ['CAGR calculator', '/cagr-calculator/'],
  ['Dividend calculator', '/dividend-calculator/'],
  ['FIRE calculator', '/fire-calculator/'],
];
export const investLinks = (path) => `<section><h2>More investing and savings calculators</h2><ul class="link-grid">${INVEST_LINKS.filter(([, h]) => h !== path).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

const page = (p) => ({ ...p, body: p.body + investLinks(p.path), group: 'invest', crumbs: [[p.h1, null]] });

export function buildInvestPages() {
  // Investment
  const inv = investment({ initial: 10000, contribution: 500, ratePct: 7, years: 30 });
  const invRows = [5, 10, 15, 20, 25, 30].map((y) => { const r = inv.yearly[y - 1]; return tr([y, usd0(r.contributed), usd0(r.growth), `<b>${usd0(r.balance)}</b>`]); }).join('');
  const monthlyRows = [100, 250, 500, 1000].map((m) => tr([usd0(m), ...[10, 20, 30, 40].map((y) => usd0(investment({ contribution: m, ratePct: 7, years: y }).balance))])).join('');
  const m500_30 = investment({ contribution: 500, ratePct: 7, years: 30 });
  const lump = investment({ initial: 10000, ratePct: 7, years: 20 });

  // Retirement
  const ret = retirementPlan({});
  const retRows = [[25, 300], [30, 500], [35, 750], [40, 1000], [45, 1500], [50, 2000]].map(([age, m]) => {
    const r = retirementPlan({ age, monthly: m, savings: age <= 30 ? 10000 : 50000 });
    return tr([age, usd0(age <= 30 ? 10000 : 50000), usd0(m), `<b>${usd0(r.projected)}</b>`, r.onTrack ? 'On track' : `Short ${usd0(r.shortfall)}`]);
  }).join('');
  const need60 = retirementPlan({ income: 60000, otherIncome: 22000 }).needed;

  // Savings
  const savRows = [[5000, 1], [10000, 2], [20000, 3], [50000, 5], [100000, 10]].map(([goal, y]) => tr([usd0(goal), `${y} year${y > 1 ? 's' : ''}`, usd0(savingsGoal({ goal, apyPct: 0.4, years: y }).monthly), `<b>${usd0(savingsGoal({ goal, apyPct: 4, years: y }).monthly)}</b>`])).join('');
  const ef = savingsGoal({ goal: 15000, initial: 0, apyPct: 4, years: 2 });

  // CD
  const cdRows = [[3, 4.2], [6, 4.25], [12, 4.1], [18, 3.95], [24, 3.85], [36, 3.75], [60, 3.7]].map(([m, apy]) => { const r = cd({ deposit: 10000, apyPct: apy, months: m }); return tr([m < 12 ? `${m} months` : `${m / 12} year${m > 12 ? 's' : ''}`.replace('1.5 years', '18 months'), p2(apy), usd0(r.interest), `<b>${usd0(r.balance)}</b>`]); }).join('');
  const cd1 = cd({ deposit: 10000, apyPct: 4.1, months: 12 });
  const cd5 = cd({ deposit: 25000, apyPct: 3.7, months: 60 });

  // APY
  const apyRows = [1, 3, 4, 5, 6, 8, 10].map((r) => tr([p2(r), ...[1, 4, 12, 365].map((n) => p2(apyFromApr(r, n)))])).join('');

  // Simple interest
  const siRows = [1, 3, 5, 10, 20, 30].map((y) => { const s = simpleInterest({ principal: 10000, ratePct: 5, years: y }); return tr([y, usd0(s.interest), usd0(s.compoundInterest), usd0(s.difference)]); }).join('');
  const si = simpleInterest({ principal: 10000, ratePct: 5, years: 3 });

  // ROI and CAGR
  const roiEx = roi({ invested: 10000, returned: 15000, years: 4 });
  const cagrRows = [[10000, 15000, 3], [10000, 15000, 5], [10000, 20000, 5], [10000, 20000, 10], [10000, 30000, 10], [50000, 40000, 3]].map(([s, e, y]) => tr([usd0(s), usd0(e), y, `<b>${p2(cagr({ start: s, end: e, years: y }))}</b>`, p1((e / s - 1) * 100)])).join('');

  // Dividends
  const dv = dividends({ initial: 10000, monthly: 300, yieldPct: 4, priceGrowthPct: 4, years: 20 });
  const divRows = [[1000, 3], [1000, 4], [1000, 5], [2000, 4], [3000, 4]].map(([target, y]) => tr([`${usd0(target)} a month`, p1(y), `<b>${usd0(target * 12 / (y / 100))}</b>`])).join('');

  // FIRE
  const fireRows = [[30000, 20000], [40000, 25000], [40000, 40000], [60000, 40000], [80000, 60000], [100000, 80000]].map(([e, s]) => { const f = fire({ expenses: e, savings: 50000, annualSavings: s }); return tr([usd0(e), usd0(s), `<b>${usd0(f.target)}</b>`, f.years === null ? '100+' : f.years.toFixed(1)]); }).join('');
  const f40 = fire({ expenses: 40000, savings: 50000, annualSavings: 25000 });

  return [
    page({
      path: '/investment-calculator/',
      title: 'Investment Calculator – How Much Will My Investment Grow?',
      h1: 'Investment Calculator',
      description: `Free investment calculator: see what a lump sum and monthly contributions grow to. $500 a month at 7% grows to about ${usd0(m500_30.balance)} in 30 years.`,
      lead: 'Enter a starting amount, how much you add each month or year and an expected return to see what your investments could be worth, before and after inflation.',
      calc: investmentForm(),
      body: `<section><h2>Example: $10,000 plus $500 a month at 7%</h2>${table(['Years', 'Total invested', 'Growth', 'Balance'], invRows)}
<p class="note">7% yearly return, contributions at the end of each month. Real returns vary from year to year; stocks can lose money in the short run.</p></section>
<section><h2>What monthly investing grows to</h2>${table(['Monthly', '10 years', '20 years', '30 years', '40 years'], monthlyRows)}
<p class="note">Starting from $0 at a 7% yearly return.</p></section>
<section><h2>What return should I use?</h2><ul><li><b>U.S. stocks (S&amp;P 500):</b> about 10% a year on average since 1926, or about 7% after inflation.</li><li><b>A 60/40 stock and bond mix:</b> historically about 8% a year, 5% after inflation.</li><li><b>Bonds:</b> about 4% to 5% a year.</li><li><b>High-yield savings and CDs:</b> whatever your bank pays today; these rates move with the Federal Reserve.</li></ul><p>Use a lower rate for a cautious plan. Fees matter: a 1% yearly fee can cut a 30-year result by about a quarter.</p></section>`,
      faq: [
        { q: 'How much will $500 a month be worth in 30 years?', a: `At a 7% yearly return, investing $500 a month grows to about ${usd0(m500_30.balance)} after 30 years. You put in $180,000; the rest is growth.` },
        { q: 'How much will $10,000 grow in 20 years?', a: `At 7% a year, a one-time $10,000 investment grows to about ${usd0(lump.balance)} in 20 years, almost four times the original amount.` },
        { q: 'Does this calculator include taxes and fees?', a: 'No. Enter a return that is already net of fund fees. In a 401(k) or IRA taxes are deferred or avoided; in a taxable account dividends and gains are taxed.' },
      ],
      navLabel: 'Investment',
    }),
    page({
      path: '/retirement-calculator/',
      title: 'Retirement Calculator – How Much Do I Need to Retire?',
      h1: 'Retirement Calculator',
      description: `Find out if you are saving enough to retire, how much you need and how long your money will last. Free retirement calculator in today's dollars, with Social Security.`,
      lead: 'Enter your savings, what you put away each month and the income you want in retirement. See how much you will have, how much you need and how long it will last.',
      calc: retirementPlanForm(),
      body: `<section><h2>Are you on track? Examples</h2>${table(['Age today', 'Saved today', 'Monthly savings', 'At 65 (today\'s $)', 'Result'], retRows)}
<p class="note">Goal of $60,000 a year in retirement with $22,000 from Social Security, until age 90. 7% return before and 5% during retirement, 2.5% inflation. All in today's dollars.</p></section>
<section><h2>How much do you need to retire?</h2><p>Two rules of thumb give a quick check:</p><ul><li><b>The 4% rule:</b> you can withdraw about 4% of your savings in the first year and adjust for inflation after that. So you need about 25 times the yearly income your savings must cover.</li><li><b>Savings by age:</b> about 1 times your salary by 30, 3 times by 40, 6 times by 50 and 10 times by 67.</li></ul><p>This calculator is more precise: it works out the money needed to pay your income gap (what you want minus Social Security and pensions) until the age you plan for.</p></section>`,
      faq: [
        { q: 'How much do I need to retire?', a: `To get $60,000 a year with $22,000 from Social Security, you need to fund $38,000 a year. Until age 90 that takes about ${usd0(need60)} in today's dollars, using a 5% return and 2.5% inflation. The 4% rule gives a similar ${usd0(38000 * 25)}.` },
        { q: 'Is this the same as the 401(k) calculator?', a: 'No. The 401(k) calculator projects one account with employer match and IRS limits. This retirement calculator looks at all your savings and checks them against the income you want.' },
        { q: 'Am I saving enough for retirement?', a: `In the default example (age 35, $50,000 saved, $750 a month) you reach about ${usd0(ret.projected)} at 65, ${ret.onTrack ? 'which covers the goal' : `about ${usd0(ret.shortfall)} short of the goal; saving about ${usd0(ret.extraMonthly)} more a month closes the gap`}.` },
      ],
      navLabel: 'Retirement',
    }),
    page({
      path: '/savings-calculator/',
      title: 'Savings Calculator – How Much to Save Each Month for a Goal',
      h1: 'Savings Calculator',
      description: 'Free savings goal calculator: find out how much to save each month to reach your goal, and how much interest a high-yield savings account adds.',
      lead: 'Set a goal and a date. See how much you need to save each month, and how much interest helps.',
      calc: savingsForm(),
      body: `<section><h2>Monthly savings needed by goal</h2>${table(['Goal', 'Time', 'Regular savings (0.4% APY)', 'High-yield savings (4% APY)'], savRows)}
<p class="note">Starting from $0. The FDIC national average savings rate is well under 1%; online high-yield accounts usually pay several times more. Check current rates.</p></section>
<section><h2>Tips to reach a savings goal</h2><ul><li><b>Automate it.</b> Set up an automatic transfer on payday.</li><li><b>Use a high-yield account</b> for money you will need within a few years, such as an emergency fund or a down payment.</li><li><b>Emergency fund first:</b> 3 to 6 months of expenses is the usual target.</li><li>For goals more than 5 years away, the <a href="/investment-calculator/">investment calculator</a> shows what investing could add.</li></ul></section>`,
      faq: [
        { q: 'How much should I save each month for a $15,000 emergency fund in 2 years?', a: `About ${usd0(ef.monthly)} a month in a 4% APY account. Interest adds about ${usd0(ef.interest)}.` },
        { q: 'How much interest will my savings earn?', a: 'Multiply the balance by the APY for a rough yearly figure: $10,000 at 4% APY earns $400 in a year. Use the APY calculator to convert a stated rate to APY.' },
      ],
      navLabel: 'Savings',
    }),
    page({
      path: '/cd-calculator/',
      title: 'CD Calculator – Interest Earned on a Certificate of Deposit',
      h1: 'CD Calculator',
      description: `See how much interest a CD earns. $10,000 in a 1-year CD at 4.10% APY earns about ${usd0(cd1.interest)}. Compare terms from 3 months to 5 years.`,
      lead: 'Enter your deposit, the APY and the term to see your balance when the certificate of deposit matures.',
      calc: cdForm(),
      body: `<section><h2>Interest on $10,000 by CD term</h2>${table(['Term', 'Example APY', 'Interest earned', 'Balance at maturity'], cdRows)}
<p class="note">Example rates for illustration only. CD rates change often; use the rate your bank quotes in the calculator above.</p></section>
<section><h2>Before you open a CD</h2><ul><li><b>Early withdrawal penalty:</b> often 90 days of interest for terms of a year or less, and 6 to 12 months of interest for longer terms.</li><li><b>CD ladder:</b> split your money across several terms so part of it matures every year.</li><li><b>Taxes:</b> CD interest is taxed as ordinary income in the year it is earned, even if you do not withdraw it.</li><li><b>Insurance:</b> CDs at FDIC banks and NCUA credit unions are insured up to $250,000 per depositor, per bank.</li></ul></section>`,
      faq: [
        { q: 'How much will $10,000 earn in a 1-year CD?', a: `At 4.10% APY, about ${usd0(cd1.interest)}, for a balance of ${usd0(cd1.balance)} at maturity.` },
        { q: 'How much will $25,000 earn in a 5-year CD?', a: `At 3.70% APY, about ${usd0(cd5.interest)} over five years.` },
        { q: 'What is the difference between APY and the interest rate?', a: 'APY includes compounding, so it shows what you actually earn in a year. Banks must quote CDs with an APY, which makes them easy to compare.' },
      ],
      navLabel: 'CD',
    }),
    page({
      path: '/apy-calculator/',
      title: 'APY Calculator – Convert APR to APY (Annual Percentage Yield)',
      h1: 'APY Calculator',
      description: `Convert an interest rate (APR) to APY with daily, monthly or quarterly compounding. 5% compounded monthly is ${p2(apyFromApr(5, 12))} APY.`,
      lead: 'Enter the interest rate and how often it compounds to get the annual percentage yield, the rate you actually earn in a year.',
      calc: apyForm(),
      body: `<section><h2>APR to APY table</h2>${table(['APR', 'Yearly', 'Quarterly', 'Monthly', 'Daily'], apyRows)}</section>
<section><h2>APY formula</h2><p><b>APY = (1 + r / n)<sup>n</sup> − 1</b>, where r is the yearly rate (APR) as a decimal and n is the number of times it compounds per year. The more often interest compounds, the higher the APY, but the gain from daily over monthly is small.</p></section>`,
      faq: [
        { q: 'What is APY?', a: 'Annual percentage yield: the yearly return including compound interest. Savings accounts and CDs quote APY; loans usually quote APR.' },
        { q: 'Is APY better than APR?', a: 'Neither is better; they measure different things. For savings, compare APYs. For loans, APR is what you pay before compounding, so the true cost is a little higher.' },
      ],
      navLabel: 'APY',
    }),
    page({
      path: '/simple-interest-calculator/',
      title: 'Simple Interest Calculator – Interest Formula I = P × r × t',
      h1: 'Simple Interest Calculator',
      description: `Calculate simple interest with I = P × r × t and compare it with compound interest. $10,000 at 5% for 3 years earns ${usd0(si.interest)} in simple interest.`,
      lead: 'Enter the principal, the yearly rate and the time to get the simple interest and the total, with a compound-interest comparison.',
      calc: simpleInterestForm(),
      body: `<section><h2>Simple vs. compound interest on $10,000 at 5%</h2>${table(['Years', 'Simple interest', 'Compound interest', 'Difference'], siRows)}</section>
<section><h2>Simple interest formula</h2><p><b>I = P × r × t</b>. P is the principal, r is the yearly rate as a decimal and t is the time in years. For months, divide by 12: 6 months is t = 0.5. The total amount is <b>A = P(1 + rt)</b>.</p><p>Simple interest is used for many car loans, some personal loans, Treasury bills and bonds that pay a fixed coupon. Savings accounts use <a href="/compound-interest-calculator/">compound interest</a>.</p></section>`,
      faq: [
        { q: 'How do you calculate simple interest?', a: `Multiply the principal by the rate and the time: $10,000 × 0.05 × 3 years = ${usd0(si.interest)}.` },
        { q: 'Which is better, simple or compound interest?', a: 'Compound interest is better when you save, because you earn interest on interest. Simple interest is better when you borrow.' },
      ],
      navLabel: 'Simple interest',
    }),
    page({
      path: '/roi-calculator/',
      title: 'ROI Calculator – Return on Investment and Annualized ROI',
      h1: 'ROI Calculator',
      description: `Calculate return on investment (ROI) and annualized ROI. $10,000 that grows to $15,000 in 4 years is a 50% ROI, or ${p2(roiEx.annualPct)} a year.`,
      lead: 'Enter what you invested and what you got back to see your total and yearly return on investment.',
      calc: roiForm(),
      body: `<section><h2>ROI formula</h2><p><b>ROI = (final value − amount invested) ÷ amount invested × 100</b>.</p><p>Total ROI ignores time: 50% over 2 years is much better than 50% over 10 years. The <b>annualized ROI</b> fixes that: (final ÷ invested)<sup>1 / years</sup> − 1. It is the same as the <a href="/cagr-calculator/">CAGR</a>.</p></section>
<section><h2>Examples</h2>${table(['Invested', 'Returned', 'Years', 'ROI', 'Annualized'], [[10000, 15000, 4], [10000, 15000, 10], [5000, 8000, 2], [20000, 18000, 1], [100000, 250000, 12]].map(([i, r, y]) => { const x = roi({ invested: i, returned: r, years: y }); return tr([usd0(i), usd0(r), y, p1(x.roiPct), `<b>${p2(x.annualPct)}</b>`]); }).join(''))}</section>`,
      faq: [
        { q: 'What is a good ROI?', a: 'It depends on risk. The U.S. stock market has averaged about 10% a year over the long run, so many investors compare their annualized ROI with that.' },
        { q: 'Should I include costs in ROI?', a: 'Yes. Subtract fees, commissions and other costs from the amount returned (or add them to the amount invested) for a true ROI.' },
      ],
      navLabel: 'ROI',
    }),
    page({
      path: '/cagr-calculator/',
      title: 'CAGR Calculator – Compound Annual Growth Rate Formula',
      h1: 'CAGR Calculator',
      description: `Calculate the compound annual growth rate (CAGR) between two values. Doubling in 5 years is a CAGR of ${p2(cagr({ start: 1, end: 2, years: 5 }))}.`,
      lead: 'Enter a beginning value, an ending value and the number of years to get the smoothed yearly growth rate.',
      calc: cagrForm(),
      body: `<section><h2>CAGR formula</h2><p><b>CAGR = (ending value ÷ beginning value)<sup>1 / years</sup> − 1</b>.</p><p>CAGR is the steady yearly rate that would take you from the start to the end value. It smooths out ups and downs, so it is the fair way to compare investments, company revenue or prices over different periods.</p></section>
<section><h2>CAGR examples</h2>${table(['Start', 'End', 'Years', 'CAGR', 'Total growth'], cagrRows)}</section>`,
      faq: [
        { q: 'How do I calculate CAGR in Excel?', a: 'Use =(End/Start)^(1/Years)-1, or =RRI(Years, Start, End).' },
        { q: 'What is the difference between CAGR and average return?', a: 'The simple average of yearly returns overstates growth when returns swing. A +50% year followed by a −50% year averages 0% but leaves you down 25%; the CAGR is about −13.4%.' },
      ],
      navLabel: 'CAGR',
    }),
    page({
      path: '/dividend-calculator/',
      title: 'Dividend Calculator – Dividend Income and DRIP Reinvestment',
      h1: 'Dividend Calculator',
      description: `See how much dividend income your portfolio can pay and how reinvesting (DRIP) grows it. $10,000 plus $300 a month at a 4% yield pays about ${usd0(dv.monthlyIncome)} a month after 20 years.`,
      lead: 'Enter your investment, the dividend yield and how much you add each month to see your future dividend income, with or without reinvesting.',
      calc: dividendForm(),
      body: `<section><h2>How much do you need to live off dividends?</h2>${table(['Income goal', 'Dividend yield', 'Portfolio needed'], divRows)}
<p class="note">Before taxes. Qualified dividends are taxed at 0%, 15% or 20% depending on your income.</p></section>
<section><h2>Dividend yield and DRIP</h2><p><b>Dividend yield</b> = yearly dividends per share ÷ share price. The S&amp;P 500 yields a little over 1%; dividend-focused funds often yield 3% to 4%.</p><p>A <b>dividend reinvestment plan (DRIP)</b> uses each payment to buy more shares, so next year's dividend is bigger. This calculator assumes the yield stays the same while the share price grows, so dividends per share grow at the same rate as the price.</p></section>`,
      faq: [
        { q: 'How much dividend income will $100,000 generate?', a: 'At a 4% yield, about $4,000 a year, or $333 a month. At a 2% yield, $2,000 a year.' },
        { q: 'Should I reinvest dividends?', a: 'If you do not need the income yet, reinvesting usually grows your portfolio and your future income faster. In a taxable account you still owe tax on reinvested dividends.' },
      ],
      navLabel: 'Dividend',
    }),
    page({
      path: '/fire-calculator/',
      title: 'FIRE Calculator – When Can I Retire Early? (FIRE Number)',
      h1: 'FIRE Calculator',
      description: `Find your FIRE number and how many years until financial independence. Spending $40,000 a year means a FIRE number of $1,000,000 with the 4% rule.`,
      lead: 'FIRE stands for financial independence, retire early. Enter your spending, savings and what you invest each year to see your target and how long it will take.',
      calc: fireForm(),
      body: `<section><h2>FIRE number and years to get there</h2>${table(['Yearly spending', 'Invested per year', 'FIRE number', 'Years to FI'], fireRows)}
<p class="note">Starting with $50,000 invested, 5% return after inflation, 4% withdrawal rate. Amounts are in today's dollars.</p></section>
<section><h2>How the FIRE number works</h2><p><b>FIRE number = yearly spending ÷ withdrawal rate</b>. With the 4% rule that is 25 times your spending. Studies of past U.S. markets found a 4% first-year withdrawal, raised with inflation, lasted at least 30 years in most periods. If you retire in your 30s or 40s, many people use 3.25% to 3.5% (about 30 times spending) to be safe.</p><ul><li><b>Lean FIRE:</b> a lower budget, so a smaller target.</li><li><b>Fat FIRE:</b> a bigger budget and a bigger target.</li><li><b>Coast FIRE:</b> you have saved enough that growth alone will reach your target by a normal retirement age.</li></ul></section>`,
      faq: [
        { q: 'What is my FIRE number?', a: 'Your yearly spending times 25 with the 4% rule. $40,000 a year needs $1,000,000; $60,000 a year needs $1,500,000.' },
        { q: 'How long until I can retire early?', a: `Spending $40,000 a year, with $50,000 invested and $25,000 added each year at a 5% real return, you reach financial independence in about ${f40.years.toFixed(1)} years. Your savings rate matters more than anything else.` },
      ],
      navLabel: 'FIRE',
    }),
  ];
}
