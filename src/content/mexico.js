// México en español bajo /mx/: 12 calculadoras. Vocabulario de México (sueldo, quincena, aguinaldo, finiquito,
// liquidación, crédito, enganche, mensualidad) y pesos. Cifras en src/es-mx.js.
import { select, num } from '../forms.js';
import { SUELDOS } from '../data/sueldos.js';
import { MX, MX_INTEGRATION, mxNetPay, mxIsr, mxImss, mxAguinaldo, mxVacation, mxVacationDays, mxSeparation, mxPtu, mxMortgage, loan, compound, vat, mxn0, mxn2, mxNum, mxPct } from '../es-mx.js';
import { table, tr, calcForm, head, brk, warnP, scheduleTable, linkSection } from './es-common.js';

export const MXP = {
  pay: '/mx/calculadora-sueldo-neto/',
  isr: '/mx/calculadora-isr/',
  aguinaldo: '/mx/calculadora-aguinaldo/',
  finiquito: '/mx/calculadora-finiquito/',
  liquidacion: '/mx/calculadora-liquidacion/',
  imss: '/mx/calculadora-imss/',
  ptu: '/mx/calculadora-ptu/',
  vacaciones: '/mx/calculadora-vacaciones/',
  vat: '/mx/calculadora-iva/',
  loan: '/mx/calculadora-prestamos/',
  mortgage: '/mx/calculadora-credito-hipotecario/',
  compound: '/mx/calculadora-interes-compuesto/',
};
export const MX_LINKS = [
  ['Sueldo neto', MXP.pay], ['Tabla de bruto a neto', SUELDOS.mx.net], ['ISR', MXP.isr], ['Aguinaldo', MXP.aguinaldo], ['Finiquito', MXP.finiquito], ['Liquidación', MXP.liquidacion], ['Cuotas IMSS', MXP.imss],
  ['PTU', MXP.ptu], ['Vacaciones', MXP.vacaciones], ['IVA', MXP.vat], ['Préstamos', MXP.loan], ['Crédito hipotecario', MXP.mortgage], ['Interés compuesto', MXP.compound],
];

const Y = MX.year;
const peso = { prefix: '$' };
const links = (self) => linkSection(MX_LINKS, self);
const CRUMB = ['México', MXP.pay];
const salary = (v = 15000, help = 'Sueldo bruto mensual, antes de impuestos.') => num('monthly', 'Sueldo mensual bruto', v, { ...peso, step: '500', help });
const zone = () => select('border', 'Zona', { no: 'Resto del país', yes: 'Zona libre de la frontera norte' }, 'no');
const SM_MONTH = MX.sm * 30.4;

// ---------------- sueldo, ISR e IMSS ----------------

export const mxPayForm = (monthly = 15000) => calcForm('mx-pay', [salary(monthly), zone()], [
    head('Sueldo neto mensual', 'net', '<span data-out="fortnight"></span> por quincena', '$0'),
    brk([['Sueldo bruto', 'monthly'], ['ISR antes del subsidio', 'before', 'tax'], ['Subsidio para el empleo', 'subsidy'], ['ISR retenido', 'isr', 'tax'], ['Cuota IMSS del trabajador', 'imss', 'tax'], ['Sueldo neto', 'net2', 'net']]),
    '  <p class="meta">Descuentos: <b data-out="rate"></b> del sueldo · Neto al año (sin aguinaldo): <b data-out="yearly"></b></p>',
  ]);

function payPage() {
  const ex = mxNetPay({ monthly: 15000 });
  const list = [SM_MONTH, 12000, 15000, 18000, 20000, 25000, 30000, 40000, 50000, 70000, 100000];
  const rowsHtml = list.map((m) => { const r = mxNetPay({ monthly: m }); return tr([SUELDOS.mx.amounts.includes(m) ? `<a href="${SUELDOS.mx.net}${m}/">${mxn2(m)}</a>` : mxn2(m), mxn2(r.isr.tax), mxn2(r.imss.workerTotal), `<b>${mxn2(r.net)}</b>`, mxn2(r.fortnight)]); }).join('');
  return {
    path: MXP.pay,
    title: `Calculadora de sueldo neto ${Y}: ISR e IMSS`,
    h1: 'Calculadora de sueldo neto',
    description: `Calcula tu sueldo neto mensual y quincenal en México con las tablas de ISR ${Y}, el subsidio para el empleo y las cuotas del IMSS. Con $15,000 brutos recibes unos ${mxn0(ex.net)} al mes.`,
    lead: 'Escribe tu sueldo bruto mensual y verás cuánto te llega libre después del ISR y del IMSS, al mes y por quincena.',
    calc: mxPayForm(),
    body: `<section><h2>Tabla de sueldo bruto a neto ${Y}</h2>${table(['Sueldo bruto mensual', 'ISR', 'IMSS', 'Neto mensual', 'Neto quincenal'], rowsHtml)}<p class="note">Primera fila: salario mínimo general (${mxn2(MX.sm)} diarios), que no paga ISR y cuyo IMSS cubre el patrón. Mira <a href="${SUELDOS.mx.net}">todos los sueldos, de bruto a neto y de neto a bruto</a>.</p></section>
<section><h2>Cómo se calcula el sueldo neto</h2><ol><li><b>ISR:</b> se busca tu sueldo en la tarifa mensual del artículo 96 de la LISR; se paga una cuota fija más un porcentaje sobre el excedente del límite inferior.</li><li><b>Subsidio para el empleo:</b> si ganas hasta ${mxn2(MX.subsidy.limit)} al mes, el ISR baja ${mxn2(MX.umaMonth * MX.subsidy.pct / 100)} (${mxNum(MX.subsidy.pct, 2)} % de la UMA mensual).</li><li><b>IMSS:</b> el trabajador paga alrededor del 2.4 % de su salario base de cotización (enfermedad y maternidad, invalidez y vida, cesantía y vejez), más 0.40 % de lo que pase de 3 UMA.</li></ol></section>
${links(MXP.pay)}`,
    faq: [
      { q: '¿Cuánto me queda de un sueldo de $20,000?', a: `Unos ${mxn0(mxNetPay({ monthly: 20000 }).net)} al mes en ${Y}, o ${mxn0(mxNetPay({ monthly: 20000 }).fortnight)} por quincena, después de ISR e IMSS.` },
      { q: '¿El salario mínimo paga ISR?', a: 'No. A quien gana solo el salario mínimo no se le retiene ISR, y su cuota del IMSS la paga el patrón.' },
    ],
    crumbs: [['México', null]],
  };
}

function isrPage() {
  const rowsHtml = MX.isr.map(([lo, fixed, rate], i) => tr([mxn2(lo), i < MX.isr.length - 1 ? mxn2(MX.isr[i + 1][0] - 0.01) : 'En adelante', mxn2(fixed), mxPct(rate, 2, true)])).join('');
  const ex = mxIsr({ income: 20000 });
  return {
    path: MXP.isr,
    title: `Calculadora de ISR ${Y}: retención mensual`,
    h1: 'Calculadora de ISR',
    description: `Calcula el ISR de tu sueldo con la tarifa mensual ${Y} del SAT y el subsidio para el empleo, paso a paso. Con $20,000 al mes te retienen ${mxn2(ex.tax)}.`,
    lead: 'Escribe tus ingresos gravables del mes para ver el renglón de la tarifa, la cuota fija, el impuesto marginal y el subsidio.',
    calc: calcForm('mx-isr', [num('income', 'Ingreso gravable mensual', 20000, { ...peso, step: '500' })], [
      head('ISR a retener', 'tax', 'Tasa efectiva <span data-out="effective"></span>', '$0'),
      brk([['Límite inferior', 'lower'], ['Excedente del límite inferior', 'excess'], ['% sobre el excedente', 'rate'], ['Impuesto marginal', 'marginal'], ['Cuota fija', 'fixed'], ['ISR antes del subsidio', 'before'], ['Subsidio para el empleo', 'subsidy'], ['ISR a retener', 'tax2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Tarifa mensual de ISR ${Y}</h2>${table(['Límite inferior', 'Límite superior', 'Cuota fija', '% sobre excedente'], rowsHtml)}<p class="note">Anexo 8 de la Resolución Miscelánea Fiscal ${Y}, tarifa del artículo 96 de la LISR.</p></section>
<section><h2>Ejemplo con $20,000</h2><p>El sueldo cae en el renglón que empieza en ${mxn2(ex.lower)}. El excedente es ${mxn2(ex.excess)}; por ${mxPct(ex.rate, 2, true)} da ${mxn2(ex.marginal)}. Más la cuota fija de ${mxn2(ex.fixed)}, el ISR es ${mxn2(ex.tax)}. Como gana más de ${mxn2(MX.subsidy.limit)}, no hay subsidio.</p></section>
${links(MXP.isr)}`,
    faq: [{ q: '¿Cuál es la tasa máxima de ISR?', a: `35 % sobre lo que pase de ${mxn2(MX.isr[MX.isr.length - 1][0])} al mes. La tasa efectiva siempre es menor, porque los primeros pesos pagan tasas bajas.` }],
    crumbs: [CRUMB, ['ISR', null]],
  };
}

function imssPage() {
  const ex = mxImss({ monthly: 15000 });
  const rowsHtml = [SM_MONTH, 12000, 15000, 20000, 30000, 50000].map((m) => { const r = mxImss({ monthly: m }); return tr([mxn2(m), mxn2(r.sbc), mxn2(r.workerTotal), mxn2(r.employerTotal)]); }).join('');
  return {
    path: MXP.imss,
    title: `Calculadora de cuotas IMSS ${Y}: obrero y patronal`,
    h1: 'Calculadora de cuotas IMSS',
    description: `Calcula las cuotas obrero-patronales del IMSS ${Y}: lo que se descuenta al trabajador y lo que paga el patrón, con INFONAVIT y retiro. Con $15,000 al mes el trabajador paga ${mxn2(ex.workerTotal)}.`,
    lead: 'Escribe el sueldo mensual. La calculadora obtiene el salario base de cotización con el factor de integración mínimo y reparte cada cuota.',
    calc: calcForm('mx-imss', [salary(), zone()], [
      head('Cuota del trabajador al mes', 'workerTotal', 'El patrón paga <span data-out="employerTotal"></span>', '$0'),
      brk([['Salario diario', 'daily'], ['Salario base de cotización (SBC)', 'sbc'], ['Enfermedad y maternidad (excedente 3 UMA)', 'w.excess'], ['Prestaciones en dinero', 'w.cash'], ['Gastos médicos de pensionados', 'w.pensioners'], ['Invalidez y vida', 'w.disability'], ['Cesantía y vejez', 'w.ceav'], ['Total trabajador', 'workerTotal2', 'net']]),
      `  <table class="breakdown"><tbody>${[['Cuota fija', 'fixed'], ['Excedente 3 UMA', 'excess'], ['Prestaciones en dinero', 'cash'], ['Pensionados', 'pensioners'], ['Invalidez y vida', 'disability'], ['Retiro', 'retirement'], ['Cesantía y vejez', 'ceav'], ['Guarderías', 'daycare'], ['Riesgo de trabajo (clase I)', 'risk'], ['INFONAVIT', 'infonavit']].map(([l, k]) => `<tr><td>Patrón: ${l}</td><td data-out="e.${k}"></td></tr>`).join('')}<tr class="net"><td>Total patrón</td><td data-out="employerTotal2"></td></tr></tbody></table>`,
      warnP,
    ]),
    body: `<section><h2>Cuotas IMSS según el sueldo</h2>${table(['Sueldo mensual', 'SBC diario', 'Trabajador', 'Patrón (con INFONAVIT)'], rowsHtml)}<p class="note">Mes de 30.4 días, factor de integración ${mxNum(MX_INTEGRATION, 4)} (15 días de aguinaldo, 12 de vacaciones y 25 % de prima), prima de riesgo de trabajo de clase I.</p></section>
<section><h2>Cómo funcionan las cuotas</h2><ul><li>El <b>SBC</b> es el salario diario más la parte proporcional de prestaciones. Tiene un tope de ${MX.imss.cap} UMA (${mxn2(MX.imss.cap * MX.uma)} diarios).</li><li>El trabajador paga cerca del 2.4 % del SBC; el patrón, entre el 20 % y el 30 %, contando el 5 % de INFONAVIT.</li><li>La cuota patronal de cesantía y vejez sube cada año hasta 2030 según el salario (en ${Y}, de 3.150 % a 8.603 %).</li></ul></section>
${links(MXP.imss)}`,
    faq: [{ q: '¿Cuánto se descuenta de IMSS al trabajador?', a: `Alrededor del 2.4 % del salario base de cotización. Con $15,000 al mes son unos ${mxn0(ex.workerTotal)}.` }],
    crumbs: [CRUMB, ['Cuotas IMSS', null]],
  };
}

// ---------------- prestaciones ----------------

function aguinaldoPage() {
  const ex = mxAguinaldo({ monthly: 15000 });
  const rowsHtml = [SM_MONTH, 12000, 15000, 20000, 30000, 50000].map((m) => { const r = mxAguinaldo({ monthly: m }); return tr([mxn2(m), mxn2(r.gross), mxn2(r.isr), mxn2(r.net)]); }).join('');
  return {
    path: MXP.aguinaldo,
    title: `Calculadora de aguinaldo ${Y}: cuánto te toca`,
    h1: 'Calculadora de aguinaldo',
    description: `Calcula tu aguinaldo completo o proporcional, la parte exenta (30 UMA = ${mxn2(MX.exempt.aguinaldo * MX.uma)}) y el ISR. Con $15,000 al mes te tocan ${mxn2(ex.gross)} brutos, unos ${mxn0(ex.net)} netos.`,
    lead: 'Escribe tu sueldo, los días de aguinaldo de tu empresa y los días que trabajaste en el año.',
    calc: calcForm('mx-aguinaldo', [
      salary(),
      num('days', 'Días de aguinaldo', MX.aguinaldoDays, { step: '1', help: 'La ley da al menos 15 días; muchas empresas dan 20 o 30.' }),
      num('worked', 'Días trabajados en el año', 365, { step: '1', help: 'Si entraste este año, cuenta desde tu primer día.' }),
    ], [
      head('Aguinaldo bruto', 'gross', 'Neto aproximado: <span data-out="net"></span>', '$0'),
      brk([['Salario diario', 'daily'], ['Parte exenta (30 UMA)', 'exempt'], ['Parte gravada', 'taxable'], ['ISR del aguinaldo', 'isr', 'tax'], ['Aguinaldo neto', 'net2', 'net']]),
    ]),
    body: `<section><h2>Aguinaldo de 15 días según el sueldo</h2>${table(['Sueldo mensual', 'Aguinaldo bruto', 'ISR', 'Neto'], rowsHtml)}</section>
<section><h2>Reglas del aguinaldo</h2><ul><li>Se paga antes del <b>20 de diciembre</b> y es de al menos 15 días de salario (artículo 87 de la LFT).</li><li>Si no trabajaste el año completo, te toca la parte proporcional: días de aguinaldo × días trabajados / 365.</li><li>Están exentos de ISR 30 UMA (${mxn2(MX.exempt.aguinaldo * MX.uma)} con la UMA de ${MX.umaYear}). El resto se suma al sueldo del mes para calcular el impuesto.</li></ul></section>
${links(MXP.aguinaldo)}`,
    faq: [{ q: '¿Cómo calculo mi aguinaldo proporcional?', a: 'Divide tu sueldo mensual entre 30 para obtener el salario diario, multiplícalo por 15 (o los días de tu empresa) y luego por los días trabajados entre 365.' }],
    crumbs: [CRUMB, ['Aguinaldo', null]],
  };
}

function vacationPage() {
  const rowsHtml = [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 25].map((y) => tr([`${y}`, `${mxVacationDays(y)} días`])).join('');
  const ex = mxVacation({ monthly: 15000, years: 1 });
  return {
    path: MXP.vacaciones,
    title: 'Calculadora de vacaciones y prima vacacional',
    h1: 'Calculadora de vacaciones y prima vacacional',
    description: `Calcula tus días de vacaciones según la antigüedad (vacaciones dignas: 12 días el primer año) y tu prima vacacional. Con $15,000 al mes, el primer año la prima es de ${mxn2(ex.premium)}.`,
    lead: 'Escribe tu sueldo y tus años de antigüedad.',
    calc: calcForm('mx-vacaciones', [
      salary(),
      num('years', 'Años de antigüedad', 1, { step: '1', help: 'El año de servicio que estás cumpliendo o acabas de cumplir.' }),
      num('premiumPct', 'Prima vacacional', MX.vacationPremium, { suffix: '%', step: '5', help: 'Mínimo 25 %.' }),
    ], [
      head('Días de vacaciones', 'days', 'Prima vacacional: <span data-out="premium"></span>', '0'),
      brk([['Salario diario', 'daily'], ['Pago de los días de vacaciones', 'pay'], ['Prima vacacional', 'premium2'], ['Parte exenta (15 UMA)', 'exempt'], ['ISR de la prima', 'isr', 'tax'], ['Prima neta', 'net', 'net']]),
    ]),
    body: `<section><h2>Días de vacaciones por antigüedad</h2>${table(['Años', 'Vacaciones'], rowsHtml)}<p class="note">Desde 2023: 12 días el primer año, 2 más por año hasta 20 días a los 5 años, y después 2 días más cada 5 años.</p></section>
<section><h2>Prima vacacional</h2><p>Es al menos el 25 % del salario de los días de vacaciones (artículo 80 de la LFT). Están exentos de ISR 15 UMA al año (${mxn2(MX.exempt.premium * MX.uma)} con la UMA de ${MX.umaYear}).</p></section>
${links(MXP.vacaciones)}`,
    faq: [{ q: '¿Cuántos días de vacaciones me tocan el primer año?', a: '12 días hábiles, con la reforma de vacaciones dignas de 2023. Al segundo año 14, al tercero 16, al cuarto 18 y al quinto 20.' }],
    crumbs: [CRUMB, ['Vacaciones', null]],
  };
}

function separationFields(type) {
  return [
    salary(15000, 'Sueldo bruto mensual sin prestaciones.'),
    num('years', 'Años completos trabajados', 3, { step: '1' }),
    num('daysSince', 'Días desde tu último aniversario', 120, { step: '1', help: 'Para las vacaciones proporcionales del año en curso.' }),
    num('worked', 'Días trabajados en el año calendario', 200, { step: '1', help: 'Desde el 1 de enero (o tu ingreso) hasta tu salida, para el aguinaldo proporcional.' }),
    num('pending', 'Días trabajados que no te han pagado', 0, { step: '1' }),
    num('vacationPending', 'Días de vacaciones de años anteriores sin tomar', 0, { step: '1' }),
    num('aguinaldoDays', 'Días de aguinaldo al año', MX.aguinaldoDays, { step: '1' }),
    ...(type === 'despido' ? [select('twentyDays', '¿Incluir 20 días por año?', { no: 'No', yes: 'Sí (si el patrón no te reinstala)' }, 'no')] : [select('type', 'Motivo de salida', { renuncia: 'Renuncia voluntaria', despido: 'Despido injustificado' }, 'renuncia')]),
  ];
}
const separationResults = [
  brk([['Salario diario', 'daily'], ['Salario diario integrado', 'integrated'], ['Días trabajados pendientes', 'salary'], ['Aguinaldo proporcional', 'aguinaldo'], ['Vacaciones (<span data-out="vacDays"></span> días)', 'vacation'], ['Prima vacacional', 'premium'], ['Finiquito', 'finiquito', 'net'],
    ['Indemnización de 3 meses', 'threeMonths'], ['20 días por año', 'twenty'], ['Prima de antigüedad', 'seniority'], ['Total bruto', 'total2', 'net']]),
  warnP,
];

function finiquitoPage() {
  const ex = mxSeparation({ monthly: 15000 });
  return {
    path: MXP.finiquito,
    title: 'Calculadora de finiquito: renuncia o despido',
    h1: 'Calculadora de finiquito',
    description: `Calcula tu finiquito: días pendientes, aguinaldo proporcional, vacaciones y prima vacacional. Con $15,000 al mes y 3 años, al renunciar a mitad de año te tocan unos ${mxn0(ex.total)}.`,
    lead: 'El finiquito se paga siempre que terminas una relación de trabajo, también si renuncias. Escribe tu sueldo y tus fechas.',
    calc: calcForm('mx-finiquito', separationFields('renuncia'), [head('Total a recibir', 'total', 'Finiquito: <span data-out="finiquito2"></span>', '$0'), ...separationResults]),
    body: `<section><h2>Qué incluye el finiquito</h2><ul><li><b>Salario pendiente:</b> los días trabajados que no te han pagado.</li><li><b>Aguinaldo proporcional:</b> la parte de los 15 días que generaste en el año.</li><li><b>Vacaciones no disfrutadas</b> y su <b>prima vacacional</b> de al menos 25 %.</li><li><b>Prima de antigüedad:</b> 12 días por año si renuncias con 15 años o más (con tope de 2 salarios mínimos diarios).</li></ul><p>Si te despiden sin causa justificada, además te toca una indemnización. Usa la <a href="${MXP.liquidacion}">calculadora de liquidación</a>.</p></section>
${links(MXP.finiquito)}`,
    faq: [{ q: '¿Qué diferencia hay entre finiquito y liquidación?', a: 'El finiquito son las prestaciones que ya generaste y se paga siempre. La liquidación es el finiquito más la indemnización por despido injustificado: 3 meses de salario, prima de antigüedad y, en su caso, 20 días por año.' }],
    crumbs: [CRUMB, ['Finiquito', null]],
  };
}

function liquidacionPage() {
  const rowsHtml = [1, 3, 5, 10, 15, 20].map((y) => { const a = mxSeparation({ monthly: 15000, years: y, daysSince: 0, worked: 0, type: 'despido' }), b = mxSeparation({ monthly: 15000, years: y, daysSince: 0, worked: 0, type: 'despido', twentyDays: true }); return tr([`${y}`, mxn0(a.threeMonths), mxn0(a.seniority), mxn0(a.indemnity), mxn0(b.indemnity)]); }).join('');
  const ex = mxSeparation({ monthly: 15000, type: 'despido' });
  return {
    path: MXP.liquidacion,
    title: 'Calculadora de liquidación por despido injustificado',
    h1: 'Calculadora de liquidación',
    description: `Calcula tu liquidación por despido: 3 meses de salario integrado, prima de antigüedad, 20 días por año y finiquito. Con $15,000 al mes y 3 años son unos ${mxn0(ex.total)}.`,
    lead: 'Si te despiden sin causa justificada te toca el finiquito más una indemnización. Escribe tu sueldo y tu antigüedad.',
    calc: calcForm('mx-liquidacion', separationFields('despido'), [head('Liquidación total', 'total', 'Indemnización: <span data-out="indemnity"></span>', '$0'), ...separationResults]),
    body: `<section><h2>Indemnización con un sueldo de $15,000</h2>${table(['Años', '3 meses', 'Prima de antigüedad', 'Indemnización', 'Con 20 días por año'], rowsHtml)}<p class="note">Sin finiquito. La indemnización usa el salario diario integrado (${mxNum(MX_INTEGRATION, 4)} × salario diario).</p></section>
<section><h2>Qué incluye la liquidación</h2><ul><li><b>3 meses de salario integrado</b> (artículo 50 de la LFT).</li><li><b>Prima de antigüedad:</b> 12 días por año, con el salario topado a 2 salarios mínimos (${mxn2(2 * MX.sm)} diarios).</li><li><b>20 días por año</b> cuando el patrón se niega a reinstalarte; muchos acuerdos lo incluyen.</li><li>El finiquito: salario pendiente, aguinaldo, vacaciones y prima vacacional proporcionales.</li><li>La indemnización está exenta de ISR hasta 90 UMA por año de servicio.</li></ul></section>
${links(MXP.liquidacion)}`,
    faq: [{ q: '¿Cuánto me toca de liquidación con 1 año?', a: `Con $15,000 al mes: unos ${mxn0(mxSeparation({ monthly: 15000, years: 1, daysSince: 0, worked: 0, type: 'despido' }).indemnity)} de indemnización (3 meses más prima de antigüedad), más tu finiquito.` }],
    crumbs: [CRUMB, ['Liquidación', null]],
  };
}

function ptuPage() {
  const ex = mxPtu({});
  return {
    path: MXP.ptu,
    title: 'Calculadora de PTU: reparto de utilidades',
    h1: 'Calculadora de PTU',
    description: `Calcula tu reparto de utilidades: 10 % de la utilidad de la empresa, la mitad por días trabajados y la mitad por salario, con el tope de 3 meses. En el ejemplo te tocan ${mxn0(ex.gross)}.`,
    lead: 'Escribe la utilidad de la empresa y los totales de días y salarios de la plantilla (aparecen en el proyecto de reparto), y tus datos.',
    calc: calcForm('mx-ptu', [
      num('profit', 'Utilidad fiscal de la empresa', 5000000, { ...peso, step: '100000' }),
      num('totalDays', 'Días trabajados por toda la plantilla', 7300, { step: '1' }),
      num('totalWages', 'Salarios pagados a toda la plantilla', 3000000, { ...peso, step: '10000' }),
      num('days', 'Tus días trabajados en el año', 365, { step: '1' }),
      salary(),
      num('average', 'Tu PTU promedio de los últimos 3 años', 0, { ...peso, step: '500', help: 'Opcional. El tope es el mayor entre 3 meses de salario y este promedio.' }),
    ], [
      head('Tu PTU bruta', 'gross', 'Neta aproximada: <span data-out="net"></span>', '$0'),
      brk([['PTU a repartir (10 %)', 'pool'], ['Por días trabajados', 'byDays'], ['Por salario', 'byWages'], ['Tope (3 meses o promedio)', 'cap'], ['Parte exenta (15 UMA)', 'exempt'], ['ISR', 'isr', 'tax'], ['PTU neta', 'net2', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Cómo se reparte la PTU</h2><ul><li>Las empresas reparten el <b>10 %</b> de su utilidad fiscal entre los trabajadores.</li><li>La mitad se reparte según los días trabajados y la otra mitad según los salarios.</li><li>Desde 2021 hay un tope: 3 meses de salario o el promedio de la PTU de los últimos 3 años, lo que sea mayor.</li><li>Las empresas pagan antes del 30 de mayo; las personas físicas con actividad empresarial, antes del 29 de junio.</li><li>Están exentos de ISR 15 UMA (${mxn2(MX.exempt.ptu * MX.uma)} en ${Y}).</li></ul></section>
${links(MXP.ptu)}`,
    faq: [{ q: '¿Quién no recibe PTU?', a: 'Directores, administradores y gerentes generales, trabajadores eventuales con menos de 60 días en el año y empleados de empresas de nueva creación en su primer año, entre otros.' }],
    crumbs: [CRUMB, ['PTU', null]],
  };
}

// ---------------- dinero ----------------

function vatPage() {
  const rowsHtml = [100, 500, 1000, 5000, 10000].map((a) => tr([mxn2(a), mxn2(vat({ amount: a, rate: 16 }).gross), mxn2(vat({ amount: a, rate: 8 }).gross), mxn2(vat({ amount: a, mode: 'remove', rate: 16 }).net)])).join('');
  return {
    path: MXP.vat,
    title: 'Calculadora de IVA México: agregar o quitar el 16 %',
    h1: 'Calculadora de IVA',
    description: 'Agrega el IVA del 16 % a un precio o desglósalo de un precio con IVA incluido. También con la tasa del 8 % de la región fronteriza.',
    lead: 'Escribe un importe, elige la tasa y si quieres agregar o quitar el IVA.',
    calc: calcForm('mx-iva', [
      num('amount', 'Importe', 1000, { ...peso, step: '0.01' }),
      select('rate', 'Tasa de IVA', { 16: '16 % (general)', 8: '8 % (región fronteriza)' }, 16),
      select('mode', 'El importe es', { add: 'Sin IVA (agregar IVA)', remove: 'Con IVA (quitar IVA)' }, 'add'),
    ], [
      head('<span data-out="label">Total con IVA</span>', 'headline', '', '$0'),
      brk([['Subtotal (sin IVA)', 'net'], ['IVA', 'tax'], ['Total con IVA', 'gross', 'net']]),
    ]),
    body: `<section><h2>Tabla de IVA</h2>${table(['Sin IVA', 'Con IVA 16 %', 'Con IVA 8 %', 'Sin IVA (si incluía 16 %)'], rowsHtml)}</section>
<section><h2>Cómo sacar el IVA</h2><ul><li>Agregar el 16 %: multiplica por 1.16.</li><li>Quitar el IVA: divide entre 1.16. El IVA es el total menos ese resultado.</li><li>Alimentos básicos y medicinas tienen tasa del 0 %.</li></ul></section>
${links(MXP.vat)}`,
    faq: [{ q: '¿Cómo saco el IVA de una cantidad?', a: 'Divide la cantidad entre 1.16 para obtener el subtotal. De $1,160 con IVA, $1,000 son el subtotal y $160 el IVA.' }],
    crumbs: [CRUMB, ['IVA', null]],
  };
}

function loanPage() {
  const ex = loan({ amount: 50000, ratePct: 30, months: 24, vatOnInterest: 16 });
  const rowsHtml = [10000, 20000, 50000, 100000, 200000].map((a) => tr([mxn0(a), ...[12, 24, 36].map((m) => mxn2(loan({ amount: a, ratePct: 30, months: m, vatOnInterest: 16 }).payment))])).join('');
  return {
    path: MXP.loan,
    title: 'Calculadora de préstamos personales con IVA y CAT',
    h1: 'Calculadora de préstamos',
    description: `Calcula el pago mensual de un préstamo personal o de auto, con el IVA sobre los intereses y la comisión por apertura. $50,000 a 24 meses al 30 % anual son ${mxn2(ex.payment)} al mes.`,
    lead: 'Escribe el monto, la tasa de interés anual, el plazo y la comisión por apertura.',
    calc: calcForm('mx-loan', [
      num('amount', 'Monto del préstamo', 50000, { ...peso, step: '1000' }),
      num('ratePct', 'Tasa de interés anual (sin IVA)', 30, { suffix: '%', step: '0.5' }),
      num('months', 'Plazo en meses', 24, { step: '6' }),
      num('feePct', 'Comisión por apertura', 0, { suffix: '%', step: '0.5' }),
      select('vatOnInterest', 'IVA sobre intereses', { 16: 'Sí, 16 %', 0: 'No (crédito hipotecario)' }, 16),
    ], [
      head('Pago mensual', 'payment', 'CAT aproximado sin IVA: <span data-out="effective"></span>', '$0'),
      brk([['Intereses con IVA', 'interest'], ['Comisión por apertura', 'fee'], ['Costo total del crédito', 'cost'], ['Pagarás en total', 'total', 'net']]),
    ]),
    body: `<section><h2>Pago mensual al 30 % anual más IVA</h2>${table(['Monto', '12 meses', '24 meses', '36 meses'], rowsHtml)}</section>
<section><h2>Tasa, IVA y CAT</h2><p>En México los intereses de los créditos personales y de auto pagan IVA del 16 %, así que una tasa del 30 % se convierte en 34.8 % efectiva. El CAT (Costo Anual Total) suma la tasa y las comisiones, sin IVA, y es el dato que debes comparar entre bancos.</p></section>
${links(MXP.loan)}`,
    faq: [{ q: '¿Qué es el CAT?', a: 'El Costo Anual Total: un porcentaje que incluye la tasa de interés y las comisiones de un crédito, sin IVA. Sirve para comparar créditos; un CAT más bajo es un crédito más barato.' }],
    crumbs: [CRUMB, ['Préstamos', null]],
  };
}

function mortgagePage() {
  const M = MX.mortgage;
  const ex = mxMortgage({ price: 2500000 });
  const rowsHtml = [1000000, 1500000, 2500000, 3500000, 5000000].map((p) => tr([mxn0(p), ...[15, 20].map((y) => mxn0(mxMortgage({ price: p, years: y }).payment)), mxn0(mxMortgage({ price: p }).incomeNeeded)])).join('');
  return {
    path: MXP.mortgage,
    title: 'Calculadora de crédito hipotecario: mensualidad',
    h1: 'Calculadora de crédito hipotecario',
    description: `Calcula la mensualidad de tu crédito hipotecario, el enganche, los gastos notariales y el ingreso que te piden. Una casa de $2,500,000 con 10 % de enganche a 20 años son unos ${mxn0(ex.payment)} al mes.`,
    lead: 'Escribe el valor de la vivienda, el enganche, la tasa y el plazo.',
    calc: calcForm('mx-mortgage', [
      num('price', 'Valor de la vivienda', 2500000, { ...peso, step: '50000' }),
      num('downPct', 'Enganche', 10, { suffix: '%', step: '1' }),
      num('ratePct', 'Tasa de interés anual', M.rate, { suffix: '%', step: '0.1' }),
      select('years', 'Plazo', { 10: '10 años', 15: '15 años', 20: '20 años' }, 20),
      num('closingPct', 'Gastos notariales y de escrituración', M.closing, { suffix: '%', step: '0.5', help: 'Entre 5 % y 8 % del valor, según el estado.' }),
    ], [
      head('Mensualidad', 'payment', 'Ingreso mensual recomendado: <span data-out="incomeNeeded"></span>', '$0'),
      brk([['Enganche', 'down'], ['Monto del crédito', 'loan'], ['Gastos notariales', 'closing'], ['Necesitas al firmar', 'cash'], ['Intereses totales', 'interest', 'net']]),
      warnP,
    ]),
    body: `<section><h2>Mensualidad según el valor de la vivienda</h2>${table(['Valor', '15 años', '20 años', 'Ingreso recomendado (20 años)'], rowsHtml)}<p class="note">10 % de enganche y tasa fija de ${mxNum(M.rate, 1)} % anual. Sin seguros de vida y daños, que suman entre 0.5 % y 1 % a la mensualidad.</p></section>
<section><h2>Antes de pedir un crédito hipotecario</h2><ul><li>Los bancos financian hasta el 90 % del valor; el enganche mínimo suele ser del 10 %.</li><li>La mensualidad no debería pasar del 30–35 % de tus ingresos comprobables.</li><li>Además del enganche, necesitas entre 5 % y 8 % para escrituras, impuesto de adquisición y avalúo.</li><li>Con INFONAVIT o FOVISSSTE puedes sumar tu subcuenta de vivienda y un crédito bancario (Cofinavit).</li></ul></section>
${links(MXP.mortgage)}`,
    faq: [{ q: '¿Cuánto debo ganar para un crédito de $2 millones?', a: `A 20 años al ${mxNum(M.rate, 1)} % la mensualidad es de unos ${mxn0(mxMortgage({ price: 2000000, downPct: 0 }).payment)}; los bancos piden ingresos de unos ${mxn0(mxMortgage({ price: 2000000, downPct: 0 }).incomeNeeded)} al mes.` }],
    crumbs: [CRUMB, ['Crédito hipotecario', null]],
  };
}

function compoundPage() {
  const ex = compound({ principal: 10000, monthly: 2000, ratePct: 10, years: 20 });
  const rowsHtml = [6, 8, 10, 12].map((r) => tr([mxPct(r, 0, true), ...[5, 10, 20].map((y) => mxn0(compound({ principal: 10000, monthly: 2000, ratePct: r, years: y }).balance))])).join('');
  return {
    path: MXP.compound,
    title: 'Calculadora de interés compuesto con ahorro mensual',
    h1: 'Calculadora de interés compuesto',
    description: `Calcula cuánto crece tu dinero con interés compuesto y ahorro mensual. $10,000 más $2,000 al mes al 10 % anual se convierten en unos ${mxn0(ex.balance)} en 20 años.`,
    lead: 'Escribe tu ahorro inicial, cuánto ahorras al mes, el rendimiento anual y los años.',
    calc: calcForm('mx-compound', [
      num('principal', 'Ahorro inicial', 10000, { ...peso, step: '1000' }),
      num('monthly', 'Ahorro mensual', 2000, { ...peso, step: '100' }),
      num('ratePct', 'Rendimiento anual', 10, { suffix: '%', step: '0.1' }),
      num('years', 'Años', 20, { step: '1' }),
    ], [
      head('Total al final', 'balance', 'Ahorraste <span data-out="contributed"></span>', '$0'),
      brk([['Ahorrado', 'contributed2'], ['Rendimientos', 'interest', 'net']]),
      scheduleTable(['Año', 'Saldo', 'Rendimientos acumulados']),
    ]),
    body: `<section><h2>$10,000 más $2,000 al mes</h2>${table(['Rendimiento', '5 años', '10 años', '20 años'], rowsHtml)}<p class="note">Antes de impuestos e inflación. CETES, pagarés bancarios y fondos de inversión pagan rendimientos distintos.</p></section>
<section><h2>Qué es el interés compuesto</h2><p>Es ganar rendimientos sobre tus rendimientos anteriores. Mientras más tiempo dejes el dinero, más rápido crece. Regla del 72: divide 72 entre la tasa anual para saber en cuántos años se duplica tu dinero (al 10 %, unos 7 años).</p></section>
${links(MXP.compound)}`,
    faq: [{ q: '¿En cuánto tiempo se duplica mi dinero al 10 %?', a: 'En unos 7 años, según la regla del 72 (72 / 10 = 7.2).' }],
    crumbs: [CRUMB, ['Interés compuesto', null]],
  };
}

export function buildMexicoPages() {
  return [payPage(), isrPage(), aguinaldoPage(), finiquitoPage(), liquidacionPage(), imssPage(), ptuPage(), vacationPage(), vatPage(), loanPage(), mortgagePage(), compoundPage()]
    .map((p) => ({ ...p, region: 'mx', group: 'mx' }));
}

export function mexicoMethodology() {
  return `<section id="mexico"><h2>México (Mexico, in Spanish)</h2><ul>
<li><b>Sources:</b> SAT Anexo 8 RMF ${Y} (monthly ISR tariff, art. 96 LISR), subsidio para el empleo decree (${MX.subsidy.pct}% of the monthly UMA for income up to ${mxn2(MX.subsidy.limit)}; the rate changes with the new UMA in February), INEGI UMA ${MX.umaYear} ($${MX.uma}), CONASAMI minimum wage ($${MX.sm} general, $${MX.smBorder} northern border), Ley del Seguro Social (${Y} contribution rates and employer CEAV table), Ley Federal del Trabajo.</li>
<li><b>Take-home pay:</b> monthly ISR minus the employment subsidy (never below zero), and the employee IMSS share on an integrated daily wage of salary / 30 × ${mxNum(MX_INTEGRATION, 4)}, over a 30.4-day month. Minimum-wage earners have no ISR withheld and the employer pays their IMSS share.</li>
<li><b>Aguinaldo, vacation premium and PTU:</b> exempt 30, 15 and 15 UMA; the taxable part is added to one month's salary and taxed at the monthly tariff.</li>
<li><b>Finiquito and liquidación:</b> daily wage = monthly / 30; vacation days per the 2023 reform, proportional to the days since the last anniversary; dismissal pay of 90 days and optional 20 days a year on the integrated wage; seniority premium of 12 days a year capped at twice the minimum wage.</li>
<li><b>Loans:</b> 16% VAT on interest for consumer loans; the CAT shown excludes VAT.</li></ul></section>`;
}
