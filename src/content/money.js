// Money calculators: mortgage (national + per state, since property tax and take-home pay change the answer),
// loan, compound interest, credit card payoff, 401(k) and rent vs. buy.
import { STATES, STATE_LIST } from '../data/states.js';
import { PROPERTY_TAX, US_PROPERTY_TAX, MORTGAGE_RATES, RETIREMENT_LIMITS } from '../data/housing.js';
import { autoLoan, mortgage, amortize, affordablePrice, compound, cardPayoff, cardPaymentFor, retirement, rentVsBuy } from '../finance.js';
import { calculatePaycheck } from '../engine.js';
import { autoLoanForm, mortgageForm, loanForm, compoundForm, cardForm, retirementForm, rentBuyForm } from '../forms-money.js';
import { relatedLinks } from './state-tools.js';
import { investLinks } from './invest.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct2 = (n) => (n * 100).toFixed(2) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RATE = MORTGAGE_RATES.thirty;
const INS = 1800;
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;

function paymentRows(taxRate) {
  return [200000, 300000, 400000, 500000, 600000, 800000].map((price) => {
    const m = mortgage({ price, downPct: 20, ratePct: RATE, propertyTaxPct: taxRate * 100, insuranceYear: INS * price / 400000 });
    return `<tr><td>${usd0(price)}</td><td>${usd0(m.principalInterest)}</td><td>${usd0(m.tax)}</td><td>${usd0(m.insurance)}</td><td><b>${usd0(m.total)}</b></td></tr>`;
  }).join('');
}

function affordRows(slug, taxRate, year) {
  return [50000, 75000, 100000, 150000].map((salary) => {
    const budget = (salary / 12) * 0.28;
    const price = affordablePrice({ monthlyBudget: budget, downPct: 20, ratePct: RATE, propertyTaxPct: taxRate * 100, insuranceYear: INS });
    const takeHome = calculatePaycheck({ year, state: slug, status: 'single', frequency: 'monthly', mode: 'salary', salary }).perCheck.net;
    return `<tr><td>${usd0(salary)}</td><td>${usd0(takeHome)}</td><td>${usd0(budget)}</td><td><b>${usd0(price)}</b></td><td>${Math.round((budget / takeHome) * 100)}%</td></tr>`;
  }).join('');
}

function stateMortgagePage(st, year, YEAR_LABEL) {
  const [rate, rank] = PROPERTY_TAX[st.slug];
  const m400 = mortgage({ price: 400000, downPct: 20, ratePct: RATE, propertyTaxPct: rate * 100, insuranceYear: INS });
  const usM = mortgage({ price: 400000, downPct: 20, ratePct: RATE, propertyTaxPct: US_PROPERTY_TAX * 100, insuranceYear: INS });
  const diff = m400.tax - usM.tax;
  const take75 = calculatePaycheck({ year, state: st.slug, status: 'single', frequency: 'monthly', mode: 'salary', salary: 75000 }).perCheck.net;
  const afford75 = affordablePrice({ monthlyBudget: 75000 / 12 * 0.28, downPct: 20, ratePct: RATE, propertyTaxPct: rate * 100, insuranceYear: INS });
  const rankText = rank ? `the ${ordinal(rank)} highest of the 50 states` : 'not ranked with the states';
  const cmp = Math.abs(diff) < 5 ? 'about the same as' : diff > 0 ? `${usd0(diff)} a month more than` : `${usd0(-diff)} a month less than`;
  const faq = [
    { q: `What is the property tax rate in ${st.name}?`, a: `Homeowners in ${st.name} pay an average of ${pct2(rate)} of their home's value in property tax each year, ${rankText} (U.S. average: ${pct2(US_PROPERTY_TAX)}). On a $400,000 home that is about ${usd0(400000 * rate)} a year. Rates vary by county and city, so check your local assessor for an exact figure.` },
    { q: `What is the monthly payment on a $400,000 house in ${st.name}?`, a: `With 20% down and a 30-year loan at ${RATE}%, the payment is about ${usd0(m400.total)} a month: ${usd0(m400.principalInterest)} principal and interest, ${usd0(m400.tax)} property tax and ${usd0(m400.insurance)} insurance. Property tax makes it ${cmp} the same home at the U.S. average rate.` },
    { q: `How much house can I afford on $75,000 a year in ${st.name}?`, a: `Using the common rule of spending up to 28% of gross income on housing (${usd0(75000 / 12 * 0.28)} a month), about ${usd0(afford75)} with 20% down at ${RATE}%. After taxes, a single filer in ${st.name} takes home about ${usd0(take75)} a month on that salary, so that payment would be ${Math.round(75000 / 12 * 0.28 / take75 * 100)}% of take-home pay.` },
  ];
  const body = `
<section><h2>Property taxes in ${esc(st.name)}</h2>
<p>The average effective property tax rate in ${esc(st.name)} is <b>${pct2(rate)}</b> of home value per year, ${rankText}. The U.S. average is ${pct2(US_PROPERTY_TAX)}. That works out to about ${usd0(250000 * rate)} a year on a $250,000 home, ${usd0(400000 * rate)} on a $400,000 home and ${usd0(600000 * rate)} on a $600,000 home.</p>
<p>Your actual bill depends on your county, city and school district, and on exemptions such as a homestead exemption. Replace the rate in the calculator with your local rate if you know it.</p></section>
<section><h2>Monthly mortgage payments in ${esc(st.name)}</h2>
${table(['Home price', 'Principal &amp; interest', 'Property tax', 'Insurance', 'Total / month'], paymentRows(rate))}
<p class="note">20% down, 30-year fixed at ${RATE}% (${MORTGAGE_RATES.source}, ${MORTGAGE_RATES.asOf}), ${esc(st.name)} average property tax, insurance about $1,800 a year per $400,000 of home value, no HOA.</p></section>
<section><h2>How much house can you afford in ${esc(st.name)}?</h2>
${table(['Salary', `Take-home / month in ${esc(st.name)}`, 'Housing budget (28% of gross)', 'Home price', 'Share of take-home'], affordRows(st.slug, rate, year))}
<p class="note">Single filer, ${year} federal and ${esc(st.name)} taxes, 20% down, 30-year loan at ${RATE}%, ${esc(st.name)} average property tax and insurance. Lenders also look at your other debts.</p></section>
${relatedLinks(st, 'mortgage')}`;
  return {
    path: `/mortgage-calculator/${st.slug}/`,
    title: `${st.name} Mortgage Calculator – Payment with ${st.name} Property Tax`,
    h1: `${st.name} Mortgage Calculator`,
    description: `Estimate your monthly mortgage payment in ${st.name}, including the state's ${pct2(rate)} average property tax, insurance and PMI. A $400,000 home costs about ${usd0(m400.total)} a month.`,
    lead: `See your full monthly payment in ${st.name}: principal, interest, ${st.name} property tax (${pct2(rate)} on average), insurance and PMI, at today's rates.`,
    calc: mortgageForm({ state: st.slug }),
    body, faq,
    group: 'state-mortgage', navLabel: `${st.name} mortgage`,
    crumbs: [['Mortgage calculator', '/mortgage-calculator/'], [st.name, null]],
  };
}

export function buildMoneyPages(year, YEAR_LABEL) {
  const L = RETIREMENT_LIMITS[year] || RETIREMENT_LIMITS[2026];
  const states = STATE_LIST.map((st) => stateMortgagePage(st, year, YEAR_LABEL));
  const taxLinks = `<ul class="link-grid">${[...STATE_LIST].sort((a, b) => PROPERTY_TAX[a.slug][0] - PROPERTY_TAX[b.slug][0]).map((s) => `<li><a href="/mortgage-calculator/${s.slug}/">${esc(s.name)} <small>(${pct2(PROPERTY_TAX[s.slug][0])})</small></a></li>`).join('')}</ul>`;
  const rateRows = [6, 6.5, 7, RATE, 7.5, 8].map((r) => {
    const a30 = amortize({ principal: 320000, ratePct: r, years: 30 });
    const a15 = amortize({ principal: 320000, ratePct: r - 0.67, years: 15 });
    return `<tr><td>${r}%</td><td>${usd0(a30.payment)}</td><td>${usd0(a30.totalInterest)}</td><td>${usd0(a15.payment)}</td><td>${usd0(a15.totalInterest)}</td></tr>`;
  }).join('');
  const m400 = mortgage({ price: 400000, downPct: 20, ratePct: RATE, propertyTaxPct: US_PROPERTY_TAX * 100, insuranceYear: INS });

  const loanRows = [[10000, 3], [20000, 5], [30000, 5], [35000, 6], [50000, 7]].map(([p, y]) => {
    const cells = [7, 10, 14].map((r) => amortize({ principal: p, ratePct: r, years: y }).payment);
    return `<tr><td>${usd0(p)}</td><td>${y} years</td>${cells.map((c) => `<td>${usd0(c)}</td>`).join('')}</tr>`;
  }).join('');
  const car = amortize({ principal: 30000, ratePct: 7, years: 5 });

  const autoRows = [15000, 20000, 25000, 30000, 40000, 50000].map((p) => `<tr><td>${usd0(p)}</td>${[36, 48, 60, 72, 84].map((m) => `<td>${usd0(amortize({ principal: p, ratePct: 7, years: m / 12 }).payment)}</td>`).join('')}</tr>`).join('');
  const rateRows2 = [4, 6, 8, 10, 12, 15].map((r) => { const a = amortize({ principal: 30000, ratePct: r, years: 5 }); return `<tr><td>${r}%</td><td>${usd0(a.payment)}</td><td>${usd0(a.totalInterest)}</td></tr>`; }).join('');
  const auto = autoLoan({});
  const a60 = amortize({ principal: 30000, ratePct: 7, years: 5 }), a72 = amortize({ principal: 30000, ratePct: 7, years: 6 }), a84 = amortize({ principal: 30000, ratePct: 7, years: 7 });
  const c20 = compound({ principal: 10000, monthly: 500, ratePct: 7, years: 30 });
  const compRows = [5, 10, 15, 20, 25, 30].map((y) => { const r = c20.yearly[y - 1]; return `<tr><td>${y}</td><td>${usd0(r.contributed)}</td><td>${usd0(r.interest)}</td><td><b>${usd0(r.balance)}</b></td></tr>`; }).join('');
  const rule72 = [4, 6, 8, 10].map((r) => `${r}%: about ${Math.round(72 / r)} years`).join(', ');

  const cardRows = [[3000, 100], [5000, 150], [5000, 250], [10000, 300], [10000, 500], [20000, 600]].map(([b, p]) => {
    const r = cardPayoff({ balance: b, aprPct: 22, payment: p });
    return `<tr><td>${usd0(b)}</td><td>${usd0(p)}</td><td>${r.months} months</td><td>${usd0(r.totalInterest)}</td></tr>`;
  }).join('');
  const minPay = cardPayoff({ balance: 5000, aprPct: 22, payment: 125 });

  const retRows = [[25, 6], [25, 10], [35, 6], [35, 10], [45, 10], [45, 15]].map(([age, c]) => {
    const r = retirement({ age, salary: 60000, contribPct: c, year });
    return `<tr><td>${age}</td><td>${c}%</td><td><b>${usd0(r.balance)}</b></td><td>${usd0(r.monthlyIncome4pct)}</td></tr>`;
  }).join('');
  const r30 = retirement({ age: 30, salary: 60000, contribPct: 6, year });

  const rbRows = [[1800, 3], [2000, 5], [2200, 7], [2200, 10], [2600, 10], [2200, 15]].map(([rent, h]) => {
    const r = rentVsBuy({ price: 400000, ratePct: RATE, rent, horizon: h });
    return `<tr><td>${usd0(rent)}</td><td>${h} years</td><td>${usd0(r.buyer)}</td><td>${usd0(r.renter)}</td><td><b>${r.winner === 'buy' ? 'Buy' : 'Rent'}</b></td></tr>`;
  }).join('');
  const rb10 = rentVsBuy({ price: 400000, ratePct: RATE, rent: 2200, horizon: 10 });

  const hubs = [
    {
      path: '/mortgage-calculator/',
      title: 'Mortgage Calculator – Monthly Payment with Taxes, Insurance & PMI',
      h1: 'Mortgage Calculator',
      description: `Free mortgage calculator with property tax by state, insurance, PMI and extra payments. At ${RATE}%, a $400,000 home with 20% down costs about ${usd0(m400.total)} a month.`,
      lead: 'Find your full monthly house payment, not just principal and interest. Pick your state to fill in its average property tax.',
      calc: mortgageForm(),
      body: `<section><h2>Monthly payment by home price</h2>${table(['Home price', 'Principal &amp; interest', 'Property tax', 'Insurance', 'Total / month'], paymentRows(US_PROPERTY_TAX))}
<p class="note">20% down, 30-year fixed at ${RATE}% (${MORTGAGE_RATES.source}, ${MORTGAGE_RATES.asOf}), U.S. average property tax of ${pct2(US_PROPERTY_TAX)}.</p></section>
<section><h2>How the interest rate changes your payment</h2>${table(['Rate (30-year)', '30-year payment', '30-year total interest', '15-year payment*', '15-year total interest'], rateRows)}
<p class="note">$320,000 loan. *15-year loans usually cost about 0.67 points less; the 15-year column uses that lower rate.</p></section>
<section><h2>What is in a mortgage payment</h2><ol class="steps">
<li><b>Principal and interest.</b> The fixed loan payment. Early payments are mostly interest.</li>
<li><b>Property tax.</b> Usually paid monthly into an escrow account. It ranges from about 0.3% of home value a year in Hawaii to almost 1.9% in New Jersey and Illinois.</li>
<li><b>Homeowners insurance.</b> Lenders require it; costs vary a lot by state and by risk of storms and fire.</li>
<li><b>PMI.</b> Private mortgage insurance on conventional loans with less than 20% down, often 0.3% to 1.5% of the loan a year (this calculator uses 0.5%). It ends when you reach 22% equity.</li>
<li><b>HOA dues</b> if the home is in a homeowners association.</li></ol></section>
<section><h2>Mortgage calculators by state</h2><p>Sorted from the lowest to the highest average property tax rate. Each state page also shows how much house you can afford there after state taxes.</p>${taxLinks}</section>`,
      faq: [
        { q: 'What is the monthly payment on a $400,000 house?', a: `With 20% down and a 30-year fixed loan at ${RATE}%, principal and interest is about ${usd0(m400.principalInterest)} a month. With average property tax and insurance the total is about ${usd0(m400.total)}.` },
        { q: 'How much does an extra payment save?', a: `On a $320,000 loan at ${RATE}%, paying an extra $200 a month saves about ${usd0(amortize({ principal: 320000, ratePct: RATE, years: 30 }).totalInterest - amortize({ principal: 320000, ratePct: RATE, years: 30, extraMonthly: 200 }).totalInterest)} of interest and pays the loan off ${Math.round((360 - amortize({ principal: 320000, ratePct: RATE, years: 30, extraMonthly: 200 }).months) / 12)} years early.` },
        { q: 'How much house can I afford?', a: 'A common guideline is to keep the full payment (including tax and insurance) under 28% of your gross monthly income, and all debts under 36%. The state pages show what that means after state taxes.' },
      ],
      group: 'money', navLabel: 'Mortgage', crumbs: [['Mortgage calculator', null]],
    },
    ...states,
    {
      path: '/loan-calculator/',
      title: 'Loan Calculator – Monthly Payment & Total Interest',
      h1: 'Loan Calculator',
      description: 'Free loan calculator for personal loans, car loans and student loans. See your monthly payment, total interest and how much extra payments save.',
      lead: 'Enter the amount, rate and term of any fixed-rate loan to see the monthly payment and what it costs in interest.',
      calc: loanForm(),
      body: `<section><h2>Monthly payment examples</h2>${table(['Loan', 'Term', 'At 7%', 'At 10%', 'At 14%'], loanRows)}</section>
<section><h2>How loan payments are calculated</h2><p>Payment = loan × r ÷ (1 − (1 + r)<sup>−n</sup>), where r is the yearly rate divided by 12 and n is the number of months. Each payment covers that month's interest first, and the rest lowers the balance, so the interest part shrinks over time.</p></section>`,
      faq: [
        { q: 'What is the payment on a $30,000 car loan?', a: `At 7% for 5 years, about ${usd0(car.payment)} a month, with ${usd0(car.totalInterest)} of total interest.` },
        { q: 'Is it better to choose a shorter loan?', a: 'A shorter term has a higher payment but much less total interest. If the payment is tight, a longer term with extra payments when you can gives you flexibility.' },
      ],
      group: 'money', navLabel: 'Loan', crumbs: [['Loan calculator', null]],
    },
    {
      path: '/auto-loan-calculator/',
      title: 'Auto Loan Calculator – Car Payment with Tax, Trade-In & Down Payment',
      h1: 'Auto Loan Calculator',
      description: `Free car loan calculator with sales tax, fees, trade-in and down payment. A $30,000 loan at 7% for 60 months costs about ${usd0(a60.payment)} a month.`,
      lead: 'Find your monthly car payment and the full cost of the loan, including sales tax, fees, your trade-in and any amount you still owe on it.',
      calc: autoLoanForm(),
      body: `<section><h2>Car payment by loan amount and term</h2>${table(['Loan amount', '36 months', '48 months', '60 months', '72 months', '84 months'], autoRows)}
<p class="note">7% APR. Your rate depends on your credit score, the lender and whether the car is new or used.</p></section>
<section><h2>How the interest rate changes a $30,000 car loan</h2>${table(['APR', 'Monthly payment (60 months)', 'Total interest'], rateRows2)}</section>
<section><h2>Tips before you finance a car</h2><ul>
<li><b>Get pre-approved</b> by a bank or credit union before you visit the dealer, so you can compare its offer.</li>
<li><b>Keep the term short.</b> On a $30,000 loan at 7%, stretching 60 months to 84 lowers the payment from ${usd0(a60.payment)} to ${usd0(a84.payment)} but adds ${usd0(a84.totalInterest - a60.totalInterest)} of interest, and you may owe more than the car is worth for years.</li>
<li><b>Put money down.</b> 20% down on a new car (10% on used) helps avoid negative equity.</li>
<li><b>Negotiate the price, not the payment.</b> A dealer can hit any monthly payment by stretching the term.</li>
<li><b>Trade-in and sales tax:</b> most states tax only the price minus your trade-in, which saves tax. A few, such as California and Virginia, tax the full price; check your state's rule and untick the box in the calculator if it applies.</li></ul></section>
<section><h2>Other loan calculators</h2><ul class="link-grid"><li><a href="/loan-calculator/">Loan calculator</a></li><li><a href="/mortgage-calculator/">Mortgage calculator</a></li><li><a href="/credit-card-payoff-calculator/">Credit card payoff</a></li><li><a href="/simple-interest-calculator/">Simple interest calculator</a></li></ul></section>`,
      faq: [
        { q: 'What is the monthly payment on a $30,000 car loan?', a: `At 7% APR: about ${usd0(amortize({ principal: 30000, ratePct: 7, years: 4 }).payment)} for 48 months, ${usd0(a60.payment)} for 60 months and ${usd0(a72.payment)} for 72 months.` },
        { q: 'How much car can I afford?', a: 'A common guideline is to keep the car payment under 10% to 15% of your take-home pay, and all car costs (payment, insurance, gas, upkeep) under about 20%.' },
        { q: 'Is sales tax included in an auto loan?', a: `Usually yes: dealers add sales tax and fees to the amount you finance unless you pay them up front. In the default example ($35,000 car, $5,000 down, 6% tax, $800 fees) you finance ${usd0(auto.loan)}, including ${usd0(auto.tax)} of tax.` },
        { q: 'What happens if I owe more on my trade-in than it is worth?', a: 'That negative equity is usually added to the new loan, so you pay interest on it. Enter what you owe and the calculator includes it.' },
      ],
      group: 'money', navLabel: 'Auto loan', crumbs: [['Auto loan calculator', null]],
    },
    {
      path: '/compound-interest-calculator/',
      title: 'Compound Interest Calculator – Savings Growth with Monthly Deposits',
      h1: 'Compound Interest Calculator',
      description: 'See how your savings grow with compound interest and monthly contributions. Free calculator with a year-by-year table.',
      lead: 'Enter a starting amount, a monthly deposit and a rate to see how compound interest grows your money over time.',
      calc: compoundForm(),
      body: `<section><h2>Example: $10,000 plus $500 a month at 7%</h2>${table(['Years', 'You put in', 'Interest earned', 'Balance'], compRows)}
<p class="note">Monthly compounding. 7% a year is a common long-run assumption for a stock index fund; savings accounts usually pay less.</p></section>
<section><h2>The rule of 72</h2><p>Divide 72 by the yearly rate to estimate how many years it takes to double your money: ${rule72}.</p></section>${investLinks('/compound-interest-calculator/')}`,
      faq: [
        { q: 'What is compound interest?', a: 'Interest that is earned on your earlier interest, not just on the money you put in. The longer you leave it, the faster it grows.' },
        { q: 'How much will $500 a month grow to?', a: `Starting with $10,000 and adding $500 a month at 7%, you would have about ${usd0(c20.yearly[19].balance)} after 20 years and ${usd0(c20.balance)} after 30 years.` },
      ],
      group: 'invest', navLabel: 'Compound interest', crumbs: [['Compound interest calculator', null]],
    },
    {
      path: '/credit-card-payoff-calculator/',
      title: 'Credit Card Payoff Calculator – How Long to Pay Off Your Card',
      h1: 'Credit Card Payoff Calculator',
      description: 'Find out how long it will take to pay off your credit card and how much interest you will pay, or what payment clears it by your goal date.',
      lead: 'Enter your balance, APR and monthly payment to see when you will be debt-free, or set a target and get the payment you need.',
      calc: cardForm(),
      body: `<section><h2>Payoff examples at 22% APR</h2>${table(['Balance', 'Monthly payment', 'Time to pay off', 'Interest paid'], cardRows)}
<p class="note">Assumes no new charges. Credit card APRs in the U.S. average a little over 20%.</p></section>
<section><h2>Ways to pay it off faster</h2><ul><li><b>Pay more than the minimum.</b> Minimum payments are often just interest plus 1% of the balance.</li><li><b>Avalanche:</b> put extra money on the card with the highest APR first. It saves the most interest.</li><li><b>Snowball:</b> clear the smallest balance first for quick wins.</li><li><b>Balance transfer:</b> a 0% intro offer can help if you can pay it off before the promo ends (watch the 3% to 5% transfer fee).</li></ul></section>`,
      faq: [
        { q: 'How long will it take to pay off $5,000 on a credit card?', a: `At 22% APR, paying $125 a month takes ${minPay.months} months and costs ${usd0(minPay.totalInterest)} in interest. Paying $250 a month cuts it to ${cardPayoff({ balance: 5000, aprPct: 22, payment: 250 }).months} months.` },
        { q: 'What payment pays off my card in 2 years?', a: `For a $5,000 balance at 22% APR, about ${usd0(cardPaymentFor({ balance: 5000, aprPct: 22, months: 24 }))} a month.` },
      ],
      group: 'money', navLabel: 'Credit card payoff', crumbs: [['Credit card payoff calculator', null]],
    },
    {
      path: '/401k-calculator/',
      title: `401(k) Calculator ${YEAR_LABEL} – Retirement Savings with Employer Match`,
      h1: '401(k) Retirement Calculator',
      description: `Project your 401(k) balance at retirement with your contribution, employer match, raises and the ${year} IRS limit of ${usd0(L.k401)}.`,
      lead: 'See how much your 401(k) could grow by retirement, including your employer match and the IRS contribution limits.',
      calc: retirementForm({ year }),
      body: `<section><h2>401(k) limits</h2>${table(['Year', 'Employee limit', 'Catch-up (50+)', 'Catch-up (60–63)', 'IRA limit'], Object.entries(RETIREMENT_LIMITS).map(([y, l]) => `<tr><td>${y}</td><td>${usd0(l.k401)}</td><td>${usd0(l.catchUp50)}</td><td>${usd0(l.catchUp60to63)}</td><td>${usd0(l.ira)}</td></tr>`).join(''))}<p class="note">Source: IRS.</p></section>
<section><h2>What you could have at 65</h2>${table(['Starting age', 'You contribute', 'Balance at 65', 'Monthly income (4% rule)'], retRows)}
<p class="note">$60,000 salary with 3% yearly raises, 50% employer match up to 6% of pay, 6% yearly return, starting from $0. Not adjusted for inflation.</p></section>${investLinks('/401k-calculator/')}`,
      faq: [
        { q: 'How much will my 401(k) be worth at retirement?', a: `A 30-year-old earning $60,000 who saves 6% with a 50% match up to 6% could have about ${usd0(r30.balance)} at 65 with a 6% return and 3% raises.` },
        { q: `What is the 401(k) limit for ${year}?`, a: `${usd0(L.k401)} for employee contributions, plus ${usd0(L.catchUp50)} in catch-up contributions from age 50 (${usd0(L.catchUp60to63)} at ages 60 to 63). Employer contributions do not count toward this limit.` },
        { q: 'Should I always get the full employer match?', a: 'Usually yes. A 50% match is an instant 50% return on the money you put in, which is hard to beat anywhere else.' },
      ],
      group: 'invest', navLabel: '401(k)', crumbs: [['401(k) calculator', null]],
    },
    {
      path: '/rent-vs-buy-calculator/',
      title: 'Rent vs. Buy Calculator – Is It Better to Rent or Buy a Home?',
      h1: 'Rent vs. Buy Calculator',
      description: 'Compare renting and buying a home over time, including mortgage interest, property tax, maintenance, home price growth and investing the difference.',
      lead: 'Buying is not always better. Compare your net worth after renting and investing the difference versus buying and building equity.',
      calc: rentBuyForm(),
      body: `<section><h2>Rent or buy a $400,000 home?</h2>${table(['Rent', 'Years', 'Net worth if you buy', 'Net worth if you rent', 'Better'], rbRows)}
<p class="note">20% down, ${RATE}% 30-year mortgage, ${pct2(US_PROPERTY_TAX)} property tax, 1% maintenance, 3% home price and rent growth, 6% return on invested savings, 3% buying and 6% selling costs.</p></section>
<section><h2>What decides it</h2><ul><li><b>How long you stay.</b> Buying and selling costs about 9% of the price, so short stays favor renting.</li><li><b>Price-to-rent ratio.</b> If a home costs more than about 20 times a year's rent, renting often wins.</li><li><b>Mortgage rates.</b> Higher rates make buying more expensive month to month.</li><li><b>What the renter does with the savings.</b> The math only favors renting if the difference is actually invested.</li></ul></section>`,
      faq: [
        { q: 'Is it better to rent or buy?', a: `It depends on prices, rates and how long you stay. For a $400,000 home renting at $2,200 a month, ${rb10.winner === 'buy' ? 'buying' : 'renting'} comes out ahead after 10 years with today's ${RATE}% rates in this example${rb10.breakEven ? `, with buying pulling ahead after ${rb10.breakEven} years` : ''}.` },
        { q: 'What costs does this include?', a: 'Mortgage principal and interest, property tax, insurance, maintenance, PMI if you put less than 20% down, closing costs, selling costs, home price growth, rent increases and the return the renter earns by investing.' },
      ],
      group: 'money', navLabel: 'Rent vs. buy', crumbs: [['Rent vs. buy calculator', null]],
    },
  ];
  return hubs;
}
