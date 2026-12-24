// España en español bajo /es/: 11 calculadoras. Vocabulario de España (nómina, pagas extra, hipoteca, préstamo, paro)
// y euros. Cifras en src/es-mx.js.
import { select, num } from '../forms.js';
import { SUELDOS } from '../data/sueldos.js';
import { ES, ES_YEARS, esDefaultYear, esNetPay, esIrpf, esSelfEmployed, esItp, esItpRate, esMortgage, loan, esSettlement, esSeverance, esUnemployment, compound, vat, eur0, eur2, esNum, esPct } from '../es-mx.js';
import { table, tr, calcForm, head, brk, warnP, scheduleTable, linkSection } from './es-common.js';

export const ESP = {
  pay: '/es/calculadora-sueldo-neto/',
  irpf: '/es/calculadora-irpf/',
  selfEmployed: '/es/calculadora-cuota-autonomos/',
  mortgage: '/es/calculadora-hipoteca/',
  itp: '/es/calculadora-itp/',
  settlement: '/es/calculadora-finiquito/',
  severance: '/es/calculadora-indemnizacion-despido/',
  unemployment: '/es/calculadora-paro/',
  vat: '/es/calculadora-iva/',
  loan: '/es/calculadora-prestamos/',
  compound: '/es/calculadora-interes-compuesto/',
};
export const ES_LINKS = [
  ['Sueldo neto', ESP.pay], ['Tabla de bruto a neto', SUELDOS.es.net], ['IRPF', ESP.irpf], ['Cuota de autónomos', ESP.selfEmployed], ['Hipoteca', ESP.mortgage], ['ITP', ESP.itp],
  ['Finiquito', ESP.settlement], ['Indemnización por despido', ESP.severance], ['Paro', ESP.unemployment], ['IVA', ESP.vat], ['Préstamos', ESP.loan], ['Interés compuesto', ESP.compound],
];

const YEAR = esDefaultYear();
const eur = { suffix: '€' };
const links = (self) => linkSection(ES_LINKS, self);
const CRUMB = ['España', ESP.pay];
const yearSelect = () => select('year', 'Año', Object.fromEntries(ES_YEARS.map((y) => [y, `${y}`])), YEAR);
const childFields = () => [
  num('children', 'Hijos a tu cargo', 0, { step: '1', help: 'Menores de 25 años que conviven contigo.' }),
  num('under3', 'De ellos, menores de 3 años', 0, { step: '1' }),
];
const contract = () => select('contract', 'Tipo de contrato', { indefinido: 'Indefinido', temporal: 'Temporal' }, 'indefinido');

// ---------------- sueldo e IRPF ----------------

export const esPayForm = (gross = 30000, payments = 14) => calcForm('es-pay', [
    num('gross', 'Salario bruto anual', gross, { ...eur, step: '500' }),
    select('payments', 'Número de pagas', { 14: '14 pagas', 12: '12 pagas' }, payments),
    yearSelect(), contract(), ...childFields(),
  ], [
    head('Sueldo neto al mes', 'monthly', '<span data-out="extraText"></span>', '0 €'),
    brk([['Bruto por paga', 'perPayment'], ['Seguridad Social al mes', 'ssMonth', 'tax'], ['Retención de IRPF por paga', 'irpfPerPayment', 'tax'], ['Neto en cada paga extra', 'extra'], ['Neto al año', 'net', 'net']]),
    '  <p class="meta">Retención de IRPF: <b data-out="withholding"></b> · Seguridad Social al año: <b data-out="ss"></b> · IRPF al año: <b data-out="tax"></b></p>',
  ]);

function payPage() {
  const ex = esNetPay({ gross: 30000, payments: 14 });
  const list = [15876, 18000, 20000, 22000, 25000, 28000, 30000, 35000, 40000, 45000, 50000, 60000, 80000];
  const rowsHtml = list.map((g) => { const a = esNetPay({ gross: g, payments: 14 }), b = esNetPay({ gross: g, payments: 12 }); return tr([SUELDOS.es.amounts.includes(g) ? `<a href="${SUELDOS.es.net}${g}/">${eur0(g)}</a>` : eur0(g), eur0(a.ss.total), `${eur0(a.tax)} (${esPct(a.withholding)})`, `<b>${eur0(a.monthly)}</b>`, eur0(b.monthly), eur0(a.net)]); }).join('');
  return {
    path: ESP.pay,
    title: `Calculadora de sueldo neto ${YEAR}: de bruto a neto`,
    h1: 'Calculadora de sueldo neto',
    description: `Pasa tu salario bruto anual a sueldo neto mensual en 12 o 14 pagas, con IRPF y Seguridad Social de ${YEAR}. Con 30.000 € brutos cobras unos ${eur0(ex.monthly)} netos al mes en 14 pagas.`,
    lead: 'Escribe tu salario bruto anual y el número de pagas. Verás cuánto cobras al mes, cuánto se va en IRPF y Seguridad Social, y cuánto son las pagas extra.',
    calc: esPayForm(),
    body: `<section><h2>Tabla de sueldo bruto a neto ${YEAR}</h2>${table(['Bruto anual', 'Seguridad Social', 'IRPF', 'Neto al mes (14 pagas)', 'Neto al mes (12 pagas)', 'Neto al año'], rowsHtml)}<p class="note">Soltero, sin hijos, menor de 65 años, contrato indefinido, escala general del IRPF. Mira <a href="${SUELDOS.es.net}">todos los sueldos, de bruto a neto y de neto a bruto</a>.</p></section>
<section><h2>Cómo se calcula el sueldo neto</h2><ol><li><b>Seguridad Social:</b> el trabajador paga el ${esNum(ES.ss.cc + ES.ss.unemployment + ES.ss.fp + ES.years[YEAR].mei, 2)} % de su base de cotización (contingencias comunes, desempleo, formación profesional y MEI), hasta la base máxima de ${eur2(ES.years[YEAR].baseMax)} al mes.</li><li><b>IRPF:</b> al bruto se le resta la Seguridad Social, 2.000 € de gastos y la reducción por rendimientos del trabajo. Sobre esa base se aplica la escala del IRPF, y se descuenta la parte del mínimo personal y familiar.</li><li><b>Pagas extra:</b> con 14 pagas, el sueldo bruto se divide entre 14. La Seguridad Social de las pagas extra se prorratea en las 12 nóminas ordinarias, por eso las extras salen algo más altas.</li></ol></section>
<section><h2>Lo que puede cambiar tu nómina</h2><ul><li>Cada comunidad autónoma tiene su propia escala del IRPF. Usamos la escala general; en Madrid se paga algo menos y en Cataluña o la Comunitat Valenciana algo más.</li><li>Tu empresa puede aplicar un tipo de retención distinto según tu situación familiar, otros pagadores o una hipoteca anterior a 2013.</li><li>La retención es un adelanto: lo que pagas de verdad se ajusta en la declaración de la renta.</li></ul></section>
${links(ESP.pay)}`,
    faq: [
      { q: '¿Cuánto es 30.000 € brutos al año en neto?', a: `Unos ${eur0(ex.net)} netos al año en ${YEAR}: ${eur0(ex.monthly)} al mes en 14 pagas o ${eur0(esNetPay({ gross: 30000, payments: 12 }).monthly)} en 12 pagas, para una persona sin hijos con contrato indefinido.` },
      { q: '¿Cuánto me quitan de IRPF?', a: `Depende del sueldo y de tu familia. Con 20.000 € brutos la retención ronda el ${esPct(esNetPay({ gross: 20000 }).withholding, 0)}, con 30.000 € el ${esPct(ex.withholding, 0)} y con 50.000 € el ${esPct(esNetPay({ gross: 50000 }).withholding, 0)}.` },
      { q: '¿Es mejor cobrar en 12 o en 14 pagas?', a: 'Al año cobras lo mismo. Con 14 pagas cada nómina es más baja, pero recibes dos pagas extra, normalmente en verano y en Navidad.' },
    ],
    crumbs: [['España', null]],
  };
}

function irpfPage() {
  const list = [16000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000];
  const rowsHtml = list.map((g) => { const r = esIrpf({ gross: g }); return tr([eur0(g), eur0(r.base), eur0(r.tax), esPct(r.rate), esPct(r.marginal, 0)]); }).join('');
  const scaleRows = ES.scale.map(([u, r], i) => tr([i ? `Desde ${eur0(ES.scale[i - 1][0])}` : 'Desde 0 €', u === Infinity ? 'En adelante' : eur0(u), esPct(r, 0)])).join('');
  const ex = esIrpf({ gross: 30000 });
  return {
    path: ESP.irpf,
    title: `Calculadora de IRPF ${YEAR}: retención en tu nómina`,
    h1: 'Calculadora de IRPF',
    description: `Calcula el IRPF de tu sueldo en ${YEAR} paso a paso: Seguridad Social, reducción por rendimientos del trabajo, mínimo personal y familiar y tipo de retención. Con 30.000 € brutos pagas unos ${eur0(ex.tax)} (${esPct(ex.rate)}).`,
    lead: 'Mira cómo se llega al IRPF de tu sueldo: base liquidable, mínimo personal y familiar, cuota y tipo de retención.',
    calc: calcForm('es-irpf', [
      num('gross', 'Salario bruto anual', 30000, { ...eur, step: '500' }),
      yearSelect(), contract(), ...childFields(),
      num('age', 'Edad', 40, { step: '1', help: 'A partir de 65 años el mínimo personal es mayor.' }),
    ], [
      head('IRPF al año', 'tax', 'Tipo de retención <span data-out="rate"></span>', '0 €'),
      brk([['Salario bruto', 'gross'], ['Seguridad Social', 'ss'], ['Rendimiento neto', 'netWork'], ['Gastos deducibles', 'expenses'], ['Reducción por rendimientos del trabajo', 'reduction'], ['Base liquidable', 'base'], ['Mínimo personal y familiar', 'minimum'], ['Cuota íntegra', 'quota'], ['Deducción para sueldos bajos', 'smiDeduction'], ['IRPF a pagar', 'tax2', 'net']]),
      '  <p class="meta">Tipo marginal: <b data-out="marginal"></b> · IRPF al mes (12 meses): <b data-out="monthly"></b></p>',
    ]),
    body: `<section><h2>Tramos del IRPF</h2>${table(['Base liquidable', 'Hasta', 'Tipo'], scaleRows)}<p class="note">Escala general (estatal más autonómica de referencia). Cada comunidad autónoma puede cambiar su mitad de la escala.</p></section>
<section><h2>IRPF según el sueldo</h2>${table(['Bruto anual', 'Base liquidable', 'IRPF', 'Tipo medio', 'Tipo marginal'], rowsHtml)}</section>
<section><h2>Sueldos bajos: quién no paga IRPF</h2><p>La reducción por rendimientos del trabajo (hasta 7.302 €) y la deducción para perceptores del salario mínimo hacen que quien cobra el SMI (${eur0(ES.years[YEAR].smi)} al año en ${YEAR}) no pague IRPF. ${YEAR === 2027 ? 'Desde 2027 la deducción llega a 1.033,58 € y se aplica ya en la nómina, así que los sueldos de hasta unos 23.000 € apenas tienen retención.' : 'En 2026 la deducción es de hasta 591 € y baja a medida que sube el sueldo.'}</p></section>
${links(ESP.irpf)}`,
    faq: [
      { q: '¿Qué es el tipo marginal del IRPF?', a: 'Es el porcentaje que pagas por el siguiente euro que ganas. El tipo medio, en cambio, es el IRPF total dividido entre tu sueldo bruto, y siempre es más bajo.' },
      { q: '¿Cuánto IRPF se paga con 40.000 € brutos?', a: `Unos ${eur0(esIrpf({ gross: 40000 }).tax)} al año, un ${esPct(esIrpf({ gross: 40000 }).rate)} del bruto, sin hijos y con la escala general.` },
    ],
    crumbs: [CRUMB, ['IRPF', null]],
  };
}

function selfEmployedPage() {
  const rowsHtml = ES.reta.map(([u, min, max], i) => tr([`${i + 1}`, i ? `${eur2(ES.reta[i - 1][0])} – ${u === Infinity ? 'en adelante' : eur2(u)}` : `Hasta ${eur2(u)}`, eur2(min), eur2(min * ES.retaRate / 100), eur2(max)])).join('');
  const ex = esSelfEmployed({ income: 2500, expenses: 500 });
  return {
    path: ESP.selfEmployed,
    title: 'Calculadora de cuota de autónomos 2026 por tramos',
    h1: 'Calculadora de cuota de autónomos',
    description: `Calcula tu cuota de autónomos según tus rendimientos netos, con los 15 tramos de 2026. Si facturas 2.500 € y gastas 500 € al mes, pagas unos ${eur0(ex.quota)} al mes.`,
    lead: 'Escribe lo que facturas y tus gastos al mes. La calculadora resta el 7 % de gastos genéricos, busca tu tramo y te da la cuota mínima.',
    calc: calcForm('es-autonomos', [
      num('income', 'Ingresos al mes (sin IVA)', 2500, { ...eur, step: '100' }),
      num('expenses', 'Gastos deducibles al mes', 500, { ...eur, step: '50' }),
      select('flat', 'Tarifa plana', { no: 'No', yes: 'Sí, primer año (80 €)' }, 'no'),
    ], [
      head('Cuota de autónomos al mes', 'quota', 'Tramo <span data-out="tramo"></span> · <span data-out="yearly"></span> al año', '0 €'),
      brk([['Rendimiento neto mensual', 'net'], ['Base mínima del tramo', 'baseMin'], ['Base máxima del tramo', 'baseMax'], ['Cuota con la base máxima', 'quotaMax']]),
    ]),
    body: `<section><h2>Tramos de autónomos 2026</h2>${table(['Tramo', 'Rendimiento neto mensual', 'Base mínima', 'Cuota mínima', 'Base máxima'], rowsHtml)}<p class="note">Cuota = base de cotización × ${esNum(ES.retaRate, 1)} % (contingencias comunes y profesionales, cese de actividad, formación y MEI).</p></section>
<section><h2>Cómo funciona</h2><ul><li>Eliges una base de cotización dentro de tu tramo. Cuanto más alta, más pagas, pero también mejor pensión y bajas.</li><li>Los rendimientos netos son ingresos menos gastos, menos un 7 % de gastos genéricos (3 % si eres autónomo societario).</li><li>Al final del año la Seguridad Social compara con tus rendimientos reales y te devuelve o te reclama la diferencia.</li><li>Quien se da de alta por primera vez paga una tarifa plana de 80 € al mes durante 12 meses.</li></ul></section>
${links(ESP.selfEmployed)}`,
    faq: [{ q: '¿Cuál es la cuota mínima de autónomos en 2026?', a: `${eur2(ES.reta[0][1] * ES.retaRate / 100)} al mes, en el primer tramo (rendimientos de hasta 670 €). Con más de 6.000 € de rendimientos la cuota mínima sube a ${eur2(ES.reta[14][1] * ES.retaRate / 100)}.` }],
    crumbs: [CRUMB, ['Cuota de autónomos', null]],
  };
}

// ---------------- vivienda ----------------

const regionOptions = () => Object.fromEntries(Object.entries(ES.itp).map(([k, [name]]) => [k, name]));

function mortgagePage() {
  const M = ES.mortgage;
  const ex = esMortgage({ price: 250000, savings: 70000 });
  const rowsHtml = [150000, 200000, 250000, 300000, 400000].map((p) => tr([eur0(p), ...[20, 25, 30].map((y) => eur0(esMortgage({ price: p, savings: p * 0.2 + p * 0.08 + M.notary, years: y }).payment))])).join('');
  return {
    path: ESP.mortgage,
    title: 'Calculadora de hipoteca: cuota mensual y gastos',
    h1: 'Calculadora de hipoteca',
    description: `Calcula la cuota de tu hipoteca, los intereses y el dinero que necesitas para la entrada y los impuestos. Una vivienda de 250.000 € con 70.000 € ahorrados sale a unos ${eur0(ex.payment)} al mes a 30 años.`,
    lead: 'Escribe el precio de la vivienda y tus ahorros. Primero se pagan impuestos y gastos; el resto va a la entrada y el banco presta lo que falta.',
    calc: calcForm('es-mortgage', [
      num('price', 'Precio de la vivienda', 250000, { ...eur, step: '5000' }),
      num('savings', 'Ahorros que aportas', 70000, { ...eur, step: '1000' }),
      num('ratePct', 'Tipo de interés (TIN)', M.rate, { suffix: '%', step: '0.05' }),
      select('years', 'Plazo', { 15: '15 años', 20: '20 años', 25: '25 años', 30: '30 años', 35: '35 años', 40: '40 años' }, 30),
      num('taxPct', 'Impuesto de compra', 8, { suffix: '%', step: '0.5', help: 'Vivienda usada: ITP de tu comunidad (6–10 %). Nueva: 10 % de IVA más AJD.' }),
      num('costs', 'Notaría, registro, gestoría y tasación', M.notary, { ...eur, step: '100' }),
      num('income', 'Ingresos netos del hogar al mes', 0, { ...eur, step: '100', help: 'Opcional, para ver tu tasa de esfuerzo.' }),
    ], [
      head('Cuota mensual', 'payment', 'Préstamo de <span data-out="loan"></span>', '0 €'),
      brk([['Impuesto de compra', 'tax'], ['Notaría, registro y otros gastos', 'costs'], ['Entrada', 'down'], ['Importe de la hipoteca', 'loan2'], ['Intereses totales', 'interest'], ['Pagarás en total (con ahorros)', 'total', 'net']]),
      '  <p class="meta">Financiación: <b data-out="ltv"></b> del precio · Tasa de esfuerzo: <b data-out="effort"></b></p>',
      warnP,
    ]),
    body: `<section><h2>Cuota según precio y plazo</h2>${table(['Precio', '20 años', '25 años', '30 años'], rowsHtml)}<p class="note">Financiando el 80 % al ${esNum(M.rate, 2)} % de interés fijo.</p></section>
<section><h2>Cuánto ahorro necesitas para comprar una casa</h2><ul><li>Los bancos suelen financiar hasta el <b>80 %</b> del precio de tasación. El 20 % restante es la entrada.</li><li>Además necesitas un 8–12 % del precio para impuestos (ITP en vivienda usada, IVA y AJD en obra nueva) y gastos.</li><li>La cuota no debería pasar del <b>30–35 %</b> de tus ingresos netos.</li><li>Desde 2019 el banco paga la notaría, el registro y la gestoría de la hipoteca; tú pagas la tasación y la notaría de la compraventa.</li></ul></section>
${links(ESP.mortgage)}`,
    faq: [
      { q: '¿Cuánto se paga al mes por una hipoteca de 200.000 €?', a: `A 30 años al ${esNum(M.rate, 2)} % son unos ${eur0(esMortgage({ price: 200000, savings: 0, taxPct: 0, costs: 0 }).payment)} al mes; a 25 años, unos ${eur0(esMortgage({ price: 200000, savings: 0, taxPct: 0, costs: 0, years: 25 }).payment)}.` },
      { q: '¿Cuánto tengo que ganar para una hipoteca?', a: 'Lo habitual es que la cuota no supere el 30–35 % de los ingresos netos. Para una cuota de 900 € necesitas unos 2.600–3.000 € netos al mes en el hogar.' },
    ],
    crumbs: [CRUMB, ['Hipoteca', null]],
  };
}

function itpPage() {
  const rowsHtml = Object.entries(ES.itp).map(([k, [name, v]]) => tr([name, Array.isArray(v) ? '10–13 % por tramos' : esPct(v, 1, true).replace(',0', ''), eur0(esItp({ price: 200000, region: k }).tax)])).join('');
  return {
    path: ESP.itp,
    title: 'Calculadora de ITP por comunidad autónoma',
    h1: 'Calculadora de ITP',
    description: `Calcula el Impuesto de Transmisiones Patrimoniales al comprar una vivienda de segunda mano en tu comunidad. En Madrid es el 6 %: ${eur0(esItp({ price: 250000, region: 'madrid' }).tax)} por un piso de 250.000 €.`,
    lead: 'Elige la comunidad autónoma y escribe el precio de compra. Si tienes derecho a un tipo reducido, escríbelo en el último campo.',
    calc: calcForm('es-itp', [
      num('price', 'Precio de compra', 250000, { ...eur, step: '5000' }),
      select('region', 'Comunidad autónoma', regionOptions(), 'madrid'),
      num('ratePct', 'Tipo propio (opcional)', 0, { suffix: '%', step: '0.1', help: 'Déjalo en 0 para usar el tipo general. Hay tipos reducidos para jóvenes, familias numerosas o personas con discapacidad.' }),
    ], [
      head('ITP a pagar', 'tax', 'Tipo aplicado <span data-out="rate"></span>', '0 €'),
      brk([['Precio de compra', 'price'], ['ITP', 'tax2'], ['Precio más ITP', 'total', 'net']]),
    ]),
    body: `<section><h2>Tipo general del ITP por comunidad</h2>${table(['Comunidad', 'Tipo general', 'ITP de un piso de 200.000 €'], rowsHtml)}<p class="note">Tipo general para vivienda usada. Cataluña aplica 10 % hasta 600.000 €, 11 % hasta 900.000 €, 12 % hasta 1,5 millones y 13 % por encima. País Vasco: 4 % en vivienda habitual, más en otros casos. Ceuta y Melilla: 6 % con bonificación del 50 %. Comprueba siempre los tipos vigentes en la web de tu comunidad.</p></section>
<section><h2>ITP o IVA</h2><p>Si compras a un particular una vivienda usada pagas ITP. Si compras una vivienda nueva a una promotora pagas IVA (10 %) y Actos Jurídicos Documentados (AJD, entre el 0,5 % y el 2 % según la comunidad). El ITP se paga en los 30 días hábiles siguientes a la firma con el modelo 600.</p></section>
${links(ESP.itp)}`,
    faq: [{ q: '¿Quién paga el ITP?', a: 'El comprador. Se calcula sobre el precio de compra o sobre el valor de referencia del Catastro si es mayor.' }],
    crumbs: [CRUMB, ['ITP', null]],
  };
}

// ---------------- trabajo ----------------

function settlementPage() {
  const ex = esSettlement({ gross: 24000, days: 15, holidays: 10, months: 3 });
  return {
    path: ESP.settlement,
    title: 'Calculadora de finiquito: cuánto te corresponde',
    h1: 'Calculadora de finiquito',
    description: `Calcula tu finiquito: días trabajados del mes, vacaciones no disfrutadas y parte proporcional de las pagas extra. Con 24.000 € brutos, 15 días, 10 de vacaciones y 3 meses de extras son unos ${eur0(ex.total)}.`,
    lead: 'El finiquito se cobra siempre que termina un contrato, también si te vas tú. Escribe tu sueldo y lo que te queda pendiente.',
    calc: calcForm('es-finiquito', [
      num('gross', 'Salario bruto anual', 24000, { ...eur, step: '500' }),
      select('payments', 'Pagas extra', { 14: '14 pagas (extras aparte)', 12: '12 pagas (prorrateadas)' }, 14),
      num('days', 'Días trabajados del último mes', 15, { step: '1' }),
      num('holidays', 'Días de vacaciones pendientes', 10, { step: '1', help: 'Días naturales. Se generan 2,5 días por mes trabajado (30 al año).' }),
      num('months', 'Meses desde la última paga extra', 3, { step: '1', help: 'Para cada paga extra, los meses que han pasado desde que la cobraste.' }),
    ], [
      head('Finiquito bruto', 'total', 'Salario diario <span data-out="daily"></span>', '0 €'),
      brk([['Salario de los días trabajados', 'salary'], ['Vacaciones no disfrutadas', 'vacation'], ['Parte proporcional de pagas extra', 'extras'], ['Total finiquito (bruto)', 'total2', 'net']]),
    ]),
    body: `<section><h2>Qué incluye el finiquito</h2><ul><li><b>Salario pendiente:</b> los días trabajados del mes en el que te vas.</li><li><b>Vacaciones:</b> las que has generado y no has disfrutado (30 días naturales al año, 2,5 por mes).</li><li><b>Pagas extra:</b> la parte generada desde la última que cobraste, si no las tienes prorrateadas.</li><li>Sobre el finiquito se aplican la Seguridad Social y el IRPF, como en una nómina.</li></ul><p>El finiquito no es lo mismo que la indemnización por despido, que solo se cobra en algunos despidos y al acabar un contrato temporal.</p></section>
${links(ESP.settlement)}`,
    faq: [{ q: '¿Me corresponde finiquito si me voy yo?', a: 'Sí. El finiquito se paga siempre, también en una baja voluntaria. Lo que no cobras si te vas tú es la indemnización.' }],
    crumbs: [CRUMB, ['Finiquito', null]],
  };
}

function severancePage() {
  const rowsHtml = [1, 2, 5, 10, 15, 20].map((y) => tr([`${y} ${y === 1 ? 'año' : 'años'}`, ...['improcedente', 'objetivo', 'temporal'].map((t) => eur0(esSeverance({ gross: 30000, years: y, type: t }).pay))])).join('');
  const ex = esSeverance({ gross: 30000, years: 5 });
  return {
    path: ESP.severance,
    title: 'Calculadora de indemnización por despido',
    h1: 'Calculadora de indemnización por despido',
    description: `Calcula la indemnización por despido improcedente (33 días por año), objetivo (20 días) o fin de contrato temporal (12 días). Con 30.000 € y 5 años, un despido improcedente son ${eur0(ex.pay)}.`,
    lead: 'Escribe tu salario bruto anual con pagas extra, tu antigüedad y el tipo de despido.',
    calc: calcForm('es-despido', [
      num('gross', 'Salario bruto anual', 30000, { ...eur, step: '500', help: 'Incluye pagas extra y complementos fijos.' }),
      num('years', 'Años trabajados', 5, { step: '1' }),
      num('months', 'Meses adicionales', 0, { step: '1' }),
      select('type', 'Tipo de despido', { improcedente: 'Improcedente (33 días por año)', objetivo: 'Objetivo o procedente (20 días por año)', temporal: 'Fin de contrato temporal (12 días por año)' }, 'improcedente'),
      num('before2012', 'De ellos, años antes del 12/02/2012', 0, { step: '0.5', help: 'En despido improcedente, ese periodo cuenta 45 días por año.' }),
    ], [
      head('Indemnización', 'pay', '<span data-out="days"></span> días de salario', '0 €'),
      brk([['Salario diario', 'daily'], ['Días por año trabajado', 'perYear'], ['Días de indemnización', 'days2'], ['Indemnización bruta', 'pay2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Indemnización con un sueldo de 30.000 €</h2>${table(['Antigüedad', 'Improcedente', 'Objetivo', 'Fin de contrato'], rowsHtml)}</section>
<section><h2>Topes y fiscalidad</h2><ul><li><b>Improcedente:</b> 33 días por año, con un máximo de 24 mensualidades (720 días). Si empezaste antes del 12/02/2012, ese tiempo cuenta a 45 días y el tope puede llegar a 42 mensualidades.</li><li><b>Objetivo:</b> 20 días por año, máximo 12 mensualidades.</li><li><b>Fin de contrato temporal:</b> 12 días por año.</li><li>La indemnización obligatoria está exenta de IRPF hasta 180.000 €.</li></ul></section>
${links(ESP.severance)}`,
    faq: [{ q: '¿Cuántos días por año me corresponden en un despido improcedente?', a: '33 días de salario por año trabajado, prorrateando por meses los periodos de menos de un año, con un tope de 24 mensualidades.' }],
    crumbs: [CRUMB, ['Indemnización por despido', null]],
  };
}

function unemploymentPage() {
  const rowsHtml = [12, 18, 24, 36, 48, 72].map((m) => { const r = esUnemployment({ base: 1800, months: m }); return tr([`${m} meses`, `${esNum(r.months)} meses`, eur0(r.first), eur0(r.total)]); }).join('');
  const ex = esUnemployment({ base: 1800, months: 36 });
  return {
    path: ESP.unemployment,
    title: 'Calculadora del paro: cuánto cobrarás y cuánto tiempo',
    h1: 'Calculadora del paro',
    description: `Calcula la prestación por desempleo: 70 % de tu base los primeros 6 meses, 60 % hasta el año y 50 % después, con los topes del IPREM. Con una base de 1.800 € cobras ${eur0(ex.first)} al mes al principio.`,
    lead: 'Escribe tu base de cotización media de los últimos 6 meses (aparece en tus nóminas), los meses cotizados y tus hijos.',
    calc: calcForm('es-paro', [
      num('base', 'Base de cotización media al mes', 1800, { ...eur, step: '50', help: 'Incluye la parte proporcional de pagas extra. Si no la sabes, usa tu bruto anual entre 12.' }),
      num('months', 'Meses cotizados en los últimos 6 años', 36, { step: '1' }),
      select('children', 'Hijos a cargo', { 0: 'Ninguno', 1: 'Uno', 2: 'Dos o más' }, 0),
    ], [
      head('Paro los primeros 6 meses', 'first', 'Durante <span data-out="duration"></span>', '0 €'),
      brk([['Del mes 7 al 12', 'second'], ['Desde el mes 13', 'third'], ['Mínimo', 'min'], ['Máximo', 'max'], ['Total de la prestación', 'total', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Duración según lo cotizado</h2>${table(['Cotizado (últimos 6 años)', 'Duración del paro', 'Primeros 6 meses', 'Total bruto'], rowsHtml)}<p class="note">Base de 1.800 €, sin hijos. Por cada 6 meses cotizados se cobran 2 meses de paro, hasta un máximo de 2 años.</p></section>
<section><h2>Topes de la prestación</h2><p>El paro se calcula con el IPREM (${eur0(ES.iprem)} al mes, ${eur2(ES.iprem * 7 / 6)} con pagas extra). Máximo: 175 % sin hijos, 200 % con uno y 225 % con dos o más. Mínimo: 80 % sin hijos y 107 % con hijos. Del paro se descuenta la cotización a la Seguridad Social y, si corresponde, el IRPF.</p></section>
${links(ESP.unemployment)}`,
    faq: [{ q: '¿Cuánto tiempo tengo que haber trabajado para cobrar el paro?', a: 'Al menos 360 días cotizados en los últimos 6 años. Con eso cobras 4 meses; el máximo son 2 años de paro con 6 años cotizados.' }],
    crumbs: [CRUMB, ['Paro', null]],
  };
}

// ---------------- dinero ----------------

function vatPage() {
  const rowsHtml = [10, 50, 100, 500, 1000, 5000].map((a) => tr([eur2(a), ...[21, 10, 4].map((r) => eur2(vat({ amount: a, rate: r }).gross)), eur2(vat({ amount: a, mode: 'remove' }).net)])).join('');
  return {
    path: ESP.vat,
    title: 'Calculadora de IVA: añadir o quitar el 21 %',
    h1: 'Calculadora de IVA',
    description: 'Añade el IVA a un precio o quítalo de un precio con IVA incluido. Tipos de España: 21 % general, 10 % reducido y 4 % superreducido.',
    lead: 'Escribe un importe, elige el tipo de IVA y si quieres sumarlo o quitarlo.',
    calc: calcForm('es-iva', [
      num('amount', 'Importe', 100, { ...eur, step: '0.01' }),
      select('rate', 'Tipo de IVA', { 21: '21 % (general)', 10: '10 % (reducido)', 4: '4 % (superreducido)' }, 21),
      select('mode', 'El importe es', { add: 'Sin IVA (sumar el IVA)', remove: 'Con IVA (quitar el IVA)' }, 'add'),
    ], [
      head('<span data-out="label">Precio con IVA</span>', 'headline', '', '0 €'),
      brk([['Base imponible (sin IVA)', 'net'], ['IVA', 'tax'], ['Total con IVA', 'gross', 'net']]),
    ]),
    body: `<section><h2>Tabla de IVA</h2>${table(['Sin IVA', 'Con 21 %', 'Con 10 %', 'Con 4 %', 'Sin el 21 % (si incluía IVA)'], rowsHtml)}</section>
<section><h2>Cómo calcular el IVA</h2><ul><li>Sumar el 21 %: multiplica por 1,21.</li><li>Quitar el 21 %: divide entre 1,21.</li><li>El 10 % se aplica, por ejemplo, a la hostelería, el transporte y la vivienda nueva; el 4 % al pan, la leche, los libros y los medicamentos.</li></ul></section>
${links(ESP.vat)}`,
    faq: [{ q: '¿Cómo se quita el IVA de un precio?', a: 'Divide el precio entre 1,21 (o 1,10 o 1,04 según el tipo). De 121 € con IVA, 100 € son la base y 21 € el IVA.' }],
    crumbs: [CRUMB, ['IVA', null]],
  };
}

function loanPage() {
  const ex = loan({ amount: 10000, ratePct: 7, months: 60 });
  const rowsHtml = [3000, 6000, 10000, 15000, 20000, 30000].map((a) => tr([eur0(a), ...[24, 48, 72].map((m) => eur2(loan({ amount: a, ratePct: 7, months: m }).payment))])).join('');
  return {
    path: ESP.loan,
    title: 'Calculadora de préstamos: cuota, TAE e intereses',
    h1: 'Calculadora de préstamos',
    description: `Calcula la cuota mensual de un préstamo personal o de coche, los intereses y la TAE con la comisión de apertura. 10.000 € a 5 años al 7 % son ${eur2(ex.payment)} al mes.`,
    lead: 'Escribe el importe, el tipo de interés (TIN), el plazo y la comisión de apertura.',
    calc: calcForm('es-loan', [
      num('amount', 'Importe del préstamo', 10000, { ...eur, step: '500' }),
      num('ratePct', 'Tipo de interés (TIN)', 7, { suffix: '%', step: '0.1' }),
      num('months', 'Plazo en meses', 60, { step: '6' }),
      num('feePct', 'Comisión de apertura', 0, { suffix: '%', step: '0.1' }),
    ], [
      head('Cuota mensual', 'payment', 'TAE <span data-out="effective"></span>', '0 €'),
      brk([['Intereses', 'interest'], ['Comisión de apertura', 'fee'], ['Coste total', 'cost'], ['Pagarás en total', 'total', 'net']]),
    ]),
    body: `<section><h2>Cuota mensual al 7 %</h2>${table(['Importe', '2 años', '4 años', '6 años'], rowsHtml)}</section>
<section><h2>TIN y TAE</h2><p>El TIN es el interés que cobra el banco. La TAE suma las comisiones y la frecuencia de pago, y sirve para comparar préstamos. Si un préstamo tiene comisión de apertura, su TAE es más alta que su TIN.</p></section>
${links(ESP.loan)}`,
    faq: [{ q: '¿Qué es mejor comparar, el TIN o la TAE?', a: 'La TAE, porque incluye las comisiones. Dos préstamos con el mismo TIN pueden tener TAE distintas.' }],
    crumbs: [CRUMB, ['Préstamos', null]],
  };
}

function compoundPage() {
  const ex = compound({ principal: 10000, monthly: 200, ratePct: 6, years: 20 });
  const rowsHtml = [3, 5, 7, 9].map((r) => tr([esPct(r, 0, true), ...[10, 20, 30].map((y) => eur0(compound({ principal: 10000, monthly: 200, ratePct: r, years: y }).balance))])).join('');
  return {
    path: ESP.compound,
    title: 'Calculadora de interés compuesto con aportaciones',
    h1: 'Calculadora de interés compuesto',
    description: `Mira cuánto crecen tus ahorros con el interés compuesto y aportaciones mensuales. 10.000 € más 200 € al mes al 6 % se convierten en unos ${eur0(ex.balance)} en 20 años.`,
    lead: 'Escribe tu capital inicial, cuánto ahorras al mes, la rentabilidad anual y los años.',
    calc: calcForm('es-compound', [
      num('principal', 'Capital inicial', 10000, { ...eur, step: '500' }),
      num('monthly', 'Aportación mensual', 200, { ...eur, step: '50' }),
      num('ratePct', 'Rentabilidad anual', 6, { suffix: '%', step: '0.1' }),
      num('years', 'Años', 20, { step: '1' }),
    ], [
      head('Capital final', 'balance', 'Has aportado <span data-out="contributed"></span>', '0 €'),
      brk([['Aportado', 'contributed2'], ['Intereses generados', 'interest', 'net']]),
      scheduleTable(['Año', 'Capital', 'Intereses acumulados']),
    ]),
    body: `<section><h2>10.000 € más 200 € al mes</h2>${table(['Rentabilidad', '10 años', '20 años', '30 años'], rowsHtml)}<p class="note">Antes de impuestos. Las ganancias del ahorro tributan en el IRPF entre el 19 % y el 30 %.</p></section>
<section><h2>Qué es el interés compuesto</h2><p>Es ganar intereses también sobre los intereses anteriores. Con el tiempo, el crecimiento se acelera. Regla del 72: divide 72 entre la rentabilidad para saber en cuántos años se duplica tu dinero (al 6 %, unos 12 años).</p></section>
${links(ESP.compound)}`,
    faq: [{ q: '¿Cuánto tarda en duplicarse mi dinero?', a: 'Divide 72 entre la rentabilidad anual. Al 4 % tarda unos 18 años; al 8 %, unos 9.' }],
    crumbs: [CRUMB, ['Interés compuesto', null]],
  };
}

export function buildSpainPages() {
  return [payPage(), irpfPage(), selfEmployedPage(), mortgagePage(), itpPage(), settlementPage(), severancePage(), unemploymentPage(), vatPage(), loanPage(), compoundPage()]
    .map((p) => ({ ...p, region: 'es', group: 'es' }));
}

export function spainMethodology() {
  return `<section id="spain"><h2>España (Spain, in Spanish)</h2><ul>
<li><b>Sources:</b> Ley 35/2006 del IRPF, Agencia Tributaria, Orden de cotización ${YEAR === 2027 ? '2026 (2027 pending)' : '2026'}, Seguridad Social (RETA 2026 tramos), Real Decreto-ley 38/2026 (2027 SMI deduction), Estatuto de los Trabajadores, Ley General de la Seguridad Social, SEPE, regional ITP laws.</li>
<li><b>Take-home pay and IRPF:</b> employee social security (contingencias comunes 4.70%, desempleo 1.55% or 1.60%, FP 0.10%, MEI) up to the base máxima, plus the worker's sixth of the cuota de solidaridad. IRPF uses the general combined scale (19–47%), 2,000 € of expenses, the art. 20 work-income reduction, personal and family minimums and the deduction for minimum-wage earners. Regional scales, other deductions and the withholding algorithm's rounding are not modelled.</li>
<li><b>Self-employed:</b> net monthly income minus 7% generic expenses picks the 2026 tramo; quota = minimum base × 31.5%.</li>
<li><b>Severance and unemployment:</b> daily salary = yearly gross / 365; unemployment benefit 70% / 60% / 50% of the base reguladora within IPREM limits (IPREM 600 € a month, 14 payments).</li></ul></section>`;
}
