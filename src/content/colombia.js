// Colombia en español bajo /co/: 10 calculadoras. Vocabulario de Colombia (nómina, auxilio de transporte, prima, cesantías, cuota inicial).
// Cifras en src/colombia.js.
import { select, num } from '../forms.js';
import { CO, coSunday, coNetPay, coTax, coPrima, coCesantias, coSeverance, coSettlement, coOvertime, coLoan, coMortgage, coCompound, cop0, coPct } from '../colombia.js';
import { vat, esNum } from '../es-mx.js';
import { table, tr, calcForm, head, brk, warnP, scheduleTable, linkSection } from './es-common.js';

export const COP = {
  pay: '/co/calculadora-salario-neto/',
  tax: '/co/calculadora-retencion-en-la-fuente/',
  settlement: '/co/calculadora-liquidacion-laboral/',
  prima: '/co/calculadora-prima-de-servicios/',
  cesantias: '/co/calculadora-cesantias/',
  overtime: '/co/calculadora-horas-extras/',
  vat: '/co/calculadora-iva/',
  loan: '/co/calculadora-prestamos/',
  mortgage: '/co/calculadora-credito-hipotecario/',
  compound: '/co/calculadora-interes-compuesto/',
};
export const CO_LINKS = [
  ['Salario neto', COP.pay], ['Retención en la fuente', COP.tax], ['Liquidación laboral', COP.settlement], ['Prima de servicios', COP.prima], ['Cesantías', COP.cesantias], ['Horas extras', COP.overtime],
  ['IVA', COP.vat], ['Préstamos', COP.loan], ['Crédito hipotecario', COP.mortgage], ['Interés compuesto', COP.compound],
];
const CRUMB = ['Colombia', COP.pay];
const links = (self) => linkSection(CO_LINKS, self);
const peso = { prefix: '$' };
const Y = CO.year;
const salary = (v = 2500000) => num('monthly', 'Salario mensual', v, { ...peso, step: '10000' });
const M = [CO.sm, 2500000, 3000000, 4000000, 5000000, 6000000, 8000000, 10000000, 15000000, 20000000];

function payPage() {
  const min = coNetPay({ monthly: CO.sm }), ex = coNetPay({ monthly: 5000000 });
  let from = 0;
  return {
    path: COP.pay,
    title: `Calculadora de salario neto ${Y} en Colombia`,
    h1: 'Calculadora de salario neto',
    description: `Calcula tu salario neto en Colombia con las tarifas de salud y retención de ${Y}. Con el salario mínimo y auxilio de transporte recibes ${cop0(min.net)} al mes.`,
    lead: 'Escribe tu salario y verás cuánto recibes después de salud, pensión y retención en la fuente.',
    calc: calcForm('co-pay', [num('monthly', 'Salario mensual', 2500000, { ...peso, step: '10000', help: 'El auxilio de transporte se suma si ganas hasta 2 salarios mínimos.' }), select('transport', 'Auxilio de transporte', { yes: 'Sí', no: 'No' }, 'yes')], [
      head('Salario neto mensual', 'net', '<span data-out="fortnight"></span> por quincena', '$0'),
      brk([['Salario', 'monthly'], ['Auxilio de transporte', 'aid'], ['Salud (<span data-out="healthRate"></span>)', 'health', 'tax'], ['Pensión (4 %)', 'pension', 'tax'], ['Fondo de solidaridad', 'solidarity', 'tax'], ['Retención en la fuente', 'tax', 'tax'], ['Salario neto', 'net2', 'net']]),
      '  <p class="meta">Descuentos: <b data-out="rate"></b> del salario</p>',
    ]),
    body: `<section><h2>Tabla de salario neto ${Y}</h2>${table(['Salario', 'Neto', 'Salud', 'Pensión y solidaridad', 'Retención'], M.map((m) => { const r = coNetPay({ monthly: m }); return tr([cop0(m), `<b>${cop0(r.net)}</b>`, cop0(r.health), cop0(r.pension + r.solidarity), cop0(r.tax)]); }).join(''))}<p class="note">La primera fila es el salario mínimo. Hasta ${cop0(CO.sm * 2)} incluye el auxilio de transporte de ${cop0(CO.aid)}. Sin dependientes ni otras deducciones.</p></section>
<section><h2>Qué cambió en ${Y}</h2><p>La Ley 2646 de 2026 subió el aporte a salud de quienes ganan más de 3 salarios mínimos y bajó el punto desde el que se retiene impuesto.</p>${table(['Salario', 'Aporte a salud'], CO.health.map(([to, rate]) => { const row = tr([to === Infinity ? `Más de ${from} salarios mínimos` : from ? `Más de ${from} y hasta ${to} (${cop0(to * CO.sm)})` : `Hasta ${to} salarios mínimos (${cop0(to * CO.sm)})`, coPct(rate, 1, true)]); from = to; return row; }).join(''))}<p class="note">El porcentaje se aplica a todo el salario, con un tope de 25 salarios mínimos.</p></section>
<section><h2>Los otros descuentos</h2><ul><li><b>Pensión:</b> 4 % del salario.</li><li><b>Fondo de solidaridad pensional:</b> 1 % desde 4 salarios mínimos, y sube hasta 2 % desde 20. Si la reforma pensional empieza el 1 de abril de 2027, este aporte sube.</li><li><b>Retención en la fuente:</b> depende de tu salario y tus deducciones. <a href="${COP.tax}">Calcula tu retención</a>.</li></ul><p>No sirve para salario integral, que cotiza sobre el 70 %.</p></section>
${links(COP.pay)}`,
    faq: [
      { q: `¿Cuánto es el salario mínimo neto en ${Y}?`, a: `${cop0(min.net)}: el salario de ${cop0(CO.sm)} más el auxilio de ${cop0(CO.aid)}, menos 8 % de salud y pensión.` },
      { q: '¿Cuánto me queda de un salario de $5.000.000?', a: `${cop0(ex.net)} al mes, después de ${cop0(ex.contributions)} de salud y pensión.` },
    ],
    crumbs: [['Colombia', null]],
  };
}

function taxPage() {
  const ex = coTax({ monthly: 10000000 });
  const T = CO.tax;
  const start = (() => { let m = 4000000; while (!coTax({ monthly: m }).tax) m += 10000; return m; })();
  return {
    path: COP.tax,
    title: `Calculadora de retención en la fuente ${Y}: salarios`,
    h1: 'Calculadora de retención en la fuente por salarios',
    description: `Calcula la retención en la fuente de tu salario con la tabla de ${Y} y la UVT de ${cop0(CO.uvt)}. Un salario de $10.000.000 tiene una retención de ${cop0(ex.tax)}.`,
    lead: 'Escribe tu salario y tus deducciones del mes para estimar cuánto te retienen.',
    calc: calcForm('co-tax', [salary(10000000), select('dependents', '¿Tienes dependientes?', { no: 'No', yes: 'Sí' }, 'no'), num('interest', 'Intereses de vivienda al mes', 0, { ...peso, step: '10000' }), num('medicine', 'Medicina prepagada al mes', 0, { ...peso, step: '10000' })], [
      head('Retención del mes', 'tax', 'Tarifa más alta: <span data-out="rate"></span>', '$0'),
      brk([['Salario', 'gross'], ['Salud, pensión y solidaridad', 'contributions'], ['Deducciones', 'deductions'], ['Renta exenta del 25 %', 'exempt'], ['Base gravable', 'base'], ['Base en UVT', 'uvts', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Tabla de retención ${Y}</h2>${table(['Base mensual en UVT', 'Desde', 'Tarifa', 'Más'], T.map(([from, rate, plus], i) => tr([T[i + 1] ? `${esNum(from)} a ${esNum(T[i + 1][0])}` : `Más de ${esNum(from)}`, cop0(from * CO.uvt), `${rate} %`, `${plus} UVT`])).join(''))}<p class="note">La tarifa se aplica a lo que pasa del inicio del rango, y se suman las UVT de la última columna.</p></section>
<section><h2>Retención según el salario</h2>${table(['Salario', 'Base en UVT', 'Retención', 'Con dependientes'], [5000000, 6000000, 7000000, 8000000, 10000000, 12000000, 15000000, 20000000].map((m) => { const r = coTax({ monthly: m }); return tr([cop0(m), esNum(r.uvts, 1), `<b>${cop0(r.tax)}</b>`, cop0(coTax({ monthly: m, dependents: 'yes' }).tax)]); }).join(''))}</section>
<section><h2>Cómo se calcula</h2><ol><li>Al salario se le restan salud, pensión y fondo de solidaridad.</li><li>Se restan las deducciones: 10 % por dependientes (hasta 32 UVT), intereses de vivienda (hasta 100 UVT) y medicina prepagada (hasta 16 UVT).</li><li>Se resta el 25 % exento, con tope de 630 UVT al año.</li><li>Deducciones y parte exenta no pueden pasar del 40 % ni de 1.180 UVT al año.</li><li>El resultado se busca en la tabla.</li></ol><p>Es el procedimiento 1. Con el procedimiento 2 tu empresa usa un porcentaje fijo por semestre. El resultado puede variar si tu empresa reparte los topes anuales de otra forma.</p></section>
${links(COP.tax)}`,
    faq: [{ q: `¿Desde qué salario hay retención en ${Y}?`, a: `Desde unos ${cop0(start)} al mes, sin dependientes ni otras deducciones. La base gravable debe pasar de 65 UVT (${cop0(65 * CO.uvt)}). En 2026 el límite era de 95 UVT.` }, { q: '¿Me devuelven la retención?', a: 'Es un anticipo del impuesto de renta. Si al declarar resulta que te retuvieron de más, queda un saldo a favor que puedes pedir a la DIAN.' }],
    crumbs: [CRUMB, ['Retención en la fuente', null]],
  };
}

function settlementPage() {
  const ex = coSettlement({ yearDays: 180, halfDays: 180, holidayDays: 180 });
  return {
    path: COP.settlement,
    title: `Calculadora de liquidación laboral ${Y} en Colombia`,
    h1: 'Calculadora de liquidación laboral',
    description: `Calcula tu liquidación en Colombia: cesantías, intereses, prima, vacaciones e indemnización. Con $2.500.000 y 6 meses del año recibes unos ${cop0(ex.total)}.`,
    lead: 'Escribe tu salario, los días trabajados y el motivo de salida.',
    calc: calcForm('co-liquidacion', [
      salary(), num('pending', 'Días de salario pendientes', 0, { step: '1' }),
      num('yearDays', 'Días trabajados este año', 120, { step: '1', help: 'Desde el 1 de enero o tu ingreso. Cada mes cuenta 30 días.' }), num('halfDays', 'Días trabajados en el semestre', 120, { step: '1', help: 'Desde el 1 de enero o el 1 de julio.' }),
      num('holidayDays', 'Días trabajados sin vacaciones', 120, { step: '1', help: 'Desde tus últimas vacaciones causadas.' }),
      select('reason', 'Motivo', { renuncia: 'Renuncia o justa causa', despido: 'Despido sin justa causa (término indefinido)' }, 'renuncia'),
      num('years', 'Años en la empresa', 2, { step: '1' }), num('months', 'Meses extra', 0, { step: '1' }),
    ], [
      head('Total de la liquidación', 'total', 'Antes de descuentos', '$0'),
      brk([['Salario pendiente', 'salary'], ['Prima de servicios', 'prima'], ['Cesantías', 'fund'], ['Intereses de cesantías', 'interest'], ['Vacaciones', 'holidays'], ['Indemnización', 'severance'], ['Total', 'total2', 'net']]),
      '  <p class="meta">Incluye un auxilio de transporte de <b data-out="aid"></b> en la base de prima y cesantías.</p>',
    ]),
    body: `<section><h2>Liquidación según los meses trabajados en el año</h2>${table(['Salario', '3 meses', '6 meses'], [CO.sm, 2500000, 3000000, 4000000, 5000000].map((m) => tr([cop0(m), ...[90, 180].map((d) => cop0(coSettlement({ monthly: m, yearDays: d, halfDays: d, holidayDays: d }).total))])).join(''))}<p class="note">Renuncia, con ingreso el 1 de enero: cesantías, intereses, prima y vacaciones.</p></section>
<section><h2>Indemnización por despido sin justa causa</h2>${table(['Tiempo', 'Salario $2.500.000', 'Salario $4.000.000', 'Días de salario'], [1, 2, 3, 5, 10].map((y) => tr([y === 1 ? '1 año' : `${y} años`, ...[2500000, 4000000].map((m) => cop0(coSeverance({ monthly: m, years: y }).pay)), esNum(coSeverance({ monthly: 2500000, years: y }).days)])).join(''))}<p class="note">Contrato a término indefinido y menos de 10 salarios mínimos: 30 días por el primer año y 20 por cada año más. Desde 10 salarios mínimos son 20 y 15 días. En un contrato a término fijo se pagan los meses que faltaban.</p></section>
<section><h2>Fórmulas</h2><ul><li><b>Cesantías:</b> (salario + auxilio) × días / 360.</li><li><b>Intereses:</b> cesantías × días × 12 % / 360.</li><li><b>Prima:</b> (salario + auxilio) × días del semestre / 360.</li><li><b>Vacaciones:</b> salario × días / 720, sin auxilio de transporte.</li></ul></section>
${links(COP.settlement)}`,
    faq: [{ q: '¿Qué me pagan si renuncio?', a: 'Los días de salario pendientes, las cesantías, sus intereses, la prima y las vacaciones que no tomaste. No hay indemnización.' }, { q: '¿Cuándo deben pagarme la liquidación?', a: 'Al terminar el contrato. Si la empresa se demora sin razón, un juez puede ordenar un día de salario por cada día de retraso.' }],
    crumbs: [CRUMB, ['Liquidación laboral', null]],
  };
}

function primaPage() {
  const ex = coPrima({});
  return {
    path: COP.prima,
    title: `Calculadora de prima de servicios ${Y}: junio y diciembre`,
    h1: 'Calculadora de prima de servicios',
    description: `Calcula tu prima de junio o diciembre en Colombia con auxilio de transporte. Con un salario de $2.500.000 y el semestre completo recibes ${cop0(ex.total)}.`,
    lead: 'Escribe tu salario y los días trabajados en el semestre.',
    calc: calcForm('co-prima', [salary(), num('worked', 'Días trabajados en el semestre', 180, { step: '1', help: 'Cada mes cuenta 30 días. Máximo 180.' })], [
      head('Prima de servicios', 'total', '', '$0'), brk([['Salario', 'monthly'], ['Auxilio de transporte', 'aid'], ['Base de la prima', 'pay', 'net']]),
    ]),
    body: `<section><h2>Prima según el salario</h2>${table(['Salario', '6 meses', '4 meses', '2 meses'], [CO.sm, 2500000, 3000000, 4000000, 5000000, 8000000].map((m) => tr([cop0(m), ...[180, 120, 60].map((d) => cop0(coPrima({ monthly: m, worked: d }).total))])).join(''))}</section>
<section><h2>Cómo se calcula la prima</h2><p>Se suma tu salario y el auxilio de transporte, se multiplica por los días trabajados en el semestre y se divide entre 360. El auxilio entra solo si ganas hasta 2 salarios mínimos (${cop0(CO.sm * 2)}).</p><p>La primera mitad se paga a más tardar el 30 de junio y la segunda en los primeros 20 días de diciembre. Si ganas comisiones u horas extras, usa el promedio del semestre.</p></section>
${links(COP.prima)}`,
    faq: [{ q: `¿Cuánto es la prima del salario mínimo en ${Y}?`, a: `${cop0(coPrima({ monthly: CO.sm }).total)} por un semestre completo: la mitad de ${cop0(CO.sm + CO.aid)}.` }],
    crumbs: [CRUMB, ['Prima de servicios', null]],
  };
}

function cesantiasPage() {
  const ex = coCesantias({});
  return {
    path: COP.cesantias,
    title: `Calculadora de cesantías e intereses ${Y}`,
    h1: 'Calculadora de cesantías',
    description: `Calcula tus cesantías y los intereses del 12 % en Colombia. Con $2.500.000 y un año completo son ${cop0(ex.fund)} de cesantías y ${cop0(ex.interest)} de intereses.`,
    lead: 'Escribe tu salario y los días trabajados en el año.',
    calc: calcForm('co-cesantias', [salary(), num('worked', 'Días trabajados en el año', 360, { step: '1', help: 'Cada mes cuenta 30 días. Máximo 360.' })], [
      head('Cesantías', 'fund', 'Más <span data-out="interest"></span> de intereses', '$0'), brk([['Salario', 'monthly'], ['Auxilio de transporte', 'aid'], ['Base', 'pay'], ['Cesantías más intereses', 'total', 'net']]),
    ]),
    body: `<section><h2>Cesantías de un año completo</h2>${table(['Salario', 'Cesantías', 'Intereses (12 %)'], [CO.sm, 2500000, 3000000, 4000000, 5000000, 8000000].map((m) => { const r = coCesantias({ monthly: m }); return tr([cop0(m), `<b>${cop0(r.fund)}</b>`, cop0(r.interest)]); }).join(''))}</section>
<section><h2>Fechas de pago</h2><ul><li><b>Intereses:</b> te los pagan a ti hasta el 31 de enero.</li><li><b>Cesantías:</b> la empresa las lleva a tu fondo hasta el 14 de febrero.</li></ul><p>Las cesantías de 2026 se calculan con tu salario y el auxilio de ese año. Puedes retirarlas al terminar el contrato, o antes para vivienda o educación.</p></section>
${links(COP.cesantias)}`,
    faq: [{ q: '¿Cómo se calculan los intereses de las cesantías?', a: 'Son el 12 % al año: cesantías × días trabajados × 0,12 / 360. Con un año completo, el 12 % de tus cesantías.' }],
    crumbs: [CRUMB, ['Cesantías', null]],
  };
}

function overtimePage() {
  const now = coSunday();
  const row = (label, key, pct) => tr([label, pct, cop0(coOvertime({ rate: now }).value[key]), cop0(coOvertime({ monthly: 2500000, rate: now }).value[key])]);
  const ex = coOvertime({});
  return {
    path: COP.overtime,
    title: `Calculadora de horas extras ${Y} y recargos en Colombia`,
    h1: 'Calculadora de horas extras y recargos',
    description: `Calcula tus horas extras, nocturnas y dominicales en Colombia con la jornada de 42 horas. Con el salario mínimo, la hora extra diurna vale ${cop0(ex.value.day)}.`,
    lead: 'Escribe tu salario y las horas de cada tipo que trabajaste en el mes.',
    calc: calcForm('co-overtime', [
      salary(CO.sm), num('day', 'Horas extras diurnas', 10, { step: '1' }), num('night', 'Horas extras nocturnas', 0, { step: '1' }), num('nightShift', 'Horas normales de noche', 0, { step: '1', help: 'De 7 p. m. a 6 a. m.' }),
      num('sunday', 'Horas normales en domingo o festivo', 0, { step: '1' }), num('sundayDay', 'Extras diurnas en domingo o festivo', 0, { step: '1' }), num('sundayNight', 'Extras nocturnas en domingo o festivo', 0, { step: '1' }),
      select('rate', 'Recargo dominical', { 90: '90 % (hasta junio de 2027)', 100: '100 % (desde julio de 2027)' }, now),
    ], [
      head('Pago extra del mes', 'total', 'Hora normal: <span data-out="hour"></span>', '$0'),
      brk([['Extras diurnas', 'p.day'], ['Extras nocturnas', 'p.night'], ['Recargo nocturno', 'p.nightShift'], ['Recargo dominical', 'p.sunday'], ['Extras diurnas dominicales', 'p.sundayDay'], ['Extras nocturnas dominicales', 'p.sundayNight', 'net']]),
    ]),
    body: `<section><h2>Valor de cada hora</h2>${table(['Tipo', 'Porcentaje', 'Salario mínimo', 'Salario $2.500.000'], [row('Extra diurna', 'day', '125 %'), row('Extra nocturna', 'night', '175 %'), row('Recargo nocturno', 'nightShift', '35 %'), row('Recargo dominical o festivo', 'sunday', `${now} %`), row('Extra diurna dominical', 'sundayDay', `${125 + now} %`), row('Extra nocturna dominical', 'sundayNight', `${175 + now} %`)].join(''))}<p class="note">Los recargos se suman a la hora normal, que ya está en tu salario. Las extras incluyen la hora completa.</p></section>
<section><h2>Cómo se calcula</h2><p>Con 42 horas a la semana, el mes tiene 210 horas: 42 / 6 × 30. Divide tu salario entre 210 para tener el valor de la hora y multiplica por el porcentaje.</p><p>La jornada nocturna empieza a las 7 p. m. El máximo son 2 horas extras al día y 12 a la semana. El recargo dominical pasa del 90 % al 100 % el 1 de julio de 2027.</p></section>
${links(COP.overtime)}`,
    faq: [{ q: `¿Cuánto vale la hora del salario mínimo en ${Y}?`, a: `${cop0(ex.hour)}, que es ${cop0(CO.sm)} entre 210 horas.` }, { q: '¿El auxilio de transporte cuenta para las horas extras?', a: 'No. Se calculan solo sobre el salario.' }],
    crumbs: [CRUMB, ['Horas extras', null]],
  };
}

function vatPage() {
  return {
    path: COP.vat,
    title: 'Calculadora de IVA Colombia: agregar o quitar el 19 %',
    h1: 'Calculadora de IVA',
    description: 'Agrega el IVA del 19 % o del 5 % a un precio en pesos colombianos, o sácalo de un valor que ya lo incluye.',
    lead: 'Escribe un valor, elige la tarifa y si quieres agregar o quitar el IVA.',
    calc: calcForm('co-iva', [num('amount', 'Valor', 100000, { ...peso, step: '100' }), select('rate', 'Tarifa', { 19: '19 % (general)', 5: '5 % (reducida)' }, 19), select('mode', 'El valor es', { add: 'Sin IVA (agregar)', remove: 'Con IVA (quitar)' }, 'add')], [
      head('<span data-out="label">Total con IVA</span>', 'headline', '', '$0'), brk([['Base', 'net'], ['IVA', 'tax'], ['Total', 'gross', 'net']]),
    ]),
    body: `<section><h2>Tabla de IVA del 19 %</h2>${table(['Valor', 'Si es sin IVA: total', 'Si es con IVA: base', 'IVA incluido'], [10000, 50000, 100000, 500000, 1000000, 5000000].map((a) => { const x = vat({ amount: a, mode: 'remove', rate: 19 }); return tr([cop0(a), cop0(vat({ amount: a, rate: 19 }).gross), cop0(x.net), cop0(x.tax)]); }).join(''))}</section>
<section><h2>Cómo sacar el IVA</h2><ul><li>Para agregar el 19 %, multiplica por 1,19.</li><li>Para quitarlo, divide entre 1,19.</li><li>Con la tarifa del 5 %, usa 1,05.</li></ul><p>La Ley 2646 de 2026 quitó la exclusión a varios productos que antes no pagaban IVA, como celulares, tabletas y computadores económicos.</p></section>
${links(COP.vat)}`,
    faq: [{ q: '¿Cómo saco el IVA de $119.000?', a: 'Divide entre 1,19: la base es $100.000 y el IVA $19.000.' }],
    crumbs: [CRUMB, ['IVA', null]],
  };
}

function loanPage() {
  const ex = coLoan({});
  return {
    path: COP.loan,
    title: 'Calculadora de préstamos Colombia: cuota mensual',
    h1: 'Calculadora de préstamos',
    description: `Calcula la cuota mensual y los intereses de un crédito de libre inversión. $10.000.000 a 36 meses al ${CO.loanRate} % E.A. son ${cop0(ex.payment)} al mes.`,
    lead: 'Escribe el monto, la tasa efectiva anual (E.A.), el plazo y los gastos iniciales.',
    calc: calcForm('co-loan', [num('amount', 'Monto del préstamo', 10000000, { ...peso, step: '500000' }), num('ea', 'Tasa de interés (E.A.)', CO.loanRate, { suffix: '%', step: '0.5' }), num('months', 'Plazo en meses', 36, { step: '6' }), num('feePct', 'Gastos iniciales', 0, { suffix: '%', step: '0.5' })], [
      head('Cuota mensual', 'payment', 'Costo anual con gastos: <span data-out="effective"></span>', '$0'), brk([['Intereses', 'interest'], ['Gastos', 'fee'], ['Costo del préstamo', 'cost'], ['Pagarás en total', 'total', 'net']]),
    ]),
    body: `<section><h2>Cuota según el monto, al ${CO.loanRate} % E.A.</h2>${table(['Monto', '12 meses', '36 meses', '60 meses'], [1000000, 5000000, 10000000, 20000000, 50000000].map((a) => tr([cop0(a), ...[12, 36, 60].map((n) => cop0(coLoan({ amount: a, months: n }).payment))])).join(''))}<p class="note">Ejemplo sin seguro de vida. Pide la tasa del día a tu banco.</p></section>
<section><h2>Tasa E.A. y tasa mensual</h2><p>La tasa efectiva anual ya incluye el interés sobre interés. Para pasarla a mensual: (1 + E.A.)^(1/12) − 1. El ${CO.loanRate} % E.A. equivale a ${coPct((1 + CO.loanRate / 100) ** (1 / 12) - 1, 2)} al mes, no al ${esNum(CO.loanRate / 12)} %. Ningún crédito puede cobrar más que la tasa de usura, que publica la Superintendencia Financiera.</p></section>
${links(COP.loan)}`,
    faq: [{ q: '¿Cuánto pago por un préstamo de $10 millones?', a: `A 36 meses y ${CO.loanRate} % E.A., ${cop0(ex.payment)} al mes y ${cop0(ex.interest)} de intereses en total.` }],
    crumbs: [CRUMB, ['Préstamos', null]],
  };
}

function mortgagePage() {
  const ex = coMortgage({});
  return {
    path: COP.mortgage,
    title: 'Calculadora de crédito hipotecario Colombia: cuota',
    h1: 'Calculadora de crédito hipotecario',
    description: `Calcula la cuota de tu crédito de vivienda en pesos, la cuota inicial y el ingreso recomendado. Una casa de $250.000.000 a 20 años son unos ${cop0(ex.payment)} al mes.`,
    lead: 'Escribe el valor de la vivienda, la cuota inicial, la tasa E.A. y el plazo.',
    calc: calcForm('co-mortgage', [num('price', 'Valor de la vivienda', 250000000, { ...peso, step: '5000000' }), num('downPct', 'Cuota inicial', 30, { suffix: '%', step: '5' }), num('ea', 'Tasa de interés (E.A.)', CO.mortgageRate, { suffix: '%', step: '0.1' }), select('years', 'Plazo', { 10: '10 años', 15: '15 años', 20: '20 años', 30: '30 años' }, 20)], [
      head('Cuota mensual', 'payment', 'Ingreso recomendado: <span data-out="income"></span>', '$0'), brk([['Cuota inicial', 'down'], ['Monto del crédito', 'loan'], ['Intereses totales', 'interest', 'net']]),
    ]),
    body: `<section><h2>Cuota según el valor de la vivienda</h2>${table(['Valor', 'Inicial 30 %', '15 años', '20 años'], [150000000, 200000000, 250000000, 350000000, 500000000].map((p) => tr([cop0(p), cop0(p * 0.3), ...[15, 20].map((y) => cop0(coMortgage({ price: p, years: y }).payment))])).join(''))}<p class="note">Ejemplo con cuota fija en pesos y una tasa del ${CO.mortgageRate} % E.A., sin seguros.</p></section>
<section><h2>Antes de pedirlo</h2><ul><li>Lo habitual es una cuota inicial del 30 %, o del 20 % en vivienda de interés social.</li><li>Procura que la cuota no pase del 30 % de tus ingresos.</li><li>Un crédito en UVR empieza con una cuota más baja, pero la deuda sube con la inflación.</li><li>Guarda dinero para escritura, registro y avalúo.</li></ul></section>
${links(COP.mortgage)}`,
    faq: [{ q: '¿Cuánto debo ganar para una casa de $250 millones?', a: `Con 30 % de cuota inicial y 20 años, unos ${cop0(ex.income)} al mes, para que la cuota sea el 30 % de tu ingreso.` }],
    crumbs: [CRUMB, ['Crédito hipotecario', null]],
  };
}

function compoundPage() {
  const o = { principal: 1000000, monthly: 200000 };
  const ex = coCompound({ ...o, ea: 9, years: 20 });
  return {
    path: COP.compound,
    title: 'Calculadora de interés compuesto en pesos colombianos',
    h1: 'Calculadora de interés compuesto',
    description: `Calcula cuánto crece tu ahorro con interés compuesto. $1.000.000 más $200.000 al mes al 9 % E.A. se convierten en unos ${cop0(ex.balance)} en 20 años.`,
    lead: 'Escribe tu ahorro inicial, el aporte mensual, la tasa E.A. y los años.',
    calc: calcForm('co-compound', [num('principal', 'Ahorro inicial', o.principal, { ...peso, step: '100000' }), num('monthly', 'Aporte mensual', o.monthly, { ...peso, step: '10000' }), num('ea', 'Rendimiento (E.A.)', 9, { suffix: '%', step: '0.1' }), num('years', 'Años', 20, { step: '1' })],
      [head('Total al final', 'balance', 'Ahorraste <span data-out="contributed"></span>', '$0'), brk([['Ahorrado', 'contributed2'], ['Rendimientos', 'interest', 'net']]), scheduleTable(['Año', 'Saldo', 'Rendimientos acumulados'])]),
    body: `<section><h2>$1.000.000 más $200.000 al mes</h2>${table(['Rendimiento E.A.', '5 años', '10 años', '20 años'], [6, 8, 10, 12].map((r) => tr([`${r} %`, ...[5, 10, 20].map((y) => cop0(coCompound({ ...o, ea: r, years: y }).balance))])).join(''))}<p class="note">Antes de retención, comisiones e inflación.</p></section>
<section><h2>Dónde se usa</h2><p>Un CDT que renuevas con sus intereses, una cuenta de alto rendimiento o un fondo de inversión crecen así: cada mes ganas también sobre lo ganado antes. En Colombia las tasas se anuncian en E.A., y esta calculadora las pasa a su equivalente mensual.</p></section>
${links(COP.compound)}`,
    faq: [{ q: '¿En cuánto tiempo se duplica mi dinero al 9 % E.A.?', a: 'En unos 8 años, según la regla del 72 (72 / 9 = 8).' }],
    crumbs: [CRUMB, ['Interés compuesto', null]],
  };
}

export const buildColombiaPages = () => [payPage(), taxPage(), settlementPage(), primaPage(), cesantiasPage(), overtimePage(), vatPage(), loanPage(), mortgagePage(), compoundPage()].map((p) => ({ ...p, region: 'co', group: 'co' }));

export const colombiaMethodology = () => `<section id="colombia"><h2>Colombia (in Spanish)</h2><ul>
<li><b>Sources:</b> minimum wage ${cop0(CO.sm)} and transport aid ${cop0(CO.aid)} (Decretos 1985 and 1986 de 2026), UVT ${cop0(CO.uvt)} (Resolución DIAN 000045 de 2026), health rates and withholding table of Ley 2646 de 2026, Ley 100 de 1993 (pension and solidarity fund), Código Sustantivo del Trabajo and Ley 2466 de 2025 (surcharges).</li>
<li><b>Take-home pay:</b> salary plus transport aid up to two minimum wages, less health (4% to 6.5% of the whole base), 4% pension, the solidarity fund from four minimum wages and withholding. Salario integral is not modelled.</li>
<li><b>Withholding:</b> procedimiento 1, with the yearly caps on exempt income (630 UVT) and total relief (1,180 UVT) spread over 12 months.</li>
<li><b>Benefits:</b> cesantías and prima on pay plus transport aid over 360 days, 12% yearly interest on cesantías, holidays on salary over 720 days, and article 64 severance for open-ended contracts.</li>
<li><b>Overtime:</b> hourly pay = salary / 210 (42 hours a week).</li>
<li><b>Loans and savings:</b> the E.A. rate is turned into a monthly rate as (1 + E.A.)^(1/12) − 1.</li>
</ul></section>`;
