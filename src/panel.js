// Private dashboard at /panel/ (noindex, blocked in robots.txt). Data: data/stats.json, filled daily by scripts/stats.mjs.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => Math.round(n || 0).toLocaleString('es-AR');
const ddmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

// Every date from the first one in `keys` to `last`, so days with no data show as 0.
function dayRange(first, last) {
  const out = [];
  for (let d = new Date(first + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= last; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out.slice(-30);
}

// Single-series bar chart (inline SVG). Value on the last bar and on the max; every bar has a hover tooltip.
export function barChart(points, unit) {
  if (!points.length) return '<p class="psmall">Sin datos todavía.</p>';
  const W = 640, H = 230, top = 22, bottom = 26, left = 8, right = 8;
  const max = Math.max(1, ...points.map((p) => p.value));
  const slot = (W - left - right) / points.length;
  const bw = Math.max(4, Math.min(44, slot - 4));
  const maxI = points.findIndex((p) => p.value === max);
  const every = Math.ceil(points.length / 10);
  const bars = points.map((p, i) => {
    const h = p.value ? Math.max(2, (p.value / max) * (H - top - bottom)) : 0;
    const x = left + i * slot + (slot - bw) / 2;
    const y = H - bottom - h;
    const r = Math.min(4, h / 2, bw / 2);
    const path = h ? `M${x},${H - bottom}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${H - bottom}Z` : '';
    const label = i === points.length - 1 || i === maxI ? `<text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" class="pv">${num(p.value)}</text>` : '';
    const tick = i % every === 0 || i === points.length - 1 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="pt">${esc(p.label)}</text>` : '';
    return `<g><title>${esc(p.label)}: ${num(p.value)} ${esc(unit)}</title><rect x="${left + i * slot}" y="${top}" width="${slot}" height="${H - top - bottom}" fill="transparent"/>${path ? `<path d="${path}" class="pb"/>` : ''}${label}${tick}</g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="pchart" role="img" aria-label="${esc(unit)} por día"><line x1="${left}" x2="${W - right}" y1="${H - bottom}" y2="${H - bottom}" class="pa"/>${bars}</svg>`;
}

const tile = (label, value, sub) => `<div class="ptile"><div class="psmall">${esc(label)}</div><div class="pnum">${value}</div><div class="psmall">${esc(sub)}</div></div>`;

// Warns when Google has not read the latest sitemap (it then does not know the newest pages).
export function sitemapNote(sm, count, hasGoogle) {
  if (!hasGoogle || sm === undefined) return '';
  if (!sm) return '<p class="pwarn"><b>Google no tiene el sitemap.</b> En Search Console abrí «Sitemaps», escribí <code>sitemap.xml</code> y pulsá «Enviar».</p>';
  const read = sm.lastDownloaded ? ddmm(sm.lastDownloaded) : 'nunca';
  if (sm.urls < count) return `<p class="pwarn"><b>Google leyó el sitemap el ${read} con ${num(sm.urls)} páginas, y hoy hay ${num(count)}.</b> Las nuevas todavía no las conoce. En Search Console abrí «Sitemaps», escribí <code>sitemap.xml</code> y pulsá «Enviar» otra vez.</p>`;
  return `<p class="psmall">Sitemap: Google lo leyó el ${read} (${num(sm.urls)} páginas${sm.errors ? `, ${sm.errors} errores` : ''}).</p>`;
}

export function renderPanel(stats, { calculatorsToday, sitemapPaths, today }) {
  const calc = { ...stats.calculators, [today]: calculatorsToday };
  const g = stats.google || { days: {} };
  const gDays = Object.keys(g.days).sort();
  const lastDay = [today, ...gDays].sort().at(-1);
  const calcDays = dayRange(Object.keys(calc).sort()[0], today);
  const day0 = calcDays[0];
  const label = (d) => ddmm(d);
  let running = 0;
  const calcPoints = calcDays.map((d) => { if (calc[d] != null) running = calc[d]; return { label: label(d), value: running }; });
  const googleRange = dayRange(day0, lastDay);
  const clicks = googleRange.map((d) => ({ label: label(d), value: g.days[d]?.clicks || 0 }));
  const impressions = googleRange.map((d) => ({ label: label(d), value: g.days[d]?.impressions || 0 }));
  const totalClicks = gDays.reduce((s, d) => s + g.days[d].clicks, 0);
  const totalImpr = gDays.reduce((s, d) => s + g.days[d].impressions, 0);
  const hasGoogle = !!g.site;

  const b = { days: {}, topPages: [], topQueries: [], ...stats.bing };
  const hasBing = !!b.site;
  const bDays = Object.keys(b.days).sort();
  const bingRange = dayRange(day0, [today, ...bDays].sort().at(-1));
  const bingPoints = (k) => bingRange.map((d) => ({ label: label(d), value: b.days[d]?.[k] || 0 }));
  const bingSum = (k) => bDays.reduce((s, d) => s + b.days[d][k], 0);

  const visitDays = Object.keys(stats.visits || {}).sort();
  const hasVisits = visitDays.length > 0;
  const totalVisits = visitDays.reduce((s, d) => s + stats.visits[d], 0);

  const idx = stats.index || {};
  const known = sitemapPaths.filter((p) => idx[p]);
  const indexed = known.filter((p) => idx[p].indexed);
  // Chosen once a day by scripts/stats.mjs, which skips pages already listed in the last 14 days.
  const toSubmit = (stats.submit?.pages || []).filter((p) => !idx[p]?.indexed && sitemapPaths.includes(p));
  const submitDay = stats.submit?.date ? ddmm(stats.submit.date) : '';

  const tiles = [
    tile('Calculadoras en la web', num(calculatorsToday), `hoy (${ddmm(today)})`),
    tile('Visitas desde Google', hasGoogle ? num(totalClicks) : '–', hasGoogle ? `desde el ${ddmm(day0)}` : 'falta conectar Search Console'),
    tile('Impresiones en Google', hasGoogle ? num(totalImpr) : '–', 'veces que te mostró en resultados'),
    tile('Páginas indexadas', known.length ? `${num(indexed.length)} / ${num(sitemapPaths.length)}` : '–', known.length ? 'según Google' : 'falta conectar Search Console'),
    ...(hasVisits ? [tile('Visitas totales', num(totalVisits), 'todas las fuentes, 30 días')] : []),
  ].join('');

  const table = (rows, head, cols) => rows.length
    ? `<div class="table-wrap"><table class="ptable"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${c(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '<p class="psmall">Sin datos todavía. Google tarda unos días en mostrar las primeras búsquedas.</p>';
  const bingEmpty = '<p class="psmall">Sin datos todavía. Bing los actualiza una vez por semana.</p>';
  const link = (p) => `<a href="${esc(p)}">${esc(p)}</a>`;

  return `<style>
.ptable{width:100%;border-collapse:collapse;font-size:15px}.ptable th,.ptable td{padding:8px 14px;text-align:left;border-bottom:1px solid var(--line)}.ptable td:not(:first-child),.ptable th:not(:first-child){text-align:right}
.psmall{font-size:13px;color:var(--muted)}
.pwarn{background:#fff4d6;border-radius:12px;padding:12px 16px}
.ptiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:8px 0 8px}
.ptile{background:var(--card);border-radius:18px;padding:16px 18px;box-shadow:var(--shadow-sm)}
.pnum{font-size:32px;font-weight:700;letter-spacing:-.02em;line-height:1.2;margin:4px 0}
.pcards{display:grid;gap:16px}@media(min-width:860px){.pcards{grid-template-columns:1fr 1fr}}
.pcard{background:var(--card);border-radius:18px;padding:18px;box-shadow:var(--shadow-sm)}.pcard h3{margin:0 0 8px;font-size:16px}
.pchart{width:100%;height:auto;display:block}.pb{fill:var(--brand)}g:hover .pb{opacity:.8}.pa{stroke:var(--line)}
.pv{font-size:12px;font-weight:600;fill:var(--ink)}.pt{font-size:11px;fill:var(--muted)}
</style>
<p class="psmall">Actualizado: ${stats.updated ? esc(stats.updated.slice(0, 16).replace('T', ' ')) + ' UTC' : 'nunca (falta la primera ejecución diaria)'}. Google entrega los datos con 2–3 días de retraso. Datos en bruto: <a href="/panel/stats.json">stats.json</a>.</p>
<div class="ptiles">${tiles}</div>
<div class="pcards">
<div class="pcard"><h3>Calculadoras en la web</h3>${barChart(calcPoints, 'calculadoras')}</div>
<div class="pcard"><h3>Visitas desde Google por día (clics)</h3>${barChart(clicks, 'visitas')}</div>
<div class="pcard"><h3>Impresiones: veces que Google te mostró, por día</h3>${barChart(impressions, 'impresiones')}</div>
${hasVisits ? `<div class="pcard"><h3>Visitas totales por día</h3>${barChart(visitDays.slice(-30).map((d) => ({ label: ddmm(d), value: stats.visits[d] })), 'visitas')}</div>` : ''}
</div>
${sitemapNote(g.sitemap, sitemapPaths.length, hasGoogle)}
<h2>Pedir indexación hoy${submitDay ? ` (${submitDay})` : ''}</h2>
<p>Páginas que Google todavía no indexó y que no aparecieron en esta lista en los últimos 14 días. Pegá cada una en la barra de arriba de Search Console y pulsá «Solicitar indexación».</p>
${known.length ? (toSubmit.length ? `<ol>${toSubmit.map((p) => `<li><code>https://cashfigure.com${esc(p)}</code> <span class="psmall">${esc(idx[p]?.state || '')}</span></li>`).join('')}</ol>` : indexed.length === sitemapPaths.length ? '<p><b>Todas las páginas están indexadas.</b> Ya no hace falta pedir nada.</p>' : '<p>Nada nuevo para pedir hoy: las páginas que faltan ya las pediste en los últimos 14 días. Google tarda unos días.</p>') : '<p class="psmall">Aparecerá cuando esté conectado Search Console.</p>'}
<h2>Páginas que más visitas traen de Google (28 días)</h2>
${table((g.topPages || []).slice(0, 25), ['Página', 'Visitas', 'Impresiones', 'CTR %', 'Posición'], [(r) => link(r.page), (r) => num(r.clicks), (r) => num(r.impressions), (r) => r.ctr, (r) => r.position])}
<h2>Búsquedas con las que te encuentran (28 días)</h2>
${table((g.topQueries || []).slice(0, 25), ['Búsqueda', 'Visitas', 'Impresiones', 'Posición'], [(r) => esc(r.query), (r) => num(r.clicks), (r) => num(r.impressions), (r) => r.position])}
<h2>Bing</h2>
${hasBing ? `<div class="ptiles">${[
    tile('Visitas desde Bing', num(bingSum('clicks')), `desde el ${ddmm(day0)}`),
    tile('Impresiones en Bing', num(bingSum('impressions')), 'veces que te mostró en resultados'),
    ...(b.inIndex ? [tile('Páginas en Bing', num(b.inIndex.pages), `en su índice, al ${ddmm(b.inIndex.date)}`)] : []),
  ].join('')}</div>
<div class="pcards">
<div class="pcard"><h3>Visitas desde Bing por día (clics)</h3>${barChart(bingPoints('clicks'), 'visitas')}</div>
<div class="pcard"><h3>Impresiones en Bing por día</h3>${barChart(bingPoints('impressions'), 'impresiones')}</div>
</div>
<h3>Páginas que más visitas traen de Bing (4 semanas)</h3>
${b.topPages.length ? table(b.topPages.slice(0, 25), ['Página', 'Visitas', 'Impresiones', 'CTR %', 'Posición'], [(r) => link(r.page), (r) => num(r.clicks), (r) => num(r.impressions), (r) => r.ctr, (r) => r.position]) : bingEmpty}
<h3>Búsquedas en Bing con las que te encuentran (4 semanas)</h3>
${b.topQueries.length ? table(b.topQueries.slice(0, 25), ['Búsqueda', 'Visitas', 'Impresiones', 'Posición'], [(r) => esc(r.query), (r) => num(r.clicks), (r) => num(r.impressions), (r) => r.position]) : bingEmpty}` : '<p class="psmall">Falta conectar Bing (secret BING_API_KEY en GitHub).</p>'}`;
}
