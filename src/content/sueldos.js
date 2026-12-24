// Spanish-language salary pages by amount: "30.000 € brutos a neto" (/es/sueldo-neto/30000/) and the way back, "2.000 € netos
// en bruto" (/es/sueldo-bruto/2000/). Amounts are in src/data/sueldos.js; every number comes from the browser engines.
import { SUELDOS } from '../data/sueldos.js';
import { ES, ES_YEARS, esDefaultYear, esNetPay, eur0, eur2, esPct, MX, mxNetPay, mxAguinaldo, mxVacation, mxn0, mxn2, mxPct, mxNum, esNum } from '../es-mx.js';
import { table, tr } from './es-common.js';
import { ESP, esPayForm } from './spain.js';
import { MXP, mxPayForm } from './mexico.js';
import { fitTitle, fitDesc } from './seo.js';

const grid = (items) => `<ul class="link-grid">${items.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>`;
const list = (items) => `<ul>${items.map(([b, t]) => `<li><b>${b}:</b> ${t}</li>`).join('')}</ul>`;
const nearby = (all, x) => { const i = all.indexOf(x); return all.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== x); };
const closest = (all, x) => all.reduce((best, a) => (Math.abs(a - x) < Math.abs(best - x) ? a : best));
/** Smallest gross pay, in steps, whose take-home pay reaches the target. */
const grossFor = (target, netOf, step) => {
  let g = Math.floor(target / step) * step;
  while (netOf(g) < target) g += step;
  return g;
};

// ======================= España =======================

const Y = esDefaultYear();
const other = ES_YEARS.find((y) => y !== Y);
const es = (gross, o = {}) => esNetPay({ gross, payments: 12, ...o });
const S = SUELDOS.es;
const esNote = `<p class="note">Cálculo de ${Y} para una persona menor de 65 años, sin hijos, con contrato indefinido y la escala general del IRPF. Cada comunidad autónoma tiene su propia escala: en Madrid se paga algo menos y en Cataluña o la Comunitat Valenciana algo más.</p>`;
const ES_CRUMB = ['España', ESP.pay];

function esHub() {
  const ex = es(30000);
  return {
    path: S.net,
    title: `Tabla de sueldo bruto a neto ${Y} en España`,
    h1: `Sueldo bruto a neto en España: tabla ${Y}`,
    description: `Tabla de sueldo bruto a neto ${Y}, de 18.000 € a 100.000 €, en 12 y 14 pagas. Con 30.000 € brutos cobras ${eur0(ex.net)} netos al año.`,
    lead: 'Busca tu salario bruto anual y mira cuánto cobras al mes en 12 o 14 pagas, después del IRPF y la Seguridad Social.',
    calc: esPayForm(30000),
    body: `<section><h2>De bruto a neto en ${Y}</h2><p>Neto que llega cada mes según el número de pagas, y total del año.</p>${table(['Bruto', '12 pagas', '14 pagas', 'Al año', 'IRPF'], S.amounts.map((g) => { const a = es(g); return tr([`<a href="${S.net}${g}/">${eur0(g)}</a>`, `<b>${eur0(a.monthly)}</b>`, eur0(es(g, { payments: 14 }).monthly), eur0(a.net), esPct(a.withholding)]); }).join(''))}${esNote}</section>
<section><h2>De neto a bruto</h2><p>Si te han dicho lo que cobrarás en mano, mira qué salario bruto le corresponde.</p>${grid(S.nets.map((n) => [`${eur0(n)} netos en bruto`, `${S.gross}${n}/`]))}</section>
<section><h2>Calculadoras relacionadas</h2>${grid([['Calculadora de sueldo neto', ESP.pay], ['Calculadora de IRPF', ESP.irpf], ['Calculadora de hipoteca', ESP.mortgage], ['Calculadora de finiquito', ESP.settlement]])}</section>`,
    faq: [
      { q: '¿Cuánto es 30.000 € brutos en neto?', a: `${eur0(ex.net)} al año en ${Y}, es decir, ${eur0(ex.monthly)} al mes en 12 pagas, sin hijos y con contrato indefinido.` },
      { q: '¿Qué se descuenta del sueldo bruto?', a: 'La cotización del trabajador a la Seguridad Social y la retención del IRPF, que sube con el sueldo y baja si tienes hijos.' },
    ],
    crumbs: [ES_CRUMB, ['Sueldo neto por salario', null]],
  };
}

function esNetPage(gross) {
  const k = eur0(gross);
  const a = es(gross), b = es(gross, { payments: 14 });
  const temp = es(gross, { temporary: true });
  const up = es(gross + 1000).net - a.net;
  const alt = es(gross, { year: other }).net;
  const [y1, y2, n1, n2] = other < Y ? [other, Y, alt, a.net] : [Y, other, a.net, alt];
  const diff = Math.round(n2 - n1);
  const back = closest(S.nets, a.monthly);
  return {
    path: `${S.net}${gross}/`,
    title: fitTitle(`${k} brutos a neto ${Y}`, 'cuánto cobras al mes', 'sueldo al mes'),
    h1: `${k} brutos al año: cuánto es en neto`,
    description: fitDesc(`${k} brutos son ${eur0(a.net)} netos al año en ${Y}: ${eur0(a.monthly)} al mes en 12 pagas o ${eur0(b.monthly)} en 14.`, `El IRPF se lleva el ${esPct(a.withholding)}.`),
    lead: `Con un salario de ${k} brutos cobras ${eur0(a.monthly)} netos al mes en 12 pagas, o ${eur0(b.monthly)} en 14 pagas, en ${Y}. Al año son ${eur0(a.net)} después del IRPF y la Seguridad Social.`,
    calc: esPayForm(gross, 12),
    body: `<section><h2>${k} brutos en 12 y en 14 pagas</h2>${table(['', '12 pagas', '14 pagas'], [['Bruto en cada paga', eur2(a.perPayment), eur2(b.perPayment)], ['Neto al mes', `<b>${eur2(a.monthly)}</b>`, `<b>${eur2(b.monthly)}</b>`], ['Neto en cada paga extra', '–', eur2(b.extra)], ['Neto al año', eur2(a.net), eur2(b.net)]].map(tr).join(''))}</section>
<section><h2>Qué te descuentan</h2>${table(['', 'Al año', 'Al mes', 'Del bruto'], [['Seguridad Social', a.ss.total], ['IRPF', a.tax], ['<b>Sueldo neto</b>', a.net]].map(([l, v]) => tr([l, eur0(v), eur0(v / 12), esPct(v / gross)])).join(''))}${esNote}</section>
<section><h2>${k} brutos según tus hijos</h2>${table(['Hijos', 'IRPF al año', 'Neto al mes (12 pagas)', 'Neto al mes (14 pagas)'], [0, 1, 2, 3].map((c) => { const x = es(gross, { children: c }); return tr([c ? `${c}` : 'Sin hijos', eur0(x.tax), `<b>${eur0(x.monthly)}</b>`, eur0(es(gross, { children: c, payments: 14 }).monthly)]); }).join(''))}<p class="note">Con el mínimo por descendientes completo. Si los dos padres presentan la renta por separado, se reparte a medias.</p></section>
<section><h2>Qué cambia tu nómina</h2>${list([
      ['Si te suben 1.000 € brutos', `cobras ${eur0(up)} más al año, unos ${eur0(up / 12)} al mes. Tu tipo marginal del IRPF es del ${esPct(a.marginal, 0)}.`],
      ['Con contrato temporal', `cotizas algo más por desempleo y cobras ${eur0(temp.monthly)} al mes en 12 pagas.`],
      [`De ${y1} a ${y2}`, diff === 0 ? 'el neto no cambia.' : `el neto pasa de ${eur0(n1)} a ${eur0(n2)} al año, ${eur0(Math.abs(diff))} ${diff > 0 ? 'más' : 'menos'}.`],
      ['Comparado con el salario mínimo', `${k} es ${esNum(gross / ES.years[Y].smi, 1)} veces el SMI de ${Y} (${eur0(ES.years[Y].smi)} al año).`],
    ])}</section>
<section><h2>Otros sueldos</h2>${grid([...nearby(S.amounts, gross).map((g) => [`${eur0(g)} brutos a neto`, `${S.net}${g}/`]), [`${eur0(back)} netos en bruto`, `${S.gross}${back}/`], ['Tabla de bruto a neto', S.net], ['Calculadora de IRPF', ESP.irpf]])}</section>`,
    faq: [
      { q: `¿Cuánto se cobra al mes con ${k} brutos anuales?`, a: `${eur0(a.monthly)} al mes si cobras en 12 pagas. En 14 pagas son ${eur0(b.monthly)} al mes y dos pagas extra de ${eur0(b.extra)}.` },
      { q: `¿Cuánto IRPF se paga con ${k} brutos?`, a: `Unos ${eur0(a.tax)} al año en ${Y}, una retención del ${esPct(a.withholding)}, sin hijos. Con dos hijos baja a ${eur0(es(gross, { children: 2 }).tax)}.` },
    ],
    crumbs: [ES_CRUMB, ['Sueldo neto por salario', S.net], [`${k} brutos`, null]],
  };
}

function esGrossPage(net) {
  const k = eur0(net);
  const g12 = grossFor(net, (g) => es(g).monthly, 10), g14 = grossFor(net, (g) => es(g, { payments: 14 }).monthly, 10);
  const a = es(g12), b = es(g14, { payments: 14 });
  const kids = [1, 2, 3].map((c) => [c, grossFor(net, (g) => es(g, { children: c }).monthly, 10)]);
  const near = closest(S.amounts, g12);
  return {
    path: `${S.gross}${net}/`,
    title: fitTitle(`${k} netos al mes en bruto ${Y}`, '12 y 14 pagas'),
    h1: `${k} netos al mes: cuánto es en bruto`,
    description: fitDesc(`Para cobrar ${k} netos al mes en ${Y} necesitas ${eur0(g12)} brutos al año en 12 pagas, o ${eur0(g14)} en 14 pagas.`, 'Con IRPF y Seguridad Social.'),
    lead: `Para llevarte ${k} al mes necesitas un salario bruto de unos ${eur0(g12)} al año si cobras en 12 pagas, o de ${eur0(g14)} si son 14, en ${Y}.`,
    calc: esPayForm(g12, 12),
    body: `<section><h2>De ${k} netos a bruto</h2>${table(['', '12 pagas', '14 pagas'], [['Bruto al año', `<b>${eur0(g12)}</b>`, `<b>${eur0(g14)}</b>`], ['Bruto en cada paga', eur0(a.perPayment), eur0(b.perPayment)], ['Seguridad Social al año', eur0(a.ss.total), eur0(b.ss.total)], ['IRPF al año', eur0(a.tax), eur0(b.tax)], ['Neto al año', eur0(a.net), eur0(b.net)]].map(tr).join(''))}${esNote}</section>
<section><h2>Por qué en 14 pagas hace falta más bruto</h2><p>Con 14 pagas, parte del sueldo se guarda para las dos pagas extra. Para ver ${k} en la nómina de cada mes hace falta un salario anual mayor, pero al final del año también cobras más: ${eur0(b.net)} netos frente a ${eur0(a.net)}.</p></section>
<section><h2>Si tienes hijos</h2>${table(['Hijos', 'Bruto anual necesario (12 pagas)'], kids.map(([c, g]) => tr([`${c}`, eur0(g)])).join(''))}<p class="note">Con hijos pagas menos IRPF, así que llegas al mismo neto con menos bruto.</p></section>
<section><h2>Otras cantidades</h2>${grid([...nearby(S.nets, net).map((n) => [`${eur0(n)} netos en bruto`, `${S.gross}${n}/`]), [`${eur0(near)} brutos a neto`, `${S.net}${near}/`], ['Tabla de bruto a neto', S.net], ['Calculadora de sueldo neto', ESP.pay]])}</section>`,
    faq: [
      { q: `¿Cuánto es ${k} netos en bruto anual?`, a: `Unos ${eur0(g12)} brutos al año en 12 pagas y ${eur0(g14)} en 14 pagas, para una persona sin hijos en ${Y}.` },
      { q: `¿Qué me descuentan para cobrar ${k} al mes?`, a: `En 12 pagas, ${eur0(a.tax / 12)} de IRPF y ${eur0(a.ss.total / 12)} de Seguridad Social cada mes.` },
    ],
    crumbs: [ES_CRUMB, ['Sueldo neto por salario', S.net], [`${k} netos`, null]],
  };
}

export const buildSpainSalaryPages = () => [esHub(), ...S.amounts.map(esNetPage), ...S.nets.map(esGrossPage)].map((p) => ({ ...p, region: 'es', group: 'es' }));

// ======================= Países con sueldo mensual =======================

// calc(m): { net, lines: [[concepto, importe]] } for a month. extras(m, r): [título, texto] pairs.
const MONTHLY = {
  mx: {
    ...SUELDOS.mx, place: 'México', year: MX.year, m0: mxn0, pct: mxPct, form: mxPayForm, home: MXP.pay, step: 1,
    word: 'neto', taxes: 'ISR e IMSS', taxesLong: 'el ISR y las cuotas del IMSS', half: 'quincena', example: 15000,
    calc: (m) => { const r = mxNetPay({ monthly: m }); return { net: r.net, lines: [['ISR', r.isr.tax], ['IMSS', r.imss.workerTotal]], raw: r }; },
    note: `Cálculo de ${MX.year} con la tarifa mensual del SAT, el subsidio para el empleo y la cuota obrera del IMSS. No incluye vales, fondo de ahorro, INFONAVIT ni otras prestaciones o descuentos.`,
    extras(m, r) {
      const ag = mxAguinaldo({ monthly: m }), vac = mxVacation({ monthly: m, years: 1 });
      return [
        ['Aguinaldo', `con 15 días te tocan ${mxn0(ag.gross)} brutos, ${mxn0(ag.net)} después de ISR, antes del 20 de diciembre.`],
        ['Prima vacacional', `el primer año son 12 días de vacaciones y una prima de ${mxn0(vac.premium)}.`],
        ['Comparado con el salario mínimo', `${mxn0(m)} al mes es ${mxNum(m / (MX.sm * 30.4), 1)} veces el salario mínimo general de ${MX.year} (${mxn2(MX.sm)} diarios).`],
        ['Lo que le cuestas a la empresa', `además de tu sueldo paga unos ${mxn0(r.raw.imss.employerTotal)} al mes de IMSS, retiro e INFONAVIT.`],
        ...(m <= MX.subsidy.limit ? [['Subsidio para el empleo', `tu ISR baja ${mxn0(r.raw.isr.subsidy)} al mes porque ganas menos de ${mxn2(MX.subsidy.limit)}.`]] : []),
      ];
    },
    related: [['Calculadora de sueldo neto', MXP.pay], ['Calculadora de ISR', MXP.isr], ['Calculadora de aguinaldo', MXP.aguinaldo], ['Calculadora de finiquito', MXP.finiquito]],
  },
};

const crumb = (c) => [c.place, c.home];
const hubName = (c) => `Sueldo ${c.word} por monto`;

function monthlyHub(c) {
  const r = c.calc(c.example);
  const k = c.m0(c.example);
  return {
    path: c.net,
    title: fitTitle(`Tabla de sueldo bruto a ${c.word} ${c.year} en ${c.place}`),
    h1: `Sueldo bruto a ${c.word} en ${c.place}: tabla ${c.year}`,
    description: fitDesc(`Tabla de sueldo bruto a ${c.word} ${c.year} en ${c.place}, con ${c.taxes}. Con ${k} brutos al mes recibes ${c.m0(r.net)}.`),
    lead: `Busca tu sueldo bruto mensual y mira cuánto recibes al mes y por ${c.half} después de ${c.taxesLong}.`.replace('de el ', 'del '),
    calc: c.form(c.example),
    body: `<section><h2>De bruto a ${c.word} en ${c.year}</h2>${table(['Bruto al mes', ...r.lines.map(([l]) => l), `${c.word[0].toUpperCase()}${c.word.slice(1)} al mes`, `Por ${c.half}`], c.amounts.map((m) => { const x = c.calc(m); return tr([`<a href="${c.net}${m}/">${c.m0(m)}</a>`, ...x.lines.map(([, v]) => c.m0(v)), `<b>${c.m0(x.net)}</b>`, c.m0(x.net / 2)]); }).join(''))}<p class="note">${c.note}</p></section>
<section><h2>De ${c.word} a bruto</h2><p>Si sabes cuánto quieres recibir, mira qué sueldo bruto tienes que pedir.</p>${grid(c.nets.map((n) => [`${c.m0(n)} ${c.word}s en bruto`, `${c.gross}${n}/`]))}</section>
<section><h2>Calculadoras relacionadas</h2>${grid(c.related)}</section>`,
    faq: [
      { q: `¿Cuánto es ${k} brutos en ${c.word}?`, a: `${c.m0(r.net)} al mes en ${c.year}, o ${c.m0(r.net / 2)} por ${c.half}, después de ${c.taxesLong}.`.replace('de el ', 'del ') },
      { q: '¿Qué diferencia hay entre sueldo bruto y neto?', a: `El bruto es lo que acuerdas con la empresa. El ${c.word} es lo que llega a tu cuenta después de los descuentos obligatorios: ${c.taxesLong}.` },
    ],
    crumbs: [crumb(c), [hubName(c), null]],
  };
}

function monthlyNetPage(c, m) {
  const k = c.m0(m);
  const r = c.calc(m);
  const off = m - r.net;
  const jump = m >= 1000000 ? 100000 : m >= 100000 ? 10000 : 1000;
  const up = c.calc(m + jump).net - r.net;
  const back = closest(c.nets, r.net);
  return {
    path: `${c.net}${m}/`,
    title: fitTitle(`${k} brutos a ${c.word} ${c.year} en ${c.place}`, 'sueldo al mes'),
    h1: `${k} brutos al mes: cuánto es en ${c.word}`,
    description: fitDesc(`Con ${k} brutos al mes recibes ${c.m0(r.net)} ${c.word}s en ${c.place} en ${c.year}, o ${c.m0(r.net / 2)} por ${c.half}.`, `Te descuentan ${c.m0(off)} de ${c.taxes}.`),
    lead: `Un sueldo de ${k} brutos al mes en ${c.place} te deja ${c.m0(r.net)} ${c.word}s en ${c.year}: ${c.m0(r.net / 2)} por ${c.half}. Los descuentos suman ${c.m0(off)} al mes, el ${c.pct(off / m)} del bruto.`,
    calc: c.form(m),
    body: `<section><h2>Qué te descuentan de ${k}</h2>${table(['', 'Al mes', 'Al año', 'Del bruto'], [['Sueldo bruto', m], ...r.lines, [`<b>Sueldo ${c.word}</b>`, r.net]].map(([l, v]) => tr([l, c.m0(v), c.m0(v * 12), c.pct(v / m)])).join(''))}<p class="note">${c.note}</p></section>
<section><h2>${k} al mes por ${c.half}, semana y día</h2>${table(['Por', 'Bruto', c.word === 'neto' ? 'Neto' : 'Líquido'], [['Año', 12], ['Mes', 1], [c.half[0].toUpperCase() + c.half.slice(1), 1 / 2], ['Semana', 12 / 52], ['Día', 1 / 30]].map(([l, f]) => tr([l, c.m0(m * f), `<b>${c.m0(r.net * f)}</b>`])).join(''))}</section>
<section><h2>Lo que conviene saber con este sueldo</h2>${list([...c.extras(m, r), [`Si te suben ${c.m0(jump)} brutos`, up > 0 ? `recibes ${c.m0(up)} más al mes.` : `recibes ${c.m0(-up)} menos al mes, porque pierdes un beneficio para sueldos bajos.`]])}</section>
<section><h2>Otros sueldos</h2>${grid([...nearby(c.amounts, m).map((x) => [`${c.m0(x)} brutos a ${c.word}`, `${c.net}${x}/`]), [`${c.m0(back)} ${c.word}s en bruto`, `${c.gross}${back}/`], ['Tabla de sueldos', c.net], ...c.related.slice(1)])}</section>`,
    faq: [
      { q: `¿Cuánto me queda de un sueldo de ${k}?`, a: `${c.m0(r.net)} al mes en ${c.year}, o ${c.m0(r.net / 2)} por ${c.half}, después de ${c.taxesLong}.`.replace('de el ', 'del ') },
      { q: `¿Cuánto me descuentan de ${k} brutos?`, a: `${c.m0(off)} al mes: ${r.lines.map(([l, v]) => `${c.m0(v)} de ${l}`).join(', ').replace(/, (?!.*, )/, ' y ')}.` },
    ],
    crumbs: [crumb(c), [hubName(c), c.net], [`${k} brutos`, null]],
  };
}

function monthlyGrossPage(c, net) {
  const k = c.m0(net);
  const g = grossFor(net, (m) => c.calc(m).net, c.step);
  const r = c.calc(g);
  const near = closest(c.amounts, g);
  return {
    path: `${c.gross}${net}/`,
    title: fitTitle(`${k} ${c.word}s en bruto ${c.year} en ${c.place}`, 'cuánto pedir'),
    h1: `${k} ${c.word}s al mes: cuánto es en bruto`,
    description: fitDesc(`Para recibir ${k} ${c.word}s al mes en ${c.place} necesitas un sueldo bruto de ${c.m0(g)} en ${c.year}.`, `Los descuentos son ${c.m0(g - r.net)} de ${c.taxes}.`),
    lead: `Para que te lleguen ${k} al mes tienes que acordar un sueldo bruto de unos ${c.m0(g)} en ${c.year}. La diferencia, ${c.m0(g - r.net)}, se va en ${c.taxesLong}.`,
    calc: c.form(Math.round(g)),
    body: `<section><h2>De ${k} ${c.word}s a bruto</h2>${table(['', 'Al mes', 'Al año'], [['<b>Sueldo bruto</b>', g], ...r.lines, [`Sueldo ${c.word}`, r.net]].map(([l, v]) => tr([l, c.m0(v), c.m0(v * 12)])).join(''))}<p class="note">${c.note}</p></section>
<section><h2>Cómo negociar en bruto</h2><p>Las ofertas de trabajo suelen decir el sueldo bruto. Si tu meta es recibir ${k}, pide al menos ${c.m0(g)} brutos y pregunta si la cifra que te ofrecen es bruta o ${c.word === 'neto' ? 'neta' : 'líquida'}: aquí la diferencia es de ${c.m0((g - r.net) * 12)} al año.</p></section>
<section><h2>Lo que conviene saber con este sueldo</h2>${list(c.extras(g, r))}</section>
<section><h2>Otras cantidades</h2>${grid([...nearby(c.nets, net).map((n) => [`${c.m0(n)} ${c.word}s en bruto`, `${c.gross}${n}/`]), [`${c.m0(near)} brutos a ${c.word}`, `${c.net}${near}/`], ['Tabla de sueldos', c.net], ...c.related.slice(0, 2)])}</section>`,
    faq: [
      { q: `¿Cuánto es ${k} ${c.word}s en bruto?`, a: `Unos ${c.m0(g)} brutos al mes en ${c.year}, ${c.m0(g * 12)} al año.` },
      { q: `¿Cuánto me descuentan si recibo ${k}?`, a: `${c.m0(g - r.net)} al mes: ${r.lines.map(([l, v]) => `${c.m0(v)} de ${l}`).join(', ').replace(/, (?!.*, )/, ' y ')}.` },
    ],
    crumbs: [crumb(c), [hubName(c), c.net], [`${k} ${c.word}s`, null]],
  };
}

export const buildMonthlySalaryPages = (region) => {
  const c = MONTHLY[region];
  return [monthlyHub(c), ...c.amounts.map((m) => monthlyNetPage(c, m)), ...c.nets.map((n) => monthlyGrossPage(c, n))].map((p) => ({ ...p, region, group: region }));
};
