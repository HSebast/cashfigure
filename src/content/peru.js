// Perú en español bajo /pe/: 10 calculadoras. Vocabulario de Perú (planilla, quinta categoría, gratificación, CTS, cuota inicial).
// Cifras en src/cl-pe.js; páginas por monto en src/content/sueldos.js.
import { select, num } from '../forms.js';
import { SUELDOS } from '../data/sueldos.js';
import { PE, PE_FAMILY, peNetPay, peTax, peBonus, peCts, peSettlement, peOvertime, peLoan, peMortgage, pen0, pen2, pePct } from '../cl-pe.js';
import { compound, vat, mxNum } from '../es-mx.js';
import { table, tr, calcForm, head, brk, warnP, scheduleTable, linkSection } from './es-common.js';

export const PEP = {
  pay: '/pe/calculadora-sueldo-neto/',
  tax: '/pe/calculadora-renta-quinta-categoria/',
  bonus: '/pe/calculadora-gratificacion/',
  cts: '/pe/calculadora-cts/',
  settlement: '/pe/calculadora-liquidacion/',
  overtime: '/pe/calculadora-horas-extras/',
  vat: '/pe/calculadora-igv/',
  loan: '/pe/calculadora-prestamos/',
  mortgage: '/pe/calculadora-credito-hipotecario/',
  compound: '/pe/calculadora-interes-compuesto/',
};
export const PE_LINKS = [
  ['Sueldo neto', PEP.pay], ['Tabla de bruto a neto', SUELDOS.pe.net], ['Renta de quinta', PEP.tax], ['Gratificación', PEP.bonus], ['CTS', PEP.cts], ['Liquidación', PEP.settlement], ['Horas extras', PEP.overtime],
  ['IGV', PEP.vat], ['Préstamos', PEP.loan], ['Crédito hipotecario', PEP.mortgage], ['Interés compuesto', PEP.compound],
];
const CRUMB = ['Perú', PEP.pay];
const links = (self) => linkSection(PE_LINKS, self);
const sol = { prefix: 'S/' };
const Y = PE.year;
const pensionSelect = () => select('pension', 'Sistema de pensiones', Object.fromEntries(Object.entries(PE.pension).map(([k, [n]]) => [k, n])), 'saldo');
const familySelect = () => select('family', 'Asignación familiar', { no: 'No', yes: `Sí (${pen0(PE_FAMILY)})` }, 'no');
const salary = (v = 3000) => num('monthly', 'Sueldo bruto mensual', v, { ...sol, step: '50' });

export const pePayForm = (monthly = 3000) => calcForm('pe-pay', [salary(monthly), pensionSelect(), familySelect()], [
  head('Sueldo neto mensual', 'net', '<span data-out="fortnight"></span> por quincena', 'S/ 0'),
  brk([['Sueldo bruto', 'monthly'], ['Aporte a la pensión', 'fund', 'tax'], ['Comisión de la AFP', 'fee', 'tax'], ['Prima de seguro', 'insurance', 'tax'], ['Renta de quinta', 'tax', 'tax'], ['Sueldo neto', 'net2', 'net']]),
  '  <p class="meta">Descuentos: <b data-out="rate"></b> del sueldo · EsSalud que paga tu empleador: <b data-out="essalud"></b></p>',
]);

function payPage() {
  const ex = peNetPay({ monthly: 3000 });
  return {
    path: PEP.pay,
    title: `Calculadora de sueldo neto ${Y} en Perú: AFP y ONP`,
    h1: 'Calculadora de sueldo neto',
    description: `Calcula tu sueldo neto en Perú con AFP u ONP y renta de quinta categoría de ${Y}. Con S/ 3,000 brutos en una AFP recibes unos ${pen0(ex.net)} al mes.`,
    lead: 'Escribe tu sueldo bruto, elige AFP u ONP y verás cuánto recibes cada mes.',
    calc: pePayForm(),
    body: `<section><h2>Tabla de sueldo bruto a neto</h2>${table(['Bruto', 'Neto con AFP', 'Neto con ONP', 'Renta de quinta'], [PE.minWage, 1500, 2000, 2500, 3000, 4000, 5000, 7000, 10000, 15000].map((m) => { const r = peNetPay({ monthly: m }); return tr([SUELDOS.pe.amounts.includes(m) ? `<a href="${SUELDOS.pe.net}${m}/">${pen0(m)}</a>` : pen0(m), `<b>${pen0(r.net)}</b>`, pen0(peNetPay({ monthly: m, pension: 'onp' }).net), pen0(r.tax.monthly)]); }).join(''))}<p class="note">AFP con comisión por saldo, sin asignación familiar. La primera fila es la remuneración mínima vital. Mira <a href="${SUELDOS.pe.net}">todos los sueldos, de bruto a neto y de neto a bruto</a>.</p></section>
<section><h2>Qué te descuentan</h2><ul><li><b>ONP:</b> 13 % del sueldo.</li><li><b>AFP:</b> 10 % para tu fondo, ${mxNum(PE.insurance, 2)} % de seguro y, si tienes comisión por flujo, entre 1.47 % y 1.69 % más.</li><li><b>Tipo de comisión:</b> por saldo se cobra de tu fondo y no de tu sueldo; por flujo sale de tu sueldo. Tu boleta o tu AFP te dicen cuál tienes.</li><li><b>Renta de quinta:</b> solo si ganas más de 7 UIT al año, unos ${pen0(PE.exemptUit * PE.uit / 14)} al mes con dos gratificaciones.</li></ul><p>EsSalud (9 %) lo paga tu empleador y no sale de tu sueldo.</p></section>
${links(PEP.pay)}`,
    faq: [
      { q: '¿Cuánto me descuentan de un sueldo de S/ 3,000?', a: `${pen0(ex.deductions)} al mes en una AFP con comisión por saldo, y ${pen0(peNetPay({ monthly: 3000, pension: 'onp' }).deductions)} en la ONP.` },
      { q: '¿Cuánto es el sueldo mínimo neto en Perú?', a: `La remuneración mínima es de ${pen0(PE.minWage)}. Con ONP recibes ${pen0(peNetPay({ monthly: PE.minWage, pension: 'onp' }).net)} y con AFP por saldo ${pen0(peNetPay({ monthly: PE.minWage }).net)}.` },
    ],
    crumbs: [['Perú', null]],
  };
}

function taxPage() {
  const ex = peTax({ monthly: 5000 });
  let from = 0;
  return {
    path: PEP.tax,
    title: `Calculadora de renta de quinta categoría ${Y}`,
    h1: 'Calculadora de renta de quinta categoría',
    description: `Calcula tu impuesto a la renta de quinta categoría en Perú con la UIT de ${pen0(PE.uit)}. Con S/ 5,000 al mes y dos gratificaciones pagas ${pen0(ex.tax)} al año.`,
    lead: 'Escribe tu sueldo mensual y verás el impuesto del año y la retención de cada mes.',
    calc: calcForm('pe-tax', [salary(5000), select('pays', 'Sueldos al año', { 14: '14 (con dos gratificaciones)', 12: '12 (sin gratificaciones)' }, 14), num('extra', 'Bonos y utilidades del año', 0, { ...sol, step: '100' })], [
      head('Retención mensual', 'monthly', 'Al año: <span data-out="tax"></span>', 'S/ 0'),
      brk([['Ingreso anual', 'gross'], ['Deducción de 7 UIT', 'exempt'], ['Renta neta', 'base'], ['Tasa más alta que pagas', 'marginal'], ['Impuesto del año', 'tax2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Tasas de quinta categoría</h2>${table(['Renta neta anual', 'Hasta', 'Tasa'], PE.tax.map(([to, rate]) => { const row = tr([`Desde ${from} UIT (${pen0(from * PE.uit)})`, to === Infinity ? 'y más' : `${to} UIT (${pen0(to * PE.uit)})`, `${rate} %`]); from = to; return row; }).join(''))}<p class="note">Después de restar 7 UIT (${pen0(PE.exemptUit * PE.uit)}).</p></section>
<section><h2>Impuesto según el sueldo</h2>${table(['Sueldo mensual', 'Al año (14 sueldos)', 'Impuesto anual', 'Al mes'], [2500, 3000, 4000, 5000, 7000, 10000, 15000].map((m) => { const r = peTax({ monthly: m }); return tr([pen0(m), pen0(r.gross), pen0(r.tax), `<b>${pen0(r.monthly)}</b>`]); }).join(''))}<p class="note">Reparte el impuesto en 12 partes iguales. En tu boleta el monto cambia un poco durante el año, porque la SUNAT usa divisores distintos según el mes.</p></section>
${links(PEP.tax)}`,
    faq: [{ q: '¿Desde qué sueldo se paga quinta categoría?', a: `Desde unos ${pen0(PE.exemptUit * PE.uit / 14)} al mes con dos gratificaciones: 7 UIT al año, que son ${pen0(PE.exemptUit * PE.uit)}.` }, { q: '¿Puedo pagar menos?', a: 'Sí. En la declaración anual puedes restar hasta 3 UIT más por gastos como alquiler, restaurantes, médicos y EsSalud de trabajadores del hogar, con comprobante electrónico.' }],
    crumbs: [CRUMB, ['Renta de quinta', null]],
  };
}

function bonusPage() {
  const ex = peBonus({ monthly: 3000 });
  return {
    path: PEP.bonus,
    title: 'Calculadora de gratificación en Perú: julio y diciembre',
    h1: 'Calculadora de gratificación',
    description: `Calcula tu gratificación de julio o diciembre con la bonificación del 9 %. Con un sueldo de S/ 3,000 y el semestre completo recibes ${pen0(ex.total)}.`,
    lead: 'Escribe tu sueldo y los meses completos que trabajaste en el semestre.',
    calc: calcForm('pe-bonus', [salary(), num('months', 'Meses completos en el semestre', 6, { step: '1', help: 'Enero a junio, o julio a diciembre. Máximo 6.' }), familySelect(), select('eps', 'Seguro de salud', { no: 'EsSalud (9 %)', yes: 'EPS (6.75 %)' }, 'no')], [
      head('Gratificación a recibir', 'total', '', 'S/ 0'), brk([['Remuneración computable', 'pay'], ['Gratificación', 'bonus'], ['Bonificación extraordinaria', 'extra', 'net']]),
    ]),
    body: `<section><h2>Gratificación según el sueldo y los meses</h2>${table(['Sueldo', '6 meses', '5 meses', '3 meses', '1 mes'], [PE.minWage, 1500, 2000, 2500, 3000, 4000, 5000].map((m) => tr([pen0(m), ...[6, 5, 3, 1].map((n) => pen0(peBonus({ monthly: m, months: n }).total))])).join(''))}<p class="note">Con la bonificación extraordinaria del 9 %.</p></section>
<section><h2>Lo que debes saber</h2><ul><li>Se paga hasta el 15 de julio y el 15 de diciembre.</li><li>No tiene descuento de AFP ni ONP. Solo cuenta para la renta de quinta.</li><li>En una microempresa del régimen REMYPE no hay gratificación, y en una pequeña empresa es de medio sueldo.</li></ul></section>
${links(PEP.bonus)}`,
    faq: [{ q: '¿Cuánto es la gratificación si trabajé 3 meses?', a: `La mitad de un sueldo más el 9 %. Con S/ 3,000 son ${pen0(peBonus({ monthly: 3000, months: 3 }).total)}.` }],
    crumbs: [CRUMB, ['Gratificación', null]],
  };
}

function ctsPage() {
  const ex = peCts({ monthly: 3000 });
  return {
    path: PEP.cts,
    title: 'Calculadora de CTS en Perú: depósito de mayo y noviembre',
    h1: 'Calculadora de CTS',
    description: `Calcula tu CTS de mayo o noviembre con el sexto de la gratificación. Con un sueldo de S/ 3,000 y seis meses completos te depositan ${pen0(ex.total)}.`,
    lead: 'Escribe tu sueldo y los meses y días trabajados en el semestre.',
    calc: calcForm('pe-cts', [salary(), num('months', 'Meses completos', 6, { step: '1', help: 'De mayo a octubre, o de noviembre a abril. Máximo 6.' }), num('days', 'Días extra', 0, { step: '1' }), familySelect()], [
      head('Depósito de CTS', 'total', '', 'S/ 0'), brk([['Sueldo computable', 'pay'], ['Sexto de la gratificación', 'sixth'], ['Base de la CTS', 'base'], ['Por los meses', 'byMonths'], ['Por los días', 'byDays', 'net']]),
    ]),
    body: `<section><h2>CTS según el sueldo</h2>${table(['Sueldo', '6 meses', '4 meses', '2 meses'], [PE.minWage, 1500, 2000, 2500, 3000, 4000, 5000, 7000].map((m) => tr([pen0(m), ...[6, 4, 2].map((n) => pen0(peCts({ monthly: m, months: n }).total))])).join(''))}</section>
<section><h2>Cómo se calcula la CTS</h2><p>Se suma tu sueldo y un sexto de la última gratificación. Esa base se divide entre 12 y se multiplica por los meses del semestre. Cada día suelto vale la base dividida entre 360.</p><p>El depósito se hace hasta el 15 de mayo y el 15 de noviembre. En las microempresas del REMYPE no hay CTS, y en las pequeñas empresas es la mitad.</p></section>
${links(PEP.cts)}`,
    faq: [{ q: '¿Cuánto es la CTS con un sueldo de S/ 3,000?', a: `${pen0(ex.total)} por seis meses completos: (3,000 + 500) / 12 × 6.` }],
    crumbs: [CRUMB, ['CTS', null]],
  };
}

function settlementPage() {
  const ex = peSettlement({});
  return {
    path: PEP.settlement,
    title: 'Calculadora de liquidación en Perú: beneficios sociales',
    h1: 'Calculadora de liquidación de beneficios sociales',
    description: `Calcula tu liquidación en Perú: CTS trunca, gratificación trunca, vacaciones truncas e indemnización por despido arbitrario. Montos brutos y fórmula de cada parte.`,
    lead: 'Escribe tu sueldo, los meses de cada beneficio y si renunciaste o te despidieron.',
    calc: calcForm('pe-liquidacion', [
      salary(), familySelect(),
      num('ctsMonths', 'Meses desde el último depósito de CTS', 3, { step: '1' }), num('bonusMonths', 'Meses completos desde enero o julio', 3, { step: '1', help: 'Para la gratificación trunca.' }),
      num('holidayMonths', 'Meses desde tu último aniversario', 6, { step: '1', help: 'Para las vacaciones truncas.' }), num('pendingDays', 'Días de vacaciones pendientes', 0, { step: '1' }),
      select('reason', 'Motivo de salida', { renuncia: 'Renuncia o fin de contrato', despido: 'Despido arbitrario (contrato indefinido)' }, 'renuncia'),
      num('years', 'Años trabajados', 2, { step: '1' }), num('months', 'Meses extra', 0, { step: '1' }),
    ], [
      head('Total de la liquidación', 'total', 'Monto bruto', 'S/ 0'),
      brk([['CTS trunca', 'cts'], ['Gratificación trunca', 'bonus'], ['Bonificación del 9 %', 'extra'], ['Vacaciones', 'holidays'], ['Indemnización', 'severance'], ['Total', 'total2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Indemnización por despido arbitrario</h2>${table(['Años', 'Sueldo S/ 2,000', 'Sueldo S/ 3,000', 'Sueldo S/ 5,000'], [1, 2, 3, 5, 8, 10].map((y) => tr([y, ...[2000, 3000, 5000].map((m) => pen0(peSettlement({ monthly: m, years: y, reason: 'despido' }).severance))])).join(''))}<p class="note">Un sueldo y medio por año, con un máximo de 12 sueldos, para contratos indefinidos en el régimen general.</p></section>
<section><h2>Qué incluye</h2><ul><li><b>CTS trunca:</b> desde el último depósito.</li><li><b>Gratificación trunca:</b> un sexto del sueldo por mes completo, más el 9 %.</li><li><b>Vacaciones truncas:</b> un doceavo del sueldo por mes. Tienen descuento de AFP u ONP.</li></ul><p>El empleador debe pagar dentro de las 48 horas de tu último día.</p></section>
${links(PEP.settlement)}`,
    faq: [{ q: '¿Cuánto me toca si renuncio?', a: `Con S/ 3,000, 3 meses de CTS, 3 de gratificación y 6 de vacaciones, unos ${pen0(ex.total)} brutos. Al renunciar no hay indemnización.` }],
    crumbs: [CRUMB, ['Liquidación', null]],
  };
}

function overtimePage() {
  const ex = peOvertime({});
  return {
    path: PEP.overtime,
    title: 'Calculadora de horas extras en Perú: 25 % y 35 %',
    h1: 'Calculadora de horas extras',
    description: `Calcula tus horas extras en Perú: 25 % más las dos primeras del día y 35 % desde la tercera. Con S/ 3,000 cada hora extra vale desde ${pen2(ex.hour25)}.`,
    lead: 'Escribe tu sueldo y cuántas horas extras hiciste en el mes.',
    calc: calcForm('pe-overtime', [salary(), num('first', 'Horas al 25 % (dos primeras de cada día)', 10, { step: '1' }), num('later', 'Horas al 35 % (desde la tercera)', 0, { step: '1' })], [
      head('Pago por horas extras', 'total', '', 'S/ 0'), brk([['Hora normal', 'hour'], ['Hora extra al 25 %', 'hour25'], ['Hora extra al 35 %', 'hour35'], ['Pago al 25 %', 'pay25'], ['Pago al 35 %', 'pay35', 'net']]),
    ]),
    body: `<section><h2>Valor de la hora extra según el sueldo</h2>${table(['Sueldo', 'Hora normal', 'Al 25 %', 'Al 35 %'], [PE.minWage, 1500, 2000, 2500, 3000, 4000, 5000].map((m) => { const r = peOvertime({ monthly: m }); return tr([pen0(m), pen2(r.hour), pen2(r.hour25), pen2(r.hour35)]); }).join(''))}</section>
<section><h2>Cómo se calcula</h2><p>Divide tu sueldo entre 30 días y entre 8 horas: esa es tu hora normal. Las dos primeras horas extras del día se pagan con un 25 % más y las siguientes con un 35 % más. El trabajo en feriado o en tu día de descanso, sin descanso a cambio, se paga con un 100 % más.</p></section>
${links(PEP.overtime)}`,
    faq: [{ q: '¿Cuánto vale una hora extra con el sueldo mínimo?', a: `${pen2(peOvertime({ monthly: PE.minWage }).hour25)} las dos primeras del día y ${pen2(peOvertime({ monthly: PE.minWage }).hour35)} las siguientes.` }],
    crumbs: [CRUMB, ['Horas extras', null]],
  };
}

function vatPage() {
  return {
    path: PEP.vat,
    title: 'Calculadora de IGV: agregar o quitar el 18 %',
    h1: 'Calculadora de IGV',
    description: 'Agrega el IGV del 18 % a un valor de venta o sácalo de un precio total. Sirve para boletas y facturas en Perú.',
    lead: 'Escribe un monto y elige si quieres agregar o quitar el IGV.',
    calc: calcForm('pe-igv', [num('amount', 'Monto', 100, { ...sol, step: '0.01' }), select('mode', 'El monto es', { add: 'Sin IGV (agregar)', remove: 'Con IGV (quitar)' }, 'add'), select('rate', 'Tasa', { 18: '18 %' }, 18)], [
      head('<span data-out="label">Precio con IGV</span>', 'headline', '', 'S/ 0'), brk([['Valor de venta', 'net'], ['IGV', 'tax'], ['Precio de venta', 'gross', 'net']]),
    ]),
    body: `<section><h2>Tabla de IGV</h2>${table(['Monto', 'Sin IGV: precio final', 'Con IGV: valor de venta', 'IGV incluido'], [10, 50, 100, 500, 1000, 5000, 10000].map((a) => { const x = vat({ amount: a, mode: 'remove', rate: 18 }); return tr([pen2(a), pen2(vat({ amount: a, rate: 18 }).gross), pen2(x.net), pen2(x.tax)]); }).join(''))}</section>
<section><h2>Cómo sacar el IGV</h2><ul><li>Para agregarlo, multiplica por 1.18.</li><li>Para quitarlo, divide entre 1.18.</li><li>El 18 % ya incluye el Impuesto de Promoción Municipal.</li></ul></section>
${links(PEP.vat)}`,
    faq: [{ q: '¿Cómo saco el IGV de S/ 118?', a: 'Divide entre 1.18: el valor de venta es S/ 100 y el IGV S/ 18.' }],
    crumbs: [CRUMB, ['IGV', null]],
  };
}

function loanPage() {
  const ex = peLoan({});
  return {
    path: PEP.loan,
    title: 'Calculadora de préstamos personales: cuota y TCEA',
    h1: 'Calculadora de préstamos',
    description: `Calcula la cuota mensual, los intereses y la TCEA aproximada de un préstamo en Perú. S/ 10,000 a 24 meses con una TEA del 30 % son ${pen2(ex.payment)} al mes.`,
    lead: 'Escribe el monto, la TEA, el plazo y las comisiones.',
    calc: calcForm('pe-loan', [num('amount', 'Monto del préstamo', 10000, { ...sol, step: '500' }), num('tea', 'Tasa efectiva anual (TEA)', 30, { suffix: '%', step: '0.5' }), num('months', 'Plazo en meses', 24, { step: '6' }), num('feePct', 'Comisiones y gastos', 0, { suffix: '%', step: '0.5' })], [
      head('Cuota mensual', 'payment', 'TCEA aproximada: <span data-out="effective"></span>', 'S/ 0'), brk([['Intereses', 'interest'], ['Comisiones', 'fee'], ['Costo del préstamo', 'cost'], ['Pagarás en total', 'total', 'net']]),
    ]),
    body: `<section><h2>Cuota según el monto, con TEA del 30 %</h2>${table(['Monto', '12 meses', '24 meses', '36 meses'], [1000, 3000, 5000, 10000, 20000, 50000].map((a) => tr([pen0(a), ...[12, 24, 36].map((n) => pen2(peLoan({ amount: a, months: n }).payment))])).join(''))}<p class="note">Sin seguro de desgravamen. La TEA depende del banco y de tu historial.</p></section>
<section><h2>TEA y TCEA</h2><p>La TEA es solo el interés del año. La TCEA suma también comisiones y seguros, así que es la cifra que sirve para comparar préstamos. Un plazo más largo baja la cuota, pero pagas más intereses.</p></section>
${links(PEP.loan)}`,
    faq: [{ q: '¿Cuánto pago por un préstamo de S/ 10,000?', a: `Con una TEA del 30 % a 24 meses, ${pen2(ex.payment)} al mes y ${pen0(ex.interest)} de intereses en total.` }],
    crumbs: [CRUMB, ['Préstamos', null]],
  };
}

function mortgagePage() {
  const ex = peMortgage({});
  return {
    path: PEP.mortgage,
    title: 'Calculadora de crédito hipotecario Perú: cuota mensual',
    h1: 'Calculadora de crédito hipotecario',
    description: `Calcula la cuota de tu crédito hipotecario, la cuota inicial y el ingreso recomendado. Una casa de S/ 400,000 con 20 % de inicial a 20 años son unos ${pen0(ex.payment)} al mes.`,
    lead: 'Escribe el valor de la vivienda, la cuota inicial, la TEA y el plazo.',
    calc: calcForm('pe-mortgage', [num('price', 'Valor de la vivienda', 400000, { ...sol, step: '10000' }), num('downPct', 'Cuota inicial', 20, { suffix: '%', step: '5' }), num('tea', 'Tasa efectiva anual (TEA)', PE.mortgageRate, { suffix: '%', step: '0.1' }), select('years', 'Plazo', { 10: '10 años', 15: '15 años', 20: '20 años', 25: '25 años' }, 20)], [
      head('Cuota mensual', 'payment', 'Ingreso recomendado: <span data-out="income"></span>', 'S/ 0'), brk([['Cuota inicial', 'down'], ['Monto del crédito', 'loan'], ['Intereses totales', 'interest', 'net']]),
    ]),
    body: `<section><h2>Cuota según el valor de la vivienda</h2>${table(['Valor', 'Inicial 20 %', '15 años', '20 años', '25 años'], [200000, 300000, 400000, 500000, 700000].map((p) => tr([pen0(p), pen0(p * 0.2), ...[15, 20, 25].map((y) => pen0(peMortgage({ price: p, years: y }).payment))])).join(''))}<p class="note">Ejemplo con una TEA del ${PE.mortgageRate} %, sin seguros. Pide la tasa del día a tu banco.</p></section>
<section><h2>Antes de pedirlo</h2><ul><li>Lo habitual es una cuota inicial del 10 % al 20 %.</li><li>La cuota no debería pasar del 30 % de tu ingreso neto.</li><li>Para viviendas de menor precio, el Nuevo Crédito Mivivienda y Techo Propio ofrecen bonos que bajan el monto a pagar.</li></ul></section>
${links(PEP.mortgage)}`,
    faq: [{ q: '¿Cuánto debo ganar para una casa de S/ 400,000?', a: `Con 20 % de inicial y 20 años, unos ${pen0(ex.income)} netos al mes, para que la cuota sea el 30 % de tu ingreso.` }],
    crumbs: [CRUMB, ['Crédito hipotecario', null]],
  };
}

function compoundPage() {
  const o = { principal: 1000, monthly: 200 };
  const ex = compound({ ...o, ratePct: 6, years: 20 });
  return {
    path: PEP.compound,
    title: 'Calculadora de interés compuesto en soles',
    h1: 'Calculadora de interés compuesto',
    description: `Calcula cuánto crecen tus ahorros con interés compuesto. S/ 1,000 más S/ 200 al mes al 6 % anual se convierten en unos ${pen0(ex.balance)} en 20 años.`,
    lead: 'Escribe tu ahorro inicial, el aporte mensual, el rendimiento y los años.',
    calc: calcForm('pe-compound', [num('principal', 'Ahorro inicial', o.principal, { ...sol, step: '100' }), num('monthly', 'Aporte mensual', o.monthly, { ...sol, step: '50' }), num('ratePct', 'Rendimiento anual', 6, { suffix: '%', step: '0.1' }), num('years', 'Años', 20, { step: '1' })],
      [head('Total al final', 'balance', 'Ahorraste <span data-out="contributed"></span>', 'S/ 0'), brk([['Ahorrado', 'contributed2'], ['Ganancia', 'interest', 'net']]), scheduleTable(['Año', 'Saldo', 'Ganancia acumulada'])]),
    body: `<section><h2>S/ 1,000 más S/ 200 al mes</h2>${table(['Rendimiento', '5 años', '10 años', '20 años'], [4, 6, 8, 10].map((r) => tr([pePct(r, 0, true), ...[5, 10, 20].map((y) => pen0(compound({ ...o, ratePct: r, years: y }).balance))])).join(''))}<p class="note">Antes de impuestos, comisiones e inflación.</p></section>
<section><h2>Dónde se usa</h2><p>Un depósito a plazo que renuevas, un fondo mutuo o tu fondo de AFP crecen así: cada año ganas también sobre lo ganado antes. Compara la TREA, que ya descuenta las comisiones de la cuenta.</p></section>
${links(PEP.compound)}`,
    faq: [{ q: '¿Cuánto junto si ahorro S/ 200 al mes?', a: `Con S/ 1,000 iniciales y 6 % anual, ${pen0(compound({ ...o, ratePct: 6, years: 10 }).balance)} en 10 años y ${pen0(ex.balance)} en 20.` }],
    crumbs: [CRUMB, ['Interés compuesto', null]],
  };
}

export const buildPeruPages = () => [payPage(), taxPage(), bonusPage(), ctsPage(), settlementPage(), overtimePage(), vatPage(), loanPage(), mortgagePage(), compoundPage()].map((p) => ({ ...p, region: 'pe', group: 'pe' }));

export const peruMethodology = () => `<section id="peru"><h2>Perú (Peru, in Spanish)</h2><ul>
<li><b>Sources:</b> SUNAT quinta categoría rates with the ${Y} UIT (${pen0(PE.uit)}), minimum wage ${pen0(PE.minWage)} (D.S. 015-2026-TR), SBS pension fund fees, insurance premium (${PE.insurance}%) and insurable pay cap (${pen2(PE.insuranceCap)}), and the laws on gratificaciones (27735), CTS (D.S. 001-97-TR) and overtime (D.S. 007-2002-TR).</li>
<li><b>Take-home pay:</b> gross less ONP (13%) or AFP (10%, premium and flow fee if any) and one twelfth of the yearly tax on 14 pays after 7 UIT. The 9% bonus on gratificaciones and the extra 3 UIT of expenses are not included in the tax.</li>
<li><b>Benefits:</b> general private-sector regime. Micro and small companies (REMYPE) have lower benefits.</li>
<li><b>Loans:</b> the TEA is turned into a monthly rate as (1 + TEA)^(1/12) − 1.</li>
</ul></section>`;
