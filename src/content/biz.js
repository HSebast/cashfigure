// Pages: PayPal, eBay and Etsy fee calculators, YouTube money, raise, freelance rate, break-even, NPV and IRR.
import { PAYPAL, EBAY, ETSY, FEES_AS_OF } from '../data/fees.js';
import { paypalFee, ebayFee, etsyFee, youtube, raise, freelanceRate, breakEven, cashFlowAnalysis } from '../biz.js';
import { paypalForm, ebayForm, etsyForm, youtubeForm, raiseForm, freelanceForm, breakEvenForm, cashFlowForm } from '../forms-biz.js';

export const B = {
  paypal: '/paypal-fee-calculator/', ebay: '/ebay-fee-calculator/', etsy: '/etsy-fee-calculator/', youtube: '/youtube-money-calculator/',
  raise: '/raise-calculator/', freelance: '/freelance-rate-calculator/', breakeven: '/break-even-calculator/', npv: '/npv-calculator/', irr: '/irr-calculator/',
};
export const BIZ_LINKS = [['PayPal fee calculator', B.paypal], ['eBay fee calculator', B.ebay], ['Etsy fee calculator', B.etsy], ['YouTube money calculator', B.youtube], ['Raise calculator', B.raise], ['Freelance rate calculator', B.freelance], ['Break-even calculator', B.breakeven], ['NPV calculator', B.npv], ['IRR calculator', B.irr]];

const usd = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const more = (current, extra = []) => `<section><h2>More business and money calculators</h2><ul class="link-grid">${[...BIZ_LINKS, ...extra].filter(([, h]) => h !== current).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
const page = (p) => ({ group: 'business', region: 'us', crumbs: [[p.h1, null]], ...p });

function paypalPage() {
  const amounts = [10, 25, 50, 100, 250, 500, 1000];
  const rowsHtml = amounts.map((a) => { const c = paypalFee({ amount: a }), g = paypalFee({ amount: a, type: 'goods' }), i = paypalFee({ amount: a, international: true }); return tr([usd(a), usd(c.fee), usd(c.net), usd(g.fee), usd(i.fee)]); }).join('');
  const ex = paypalFee({ amount: 100 }), ask = paypalFee({ amount: 100, mode: 'ask' });
  return page({
    path: B.paypal,
    title: 'PayPal Fee Calculator – PayPal Fees 2026 (3.49% + $0.49)',
    h1: 'PayPal Fee Calculator',
    description: `Calculate PayPal fees on any payment, or how much to ask for to receive an exact amount. U.S. rates as of ${FEES_AS_OF}: ${usd(ex.fee)} on a $100 checkout payment.`,
    lead: 'See what PayPal keeps from a payment and what you receive, for checkout, goods and services, card, Venmo and QR code payments, at home or from abroad.',
    calc: paypalForm(),
    body: `<section><h2>PayPal fees on common amounts</h2>${table(['Payment', 'Checkout fee', 'You receive', 'Goods &amp; services (2.99%)', 'International checkout'], rowsHtml)}
<p class="note">U.S. PayPal business rates (merchant fees page, last updated November 23, 2026): fixed fee $${PAYPAL.fixed.toFixed(2)} per transaction where it applies, +${PAYPAL.internationalPct}% for buyers outside the U.S.</p></section>
<section><h2>PayPal fee rates (U.S.)</h2><ul>${Object.values(PAYPAL.types).map((t) => `<li>${t.label}</li>`).join('')}</ul>
<p>Sending money to friends and family from a PayPal balance or bank account in the U.S. is free; paying with a card has a fee. Currency conversion adds a separate spread.</p></section>
<section><h2>How to receive an exact amount</h2><p>To receive $100 after a 3.49% + $0.49 fee, ask for ($100 + $0.49) ÷ (1 − 0.0349) = <b>${usd(ask.charge)}</b>. Choose "How much to ask for" in the calculator to do this for any amount.</p></section>
${more(B.paypal)}`,
    faq: [
      { q: 'How much does PayPal charge on $100?', a: `${usd(ex.fee)} for a PayPal Checkout or invoice payment (3.49% + $0.49), so you receive ${usd(ex.net)}. A goods and services payment sent to you costs $2.99.` },
      { q: 'Does PayPal charge for friends and family?', a: 'Not in the U.S. when the money comes from a PayPal balance or bank account. Funding with a credit or debit card has a fee, and those payments have no purchase protection.' },
    ],
  });
}

function ebayPage() {
  const rowsHtml = [10, 25, 50, 100, 250, 500, 1000].map((p) => { const r = ebayFee({ price: p, shipping: 0, taxPct: 7 }); return tr([usd(p), usd(r.fvf), usd(r.orderFee), usd(r.fees), `${r.feePct.toFixed(1)}%`]); }).join('');
  const ex = ebayFee({ price: 50, shipping: 8, taxPct: 7, itemCost: 20, shippingCost: 8 });
  return page({
    path: B.ebay,
    title: 'eBay Fee Calculator 2026 – Fees, Profit & Margin',
    h1: 'eBay Fee Calculator',
    description: `Work out eBay selling fees and your profit: the 13.6% final value fee, per-order fee, promoted listings and international fees. A $50 item with $8 shipping costs ${usd(ex.fees)} in fees.`,
    lead: 'Enter the sale price, shipping and your costs to see eBay’s fees, what you keep and your profit margin.',
    calc: ebayForm(),
    body: `<section><h2>eBay fees by sale price</h2>${table(['Sale price', 'Final value fee', 'Per-order fee', 'Total fees', 'Share of price'], rowsHtml)}
<p class="note">Most categories, free shipping, 7% buyer sales tax (eBay charges its fee on the total including tax). U.S. fees as of ${FEES_AS_OF}.</p></section>
<section><h2>How eBay fees work</h2><ul>
<li><b>Final value fee:</b> 13.6% of the total the buyer pays (item, shipping and sales tax) up to $7,500, then 2.35% on the rest. Some categories differ: trading cards 13.25%, women's handbags 15%, athletic shoes 8% from $150.</li>
<li><b>Per-order fee:</b> $${EBAY.orderFeeLow.toFixed(2)} on orders of $10 or less, $${EBAY.orderFeeHigh.toFixed(2)} above.</li>
<li><b>Insertion fees:</b> 250 free listings a month, then $0.35 each.</li>
<li><b>Promoted listings:</b> the ad rate you choose, charged only when the item sells through the ad.</li>
<li><b>International fee:</b> 1.65% when the buyer is abroad and you do not use eBay International Shipping.</li>
<li><b>Below-standard sellers</b> pay 6% more on the final value fee.</li></ul></section>
${more(B.ebay)}`,
    faq: [
      { q: 'How much does eBay take from a $50 sale?', a: `With $8 shipping and 7% sales tax, eBay takes about ${usd(ex.fees)}: ${usd(ex.fvf)} final value fee plus the ${usd(ex.orderFee)} per-order fee. That is ${ex.feePct.toFixed(1)}% of what the buyer pays you.` },
      { q: 'Does eBay charge fees on shipping and tax?', a: 'Yes. The final value fee is a percentage of the total amount of the sale, which includes shipping, handling and sales tax.' },
    ],
  });
}

function etsyPage() {
  const rowsHtml = [10, 20, 30, 50, 100, 200].map((p) => { const r = etsyFee({ price: p, shipping: 5, taxPct: 7 }); const a = etsyFee({ price: p, shipping: 5, taxPct: 7, offsite: 'small' }); return tr([usd(p), usd(r.fees), `${r.feePct.toFixed(1)}%`, usd(a.fees)]); }).join('');
  const ex = etsyFee({ price: 30, shipping: 5, taxPct: 7, itemCost: 8, shippingCost: 5 });
  return page({
    path: B.etsy,
    title: 'Etsy Fee Calculator 2026 – Fees, Profit & Pricing',
    h1: 'Etsy Fee Calculator',
    description: `Calculate Etsy fees and profit: $0.20 listing fee, 6.5% transaction fee, 3% + $0.25 payment processing and Offsite Ads. A $30 item with $5 shipping costs ${usd(ex.fees)} in fees.`,
    lead: 'See how much Etsy takes from each sale and what you keep after materials and shipping, so you can price your items with confidence.',
    calc: etsyForm(),
    body: `<section><h2>Etsy fees by item price</h2>${table(['Item price', 'Etsy fees', 'Share of sale', 'With a 15% Offsite Ad'], rowsHtml)}
<p class="note">$5 shipping charged, 7% buyer sales tax, U.S. shop, fees as of ${FEES_AS_OF}.</p></section>
<section><h2>Etsy fees explained (U.S. shops)</h2><ul>
<li><b>Listing fee:</b> $${ETSY.listing.toFixed(2)} per listing, renewed every 4 months or when an item sells.</li>
<li><b>Transaction fee:</b> ${ETSY.transactionPct}% of the item price plus shipping and gift wrap.</li>
<li><b>Payment processing:</b> ${ETSY.processingPct}% + $${ETSY.processingFixed.toFixed(2)} of the total the buyer pays, including tax.</li>
<li><b>Offsite Ads:</b> ${ETSY.offsiteSmallPct}% (or ${ETSY.offsiteLargePct}% for shops over $10,000 a year) when a sale comes from an Etsy ad on another site, capped at $${ETSY.offsiteCap}.</li></ul>
<p>Sellers outside the U.S. pay different processing rates and may pay a regulatory operating fee.</p></section>
${more(B.etsy)}`,
    faq: [
      { q: 'How much does Etsy take per sale?', a: `About 10% to 12% on a typical sale. On a $30 item with $5 shipping, fees are ${usd(ex.fees)} (${ex.feePct.toFixed(1)}%). An Offsite Ad sale adds 12% to 15% more.` },
      { q: 'Does Etsy charge fees on shipping?', a: 'Yes. The 6.5% transaction fee applies to the shipping you charge, and payment processing applies to the full order total including tax.' },
    ],
  });
}

function youtubePage() {
  const rowsHtml = [1000, 10000, 100000, 1000000].map((v) => tr([v.toLocaleString('en-US'), ...[1, 3, 5, 10].map((r) => usd0(youtube({ dailyViews: v / 30.4, rpm: r }).month))])).join('');
  const ex = youtube({ dailyViews: 1000000 / 30.4, rpm: 3 });
  return page({
    path: B.youtube,
    title: 'YouTube Money Calculator – How Much YouTubers Make',
    h1: 'YouTube Money Calculator',
    description: `Estimate YouTube earnings from views and RPM, for long videos and Shorts. One million views a month at a $3 RPM earns about ${usd0(ex.month)}.`,
    lead: 'Enter your daily views and RPM to estimate what a channel earns from ads per day, month and year.',
    calc: youtubeForm(),
    body: `<section><h2>Monthly earnings by views and RPM</h2>${table(['Views per month', '$1 RPM', '$3 RPM', '$5 RPM', '$10 RPM'], rowsHtml)}</section>
<section><h2>RPM vs. CPM</h2><p><b>CPM</b> is what advertisers pay per 1,000 ad impressions. <b>RPM</b> is what you actually earn per 1,000 views after YouTube's share (creators keep 55% of ad revenue on long-form videos and 45% on Shorts) and after views with no ads. RPM is the number to use; you can find yours in YouTube Studio under Analytics, Revenue.</p>
<p>RPM depends on the topic and audience. Personal finance, business and tech channels with U.S. viewers often earn $8 to $15 or more; gaming, music and entertainment are often $1 to $4. Shorts usually pay a few cents per 1,000 views.</p></section>
<section><h2>How to start earning</h2><p>To join the YouTube Partner Program and earn from ads, a channel needs 1,000 subscribers plus either 4,000 public watch hours in the last 12 months or 10 million Shorts views in the last 90 days. Many creators earn more from sponsorships, memberships and affiliate links than from ads.</p></section>
${more(B.youtube)}`,
    faq: [
      { q: 'How much does YouTube pay for 1 million views?', a: 'Usually $1,000 to $5,000 for long-form videos (RPM of $1 to $5), and more in high-paying niches like finance. One million Shorts views typically pays $30 to $100.' },
      { q: 'How much does a YouTuber with 100,000 subscribers make?', a: 'It depends on views, not subscribers. A channel with 100,000 subscribers getting 300,000 views a month at a $4 RPM earns about $1,200 a month from ads.' },
    ],
  });
}

function raisePage() {
  const rowsHtml = [40000, 50000, 60000, 75000, 100000].map((s) => tr([usd0(s), ...[3, 5, 10].map((p) => usd0(raise({ salary: s, raisePct: p }).newSalary)), usd(raise({ salary: s, raisePct: 5 }).perCheck)])).join('');
  return page({
    path: B.raise,
    title: 'Raise Calculator – Pay Increase Percentage & New Salary',
    h1: 'Raise Calculator',
    description: 'Calculate your new salary after a raise, or the raise percentage from your old and new pay. See the increase per year, month, paycheck and hour.',
    lead: 'Enter your salary and raise to see your new pay, or enter your new salary to find the percentage increase.',
    calc: raiseForm(),
    body: `<section><h2>New salary after a raise</h2>${table(['Current salary', '+3%', '+5%', '+10%', '+5% per biweekly paycheck'], rowsHtml)}</section>
<section><h2>How to calculate a raise</h2><p>New salary = current salary × (1 + raise %). Raise % = (new salary − old salary) ÷ old salary × 100. For example, going from $60,000 to $64,000 is a 6.67% raise.</p>
<p>A raise is taxed at your top rate, so the take-home increase is smaller. Use the <a href="/paycheck-calculator/">paycheck calculator</a> with your new salary to see the after-tax difference.</p></section>
<section><h2>What is a good raise?</h2><p>Typical merit raises in the U.S. are around 3% to 4% a year. A raise below inflation lowers your real pay. Changing jobs or getting promoted often brings 10% to 20%.</p></section>
${more(B.raise, [['Salary to hourly', '/salary-to-hourly-calculator/'], ['Paycheck calculator', '/paycheck-calculator/']])}`,
    faq: [
      { q: 'How much is a 5% raise on $60,000?', a: '$3,000 a year, for a new salary of $63,000. That is $250 a month or about $115 more per biweekly paycheck before tax.' },
      { q: 'How do I calculate my raise percentage?', a: 'Subtract your old salary from your new salary, divide by the old salary and multiply by 100.' },
    ],
  });
}

function freelancePage() {
  const ex = freelanceRate({ income: 70000, expenses: 8000, taxPct: 30, hoursWeek: 30, weeksOff: 6, profitPct: 10 });
  const rowsHtml = [40000, 60000, 80000, 100000, 150000].map((i) => tr([usd0(i), ...[20, 25, 30].map((h) => usd(freelanceRate({ income: i, expenses: 8000, taxPct: 30, hoursWeek: h, weeksOff: 6, profitPct: 10 }).hourly))])).join('');
  return page({
    path: B.freelance,
    title: 'Freelance Rate Calculator – What Hourly Rate Should I Charge?',
    h1: 'Freelance Rate Calculator',
    description: `Find the hourly and day rate you need as a freelancer or consultant to cover taxes, costs and time off. To take home $70,000 you need about ${usd(ex.hourly)} an hour.`,
    lead: 'Start from the income you want to keep, add business costs and taxes, and divide by the hours you can really bill.',
    calc: freelanceForm(),
    body: `<section><h2>Hourly rate by target income</h2>${table(['Take-home income', '20 billable h/week', '25 billable h/week', '30 billable h/week'], rowsHtml)}
<p class="note">$8,000 of business costs, 30% taxes, 6 weeks off, 10% safety margin.</p></section>
<section><h2>Why freelancers charge more than employees earn per hour</h2><ul>
<li><b>Self-employment tax:</b> you pay both halves of Social Security and Medicare (15.3%). See the <a href="/self-employment-tax-calculator/">1099 tax calculator</a>.</li>
<li><b>No paid time off:</b> vacation, sick days and holidays are unpaid.</li>
<li><b>Unbilled time:</b> sales, admin and learning take 25% to 40% of working hours.</li>
<li><b>Your own benefits:</b> health insurance, retirement savings and equipment.</li></ul></section>
${more(B.freelance, [['1099 self-employment tax', '/self-employment-tax-calculator/']])}`,
    faq: [
      { q: 'How much should I charge as a freelancer?', a: `Enough to cover your target income, taxes, costs and unbilled time. Taking home $70,000 with $8,000 of costs and 30 billable hours a week needs about ${usd(ex.hourly)} an hour.` },
      { q: 'What is the rule of thumb for freelance rates?', a: 'A common shortcut is to take the hourly pay of a similar employee job and multiply by 1.5 to 2 to cover taxes, benefits and unbilled time.' },
    ],
  });
}

function breakEvenPage() {
  const ex = breakEven({ fixed: 10000, price: 50, variable: 20 });
  const rowsHtml = [[5000, 25, 10], [10000, 50, 20], [20000, 100, 60], [50000, 30, 12]].map(([f, p, v]) => { const r = breakEven({ fixed: f, price: p, variable: v }); return tr([usd0(f), usd(p), usd(v), r.units.toLocaleString('en-US'), usd0(r.revenue)]); }).join('');
  return page({
    path: B.breakeven,
    title: 'Break-Even Calculator – Break-Even Point in Units & Sales',
    h1: 'Break-Even Calculator',
    description: `Find how many units you need to sell to cover your costs. With $10,000 of fixed costs, a $50 price and $20 variable cost, you break even at ${ex.units} units.`,
    lead: 'Enter fixed costs, price and variable cost per unit to find the break-even point, your contribution margin and the sales needed for a profit target.',
    calc: breakEvenForm(),
    body: `<section><h2>Break-even formula</h2><p>Break-even units = fixed costs ÷ (price − variable cost per unit). The difference between price and variable cost is the <b>contribution margin</b>: what each sale adds toward fixed costs and then profit.</p>
${table(['Fixed costs', 'Price', 'Variable cost', 'Break-even units', 'Break-even sales'], rowsHtml)}</section>
<section><h2>How to lower your break-even point</h2><ul><li>Raise prices: even a small increase goes straight to the margin.</li><li>Cut variable costs: cheaper materials, shipping or payment fees.</li><li>Reduce fixed costs: rent, subscriptions, salaries.</li></ul></section>
${more(B.breakeven, [['ROI calculator', '/roi-calculator/']])}`,
    faq: [
      { q: 'How do you calculate the break-even point?', a: 'Divide fixed costs by the contribution margin per unit (price minus variable cost). With $10,000 of fixed costs and a $30 margin, that is 334 units.' },
      { q: 'What is the break-even point in sales dollars?', a: 'Break-even units times price, or fixed costs divided by the contribution margin ratio (margin ÷ price).' },
    ],
  });
}

function cashFlowPage(kind) {
  const ex = cashFlowAnalysis({ initial: 10000, ratePct: 8, flows: [3000, 4000, 4000, 3500] });
  const npvPage = kind === 'npv';
  const rateRows = [4, 6, 8, 10, 12, 15, 20].map((r) => tr([`${r}%`, usd(cashFlowAnalysis({ initial: 10000, ratePct: r, flows: [3000, 4000, 4000, 3500] }).npv)])).join('');
  return page({
    path: npvPage ? B.npv : B.irr,
    title: npvPage ? 'NPV Calculator – Net Present Value of Cash Flows' : 'IRR Calculator – Internal Rate of Return',
    h1: npvPage ? 'NPV Calculator' : 'IRR Calculator',
    description: npvPage ? `Calculate the net present value (NPV) of an investment from its cash flows and discount rate, plus IRR and payback period. Example: ${usd(ex.npv)} at 8%.`
      : `Calculate the internal rate of return (IRR) of an investment from its cash flows, plus NPV and payback period. Example: ${ex.irr}% on a $10,000 project.`,
    lead: npvPage ? 'Enter the initial investment, a discount rate and the yearly cash flows to see what the investment is worth today.' : 'Enter the initial investment and yearly cash flows to find the return rate at which the investment breaks even in today’s money.',
    calc: cashFlowForm({ focus: kind }),
    body: `<section><h2>Example: $10,000 project returning $3,000, $4,000, $4,000 and $3,500</h2><p>NPV at 8% is <b>${usd(ex.npv)}</b>, the IRR is <b>${ex.irr}%</b> and the investment pays back in ${ex.payback.toFixed(1)} years. The NPV falls as the discount rate rises, and reaches zero at the IRR:</p>
${table(['Discount rate', 'NPV'], rateRows)}</section>
<section><h2>${npvPage ? 'NPV formula' : 'What IRR means'}</h2>${npvPage ? '<p>NPV = −initial investment + CF<sub>1</sub>/(1+r) + CF<sub>2</sub>/(1+r)<sup>2</sup> + … + CF<sub>n</sub>/(1+r)<sup>n</sup>. A positive NPV means the investment earns more than the discount rate; a negative one, less.</p>' : '<p>The IRR is the discount rate that makes the NPV exactly zero. If it is higher than your cost of capital or the return you could earn elsewhere, the project adds value. IRR assumes cash flows are reinvested at the IRR itself, so for very uneven flows compare projects with NPV as well.</p>'}</section>
${more(npvPage ? B.npv : B.irr, [['CAGR calculator', '/cagr-calculator/'], ['ROI calculator', '/roi-calculator/']])}`,
    faq: npvPage
      ? [{ q: 'What is a good NPV?', a: 'Any NPV above zero means the investment beats your required return. When comparing projects of similar size, choose the higher NPV.' }, { q: 'What discount rate should I use?', a: 'Your cost of capital or the return you could get on a similar-risk alternative: often 8% to 12% for businesses.' }]
      : [{ q: 'What is a good IRR?', a: 'One above your cost of capital or hurdle rate. Many businesses look for 10% to 20% or more, depending on risk.' }, { q: 'What is the difference between IRR and ROI?', a: 'ROI is the total gain divided by the cost, ignoring time. IRR is a yearly rate that accounts for when each cash flow arrives.' }],
  });
}

export function buildBizPages() {
  return [paypalPage(), ebayPage(), etsyPage(), youtubePage(), raisePage(), freelancePage(), breakEvenPage(), cashFlowPage('npv'), cashFlowPage('irr')];
}
