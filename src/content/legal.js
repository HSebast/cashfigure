// About, Contact, Privacy and Terms pages. Google AdSense and most ad networks require these before approval.
// CONTACT_EMAIL must be a working inbox (set up with Cloudflare Email Routing to forward to the owner).
export const CONTACT_EMAIL = 'contact@cashfigure.com';

export function legalPages({ date, pageCount }) {
  const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;
  return [
    {
      path: '/about/', title: 'About CashFigure – Free Paycheck, Tax and Money Calculators', h1: 'About CashFigure',
      description: 'CashFigure builds fast, free calculators that help people understand their paycheck, taxes and everyday money decisions.',
      main: `<section><p>CashFigure makes simple, fast and free calculators that answer practical money questions well: how much will I actually take home, what will my overtime or bonus be worth after taxes, how much should I set aside as a freelancer, and what will a house really cost each month?</p>
<p>The site has ${pageCount} calculator pages, including a paycheck, hourly and overtime calculator for every state and Washington, D.C., plus take-home pay calculators for every Canadian province and territory, stamp duty and mortgage calculators for every Australian state and territory, UK take-home pay, Stamp Duty and mortgage calculators, take-home pay, mortgage and tax calculators for Ireland and New Zealand, pay, tax and loan calculators for India, South Africa, Singapore and the Netherlands, and calculators in French for Québec and in Norwegian for Norway.</p></section>
<section><h2>How we build our calculators</h2><ul>
<li><b>Official sources.</b> Tax brackets, deductions, credits, wage bases and limits come from the IRS and each state's tax and labor agencies. Every source is listed on our <a href="/methodology/">methodology page</a>.</li>
<li><b>Tested math.</b> Each state's tax rules are checked against hand calculations in automated tests before any update goes live.</li>
<li><b>Kept current.</b> We update the numbers when the IRS or a state publishes new figures, and every page shows when it was last updated.</li>
<li><b>Private by design.</b> Calculations run in your browser. The numbers you type are never sent to us.</li></ul></section>
<section><h2>What we are not</h2><p>CashFigure is an independent website. We are not affiliated with the IRS, any state government, an employer or a lender, and our results are estimates, not tax, legal or financial advice. See our <a href="/terms/">terms of use</a>.</p></section>
<section><h2>Contact</h2><p>Found a mistake or have a suggestion? Write to ${mail}. See the <a href="/contact/">contact page</a>.</p></section>`,
    },
    {
      path: '/contact/', title: 'Contact CashFigure', h1: 'Contact us',
      description: 'How to contact CashFigure with questions, corrections or suggestions about our calculators.',
      main: `<section><p>We read every message. Email us at <b>${mail}</b>.</p>
<ul><li><b>Corrections.</b> If a number looks wrong, tell us the calculator, your state and the inputs you used. Tax rules change often, and reports help us keep every page accurate.</li>
<li><b>Suggestions.</b> Tell us which calculator or state rule you would like to see next.</li>
<li><b>Business and advertising inquiries</b> are welcome at the same address.</li></ul>
<p>We cannot give personal tax, legal or financial advice. For your own situation, please talk to a tax professional or financial advisor.</p></section>`,
    },
    {
      path: '/privacy/', title: 'Privacy Policy – CashFigure', h1: 'Privacy policy',
      description: 'How CashFigure handles data: calculator inputs stay on your device; analytics and advertising cookies are explained here.',
      main: `<section><p>Last updated ${date}. This policy explains what information CashFigure ("we") collects when you use cashfigure.com and how it is used.</p></section>
<section><h2>Calculator inputs</h2><p>The numbers you type into our calculators (salary, hours, home price and so on) never leave your device. All calculations run in your browser; we do not store or receive them.</p></section>
<section><h2>Analytics</h2><p>We use Cloudflare Web Analytics to count page visits. It does not use cookies, does not collect personal information and does not track you across websites. Our hosting provider, Cloudflare, may process standard technical data such as IP addresses and browser type for security and performance.</p></section>
<section><h2>Advertising and cookies</h2><p>We may show ads to keep CashFigure free. Ads may be served by Google AdSense and other advertising partners.</p><ul>
<li>Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites.</li>
<li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the Internet.</li>
<li>You may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" rel="nofollow">Google Ads Settings</a>. You can also opt out of some third-party vendors' use of cookies for personalized advertising at <a href="https://www.aboutads.info/choices/" rel="nofollow">www.aboutads.info</a>.</li>
<li>To learn how Google uses information from sites that use its services, see <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow">How Google uses information from sites or apps that use our services</a>.</li>
<li>Visitors in the European Economic Area, the United Kingdom and Switzerland will be asked for consent before personalized ads or cookies are used, through a consent message certified by Google.</li></ul>
<p>You can block or delete cookies in your browser settings at any time. Our calculators work without cookies.</p></section>
<section><h2>Your choices and rights</h2><p>Depending on where you live (for example, California under the CCPA/CPRA), you may have rights to know, delete or opt out of the "sale" or "sharing" of personal information used for advertising. We do not sell personal information we collect directly. To make a request, email ${mail}.</p></section>
<section><h2>Children</h2><p>CashFigure is not directed to children under 13, and we do not knowingly collect information from them.</p></section>
<section><h2>Changes and contact</h2><p>We will update this page when our practices change. Questions? Write to ${mail}.</p></section>`,
    },
    {
      path: '/terms/', title: 'Terms of Use and Disclaimer – CashFigure', h1: 'Terms of use',
      description: 'Terms of use for CashFigure calculators, including our disclaimer that results are estimates and not tax, legal or financial advice.',
      main: `<section><p>Last updated ${date}. By using cashfigure.com you agree to these terms.</p></section>
<section><h2>Estimates, not advice</h2><p>CashFigure calculators provide estimates for general information and education. They are not tax, legal, accounting, investment or financial advice, and they do not account for every rule or for your personal situation. Actual paychecks, taxes, loan terms and investment results will differ. Before making decisions, check with your employer, the IRS or your state tax agency, a lender, or a qualified professional.</p></section>
<section><h2>Accuracy</h2><p>We work hard to use current official figures (see our <a href="/methodology/">methodology and sources</a>), but tax laws and rates change and errors can happen. We do not guarantee that any result is accurate, complete or up to date. If you find an error, please <a href="/contact/">tell us</a>.</p></section>
<section><h2>Use of the site</h2><p>You may use the calculators for personal and business purposes free of charge. Do not copy the site's content in bulk, scrape it automatically or try to disrupt the service. The CashFigure name, design and text are our property.</p></section>
<section><h2>Links and advertising</h2><p>The site may contain ads and links to other websites. We are not responsible for their content, products or privacy practices.</p></section>
<section><h2>Limitation of liability</h2><p>CashFigure is provided "as is" without warranties of any kind. To the fullest extent allowed by law, we are not liable for any loss or damage arising from your use of the site or reliance on its results.</p></section>
<section><h2>Changes</h2><p>We may update these terms at any time. Continued use of the site means you accept the updated terms. Questions: ${mail}.</p></section>`,
    },
  ];
}
