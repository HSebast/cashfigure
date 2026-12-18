// Norway in Norwegian (bokmål) under /no/: 14 calculators. Terms follow the glossary checked against Norwegian banks,
// Skatteetaten, SSB and NAV (cashfigure/noruega/lista-en-no.md in the project files). A native reviewer will polish the copy.
import { NO_TAX, NO_YEARS, noDefaultYear, NO_G, NO_LENDING, NO_MORTGAGE_RATE, NO_MORTGAGE_RATE_SOURCE, NO_HOLIDAY, NO_KPI, NO_KPI_SOURCE } from '../data/norway.js';
import { norwayTax, norwayMarginal, holidayPay, norwayLoan, effectiveRate, borrowingCapacity, nok0, nok2, noNum, noPct } from '../norway.js';
import { compound } from '../finance.js';
import { select, num } from '../forms.js';

export const NO = {
  pay: '/no/lonnskalkulator/',
  tax: '/no/skattekalkulator/',
  mortgage: '/no/boliglanskalkulator/',
  afford: '/no/laneevnekalkulator/',
  loan: '/no/lanekalkulator/',
  car: '/no/billanskalkulator/',
  consumer: '/no/forbrukslanskalkulator/',
  compound: '/no/renters-rente-kalkulator/',
  savings: '/no/sparekalkulator/',
  fund: '/no/fondskalkulator/',
  inflation: '/no/inflasjonskalkulator/',
  pension: '/no/pensjonskalkulator/',
  percent: '/no/prosentkalkulator/',
  holiday: '/no/feriepengekalkulator/',
};
export const NO_LINKS = [
  ['Lønnskalkulator', NO.pay], ['Skattekalkulator', NO.tax], ['Boliglånskalkulator', NO.mortgage], ['Låneevnekalkulator', NO.afford],
  ['Lånekalkulator', NO.loan], ['Billånskalkulator', NO.car], ['Forbrukslånskalkulator', NO.consumer], ['Renters rente-kalkulator', NO.compound],
  ['Sparekalkulator', NO.savings], ['Fondskalkulator', NO.fund], ['Inflasjonskalkulator', NO.inflation], ['Pensjonskalkulator', NO.pension],
  ['Prosentkalkulator', NO.percent], ['Feriepengekalkulator', NO.holiday],
];

const YEAR = noDefaultYear();
const T = NO_TAX[YEAR];
const KPI_YEARS = Object.keys(NO_KPI).map(Number);
const KPI_FIRST = KPI_YEARS[0], KPI_LAST = KPI_YEARS[KPI_YEARS.length - 1];

const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '', row = '']) => `<tr${cls ? ` class="${cls}"` : ''}${row ? ` data-row="${row}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const linkSection = (self) => `<section><h2>Relaterte kalkulatorer</h2><ul class="link-grid">${NO_LINKS.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
const CRUMB = ['Norge', NO.pay];
const base = (extra) => ({ region: 'no', group: 'no', ...extra });
const yearSelect = () => select('year', 'Inntektsår', Object.fromEntries(NO_YEARS.map((y) => [y, `${y}`])), YEAR);
const kr = { suffix: 'kr' };
const loanYears = (list, sel) => select('years', 'Nedbetalingstid', Object.fromEntries(list.map((y) => [y, `${y} år`])), sel);
const loanType = () => select('type', 'Lånetype', { annuity: 'Annuitetslån', serial: 'Serielån' }, 'annuity');

// ---------------- forms ----------------

export function noPayForm({ mode = 'salary', salary = 600000 } = {}) {
  const hidden = (m) => (mode === m ? '' : ' hidden');
  return `<form class="calc" data-calc="no-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Lønnstype">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Årslønn</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Timelønn</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${hidden('salary')}>${num('salary', 'Årslønn', salary, { ...kr, step: '1000' })}</div>
    <div data-mode="hourly"${hidden('hourly')}>${num('rate', 'Timelønn', 300, { ...kr, step: '1' })}</div>
    <div data-mode="hourly"${hidden('hourly')}>${num('hoursPerWeek', 'Timer per uke', 37.5, { step: '0.5', help: 'Full stilling er vanligvis 37,5 timer.' })}</div>
    ${yearSelect()}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Utbetalt lønn per måned</span><strong data-out="netMonth">0 kr</strong><span class="sub"><span data-out="netYear">0 kr</span> per år</span></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per måned</th><th>Per år</th></tr></thead>
    <tbody>${[['Bruttolønn', 'gross'], ['Skatt på alminnelig inntekt', 'ordinary', 'tax'], ['Trinnskatt', 'bracket', 'tax'], ['Trygdeavgift', 'insurance', 'tax'], ['Samlet skatt', 'total', 'tax'], ['Utbetalt lønn', 'net', 'net']]
      .map(([l, k, c]) => `<tr class="${c || ''}"><td>${l}</td><td data-out="m.${k}"></td><td data-out="y.${k}"></td></tr>`).join('')}</tbody>
  </table>
  <p class="meta">Gjennomsnittsskatt: <b data-out="average"></b> · Marginalskatt: <b data-out="marginal"></b></p>
</div>`;
}

export function noTaxForm({ income = 600000 } = {}) {
  return `<form class="calc" data-calc="no-tax" novalidate>
  <div class="grid">
    ${num('income', 'Årsinntekt før skatt', income, { ...kr, step: '1000', help: 'Lønnsinntekt. Pensjon, næringsinntekt og kapitalinntekt er ikke med.' })}
    ${yearSelect()}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Samlet skatt</span><strong data-out="total">0 kr</strong><span class="sub"><span data-out="monthly"></span> per måned · gjennomsnittsskatt <span data-out="average"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Minstefradrag', 'minDeduction'], ['Personfradrag', 'personalAllowance'], ['Alminnelig inntekt', 'ordinaryIncome'], ['Skatt på alminnelig inntekt (22 %)', 'ordinary'], ['Trinnskatt', 'bracket'], ['Trygdeavgift', 'insurance'], ['Samlet skatt', 'total2', 'net'], ['Inntekt etter skatt', 'net']])}</tbody></table>
  <p class="meta">Marginalskatt: <b data-out="marginal"></b> · Så mye skatt betaler du av de neste 100 kronene du tjener.</p>
</div>`;
}

export function noMortgageForm({ price = 4500000 } = {}) {
  return `<form class="calc" data-calc="no-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Kjøpesum', price, { ...kr, step: '10000' })}
    ${num('equity', 'Egenkapital', Math.round(price * 0.15), { ...kr, step: '10000', help: 'Minst 10 % av kjøpesummen etter utlånsforskriften.' })}
    ${num('ratePct', 'Nominell rente', NO_MORTGAGE_RATE, { suffix: '%', step: '0.01', help: `Omtrent ${noPct(NO_MORTGAGE_RATE, 2, true)}: ${NO_MORTGAGE_RATE_SOURCE}.` })}
    ${loanYears([30, 25, 20, 15, 10], 30)}
    ${loanType()}
    ${num('fee', 'Termingebyr', 50, { suffix: 'kr/mnd', step: '5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Terminbeløp</span><strong data-out="payment">0 kr</strong><span class="sub">per måned · lånebeløp <span data-out="loan"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Lånebeløp', 'loan2'], ['Egenkapital', 'equityShare'], ['Første terminbeløp', 'first'], ['Siste terminbeløp', 'last'], ['Totale rentekostnader', 'interest'], ['Gebyrer', 'fees'], ['Total tilbakebetaling', 'total', 'net']])}</tbody></table>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function noAffordForm() {
  return `<form class="calc" data-calc="no-afford" novalidate>
  <div class="grid">
    ${num('income', 'Årsinntekt før skatt', 700000, { ...kr, step: '10000', help: 'Kjøper dere sammen, legg sammen inntektene.' })}
    ${num('debt', 'Annen gjeld', 0, { ...kr, step: '10000', help: 'Studielån, billån, kredittkort og annen gjeld.' })}
    ${num('equity', 'Egenkapital', 500000, { ...kr, step: '10000' })}
    ${num('ratePct', 'Nominell rente', NO_MORTGAGE_RATE, { suffix: '%', step: '0.01' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Du kan låne opptil</span><strong data-out="loan">0 kr</strong><span class="sub">Bolig til opptil <span data-out="price"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Grense etter inntekt (5 × årsinntekt minus gjeld)', 'byIncome'], ['Grense etter egenkapital (10 %)', 'byEquity'], ['Terminbeløp per måned (30 år)', 'payment'], ['Rente i stresstesten', 'stressRate'], ['Terminbeløp i stresstesten (all gjeld)', 'stressPayment', 'net']])}</tbody></table>
  <p class="meta" data-out="limit"></p>
</div>`;
}

export function noLoanForm() {
  return `<form class="calc" data-calc="no-loan" novalidate>
  <div class="grid">
    ${num('principal', 'Lånebeløp', 300000, { ...kr, step: '1000' })}
    ${num('ratePct', 'Nominell rente', 8, { suffix: '%', step: '0.01' })}
    ${num('years', 'Nedbetalingstid', 5, { suffix: 'år', step: '1' })}
    ${loanType()}
    ${num('extra', 'Ekstra avdrag', 0, { suffix: 'kr/mnd', step: '100' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Terminbeløp</span><strong data-out="payment">0 kr</strong><span class="sub">per måned · totale rentekostnader <span data-out="interest"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Total tilbakebetaling', 'total'], ['Nedbetalingstid', 'time'], ['Rentebesparelse ved ekstra avdrag', 'saved', 'net']])}</tbody></table>
</div>`;
}

export function noCarForm() {
  return `<form class="calc" data-calc="no-car" novalidate>
  <div class="grid">
    ${num('price', 'Kjøpesum', 450000, { ...kr, step: '5000' })}
    ${num('equity', 'Egenkapital', 150000, { ...kr, step: '5000' })}
    ${num('tradeIn', 'Innbytteverdi', 0, { ...kr, step: '5000', help: 'Verdien av bilen du bytter inn.' })}
    ${num('ratePct', 'Nominell rente', 7.5, { suffix: '%', step: '0.01' })}
    ${loanYears([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)}
    ${num('setupFee', 'Etableringsgebyr', 3000, { ...kr, step: '100' })}
    ${num('fee', 'Termingebyr', 75, { suffix: 'kr/mnd', step: '5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Terminbeløp</span><strong data-out="payment">0 kr</strong><span class="sub">per måned · lånebeløp <span data-out="loan"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Effektiv rente', 'effective'], ['Totale rentekostnader', 'interest'], ['Gebyrer', 'fees'], ['Total tilbakebetaling', 'total', 'net']])}</tbody></table>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function noConsumerForm() {
  return `<form class="calc" data-calc="no-consumer" novalidate>
  <div class="grid">
    ${num('principal', 'Lånebeløp', 100000, { ...kr, step: '1000' })}
    ${num('ratePct', 'Nominell rente', 14, { suffix: '%', step: '0.01' })}
    ${loanYears([1, 2, 3, 4, 5], 5)}
    ${num('setupFee', 'Etableringsgebyr', 950, { ...kr, step: '50' })}
    ${num('fee', 'Termingebyr', 45, { suffix: 'kr/mnd', step: '5' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Terminbeløp</span><strong data-out="payment">0 kr</strong><span class="sub">per måned · effektiv rente <span data-out="effective"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Totale rentekostnader', 'interest'], ['Gebyrer', 'fees'], ['Totale kostnader', 'cost'], ['Total tilbakebetaling', 'total', 'net']])}</tbody></table>
</div>`;
}

export function noCompoundForm({ calc = 'no-compound', principal = 50000, monthly = 1000, ratePct = 5 } = {}) {
  return `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${num('principal', 'Startbeløp', principal, { ...kr, step: '1000' })}
    ${num('monthly', 'Månedlig sparebeløp', monthly, { ...kr, step: '100' })}
    ${num('ratePct', 'Årlig avkastning', ratePct, { suffix: '%', step: '0.1' })}
    ${num('years', 'Antall år', 20, { step: '1' })}
    ${select('compounding', 'Rentetilskrivning', { 12: 'Månedlig', 365: 'Daglig', 4: 'Kvartalsvis', 1: 'Årlig' }, calc === 'no-compound' ? 12 : 1)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Sluttverdi</span><strong data-out="balance">0 kr</strong><span class="sub">Dine innskudd: <span data-out="contributed"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Dine innskudd', 'contributed2'], ['Avkastning', 'interest', 'net']])}</tbody></table>
  <div class="table-wrap"><table class="data"><thead><tr><th>År</th><th>Verdi</th><th>Avkastning</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
</div>`;
}

export function noSavingsForm() {
  return `<form class="calc" data-calc="no-savings" novalidate>
  <div class="grid">
    ${num('goal', 'Sparemål', 300000, { ...kr, step: '1000' })}
    ${num('saved', 'Allerede spart', 20000, { ...kr, step: '1000' })}
    ${num('years', 'Antall år', 5, { step: '1' })}
    ${num('ratePct', 'Årlig rente', 4, { suffix: '%', step: '0.1', help: 'Høyrentekonto eller BSU: rundt 4 til 5 %. Fond: høyere forventet avkastning, men varierer.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Månedlig sparebeløp</span><strong data-out="monthly">0 kr</strong><span class="sub">for å nå <span data-out="goal"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Dine innskudd', 'contributed'], ['Renter', 'interest'], ['Sluttverdi', 'balance', 'net']])}</tbody></table>
</div>`;
}

export function noFundForm() {
  return `<form class="calc" data-calc="no-fund" novalidate>
  <div class="grid">
    ${num('principal', 'Startbeløp', 20000, { ...kr, step: '1000' })}
    ${num('monthly', 'Månedlig sparebeløp', 1500, { ...kr, step: '100' })}
    ${num('ratePct', 'Årlig avkastning før kostnader', 7, { suffix: '%', step: '0.1' })}
    ${num('feePct', 'Årlig kostnad (forvaltningshonorar)', 0.2, { suffix: '%', step: '0.05', help: 'Indeksfond: ofte 0,1 til 0,4 %. Aktive fond: ofte 1 til 2 %.' })}
    ${num('years', 'Antall år', 20, { step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Sluttverdi</span><strong data-out="balance">0 kr</strong><span class="sub">Dine innskudd: <span data-out="contributed"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Avkastning etter kostnader', 'interest'], ['Kostnader over hele perioden', 'cost'], ['Sluttverdi uten kostnader', 'noFee', 'net']])}</tbody></table>
  <div class="table-wrap"><table class="data"><thead><tr><th>År</th><th>Verdi</th><th>Avkastning</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
</div>`;
}

export function noInflationForm() {
  const years = Object.fromEntries([...KPI_YEARS].reverse().map((y) => [y, `${y}`]));
  return `<form class="calc" data-calc="no-inflation" novalidate>
  <div class="grid">
    ${num('amount', 'Beløp', 1000, { ...kr, step: '1' })}
    ${select('from', 'Fra år', years, 2000)}
    ${select('to', 'Til år', years, KPI_LAST)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Samme kjøpekraft</span><strong data-out="value">0 kr</strong><span class="sub"><span data-out="desc"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Total prisendring', 'change'], ['Gjennomsnittlig prisstigning per år', 'yearly'], ['Konsumprisindeks (KPI)', 'kpi']])}</tbody></table>
</div>`;
}

export function noPensionForm() {
  return `<form class="calc" data-calc="no-pension" novalidate>
  <div class="grid">
    ${num('age', 'Alder', 35, { step: '1' })}
    ${num('retireAge', 'Pensjonsalder', 67, { step: '1' })}
    ${num('saved', 'Allerede spart', 100000, { ...kr, step: '1000' })}
    ${num('monthly', 'Månedlig sparebeløp', 2000, { ...kr, step: '100' })}
    ${num('ratePct', 'Årlig avkastning', 5, { suffix: '%', step: '0.1' })}
    ${num('payoutYears', 'Utbetaling i antall år', 15, { step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Sparing ved pensjonsalder</span><strong data-out="balance">0 kr</strong><span class="sub">Gir omtrent <span data-out="payout"></span> per måned</span></div>
  <table class="breakdown"><tbody>${rows([['Dine innskudd', 'contributed'], ['Avkastning', 'interest'], ['Antall år til pensjon', 'yearsLeft', 'net']])}</tbody></table>
</div>`;
}

export function noPercentForm() {
  return `<form class="calc" data-calc="no-percent" novalidate>
  <div class="grid">
    ${select('mode', 'Hva vil du regne ut?', { of: 'Hva er X % av Y?', share: 'Hvor mange prosent er X av Y?', change: 'Prosentvis endring fra X til Y' }, 'of')}
    ${num('a', 'X', 25, { step: 'any' })}
    ${num('b', 'Y', 800, { step: 'any' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label" data-out="label">Svar</span><strong data-out="answer">0</strong><span class="sub" data-out="sentence"></span></div>
</div>`;
}

export function noHolidayForm() {
  return `<form class="calc" data-calc="no-holiday" novalidate>
  <div class="grid">
    ${num('base', 'Feriepengegrunnlag', 600000, { ...kr, step: '1000', help: 'Lønn i fjor (opptjeningsåret), uten feriepenger.' })}
    ${select('rate', 'Ferie', { '10.2': `4 uker og 1 dag (${noPct(NO_HOLIDAY.legal, 1, true)})`, '12': `5 uker (${noPct(NO_HOLIDAY.fiveWeeks, 0, true)})` }, '10.2')}
    <div class="field"><label class="check"><input type="checkbox" name="over60"> 60 år eller eldre i år</label>
    <small>Gir ${noNum(NO_HOLIDAY.over60Extra, 1)} prosentpoeng ekstra, beregnet av inntekt opptil ${NO_HOLIDAY.over60CapG}G (${nok0(NO_HOLIDAY.over60CapG * NO_G)}).</small></div>
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Feriepenger</span><strong data-out="total">0 kr</strong><span class="sub">Utbetales vanligvis i juni</span></div>
  <table class="breakdown"><tbody>${rows([['Ordinære feriepenger', 'ordinary'], ['Ekstra feriepenger (60 år eller eldre)', 'extra', '', 'extra'], ['Sats', 'rate', 'net']])}</tbody></table>
</div>`;
}

// ---------------- page copy helpers ----------------

const tax = (income, year = YEAR) => norwayTax({ income, year });
const SAL = [300000, 400000, 500000, 600000, 700000, 800000, 1000000, 1200000, 1500000];
const salTable = () => table(['Årslønn', 'Samlet skatt', 'Gjennomsnittsskatt', 'Utbetalt per år', 'Utbetalt per måned'], SAL.map((s) => {
  const r = tax(s);
  return tr([nok0(s), nok0(r.total), noPct(r.averageRate), nok0(r.net), `<b>${nok0(r.monthlyNet)}</b>`]);
}).join(''));

function bracketTable(year = YEAR) {
  const t = NO_TAX[year];
  return table(['Trinn', 'Inntekt', 'Sats'], t.bracket.map(([from, rate], i) => {
    const to = t.bracket[i + 1] ? t.bracket[i + 1][0] - 1 : null;
    return tr([`Trinn ${i + 1}`, to ? `${nok0(from)} til ${nok0(to)}` : `Over ${nok0(from)}`, noPct(rate, 1)]);
  }).join(''));
}

const taxRules = () => `<ul>
<li><b>Skatt på alminnelig inntekt:</b> ${noPct(T.ordinaryRate, 0)} av inntekten etter minstefradrag (${noPct(T.minDeduction.rate, 0)} av lønnen, maks ${nok0(T.minDeduction.max)}) og personfradrag (${nok0(T.personalAllowance)}).</li>
<li><b>Trinnskatt:</b> beregnes av bruttolønnen (personinntekt) i fem trinn, se tabellen.</li>
<li><b>Trygdeavgift:</b> ${noPct(T.insurance.rate, 1)} av bruttolønnen. Under ${nok0(T.insurance.floor)} betaler du ingen trygdeavgift, og like over grensen trappes den gradvis opp.</li></ul>`;

// ---------------- pages ----------------

function payPage() {
  const r = tax(600000);
  return base({
    path: NO.pay,
    title: `Lønnskalkulator ${YEAR} – lønn etter skatt | CashFigure`,
    h1: 'Lønnskalkulator: lønn etter skatt',
    description: `Gratis lønnskalkulator for ${YEAR}. Se hvor mye du får utbetalt etter skatt, trinnskatt og trygdeavgift. Med en årslønn på 600 000 kr får du rundt ${nok0(r.monthlyNet)} utbetalt per måned.`,
    lead: 'Skriv inn årslønn eller timelønn, så ser du hvor mye du får utbetalt per måned og per år etter skatt.',
    calc: noPayForm(),
    body: `<section><h2>Lønn etter skatt i ${YEAR}</h2>${salTable()}
<p class="note">Kun lønnsinntekt, med minstefradrag og personfradrag. Uten fagforeningskontingent, rentefradrag eller andre fradrag.</p></section>
<section><h2>Slik beregnes det</h2>${taxRules()}${bracketTable()}</section>
<section><h2>Skattetrekk i juni og desember</h2><p>Arbeidsgiveren trekker skatt etter skattekortet ditt. I juni trekkes det vanligvis ingen skatt av lønnen, fordi du får feriepenger, og i desember trekkes bare halv skatt. Derfor er utbetalingen disse månedene høyere enn ellers. Kalkulatoren viser et gjennomsnitt per måned over hele året.</p></section>
${linkSection(NO.pay)}`,
    faq: [
      { q: 'Hvor mye får jeg utbetalt av 600 000 kr i årslønn?', a: `I ${YEAR} betaler du rundt ${nok0(r.total)} i skatt av 600 000 kr. Det gir omtrent ${nok0(r.net)} per år, eller ${nok0(r.monthlyNet)} per måned i snitt.` },
      { q: 'Hvorfor er lønnsslippen min forskjellig fra kalkulatoren?', a: 'Skattetrekket følger skattekortet ditt, som kan ha andre fradrag (for eksempel rentefradrag). I juni og desember trekkes det mindre skatt, og fagforening, pensjonssparing og andre trekk kommer i tillegg.' },
      { q: 'Gjelder kalkulatoren i Finnmark og Nord-Troms?', a: 'Nei. I tiltakssonen er trinnskatten lavere og det gis et ekstra fradrag. Kalkulatoren bruker satsene for resten av landet.' },
    ],
    crumbs: [['Norge', null]],
  });
}

function taxPage() {
  const ex = tax(600000);
  return base({
    path: NO.tax,
    title: `Skattekalkulator ${YEAR} – beregn skatt på lønn | CashFigure`,
    h1: 'Skattekalkulator',
    description: `Beregn skatt på lønn for ${YEAR}: skatt på alminnelig inntekt, trinnskatt og trygdeavgift. På 600 000 kr blir samlet skatt rundt ${nok0(ex.total)}.`,
    lead: 'Skriv inn årsinntekten din for å se samlet skatt, gjennomsnittsskatt og marginalskatt, steg for steg.',
    calc: noTaxForm(),
    body: `<section><h2>Skatt etter inntekt i ${YEAR}</h2>${table(['Årsinntekt', 'Alminnelig inntekt (22 %)', 'Trinnskatt', 'Trygdeavgift', 'Samlet skatt', 'Marginalskatt'], SAL.map((s) => { const r = tax(s); return tr([nok0(s), nok0(r.ordinary), nok0(r.bracket), nok0(r.insurance), `<b>${nok0(r.total)}</b>`, noPct(norwayMarginal({ income: s, year: YEAR }))]); }).join(''))}</section>
<section><h2>Trinnskatt ${YEAR}</h2>${bracketTable()}</section>
<section><h2>Slik beregnes det</h2>${taxRules()}
<p class="note">Satsene for ${NO_YEARS.join(' og ')} er hentet fra regjeringens oversikt over skattesatser. For ${NO_YEARS[NO_YEARS.length - 1]} gjelder budsjettforliket.</p></section>
${linkSection(NO.tax)}`,
    faq: [
      { q: 'Hva er forskjellen på gjennomsnittsskatt og marginalskatt?', a: 'Gjennomsnittsskatt er samlet skatt delt på inntekten. Marginalskatt er skatten du betaler av den neste kronen du tjener. Den er høyere fordi trinnskatten øker med inntekten.' },
      { q: 'Hva er minstefradrag?', a: `Et standardfradrag for utgifter knyttet til jobben. Det er ${noPct(T.minDeduction.rate, 0)} av lønnen, men maks ${nok0(T.minDeduction.max)} i ${YEAR}, og trekkes automatisk.` },
    ],
    crumbs: [CRUMB, ['Skattekalkulator', null]],
  });
}

function mortgagePage() {
  const prices = [2500000, 3500000, 4500000, 6000000, 8000000];
  const body = prices.map((p) => {
    const eq = p * 0.15, a = norwayLoan({ principal: p - eq, ratePct: NO_MORTGAGE_RATE, years: 30 }), s = norwayLoan({ principal: p - eq, ratePct: NO_MORTGAGE_RATE, years: 30, type: 'serial' });
    return tr([nok0(p), nok0(eq), nok0(p - eq), `<b>${nok0(a.payment)}</b>`, nok0(s.payment)]);
  }).join('');
  const ex = norwayLoan({ principal: 4500000 * 0.85, ratePct: NO_MORTGAGE_RATE, years: 30 });
  return base({
    path: NO.mortgage,
    title: `Boliglånskalkulator ${YEAR} – terminbeløp for annuitetslån og serielån | CashFigure`,
    h1: 'Boliglånskalkulator',
    description: `Regn ut terminbeløp, rentekostnader og total tilbakebetaling på boliglån. En bolig til 4,5 millioner med 15 % egenkapital gir et terminbeløp på rundt ${nok0(ex.payment)} per måned med ${noPct(NO_MORTGAGE_RATE, 1, true)} rente.`,
    lead: 'Skriv inn kjøpesum, egenkapital, rente og nedbetalingstid, og velg annuitetslån eller serielån.',
    calc: noMortgageForm(),
    body: `<section><h2>Terminbeløp etter kjøpesum</h2>${table(['Kjøpesum', 'Egenkapital (15 %)', 'Lånebeløp', 'Annuitetslån', 'Serielån (første termin)'], body)}
<p class="note">${noPct(NO_MORTGAGE_RATE, 1, true)} nominell rente (${NO_MORTGAGE_RATE_SOURCE}), 30 år, uten gebyrer. Din rente kan være en annen.</p></section>
<section><h2>Annuitetslån eller serielån?</h2><ul>
<li><b>Annuitetslån:</b> likt terminbeløp hver måned. I starten betaler du mest renter og lite avdrag. De fleste boliglån i Norge er annuitetslån.</li>
<li><b>Serielån:</b> likt avdrag hver måned, så terminbeløpet er høyest i starten og synker over tid. Du betaler mindre renter totalt.</li></ul></section>
<section><h2>Regler for boliglån</h2><ul>
<li><b>Egenkapital:</b> minst ${noPct(1 - NO_LENDING.maxLtv, 0)} av kjøpesummen.</li>
<li><b>Gjeldsgrad:</b> samlet gjeld kan ikke være mer enn ${NO_LENDING.debtToIncome} ganger brutto årsinntekt. Se <a href="${NO.afford}">låneevnekalkulatoren</a>.</li>
<li><b>Stresstest:</b> du må tåle en renteøkning på ${NO_LENDING.stressAdd} prosentpoeng, og minst ${NO_LENDING.stressMin} % rente.</li></ul>
<p class="note">Bankene kan gjøre unntak for en liten andel av lånene (fleksibilitetskvote).</p></section>
${linkSection(NO.mortgage)}`,
    faq: [
      { q: 'Hvor mye egenkapital trenger jeg?', a: `Minst ${noPct(1 - NO_LENDING.maxLtv, 0)} av kjøpesummen etter utlånsforskriften. På en bolig til 4 millioner er det 400 000 kr. Husk også dokumentavgift (2,5 % ved kjøp av selveier) og andre omkostninger.` },
      { q: 'Hva er terminbeløp?', a: 'Det du betaler til banken hver måned: renter, avdrag og eventuelt termingebyr.' },
    ],
    crumbs: [CRUMB, ['Boliglånskalkulator', null]],
  });
}

function affordPage() {
  const incomes = [500000, 700000, 900000, 1200000, 1500000];
  const body = incomes.map((inc) => tr([nok0(inc), nok0(inc * NO_LENDING.debtToIncome), nok0(Math.round(inc * NO_LENDING.debtToIncome / NO_LENDING.maxLtv)), nok0(inc * NO_LENDING.debtToIncome * (1 - NO_LENDING.maxLtv) / NO_LENDING.maxLtv)])).join('');
  return base({
    path: NO.afford,
    title: `Låneevnekalkulator ${YEAR} – hvor mye kan jeg låne? | CashFigure`,
    h1: 'Låneevnekalkulator: hvor mye kan jeg låne?',
    description: `Se hvor mye du kan låne til bolig etter utlånsforskriften: maks ${NO_LENDING.debtToIncome} ganger årsinntekten, minst ${noPct(1 - NO_LENDING.maxLtv, 0)} egenkapital og stresstest på ${NO_LENDING.stressAdd} prosentpoeng.`,
    lead: 'Skriv inn inntekt, annen gjeld og egenkapital for å se hvor stort boliglån banken kan gi deg, og hvor dyr bolig du kan kjøpe.',
    calc: noAffordForm(),
    body: `<section><h2>Maks lån etter inntekt</h2>${table(['Årsinntekt', 'Maks gjeld (5 ×)', 'Boligpris med 10 % egenkapital', 'Egenkapital som trengs'], body)}
<p class="note">Uten annen gjeld. Banken vurderer også om du har råd til lånet i stresstesten, og kan gi mindre.</p></section>
<section><h2>Tre krav som bestemmer låneevnen</h2><ol class="steps">
<li><b>Gjeldsgrad:</b> samlet gjeld (inkludert studielån og billån) kan ikke overstige ${NO_LENDING.debtToIncome} ganger brutto årsinntekt.</li>
<li><b>Egenkapital:</b> lånet kan være maks ${noPct(NO_LENDING.maxLtv, 0)} av boligens verdi.</li>
<li><b>Stresstest:</b> du må ha råd til lånet om renten stiger ${NO_LENDING.stressAdd} prosentpoeng, og banken regner med minst ${NO_LENDING.stressMin} % rente.</li></ol></section>
${linkSection(NO.afford)}`,
    faq: [
      { q: 'Hvor mye kan jeg låne med 700 000 kr i inntekt?', a: `Opptil ${nok0(3500000)} hvis du ikke har annen gjeld, forutsatt at du har minst ${nok0(Math.round(3500000 / 9))} i egenkapital og består stresstesten.` },
      { q: 'Teller studielån med?', a: 'Ja. Studielån fra Lånekassen teller med i samlet gjeld når banken regner gjeldsgrad.' },
    ],
    crumbs: [CRUMB, ['Låneevnekalkulator', null]],
  });
}

function loanPage() {
  const body = [100000, 300000, 500000, 1000000].map((p) => tr([nok0(p), ...[3, 5, 10].map((y) => nok0(norwayLoan({ principal: p, ratePct: 8, years: y }).payment))])).join('');
  return base({
    path: NO.loan,
    title: `Lånekalkulator – terminbeløp og rentekostnader | CashFigure`,
    h1: 'Lånekalkulator',
    description: 'Regn ut terminbeløp, totale rentekostnader og nedbetalingstid for et lån. Velg annuitetslån eller serielån og se hva ekstra avdrag sparer deg for.',
    lead: 'Skriv inn lånebeløp, rente og nedbetalingstid. Legg til ekstra avdrag for å se hvor mye rente du sparer.',
    calc: noLoanForm(),
    body: `<section><h2>Terminbeløp per måned (8 % rente)</h2>${table(['Lånebeløp', '3 år', '5 år', '10 år'], body)}</section>
<section><h2>Ekstra avdrag</h2><p>Ekstra innbetalinger går rett til å redusere lånet. Da betaler du renter av et mindre beløp hver måned, og lånet blir nedbetalt tidligere. De fleste banker lar deg betale ekstra uten gebyr på lån med flytende rente.</p></section>
${linkSection(NO.loan)}`,
    faq: [{ q: 'Hva er forskjellen på nominell og effektiv rente?', a: 'Nominell rente er renten på lånet. Effektiv rente tar også med gebyrer og hvor ofte renten belastes, og viser hva lånet faktisk koster per år.' }],
    crumbs: [CRUMB, ['Lånekalkulator', null]],
  });
}

function carPage() {
  const ex = norwayLoan({ principal: 300000, ratePct: 7.5, years: 5, fee: 75 });
  const body = [250000, 350000, 450000, 600000].map((p) => { const loan = p * 0.65; return tr([nok0(p), nok0(p * 0.35), nok0(loan), `<b>${nok0(norwayLoan({ principal: loan, ratePct: 7.5, years: 5 }).payment)}</b>`, nok0(norwayLoan({ principal: loan, ratePct: 7.5, years: 7 }).payment)]); }).join('');
  return base({
    path: NO.car,
    title: `Billånskalkulator – terminbeløp og effektiv rente på billån | CashFigure`,
    h1: 'Billånskalkulator',
    description: `Regn ut terminbeløp og effektiv rente på billån. Et lån på 300 000 kr over 5 år med 7,5 % rente gir rundt ${nok0(ex.payment)} per måned.`,
    lead: 'Skriv inn kjøpesum, egenkapital, eventuell innbyttebil, rente og gebyrer for å se terminbeløpet og hva lånet koster.',
    calc: noCarForm(),
    body: `<section><h2>Terminbeløp etter kjøpesum</h2>${table(['Kjøpesum', 'Egenkapital (35 %)', 'Lånebeløp', '5 år', '7 år'], body)}
<p class="note">7,5 % nominell rente, uten gebyrer.</p></section>
<section><h2>Godt å vite om billån</h2><ul>
<li><b>Egenkapital:</b> mange banker krever rundt 35 % egenkapital for billån med pant i bilen. Med mindre egenkapital blir renten ofte høyere.</li>
<li><b>Effektiv rente:</b> sammenlign alltid effektiv rente, siden den inkluderer etableringsgebyr og termingebyr.</li>
<li><b>Elbil:</b> mange banker har lavere rente på grønne billån.</li></ul></section>
${linkSection(NO.car)}`,
    faq: [{ q: 'Hvor lang nedbetalingstid kan jeg få på billån?', a: 'Vanligvis opptil 10 år for nye biler, kortere for eldre biler. Kortere nedbetalingstid gir høyere terminbeløp, men lavere totale rentekostnader.' }],
    crumbs: [CRUMB, ['Billånskalkulator', null]],
  });
}

function consumerPage() {
  const eff = effectiveRate({ principal: 100000, ratePct: 14, years: 5, setupFee: 950, monthlyFee: 45 });
  const body = [50000, 100000, 200000, 400000].map((p) => tr([nok0(p), ...[1, 3, 5].map((y) => nok0(norwayLoan({ principal: p, ratePct: 14, years: y, fee: 45 }).payment)), noPct(effectiveRate({ principal: p, ratePct: 14, years: 5, setupFee: 950, monthlyFee: 45 }), 2)])).join('');
  return base({
    path: NO.consumer,
    title: `Forbrukslånskalkulator – terminbeløp og effektiv rente | CashFigure`,
    h1: 'Forbrukslånskalkulator',
    description: `Se hva et forbrukslån koster: terminbeløp, effektiv rente og totale kostnader. 100 000 kr over 5 år med 14 % nominell rente gir ${noPct(eff, 2)} effektiv rente med vanlige gebyrer.`,
    lead: 'Skriv inn lånebeløp, rente og gebyrer for å se terminbeløpet, effektiv rente og hva lånet koster totalt.',
    calc: noConsumerForm(),
    body: `<section><h2>Terminbeløp per måned (14 % nominell rente)</h2>${table(['Lånebeløp', '1 år', '3 år', '5 år', 'Effektiv rente (5 år)'], body)}
<p class="note">Med 950 kr i etableringsgebyr og 45 kr i termingebyr.</p></section>
<section><h2>Regler for forbrukslån</h2><ul>
<li><b>Maks ${NO_LENDING.consumerMaxYears} års nedbetalingstid:</b> forbrukslån skal betales ned med månedlige avdrag innen ${NO_LENDING.consumerMaxYears} år.</li>
<li><b>Gjeldsgrad:</b> samlet gjeld kan ikke være mer enn ${NO_LENDING.debtToIncome} ganger årsinntekten.</li>
<li><b>Gjeldsregisteret:</b> bankene sjekker all usikret gjeld du har før de gir lån.</li></ul></section>
${linkSection(NO.consumer)}`,
    faq: [{ q: 'Hvorfor er effektiv rente høyere enn nominell rente?', a: 'Fordi den regner med etableringsgebyr, termingebyr og at renten belastes hver måned. Det er den beste måten å sammenligne lån på.' }],
    crumbs: [CRUMB, ['Forbrukslånskalkulator', null]],
  });
}

function compoundPage() {
  const c = compound({ principal: 50000, monthly: 1000, ratePct: 5, years: 20, compounding: 12 });
  const body = [5, 10, 20, 30].map((y) => { const x = compound({ principal: 50000, monthly: 1000, ratePct: 5, years: y, compounding: 12 }); return tr([`${y} år`, nok0(x.contributed), nok0(x.interest), `<b>${nok0(x.balance)}</b>`]); }).join('');
  return base({
    path: NO.compound,
    title: `Renters rente-kalkulator – se hvordan sparingen vokser | CashFigure`,
    h1: 'Renters rente-kalkulator',
    description: `Se hvordan renters rente får pengene dine til å vokse. 50 000 kr og 1 000 kr i måneden med 5 % avkastning i 20 år blir rundt ${nok0(c.balance)}.`,
    lead: 'Skriv inn startbeløp, månedlig sparebeløp, avkastning og antall år.',
    calc: noCompoundForm(),
    body: `<section><h2>Eksempel: 50 000 kr og 1 000 kr i måneden med 5 %</h2>${table(['Tid', 'Dine innskudd', 'Avkastning', 'Sluttverdi'], body)}</section>
<section><h2>Hva er renters rente?</h2><p>Renters rente betyr at du får rente ikke bare av pengene du har satt inn, men også av rentene du allerede har fått. Jo lenger pengene står, jo større blir effekten. Derfor lønner det seg å begynne tidlig, selv med små beløp.</p></section>
${linkSection(NO.compound)}`,
    faq: [{ q: 'Hvor ofte legges renten til?', a: 'På de fleste sparekontoer i Norge legges renten til én gang i året, ved årsskiftet. Kalkulatoren lar deg velge månedlig, daglig, kvartalsvis eller årlig rentetilskrivning.' }],
    crumbs: [CRUMB, ['Renters rente', null]],
  });
}

function savingsPage() {
  return base({
    path: NO.savings,
    title: `Sparekalkulator – hvor mye må jeg spare i måneden? | CashFigure`,
    h1: 'Sparekalkulator',
    description: 'Finn ut hvor mye du må spare i måneden for å nå et sparemål, for eksempel egenkapital til bolig, en bil eller en buffer.',
    lead: 'Skriv inn sparemålet, hva du allerede har spart, hvor mange år du har og renten, så regner vi ut det månedlige sparebeløpet.',
    calc: noSavingsForm(),
    body: `<section><h2>Månedlig sparebeløp for vanlige mål (4 % rente)</h2>${table(['Sparemål', '3 år', '5 år', '10 år'], [100000, 300000, 500000, 1000000].map((g) => tr([nok0(g), ...[3, 5, 10].map((y) => nok0(monthlyFor(g, 0, y, 4)))])).join(''))}</section>
<section><h2>Tips til sparing</h2><ul>
<li><b>BSU:</b> er du under 34 år, kan du spare i BSU og få skattefradrag. Pengene skal brukes til bolig.</li>
<li><b>Buffer:</b> mange anbefaler en buffer på 2 til 3 månedslønner på en høyrentekonto.</li>
<li><b>Lang sikt:</b> skal du spare i mer enn 5 år, kan fond gi høyere avkastning. Se <a href="${NO.fund}">fondskalkulatoren</a>.</li></ul></section>
${linkSection(NO.savings)}`,
    faq: [{ q: 'Hvor mye må jeg spare for å få 300 000 kr på 5 år?', a: `Med 4 % rente og ingenting spart fra før må du spare rundt ${nok0(monthlyFor(300000, 0, 5, 4))} i måneden.` }],
    crumbs: [CRUMB, ['Sparekalkulator', null]],
  });
}

/** Monthly deposit needed to reach a goal (monthly compounding). Shared with the browser via the same formula. */
export function monthlyFor(goal, saved, years, ratePct) {
  const n = Math.round(years * 12), i = ratePct / 100 / 12;
  const fvSaved = saved * Math.pow(1 + i, n);
  const need = Math.max(0, goal - fvSaved);
  return i === 0 ? need / n : (need * i) / (Math.pow(1 + i, n) - 1);
}

function fundPage() {
  const cheap = compound({ principal: 20000, monthly: 1500, ratePct: 7 - 0.2, years: 20, compounding: 12 });
  const dear = compound({ principal: 20000, monthly: 1500, ratePct: 7 - 1.5, years: 20, compounding: 12 });
  return base({
    path: NO.fund,
    title: `Fondskalkulator – fondssparing med avkastning og kostnader | CashFigure`,
    h1: 'Fondskalkulator',
    description: `Regn ut hva fondssparing kan gi, og hva kostnadene betyr. 1 500 kr i måneden i 20 år gir rundt ${nok0(cheap.balance)} i et indeksfond, men ${nok0(dear.balance)} i et fond som koster 1,5 % i året.`,
    lead: 'Skriv inn startbeløp, månedlig sparebeløp, forventet avkastning og fondets årlige kostnad.',
    calc: noFundForm(),
    body: `<section><h2>Kostnader betyr mye over tid</h2>${table(['Årlig kostnad', 'Sluttverdi etter 20 år'], [0.2, 0.5, 1, 1.5, 2].map((f) => tr([noPct(f, 1, true), nok0(compound({ principal: 20000, monthly: 1500, ratePct: 7 - f, years: 20, compounding: 12 }).balance)])).join(''))}
<p class="note">20 000 kr i startbeløp, 1 500 kr i måneden og 7 % årlig avkastning før kostnader. Avkastning i fond er ikke garantert.</p></section>
<section><h2>Aksjesparekonto (ASK)</h2><p>I en aksjesparekonto kan du kjøpe og selge aksjefond uten å betale skatt på gevinsten før du tar pengene ut. Det gjør det enklere å bytte fond underveis.</p></section>
${linkSection(NO.fund)}`,
    faq: [{ q: 'Hvilken avkastning bør jeg regne med?', a: 'Globale aksjefond har historisk gitt rundt 6 til 8 % i året over lang tid, men med store svingninger fra år til år. Bruk gjerne et forsiktig anslag.' }],
    crumbs: [CRUMB, ['Fondskalkulator', null]],
  });
}

function inflationPage() {
  const kpi = (y) => NO_KPI[y];
  const sample = [1980, 1990, 2000, 2010, 2015, 2020].filter((y) => kpi(y)).map((y) => tr([`${y}`, nok0((1000 * kpi(KPI_LAST)) / kpi(y)), noPct(kpi(KPI_LAST) / kpi(y) - 1, 0)])).join('');
  return base({
    path: NO.inflation,
    title: `Inflasjonskalkulator – priskalkulator med KPI fra SSB | CashFigure`,
    h1: 'Inflasjonskalkulator',
    description: `Regn om kroner fra ett år til et annet med konsumprisindeksen (KPI) fra SSB. 1 000 kr i 2000 tilsvarer rundt ${nok0((1000 * kpi(KPI_LAST)) / kpi(2000))} i ${KPI_LAST}.`,
    lead: 'Velg beløp og år for å se hva pengene er verdt i dag, eller hva noe kostet før, justert for prisstigning.',
    calc: noInflationForm(),
    body: `<section><h2>Hva er 1 000 kr verdt i ${KPI_LAST}?</h2>${table(['År', `Samme kjøpekraft i ${KPI_LAST}`, 'Prisstigning'], sample)}
<p class="note">Årsgjennomsnitt av konsumprisindeksen (${NO_KPI_SOURCE}). Fungerer som SSBs priskalkulator, men med årstall.</p></section>
<section><h2>Hva er inflasjon?</h2><p>Inflasjon, eller prisstigning, betyr at prisene i gjennomsnitt øker, slik at en krone kjøper mindre enn før. SSB måler prisstigningen med konsumprisindeksen (KPI). Norges Bank har et inflasjonsmål på 2 % i året.</p></section>
${linkSection(NO.inflation)}`,
    faq: [{ q: 'Hvorfor er resultatet litt annerledes enn i SSBs priskalkulator?', a: 'SSBs priskalkulator kan bruke månedstall. Her brukes årsgjennomsnitt, så resultatet kan avvike litt.' }],
    crumbs: [CRUMB, ['Inflasjonskalkulator', null]],
  });
}

function pensionPage() {
  const ex = compound({ principal: 100000, monthly: 2000, ratePct: 5, years: 32, compounding: 12 });
  return base({
    path: NO.pension,
    title: `Pensjonskalkulator – hvor mye bør jeg spare til pensjon? | CashFigure`,
    h1: 'Pensjonskalkulator',
    description: `Regn ut hva egen pensjonssparing kan bli ved pensjonsalder. 100 000 kr og 2 000 kr i måneden fra 35 til 67 år med 5 % avkastning blir rundt ${nok0(ex.balance)}.`,
    lead: 'Skriv inn alder, hva du har spart og hvor mye du sparer i måneden for å se hva egen pensjonssparing kan gi.',
    calc: noPensionForm(),
    body: `<section><h2>Pensjonen din har tre deler</h2><ol class="steps">
<li><b>Alderspensjon fra folketrygden:</b> opptjenes gjennom arbeid. Se din egen prognose hos <a href="https://www.nav.no/pensjon" rel="noopener">NAV</a>.</li>
<li><b>Tjenestepensjon:</b> arbeidsgiveren skal spare minst 2 % av lønnen din (obligatorisk tjenestepensjon, OTP).</li>
<li><b>Egen sparing:</b> for eksempel i fond, aksjesparekonto eller individuell pensjonssparing (IPS). Denne kalkulatoren regner på denne delen.</li></ol></section>
<section><h2>Når kan jeg ta ut pensjon?</h2><p>Du kan ta ut alderspensjon fra folketrygden fra 62 år, og jo senere du starter, jo høyere blir den årlige pensjonen. Mange regner med 67 år som vanlig pensjonsalder.</p></section>
${linkSection(NO.pension)}`,
    faq: [{ q: 'Hvor mye bør jeg spare til pensjon?', a: 'Det avhenger av inntekt og ønsket levestandard. En vanlig tommelfingerregel er å ha rundt to tredjedeler av lønnen som samlet pensjon. Sjekk prognosen hos NAV først, og spar selv for å fylle gapet.' }],
    crumbs: [CRUMB, ['Pensjonskalkulator', null]],
  });
}

function percentPage() {
  return base({
    path: NO.percent,
    title: `Prosentkalkulator – regn ut prosent enkelt | CashFigure`,
    h1: 'Prosentkalkulator',
    description: 'Regn ut prosent på sekunder: hva er X % av Y, hvor mange prosent er X av Y, og prosentvis endring fra ett tall til et annet.',
    lead: 'Velg hva du vil regne ut, og skriv inn to tall.',
    calc: noPercentForm(),
    body: `<section><h2>Slik regner du prosent</h2><ul>
<li><b>X % av Y:</b> del X på 100 og gang med Y. 25 % av 800 = 0,25 × 800 = 200.</li>
<li><b>Hvor mange prosent er X av Y:</b> del X på Y og gang med 100. 200 av 800 = 200 / 800 × 100 = 25 %.</li>
<li><b>Prosentvis endring:</b> (ny verdi − gammel verdi) / gammel verdi × 100. Fra 800 til 1 000 = 25 % økning.</li></ul></section>
<section><h2>Prosent og prosentpoeng</h2><p>Går renten fra 4 % til 5 %, har den økt med 1 prosentpoeng, men med 25 prosent. Derfor snakker bankene om prosentpoeng når renten endres.</p></section>
${linkSection(NO.percent)}`,
    faq: [{ q: 'Hvordan legger jeg til 25 % mva?', a: 'Gang beløpet med 1,25. 800 kr uten mva blir 1 000 kr med mva.' }],
    crumbs: [CRUMB, ['Prosentkalkulator', null]],
  });
}

function holidayPage() {
  const body = [400000, 600000, 800000, 1000000].map((b) => tr([nok0(b), nok0(holidayPay({ base: b }).total), nok0(holidayPay({ base: b, fiveWeeks: true }).total), nok0(holidayPay({ base: b, fiveWeeks: true, over60: true }).total)])).join('');
  return base({
    path: NO.holiday,
    title: `Feriepengekalkulator ${YEAR} – regn ut feriepenger | CashFigure`,
    h1: 'Feriepengekalkulator',
    description: `Regn ut feriepengene dine: ${noPct(NO_HOLIDAY.legal, 1, true)} av fjorårets lønn etter ferieloven, ${noPct(NO_HOLIDAY.fiveWeeks, 0, true)} med 5 ukers ferie, og ekstra for deg som er 60 år eller eldre.`,
    lead: 'Skriv inn lønnen fra i fjor og velg hvor mye ferie du har, så ser du hvor mye du får i feriepenger.',
    calc: noHolidayForm(),
    body: `<section><h2>Feriepenger etter lønn</h2>${table(['Feriepengegrunnlag', `4 uker og 1 dag (${noPct(NO_HOLIDAY.legal, 1, true)})`, `5 uker (${noPct(NO_HOLIDAY.fiveWeeks, 0, true)})`, `5 uker, 60 år eller eldre (${noPct(NO_HOLIDAY.fiveWeeks + NO_HOLIDAY.over60Extra, 1, true)})`], body)}</section>
<section><h2>Regler for feriepenger</h2><ul>
<li><b>${noPct(NO_HOLIDAY.legal, 1, true)}:</b> minstesatsen i ferieloven, for 4 uker og 1 dag ferie.</li>
<li><b>${noPct(NO_HOLIDAY.fiveWeeks, 0, true)}:</b> for deg med 5 ukers ferie etter tariffavtale eller arbeidsavtale.</li>
<li><b>60 år eller eldre:</b> ${noNum(NO_HOLIDAY.over60Extra, 1)} prosentpoeng ekstra (${noPct(NO_HOLIDAY.legal + NO_HOLIDAY.over60Extra, 1, true)} eller ${noPct(NO_HOLIDAY.fiveWeeks + NO_HOLIDAY.over60Extra, 1, true)}). Det ekstra beregnes bare av inntekt opptil ${NO_HOLIDAY.over60CapG}G (${nok0(NO_HOLIDAY.over60CapG * NO_G)} med G fra 1. mai 2026). Opptjeningen starter året du fyller 59.</li>
<li><b>Utbetaling:</b> de fleste får feriepengene i juni, i stedet for vanlig lønn den måneden. Feriepenger opptjenes året før de utbetales.</li></ul></section>
${linkSection(NO.holiday)}`,
    faq: [
      { q: 'Betaler jeg skatt av feriepenger?', a: 'Feriepengene er skattepliktige, men det trekkes vanligvis ikke skatt av dem i juni. Skatten er allerede fordelt på de andre månedene i skattekortet.' },
      { q: 'Får jeg feriepenger av sykepenger og foreldrepenger?', a: 'Av sykepenger fra arbeidsgiveren ja. NAV betaler feriepenger av sykepenger og foreldrepenger for en begrenset periode. Sjekk hos NAV.' },
    ],
    crumbs: [CRUMB, ['Feriepengekalkulator', null]],
  });
}

export function buildNorwayPages() {
  return [payPage(), taxPage(), mortgagePage(), affordPage(), loanPage(), carPage(), consumerPage(), compoundPage(), savingsPage(), fundPage(), inflationPage(), pensionPage(), percentPage(), holidayPage()];
}

export function norwayMethodology() {
  return `<section id="norway"><h2>Norway (Norwegian pages)</h2><ul>
<li><b>Tax:</b> wage income only, from the government's published rates for ${NO_YEARS.join(' and ')} (Regjeringen, "Skattesatser"; ${NO_YEARS[NO_YEARS.length - 1]} = budget agreement): 22% on ordinary income after the minimum deduction and personal allowance, bracket tax (trinnskatt) on gross pay, and national insurance contributions (trygdeavgift) with the low-income phase-in. Finnmark and Nord-Troms are not modelled.</li>
<li><b>Mortgages and borrowing capacity:</b> utlånsforskriften: 90% maximum loan-to-value, total debt up to 5 times gross income, and a stress test of +3 percentage points with a 7% minimum.</li>
<li><b>Consumer loans:</b> repayment within 5 years; the effective rate includes the set-up fee and monthly fees.</li>
<li><b>Holiday pay:</b> ferieloven § 10: 10.2% (12% with five weeks), plus 2.3 points from age 60 on pay up to 6 G (G = ${NO_G.toLocaleString('en-US')} NOK from 1 May 2026).</li>
<li><b>Inflation:</b> annual average consumer price index from Statistics Norway (SSB).</li></ul></section>`;
}
