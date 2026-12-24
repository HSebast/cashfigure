// Chile en español bajo /cl/: 9 calculadoras. Vocabulario de Chile (sueldo líquido, imponible, gratificación, finiquito, dividendo, pie).
// Cifras en src/cl-pe.js; páginas por monto en src/content/sueldos.js.
import { select, num } from '../forms.js';
import { SUELDOS } from '../data/sueldos.js';
import { CL, CL_CAP, CL_BONUS_CAP, clNetPay, clTax, clBonus, clOvertime, clSettlement, clMortgage, clp0, uf2, clPct } from '../cl-pe.js';
import { loan, compound, vat, esNum } from '../es-mx.js';
import { table, tr, calcForm, head, brk, warnP, scheduleTable, linkSection } from './es-common.js';

export const CLP = {
  pay: '/cl/calculadora-sueldo-liquido/',
  tax: '/cl/calculadora-impuesto-unico/',
  bonus: '/cl/calculadora-gratificacion-legal/',
  settlement: '/cl/calculadora-finiquito/',
  overtime: '/cl/calculadora-horas-extras/',
  vat: '/cl/calculadora-iva/',
  loan: '/cl/calculadora-credito-consumo/',
  mortgage: '/cl/calculadora-credito-hipotecario/',
  compound: '/cl/calculadora-interes-compuesto/',
};
export const CL_LINKS = [
  ['Sueldo líquido', CLP.pay], ['Tabla de bruto a líquido', SUELDOS.cl.net], ['Impuesto único', CLP.tax], ['Gratificación legal', CLP.bonus], ['Finiquito', CLP.settlement], ['Horas extras', CLP.overtime],
  ['IVA', CLP.vat], ['Crédito de consumo', CLP.loan], ['Crédito hipotecario', CLP.mortgage], ['Interés compuesto', CLP.compound],
];
const CRUMB = ['Chile', CLP.pay];
const links = (self) => linkSection(CL_LINKS, self);
const peso = { prefix: '$' };
const Y = CL.year;
const afpSelect = () => select('afp', 'AFP', Object.fromEntries(Object.entries(CL.afp).map(([k, [n, f]]) => [k, `${n} (${esNum(10 + f, 2)} %)`])), 'habitat');
const contractSelect = () => select('contract', 'Contrato', { indefinido: 'Indefinido', fijo: 'Plazo fijo u obra' }, 'indefinido');

export const clPayForm = (monthly = 1000000) => calcForm('cl-pay', [
  num('monthly', 'Sueldo bruto mensual', monthly, { ...peso, step: '10000', help: 'Imponible: sueldo base más gratificación y otros haberes.' }),
  afpSelect(), contractSelect(),
  num('bonus', 'Colación y movilización', 0, { ...peso, step: '5000', help: 'No pagan impuestos ni cotizaciones.' }),
], [
  head('Sueldo líquido', 'net', 'Descuentos: <span data-out="rate"></span> del bruto', '$0'),
  brk([['Sueldo bruto', 'monthly'], ['AFP', 'pension', 'tax'], ['Salud (7 %)', 'health', 'tax'], ['Seguro de cesantía', 'afc', 'tax'], ['Impuesto único', 'tax', 'tax'], ['Sueldo líquido', 'net2', 'net']]),
  '  <p class="meta">Líquido al año: <b data-out="yearly"></b> · Costo extra para la empresa: <b data-out="employer"></b> al mes</p>',
]);

function payPage() {
  const ex = clNetPay({ monthly: 1000000 });
  const list = [CL.minWage, 700000, 800000, 1000000, 1200000, 1500000, 2000000, 2500000, 3000000, 4000000, 5000000];
  return {
    path: CLP.pay,
    title: `Calculadora de sueldo líquido ${Y} en Chile`,
    h1: 'Calculadora de sueldo líquido',
    description: `Calcula tu sueldo líquido en Chile con AFP, salud, seguro de cesantía e impuesto único de ${Y}. Con $1.000.000 bruto recibes unos ${clp0(ex.net)}.`,
    lead: 'Escribe tu sueldo bruto mensual, elige tu AFP y verás cuánto llega a tu cuenta.',
    calc: clPayForm(),
    body: `<section><h2>Tabla de sueldo bruto a líquido</h2>${table(['Bruto', 'Líquido', 'AFP', 'Salud', 'Impuesto único'], list.map((m) => { const r = clNetPay({ monthly: m }); return tr([SUELDOS.cl.amounts.includes(m) ? `<a href="${SUELDOS.cl.net}${m}/">${clp0(m)}</a>` : clp0(m), `<b>${clp0(r.net)}</b>`, clp0(r.pension), clp0(r.health), clp0(r.tax.tax)]); }).join(''))}<p class="note">Con AFP Habitat y contrato indefinido. La primera fila es el ingreso mínimo mensual. Mira <a href="${SUELDOS.cl.net}">todos los sueldos, de bruto a líquido y de líquido a bruto</a>.</p></section>
<section><h2>Cómo se calcula el sueldo líquido</h2><ol><li><b>AFP:</b> 10 % para tu cuenta más la comisión de tu AFP.</li><li><b>Salud:</b> 7 % en Fonasa. En una Isapre pagas el valor de tu plan, si es mayor.</li><li><b>Seguro de cesantía:</b> 0,6 % si tu contrato es indefinido.</li><li><b>Impuesto único:</b> se calcula sobre lo que queda y solo se paga desde ${clp0(CL.tax[1][0] * CL.utm)} al mes.</li></ol><p>AFP y salud se cobran hasta un tope de 90 UF (${clp0(CL_CAP)}).</p></section>
<section><h2>Comisión de cada AFP</h2>${table(['AFP', 'Comisión', 'Descuento total', 'Líquido con $1.000.000'], Object.entries(CL.afp).map(([k, [n, f]]) => tr([n, clPct(f, 2, true), clPct(10 + f, 2, true), clp0(clNetPay({ monthly: 1000000, afp: k }).net)])).join(''))}</section>
${links(CLP.pay)}`,
    faq: [
      { q: '¿Cuánto es un millón de pesos bruto en líquido?', a: `Unos ${clp0(ex.net)} al mes con AFP Habitat y Fonasa.` },
      { q: '¿Cuál es el sueldo mínimo líquido?', a: `El ingreso mínimo es de ${clp0(CL.minWage)} brutos. Quedan unos ${clp0(clNetPay({ monthly: CL.minWage }).net)} líquidos, sin contar colación ni movilización.` },
    ],
    crumbs: [['Chile', null]],
  };
}

function taxPage() {
  const ex = clNetPay({ monthly: 2000000 });
  const T = CL.tax;
  return {
    path: CLP.tax,
    title: `Calculadora de impuesto único ${Y}: segunda categoría`,
    h1: 'Calculadora de impuesto único de segunda categoría',
    description: `Calcula el impuesto que descuentan de tu sueldo en Chile, con la tabla mensual del SII (UTM de ${clp0(CL.utm)}). Un sueldo bruto de $2.000.000 paga ${clp0(ex.tax.tax)}.`,
    lead: 'Escribe tu sueldo bruto y verás tu base tributable, tu tramo y el impuesto del mes.',
    calc: calcForm('cl-tax', [num('monthly', 'Sueldo bruto mensual', 2000000, { ...peso, step: '10000' }), afpSelect(), contractSelect()], [
      head('Impuesto único del mes', 'tax', 'Tramo del <span data-out="rate"></span>', '$0'),
      brk([['Sueldo bruto', 'monthly'], ['AFP, salud y cesantía', 'contributions'], ['Base tributable', 'base'], ['Cantidad a rebajar', 'rebate'], ['Impuesto', 'tax2', 'net']]),
      '  <p class="meta">Tasa efectiva: <b data-out="effective"></b> del sueldo bruto</p>',
    ]),
    body: `<section><h2>Tabla mensual del impuesto único</h2>${table(['Desde', 'Hasta', 'Factor', 'Rebaja'], T.map(([from, rate, minus], i) => tr([clp0(from * CL.utm), T[i + 1] ? clp0(T[i + 1][0] * CL.utm) : 'y más', rate ? clPct(rate, 1, true) : 'Exento', clp0(minus * CL.utm)])).join(''))}<p class="note">Tabla de ${CL.period}. Cambia cada mes con la UTM.</p></section>
<section><h2>Cómo se calcula</h2><p>Primero se restan del sueldo bruto las cotizaciones de AFP, salud y cesantía. Esa base se multiplica por el factor de su tramo y se resta la cantidad a rebajar. Subir de tramo nunca te deja con menos dinero: el factor más alto solo afecta a la parte que pasa el límite.</p></section>
${links(CLP.tax)}`,
    faq: [{ q: '¿Desde qué sueldo se paga impuesto en Chile?', a: `Desde una base tributable de ${clp0(T[1][0] * CL.utm)} al mes (13,5 UTM), que equivale a un sueldo bruto de unos ${clp0(Math.ceil(T[1][0] * CL.utm / (1 - 0.1127 - 0.07 - 0.006) / 1000) * 1000)}.` }],
    crumbs: [CRUMB, ['Impuesto único', null]],
  };
}

function bonusPage() {
  const ex = clBonus({ base: 700000 });
  return {
    path: CLP.bonus,
    title: `Calculadora de gratificación legal ${Y} en Chile`,
    h1: 'Calculadora de gratificación legal',
    description: `Calcula tu gratificación mensual: el 25 % del sueldo con tope de 4,75 ingresos mínimos al año (${clp0(CL_BONUS_CAP)} al mes en ${Y}).`,
    lead: 'Escribe tu sueldo base mensual y verás la gratificación y tu sueldo bruto total.',
    calc: calcForm('cl-bonus', [num('base', 'Sueldo base mensual', 700000, { ...peso, step: '10000' })], [
      head('Gratificación mensual', 'bonus', 'Al año: <span data-out="yearly"></span>', '$0'),
      brk([['Sueldo base', 'base'], ['25 % del sueldo', 'quarter'], ['Tope mensual', 'cap'], ['Sueldo bruto con gratificación', 'gross', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Gratificación según el sueldo base</h2>${table(['Sueldo base', 'Gratificación', 'Bruto total', 'Líquido'], [CL.minWage, 600000, 700000, 800000, 900000, 1000000, 1500000, 2000000].map((b) => { const r = clBonus({ base: b }); return tr([clp0(b), clp0(r.bonus), `<b>${clp0(r.gross)}</b>`, clp0(clNetPay({ monthly: r.gross }).net)]); }).join(''))}<p class="note">Desde un sueldo base de ${clp0(CL_BONUS_CAP * 4)} se llega al tope.</p></section>
<section><h2>Dos formas de pagarla</h2><ul><li><b>Artículo 50:</b> 25 % de lo que ganas en el año, con tope de 4,75 ingresos mínimos. La mayoría de las empresas la paga mes a mes.</li><li><b>Artículo 47:</b> el 30 % de las utilidades líquidas de la empresa, repartido entre los trabajadores.</li></ul></section>
${links(CLP.bonus)}`,
    faq: [{ q: '¿Cuál es el tope de la gratificación legal?', a: `${clp0(CL_BONUS_CAP)} al mes, con el ingreso mínimo de ${clp0(CL.minWage)}. Con un sueldo base de $700.000 la gratificación es de ${clp0(ex.bonus)}.` }],
    crumbs: [CRUMB, ['Gratificación legal', null]],
  };
}

function settlementPage() {
  const ex = clSettlement({ monthly: 1000000, years: 3 });
  return {
    path: CLP.settlement,
    title: 'Calculadora de finiquito Chile: indemnización y feriado',
    h1: 'Calculadora de finiquito',
    description: `Calcula tu finiquito en Chile: años de servicio, aviso previo, vacaciones y días trabajados. Con $1.000.000 y 3 años recibes unos ${clp0(ex.total)}.`,
    lead: 'Escribe tu sueldo, el tiempo trabajado y el motivo de salida.',
    calc: calcForm('cl-finiquito', [
      num('monthly', 'Última remuneración mensual', 1000000, { ...peso, step: '10000', help: 'Bruta, con gratificación mensual, sin horas extras.' }),
      select('reason', 'Motivo', { necesidades: 'Necesidades de la empresa', renuncia: 'Renuncia u otra causa sin indemnización' }, 'necesidades'),
      num('years', 'Años trabajados', 3, { step: '1' }), num('months', 'Meses extra', 0, { step: '1' }),
      select('notice', '¿Te avisaron con 30 días?', { no: 'No', yes: 'Sí' }, 'no'),
      num('daysWorked', 'Días trabajados sin pagar', 0, { step: '1' }),
      num('sinceMonths', 'Meses desde tu último aniversario', 6, { step: '1', help: 'Para las vacaciones proporcionales.' }),
      num('pendingDays', 'Vacaciones pendientes (días hábiles)', 0, { step: '1' }),
    ], [
      head('Total del finiquito', 'total', 'Montos brutos', '$0'),
      brk([['Años de servicio', 'severance'], ['Aviso previo', 'noticePay'], ['Vacaciones', 'holidays'], ['Días trabajados', 'salary'], ['Total', 'total2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Indemnización por años de servicio</h2>${table(['Años', 'Sueldo $700.000', 'Sueldo $1.000.000', 'Sueldo $1.500.000'], [1, 2, 3, 5, 8, 11].map((y) => tr([y, ...[700000, 1000000, 1500000].map((m) => clp0(clSettlement({ monthly: m, years: y }).severance))])).join(''))}<p class="note">Un mes por año, con un máximo de 11 años y un sueldo tope de 90 UF (${clp0(CL_CAP)}).</p></section>
<section><h2>Qué incluye el finiquito</h2><ul><li><b>Años de servicio:</b> 30 días de sueldo por cada año, si llevas al menos uno. Una fracción de más de 6 meses cuenta como otro año.</li><li><b>Aviso previo:</b> un mes de sueldo si no te avisaron con 30 días.</li><li><b>Vacaciones:</b> 1,25 días hábiles por mes trabajado. Al pagarlas se cuentan también los fines de semana; aquí se estiman.</li></ul><p>Si renuncias, cobras los días trabajados y las vacaciones. Si el despido fue injustificado, un tribunal puede subir la indemnización.</p></section>
${links(CLP.settlement)}`,
    faq: [{ q: '¿Cuánto me corresponde por 5 años de trabajo?', a: `Con un sueldo de $1.000.000, ${clp0(clSettlement({ monthly: 1000000, years: 5 }).severance)} por años de servicio, más un mes si no hubo aviso previo y las vacaciones pendientes.` }, { q: '¿El finiquito paga impuestos?', a: 'La indemnización legal por años de servicio no paga impuesto. Los días trabajados sí se tratan como sueldo.' }],
    crumbs: [CRUMB, ['Finiquito', null]],
  };
}

function overtimePage() {
  const ex = clOvertime({ base: 800000, hours: 10 });
  return {
    path: CLP.overtime,
    title: `Calculadora de horas extras ${Y}: jornada de 42 horas`,
    h1: 'Calculadora de horas extras',
    description: `Calcula el valor de tus horas extras en Chile con recargo del 50 % y jornada de 42 horas. Con un sueldo base de $800.000 cada hora extra vale ${clp0(ex.extra)}.`,
    lead: 'Escribe tu sueldo base, tu jornada semanal y las horas extras del mes.',
    calc: calcForm('cl-overtime', [
      num('base', 'Sueldo base mensual', 800000, { ...peso, step: '10000' }), num('hours', 'Horas extras en el mes', 10, { step: '1' }),
      num('week', 'Jornada semanal (horas)', CL.week, { step: '1' }), num('surcharge', 'Recargo', CL.overtime, { suffix: '%', step: '5' }),
    ], [head('Pago por horas extras', 'pay', '<span data-out="extra"></span> por hora extra', '$0'), brk([['Hora normal', 'hour'], ['Hora extra', 'extra2'], ['Factor sobre el sueldo base', 'factor', 'net']])]),
    body: `<section><h2>Valor de la hora extra según el sueldo</h2>${table(['Sueldo base', 'Hora normal', 'Hora extra 50 %', '10 horas extras'], [CL.minWage, 600000, 700000, 800000, 1000000, 1200000, 1500000].map((b) => { const r = clOvertime({ base: b, hours: 10 }); return tr([clp0(b), clp0(r.hour), `<b>${clp0(r.extra)}</b>`, clp0(r.pay)]); }).join(''))}</section>
<section><h2>Cómo se calcula</h2><p>El sueldo base se divide en 30, se multiplica por 28 y se divide por las horas de cuatro semanas (168 con 42 horas semanales). A ese valor se le suma al menos un 50 %. En la práctica, multiplica tu sueldo base por 0,0083333.</p><p>El máximo son 2 horas extras al día. La jornada bajó a 42 horas en abril de 2026 y bajará a 40 en abril de 2028, así que cada hora valdrá más.</p></section>
${links(CLP.overtime)}`,
    faq: [{ q: '¿Cuál es el factor de hora extra con 42 horas?', a: `0,0083333 con recargo del 50 %. Con un sueldo base de $800.000, cada hora extra vale ${clp0(ex.extra)}.` }],
    crumbs: [CRUMB, ['Horas extras', null]],
  };
}

function vatPage() {
  return {
    path: CLP.vat,
    title: 'Calculadora de IVA Chile: agregar o quitar el 19 %',
    h1: 'Calculadora de IVA',
    description: 'Agrega el IVA del 19 % a un valor neto o sácalo de un precio total. Sirve para boletas y facturas en Chile.',
    lead: 'Escribe un monto y elige si quieres agregar o quitar el IVA.',
    calc: calcForm('cl-iva', [
      num('amount', 'Monto', 10000, { ...peso, step: '100' }), select('mode', 'El monto es', { add: 'Neto (agregar IVA)', remove: 'Total con IVA (quitar IVA)' }, 'add'), select('rate', 'Tasa', { 19: '19 %' }, 19),
    ], [head('<span data-out="label">Total con IVA</span>', 'headline', '', '$0'), brk([['Neto', 'net'], ['IVA', 'tax'], ['Total', 'gross', 'net']])]),
    body: `<section><h2>Tabla de IVA</h2>${table(['Monto', 'Si es neto: total', 'Si es total: neto', 'IVA incluido'], [1000, 5000, 10000, 50000, 100000, 500000, 1000000].map((a) => { const x = vat({ amount: a, mode: 'remove', rate: 19 }); return tr([clp0(a), clp0(vat({ amount: a, rate: 19 }).gross), clp0(x.net), clp0(x.tax)]); }).join(''))}</section>
<section><h2>Cómo sacar el IVA</h2><ul><li>De neto a total: multiplica por 1,19.</li><li>De total a neto: divide por 1,19.</li><li>El IVA es la diferencia entre los dos.</li></ul></section>
${links(CLP.vat)}`,
    faq: [{ q: '¿Cómo saco el IVA de $11.900?', a: 'Divide por 1,19: el neto son $10.000 y el IVA $1.900.' }],
    crumbs: [CRUMB, ['IVA', null]],
  };
}

function loanPage() {
  const f = (amount, months, ratePct = 24) => loan({ amount, ratePct, months, feePct: 0.8 });
  const ex = f(3000000, 24);
  return {
    path: CLP.loan,
    title: 'Calculadora de crédito de consumo: cuota y CAE',
    h1: 'Calculadora de crédito de consumo',
    description: `Calcula la cuota mensual, los intereses y el CAE aproximado de un crédito de consumo en Chile. $3.000.000 a 24 meses al 2 % mensual son ${clp0(ex.payment)} al mes.`,
    lead: 'Escribe el monto, la tasa mensual y el número de cuotas.',
    calc: calcForm('cl-loan', [
      num('amount', 'Monto del crédito', 3000000, { ...peso, step: '100000' }), num('monthlyRate', 'Tasa de interés mensual', 2, { suffix: '%', step: '0.05' }),
      num('months', 'Número de cuotas', 24, { step: '6' }), num('feePct', 'Impuesto y gastos iniciales', 0.8, { suffix: '%', step: '0.1', help: 'El impuesto de timbres es de hasta 0,8 % del monto.' }),
    ], [head('Cuota mensual', 'payment', 'CAE aproximado: <span data-out="effective"></span>', '$0'), brk([['Intereses', 'interest'], ['Impuesto y gastos', 'fee'], ['Costo del crédito', 'cost'], ['Costo total', 'total', 'net']])]),
    body: `<section><h2>Cuota según el monto, al 2 % mensual</h2>${table(['Monto', '12 cuotas', '24 cuotas', '36 cuotas', '48 cuotas'], [500000, 1000000, 2000000, 3000000, 5000000, 10000000].map((a) => tr([clp0(a), ...[12, 24, 36, 48].map((n) => clp0(f(a, n).payment))])).join(''))}<p class="note">Sin seguros. La tasa depende del banco y de tu historial.</p></section>
<section><h2>Qué mirar antes de firmar</h2><p>Compara el CAE (Carga Anual Equivalente) y el costo total del crédito, no solo la cuota. El CAE junta intereses, gastos y seguros en una sola cifra. Un plazo más largo baja la cuota, pero pagas más intereses.</p></section>
${links(CLP.loan)}`,
    faq: [{ q: '¿Qué es el CAE?', a: 'La Carga Anual Equivalente: un porcentaje anual que incluye intereses, impuesto, gastos y seguros. Con montos y plazos iguales, el crédito con menor CAE es el más barato.' }],
    crumbs: [CRUMB, ['Crédito de consumo', null]],
  };
}

function mortgagePage() {
  const ex = clMortgage({});
  return {
    path: CLP.mortgage,
    title: 'Calculadora de crédito hipotecario Chile: dividendo en UF',
    h1: 'Calculadora de crédito hipotecario',
    description: `Calcula el dividendo de tu crédito hipotecario en UF y en pesos, el pie y la renta que te piden. 3.000 UF con 20 % de pie a 25 años son unos ${clp0(ex.pesos)} al mes.`,
    lead: 'Escribe el valor de la propiedad en UF, el pie, la tasa y el plazo.',
    calc: calcForm('cl-mortgage', [
      num('price', 'Valor de la propiedad', 3000, { suffix: 'UF', step: '100' }), num('downPct', 'Pie', 20, { suffix: '%', step: '5' }),
      num('ratePct', 'Tasa de interés anual', CL.mortgageRate, { suffix: '%', step: '0.1' }), select('years', 'Plazo', { 15: '15 años', 20: '20 años', 25: '25 años', 30: '30 años' }, 25),
      num('uf', 'Valor de la UF', CL.uf, { ...peso, step: '0.01', help: 'Fin de diciembre de 2026. Cambia cada día.' }),
    ], [head('Dividendo mensual', 'pesos', '<span data-out="payment"></span> al mes', '$0'), brk([['Pie', 'down'], ['Pie en pesos', 'downPesos'], ['Monto del crédito', 'loan'], ['Intereses totales', 'interest'], ['Renta recomendada', 'income', 'net']])]),
    body: `<section><h2>Dividendo según el valor de la propiedad</h2>${table(['Valor', 'Pie 20 %', '20 años', '25 años', '30 años'], [2000, 2500, 3000, 4000, 5000, 7000].map((p) => tr([`${esNum(p)} UF`, clp0(clMortgage({ price: p }).downPesos), ...[20, 25, 30].map((y) => clp0(clMortgage({ price: p, years: y }).pesos))])).join(''))}<p class="note">Ejemplo con una tasa del ${esNum(CL.mortgageRate, 1)} % anual, sin seguros de incendio y desgravamen. Pide la tasa del día a tu banco.</p></section>
<section><h2>Lo que piden los bancos</h2><ul><li>Un pie del 20 %, aunque algunos financian más.</li><li>Un dividendo que no pase de un cuarto de tu renta líquida.</li><li>Dinero para tasación, estudio de títulos, notaría y Conservador de Bienes Raíces.</li></ul><p>El dividendo está en UF, así que en pesos sube con la inflación.</p></section>
${links(CLP.mortgage)}`,
    faq: [{ q: '¿Qué renta necesito para una casa de 3.000 UF?', a: `Con 20 % de pie y 25 años, unos ${clp0(ex.income)} líquidos al mes, cuatro veces el dividendo.` }],
    crumbs: [CRUMB, ['Crédito hipotecario', null]],
  };
}

function compoundPage() {
  const o = { principal: 500000, monthly: 50000 };
  const ex = compound({ ...o, ratePct: 6, years: 20 });
  return {
    path: CLP.compound,
    title: 'Calculadora de interés compuesto en pesos chilenos',
    h1: 'Calculadora de interés compuesto',
    description: `Calcula cuánto crecen tus ahorros con interés compuesto. $500.000 más $50.000 al mes al 6 % anual se convierten en unos ${clp0(ex.balance)} en 20 años.`,
    lead: 'Escribe tu ahorro inicial, el aporte mensual, la rentabilidad y los años.',
    calc: calcForm('cl-compound', [num('principal', 'Ahorro inicial', o.principal, { ...peso, step: '10000' }), num('monthly', 'Aporte mensual', o.monthly, { ...peso, step: '5000' }), num('ratePct', 'Rentabilidad anual', 6, { suffix: '%', step: '0.1' }), num('years', 'Años', 20, { step: '1' })],
      [head('Total al final', 'balance', 'Aportaste <span data-out="contributed"></span>', '$0'), brk([['Aportado', 'contributed2'], ['Ganancia', 'interest', 'net']]), scheduleTable(['Año', 'Saldo', 'Ganancia acumulada'])]),
    body: `<section><h2>$500.000 más $50.000 al mes</h2>${table(['Rentabilidad', '5 años', '10 años', '20 años'], [4, 6, 8, 10].map((r) => tr([clPct(r, 0, true), ...[5, 10, 20].map((y) => clp0(compound({ ...o, ratePct: r, years: y }).balance))])).join(''))}<p class="note">Antes de impuestos, comisiones e inflación.</p></section>
<section><h2>Dónde se usa</h2><p>Los depósitos a plazo que renuevas, los fondos mutuos y el APV crecen con interés compuesto: cada año ganas también sobre lo ganado antes. Regla del 72: divide 72 por la tasa y tendrás los años que tarda en duplicarse tu dinero.</p></section>
${links(CLP.compound)}`,
    faq: [{ q: '¿En cuánto tiempo se duplica mi dinero al 6 %?', a: 'En unos 12 años, según la regla del 72 (72 / 6 = 12).' }],
    crumbs: [CRUMB, ['Interés compuesto', null]],
  };
}

export const buildChilePages = () => [payPage(), taxPage(), bonusPage(), settlementPage(), overtimePage(), vatPage(), loanPage(), mortgagePage(), compoundPage()].map((p) => ({ ...p, region: 'cl', group: 'cl' }));

export const chileMethodology = () => `<section id="chile"><h2>Chile (in Spanish)</h2><ul>
<li><b>Sources:</b> SII monthly impuesto único table (UTM $${esNum(CL.utm)}, December ${Y}), Superintendencia de Pensiones AFP fees and caps (90 UF, 135.2 UF for unemployment insurance), Dirección del Trabajo and Código del Trabajo (minimum wage ${clp0(CL.minWage)}, 42-hour week).</li>
<li><b>Take-home pay:</b> taxable gross less AFP (10% plus fee), 7% health, 0.6% unemployment insurance on open-ended contracts, and impuesto único on the rest. Isapre plans above 7% are not modelled.</li>
<li><b>Finiquito:</b> 30 days per year up to 11 years, pay capped at 90 UF, one month in place of notice, and holidays of 1.25 working days a month turned into calendar days at 7/5.</li>
<li><b>Overtime:</b> pay / 30 × 28 / (4 × weekly hours), plus 50%.</li>
</ul></section>`;
