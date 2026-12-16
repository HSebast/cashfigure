// Quebec in French (/qc/): net salary, income tax, mortgage, welcome tax, car loan, compound interest and GST/QST calculators,
// plus one page per typical salary. Every number comes from the same engines as the English Canada pages (src/canada.js,
// src/canada-mortgage.js, src/intl.js), so the two versions always agree. Copy is written in Quebec French.
import { CA_FEDERAL, PROVINCES } from '../data/canada.js';
import { calculateCanadaPaycheck } from '../canada.js';
import { CA_LABOR } from '../data/canada-labor.js';
import { CA_MORTGAGE, TRANSFER_TAX } from '../data/canada-housing.js';
import { canadaMortgage, landTransferTax, minimumDown } from '../canada-mortgage.js';
import { carLoan, addRemoveTax } from '../intl.js';
import { compound } from '../finance.js';
import { select, num } from '../forms.js';
import { fr0, fr2, frPct, frNum, QC_FREQ, QC_PAY_FREQ } from '../fr.js';

export const QC = {
  pay: '/qc/calculateur-salaire-net/',
  hourly: '/qc/calculateur-salaire-horaire/',
  salary: '/qc/salaire-net/',
  tax: '/qc/calculateur-impot-quebec/',
  mortgage: '/qc/calculateur-hypothecaire/',
  welcome: '/qc/calculateur-taxe-de-bienvenue/',
  car: '/qc/calculateur-pret-auto/',
  compound: '/qc/calculateur-interets-composes/',
  sales: '/qc/calculateur-tps-tvq/',
};
export const QC_LINKS = [
  ['Calculateur de salaire net', QC.pay], ['Salaire net après impôt', QC.salary], ['Calculateur de salaire horaire', QC.hourly],
  ['Calculateur d’impôt du Québec', QC.tax], ['Calculateur hypothécaire', QC.mortgage], ['Calculateur de taxe de bienvenue', QC.welcome],
  ['Calculateur de prêt auto', QC.car], ['Calculateur d’intérêts composés', QC.compound], ['Calculateur TPS et TVQ', QC.sales],
];
export const QC_SAL = [25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 90000, 100000, 120000, 150000];
export const QC_RATE = 4.39; // reference mortgage rate, same as the English pages (CA_MORTGAGE.rate)
const QC_SALES_PCT = 14.975; // TPS 5 % + TVQ 9,975 %, both on the price before tax

const YEAR = 2027;
const F = CA_FEDERAL[YEAR];
const Q = PROVINCES.quebec.years[YEAR];
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '', row = '']) => `<tr${cls ? ` class="${cls}"` : ''}${row ? ` data-row="${row}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const rows2 = (list) => list.map(([label, key, cls = '', row = '']) => `<tr${cls ? ` class="${cls}"` : ''}${row ? ` data-row="${row}"` : ''}><td>${label}</td><td data-out="per.${key}"></td><td data-out="annual.${key}"></td></tr>`).join('');
const linkSection = (title, self) => `<section><h2>${title}</h2><ul class="link-grid">${QC_LINKS.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
const CRUMB = ['Québec', QC.pay];
const dollars = (n) => `${frNum(n)} $`;

// ---------------- forms ----------------

export function qcPayForm({ mode = 'salary', salary = 60000 } = {}) {
  const hidden = (m) => (mode === m ? '' : ' hidden');
  return `<form class="calc" data-calc="qc-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Type de rémunération">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salaire annuel</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Taux horaire</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${hidden('salary')}>${num('salary', 'Salaire annuel brut', salary, { suffix: '$', step: '100' })}</div>
    <div data-mode="hourly"${hidden('hourly')}>${num('rate', 'Taux horaire', 25, { suffix: '$', step: '0.01' })}</div>
    <div data-mode="hourly"${hidden('hourly')}>${num('hoursPerWeek', 'Heures régulières par semaine', 40, { step: '0.5' })}</div>
    <div data-mode="hourly"${hidden('hourly')}>${num('overtimeHours', 'Heures supplémentaires par semaine', 0, { step: '0.5', help: 'Payées à temps et demi.' })}</div>
    ${select('frequency', 'Fréquence de paie', { weekly: 'Chaque semaine', biweekly: 'Aux deux semaines', semimonthly: 'Deux fois par mois', monthly: 'Chaque mois', annual: 'Par année' }, 'biweekly')}
    <input type="hidden" name="year" value="${YEAR}">
  </div>
  <details class="more">
    <summary>REER, régime de retraite et autres retenues</summary>
    <div class="grid">
      ${num('pretaxPensionPct', 'Cotisation au REER ou au régime de retraite', 0, { suffix: '%', step: '0.5', help: 'REER collectif ou régime de retraite retenu sur votre paie.' })}
      ${num('postTaxPerCheck', 'Retenues après impôt par paie', 0, { suffix: '$', step: '1', help: 'Cotisations syndicales, assurances, etc.' })}
    </div>
  </details>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Salaire net <span data-out="freqLabel">par paie</span></span><strong data-out="netPer">0 $</strong><span class="sub"><span data-out="netAnnual">0 $</span> par année</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Par paie</th><th>Par année</th></tr></thead>
    <tbody>${rows2([['Salaire brut', 'gross'], ['<i class="dot fed"></i>Impôt fédéral', 'federal', 'tax'], ['<i class="dot st"></i>Impôt du Québec', 'provincial', 'tax'], ['<i class="dot ss"></i>Cotisation au RRQ', 'cpp', 'tax'], ['<i class="dot med"></i>Assurance-emploi (AE)', 'ei', 'tax'], ['<i class="dot loc"></i>Assurance parentale (RQAP)', 'qpip', 'tax'], ['<i class="dot ret"></i>REER / régime de retraite', 'retirement', '', 'retirement'], ['<i class="dot pt"></i>Retenues après impôt', 'postTax', '', 'postTax'], ['<i class="dot net"></i>Salaire net', 'net', 'net']])}</tbody>
  </table>
  <p class="meta">Taux d’impôt moyen (fédéral + Québec) : <b data-out="effective"></b> · Taux marginal combiné : <b data-out="marginal"></b></p>
</div>`;
}

export function qcTaxForm({ income = 60000 } = {}) {
  return `<form class="calc" data-calc="qc-tax" novalidate>
  <div class="grid">
    ${num('income', 'Revenu d’emploi annuel brut', income, { suffix: '$', step: '1000' })}
    ${num('pretaxPensionPct', 'Cotisation au REER ou au régime de retraite', 0, { suffix: '% du revenu', step: '0.5', help: 'Réduit votre revenu imposable, mais pas vos cotisations au RRQ, à l’AE ni au RQAP.' })}
    <input type="hidden" name="year" value="${YEAR}">
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Impôt sur le revenu ${YEAR} (fédéral + Québec)</span><strong data-out="total">0 $</strong><span class="sub">Soit <span data-out="monthly">0 $</span> par mois · taux moyen <span data-out="effective"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Revenu imposable', 'taxable'], ['Impôt fédéral (après l’abattement du Québec de 16,5 %)', 'federal'], ['Impôt du Québec (Revenu Québec)', 'provincial'], ['Impôt total', 'total', 'net'], ['Cotisations RRQ, AE et RQAP', 'contrib'], ['Revenu après impôt et cotisations', 'net']])}</tbody></table>
  <p class="meta">Taux marginal combiné : <b data-out="marginal"></b> · Chaque dollar de plus est imposé à ce taux.</p>
</div>`;
}

export function qcMortgageForm({ price = 500000 } = {}) {
  return `<form class="calc" data-calc="qc-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Prix de la propriété', price, { suffix: '$', step: '1000' })}
    ${num('downPct', 'Mise de fonds', 20, { suffix: '%', step: '1', help: 'Minimum de 5 % sur les premiers 500 000 $ et de 10 % sur le reste.' })}
    ${num('ratePct', 'Taux d’intérêt', QC_RATE, { suffix: '%', step: '0.01', help: `Taux fixe de 5 ans, ${CA_MORTGAGE.rateSource}.` })}
    ${select('years', 'Période d’amortissement', { 25: '25 ans', 30: '30 ans', 20: '20 ans', 15: '15 ans' }, 25)}
    ${select('frequency', 'Fréquence des paiements', { monthly: 'Mensuel', biweekly: 'Aux deux semaines', accelerated: 'Aux deux semaines accéléré' }, 'monthly')}
    <input type="hidden" name="province" value="quebec">
  </div>
  <details class="more">
    <summary>Taxes municipales et frais de copropriété</summary>
    <div class="grid">
      ${num('propertyTaxYear', 'Taxes municipales et scolaires par année', 0, { suffix: '$', step: '100', help: 'S’ajoutent au coût mensuel total.' })}
      ${num('condoMonthly', 'Frais de copropriété par mois', 0, { suffix: '$', step: '10' })}
    </div>
  </details>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Paiement hypothécaire <span data-out="freqLabel">par mois</span></span><strong data-out="payment">0 $</strong><span class="sub">Prêt de <span data-out="loan"></span> · amortissement de <span data-out="years"></span></span></div>
  <table class="breakdown"><tbody>
    <tr><td>Mise de fonds</td><td data-out="down"></td></tr>
    <tr data-row="premium"><td>Prime d’assurance prêt hypothécaire (SCHL), ajoutée au prêt</td><td data-out="premium"></td></tr>
    <tr><td>Droits de mutation (taxe de bienvenue)</td><td data-out="ltt"></td></tr>
    <tr data-row="premiumTax"><td>TVQ de 9 % sur la prime d’assurance (payable à la signature)</td><td data-out="premiumTax"></td></tr>
    <tr class="net"><td>Argent nécessaire à la signature (avant les frais de notaire)</td><td data-out="cash"></td></tr>
    <tr data-row="monthlyTotal"><td>Coût mensuel avec taxes municipales et frais de copropriété</td><td data-out="monthlyTotal"></td></tr>
  </tbody></table>
  <p class="meta">Intérêts totaux sur la période d’amortissement : <b data-out="totalInterest"></b></p>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

export function qcWelcomeForm({ price = 400000 } = {}) {
  return `<form class="calc" data-calc="qc-welcome" novalidate>
  <div class="grid">
    ${num('price', 'Prix d’achat (ou valeur au rôle, si elle est plus élevée)', price, { suffix: '$', step: '1000', help: 'Les droits se calculent sur le plus élevé du prix payé et de la valeur inscrite au rôle d’évaluation.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Taxe de bienvenue (droits de mutation)</span><strong data-out="total">0 $</strong><span class="sub">Soit <span data-out="effective"></span> du prix</span></div>
  <table class="breakdown"><tbody>${rows([['Sur la première tranche (0,5 %)', 'b1'], ['Sur la deuxième tranche (1 %)', 'b2'], ['Sur le reste (1,5 %)', 'b3'], ['Total des droits de mutation', 'total', 'net']])}</tbody></table>
  <p class="meta">Barème de base de la loi. Montréal, Québec et d’autres villes appliquent des tranches plus élevées sur la partie du prix au-delà d’environ 500 000 $ : vérifiez avec votre notaire.</p>
</div>`;
}

export function qcCarForm() {
  return `<form class="calc" data-calc="qc-car" novalidate>
  <div class="grid">
    ${num('price', 'Prix du véhicule', 40000, { suffix: '$', step: '500' })}
    ${num('deposit', 'Mise de fonds', 5000, { suffix: '$', step: '100' })}
    ${num('tradeIn', 'Valeur de l’échange', 0, { suffix: '$', step: '500', help: 'Au Québec, les taxes se calculent sur le prix moins la valeur de l’échange.' })}
    ${num('ratePct', 'Taux d’intérêt', 7, { suffix: '%', step: '0.1', help: 'Utilisez le taux de votre prêteur ou du concessionnaire. Votre dossier de crédit et l’âge du véhicule le font beaucoup varier.' })}
    ${select('months', 'Durée', { 24: '2 ans (24 mois)', 36: '3 ans (36 mois)', 48: '4 ans (48 mois)', 60: '5 ans (60 mois)', 72: '6 ans (72 mois)', 84: '7 ans (84 mois)' }, 72)}
    ${num('fees', 'Frais du concessionnaire, immatriculation et autres', 1000, { suffix: '$', step: '50' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Paiement mensuel</span><strong data-out="payment">0 $</strong><span class="sub">Montant emprunté : <span data-out="loan"></span></span></div>
  <table class="breakdown"><tbody>${rows([['TPS et TVQ (14,975 %)', 'tax'], ['Intérêts totaux', 'totalInterest'], ['Coût total du véhicule (mise de fonds, intérêts et frais inclus)', 'totalCost', 'net']])}</tbody></table>
</div>`;
}

export function qcCompoundForm() {
  return `<form class="calc" data-calc="qc-compound" novalidate>
  <div class="grid">
    ${num('principal', 'Montant de départ', 10000, { suffix: '$', step: '100' })}
    ${num('monthly', 'Cotisation mensuelle', 500, { suffix: '$', step: '10' })}
    ${num('ratePct', 'Taux d’intérêt ou rendement annuel', 6, { suffix: '%', step: '0.1' })}
    ${num('years', 'Nombre d’années', 20, { step: '1' })}
    ${select('compounding', 'Capitalisation', { 12: 'Mensuelle', 365: 'Quotidienne', 4: 'Trimestrielle', 1: 'Annuelle' }, 12)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Valeur future</span><strong data-out="balance">0 $</strong><span class="sub">Vous aurez versé <span data-out="contributed"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Vos cotisations', 'contributed2'], ['Intérêts gagnés', 'interest', 'net']])}</tbody></table>
  <div class="table-wrap"><table class="data"><thead><tr><th>Année</th><th>Solde</th><th>Intérêts gagnés</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
</div>`;
}

export function qcSalesForm() {
  return `<form class="calc" data-calc="qc-sales" novalidate>
  <div class="grid">
    ${num('amount', 'Montant', 100, { suffix: '$', step: '0.01' })}
    ${select('mode', 'Le montant est', { add: 'Avant taxes (ajouter la TPS et la TVQ)', remove: 'Taxes incluses (retirer la TPS et la TVQ)' }, 'add')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label"><span data-out="grossLabel">Total avec taxes</span></span><strong data-out="headline">-</strong><span class="sub">Taux combiné de 14,975 %</span></div>
  <table class="breakdown"><tbody>${rows([['Prix avant taxes', 'net'], ['TPS (5 %)', 'gst'], ['TVQ (9,975 %)', 'qst'], ['Total des taxes', 'tax'], ['Prix taxes incluses', 'gross', 'net']])}</tbody></table>
</div>`;
}

// ---------------- helpers for page copy ----------------

const pay = (salary, frequency = 'biweekly') => calculateCanadaPaycheck({ year: YEAR, province: 'quebec', frequency, mode: 'salary', salary });
const [B1, B2, B3] = Q.brackets;

function bracketTables() {
  const qcRows = []; let lo = 0;
  for (const [hi, r] of Q.brackets) { qcRows.push(tr([frPct(r, 2).replace(',00', ''), hi === Infinity ? `${dollars(lo)} et plus` : `${dollars(lo)} à ${dollars(hi)}`])); lo = hi; }
  const fRows = []; lo = 0;
  for (const [hi, r] of F.brackets) { fRows.push(tr([frPct(r, 1), hi === Infinity ? `${dollars(lo)} et plus` : `${dollars(lo)} à ${dollars(hi)}`])); lo = hi; }
  return `<section><h2>Tranches d’imposition ${YEAR}</h2>
<h3>Québec (Revenu Québec)</h3>${table(['Taux', 'Revenu imposable'], qcRows.join(''))}
<p class="note">Montant personnel de base : ${fr0(Q.bpa)} (crédit de 14 %). Déduction pour travailleur : ${frPct(Q.quebec.workerDeductionRate, 0)} du revenu de travail, jusqu’à ${fr0(Q.quebec.workerDeductionMax)}.</p>
<h3>Fédéral (Agence du revenu du Canada)</h3>${table(['Taux', 'Revenu imposable'], fRows.join(''))}
<p class="note">Les résidents du Québec bénéficient d’un abattement de ${frPct(F.quebecAbatement, 1)} de l’impôt fédéral de base. Montant personnel de base fédéral : ${fr0(F.bpa.max)}.</p></section>`;
}

function contributionSection() {
  return `<section><h2>Ce qui est retenu sur votre paie au Québec</h2>
<ul>
<li><b>Régime de rentes du Québec (RRQ) :</b> ${frPct(F.qpp.rate, 2)} du salaire entre ${fr0(F.qpp.exemption)} et ${fr0(F.qpp.ympe)}, plus une deuxième cotisation de ${frPct(F.qpp.rate2, 2)} entre ${fr0(F.qpp.ympe)} et ${fr0(F.qpp.yampe)}. Votre employeur verse le même montant.</li>
<li><b>Assurance-emploi (AE) :</b> ${frPct(F.ei.quebecRate, 2)} du salaire jusqu’à ${fr0(F.ei.maxInsurable)}. Le taux est plus bas qu’ailleurs au Canada (${frPct(F.ei.rate, 2)}) parce que le RQAP couvre les prestations parentales.</li>
<li><b>Régime québécois d’assurance parentale (RQAP) :</b> ${frPct(F.qpip.rate, 2)} du salaire jusqu’à ${fr0(F.qpip.maxInsurable)}.</li>
<li><b>Impôt fédéral et impôt du Québec :</b> deux déclarations de revenus distinctes, mais une seule retenue à la source sur votre paie.</li></ul>
<p class="note">Les cotisations cessent lorsque vous atteignez le maximum de l’année.</p></section>`;
}

const SAL_TABLE = (list) => table(['Salaire brut', 'Impôt fédéral', 'Impôt du Québec', 'RRQ, AE et RQAP', 'Net par année', 'Net aux deux semaines'], list.map((s) => {
  const r = pay(s), a = r.annual;
  return tr([`<a href="${QC.salary}${s}/">${fr0(s)}</a>`, fr0(a.federal), fr0(a.provincial), fr0(a.cpp + a.ei + a.qpip), `<b>${fr0(a.net)}</b>`, fr0(r.perCheck.net)]);
}).join(''));
const SAL_NOTE = `<p class="note">Année ${YEAR}, revenu d’emploi seulement, montants personnels de base, sans REER ni autre déduction. Cliquez sur un salaire pour le détail.</p>`;

const payFaq = () => {
  const r = pay(60000), a = r.annual;
  return [
    { q: 'Combien reste-t-il d’un salaire de 60 000 $ au Québec?', a: `En ${YEAR}, un salaire brut de 60 000 $ donne environ ${fr0(a.net)} net par année, soit ${fr0(r.perCheck.net)} aux deux semaines. Cela tient compte de ${fr0(a.federal)} d’impôt fédéral, ${fr0(a.provincial)} d’impôt du Québec, ${fr0(a.cpp)} de cotisation au RRQ, ${fr0(a.ei)} d’assurance-emploi et ${fr0(a.qpip)} de RQAP.` },
    { q: 'Pourquoi paie-t-on plus d’impôt au Québec qu’ailleurs au Canada?', a: `Le Québec offre des services comme les garderies à contribution réduite et finance son propre régime d’assurance parentale. Ses taux provinciaux sont plus élevés (de ${frPct(B1[1], 0)} à ${frPct(Q.brackets[3][1], 2)}), mais les résidents ont un abattement de ${frPct(F.quebecAbatement, 1)} sur l’impôt fédéral, ce qui compense en partie.` },
    { q: 'Quelle est la différence entre le RRQ et le RPC?', a: `Le Régime de rentes du Québec (RRQ) remplace le Régime de pensions du Canada (RPC) pour les travailleurs du Québec. Le taux de cotisation est un peu plus élevé (${frPct(F.qpp.rate, 2)} contre ${frPct(F.cpp.rate, 2)} en ${YEAR}), mais les prestations sont semblables.` },
    { q: 'Pourquoi mon talon de paie est-il un peu différent de ce calcul?', a: 'Votre employeur retient l’impôt selon les formules de Revenu Québec et de l’ARC et selon les montants déclarés sur vos formulaires TP-1015.3 et TD1. Les avantages imposables, les cotisations syndicales et les autres retenues changent aussi votre paie. Servez-vous de ce calcul comme d’une bonne estimation et vérifiez votre talon de paie pour les montants exacts.' },
  ];
};

const base = (extra) => ({ region: 'qc', group: 'qc', ...extra });

// ---------------- pages ----------------

function payHub() {
  const r = pay(60000);
  return base({
    path: QC.pay,
    title: `Calculateur salaire net Québec ${YEAR} – Salaire après impôt | CashFigure`,
    h1: 'Calculateur de salaire net au Québec',
    description: `Calculateur gratuit de salaire net au Québec pour ${YEAR}. Impôt fédéral, impôt du Québec, RRQ, assurance-emploi et RQAP inclus. 60 000 $ brut donnent environ ${fr0(r.perCheck.net)} net aux deux semaines.`,
    lead: 'Entrez votre salaire brut ou votre taux horaire pour connaître votre paie nette, avec les retenues propres au Québec : RRQ, RQAP, assurance-emploi et impôt du Québec.',
    calc: qcPayForm(),
    body: `<section><h2>Salaire net selon le salaire brut (${YEAR})</h2>${SAL_TABLE(QC_SAL)}${SAL_NOTE}</section>
${contributionSection()}
${bracketTables()}
${linkSection('Autres calculateurs pour le Québec', QC.pay)}
<p class="note">Cette page est aussi offerte en anglais : <a href="/ca/paycheck-calculator/quebec/" hreflang="en-CA" lang="en-CA">Quebec paycheck calculator</a>.</p>`,
    faq: payFaq(), crumbs: [['Québec', null]],
  });
}

function hourlyPage() {
  const rowsH = [CA_LABOR.quebec.minWage, 18, 20, 22, 25, 30, 35, 40].map((rate) => {
    const r = calculateCanadaPaycheck({ year: YEAR, province: 'quebec', frequency: 'weekly', mode: 'hourly', rate, hoursPerWeek: 40 });
    return tr([fr2(rate), fr0(r.annual.gross), `<b>${fr0(r.perCheck.net)}</b>`, fr0(r.annual.net)]);
  }).join('');
  const r20 = calculateCanadaPaycheck({ year: YEAR, province: 'quebec', frequency: 'weekly', mode: 'hourly', rate: 20, hoursPerWeek: 40 });
  return base({
    path: QC.hourly,
    title: `Calculateur salaire horaire Québec ${YEAR} – Taux horaire en salaire net | CashFigure`,
    h1: 'Calculateur de salaire horaire au Québec',
    description: `Calculez votre paie nette à partir de votre taux horaire au Québec en ${YEAR}. À 20 $ l’heure, 40 heures par semaine, il reste environ ${fr0(r20.perCheck.net)} net par semaine.`,
    lead: 'Entrez votre taux horaire et vos heures pour voir votre paie nette après impôt, RRQ, assurance-emploi et RQAP. Les heures supplémentaires sont payées à temps et demi.',
    calc: qcPayForm({ mode: 'hourly' }),
    body: `<section><h2>Paie nette selon le taux horaire (${YEAR})</h2>${table(['Taux horaire', 'Brut par année', 'Net par semaine', 'Net par année'], rowsH)}
<p class="note">Année ${YEAR}, 40 heures par semaine pendant 52 semaines, sans REER ni autre déduction. Le salaire minimum général au Québec est de ${fr2(CA_LABOR.quebec.minWage)} l’heure (source : CFIB, octobre 2026; à confirmer auprès de la CNESST).</p></section>
${contributionSection()}
${linkSection('Autres calculateurs pour le Québec', QC.hourly)}`,
    faq: [
      { q: 'Combien reste-t-il de 20 $ l’heure au Québec?', a: `À 20 $ l’heure et 40 heures par semaine, le brut est de ${fr0(r20.annual.gross)} par année. Il vous reste environ ${fr0(r20.perCheck.net)} par semaine, soit ${fr0(r20.annual.net)} par année, après impôt et cotisations en ${YEAR}.` },
      { q: 'Comment sont payées les heures supplémentaires au Québec?', a: 'Au Québec, les heures travaillées au-delà de 40 heures par semaine sont payées à temps et demi (1,5 fois le taux horaire habituel). Le calculateur applique cette règle.' },
    ],
    crumbs: [CRUMB, ['Salaire horaire', null]],
  });
}

function salaryHub() {
  return base({
    path: QC.salary,
    title: `Salaire net après impôt au Québec ${YEAR} – Tableau par salaire brut | CashFigure`,
    h1: 'Salaire net après impôt au Québec',
    description: `Combien reste-t-il après impôt au Québec en ${YEAR}? Tableau du salaire net pour des salaires bruts de 25 000 $ à 150 000 $, avec l’impôt fédéral, l’impôt du Québec, le RRQ, l’AE et le RQAP.`,
    lead: 'Choisissez un salaire brut pour voir combien il vous reste après impôt et cotisations au Québec.',
    calc: qcPayForm(),
    body: `<section><h2>Salaire net selon le salaire brut</h2>${SAL_TABLE(QC_SAL)}${SAL_NOTE}</section>
${linkSection('Autres calculateurs pour le Québec', QC.salary)}`,
    faq: payFaq().slice(0, 2), crumbs: [CRUMB, ['Salaire net après impôt', null]],
  });
}

function salaryPage(s) {
  const r = pay(s), a = r.annual, m = pay(s, 'monthly'), w = pay(s, 'weekly'), k = fr0(s), i = QC_SAL.indexOf(s);
  const hourly = s / 2080;
  return base({
    path: `${QC.salary}${s}/`,
    title: `${k} brut en net au Québec (${YEAR}) – Salaire après impôt | CashFigure`,
    h1: `${k} par année : salaire net au Québec`,
    description: `Un salaire brut de ${k} donne environ ${fr0(m.perCheck.net)} net par mois au Québec en ${YEAR}, soit ${fr0(a.net)} par année après impôt, RRQ, assurance-emploi et RQAP.`,
    lead: `Avec un salaire brut de ${k}, il vous reste ${fr0(a.net)} par année au Québec, soit ${fr0(m.perCheck.net)} par mois ou ${fr0(r.perCheck.net)} aux deux semaines.`,
    calc: qcPayForm({ salary: s }),
    body: `<section><h2>Détail du salaire de ${k}</h2>${table(['', 'Par année', 'Par mois', 'Aux deux semaines'], [
      tr(['Salaire brut', k, fr0(m.perCheck.gross), fr0(r.perCheck.gross)]),
      tr(['Impôt fédéral', fr0(a.federal), fr0(m.perCheck.federal), fr0(r.perCheck.federal)]),
      tr(['Impôt du Québec', fr0(a.provincial), fr0(m.perCheck.provincial), fr0(r.perCheck.provincial)]),
      tr(['RRQ', fr0(a.cpp), fr0(m.perCheck.cpp), fr0(r.perCheck.cpp)]),
      tr(['Assurance-emploi', fr0(a.ei), fr0(m.perCheck.ei), fr0(r.perCheck.ei)]),
      tr(['RQAP', fr0(a.qpip), fr0(m.perCheck.qpip), fr0(r.perCheck.qpip)]),
      tr(['<b>Salaire net</b>', `<b>${fr0(a.net)}</b>`, `<b>${fr0(m.perCheck.net)}</b>`, `<b>${fr0(r.perCheck.net)}</b>`]),
    ].join(''))}
<p class="note">Taux d’impôt moyen (fédéral + Québec) : ${frPct(r.effectiveRate)}. Taux marginal combiné : ${frPct(r.marginalCombined)}. Par semaine : ${fr0(w.perCheck.net)}. Équivalent à environ ${fr2(hourly)} l’heure (40 heures par semaine). Année ${YEAR}, sans REER ni autre déduction.</p></section>
<section><h2>Salaires voisins</h2><ul class="link-grid">${QC_SAL.slice(Math.max(0, i - 3), i + 4).filter((x) => x !== s).map((x) => `<li><a href="${QC.salary}${x}/">${fr0(x)} brut en net</a></li>`).join('')}<li><a href="${QC.salary}">Tous les salaires</a></li></ul></section>
${linkSection('Autres calculateurs pour le Québec', null)}`,
    faq: [{ q: `Combien reste-t-il de ${k} brut au Québec?`, a: `En ${YEAR}, il vous reste environ ${fr0(a.net)} par année (${fr0(m.perCheck.net)} par mois), après ${fr0(a.federal + a.provincial)} d’impôt et ${fr0(a.cpp + a.ei + a.qpip)} de cotisations au RRQ, à l’assurance-emploi et au RQAP.` }],
    crumbs: [CRUMB, ['Salaire net après impôt', QC.salary], [k, null]],
  });
}

function taxPage() {
  const sample = [30000, 40000, 50000, 60000, 80000, 100000, 150000].map((s) => { const r = pay(s, 'annual'), a = r.annual; return tr([fr0(s), fr0(a.federal), fr0(a.provincial), fr0(a.federal + a.provincial), frPct(r.effectiveRate)]); }).join('');
  const ex = pay(60000, 'annual').annual;
  return base({
    path: QC.tax,
    title: `Calculateur d’impôt Québec ${YEAR} – Impôt sur le revenu fédéral et provincial | CashFigure`,
    h1: 'Calculateur d’impôt sur le revenu du Québec',
    description: `Calculez votre impôt sur le revenu au Québec pour ${YEAR}: impôt fédéral (avec l’abattement du Québec) et impôt de Revenu Québec. Sur 60 000 $, l’impôt total est d’environ ${fr0(ex.federal + ex.provincial)}.`,
    lead: 'Entrez votre revenu d’emploi pour estimer votre impôt fédéral et votre impôt du Québec, votre taux moyen et votre taux marginal.',
    calc: qcTaxForm(),
    body: `<section><h2>Impôt selon le revenu d’emploi (${YEAR})</h2>${table(['Revenu brut', 'Impôt fédéral', 'Impôt du Québec', 'Impôt total', 'Taux moyen'], sample)}
<p class="note">Revenu d’emploi seulement, montants personnels de base, sans autres déductions ni crédits. Les cotisations au RRQ, à l’AE et au RQAP sont comptées séparément.</p></section>
${bracketTables()}
<section><h2>Comment l’impôt est calculé</h2><ol class="steps">
<li><b>Revenu imposable.</b> Votre revenu d’emploi moins la partie bonifiée de la cotisation au RRQ et votre cotisation au REER ou à un régime de retraite.</li>
<li><b>Impôt fédéral.</b> Calculé sur les tranches fédérales, moins les crédits (montant personnel de base, montant canadien pour emploi, cotisations au RRQ de base, à l’AE et au RQAP), puis réduit de l’abattement du Québec de ${frPct(F.quebecAbatement, 1)}.</li>
<li><b>Impôt du Québec.</b> Calculé sur les tranches de Revenu Québec après la déduction pour travailleur (${frPct(Q.quebec.workerDeductionRate, 0)} du revenu, maximum ${fr0(Q.quebec.workerDeductionMax)}), moins le crédit du montant personnel de base (${fr0(Q.bpa)}).</li></ol></section>
${linkSection('Autres calculateurs pour le Québec', QC.tax)}`,
    faq: [
      { q: 'Combien d’impôt paie-t-on sur 60 000 $ au Québec?', a: `En ${YEAR}, sur un revenu d’emploi de 60 000 $, l’impôt est d’environ ${fr0(ex.federal)} au fédéral et ${fr0(ex.provincial)} au Québec, soit ${fr0(ex.federal + ex.provincial)} au total.` },
      { q: 'Qu’est-ce que l’abattement du Québec?', a: `Comme le Québec perçoit son propre impôt et administre ses programmes, les résidents du Québec voient leur impôt fédéral de base réduit de ${frPct(F.quebecAbatement, 1)}.` },
      { q: 'Dois-je faire deux déclarations de revenus?', a: 'Oui. Les résidents du Québec produisent une déclaration fédérale auprès de l’Agence du revenu du Canada et une déclaration du Québec auprès de Revenu Québec, chacune avec sa date limite.' },
    ],
    crumbs: [CRUMB, ['Impôt sur le revenu', null]],
  });
}

function mortgagePage() {
  const ex = canadaMortgage({ province: 'quebec', price: 500000, downPct: 20, ratePct: QC_RATE });
  const prices = [250000, 350000, 450000, 550000, 700000, 900000];
  const payRows = prices.map((price) => {
    const minPct = Math.ceil((minimumDown(price) / price) * 1000) / 10;
    const a = canadaMortgage({ province: 'quebec', price, downPct: 20, ratePct: QC_RATE });
    const b = canadaMortgage({ province: 'quebec', price, downPct: minPct, ratePct: QC_RATE });
    return tr([fr0(price), fr0(a.payment), `${frNum(minPct, 1)} % (${fr0(b.down)})`, fr0(b.premium), fr0(b.payment)]);
  }).join('');
  return base({
    path: QC.mortgage,
    title: `Calculateur hypothécaire Québec ${YEAR} – Paiement, SCHL et taxe de bienvenue | CashFigure`,
    h1: 'Calculateur hypothécaire au Québec',
    description: `Calculateur hypothécaire gratuit pour le Québec : paiement mensuel, prime d’assurance SCHL, taxe de bienvenue et argent nécessaire à la signature. Sur 500 000 $ avec 20 % de mise de fonds, le paiement est d’environ ${fr0(ex.payment)} par mois.`,
    lead: 'Entrez le prix, la mise de fonds et le taux pour voir votre paiement hypothécaire et les frais à prévoir à la signature, dont les droits de mutation.',
    calc: qcMortgageForm(),
    body: `<section><h2>Paiement hypothécaire selon le prix</h2>${table(['Prix', 'Paiement mensuel (20 % de mise de fonds)', 'Mise de fonds minimale', 'Prime SCHL', 'Paiement mensuel (mise de fonds minimale)'], payRows)}
<p class="note">Taux de ${frPct(QC_RATE, 2, true)}, amortissement de 25 ans, paiements mensuels. Le taux est le plus bas taux fixe de 5 ans affiché sur Ratehub.ca le 12 décembre 2026 : le vôtre peut différer.</p></section>
<section><h2>Les règles à connaître</h2><ul>
<li><b>Mise de fonds minimale :</b> 5 % sur la première tranche de 500 000 $ et 10 % sur le reste. À partir de 1,5 million de dollars, il faut au moins 20 %.</li>
<li><b>Assurance prêt hypothécaire :</b> obligatoire si la mise de fonds est inférieure à 20 %. La prime (SCHL, Sagen ou Canada Guaranty) s’ajoute au prêt, mais la TVQ de 9 % sur la prime se paie comptant à la signature.</li>
<li><b>Intérêt composé semestriellement :</b> au Canada, les taux hypothécaires fixes sont composés deux fois par année, ce que ce calculateur prend en compte.</li>
<li><b>Taxe de bienvenue :</b> les droits de mutation sont dus à la municipalité. Utilisez le <a href="${QC.welcome}">calculateur de taxe de bienvenue</a> pour le détail.</li></ul></section>
${linkSection('Autres calculateurs pour le Québec', QC.mortgage)}`,
    faq: [
      { q: 'Combien de mise de fonds faut-il pour acheter une maison au Québec?', a: 'Au moins 5 % du prix sur les premiers 500 000 $ et 10 % sur la partie au-delà de ce montant. Avec moins de 20 %, vous devez payer une assurance prêt hypothécaire.' },
      { q: 'Y a-t-il un remboursement de taxe de bienvenue pour un premier achat au Québec?', a: 'Non. Contrairement à l’Ontario ou à la Colombie-Britannique, le Québec n’offre pas d’exemption des droits de mutation pour les premiers acheteurs.' },
    ],
    crumbs: [CRUMB, ['Calculateur hypothécaire', null]],
  });
}

function welcomePage() {
  const sample = [200000, 300000, 400000, 500000, 700000, 1000000].map((p) => { const t = landTransferTax({ province: 'quebec', price: p }); return tr([fr0(p), fr0(t.total), frPct(t.total / p, 2)]); }).join('');
  const t4 = landTransferTax({ province: 'quebec', price: 400000 });
  const br = TRANSFER_TAX.quebec.brackets;
  return base({
    path: QC.welcome,
    title: `Calculateur taxe de bienvenue Québec ${YEAR} – Droits de mutation | CashFigure`,
    h1: 'Calculateur de taxe de bienvenue (droits de mutation)',
    description: `Calculez la taxe de bienvenue au Québec en ${YEAR}. Sur une maison de 400 000 $, les droits de mutation de base sont de ${fr0(t4.total)}. Barème de 0,5 %, 1 % et 1,5 %.`,
    lead: 'Entrez le prix d’achat pour estimer les droits de mutation, communément appelés « taxe de bienvenue », que vous devrez payer à la municipalité.',
    calc: qcWelcomeForm(),
    body: `<section><h2>Taxe de bienvenue selon le prix</h2>${table(['Prix d’achat', 'Droits de mutation', 'Part du prix'], sample)}
<p class="note">Barème de base de la loi pour ${YEAR}, avant les tranches supplémentaires de certaines villes.</p></section>
<section><h2>Comment elle est calculée</h2><ul>
<li>${frPct(br[0][1], 1)} sur la tranche jusqu’à ${fr0(br[0][0])}.</li>
<li>${frPct(br[1][1], 0)} sur la tranche de ${fr0(br[0][0])} à ${fr0(br[1][0])}.</li>
<li>${frPct(br[2][1], 1)} sur le reste.</li></ul>
<p>Les montants des tranches sont indexés chaque année. La base de calcul est le plus élevé de trois montants : le prix payé, la contrepartie indiquée à l’acte et la valeur inscrite au rôle d’évaluation. Montréal, Québec et d’autres villes ont adopté des tranches supérieures (jusqu’à 3 % sur la partie la plus élevée du prix) : leurs seuils et leurs taux ne sont pas modélisés ici, alors confirmez le montant auprès de votre notaire ou de votre municipalité.</p>
<p>Il n’existe pas d’exemption pour les premiers acheteurs au Québec. La taxe se paie dans les 30 jours suivant la réception du compte de taxe envoyé par la municipalité, et non à la signature chez le notaire.</p></section>
${linkSection('Autres calculateurs pour le Québec', QC.welcome)}`,
    faq: [
      { q: 'Qui paie la taxe de bienvenue?', a: 'L’acheteur. Elle est payable à la municipalité après la vente, sur réception du compte de taxe.' },
      { q: 'Combien coûte la taxe de bienvenue sur 400 000 $?', a: `Avec le barème de base, ${fr0(t4.total)} en ${YEAR}. Elle peut être plus élevée à Montréal et dans d’autres villes qui ont des tranches supplémentaires.` },
    ],
    crumbs: [CRUMB, ['Taxe de bienvenue', null]],
  });
}

function carPage() {
  const ex = carLoan({ price: 40000, deposit: 5000, tradeIn: 0, taxPct: QC_SALES_PCT, fees: 1000, ratePct: 7, months: 72 });
  const sample = [20000, 30000, 40000, 50000, 60000].map((p) => {
    const a = carLoan({ price: p, deposit: Math.round(p * 0.1), taxPct: QC_SALES_PCT, fees: 1000, ratePct: 7, months: 72 });
    const b = carLoan({ price: p, deposit: Math.round(p * 0.1), taxPct: QC_SALES_PCT, fees: 1000, ratePct: 7, months: 60 });
    return tr([fr0(p), fr0(p * 0.1), fr2(a.payment), fr2(b.payment), fr0(a.totalInterest)]);
  }).join('');
  return base({
    path: QC.car,
    title: `Calculateur prêt auto Québec ${YEAR} – Paiement mensuel avec TPS et TVQ | CashFigure`,
    h1: 'Calculateur de prêt auto au Québec',
    description: `Calculez le paiement mensuel d’un prêt auto au Québec avec la TPS et la TVQ (14,975 %). Une voiture de 40 000 $ avec 5 000 $ de mise de fonds, à 7 % sur 72 mois : environ ${fr0(ex.payment)} par mois.`,
    lead: 'Entrez le prix, la mise de fonds, le taux et la durée. Le calculateur ajoute la TPS et la TVQ sur le prix, déduction faite de la valeur de l’échange.',
    calc: qcCarForm(),
    body: `<section><h2>Paiement mensuel selon le prix du véhicule</h2>${table(['Prix', 'Mise de fonds (10 %)', 'Paiement sur 72 mois', 'Paiement sur 60 mois', 'Intérêts sur 72 mois'], sample)}
<p class="note">Taux de 7 %, frais de 1 000 $, TPS et TVQ de 14,975 % incluses. Le taux de votre prêteur peut être très différent.</p></section>
<section><h2>Prêt auto au Québec : ce qu’il faut savoir</h2><ul>
<li><b>Taxes :</b> la TPS (5 %) et la TVQ (9,975 %) s’appliquent au prix du véhicule neuf ou d’occasion acheté chez un commerçant. Si vous échangez votre ancien véhicule, les taxes se calculent sur le prix moins la valeur de l’échange.</li>
<li><b>Durée :</b> une durée plus longue réduit le paiement mensuel, mais vous paierez plus d’intérêts et le prêt peut dépasser la valeur du véhicule.</li>
<li><b>Véhicule d’occasion d’un particulier :</b> la TVQ est alors payée à la SAAQ au moment de l’immatriculation, selon des règles différentes.</li></ul></section>
${linkSection('Autres calculateurs pour le Québec', QC.car)}`,
    faq: [
      { q: 'Quel taux de taxe s’applique à l’achat d’une auto au Québec?', a: 'La TPS de 5 % et la TVQ de 9,975 %, soit 14,975 % au total, calculées toutes les deux sur le prix avant taxes.' },
      { q: 'Comment réduire mon paiement mensuel?', a: 'Augmentez votre mise de fonds, choisissez une durée plus longue ou négociez un meilleur taux. Comparez toujours le coût total : une durée plus longue coûte plus cher en intérêts.' },
    ],
    crumbs: [CRUMB, ['Prêt auto', null]],
  });
}

function compoundPage() {
  const c = compound({ principal: 10000, monthly: 500, ratePct: 6, years: 20, compounding: 12 });
  const sample = [5, 10, 20, 30].map((y) => { const x = compound({ principal: 10000, monthly: 500, ratePct: 6, years: y, compounding: 12 }); return tr([`${y} ans`, fr0(x.contributed), fr0(x.interest), `<b>${fr0(x.balance)}</b>`]); }).join('');
  return base({
    path: QC.compound,
    title: `Calculateur d’intérêts composés ${YEAR} – Épargne et placements au Québec | CashFigure`,
    h1: 'Calculateur d’intérêts composés',
    description: `Calculez la croissance de votre épargne avec les intérêts composés. 10 000 $ au départ et 500 $ par mois à 6 % pendant 20 ans donnent environ ${fr0(c.balance)}.`,
    lead: 'Entrez votre montant de départ, vos cotisations mensuelles, le rendement et la durée pour voir combien vaudra votre épargne.',
    calc: qcCompoundForm(),
    body: `<section><h2>Exemple : 10 000 $ au départ et 500 $ par mois à 6 %</h2>${table(['Durée', 'Total versé', 'Intérêts gagnés', 'Valeur finale'], sample)}</section>
<section><h2>Où faire fructifier son argent au Québec</h2><p>Au Canada, les placements peuvent croître à l’abri de l’impôt dans un CELI (compte d’épargne libre d’impôt) ou, avec une déduction à la cotisation, dans un REER. Les intérêts gagnés dans un compte ordinaire s’ajoutent à votre revenu imposable. Un CELI et un REER sont deux outils complémentaires : le premier ne donne pas de déduction, mais les retraits sont libres d’impôt; le second réduit votre impôt maintenant, mais les retraits sont imposés.</p></section>
${linkSection('Autres calculateurs pour le Québec', QC.compound)}`,
    faq: [{ q: 'Qu’est-ce que l’intérêt composé?', a: 'C’est l’intérêt calculé non seulement sur votre capital, mais aussi sur les intérêts déjà gagnés. Plus la durée est longue, plus l’effet est grand.' }],
    crumbs: [CRUMB, ['Intérêts composés', null]],
  });
}

function salesPage() {
  const r = addRemoveTax(100, QC_SALES_PCT);
  const sample = [10, 25, 50, 100, 250, 500, 1000, 5000].map((v) => { const x = addRemoveTax(v, QC_SALES_PCT); return tr([fr2(v), fr2(x.net * 0.05), fr2(x.net * 0.09975), `<b>${fr2(x.gross)}</b>`]); }).join('');
  return base({
    path: QC.sales,
    title: `Calculateur TPS et TVQ Québec – Taxes de vente de 14,975 % | CashFigure`,
    h1: 'Calculateur de TPS et de TVQ',
    description: `Ajoutez ou retirez la TPS (5 %) et la TVQ (9,975 %) d’un montant au Québec. Un prix de 100 $ avant taxes devient ${fr2(r.gross)} taxes incluses.`,
    lead: 'Entrez un montant avant taxes pour ajouter la TPS et la TVQ, ou un montant taxes incluses pour les retirer.',
    calc: qcSalesForm(),
    body: `<section><h2>Prix avec taxes</h2>${table(['Prix avant taxes', 'TPS (5 %)', 'TVQ (9,975 %)', 'Prix taxes incluses'], sample)}</section>
<section><h2>Comment fonctionnent les taxes de vente au Québec</h2><p>Au Québec, la TPS (taxe sur les produits et services, fédérale) est de 5 % et la TVQ (taxe de vente du Québec) est de 9,975 %. Depuis 2013, la TVQ se calcule sur le prix avant taxes, et non sur le prix incluant la TPS : le taux combiné est donc de 14,975 %. Plusieurs produits sont détaxés (épicerie de base, médicaments sur ordonnance) ou exonérés (certains services de santé et d’éducation).</p></section>
${linkSection('Autres calculateurs pour le Québec', QC.sales)}`,
    faq: [
      { q: 'Comment retirer la TPS et la TVQ d’un prix?', a: 'Divisez le prix taxes incluses par 1,14975. Par exemple, 114,98 $ taxes incluses correspond à 100 $ avant taxes.' },
      { q: 'La TVQ est-elle calculée sur la TPS?', a: 'Non. Depuis 2013, les deux taxes se calculent sur le prix avant taxes.' },
    ],
    crumbs: [CRUMB, ['TPS et TVQ', null]],
  });
}

export function buildQuebecPages() {
  return [payHub(), salaryHub(), ...QC_SAL.map(salaryPage), hourlyPage(), taxPage(), mortgagePage(), welcomePage(), carPage(), compoundPage(), salesPage()];
}

export function quebecMethodology() {
  return `<section id="quebec"><h2>Quebec (French pages)</h2><ul>
<li><b>Sources:</b> Revenu Québec (principal changes for ${YEAR}: tax brackets, basic personal amount, deduction for workers, QPP and QPIP rates) and CRA T4127 (federal brackets, EI premiums, Quebec abatement). The French pages under /qc/ use exactly the same calculation engine and figures as the English Quebec pages.</li>
<li><b>Treatment of contributions:</b> the enhanced QPP contribution is deducted from income; base QPP, EI and QPIP premiums earn a 14% federal credit and no separate Quebec credit (they are already part of the Quebec basic amount credit).</li>
<li><b>Welcome tax:</b> uses the base provincial schedule of transfer duties. Higher municipal brackets (Montréal, Québec and others) are not modelled.</li>
<li><b>Car loans and sales tax:</b> GST 5% and QST 9.975%, both on the price before tax.</li></ul></section>`;
}
