// Denmark in Danish under /dk/: 10 calculators. Built on the Norway template; terms follow what Danish banks,
// Skattestyrelsen and borger.dk use. Draft copy: a native Danish reviewer still has to polish it (see README).
import { select, num } from '../forms.js';
import { DK, DK_YEARS, dkDefaultYear, dkTax, dkMarginal, dkHoliday, dkLoan, dkMortgage, dkMoms, dkCompound, dkSavings, dkk0, dkk2, dkNum, dkPct } from '../hk-dk.js';

export const DKP = {
  pay: '/dk/loenberegner/',
  tax: '/dk/skatteberegner/',
  mortgage: '/dk/boliglaansberegner/',
  loan: '/dk/laaneberegner/',
  car: '/dk/billaansberegner/',
  compound: '/dk/renters-rente-beregner/',
  savings: '/dk/opsparingsberegner/',
  holiday: '/dk/feriepengeberegner/',
  vat: '/dk/momsberegner/',
  percent: '/dk/procentberegner/',
};
export const DK_LINKS = [
  ['Lønberegner', DKP.pay], ['Skatteberegner', DKP.tax], ['Boliglånsberegner', DKP.mortgage], ['Låneberegner', DKP.loan], ['Billånsberegner', DKP.car],
  ['Renters rente-beregner', DKP.compound], ['Opsparingsberegner', DKP.savings], ['Feriepengeberegner', DKP.holiday], ['Momsberegner', DKP.vat], ['Procentberegner', DKP.percent],
];

const YEAR = dkDefaultYear();
const T = DK.years[YEAR];
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const linkSection = (self) => `<section><h2>Relaterede beregnere</h2><ul class="link-grid">${DK_LINKS.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
const CRUMB = ['Danmark', DKP.pay];
const kr = { suffix: 'kr.' };
const yearSelect = () => select('year', 'Indkomstår', Object.fromEntries(DK_YEARS.map((y) => [y, `${y}`])), YEAR);
const calcForm = (calc, fields, results) => `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${fields.join('\n    ')}
  </div>
</form>
<div class="results" aria-live="polite">
${results}
</div>`;
const head = (label, key, sub = '') => `  <div class="headline"><span class="label">${label}</span><strong data-out="${key}">0 kr.</strong>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
const brk = (list) => `  <table class="breakdown"><tbody>${rows(list)}</tbody></table>`;
const warnP = '  <p class="meta warn" data-out="warn" hidden></p>';

// ---------------- løn og skat ----------------

function taxFields(monthly) {
  return [
    num('monthly', 'Månedsløn før skat', monthly, { ...kr, step: '500', help: 'Bruttoløn før AM-bidrag.' }),
    yearSelect(),
    num('kommune', 'Kommuneskat', T.kommune, { suffix: '%', step: '0.01', help: `Gennemsnittet er ${dkPct(T.kommune, 2, true)} i ${YEAR}. Find din kommunes sats hos Skattestyrelsen.` }),
    select('kirke', 'Medlem af folkekirken', { no: 'Nej', yes: `Ja (kirkeskat ca. ${dkPct(DK.kirke, 2, true)})` }, 'no'),
    num('pensionPct', 'Egen pensionsindbetaling', 0, { suffix: '%', step: '0.5', help: 'Din egen andel til arbejdsmarkedspension. Den trækkes fra før AM-bidrag.' }),
  ];
}
export function dkPayForm(monthly = 40000) {
  return calcForm('dk-pay', taxFields(monthly), [
    head('Løn efter skat pr. måned', 'netMonth', '<span data-out="netYear"></span> om året'),
    `  <table class="breakdown">
    <thead><tr><th></th><th>Pr. måned</th><th>Pr. år</th></tr></thead>
    <tbody>${[['Bruttoløn', 'gross'], ['Pension (egen andel)', 'pension'], ['AM-bidrag (8 %)', 'am', 'tax'], ['Kommuneskat', 'kommuneskat', 'tax'], ['Kirkeskat', 'kirkeskat', 'tax'], ['Bundskat', 'bundskat', 'tax'], ['Mellemskat', 'mellemskat', 'tax'], ['Topskat', 'topskat', 'tax'], ['Toptopskat', 'toptopskat', 'tax'], ['Løn efter skat', 'net', 'net']]
      .map(([l, k, c]) => `<tr class="${c || ''}"><td>${l}</td><td data-out="m.${k}"></td><td data-out="y.${k}"></td></tr>`).join('')}</tbody>
  </table>`,
    '  <p class="meta">Gennemsnitlig skat: <b data-out="average"></b> · Marginalskat: <b data-out="marginal"></b></p>',
  ].join('\n'));
}
export function dkTaxForm(monthly = 40000) {
  return calcForm('dk-tax', taxFields(monthly), [
    head('Skat i alt (inkl. AM-bidrag)', 'total', '<span data-out="monthly"></span> pr. måned · gennemsnitlig skat <span data-out="average"></span>'),
    brk([['AM-bidrag (8 %)', 'am'], ['Personlig indkomst', 'pi'], ['Beskæftigelsesfradrag', 'bf'], ['Jobfradrag', 'job'], ['Skattepligtig indkomst', 'taxable'], ['Personfradrag', 'personfradrag'], ['Kommuneskat', 'kommuneskat'], ['Kirkeskat', 'kirkeskat'], ['Bundskat (12,01 %)', 'bundskat'], ['Mellemskat (7,5 %)', 'mellemskat'], ['Topskat (7,5 %)', 'topskat'], ['Toptopskat (5 %)', 'toptopskat'], ['Skat i alt', 'total2', 'net'], ['Indkomst efter skat', 'net']]),
    '  <p class="meta">Marginalskat: <b data-out="marginal"></b> · Så meget betaler du i skat af de næste 100 kr., du tjener.</p>',
  ].join('\n'));
}

function thresholdSection() {
  const rowsHtml = DK_YEARS.map((y) => { const t = DK.years[y]; return tr([`${y}`, dkk0(t.personfradrag), dkk0(t.mellem), dkk0(t.top), dkk0(t.toptop), dkPct(t.kommune, 2, true)]); }).join('');
  return `<section><h2>Skattesatser og grænser</h2>${table(['År', 'Personfradrag', 'Mellemskat over', 'Topskat over', 'Toptopskat over', 'Gns. kommuneskat'], rowsHtml)}
<p class="note">Grænserne gælder personlig indkomst efter AM-bidrag. Bundskat er 12,01 %, mellemskat 7,5 %, topskat 7,5 % og toptopskat 5 %. Skatteloftet på 44,57 % begrænser kommuneskat, bundskat og mellemskat tilsammen; topskat og toptopskat lægges oven i. Beskæftigelsesfradraget er 12,75 % (højst ${dkk0(T.bfMax)} i ${YEAR}).</p></section>`;
}

function payPage() {
  const list = [25000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 100000];
  const ex = dkTax({ gross: 40000 * 12 });
  const rowsHtml = list.map((m) => { const r = dkTax({ gross: m * 12 }); return tr([dkk0(m), dkk0(r.am / 12), dkk0(r.incomeTax / 12), `<b>${dkk0(r.monthlyNet)}</b>`, dkPct(r.averageRate)]); }).join('');
  return {
    path: DKP.pay,
    title: `Lønberegner ${YEAR} – Beregn din løn efter skat`,
    h1: 'Lønberegner: løn efter skat',
    description: `Gratis lønberegner for ${YEAR}. Se din nettoløn efter AM-bidrag, kommuneskat, bundskat, mellemskat og topskat. 40.000 kr. om måneden giver ca. ${dkk0(ex.monthlyNet)} udbetalt.`,
    lead: 'Skriv din månedsløn før skat, og se hvad du får udbetalt efter AM-bidrag og skat, med de nye skattesatser.',
    calc: dkPayForm(),
    body: `<section><h2>Løn efter skat ${YEAR}</h2>${table(['Månedsløn', 'AM-bidrag', 'Skat', 'Udbetalt', 'Gns. skat'], rowsHtml)}<p class="note">Gennemsnitlig kommuneskat (${dkPct(T.kommune, 2, true)}), ikke medlem af folkekirken, ingen pension, fradrag eller kapitalindkomst ud over beskæftigelses- og jobfradrag.</p></section>
${thresholdSection()}
<section><h2>Sådan beregnes din løn efter skat</h2><ol><li>AM-bidrag på 8 % trækkes af bruttolønnen (efter din egen pensionsindbetaling).</li><li>Bundskat, mellemskat og topskat beregnes af den personlige indkomst efter AM-bidrag.</li><li>Kommuneskat (og kirkeskat) beregnes af den skattepligtige indkomst, hvor beskæftigelsesfradrag og jobfradrag er trukket fra.</li><li>Personfradraget gør de første ${dkk0(T.personfradrag)} skattefri.</li></ol></section>
${linkSection(DKP.pay)}`,
    faq: [
      { q: 'Hvor meget får jeg udbetalt af 40.000 kr.?', a: `Ca. ${dkk0(ex.monthlyNet)} om måneden i ${YEAR} med gennemsnitlig kommuneskat og uden kirkeskat og pension. AM-bidraget er ${dkk0(ex.am / 12)}, og skatten ${dkk0(ex.incomeTax / 12)}.` },
      { q: 'Hvornår betaler jeg mellemskat?', a: `Når din personlige indkomst efter AM-bidrag overstiger ${dkk0(T.mellem)} om året i ${YEAR}, svarende til ca. ${dkk0(T.mellem / 0.92 / 12)} om måneden før AM-bidrag. Topskat starter ved ${dkk0(T.top)}.` },
      { q: 'Hvad er personfradraget?', a: `${dkk0(T.personfradrag)} i ${YEAR}. Det er den del af indkomsten, du ikke betaler kommune-, kirke- og bundskat af.` },
    ],
    crumbs: [['Danmark', null]],
  };
}

function taxPage() {
  const list = [300000, 400000, 500000, 600000, 700000, 800000, 1000000, 1500000];
  const rowsHtml = list.map((g) => { const r = dkTax({ gross: g }); return tr([dkk0(g), dkk0(r.total), dkPct(r.averageRate), dkPct(dkMarginal({ gross: g }))]); }).join('');
  const ex = dkTax({ gross: 500000 });
  return {
    path: DKP.tax,
    title: `Skatteberegner ${YEAR} – Beregn din skat (mellemskat og topskat)`,
    h1: 'Skatteberegner',
    description: `Beregn din skat for ${YEAR}: AM-bidrag, kommuneskat, bundskat, mellemskat, topskat og toptopskat. På 500.000 kr. om året betaler du ca. ${dkk0(ex.total)} i alt.`,
    lead: 'Se hvordan din skat fordeler sig, din gennemsnitlige skat og din marginalskat med de nye trin for mellemskat og topskat.',
    calc: dkTaxForm(),
    body: `<section><h2>Skat efter årsindkomst</h2>${table(['Årsløn før skat', 'Skat i alt', 'Gns. skat', 'Marginalskat'], rowsHtml)}<p class="note">Inkl. AM-bidrag, gennemsnitlig kommuneskat, uden kirkeskat.</p></section>
${thresholdSection()}
${linkSection(DKP.tax)}`,
    faq: [
      { q: 'Hvad er marginalskatten i Danmark?', a: `Med gennemsnitlig kommuneskat er den ca. ${dkPct(dkMarginal({ gross: 500000 }))} for en lønmodtager på 500.000 kr., ca. ${dkPct(dkMarginal({ gross: 750000 }))} med mellemskat og ca. ${dkPct(dkMarginal({ gross: 1000000 }))} med topskat (inkl. AM-bidrag og fradrag).` },
      { q: 'Hvad er forskellen på mellemskat og topskat?', a: `Siden 2026 er den gamle topskat delt i trin: mellemskat på 7,5 % over ${dkk0(T.mellem)}, topskat på yderligere 7,5 % over ${dkk0(T.top)} og toptopskat på 5 % over ${dkk0(T.toptop)} (${YEAR}).` },
    ],
    crumbs: [CRUMB, ['Skatteberegner', null]],
  };
}

// ---------------- lån ----------------

function mortgagePage() {
  const M = DK.mortgage;
  const ex = dkMortgage({ price: 3000000, down: 150000 });
  const rowsHtml = [2000000, 3000000, 4000000, 5000000, 6000000].map((p) => { const r = dkMortgage({ price: p, down: p * 0.05 }); return tr([dkk0(p), dkk0(r.realkredit), dkk0(r.bank), dkk0(r.monthly), dkk0(r.afterTax)]); }).join('');
  return {
    path: DKP.mortgage,
    title: 'Boliglånsberegner – Realkreditlån, banklån og ydelse pr. måned',
    h1: 'Boliglånsberegner',
    description: `Beregn din månedlige ydelse på realkreditlån (op til 80 %) og banklån. En bolig til 3 mio. kr. med 5 % udbetaling koster ca. ${dkk0(ex.monthly)} om måneden før skat.`,
    lead: 'Skriv købsprisen og din udbetaling. Beregneren deler lånet i realkreditlån og banklån og viser ydelsen før og efter rentefradrag.',
    calc: calcForm('dk-mortgage', [
      num('price', 'Købspris', 3000000, { ...kr, step: '25000' }),
      num('down', 'Udbetaling', 150000, { ...kr, step: '10000', help: 'Mindst 5 % af købsprisen.' }),
      num('ratePct', 'Rente på realkreditlån', M.rate, { suffix: '%', step: '0.1' }),
      num('bidragPct', 'Bidragssats', M.bidrag, { suffix: '%', step: '0.05', help: 'Årligt bidrag til realkreditinstituttet, typisk 0,5–1 % afhængigt af lånetype og belåning.' }),
      select('years', 'Løbetid realkreditlån', { 30: '30 år', 20: '20 år', 10: '10 år' }, 30),
      num('bankRatePct', 'Rente på banklån', M.bankRate, { suffix: '%', step: '0.1' }),
      select('bankYears', 'Løbetid banklån', { 20: '20 år', 15: '15 år', 10: '10 år' }, 20),
    ], [
      head('Ydelse pr. måned før skat', 'monthly', 'Ca. <span data-out="afterTax"></span> efter rentefradrag'),
      brk([['Realkreditlån (op til 80 %)', 'realkredit'], ['Banklån', 'bank'], ['Ydelse realkreditlån inkl. bidrag', 'rkPayment'], ['Ydelse banklån', 'bankPayment'], ['Rentefradrag pr. måned (første år)', 'fradrag'], ['Renter og bidrag i alt', 'interest'], ['Samlet tilbagebetaling', 'total', 'net']]),
      warnP,
    ].join('\n')),
    body: `<section><h2>Ydelse efter boligpris</h2>${table(['Købspris', 'Realkreditlån', 'Banklån', 'Ydelse før skat', 'Efter rentefradrag'], rowsHtml)}<p class="note">5 % udbetaling, ${dkPct(M.rate, 1, true)} rente og ${dkPct(M.bidrag, 2, true)} bidrag på et 30-årigt realkreditlån med afdrag, banklån til ${dkPct(M.bankRate, 1, true)} over 20 år.</p></section>
<section><h2>Sådan finansieres en bolig i Danmark</h2><ul><li><b>Udbetaling:</b> mindst 5 % af prisen i egne penge.</li><li><b>Realkreditlån:</b> op til 80 % af boligens værdi, fast eller variabel rente, med eller uden afdrag. Du betaler også bidrag.</li><li><b>Banklån:</b> de sidste op til 15 %, typisk til en højere rente.</li><li><b>Rentefradrag:</b> renter og bidrag giver et fradrag på ca. 33 % af de første 50.000 kr. om året (100.000 kr. for par) og ca. 25 % derover.</li></ul></section>
${linkSection(DKP.mortgage)}`,
    faq: [
      { q: 'Hvor meget koster et boliglån på 2 mio. kr. om måneden?', a: `Et 30-årigt realkreditlån på 2 mio. kr. til ${dkPct(M.rate, 1, true)} med ${dkPct(M.bidrag, 2, true)} bidrag koster ca. ${dkk0(dkLoan({ principal: 2000000, ratePct: M.rate, years: 30, feePct: M.bidrag }).firstTotal)} om måneden før skat.` },
      { q: 'Hvor stor skal udbetalingen være?', a: 'Mindst 5 % af købsprisen. Banken vil ofte også se, at du har et rådighedsbeløb tilbage hver måned, og at din samlede gæld ikke er over ca. 4 gange din indkomst.' },
    ],
    crumbs: [CRUMB, ['Boliglånsberegner', null]],
  };
}

function loanForm(calc, { principal, ratePct, years, setupFee, extra = [] }) {
  return calcForm(calc, [
    ...(extra.length ? extra : [num('principal', 'Lånebeløb', principal, { ...kr, step: '1000' })]),
    num('ratePct', 'Debitorrente (årlig)', ratePct, { suffix: '%', step: '0.1' }),
    num('years', 'Løbetid', years, { suffix: 'år', step: '1' }),
    num('setupFee', 'Etableringsgebyr', setupFee, { ...kr, step: '100' }),
  ], [
    head('Ydelse pr. måned', 'payment', 'ÅOP <span data-out="aop"></span>'),
    brk([['Lånebeløb', 'loan'], ['Renter i alt', 'interest'], ['Gebyrer', 'fees'], ['Samlede kreditomkostninger', 'cost'], ['Samlet tilbagebetaling', 'total', 'net']]),
    warnP,
  ].join('\n'));
}
function loanPage() {
  const ex = dkLoan({ principal: 100000, ratePct: 9, years: 5, setupFee: 1000 });
  const rowsHtml = [25000, 50000, 100000, 200000, 300000].map((p) => tr([dkk0(p), ...[3, 5, 10].map((y) => dkk0(dkLoan({ principal: p, ratePct: 9, years: y }).payment))])).join('');
  return {
    path: DKP.loan,
    title: 'Låneberegner – Beregn ydelse, ÅOP og samlede omkostninger',
    h1: 'Låneberegner',
    description: `Beregn den månedlige ydelse, ÅOP og de samlede kreditomkostninger på et lån. 100.000 kr. over 5 år til 9 % koster ca. ${dkk0(ex.payment)} om måneden.`,
    lead: 'Skriv lånebeløb, rente, løbetid og gebyrer for at se ydelsen og hvad lånet koster i alt.',
    calc: loanForm('dk-loan', { principal: 100000, ratePct: 9, years: 5, setupFee: 1000 }),
    body: `<section><h2>Ydelse pr. måned ved 9 % rente</h2>${table(['Lånebeløb', '3 år', '5 år', '10 år'], rowsHtml)}</section>
<section><h2>ÅOP og debitorrente</h2><p>Debitorrenten er den rene rente. ÅOP (årlige omkostninger i procent) medregner også gebyrer og viser lånets samlede pris pr. år. Brug ÅOP, når du sammenligner lån. Forbrugslån må efter loven højst have en ÅOP på 25 % og samlede kreditomkostninger på højst 100 % af lånebeløbet.</p></section>
${linkSection(DKP.loan)}`,
    faq: [{ q: 'Hvad er ÅOP?', a: 'Årlige omkostninger i procent: lånets samlede pris inkl. renter og gebyrer, omregnet til en årlig procentsats. Jo lavere ÅOP, jo billigere lån.' }],
    crumbs: [CRUMB, ['Låneberegner', null]],
  };
}
function carPage() {
  const ex = dkLoan({ principal: 200000, ratePct: 6, years: 7, setupFee: 3000 });
  return {
    path: DKP.car,
    title: 'Billånsberegner – Hvad koster et billån om måneden?',
    h1: 'Billånsberegner',
    description: `Beregn ydelsen på dit billån. Et lån på 200.000 kr. over 7 år til 6 % koster ca. ${dkk0(ex.payment)} om måneden, plus gebyrer.`,
    lead: 'Skriv bilens pris, din udbetaling, renten og løbetiden for at se den månedlige ydelse, ÅOP og den samlede pris.',
    calc: loanForm('dk-car', { principal: 200000, ratePct: 6, years: 7, setupFee: 3000, extra: [num('price', 'Bilens pris', 250000, { ...kr, step: '5000' }), num('down', 'Udbetaling', 50000, { ...kr, step: '5000', help: 'Mindst 20 % ved køb på kredit.' })] }),
    body: `<section><h2>Billån i Danmark</h2><ul><li>Ved køb af bil på kredit skal du som hovedregel betale mindst 20 % i udbetaling.</li><li>Billån har typisk en løbetid på op til 8 år, og bilen er pant for lånet, så renten er lavere end på et forbrugslån.</li><li>Sammenlign tilbud på ÅOP, og husk etableringsgebyr, tinglysningsafgift og forsikring.</li></ul></section>
${linkSection(DKP.car)}`,
    faq: [{ q: 'Hvor meget skal jeg betale i udbetaling på en bil?', a: 'Mindst 20 % af prisen, når bilen købes på kredit. En større udbetaling giver lavere ydelse og ofte en bedre rente.' }],
    crumbs: [CRUMB, ['Billånsberegner', null]],
  };
}

// ---------------- opsparing ----------------

function compoundPage() {
  const ex = dkCompound({ principal: 50000, monthly: 2000, ratePct: 7, years: 20 });
  const rowsHtml = [3, 5, 7, 9].map((r) => tr([dkPct(r, 0, true), ...[10, 20, 30].map((y) => dkk0(dkCompound({ principal: 50000, monthly: 2000, ratePct: r, years: y }).balance))])).join('');
  return {
    path: DKP.compound,
    title: 'Renters rente-beregner – Se hvad din opsparing vokser til',
    h1: 'Renters rente-beregner',
    description: `Se hvordan renters rente får dine penge til at vokse. 50.000 kr. plus 2.000 kr. om måneden til 7 % bliver til ca. ${dkk0(ex.balance)} på 20 år.`,
    lead: 'Skriv startbeløb, månedlig opsparing, forventet afkast og antal år. Du kan også trække skat af afkastet fra, fx 17 % på en aktiesparekonto.',
    calc: calcForm('dk-compound', [
      num('principal', 'Startbeløb', 50000, { ...kr, step: '1000' }),
      num('monthly', 'Månedlig opsparing', 2000, { ...kr, step: '100' }),
      num('ratePct', 'Årligt afkast / rente', 7, { suffix: '%', step: '0.1' }),
      num('years', 'Antal år', 20, { suffix: 'år', step: '1' }),
      num('taxPct', 'Skat af afkast (løbende)', 0, { suffix: '%', step: '1', help: 'Aktiesparekonto: 17 %. Pension (PAL-skat): 15,3 %.' }),
    ], [
      head('Beløb efter perioden', 'balance', 'Du har selv indbetalt <span data-out="contributed"></span>'),
      brk([['Indbetalt', 'contributed2'], ['Renter og afkast', 'interest', 'net']]),
      '  <div class="table-wrap"><table class="data"><thead><tr><th>År</th><th>Saldo</th><th>Afkast i alt</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>',
    ].join('\n')),
    body: `<section><h2>50.000 kr. + 2.000 kr. om måneden</h2>${table(['Afkast', '10 år', '20 år', '30 år'], rowsHtml)}</section>
<section><h2>Hvad er renters rente?</h2><p>Renters rente betyder, at du også får rente af de renter, du allerede har fået. Jo længere tid pengene står, jo hurtigere vokser de. Tommelfingerregel: del 72 med renten for at se, hvor mange år det tager at fordoble pengene (ved 7 % ca. 10 år).</p></section>
${linkSection(DKP.compound)}`,
    faq: [{ q: 'Hvor lang tid tager det at fordoble mine penge?', a: 'Del 72 med den årlige rente. Ved 6 % tager det ca. 12 år, ved 8 % ca. 9 år.' }],
    crumbs: [CRUMB, ['Renters rente-beregner', null]],
  };
}
function savingsPage() {
  const ex = dkSavings({ goal: 100000, saved: 0, years: 5, ratePct: 2 });
  return {
    path: DKP.savings,
    title: 'Opsparingsberegner – Hvor meget skal jeg spare op om måneden?',
    h1: 'Opsparingsberegner',
    description: `Beregn hvor meget du skal spare op hver måned for at nå dit mål. For at have 100.000 kr. om 5 år ved 2 % rente skal du spare ca. ${dkk0(ex.monthly)} op om måneden.`,
    lead: 'Skriv dit opsparingsmål, hvad du har nu, hvor mange år du har, og renten. Beregneren viser det månedlige beløb.',
    calc: calcForm('dk-savings', [
      num('goal', 'Opsparingsmål', 100000, { ...kr, step: '5000' }),
      num('saved', 'Opsparet i dag', 0, { ...kr, step: '1000' }),
      num('years', 'Antal år', 5, { suffix: 'år', step: '1' }),
      num('ratePct', 'Rente', 2, { suffix: '%', step: '0.1' }),
    ], [
      head('Spar op pr. måned', 'monthly', 'for at nå <span data-out="goal"></span>'),
      brk([['Du indbetaler i alt', 'contributed'], ['Renter', 'interest'], ['Saldo ved målet', 'balance', 'net']]),
    ].join('\n')),
    body: `<section><h2>Gode råd om opsparing</h2><ul><li>Hav en buffer på 3 måneders udgifter på en konto, du hurtigt kan hæve fra.</li><li>Penge, du ikke skal bruge de næste 5 år, kan med fordel investeres, fx på en aktiesparekonto (17 % skat).</li><li>Lav en fast overførsel på lønningsdagen, så opsparingen sker automatisk.</li></ul></section>
${linkSection(DKP.savings)}`,
    faq: [{ q: 'Hvor meget skal jeg spare op om måneden?', a: 'En tommelfingerregel er 10–15 % af lønnen efter skat. Brug beregneren til at se, hvad dit konkrete mål kræver.' }],
    crumbs: [CRUMB, ['Opsparingsberegner', null]],
  };
}

// ---------------- feriepenge, moms, procent ----------------

function holidayPage() {
  const ex = dkHoliday({ monthly: 35000, type: 'feriepenge' });
  const rowsHtml = [25000, 30000, 35000, 40000, 50000].map((m) => tr([dkk0(m), dkk0(dkHoliday({ monthly: m, type: 'feriepenge' }).pay), dkk0(dkHoliday({ monthly: m }).pay)])).join('');
  return {
    path: DKP.holiday,
    title: 'Feriepengeberegner – Beregn feriepenge og ferietillæg',
    h1: 'Feriepengeberegner',
    description: `Beregn dine feriepenge (12,5 %) eller dit ferietillæg (1 %) efter ferieloven. På 35.000 kr. om måneden giver et helt år ${dkk0(ex.pay)} i feriepenge.`,
    lead: 'Er du på timeløn, får du 12,5 % i feriepenge. Er du funktionær med løn under ferie, får du ferietillæg på mindst 1 %. Skriv din løn og hvor længe du har optjent.',
    calc: calcForm('dk-holiday', [
      num('monthly', 'Månedsløn før skat', 35000, { ...kr, step: '500' }),
      select('type', 'Ansættelse', { ferietillaeg: 'Løn under ferie + ferietillæg (funktionær)', feriepenge: 'Feriepenge 12,5 % (timeløn eller fratrådt)' }, 'ferietillaeg'),
      num('months', 'Måneder optjent', 12, { step: '1', help: 'Du optjener 2,08 feriedage pr. måned, 25 dage om året.' }),
      num('tillaegPct', 'Ferietillæg', DK.ferietillaeg, { suffix: '%', step: '0.05', help: 'Mindst 1 %; mange overenskomster giver 1,5–2 %.' }),
    ], [
      head('Feriepenge / ferietillæg', 'pay', '<span data-out="days"></span> feriedage optjent'),
      brk([['Feriepengeberettiget løn', 'base'], ['Sats', 'rate'], ['Pr. feriedag', 'perDay'], ['Udbetales (før skat)', 'pay2', 'net']]),
    ].join('\n')),
    body: `<section><h2>Feriepenge og ferietillæg for et helt år</h2>${table(['Månedsløn', 'Feriepenge (12,5 %)', 'Ferietillæg (1 %)'], rowsHtml)}</section>
<section><h2>Regler i ferieloven</h2><ul><li>Du optjener 2,08 dages ferie pr. måned og kan holde ferien i samme måned (samtidighedsferie).</li><li>Ferieåret løber fra 1. september til 31. august, og ferien kan holdes frem til 31. december året efter.</li><li>Feriepenge og ferietillæg er A-indkomst: der betales AM-bidrag og skat af dem.</li><li>Fratræder du, får du feriepenge på 12,5 % af den løn, du har optjent ferie af, men ikke afholdt.</li></ul></section>
${linkSection(DKP.holiday)}`,
    faq: [{ q: 'Hvor meget er feriepenge?', a: '12,5 % af din løn i optjeningsperioden, hvis du ikke får løn under ferie. Funktionærer får løn under ferie plus et ferietillæg på mindst 1 %.' }],
    crumbs: [CRUMB, ['Feriepengeberegner', null]],
  };
}
function vatPage() {
  const rowsHtml = [100, 500, 1000, 5000, 10000].map((a) => { const r = dkMoms({ amount: a }); const x = dkMoms({ amount: a, mode: 'remove' }); return tr([dkk2(a), dkk2(r.gross), dkk2(x.net), dkk2(x.moms)]); }).join('');
  return {
    path: DKP.vat,
    title: 'Momsberegner – Læg 25 % moms til eller træk moms fra',
    h1: 'Momsberegner',
    description: 'Gratis momsberegner: læg 25 % moms til et beløb, eller træk momsen ud af en pris inkl. moms. Momsen er 20 % af prisen inkl. moms.',
    lead: 'Skriv et beløb og vælg, om du vil lægge moms til eller trække moms fra.',
    calc: calcForm('dk-vat', [
      num('amount', 'Beløb', 1000, { ...kr, step: '0.01' }),
      select('mode', 'Beløbet er', { add: 'Ekskl. moms (læg 25 % til)', remove: 'Inkl. moms (træk moms fra)' }, 'add'),
    ], [
      head('<span data-out="label">Pris inkl. moms</span>', 'headline'),
      brk([['Beløb ekskl. moms', 'net'], ['Moms (25 %)', 'moms'], ['Beløb inkl. moms', 'gross', 'net']]),
    ].join('\n')),
    body: `<section><h2>Moms-tabel</h2>${table(['Beløb', 'Inkl. 25 % moms', 'Ekskl. moms (hvis beløbet er inkl.)', 'Heraf moms'], rowsHtml)}</section>
<section><h2>Sådan regner du moms</h2><ul><li>Læg moms til: gang med 1,25.</li><li>Træk moms fra: gang med 0,8 (eller del med 1,25).</li><li>Momsen af en pris inkl. moms: gang med 0,2.</li></ul><p>Virksomheder skal momsregistreres, når omsætningen overstiger 50.000 kr. på 12 måneder.</p></section>
${linkSection(DKP.vat)}`,
    faq: [{ q: 'Hvordan trækker jeg moms fra?', a: 'Gang prisen inkl. moms med 0,8. Af 1.250 kr. inkl. moms er 1.000 kr. prisen uden moms og 250 kr. moms.' }],
    crumbs: [CRUMB, ['Momsberegner', null]],
  };
}
function percentPage() {
  return {
    path: DKP.percent,
    title: 'Procentberegner – Udregn procent, andel og stigning',
    h1: 'Procentberegner',
    description: 'Udregn procent nemt: hvad er X % af et tal, hvor mange procent udgør et tal af et andet, og hvor stor er stigningen eller faldet i procent.',
    lead: 'Vælg hvad du vil regne ud og skriv tallene.',
    calc: calcForm('dk-percent', [
      select('mode', 'Hvad vil du regne ud?', { of: 'Hvad er X % af Y?', share: 'Hvor mange procent er X af Y?', change: 'Procentvis ændring fra X til Y' }, 'of'),
      num('a', 'X', 25, { step: 'any' }),
      num('b', 'Y', 200, { step: 'any' }),
    ], [
      `  <div class="headline"><span class="label" data-out="label">Svar</span><strong data-out="answer">0</strong><span class="sub" data-out="sentence"></span></div>`,
    ].join('\n')),
    body: `<section><h2>Formler</h2><ul><li>X % af Y = Y × X / 100</li><li>X er (X / Y × 100) % af Y</li><li>Ændring fra X til Y = (Y − X) / X × 100 %</li></ul></section>
${linkSection(DKP.percent)}`,
    faq: [{ q: 'Hvordan regner man procent ud?', a: 'Del delen med det hele og gang med 100. 30 ud af 120 er 30 / 120 × 100 = 25 %.' }],
    crumbs: [CRUMB, ['Procentberegner', null]],
  };
}

export function buildDenmarkPages() {
  return [payPage(), taxPage(), mortgagePage(), loanPage(), carPage(), compoundPage(), savingsPage(), holidayPage(), vatPage(), percentPage()]
    .map((p) => ({ ...p, region: 'dk', group: 'dk' }));
}

export function denmarkMethodology() {
  return `<section id="denmark"><h2>Danmark (Denmark, in Danish)</h2><ul>
<li><b>Sources:</b> Skatteministeriet and Skattestyrelsen rates and thresholds for 2026 and 2027 (personfradrag, mellemskat, topskat and toptopskat thresholds after AM-bidrag, beskæftigelsesfradrag, jobfradrag, skatteloft 44.57%), average municipal tax, ferieloven, momsloven.</li>
<li><b>Take-home pay:</b> the employee’s own pension contribution is deducted first, then 8% AM-bidrag. Bundskat, mellemskat, topskat and toptopskat apply to personal income after AM-bidrag; municipal and church tax apply to taxable income after beskæftigelsesfradrag and jobfradrag. The skatteloft reduces mellemskat if municipal tax + bundskat + mellemskat would exceed 44.57%. No capital income, other deductions or befordringsfradrag.</li>
<li><b>Mortgages:</b> realkreditlån for up to 80% with bidrag on the remaining debt, a bank loan for the rest above the down payment; tax relief estimated at about 33% of the first 50,000 kr. of yearly interest and 25% above.</li>
<li><b>Loans:</b> ÅOP is the yearly compound rate that makes the monthly payments equal the amount paid out after fees.</li>
<li><b>Language:</b> the Danish copy is a draft awaiting review by a native speaker.</li></ul></section>`;
}
