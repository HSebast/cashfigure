// Static site generator for cashfigure.com. Zero dependencies: `node build.mjs` writes everything to ./dist
import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages, YEAR_LABEL } from './src/content/pages.js';
import { legalPages } from './src/content/legal.js';
import { defaultYear } from './src/engine.js';
import { FEDERAL, YEARS } from './src/data/federal.js';
import { STATE_LIST } from './src/data/states.js';
import { buildCanadaPages, canadaMethodology, CA_BASE, CA_HOURLY } from './src/content/canada.js';
import { buildUsSalaryPages, buildCaSalaryPages, US_SALARY, CA_SALARY } from './src/content/salary-after-tax.js';
import { PROVINCE_LIST } from './src/data/canada.js';
import { caDefaultYear } from './src/canada.js';
import { buildCanadaLaborPages, CA_OVERTIME } from './src/content/canada-labor.js';
import { CA_LABOR_SOURCE } from './src/data/canada-labor.js';
import { buildCanadaMortgagePages, canadaMortgageMethodology, CA_MORTGAGE_BASE } from './src/content/canada-mortgage.js';
import { buildAustraliaPages, australiaMethodology, AU_PAY, AU_HOURLY, AU_SALARY, AU_DUTY, AU_MORTGAGE_BASE } from './src/content/australia.js';
import { AU_STATE_LIST, AU_TAX, AU_YEAR } from './src/data/australia.js';
import { buildUkPages, ukMethodology, UK_PAY, UK_HOURLY, UK_SALARY, UK_STAMP, UK_MORTGAGE_BASE } from './src/content/uk.js';
import { buildHourlyRatePages, buildScotlandSalaryPages } from './src/content/hourly-after-tax.js';
import { buildChilePages, chileMethodology, CLP, CL_LINKS } from './src/content/chile.js';
import { buildColombiaPages, colombiaMethodology, COP, CO_LINKS } from './src/content/colombia.js';
import { buildPeruPages, peruMethodology, PEP, PE_LINKS } from './src/content/peru.js';
import { buildSpainSalaryPages, buildMonthlySalaryPages } from './src/content/sueldos.js';
import { INVEST_LINKS } from './src/content/invest.js';
import { buildIntlPages, CA_SALES, CA_CAR, CA_RRSP, CA_TFSA, AU_GST, AU_CAR, AU_SUPER_PATH, UK_VAT, UK_CAR, UK_PENSION_PATH, UK_REDUNDANCY_PATH, CA_COMPOUND, AU_COMPOUND, UK_COMPOUND, CA_CGT, AU_CGT, UK_CGT_PATH, UK_DIV, UK_SE } from './src/content/intl.js';
import { buildIrelandPages, irelandMethodology, IE_PAY, IE_HOURLY, IE_SALARY, IE_MORTGAGE_PATH, IE_VAT, IE_CAR, IE_COMPOUND, IE_LINKS } from './src/content/ireland.js';
import { IE_TAX, IE_YEAR } from './src/data/ireland.js';
import { buildNzPages, nzMethodology, NZ_PAY, NZ_HOURLY, NZ_SALARY, NZ_GST_PATH, NZ_KIWISAVER, NZ_MORTGAGE_PATH, NZ_CAR, NZ_COMPOUND, NZ_LINKS } from './src/content/nz.js';
import { NZ_TAX, NZ_YEAR } from './src/data/nz.js';
import { buildQuebecPages, quebecMethodology, QC, QC_LINKS } from './src/content/quebec.js';
import { buildNorwayPages, norwayMethodology, NO, NO_LINKS } from './src/content/norway.js';
import { buildEmergingPages, emergingMethodology, EM_REGIONS, EP } from './src/content/emerging.js';
import { buildPhAePages, phAeMethodology, XP } from './src/content/ph-ae.js';
import { buildGermanyPages, germanyMethodology, GEP } from './src/content/germany.js';
import { buildSwitzerlandPages, switzerlandMethodology, CHP } from './src/content/switzerland.js';
import { buildHkPages, hkMethodology, HP, HK_LINKS } from './src/content/hk.js';
import { buildDenmarkPages, denmarkMethodology, DKP, DK_LINKS } from './src/content/denmark.js';
import { buildSpainPages, spainMethodology, ESP, ES_LINKS } from './src/content/spain.js';
import { buildMexicoPages, mexicoMethodology, MXP, MX_LINKS } from './src/content/mexico.js';
import { buildToolPages, TOOL_LINKS, P as TP } from './src/content/tools.js';
import { buildBizPages, BIZ_LINKS } from './src/content/biz.js';
import { buildUsTaxPages, UT_LINKS } from './src/content/ustax.js';
import { buildGapPages, GAP_LINKS, GP } from './src/content/gaps.js';
import { buildOceaniaPages, OCEANIA_LINKS } from './src/content/oceania.js';
import { buildAsiaPages, AP } from './src/content/asia.js';
import { buildCategoryPages, popularPages, CATEGORIES, catPath } from './src/content/categories.js';
import { CONTACT_EMAIL } from './src/content/legal.js';
import { buildLifePages, BUDGET_LINKS, RETIRE_LINKS, FX_LINKS } from './src/content/life.js';
import { buildLocalPages, LP } from './src/content/local.js';
import { renderPanel } from './src/panel.js';
import { loadStats, today as statsToday } from './scripts/stats.mjs';
import { UK_NATION_LIST, UK_TAX, UK_YEAR, PROPERTY_TAX } from './src/data/uk.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const SITE = { name: 'CashFigure', url: 'https://cashfigure.com', tagline: 'Free paycheck, tax and financial calculators' };
const BUILD_DATE = new Date();
const HUMAN_DATE_FR = BUILD_DATE.toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE_ES = BUILD_DATE.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE_CL = BUILD_DATE.toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE_MX = BUILD_DATE.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE_DA = BUILD_DATE.toLocaleDateString('da-DK', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE_NB = BUILD_DATE.toLocaleDateString('nb-NO', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const HUMAN_DATE = BUILD_DATE.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const YEAR = defaultYear(BUILD_DATE);
const CA_YEAR = caDefaultYear(BUILD_DATE);
// Optional: Cloudflare Web Analytics token (if not using the one-click option in Cloudflare Pages).
const CF_BEACON = process.env.CF_BEACON_TOKEN || '';
// Optional: Google Search Console HTML-tag verification code.
const GSC = process.env.GSC_VERIFICATION || '';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Pages kept out of Google (data/noindex.txt) and pages merged into another one (data/merged.txt).
const pathLines = (file) => readFileSync(join(ROOT, file), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('/'));
const NOINDEX = new Set(pathLines('data/noindex.txt'));
const MERGED = new Map(pathLines('data/merged.txt').map((l) => l.split(/\s+/)));

// Links to a merged page: list items go away (the page that replaces it is already in the same menus),
// other links point to the new page, or become plain text on that page itself.
function relink(path, page) {
  return page
    .replace(/<li><a href="([^"]+)"[^>]*>(?:(?!<\/li>).)*<\/li>/gs, (m, h) => (MERGED.has(h) ? '' : m))
    .replace(/<a href="([^"]+)"([^>]*)>(.*?)<\/a>/gs, (m, h, attrs, text) => (!MERGED.has(h) ? m : MERGED.get(h) === path ? text : `<a href="${MERGED.get(h)}"${attrs}>${text}</a>`))
    .replace(/<section[^>]*><h2>[^<]*<\/h2><ul[^>]*><\/ul><\/section>/g, '');
}

function write(path, content) {
  if (MERGED.has(path)) return;
  if (path.endsWith('/')) content = relink(path, content);
  const file = join(OUT, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const NAV = [
  ['Paycheck', '/paycheck-calculator/'],
  ['Hourly', '/hourly-paycheck-calculator/'],
  ['Overtime', '/overtime-calculator/'],
  ['1099', '/self-employment-tax-calculator/'],
  ['Bonus', '/bonus-tax-calculator/'],
  ['Mortgage', '/mortgage-calculator/'],
  ['Investing', '/investment-calculator/'],
  ['Federal tax', '/federal-income-tax-calculator/'],
];
const NAV_CA = [
  ['Canada paycheck', CA_BASE],
  ['Hourly', CA_HOURLY],
  ['Overtime', CA_OVERTIME],
  ['Mortgage', CA_MORTGAGE_BASE],
  ['Ontario', `${CA_BASE}ontario/`],
  ['Quebec', `${CA_BASE}quebec/`],
  ['U.S. calculators', '/'],
];
const NAV_AU = [
  ['Australia pay', AU_PAY],
  ['Hourly', AU_HOURLY],
  ['Salary after tax', AU_SALARY],
  ['Stamp duty', AU_DUTY],
  ['Mortgage', AU_MORTGAGE_BASE],
  ['U.S. calculators', '/'],
];
// Country hubs: highlighted in the menu only on the hub itself, since other menu items live under them.
const NAV_UK = [
  ['UK take-home pay', UK_PAY],
  ['Hourly', UK_HOURLY],
  ['Salary after tax', UK_SALARY],
  ['Stamp Duty', UK_STAMP],
  ['Mortgage', UK_MORTGAGE_BASE],
  ['U.S. calculators', '/'],
];
const NAV_IE = [
  ['Ireland take-home pay', IE_PAY],
  ['Hourly', IE_HOURLY],
  ['Salary after tax', IE_SALARY],
  ['Mortgage', IE_MORTGAGE_PATH],
  ['VAT', IE_VAT],
  ['U.S. calculators', '/'],
];
const NAV_NZ = [
  ['NZ take-home pay', NZ_PAY],
  ['Salary after tax', NZ_SALARY],
  ['GST', NZ_GST_PATH],
  ['KiwiSaver', NZ_KIWISAVER],
  ['Mortgage', NZ_MORTGAGE_PATH],
  ['U.S. calculators', '/'],
];
const NAV_QC = [
  ['Salaire net', QC.pay],
  ['Impôt du Québec', QC.tax],
  ['Hypothèque', QC.mortgage],
  ['Taxe de bienvenue', QC.welcome],
  ['TPS et TVQ', QC.sales],
  ['Calculatrices (en anglais)', '/'],
];
const NAV_NO = [
  ['Lønnskalkulator', NO.pay],
  ['Skattekalkulator', NO.tax],
  ['Boliglån', NO.mortgage],
  ['Låneevne', NO.afford],
  ['Feriepenger', NO.holiday],
  ['Kalkulatorer (på engelsk)', '/'],
];
const NAV_DK = [
  ['Lønberegner', DKP.pay],
  ['Skatteberegner', DKP.tax],
  ['Boliglån', DKP.mortgage],
  ['Feriepenge', DKP.holiday],
  ['Moms', DKP.vat],
  ['Beregnere (på engelsk)', '/'],
];
const NAV_ES = [
  ['Sueldo neto', ESP.pay],
  ['IRPF', ESP.irpf],
  ['Autónomos', ESP.selfEmployed],
  ['Hipoteca', ESP.mortgage],
  ['Finiquito', ESP.settlement],
  ['Calculadoras (en inglés)', '/'],
];
const NAV_CL = [
  ['Sueldo líquido', CLP.pay],
  ['Impuesto único', CLP.tax],
  ['Gratificación', CLP.bonus],
  ['Finiquito', CLP.settlement],
  ['Horas extras', CLP.overtime],
];
const NAV_CO = [
  ['Salario neto', COP.pay],
  ['Retención', COP.tax],
  ['Liquidación', COP.settlement],
  ['Prima', COP.prima],
  ['Horas extras', COP.overtime],
];
const NAV_PE = [
  ['Sueldo neto', PEP.pay],
  ['Quinta categoría', PEP.tax],
  ['Gratificación', PEP.bonus],
  ['CTS', PEP.cts],
  ['Liquidación', PEP.settlement],
];
const NAV_MX = [
  ['Sueldo neto', MXP.pay],
  ['ISR', MXP.isr],
  ['Aguinaldo', MXP.aguinaldo],
  ['Finiquito', MXP.finiquito],
  ['Liquidación', MXP.liquidacion],
  ['Calculadoras (en inglés)', '/'],
];
// Pages in another language: the strings the shared layout needs (menu, crumbs, FAQ heading, footer).
const LOCALE = {
  qc: { lang: 'fr-CA', og: 'fr_CA', cur: 'CAD', nav: NAV_QC, links: QC_LINKS, country: 'Pays', calcs: 'Calculateurs', choose: 'Choisissez votre pays', local: 'Calculateurs du Québec', all: 'Tous les calculateurs (en anglais)',
    search: 'Rechercher un calculateur', home: 'Accueil', crumb: 'Chemin de navigation', faq: 'Questions fréquentes', others: 'Autres pays (en anglais)', subject: 'Demande%20de%20calculateur', suggest: 'Proposer un calculateur',
    about: 'À propos (en anglais)', contact: 'Nous joindre (en anglais)', method: 'Méthode et sources (en anglais)', privacy: 'Confidentialité (en anglais)', anchor: 'quebec',
    free: 'Gratuit, sans inscription. Tous les calculs se font dans votre navigateur : les chiffres que vous entrez ne quittent jamais votre appareil.',
    rights: 'Les résultats sont des estimations à titre informatif et ne constituent pas un conseil fiscal, juridique ou financier.' },
  no: { lang: 'nb-NO', og: 'nb_NO', cur: 'NOK', nav: NAV_NO, links: NO_LINKS, country: 'Land', calcs: 'Kalkulatorer', choose: 'Velg land', local: 'Kalkulatorer for Norge', all: 'Alle kalkulatorer (på engelsk)',
    search: 'Søk etter kalkulator', home: 'Forside', crumb: 'Brødsmulesti', faq: 'Ofte stilte spørsmål', others: 'Andre land (på engelsk)', subject: 'Forslag%20til%20kalkulator', suggest: 'Foreslå en kalkulator',
    about: 'Om oss (på engelsk)', contact: 'Kontakt (på engelsk)', method: 'Metode og kilder (på engelsk)', privacy: 'Personvern (på engelsk)', anchor: 'norway',
    free: 'Gratis, uten registrering. Alle beregninger skjer i nettleseren din, så tallene du skriver inn forlater aldri enheten din.',
    rights: 'Resultatene er anslag til informasjon og er ikke skatte-, juridisk eller økonomisk rådgivning.' },
  dk: { lang: 'da-DK', og: 'da_DK', cur: 'DKK', nav: NAV_DK, links: DK_LINKS, country: 'Land', calcs: 'Beregnere', choose: 'Vælg land', local: 'Beregnere for Danmark', all: 'Alle beregnere (på engelsk)',
    search: 'Søg efter beregner', home: 'Forside', crumb: 'Brødkrummesti', faq: 'Ofte stillede spørgsmål', others: 'Andre lande (på engelsk)', subject: 'Forslag%20til%20beregner', suggest: 'Foreslå en beregner',
    about: 'Om os (på engelsk)', contact: 'Kontakt (på engelsk)', method: 'Metode og kilder (på engelsk)', privacy: 'Privatlivspolitik (på engelsk)', anchor: 'denmark',
    free: 'Gratis og uden tilmelding. Alle beregninger sker i din browser, så de tal, du skriver, forlader aldrig din enhed.',
    rights: 'Resultaterne er skøn til orientering og er ikke skattemæssig, juridisk eller økonomisk rådgivning.' },
  es: { lang: 'es-ES', og: 'es_ES', cur: 'EUR', nav: NAV_ES, links: ES_LINKS, country: 'País', calcs: 'Calculadoras', choose: 'Elige tu país', local: 'Calculadoras de España', all: 'Todas las calculadoras (en inglés)',
    search: 'Buscar calculadora', home: 'Inicio', crumb: 'Ruta de navegación', faq: 'Preguntas frecuentes', others: 'Otros países (en inglés)', subject: 'Sugerencia%20de%20calculadora', suggest: 'Sugerir una calculadora',
    about: 'Quiénes somos (en inglés)', contact: 'Contacto (en inglés)', method: 'Método y fuentes (en inglés)', privacy: 'Privacidad (en inglés)', anchor: 'spain',
    free: 'Gratis y sin registro. Todos los cálculos se hacen en tu navegador: los datos que escribes no salen de tu dispositivo.',
    rights: 'Los resultados son estimaciones orientativas y no constituyen asesoramiento fiscal, legal ni financiero.' },
  mx: { lang: 'es-MX', og: 'es_MX', cur: 'MXN', nav: NAV_MX, links: MX_LINKS, country: 'País', calcs: 'Calculadoras', choose: 'Elige tu país', local: 'Calculadoras de México', all: 'Todas las calculadoras (en inglés)',
    search: 'Buscar calculadora', home: 'Inicio', crumb: 'Ruta de navegación', faq: 'Preguntas frecuentes', others: 'Otros países (en inglés)', subject: 'Sugerencia%20de%20calculadora', suggest: 'Sugerir una calculadora',
    about: 'Quiénes somos (en inglés)', contact: 'Contacto (en inglés)', method: 'Método y fuentes (en inglés)', privacy: 'Privacidad (en inglés)', anchor: 'mexico',
    free: 'Gratis y sin registro. Todos los cálculos se hacen en tu navegador: los datos que escribes no salen de tu dispositivo.',
    rights: 'Los resultados son estimaciones y no son asesoría fiscal, legal ni financiera.' },
  cl: { lang: 'es-CL', og: 'es_CL', cur: 'CLP', nav: NAV_CL, links: CL_LINKS, country: 'País', calcs: 'Calculadoras', choose: 'Elige tu país', local: 'Calculadoras de Chile', all: 'Todas las calculadoras (en inglés)',
    search: 'Buscar calculadora', home: 'Inicio', crumb: 'Ruta de navegación', faq: 'Preguntas frecuentes', others: 'Otros países (en inglés)', subject: 'Sugerencia%20de%20calculadora', suggest: 'Sugerir una calculadora',
    about: 'Quiénes somos (en inglés)', contact: 'Contacto (en inglés)', method: 'Método y fuentes (en inglés)', privacy: 'Privacidad (en inglés)', anchor: 'chile',
    free: 'Gratis y sin registro. Todos los cálculos se hacen en tu navegador: los datos que escribes no salen de tu dispositivo.',
    rights: 'Los resultados son estimaciones y no son asesoría fiscal, legal ni financiera.' },
  pe: { lang: 'es-PE', og: 'es_PE', cur: 'PEN', nav: NAV_PE, links: PE_LINKS, country: 'País', calcs: 'Calculadoras', choose: 'Elige tu país', local: 'Calculadoras de Perú', all: 'Todas las calculadoras (en inglés)',
    search: 'Buscar calculadora', home: 'Inicio', crumb: 'Ruta de navegación', faq: 'Preguntas frecuentes', others: 'Otros países (en inglés)', subject: 'Sugerencia%20de%20calculadora', suggest: 'Sugerir una calculadora',
    about: 'Quiénes somos (en inglés)', contact: 'Contacto (en inglés)', method: 'Método y fuentes (en inglés)', privacy: 'Privacidad (en inglés)', anchor: 'peru',
    free: 'Gratis y sin registro. Todos los cálculos se hacen en tu navegador: los datos que escribes no salen de tu dispositivo.',
    rights: 'Los resultados son estimaciones y no son asesoría fiscal, legal ni financiera.' },
  co: { lang: 'es-CO', og: 'es_CO', cur: 'COP', nav: NAV_CO, links: CO_LINKS, country: 'País', calcs: 'Calculadoras', choose: 'Elige tu país', local: 'Calculadoras de Colombia', all: 'Todas las calculadoras (en inglés)',
    search: 'Buscar calculadora', home: 'Inicio', crumb: 'Ruta de navegación', faq: 'Preguntas frecuentes', others: 'Otros países (en inglés)', subject: 'Sugerencia%20de%20calculadora', suggest: 'Sugerir una calculadora',
    about: 'Quiénes somos (en inglés)', contact: 'Contacto (en inglés)', method: 'Método y fuentes (en inglés)', privacy: 'Privacidad (en inglés)', anchor: 'colombia',
    free: 'Gratis y sin registro. Todos los cálculos se hacen en tu navegador: los datos que escribes no salen de tu dispositivo.',
    rights: 'Los resultados son estimaciones y no son asesoría fiscal, legal ni financiera.' },
};
const HUBS = ['/', QC.pay, NO.pay, QC.salary, CA_BASE, AU_PAY, UK_PAY, IE_PAY, NZ_PAY, EP.inPay, EP.zaPay, EP.sgPay, EP.nlPay, XP.phPay, XP.aeGratuity, HP.hkTax, GEP.pay, CHP.pay, DKP.pay, ESP.pay, MXP.pay, CLP.pay, PEP.pay, COP.pay];

// ---------- top menu: "Country" and "Calculators" panels on every page ----------
const C_US = [['Paycheck calculator', '/paycheck-calculator/'], ['Salary after tax', US_SALARY], ['Hourly paycheck', '/hourly-paycheck-calculator/'], ['Overtime calculator', '/overtime-calculator/'], ['Bonus tax calculator', '/bonus-tax-calculator/'], ['1099 self-employment tax', '/self-employment-tax-calculator/'], ['Federal income tax', '/federal-income-tax-calculator/'], ['Tax refund calculator', '/tax-refund-calculator/'], ['Capital gains tax', '/capital-gains-tax-calculator/'], ['Property tax', '/property-tax-calculator/'], ['Estate tax calculator', GP.usEstate], ['Mortgage calculator', '/mortgage-calculator/'], ['Auto loan calculator', '/auto-loan-calculator/'], ['Investment calculator', '/investment-calculator/'], ['Sales tax calculator', '/sales-tax-calculator/']];
const C_CA = [['Canada paycheck calculator', CA_BASE], ['Canada salary after tax', CA_SALARY], ['Canada hourly pay', CA_HOURLY], ['Canada overtime', CA_OVERTIME], ['Canada mortgage calculator', CA_MORTGAGE_BASE], ['GST/HST calculator', CA_SALES], ['RRSP calculator', CA_RRSP], ['TFSA calculator', CA_TFSA], ['Canada car loan', CA_CAR], ['Capital gains tax', CA_CGT], ['Mortgage affordability', TP.caAfford], ['Amortization calculator', TP.caAmort], ['Inflation calculator', TP.caInflation], ...GAP_LINKS.ca.map(([l, h]) => [l === 'Income tax calculator' ? 'Canada income tax' : l, h])];
const C_AU = [['Australian pay calculator', AU_PAY], ['Salary after tax', AU_SALARY], ['Stamp duty calculator', AU_DUTY], ['Australian mortgage calculator', AU_MORTGAGE_BASE], ['GST calculator', AU_GST], ['Super calculator', AU_SUPER_PATH], ['Australian car loan', AU_CAR], ['Capital gains tax', AU_CGT], ['Borrowing power', TP.auBorrow], ['Inflation calculator', TP.auInflation], ...GAP_LINKS.au.map(([l, h]) => [l === 'Income tax calculator' ? 'Australia income tax' : l, h]), ...OCEANIA_LINKS.au];
const C_UK = [['UK take-home pay', UK_PAY], ['UK salary after tax', UK_SALARY], ['Scottish tax calculator', `${UK_PAY}scotland/`], ['Stamp Duty calculator', UK_STAMP], ['UK mortgage calculator', UK_MORTGAGE_BASE], ['VAT calculator', UK_VAT], ['Pension calculator', UK_PENSION_PATH], ['Car finance calculator', UK_CAR], ['Redundancy pay', UK_REDUNDANCY_PATH], ['Self-employed tax', UK_SE], ['Dividend tax', UK_DIV], ['Capital Gains Tax', UK_CGT_PATH], ['Mortgage affordability', TP.ukAfford], ['Inflation calculator', TP.ukInflation], ...GAP_LINKS.uk.map(([l, h]) => [l === 'Income tax calculator' ? 'UK income tax' : l, h])];
const COUNTRIES = [
  { c: 'us', name: 'United States', hub: '/paycheck-calculator/', links: C_US },
  { c: 'ca', name: 'Canada', hub: CA_BASE, links: C_CA },
  { c: 'qc', name: 'Québec (français)', hub: QC.pay, links: QC_LINKS },
  { c: 'no', name: 'Norge (norsk)', hub: NO.pay, links: NO_LINKS },
  { c: 'dk', name: 'Danmark (dansk)', hub: DKP.pay, links: DK_LINKS },
  { c: 'es', name: 'España (español)', hub: ESP.pay, links: ES_LINKS },
  { c: 'mx', name: 'México (español)', hub: MXP.pay, links: MX_LINKS },
  { c: 'cl', name: 'Chile (español)', hub: CLP.pay, links: CL_LINKS },
  { c: 'pe', name: 'Perú (español)', hub: PEP.pay, links: PE_LINKS },
  { c: 'co', name: 'Colombia (español)', hub: COP.pay, links: CO_LINKS },
  { c: 'uk', name: 'United Kingdom', hub: UK_PAY, links: C_UK },
  { c: 'au', name: 'Australia', hub: AU_PAY, links: C_AU },
  { c: 'ie', name: 'Ireland', hub: IE_PAY, links: IE_LINKS },
  { c: 'nz', name: 'New Zealand', hub: NZ_PAY, links: [...NZ_LINKS, ...OCEANIA_LINKS.nz] },
  ...['in', 'za', 'sg', 'nl', 'ph', 'ae', 'hk', 'de', 'ch'].map((c) => ({ c, name: EM_REGIONS[c].name, hub: EM_REGIONS[c].hub, links: EM_REGIONS[c].links })),
];
const TYPE_INFO = {
  'paycheck-and-tax': ['Take-home pay, hourly, bonus, income tax', 'M4 7h16v10H4zM8 12h8'],
  'mortgage-and-home': ['Payments, affordability, refinance', 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'],
  'loans-and-debt': ['Car, personal loans, credit cards', 'M3 7h18v10H3zM3 11h18'],
  'investing-and-savings': ['Compound interest, retirement, 401(k)', 'M4 18l6-6 4 4 6-8M14 8h6v6'],
  'budget-and-everyday': ['Budget, emergency fund, bills', 'M5 5h14v14H5zM9 9h6M9 13h6'],
  currency: ['Exchange rates, pip value', 'M7 7h11l-3-3M17 17H6l3 3'],
  business: ['Seller fees, freelance, break-even', 'M4 9h16v10H4zM9 9V6h6v3'],
};
const icon = (slug) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${(TYPE_INFO[slug] || ['', 'M4 4h16v16H4z'])[1]}"/></svg>`;
const typeShort = (c) => (c.short === 'Investing & retirement' ? 'Investing & savings' : c.short === 'Budget' ? 'Budget & everyday' : c.short);
const chev = '<svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
function topMenu(region, path, nav) {
  const L = LOCALE[region];
  const cur = COUNTRIES.some((x) => x.c === region) ? region : 'us';
  const tabs = COUNTRIES.map((x) => `<li><button type="button" role="tab" data-c="${x.c}" aria-selected="${x.c === cur}"><i class="cc">${x.c.toUpperCase()}</i>${esc(x.name)}</button></li>`).join('');
  const lists = COUNTRIES.map((x) => `<ul class="mm-links" data-c="${x.c}"${x.c === cur ? '' : ' hidden'}>${x.links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>`).join('');
  const quick = nav.filter(([, h]) => h !== '/').map(([l, h]) => `<li><a href="${h}"${(HUBS.includes(h) ? path === h : path.startsWith(h)) ? ' aria-current="page"' : ''}>${esc(l)}</a></li>`).join('');
  const types = CATEGORIES.map((c) => `<li><a href="${catPath(c)}">${icon(c.slug)}<span><b>${esc(typeShort(c))}</b><small>${esc((TYPE_INFO[c.slug] || [''])[0])}</small></span></a></li>`).join('');
  return [`<nav class="nx-menu" aria-label="Main">
<button type="button" class="nx-btn" aria-expanded="false" aria-controls="p-country"><i class="cc" data-cur>${cur.toUpperCase()}</i><span class="nx-l">${L ? L.country : 'Country'}</span>${chev}</button>
<button type="button" class="nx-btn" aria-expanded="false" aria-controls="p-type"><span class="nx-l">${L ? L.calcs : 'Calculators'}</span>${chev}</button>
</nav>`, `<div class="nx-panel" id="p-country" hidden><div class="wrap"><p class="mm-h">${L ? L.choose : 'Choose your country'}</p><div class="mm-cols"><ul class="mm-tabs" role="tablist" aria-label="Country">${tabs}</ul><div>${lists}</div></div></div></div>
<div class="nx-panel" id="p-type" hidden><div class="wrap">${L ? `<p class="mm-h">${L.local}</p><ul class="mm-quick">${L.links.map(([l, h]) => `<li><a href="${h}"${path === h ? ' aria-current="page"' : ''}>${esc(l)}</a></li>`).join('')}</ul><p class="mm-all"><a href="/#all">${L.all}</a></p>` : `<p class="mm-h">Calculators by type</p><ul class="mm-types">${types}</ul><p class="mm-h mm-h2">Popular</p><ul class="mm-quick">${quick}</ul><p class="mm-all"><a href="/#all">See every calculator, A–Z</a></p>`}</div></div>`];
}

// Same calculator for another country: linked with hreflang so Google shows each country its own page.
const ALTERNATE_PAIRS = [
  { 'en-US': '/paycheck-calculator/', 'en-CA': CA_BASE, 'fr-CA': QC.pay, 'nb-NO': NO.pay, 'en-AU': AU_PAY, 'en-GB': UK_PAY, 'en-IE': IE_PAY, 'en-NZ': NZ_PAY, 'en-IN': EP.inPay, 'en-ZA': EP.zaPay, 'en-SG': EP.sgPay, 'en-NL': EP.nlPay, 'en-PH': XP.phPay, 'en-HK': HP.hkPay, 'en-DE': GEP.pay, 'en-CH': CHP.pay, 'da-DK': DKP.pay, 'es-ES': ESP.pay, 'es-MX': MXP.pay, 'es-CL': CLP.pay, 'es-PE': PEP.pay, 'es-CO': COP.pay },
  { 'en-US': '/hourly-paycheck-calculator/', 'en-CA': CA_HOURLY, 'fr-CA': QC.hourly, 'en-AU': AU_HOURLY, 'en-GB': UK_HOURLY, 'en-IE': IE_HOURLY, 'en-NZ': NZ_HOURLY },
  { 'en-US': '/mortgage-calculator/', 'en-CA': CA_MORTGAGE_BASE, 'fr-CA': QC.mortgage, 'nb-NO': NO.mortgage, 'en-AU': AU_MORTGAGE_BASE, 'en-GB': UK_MORTGAGE_BASE, 'en-IE': IE_MORTGAGE_PATH, 'en-NZ': NZ_MORTGAGE_PATH, 'en-IN': EP.inHome, 'en-ZA': EP.zaBond, 'en-SG': EP.sgHome, 'en-NL': EP.nlHome, 'en-PH': XP.phHome, 'en-AE': XP.aeMortgage, 'en-HK': HP.hkMortgage, 'en-DE': GEP.mortgage, 'en-CH': CHP.mortgage, 'da-DK': DKP.mortgage, 'es-ES': ESP.mortgage, 'es-MX': MXP.mortgage, 'es-CL': CLP.mortgage, 'es-PE': PEP.mortgage, 'es-CO': COP.mortgage },
  { 'en-AU': AU_DUTY, 'en-GB': UK_STAMP, 'en-SG': AP.sgStamp, 'en-HK': HP.hkStamp },
  { 'en-US': US_SALARY, 'en-CA': CA_SALARY, 'en-AU': AU_SALARY, 'en-GB': UK_SALARY, 'en-IE': IE_SALARY, 'en-NZ': NZ_SALARY, 'en-ZA': EP.zaSalary, 'en-SG': EP.sgSalary, 'en-NL': EP.nlSalary, 'en-PH': XP.phSalary, 'en-DE': GEP.salary, 'en-CH': CHP.salary },
  { 'en-US': '/overtime-calculator/', 'en-CA': CA_OVERTIME, 'en-PH': XP.phOvertime, 'en-AE': XP.aeOvertime },
  { 'en-US': '/auto-loan-calculator/', 'en-CA': CA_CAR, 'fr-CA': QC.car, 'nb-NO': NO.car, 'en-AU': AU_CAR, 'en-GB': UK_CAR, 'en-IE': IE_CAR, 'en-NZ': NZ_CAR, 'en-IN': EP.inCar, 'en-ZA': EP.zaCar, 'en-SG': EP.sgCar, 'en-NL': EP.nlCar, 'en-PH': XP.phCar, 'en-AE': XP.aeCar, 'en-DE': GEP.car, 'en-CH': CHP.car, 'da-DK': DKP.car },
  { 'en-CA': CA_SALES, 'fr-CA': QC.sales, 'en-AU': AU_GST, 'en-GB': UK_VAT, 'en-IE': IE_VAT, 'en-NZ': NZ_GST_PATH, 'en-NL': EP.nlVat, 'en-SG': AP.sgGst, 'en-IN': AP.inGst, 'en-PH': XP.phVat, 'en-AE': XP.aeVat, 'en-DE': GEP.vat, 'en-CH': CHP.vat, 'da-DK': DKP.vat, 'es-ES': ESP.vat, 'es-MX': MXP.vat, 'es-CL': CLP.vat, 'es-PE': PEP.vat, 'es-CO': COP.vat },
  { 'en-US': '/compound-interest-calculator/', 'en-CA': CA_COMPOUND, 'fr-CA': QC.compound, 'nb-NO': NO.compound, 'en-AU': AU_COMPOUND, 'en-GB': UK_COMPOUND, 'en-IE': IE_COMPOUND, 'en-NZ': NZ_COMPOUND, 'en-IN': EP.inCompound, 'en-ZA': EP.zaCompound, 'en-SG': EP.sgCompound, 'en-NL': EP.nlCompound, 'en-PH': XP.phCompound, 'en-AE': XP.aeCompound, 'en-HK': HP.hkCompound, 'en-DE': GEP.compound, 'en-CH': CHP.compound, 'da-DK': DKP.compound, 'es-ES': ESP.compound, 'es-MX': MXP.compound, 'es-CL': CLP.compound, 'es-PE': PEP.compound, 'es-CO': COP.compound },
  { 'en-DE': GEP.unemployment, 'en-CH': CHP.unemployment },
  { 'en-CA': `${CA_BASE}quebec/`, 'fr-CA': QC.salary },
  { 'en-IN': AP.inGratuity, 'en-AE': XP.aeGratuity },
  { 'es-ES': ESP.settlement, 'es-MX': MXP.finiquito, 'es-CL': CLP.settlement },
  { 'en-CA': CA_CGT, 'en-AU': AU_CGT, 'en-GB': UK_CGT_PATH, 'en-DE': GEP.gains },
  { 'en-US': '/loan-calculator/', 'nb-NO': NO.loan, 'da-DK': DKP.loan, 'es-ES': ESP.loan, 'es-MX': MXP.loan, 'es-CL': CLP.loan, 'es-PE': PEP.loan, 'es-CO': COP.loan },
  { 'en-US': '/savings-calculator/', 'nb-NO': NO.savings, 'da-DK': DKP.savings },
  { 'en-US': '/investment-calculator/', 'nb-NO': NO.fund },
  { 'en-US': '/retirement-calculator/', 'nb-NO': NO.pension },
  { 'en-US': '/self-employment-tax-calculator/', 'en-GB': UK_SE, 'es-ES': ESP.selfEmployed },
  { 'en-CA': GP.caTax, 'en-AU': GP.auTax, 'en-GB': GP.ukTax, 'nb-NO': NO.tax, 'da-DK': DKP.tax, 'en-HK': HP.hkTax, 'en-DE': GEP.tax, 'es-ES': ESP.irpf, 'es-MX': MXP.isr, 'es-CL': CLP.tax, 'es-PE': PEP.tax, 'es-CO': COP.tax },
  { 'en-US': TP.amort, 'en-CA': TP.caAmort },
  { 'en-US': TP.payoff, 'en-CA': LP.caPrepay, 'en-AU': LP.auExtra, 'en-GB': LP.ukOver, 'en-IE': LP.ieOver, 'en-NZ': LP.nzExtra },
  { 'en-US': TP.refi, 'en-AU': LP.auRefi, 'en-GB': LP.ukRemortgage },
  { 'en-GB': LP.ukStudent, 'en-AU': LP.auHelp, 'en-NZ': LP.nzStudent },
  { 'en-US': TP.afford, 'nb-NO': NO.afford, 'en-CA': TP.caAfford, 'en-AU': TP.auBorrow, 'en-GB': TP.ukAfford, 'en-IE': LP.ieAfford, 'en-NZ': LP.nzAfford },
  { 'en-US': TP.inflation, 'nb-NO': NO.inflation, 'en-CA': TP.caInflation, 'en-AU': TP.auInflation, 'en-GB': TP.ukInflation, 'en-IE': LP.ieInflation, 'en-NZ': LP.nzInflation },
  { 'en-US': TP.card, 'en-CA': TP.caCard, 'en-AU': TP.auCard, 'en-GB': TP.ukCard, 'en-IE': LP.ieCard, 'en-NZ': LP.nzCard },
];
function alternates(path) {
  const pair = ALTERNATE_PAIRS.find((p) => Object.values(p).includes(path));
  if (!pair) return '';
  const set = Object.fromEntries(Object.entries(pair).filter(([, href]) => !MERGED.has(href) && !NOINDEX.has(href)));
  if (Object.keys(set).length < 2) return '';
  return [...Object.entries(set), ['x-default', set['en-US'] || Object.values(set)[0]]]
    .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${SITE.url}${href}">`).join('\n');
}

let searchId = 0;
function searchBox({ big = false, L = null } = {}) {
  const id = `q${++searchId}`;
  return `<form class="site-search${big ? ' big' : ''}" role="search" action="/" autocomplete="off">
<label class="sr" for="${id}">${L ? L.search : 'Search calculators'}</label>
<input id="${id}" type="search" name="q" placeholder="${L ? `${L.search}…` : big ? 'Search a state, province or calculator…' : 'Search state, province, tool…'}" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list" enterkeyhint="go">
<ul id="${id}-list" class="search-results" role="listbox" hidden></ul>
</form>`;
}

function layout({ path, title, description, h1, lead = '', main, faq = [], crumbs = [], schemaType = 'WebApplication', noindex = false, region = 'us' }) {
  noindex ||= NOINDEX.has(path);
  crumbs = crumbs.filter(([, href]) => !MERGED.has(href));
  const url = SITE.url + path;
  const ca = region === 'ca';
  const au = region === 'au';
  const uk = region === 'uk';
  const ie = region === 'ie';
  const nz = region === 'nz';
  const em = EM_REGIONS[region];
  const fr = region === 'qc';
  const L = LOCALE[region];
  const nav = L ? L.nav : em ? em.nav : ca ? NAV_CA : au ? NAV_AU : uk ? NAV_UK : ie ? NAV_IE : nz ? NAV_NZ : NAV;
  const [menuNav, menuPanels] = topMenu(region, path, nav);
  const ld = [];
  if (schemaType === 'WebApplication') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: h1, url, description, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: L ? L.cur : em ? em.cur : ca ? 'CAD' : au ? 'AUD' : uk ? 'GBP' : ie ? 'EUR' : nz ? 'NZD' : 'USD' } });
  }
  if (crumbs.length) {
    const items = [[L ? L.home : 'Home', '/'], ...crumbs].map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(href ? { item: SITE.url + href } : { item: url }) }));
    ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items });
  }
  if (faq.length) {
    ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (path === '/') {
    ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, alternateName: 'cashfigure.com', url: SITE.url + '/' });
    ld.push({ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: SITE.url + '/', logo: SITE.url + '/logo.png' });
  }

  const crumbHtml = crumbs.length
    ? `<nav class="crumbs" aria-label="${L ? L.crumb : 'Breadcrumb'}"><a href="/">${L ? L.home : 'Home'}</a>${crumbs.map(([n, h]) => ` <span>›</span> ${h ? `<a href="${h}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}`).join('')}</nav>`
    : '';
  const faqHtml = faq.length
    ? `<section class="faq"><h2>${L ? L.faq : 'Frequently asked questions'}</h2>${faq.map(({ q, a }) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`
    : '';

  return `<!doctype html>
<html lang="${L ? L.lang : em ? em.lang : ca ? 'en-CA' : au ? 'en-AU' : uk ? 'en-GB' : ie ? 'en-IE' : nz ? 'en-NZ' : 'en-US'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${alternates(path)}
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">'}
${GSC ? `<meta name="google-site-verification" content="${esc(GSC)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${L ? L.og : em ? em.og : ca ? 'en_CA' : au ? 'en_AU' : uk ? 'en_GB' : ie ? 'en_IE' : nz ? 'en_NZ' : 'en_US'}">
<meta property="og:image" content="${SITE.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="CashFigure: free paycheck and tax calculators">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F7F3EA">
<link rel="preload" href="/fonts/fraunces-soft.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/logo.png">
<link rel="stylesheet" href="/style.css">
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<header class="site nx"><div class="wrap"><a class="logo" href="/"><img src="/favicon.svg" width="30" height="30" alt="">CashFigure</a>${menuNav}${searchBox({ L })}</div>
${menuPanels}</header>
<main class="wrap">
${crumbHtml}
${path === '/' ? `<div class="hero2"><h1>${esc(h1)}</h1>
${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${searchBox({ big: true })}</div>` : `<h1>${esc(h1)}</h1>
${lead ? `<p class="lead">${esc(lead)}</p>` : ''}`}
${main}
${faqHtml}
<p class="updated">${path.startsWith('/currency-converter/') ? `Last updated ${HUMAN_DATE}. Uses daily reference exchange rates. Estimates only, not financial advice.` : path.endsWith('/inflation-calculator/') ? `Last updated ${HUMAN_DATE}. Uses official consumer price index figures. Estimates only, not financial advice.` : region === 'es' ? `Última actualización: ${HUMAN_DATE_ES}. Cifras oficiales de la Agencia Tributaria, la Seguridad Social y el SEPE. Son estimaciones, no asesoramiento fiscal ni financiero. <a href="/methodology/#spain" hreflang="en">Cómo calculamos (en inglés)</a>.` : region === 'mx' ? `Última actualización: ${HUMAN_DATE_MX}. Cifras oficiales del SAT, el IMSS, el INEGI (UMA) y la CONASAMI. Son estimaciones, no asesoría fiscal ni financiera. <a href="/methodology/#mexico" hreflang="en">Cómo calculamos (en inglés)</a>.` : region === 'cl' ? `Última actualización: ${HUMAN_DATE_CL}. Cifras oficiales del SII, la Superintendencia de Pensiones y la Dirección del Trabajo. Son estimaciones, no asesoría tributaria ni financiera. <a href="/methodology/#chile" hreflang="en">Cómo calculamos (en inglés)</a>.` : region === 'pe' ? `Última actualización: ${HUMAN_DATE_CL}. Cifras oficiales de la SUNAT, la SBS y el Ministerio de Trabajo. Son estimaciones, no asesoría tributaria ni financiera. <a href="/methodology/#peru" hreflang="en">Cómo calculamos (en inglés)</a>.` : region === 'co' ? `Última actualización: ${HUMAN_DATE_CL}. Cifras oficiales de la DIAN, el Ministerio del Trabajo y el Ministerio de Salud. Son estimaciones, no asesoría tributaria ni financiera. <a href="/methodology/#colombia" hreflang="en">Cómo calculamos (en inglés)</a>.` : region === 'dk' ? `Senest opdateret ${HUMAN_DATE_DA}. Skattesatser fra Skatteministeriet og Skattestyrelsen, regler fra ferieloven og momsloven. Resultaterne er skøn og ikke skattemæssig eller økonomisk rådgivning. Teksten er under sproglig gennemgang. <a href="/methodology/#denmark" hreflang="en">Sådan beregner vi (på engelsk)</a>.` : region === 'no' ? `Sist oppdatert ${HUMAN_DATE_NB}. Skattesatser fra regjeringen, regler fra utlånsforskriften og ferieloven, KPI fra SSB. Resultatene er anslag og ikke skatte- eller økonomisk rådgivning. <a href="/methodology/#norway" hreflang="en">Slik beregner vi (på engelsk)</a>.` : fr ? `Dernière mise à jour : ${HUMAN_DATE_FR}. Chiffres officiels de Revenu Québec et de l’Agence du revenu du Canada pour ${CA_YEAR}. Estimations seulement, ce qui ne constitue pas un conseil fiscal ou financier. <a href="/methodology/#quebec" hreflang="en">Méthode de calcul (en anglais)</a>.` : `Last updated ${HUMAN_DATE}. ${em ? `${em.updated} Estimates only, not tax or financial advice. <a href="/methodology/#${em.anchor}">How we calculate</a>.` : ie ? `Uses official Revenue, Department of Finance (Budget ${IE_TAX[IE_YEAR].label}) and Department of Social Protection figures. Estimates only, not tax or financial advice. <a href="/methodology/#ireland">How we calculate</a>.` : nz ? `Uses official Inland Revenue, ACC and Employment New Zealand figures for ${NZ_TAX[NZ_YEAR].label}. Estimates only, not tax or financial advice. <a href="/methodology/#new-zealand">How we calculate</a>.` : uk ? `Uses official HMRC, Scottish Government and UK property tax figures for ${UK_TAX[UK_YEAR].label}. Estimates only, not tax or financial advice. <a href="/methodology/#united-kingdom">How we calculate</a>.` : au ? `Uses official Australian Taxation Office and state revenue office figures for ${AU_TAX[AU_YEAR].label}. Estimates only, not tax or financial advice. <a href="/methodology/#australia">How we calculate</a>.` : ca ? `Uses official Canada Revenue Agency and Revenu Québec figures for ${CA_YEAR}. Estimates only, not tax advice. <a href="/methodology/#canada">How we calculate</a>.` : `Uses official IRS figures for ${YEAR_LABEL}. Estimates only, not tax advice. <a href="/methodology/">How we calculate</a>.`}`}</p>
</main>
${L ? `<footer class="site"><div class="wrap">
<div class="foot-main">
<div><b>${L.local}</b><ul>${L.links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul></div>
<div><b>${L.others}</b><ul>${COUNTRIES.filter((x) => x.c !== region).map((x) => `<li><a href="${x.hub}">${esc(x.name)}</a></li>`).join('')}</ul></div>
<div><b>${SITE.name}</b><ul><li><a href="mailto:${CONTACT_EMAIL}?subject=${L.subject}">${L.suggest}</a></li><li><a href="/about/" hreflang="en">${L.about}</a></li><li><a href="/contact/" hreflang="en">${L.contact}</a></li><li><a href="/methodology/#${L.anchor}" hreflang="en">${L.method}</a></li><li><a href="/privacy/" hreflang="en">${L.privacy}</a></li></ul>
<p class="small">${L.free}</p>
<p class="small">© ${BUILD_DATE.getFullYear()} ${SITE.name}. ${L.rights}</p></div>
</div>
</div></footer>` : `<footer class="site"><div class="wrap">
<div class="foot-main">
<div><b>Countries</b><ul>${COUNTRIES.map((x) => `<li><a href="${x.hub}">${esc(x.name)}</a></li>`).join('')}</ul></div>
<div><b>Categories</b><ul>${CATEGORIES.map((c) => `<li><a href="${catPath(c)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
<div><b>${SITE.name}</b><ul><li><a href="mailto:${CONTACT_EMAIL}?subject=Calculator%20request">Request a calculator</a></li><li><a href="/about/">About</a></li><li><a href="/contact/">Contact</a></li><li><a href="/methodology/">Methodology &amp; sources</a></li><li><a href="/privacy/">Privacy policy</a></li><li><a href="/terms/">Terms of use</a></li></ul>
<p class="small">Free, no sign-up. Every calculation runs in your browser, so the numbers you type never leave your device.</p>
<p class="small">© ${BUILD_DATE.getFullYear()} ${SITE.name}. Results are estimates for information only and are not tax, legal or financial advice.</p></div>

</div>
<details class="foot-all"><summary>All calculator links</summary><div class="foot-grid">
${em || ie || nz ? `<div><b>${em ? em.name : ie ? 'Ireland' : 'New Zealand'}</b><ul>${(em ? em.links : ie ? IE_LINKS : [...NZ_LINKS, ...OCEANIA_LINKS.nz]).map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul></div>` : uk ? `<div><b>Property tax by nation</b><ul>${UK_NATION_LIST.map((n) => `<li><a href="${UK_STAMP}${n.slug}/">${esc(n.name)} ${esc(PROPERTY_TAX[n.tax].short)}</a></li>`).join('')}</ul><b>Mortgage by nation</b><ul>${UK_NATION_LIST.map((n) => `<li><a href="${UK_MORTGAGE_BASE}${n.slug}/">${esc(n.name)}</a></li>`).join('')}</ul></div>` : au ? `<div><b>Stamp duty by state</b><ul>${AU_STATE_LIST.map((s) => `<li><a href="${AU_DUTY}${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul><b>Mortgage by state</b><ul>${AU_STATE_LIST.map((s) => `<li><a href="${AU_MORTGAGE_BASE}${s.slug}/">${esc(s.abbr)} mortgage calculator</a></li>`).join('')}</ul></div>` : ca ? `<div><b>Paycheck calculators by province</b><ul>${PROVINCE_LIST.map((p) => `<li><a href="${CA_BASE}${p.slug}/">${esc(p.name)}</a></li>`).join('')}</ul></div>` : `<div><b>Paycheck calculators by state</b><ul>${STATE_LIST.map((s) => `<li><a href="/paycheck-calculator/${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul></div>`}
<div><b>Pay tools</b><ul>
<li><a href="/hourly-paycheck-calculator/">Hourly paycheck calculator</a></li>
<li><a href="${US_SALARY}">Salary after tax</a></li>
<li><a href="/salary-to-hourly-calculator/">Salary to hourly</a></li>
<li><a href="/hourly-to-salary-calculator/">Hourly to salary</a></li>
<li><a href="/overtime-calculator/">Overtime calculator</a></li>
<li><a href="/no-tax-on-overtime-calculator/">No tax on overtime</a></li>
<li><a href="/bonus-tax-calculator/">Bonus tax calculator</a></li>
<li><a href="/self-employment-tax-calculator/">1099 self-employment tax</a></li>
<li><a href="/federal-income-tax-calculator/">Federal income tax</a></li>
${[...UT_LINKS, ...GAP_LINKS.us].map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Canada</b><ul><li><a href="${CA_BASE}">Canada paycheck calculator</a></li><li><a href="${CA_SALARY}">Canada salary after tax</a></li><li><a href="${CA_HOURLY}">Canada hourly pay</a></li><li><a href="${CA_OVERTIME}">Canada overtime</a></li><li><a href="${CA_MORTGAGE_BASE}">Canada mortgage calculator</a></li><li><a href="${CA_SALES}">GST/HST calculator</a></li><li><a href="${CA_RRSP}">RRSP calculator</a></li><li><a href="${CA_TFSA}">TFSA calculator</a></li><li><a href="${CA_CAR}">Canada car loan</a></li><li><a href="${CA_CGT}">Capital gains tax</a></li><li><a href="${TP.caAfford}">Mortgage affordability</a></li><li><a href="${TP.caAmort}">Amortization calculator</a></li><li><a href="${TP.caInflation}">Inflation calculator</a></li>${GAP_LINKS.ca.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Australia</b><ul><li><a href="${AU_PAY}">Australian pay calculator</a></li><li><a href="${AU_SALARY}">Salary after tax</a></li><li><a href="${AU_DUTY}">Stamp duty calculator</a></li><li><a href="${AU_MORTGAGE_BASE}">Australian mortgage calculator</a></li><li><a href="${AU_GST}">GST calculator</a></li><li><a href="${AU_SUPER_PATH}">Super calculator</a></li><li><a href="${AU_CAR}">Australian car loan</a></li><li><a href="${AU_CGT}">Capital gains tax</a></li><li><a href="${TP.auBorrow}">Borrowing power</a></li><li><a href="${TP.auInflation}">Inflation calculator</a></li>${[...GAP_LINKS.au, ...OCEANIA_LINKS.au].map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>United Kingdom</b><ul><li><a href="${UK_PAY}">UK take-home pay</a></li><li><a href="${UK_SALARY}">UK salary after tax</a></li><li><a href="${UK_PAY}scotland/">Scottish tax calculator</a></li><li><a href="${UK_STAMP}">Stamp Duty calculator</a></li><li><a href="${UK_MORTGAGE_BASE}">UK mortgage calculator</a></li><li><a href="${UK_VAT}">VAT calculator</a></li><li><a href="${UK_PENSION_PATH}">Pension calculator</a></li><li><a href="${UK_CAR}">Car finance calculator</a></li><li><a href="${UK_REDUNDANCY_PATH}">Redundancy pay</a></li><li><a href="${UK_SE}">Self-employed tax</a></li><li><a href="${UK_DIV}">Dividend tax</a></li><li><a href="${UK_CGT_PATH}">Capital Gains Tax</a></li><li><a href="${TP.ukAfford}">Mortgage affordability</a></li><li><a href="${TP.ukInflation}">Inflation calculator</a></li>${GAP_LINKS.uk.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Ireland</b><ul><li><a href="${IE_PAY}">Ireland take-home pay</a></li><li><a href="${IE_SALARY}">Ireland salary after tax</a></li><li><a href="${IE_MORTGAGE_PATH}">Ireland mortgage calculator</a></li><li><a href="${IE_VAT}">Ireland VAT calculator</a></li></ul>
<b>New Zealand</b><ul><li><a href="${NZ_PAY}">NZ PAYE calculator</a></li><li><a href="${NZ_SALARY}">NZ salary after tax</a></li><li><a href="${NZ_GST_PATH}">NZ GST calculator</a></li><li><a href="${NZ_KIWISAVER}">KiwiSaver calculator</a></li><li><a href="${NZ_MORTGAGE_PATH}">NZ mortgage calculator</a></li>${OCEANIA_LINKS.nz.map(([l, h]) => `<li><a href="${h}">NZ ${esc(l.replace(/^NZ /, ''))}</a></li>`).join('')}</ul>
<b>India, South Africa, Singapore</b><ul><li><a href="${EP.inPay}">India in-hand salary</a></li><li><a href="${EP.inTax}">India income tax</a></li><li><a href="${EP.zaPay}">South Africa take-home pay</a></li><li><a href="${EP.zaTax}">SARS tax calculator</a></li><li><a href="${AP.inSip}">SIP calculator</a></li><li><a href="${AP.inPpf}">PPF calculator</a></li><li><a href="${AP.inGst}">India GST calculator</a></li><li><a href="${AP.inHra}">HRA calculator</a></li><li><a href="${EP.sgPay}">Singapore take-home pay</a></li><li><a href="${EP.sgTax}">Singapore income tax</a></li><li><a href="${AP.sgCpf}">CPF calculator</a></li><li><a href="${AP.sgStamp}">Singapore stamp duty</a></li><li><a href="${AP.sgTdsr}">TDSR calculator</a></li></ul>
<b>Netherlands</b><ul><li><a href="${EP.nlPay}">Netherlands salary calculator</a></li><li><a href="${EP.nlRuling}">30% ruling calculator</a></li><li><a href="${EP.nlTax}">Dutch income tax</a></li><li><a href="${EP.nlBox3}">Box 3 tax</a></li></ul>
<b>Philippines</b><ul><li><a href="${XP.phPay}">Philippines salary calculator</a></li><li><a href="${XP.phTax}">BIR income tax</a></li><li><a href="${XP.ph13}">13th month pay</a></li><li><a href="${XP.phSss}">SSS contribution</a></li></ul>
<b>UAE</b><ul><li><a href="${XP.aeGratuity}">UAE gratuity calculator</a></li><li><a href="${XP.aeMortgage}">UAE mortgage calculator</a></li><li><a href="${XP.aeVat}">UAE VAT calculator</a></li><li><a href="${XP.aePersonal}">UAE personal loan</a></li></ul>
<b>Hong Kong</b><ul><li><a href="${HP.hkTax}">Hong Kong salaries tax</a></li><li><a href="${HP.hkMpf}">MPF calculator</a></li><li><a href="${HP.hkStamp}">Hong Kong stamp duty</a></li><li><a href="${HP.hkMortgage}">Hong Kong mortgage</a></li></ul>
<b>Germany</b><ul><li><a href="${GEP.pay}">Germany salary calculator</a></li><li><a href="${GEP.salary}">Germany salary after tax</a></li><li><a href="${GEP.buying}">Property purchase costs</a></li><li><a href="${GEP.mortgage}">Germany mortgage</a></li></ul>
<b>Switzerland</b><ul><li><a href="${CHP.pay}">Swiss salary calculator</a></li><li><a href="${CHP.salary}">Switzerland salary after tax</a></li><li><a href="${CHP.withholding}">Withholding tax by canton</a></li><li><a href="${CHP.p3a}">Pillar 3a calculator</a></li></ul></div>
<div><b>Money tools</b><ul>
<li><a href="/mortgage-calculator/">Mortgage calculator</a></li>
<li><a href="/loan-calculator/">Loan calculator</a></li>
<li><a href="/auto-loan-calculator/">Auto loan calculator</a></li>
<li><a href="/credit-card-payoff-calculator/">Credit card payoff</a></li>
<li><a href="/rent-vs-buy-calculator/">Rent vs. buy</a></li>
${TOOL_LINKS.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Business</b><ul>
${BIZ_LINKS.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Budget</b><ul>
${BUDGET_LINKS.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Retirement</b><ul>
${RETIRE_LINKS.slice(0, 4).map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Currency</b><ul>
${FX_LINKS.slice(0, 5).map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>
<b>Investing &amp; savings</b><ul>
${INVEST_LINKS.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>
</div></details>
</div></footer>`}
<script type="module" src="/js/app.js"></script>
<script type="module" src="/js/search.js"></script>
<script type="module" src="/js/menu.js"></script>
${CF_BEACON ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(CF_BEACON)}"}'></script>` : ''}
</body>
</html>`;
}

// ---------- build ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const TOOLS = buildToolPages();
const LOCAL = buildLocalPages();
// The refund calculator is for the return filed this spring: last year's taxes from January to October.
const REFUND_YEAR = Math.min(Math.max(BUILD_DATE.getFullYear() - (BUILD_DATE.getMonth() <= 9 ? 1 : 0), YEARS[0]), YEARS[YEARS.length - 1]);
const GAPS = buildGapPages();
const OCE = buildOceaniaPages();
const pages = [...buildPages(YEAR), ...buildUsSalaryPages(YEAR), ...TOOLS.us, ...buildBizPages(), ...buildLifePages(), ...buildUsTaxPages(YEAR, YEAR_LABEL, REFUND_YEAR), ...GAPS.us];
for (const p of pages) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const INTL = buildIntlPages();
const caPages = [...buildCanadaPages(CA_YEAR), ...buildCaSalaryPages(CA_YEAR), ...buildCanadaLaborPages(CA_YEAR), ...buildCanadaMortgagePages(CA_YEAR), ...INTL.ca, ...GAPS.ca, ...TOOLS.ca, ...LOCAL.ca];
for (const p of caPages) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const auPages = [...buildAustraliaPages(), ...buildHourlyRatePages('au'), ...INTL.au, ...GAPS.au, ...OCE.au, ...TOOLS.au, ...LOCAL.au];
for (const p of auPages) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const ukPages = [...buildUkPages(), ...buildHourlyRatePages('uk'), ...buildScotlandSalaryPages(), ...INTL.uk, ...GAPS.uk, ...TOOLS.uk, ...LOCAL.uk];
for (const p of ukPages) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const qcPages = buildQuebecPages();
for (const p of qcPages) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const noPages = buildNorwayPages();
const dkPages = buildDenmarkPages();
const esPages = [...buildSpainPages(), ...buildSpainSalaryPages()];
const mxPages = [...buildMexicoPages(), ...buildMonthlySalaryPages('mx')];
const clPages = [...buildChilePages(), ...buildMonthlySalaryPages('cl')];
const coPages = buildColombiaPages();
const pePages = [...buildPeruPages(), ...buildMonthlySalaryPages('pe')];
for (const p of [...noPages, ...dkPages, ...esPages, ...mxPages, ...clPages, ...pePages, ...coPages]) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}
const iePages = [...buildIrelandPages(), ...buildHourlyRatePages('ie'), ...LOCAL.ie];
const nzPages = [...buildNzPages(), ...buildHourlyRatePages('nz'), ...OCE.nz, ...LOCAL.nz];
const EMP = buildEmergingPages();
const ASIA = buildAsiaPages();
EMP.sg.push(...ASIA.sg); EMP.in.push(...ASIA.in);
Object.assign(EMP, buildPhAePages(), { hk: buildHkPages(), de: buildGermanyPages(), ch: buildSwitzerlandPages() });
const emPages = [...EMP.in, ...EMP.za, ...EMP.sg, ...EMP.nl, ...EMP.ph, ...EMP.ae, ...EMP.hk, ...EMP.de, ...EMP.ch];
for (const p of [...iePages, ...nzPages, ...emPages]) {
  write(p.path, layout({ ...p, main: `<div class="calc-card">${p.calc}</div>${p.body}` }));
}

// Home
// Short blurb: the first sentence of the description, skipping one that only states the tax year.
const blurb = (d) => { const parts = d.split(/\.\s+(?=[A-Z$£€])/); const first = /\b20\d\d\b/.test(parts[0]) && parts[1] ? parts[1] : parts[0]; return first.replace(/\s*(for|in) 20\d\d( ?(&|and|-|\/|–) ?(20)?\d\d)?\b/g, '').replace(/\.$/, ''); };
const card = (p) => `<li><a href="${p.path}"><b>${esc(p.h1)}</b><span>${esc(blurb(p.description))}.</span></a></li>`;
const byPath = Object.fromEntries([...pages, ...caPages, ...auPages, ...ukPages, ...iePages, ...nzPages, ...emPages, ...qcPages, ...noPages, ...dkPages, ...esPages, ...mxPages, ...clPages, ...pePages, ...coPages].map((p) => [p.path, p]));
const catPages = buildCategoryPages(byPath, card);
for (const p of catPages) write(p.path, layout(p));
const popular = popularPages(loadStats(), byPath);
write('/', layout({
  path: '/',
  title: `Free Paycheck, Tax & Financial Calculators ${YEAR_LABEL} | CashFigure`,
  description: `Free online calculators for ${YEAR_LABEL}: take-home pay, income tax, mortgage, loans, investing and savings for the US, Canada, the UK, Australia and more. Updated with official tax figures.`,
  h1: 'Free paycheck, tax and financial calculators',
  lead: 'Take-home pay, mortgages, loans and savings. Simple, fast calculators updated with the latest official tax figures.',
  schemaType: 'none',
  main: `<section aria-labelledby="h-type"><h2 id="h-type" class="sr">Calculators by type</h2><ul class="tiles">${CATEGORIES.map((c) => `<li><a href="${catPath(c)}">${icon(c.slug)}<b>${esc(typeShort(c))}</b></a></li>`).join('')}</ul></section>
<section class="ctry" aria-labelledby="h-c"><h2 id="h-c">Calculators for your country</h2>
<div class="chips" role="group" aria-label="Country">${COUNTRIES.map((x, i) => `<button type="button" class="chip" data-c="${x.c}" aria-pressed="${i === 0}"><i class="cc">${x.c.toUpperCase()}</i>${esc(x.name)}</button>`).join('')}</div>
${COUNTRIES.map((x, i) => `<ul class="clinks" data-c="${x.c}"${i ? ' hidden' : ''}>${x.links.slice(0, 8).map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>`).join('')}</section>
<section><h2>Most popular</h2><ul class="cards">${popular.map(card).join('')}</ul></section>
<section id="all" class="allcalc"><details><summary><span>All calculators, A–Z</span> <small>Every state, province and country</small></summary>
<p class="trust">Free and no sign-up. Every calculation runs in your browser, so your numbers never leave your device.</p>
<section><h2>Browse by category</h2><ul class="cards">${CATEGORIES.map((c) => `<li><a href="${catPath(c)}"><b>${esc(c.name)}</b><span>${esc(c.intro)}</span></a></li>`).join('')}</ul></section>
<section><h2>Paycheck calculators by state</h2><ul class="cards">${pages.filter((p) => p.group === 'state').map(card).join('')}</ul></section>
<section><h2>Pay &amp; tax tools</h2><ul class="cards">${pages.filter((p) => p.group === 'main' || p.group === 'tools').map(card).join('')}</ul></section>
<section><h2>Money calculators</h2><ul class="cards">${pages.filter((p) => p.group === 'money').map(card).join('')}</ul></section>
<section><h2>Investing &amp; savings calculators</h2><ul class="cards">${pages.filter((p) => p.group === 'invest').map(card).join('')}</ul></section>
<section><h2>Budget &amp; everyday calculators</h2><ul class="cards">${pages.filter((p) => p.group === 'budget').map(card).join('')}</ul></section>
<section><h2>Currency</h2><ul class="cards">${pages.filter((p) => p.group === 'fx').map(card).join('')}</ul></section>
<section><h2>Business &amp; side hustle calculators</h2><ul class="cards">${pages.filter((p) => p.group === 'business').map(card).join('')}</ul></section>
<section><h2>Canada</h2><ul class="cards">${caPages.filter((p) => [CA_BASE, CA_SALARY, CA_HOURLY, CA_OVERTIME, CA_MORTGAGE_BASE, CA_SALES, CA_CAR, CA_RRSP, CA_TFSA, CA_COMPOUND, CA_CGT, TP.caAmort, TP.caAfford, TP.caInflation, TP.caCard, LP.caPrepay].includes(p.path)).map(card).join('')}</ul></section>
<section><h2>Québec (français)</h2><ul class="cards">${qcPages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>Norge (norsk)</h2><ul class="cards">${noPages.map(card).join('')}</ul></section>
<section><h2>Danmark (dansk)</h2><ul class="cards">${dkPages.map(card).join('')}</ul></section>
<section><h2>España (español)</h2><ul class="cards">${esPages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>México (español)</h2><ul class="cards">${mxPages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>Chile (español)</h2><ul class="cards">${clPages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>Colombia (español)</h2><ul class="cards">${coPages.map(card).join('')}</ul></section>
<section><h2>Perú (español)</h2><ul class="cards">${pePages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>Australia</h2><ul class="cards">${auPages.filter((p) => [AU_PAY, AU_HOURLY, AU_SALARY, AU_DUTY, AU_MORTGAGE_BASE, AU_GST, AU_CAR, AU_SUPER_PATH, AU_COMPOUND, AU_CGT, TP.auBorrow, TP.auInflation, TP.auCard, LP.auExtra, LP.auRefi, LP.auHelp].includes(p.path)).map(card).join('')}</ul></section>
<section><h2>United Kingdom</h2><ul class="cards">${ukPages.filter((p) => [UK_PAY, UK_HOURLY, UK_SALARY, UK_STAMP, UK_MORTGAGE_BASE, UK_VAT, UK_CAR, UK_PENSION_PATH, UK_REDUNDANCY_PATH, UK_COMPOUND, UK_CGT_PATH, UK_DIV, UK_SE, TP.ukAfford, TP.ukInflation, TP.ukCard, LP.ukOver, LP.ukRemortgage, LP.ukStudent].includes(p.path)).map(card).join('')}</ul></section>
<section><h2>Ireland</h2><ul class="cards">${iePages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
<section><h2>New Zealand</h2><ul class="cards">${nzPages.filter((p) => !/\d\/$/.test(p.path)).map(card).join('')}</ul></section>
${['in', 'za', 'sg', 'nl', 'ph', 'ae', 'hk', 'de', 'ch'].map((r) => `<section><h2>${EM_REGIONS[r].name}</h2><ul class="cards">${EMP[r].filter((p) => !/\d(-lakh)?\/$/.test(p.path)).map(card).join('')}</ul></section>`).join('\n')}
</details></section>
<section><h2>Missing a calculator?</h2><p>Tell us which calculator you would like to see next: <a href="mailto:${CONTACT_EMAIL}?subject=Calculator%20request">request a calculator</a>.</p></section>`,
}));

// Static info pages
const fedRows = Object.entries(FEDERAL).map(([y, f]) => `<li><b>${y}:</b> ${esc(f.source)}. Social Security wage base $${f.socialSecurityWageBase.toLocaleString('en-US')}; child tax credit $${f.childTaxCredit.toLocaleString('en-US')} per child.</li>`).join('');
const payrollNote = (s) => (s.payroll ? ` Employee payroll premiums: ${Object.entries(s.payroll).map(([y, l]) => `${y}: ${l.map((p) => esc(p.label)).join(', ')}`).join('; ')}.` : '');
const stateRows = STATE_LIST.map((s) => s.tax.type === 'none'
  ? `<li><b>${esc(s.name)}:</b> no state income tax on wages.${payrollNote(s)}</li>`
  : `<li><b>${esc(s.name)}:</b> ${Object.entries(s.tax.years).map(([y, d]) => `${y}: ${esc(d.source)}`).join('; ')}.</li>`).join('');
const info = [
  {
    path: '/methodology/', title: 'How CashFigure Calculates Your Paycheck – Methodology & Sources', h1: 'Methodology and sources',
    description: 'How CashFigure paycheck calculators work, which official IRS and state sources they use, and what they do not include.',
    main: `<section><h2>How the calculation works</h2><ol class="steps">
<li>Gross pay is turned into a yearly amount (salary, or hourly rate × hours × 52 weeks, with overtime at 1.5×).</li>
<li>401(k) contributions and pre-tax health insurance are subtracted for income tax. Health insurance (section 125) is also subtracted for Social Security and Medicare; 401(k) is not.</li>
<li>Federal income tax uses the IRS standard deduction and tax brackets for the selected year, the child tax credit and credit for other dependents (with their income phase-outs), and, if selected, the qualified overtime premium deduction.</li>
<li>Social Security (6.2% up to the yearly wage base), Medicare (1.45%) and Additional Medicare (0.9% on wages over $200,000) are applied.</li>
<li>State income tax uses each state's official rates, deductions, exemptions and credits. Employee-paid state payroll premiums (such as California SDI and Washington Paid Leave) are included where they apply. Pennsylvania taxes 401(k) deferrals, so they are not subtracted there. Optional local tax is applied as a flat percentage of wages.</li>
<li>Yearly totals are divided by the number of paychecks for the chosen pay frequency.</li></ol></section>
<section><h2>Official sources</h2><ul>${fedRows}${stateRows}<li><b>Minimum wages and overtime rules:</b> U.S. Department of Labor consolidated state minimum wage table (July 1, 2026), state labor agency announcements of January 1, 2027 rates (compiled by the Economic Policy Institute), and each state's wage and hour law.</li><li><b>Bonus withholding:</b> each state's employer withholding guide (flat supplemental rates for Alabama, California, Idaho, Iowa, Kansas, Maine, Minnesota, Missouri, Montana, Nebraska, New Mexico, New York, North Carolina, North Dakota, Oklahoma, Oregon, Rhode Island, Vermont and Virginia); other states are estimated at the regular rate the bonus adds.</li><li><b>Mortgage and money calculators:</b> property tax rates from the Tax Foundation's Facts &amp; Figures 2026 (Table 33, U.S. Census Bureau American Community Survey, 2024); mortgage rates from the Freddie Mac Primary Mortgage Market Survey; 401(k) and IRA limits from the IRS.</li></ul></section>
<section><h2>Limitations</h2><p>Results are estimates of the tax you will owe for the year, which is what withholding aims for. Your employer follows IRS Publication 15-T and your Form W-4, so individual paychecks can differ by a few dollars. The calculators do not include itemized deductions, other income, tax credits other than those listed, wage garnishments, or taxes owed to a different state than the one selected. For very high earners, some state phase-outs are simplified (California exemption credits, Rhode Island, Minnesota and Maine deductions, Arkansas bracket recapture, Connecticut recapture above the first tier). Local taxes are applied as a single rate you enter.</p></section>
${canadaMethodology(CA_YEAR)}
${canadaMortgageMethodology()}
${australiaMethodology()}
${ukMethodology()}
${irelandMethodology()}
${nzMethodology()}
${emergingMethodology()}
${phAeMethodology()}
${hkMethodology()}
${germanyMethodology()}
${switzerlandMethodology()}
${denmarkMethodology()}
${spainMethodology()}
${mexicoMethodology()}
${chileMethodology()}
${peruMethodology()}
${colombiaMethodology()}
${quebecMethodology()}
${norwayMethodology()}
<section id="canada-labour"><h2>Canada minimum wage and overtime</h2><p>Minimum wages and overtime thresholds are the general rules for adult employees in each province and territory, from the ${esc(CA_LABOR_SOURCE)}. The overtime calculators count weekly overtime only and assume the same week all year when estimating tax.</p></section>`,
  },
  ...legalPages({ date: HUMAN_DATE, pageCount: pages.length + caPages.length + auPages.length + ukPages.length + iePages.length + nzPages.length + emPages.length + qcPages.length + noPages.length + dkPages.length + esPages.length + mxPages.length + clPages.length + pePages.length + coPages.length }),
];
for (const p of info) write(p.path, layout({ ...p, schemaType: 'none', crumbs: [[p.h1, null]] }));

write('/404.html', layout({ path: '/404.html', title: 'Page not found – CashFigure', description: 'Page not found.', h1: 'Page not found', schemaType: 'none', noindex: true, main: '<p>That page does not exist. Try the <a href="/paycheck-calculator/">paycheck calculator</a> or go to the <a href="/">home page</a>.</p>' }));

// Assets: CSS, browser JS (engine + data are shared with the build, so results always match).
cpSync(join(ROOT, 'assets/style.css'), join(OUT, 'style.css'));
cpSync(join(ROOT, 'assets/favicon.svg'), join(OUT, 'favicon.svg'));
// IndexNow key file (see scripts/indexnow.mjs): served at /<key>.txt so search engines can verify ownership.
const INDEXNOW_KEY = readFileSync(join(ROOT, 'assets/indexnow-key.txt'), 'utf8').trim();
write(`/${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
cpSync(join(ROOT, 'assets/hero.webp'), join(OUT, 'hero.webp'));
cpSync(join(ROOT, 'assets/og.png'), join(OUT, 'og.png'));
cpSync(join(ROOT, 'assets/logo.png'), join(OUT, 'logo.png'));
cpSync(join(ROOT, 'assets/fonts'), join(OUT, 'fonts'), { recursive: true });
cpSync(join(ROOT, 'assets/app.js'), join(OUT, 'js/app.js'));
cpSync(join(ROOT, 'assets/menu.js'), join(OUT, 'js/menu.js'));
cpSync(join(ROOT, 'assets/search.js'), join(OUT, 'js/search.js'));
cpSync(join(ROOT, 'assets/projects.js'), join(OUT, 'js/projects.js'));
cpSync(join(ROOT, 'src/engine.js'), join(OUT, 'js/engine.js'));
cpSync(join(ROOT, 'src/finance.js'), join(OUT, 'js/finance.js'));
cpSync(join(ROOT, 'src/invest.js'), join(OUT, 'js/invest.js'));
cpSync(join(ROOT, 'src/canada.js'), join(OUT, 'js/canada.js'));
cpSync(join(ROOT, 'src/canada-mortgage.js'), join(OUT, 'js/canada-mortgage.js'));
cpSync(join(ROOT, 'src/australia.js'), join(OUT, 'js/australia.js'));
cpSync(join(ROOT, 'src/uk.js'), join(OUT, 'js/uk.js'));
cpSync(join(ROOT, 'src/intl.js'), join(OUT, 'js/intl.js'));
cpSync(join(ROOT, 'src/ireland.js'), join(OUT, 'js/ireland.js'));
cpSync(join(ROOT, 'src/nz.js'), join(OUT, 'js/nz.js'));
cpSync(join(ROOT, 'src/emerging.js'), join(OUT, 'js/emerging.js'));
cpSync(join(ROOT, 'src/ph-ae.js'), join(OUT, 'js/ph-ae.js'));
cpSync(join(ROOT, 'src/hk-dk.js'), join(OUT, 'js/hk-dk.js'));
cpSync(join(ROOT, 'src/germany.js'), join(OUT, 'js/germany.js'));
cpSync(join(ROOT, 'src/switzerland.js'), join(OUT, 'js/switzerland.js'));
cpSync(join(ROOT, 'src/data/ch-tariffs.js'), join(OUT, 'js/ch-tariffs.js'));
cpSync(join(ROOT, 'src/es-mx.js'), join(OUT, 'js/es-mx.js'));
cpSync(join(ROOT, 'src/cl-pe.js'), join(OUT, 'js/cl-pe.js'));
cpSync(join(ROOT, 'src/colombia.js'), join(OUT, 'js/colombia.js'));
cpSync(join(ROOT, 'src/fr.js'), join(OUT, 'js/fr.js'));
cpSync(join(ROOT, 'src/norway.js'), join(OUT, 'js/norway.js'));
cpSync(join(ROOT, 'src/tools.js'), join(OUT, 'js/tools.js'));
cpSync(join(ROOT, 'src/biz.js'), join(OUT, 'js/biz.js'));
cpSync(join(ROOT, 'src/ustax.js'), join(OUT, 'js/ustax.js'));
cpSync(join(ROOT, 'src/gaps.js'), join(OUT, 'js/gaps.js'));
cpSync(join(ROOT, 'src/oceania.js'), join(OUT, 'js/oceania.js'));
cpSync(join(ROOT, 'src/asia.js'), join(OUT, 'js/asia.js'));
cpSync(join(ROOT, 'src/life.js'), join(OUT, 'js/life.js'));

cpSync(join(ROOT, 'src/data'), join(OUT, 'js/data'), { recursive: true });

// Search index: every calculator page, with the words people type for it (abbreviations, synonyms, country).
const ABBR = Object.fromEntries([...STATE_LIST.map((s) => [s.slug, s.abbr]), ...PROVINCE_LIST.map((p) => [p.slug, p.abbr]), ...AU_STATE_LIST.map((s) => [s.slug, s.abbr]), ['northern-ireland', 'NI'], ['scotland', 'scottish'], ['wales', 'welsh']]);
const SYNONYMS = [
  ['/hourly-paycheck-calculator/', 'hourly wage per hour take home minimum wage'],
  ['/paycheck-calculator/', 'take home pay salary net income after tax paycheque wage'],
  ['/overtime-calculator/', 'overtime time and a half'],
  ['/bonus-tax-calculator/', 'bonus supplemental'],
  ['/self-employment-tax-calculator/', '1099 self employed freelance contractor gig'],
  ['/mortgage-calculator/', 'home loan house payment property tax'],
  ['/salary-to-hourly-calculator/', 'convert wage'],
  ['/hourly-to-salary-calculator/', 'convert wage annual'],
  ['/401k-calculator/', 'retirement 401k'],
  ['/auto-loan-calculator/', 'car payment auto loan vehicle finance trade in'],
  ['/investment-calculator/', 'invest stocks index fund growth return'],
  ['/compound-interest-calculator/', 'compound interest savings growth'],
  ['/retirement-calculator/', 'retire retirement savings pension social security how much need'],
  ['/savings-calculator/', 'savings goal emergency fund save'],
  ['/cd-calculator/', 'cd certificate of deposit bank interest'],
  ['/apy-calculator/', 'apy apr annual percentage yield interest rate'],
  ['/simple-interest-calculator/', 'simple interest formula'],
  ['/roi-calculator/', 'roi return on investment'],
  ['/cagr-calculator/', 'cagr compound annual growth rate'],
  ['/dividend-calculator/', 'dividend yield drip income stocks'],
  ['/fire-calculator/', 'fire early retirement financial independence 4% rule'],
  ['/pay-calculator/', 'take home pay salary net income after tax paycheck wage'],
  ['/hourly-pay-calculator/', 'hourly wage per hour take home minimum wage'],
  ['/salary-after-tax/', 'take home pay salary net income tax'],
  ['/stamp-duty-calculator/', 'transfer duty land conveyance first home buyer property sdlt lbtt ltt'],
  ['/sales-tax-calculator/', 'gst hst pst qst sales tax state local rate add remove'],
  ['/gst-calculator/', 'gst goods and services tax add remove'],
  ['/vat-calculator/', 'vat value added tax add remove btw'],
  ['/car-loan-calculator/', 'car loan auto vehicle finance balloon'],
  ['/car-finance-calculator/', 'car finance hp pcp hire purchase auto loan'],
  ['/rrsp-calculator/', 'rrsp retirement tax refund'],
  ['/tfsa-calculator/', 'tfsa tax free savings contribution room'],
  ['/super-calculator/', 'super superannuation retirement salary sacrifice'],
  ['/pension-calculator/', 'pension retirement state pension tax relief'],
  ['/capital-gains-tax-calculator/', 'cgt capital gains shares crypto property sale stocks home sale long term short term'],
  ['/tax-refund-calculator/', 'tax refund irs return eitc child tax credit w-2 withholding'],
  ['/property-tax-calculator/', 'property tax real estate tax home tax rate county escrow'],
  ['/income-tax-calculator/', 'income tax brackets marginal rate tax rates after tax salary'],
  ['/fhsa-calculator/', 'fhsa first home savings account first time home buyer tax free'],
  ['/resp-calculator/', 'resp education savings grant cesg child university tuition'],
  ['/ei-calculator/', 'ei employment insurance unemployment benefits laid off'],
  ['/inheritance-tax-calculator/', 'inheritance tax iht nil rate band estate death will'],
  ['/estate-tax-calculator/', 'estate tax death tax inheritance exemption heirs'],
  ['/holiday-pay-calculator/', 'holiday pay annual leave entitlement zero hours 12.07 accrual'],
  ['/pro-rata-salary-calculator/', 'pro rata salary part time fte full time equivalent term time'],
  ['/maternity-pay-calculator/', 'maternity pay smp statutory maternity leave baby'],
  ['/salary-sacrifice-calculator/', 'salary sacrifice super superannuation novated pre tax'],
  ['/novated-lease-calculator/', 'novated lease car salary packaging fbt electric vehicle ev'],
  ['/dividend-tax-calculator/', 'dividend tax limited company director'],
  ['/self-employed-tax-calculator/', 'self employed sole trader freelance self assessment class 4 national insurance'],
  ['/redundancy-pay-calculator/', 'redundancy statutory pay laid off'],
  ['/take-home-pay-calculator/', 'take home pay salary net income after tax wage payslip national insurance paye usc prsi acc'],
  ['/amortization-calculator/', 'amortization schedule amortisation loan mortgage table principal interest'],
  ['/how-much-house-can-i-afford/', 'afford affordability home price mortgage qualify 28/36'],
  ['/mortgage-affordability-calculator/', 'afford affordability how much house borrow stress test qualify'],
  ['/borrowing-power-calculator/', 'borrowing power how much can i borrow home loan afford serviceability'],
  ['/inflation-calculator/', 'inflation cpi buying power value of money dollar pound then now'],
  ['/refinance-calculator/', 'refinance refi mortgage rate break even closing costs'],
  ['/mortgage-payoff-calculator/', 'extra mortgage payment pay off early payoff principal'],
  ['/debt-to-income-ratio-calculator/', 'dti debt to income ratio mortgage qualify'],
  ['/credit-card-interest-calculator/', 'credit card interest apr daily rate minimum payment'],
  ['/paypal-fee-calculator/', 'paypal fees goods services invoice venmo'],
  ['/ebay-fee-calculator/', 'ebay fees final value seller profit'],
  ['/etsy-fee-calculator/', 'etsy fees seller transaction listing profit'],
  ['/youtube-money-calculator/', 'youtube earnings rpm cpm views youtuber income shorts'],
  ['/raise-calculator/', 'raise pay increase salary percentage'],
  ['/freelance-rate-calculator/', 'freelance hourly rate consultant contractor day rate'],
  ['/break-even-calculator/', 'break even point units contribution margin business'],
  ['/npv-calculator/', 'npv net present value discount cash flow'],
  ['/irr-calculator/', 'irr internal rate of return cash flow'],
  ['/budget-calculator/', 'budget 50/30/20 50 30 20 rule monthly spending plan'],
  ['/52-week-savings-challenge/', '52 week money challenge savings plan'],
  ['/emergency-fund-calculator/', 'emergency fund rainy day savings months'],
  ['/electricity-cost-calculator/', 'electricity cost kwh appliance power bill watts energy'],
  ['/electric-vs-gas-car-calculator/', 'ev electric car gas savings charging cost per mile'],
  ['/social-security-calculator/', 'social security benefits ssa retirement age 62 67 70'],
  ['/rmd-calculator/', 'rmd required minimum distribution ira 401k'],
  ['/roth-ira-calculator/', 'roth ira retirement tax free'],
  ['/retirement-withdrawal-calculator/', 'how long will my money last retirement withdrawal 4% rule drawdown'],
  ['/currency-converter/', 'currency converter exchange rate fx dollar euro pound peso rupee'],
  ['/pip-calculator/', 'pip forex lot size value trading'],
  ['/mortgage-overpayment-calculator/', 'overpay overpayment mortgage early repayment'],
  ['/extra-repayment-calculator/', 'extra repayment home loan pay off early offset'],
  ['/mortgage-prepayment-calculator/', 'prepayment lump sum mortgage pay off early'],
  ['/remortgage-calculator/', 'remortgage switch deal product transfer fixed rate ending'],
  ['/refinance-calculator/', 'refinance refi switch home loan rate break even'],
  ['/student-loan-repayment-calculator/', 'student loan plan 1 plan 2 plan 4 plan 5 postgraduate repayment'],
  ['/hecs-help-calculator/', 'hecs help study loan repayment indexation'],
  ['/student-loan-calculator/', 'student loan repayment ird'],
  ['/salary-calculator/', 'in hand salary ctc take home lpa net salary gross to net 30 ruling'],
  ['/30-ruling-calculator/', '30% ruling 30 percent ruling 27% expat facility tax free allowance'],
  ['/box-2-tax-calculator/', 'box 2 dividend substantial interest dga bv aanmerkelijk belang'],
  ['/box-3-tax-calculator/', 'box 3 wealth tax vermogensbelasting savings investments'],
  ['/income-tax-calculator/', 'income tax new regime old regime sars iras'],
  ['/home-loan-emi-calculator/', 'home loan emi housing loan mortgage'],
  ['/car-loan-emi-calculator/', 'car loan emi auto vehicle'],
  ['/emi-calculator/', 'emi personal loan instalment'],
  ['/bond-repayment-calculator/', 'bond home loan mortgage repayment prime'],
  ['/car-finance-calculator/', 'car finance vehicle balloon instalment'],
  ['/calculateur-salaire-net/', 'salaire net paie brut en net après impôt rrq rqap assurance emploi talon de paie'],
  ['/calculateur-salaire-horaire/', 'salaire horaire taux horaire par heure net'],
  ['/salaire-net/', 'salaire net après impôt brut en net'],
  ['/calculateur-impot-quebec/', 'impot impôt revenu québec revenu quebec déclaration abattement'],
  ['/calculateur-hypothecaire/', 'hypothèque hypothecaire prêt hypothécaire maison paiement schl mise de fonds'],
  ['/calculateur-taxe-de-bienvenue/', 'taxe de bienvenue droits de mutation notaire achat maison'],
  ['/calculateur-pret-auto/', 'prêt auto voiture véhicule financement paiement mensuel'],
  ['/calculateur-interets-composes/', 'intérêts composés epargne épargne placement croissance'],
  ['/calculateur-tps-tvq/', 'tps tvq taxes de vente taxe 14,975 14.975'],
  ['/8-percent-tax-calculator/', '8% eight percent freelancer self employed bir osd percentage tax'],
  ['/13th-month-pay-calculator/', '13th month pay thirteenth month bonus pd 851'],
  ['/sss-contribution-calculator/', 'sss contribution table msc employee employer'],
  ['/philhealth-contribution-calculator/', 'philhealth premium contribution table'],
  ['/pag-ibig-contribution-calculator/', 'pag-ibig pagibig hdmf contribution'],
  ['/overtime-pay-calculator/', 'overtime ot pay holiday rest day night differential'],
  ['/separation-pay-calculator/', 'separation pay redundancy retrenchment final pay'],
  ['/retirement-pay-calculator/', 'retirement pay ra 7641 22.5 days'],
  ['/pag-ibig-housing-loan-calculator/', 'pag-ibig pagibig housing loan amortization'],
  ['/gratuity-calculator/', 'gratuity end of service benefits eosb final settlement'],
  ['/dld-fee-calculator/', 'dld dubai land department transfer fee 4% property buying costs'],
  ['/corporate-tax-calculator/', 'corporate tax ct 9% small business relief fta'],
  ['/leave-salary-calculator/', 'leave salary annual leave encashment vacation pay'],
  ['/zakat-calculator/', 'zakat zakah nisab gold 2.5%'],
  ['/personal-loan-calculator/', 'personal loan emi dbr debt burden flat rate'],
  ['/salaries-tax-calculator/', 'salaries tax salary tax income tax ird allowance'],
  ['/mpf-calculator/', 'mpf mandatory provident fund contribution retirement'],
  ['/severance-payment-calculator/', 'severance payment redundancy layoff employment ordinance'],
  ['/long-service-payment-calculator/', 'long service payment lsp'],
  ['/profits-tax-calculator/', 'profits tax two-tier company corporate'],
  ['/loenberegner/', 'løn efter skat nettoløn lønberegner salary take home'],
  ['/skatteberegner/', 'skat mellemskat topskat am-bidrag income tax'],
  ['/boliglaansberegner/', 'boliglån realkredit mortgage'],
  ['/feriepengeberegner/', 'feriepenge ferietillæg holiday pay'],
  ['/momsberegner/', 'moms vat 25%'],
  ['/sueldo-neto/', 'sueldo neto bruto a neto salario nómina nomina'],
  ['/sueldo-liquido/', 'sueldo liquido bruto a liquido salario'],
  ['/sueldo-bruto/', 'sueldo bruto neto a bruto salario nómina nomina'],
  ['/calculadora-sueldo-neto/', 'sueldo neto salario neto nomina nómina bruto a neto take home salary'],
  ['/calculadora-irpf/', 'irpf retencion retención income tax hacienda'],
  ['/calculadora-cuota-autonomos/', 'autonomos autónomos cuota reta self-employed'],
  ['/calculadora-itp/', 'itp impuesto transmisiones patrimoniales stamp duty'],
  ['/calculadora-finiquito/', 'finiquito settlement'],
  ['/calculadora-indemnizacion-despido/', 'indemnizacion indemnización despido severance'],
  ['/calculadora-paro/', 'paro desempleo sepe unemployment'],
  ['/calculadora-isr/', 'isr sat impuesto income tax'],
  ['/calculadora-aguinaldo/', 'aguinaldo christmas bonus'],
  ['/calculadora-liquidacion/', 'liquidacion liquidación despido severance'],
  ['/calculadora-imss/', 'imss cuotas obrero patronales infonavit'],
  ['/calculadora-ptu/', 'ptu utilidades profit sharing'],
  ['/calculadora-vacaciones/', 'vacaciones prima vacacional vacation'],
  ['/calculadora-credito-hipotecario/', 'credito crédito hipotecario hipoteca infonavit mortgage'],
  ['/calculadora-hipoteca/', 'hipoteca mortgage'],
  ['/calculadora-iva/', 'iva vat'],
  ['/withholding-tax-calculator/', 'quellensteuer tax at source impot a la source permit b'],
  ['/pension-fund-calculator/', 'bvg lpp second pillar 2nd pillar pension'],
  ['/pillar-3a-calculator/', '3a third pillar saule 3a retirement'],
  ['/minijob-midijob-calculator/', 'minijob midijob mini job 633 603 part time'],
  ['/unemployment-benefit-calculator/', 'arbeitslosengeld alg unemployment benefit'],
  ['/property-purchase-cost-calculator/', 'grunderwerbsteuer nebenkosten property transfer tax notary stamp duty'],
  ['/calculadora-sueldo-liquido/', 'sueldo liquido líquido neto bruto a liquido afp take home salary'],
  ['/calculadora-impuesto-unico/', 'impuesto unico único segunda categoria sii income tax'],
  ['/calculadora-gratificacion', 'gratificacion gratificación legal julio diciembre bonus'],
  ['/calculadora-horas-extras/', 'horas extras sobretiempo overtime'],
  ['/calculadora-credito-consumo/', 'credito crédito consumo prestamo préstamo cae loan'],
  ['/calculadora-renta-quinta-categoria/', 'renta quinta categoria sunat impuesto income tax'],
  ['/calculadora-salario-neto/', 'salario neto sueldo nomina nómina take home salary'],
  ['/calculadora-retencion-en-la-fuente/', 'retencion retención fuente salarios renta dian income tax withholding'],
  ['/calculadora-prima-de-servicios/', 'prima servicios junio diciembre bonus'],
  ['/calculadora-cesantias/', 'cesantias cesantías intereses severance fund'],
  ['/calculadora-cts/', 'cts compensacion tiempo de servicios'],
  ['/calculadora-igv/', 'igv iva vat sunat'],
  ['/calculadora-prestamos/', 'prestamo préstamo credito crédito loan'],
  ['/calculadora-interes-compuesto/', 'interes interés compuesto compound'],
  ['/kiwisaver-calculator/', 'kiwisaver retirement super savings government contribution'],
];
const COUNTRY = {
  us: ['United States', 'us usa united states america'],
  ca: ['Canada', 'canada canadian ca'],
  au: ['Australia', 'australia australian au aus'],
  uk: ['United Kingdom', 'uk united kingdom britain british gb england'],
  ie: ['Ireland', 'ireland irish ie eire'],
  nz: ['New Zealand', 'new zealand nz kiwi aotearoa'],
  in: ['India', 'india indian in lakh ctc'],
  za: ['South Africa', 'south africa sa za rsa sars'],
  sg: ['Singapore', 'singapore sg cpf'],
  nl: ['Netherlands', 'netherlands dutch holland nl amsterdam belastingdienst expat'],
  ph: ['Philippines', 'philippines filipino pinoy ph manila bir peso'],
  hk: ['Hong Kong', 'hong kong hk hkd kowloon ird mpf'],
  de: ['Germany', 'germany german deutschland de berlin munich brutto netto expat'],
  ch: ['Switzerland', 'switzerland swiss schweiz suisse ch chf franc zurich geneva expat'],
  es: ['España (español)', 'spain españa espana spanish español espanol es madrid barcelona euro'],
  mx: ['México (español)', 'mexico méxico mexican spanish español mx cdmx peso sat'],
  cl: ['Chile (español)', 'chile chilean spanish español cl santiago peso afp sii'],
  co: ['Colombia (español)', 'colombia colombian spanish español co bogota bogotá medellin peso cop dian'],
  pe: ['Perú (español)', 'peru perú peruvian spanish español pe lima soles sunat afp onp'],
  dk: ['Danmark (dansk)', 'denmark danmark danish dansk dk københavn kobenhavn copenhagen skat'],
  ae: ['United Arab Emirates', 'uae united arab emirates dubai abu dhabi sharjah emirates ae dirham aed'],
  qc: ['Québec (français)', 'quebec québec qc montreal montréal francais français canada'],
  no: ['Norge (norsk)', 'norway norge norwegian norsk no oslo bergen'],
};
const searchIndex = [...pages, ...caPages, ...auPages, ...ukPages, ...iePages, ...nzPages, ...emPages, ...qcPages, ...noPages, ...dkPages, ...esPages, ...mxPages, ...clPages, ...pePages, ...coPages].filter((p) => !MERGED.has(p.path)).map((p) => {
  const region = ['ca', 'au', 'uk', 'ie', 'nz', 'in', 'za', 'sg', 'nl', 'ph', 'ae', 'hk', 'de', 'ch', 'qc', 'no', 'dk', 'es', 'mx', 'cl', 'pe', 'co'].find((r) => p.path.startsWith(`/${r}/`)) || 'us';
  const rest = region === 'us' ? p.path : p.path.slice(3);
  const slug = rest.split('/').filter(Boolean)[1];
  const syn = SYNONYMS.find(([pre]) => rest.startsWith(pre));
  const isHub = !slug;
  const num = rest.split('/').find((x) => /^\d+$/.test(x)); // salary and hourly pages: /salary-after-tax/70000/, /salary-after-tax/texas/70000/, /au/hourly-pay-calculator/35/
  const amount = !num ? '' : num < 1000 ? `${num} an hour` : `${num} ${num / 1000}k`;
  return {
    t: p.h1,
    u: p.path,
    c: COUNTRY[region][0],
    k: [COUNTRY[region][1], slug && ABBR[slug], amount, syn && syn[1]].filter(Boolean).join(' '),
    ...(isHub ? { p: -0.5 } : {}),
  };
});
write('/search-index.json', JSON.stringify(searchIndex));

// SEO files
const urls = ['/', ...pages.map((p) => p.path), ...caPages.map((p) => p.path), ...auPages.map((p) => p.path), ...ukPages.map((p) => p.path), ...iePages.map((p) => p.path), ...nzPages.map((p) => p.path), ...emPages.map((p) => p.path), ...qcPages.map((p) => p.path), ...noPages.map((p) => p.path), ...dkPages.map((p) => p.path), ...esPages.map((p) => p.path), ...mxPages.map((p) => p.path), ...clPages.map((p) => p.path), ...pePages.map((p) => p.path), ...coPages.map((p) => p.path), ...catPages.map((p) => p.path), ...info.map((p) => p.path)].filter((u) => !MERGED.has(u));
// <lastmod> = the day each page first appeared (or was last rewritten: edit its date by hand), kept in data/sitemap-dates.json (the daily stats run commits it).
// A stable date per page tells Google which URLs are new, so it re-reads the sitemap and finds them sooner.
const DATES_FILE = join(ROOT, 'data/sitemap-dates.json');
let sitemapDates = {};
try { sitemapDates = JSON.parse(readFileSync(DATES_FILE, 'utf8')); } catch {}
const buildDay = BUILD_DATE.toISOString().slice(0, 10);
const newPaths = urls.filter((u) => !sitemapDates[u]);
if (newPaths.length) {
  for (const u of newPaths) sitemapDates[u] = buildDay;
  writeFileSync(DATES_FILE, JSON.stringify(Object.fromEntries(Object.entries(sitemapDates).sort()), null, 1) + '\n');
}
// Pages held back from the sitemap for now (still published and linked from their hubs).
const held = new Set(pathLines('data/sitemap-hold.txt'));
const sitemapUrls = urls.filter((u) => !held.has(u) && !NOINDEX.has(u));
write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>${SITE.url}${u}</loc><lastmod>${sitemapDates[u]}</lastmod></url>`).join('\n')}
</urlset>
`);
write('/robots.txt', `User-agent: *\nAllow: /\nDisallow: /panel/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
// Private dashboard (not in the sitemap, noindex, blocked in robots.txt). Data comes from scripts/stats.mjs.
const calculatorCount = pages.length + caPages.length + auPages.length + ukPages.length + iePages.length + nzPages.length + emPages.length + qcPages.length + noPages.length + dkPages.length + esPages.length + mxPages.length + clPages.length + pePages.length + coPages.length - MERGED.size;
write('/build-info.json', JSON.stringify({ calculators: calculatorCount, pages: urls.length }));
const stats = loadStats();
write('/panel/stats.json', JSON.stringify(stats));
write('/panel/', layout({ path: '/panel/', title: 'Panel – CashFigure', description: 'Panel de visitas.', h1: 'Panel de visitas', schemaType: 'none', noindex: true,
  main: renderPanel(stats, { calculatorsToday: calculatorCount, sitemapPaths: sitemapUrls, today: statsToday() }) }));
// All projects, behind a password (noindex, not linked or in the sitemap). The data is already encrypted by scripts/projects.mjs.
write('/proyectos/', readFileSync(join(ROOT, 'assets/projects.html'), 'utf8'));
write('/proyectos/data.json', existsSync(join(ROOT, 'data/projects.enc.json')) ? readFileSync(join(ROOT, 'data/projects.enc.json'), 'utf8') : 'null');
write('/_headers', readFileSync(join(ROOT, 'assets/_headers'), 'utf8'));
write('/_redirects', `${readFileSync(join(ROOT, 'assets/_redirects'), 'utf8').trimEnd()}
# Merged pages (data/merged.txt)
${[...MERGED].flatMap(([from, to]) => [`${from} ${to} 301`, `${from.slice(0, -1)} ${to} 301`]).join('\n')}
`);

console.log(`Built ${urls.length} pages (+404) into dist/ for tax year ${YEAR}.`);
