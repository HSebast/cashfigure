// Private page /proyectos/: asks for the password, decrypts data.json here in the browser and draws it.
// The file is made by scripts/projects.mjs. Without the password it cannot be read.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => Math.round(n || 0).toLocaleString('es-AR');
const ddmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function open(box, password) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(box.salt), iterations: box.iterations }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, key, un64(box.data))));
}

const WHY = {
  'not-set': 'falta conectar',
  'no-access': 'la cuenta conectada no tiene acceso a este sitio',
  'not-found': 'no existe un canal con ese usuario',
  error: 'no respondió en la última actualización; se ve el último dato',
};
const note = (label, s) => s && s.status !== 'ok' ? `<p class="warn"><b>${esc(label)}:</b> ${WHY[s.status] || WHY.error}.</p>` : '';

const sum = (days, from, to, k) => Object.entries(days || {}).reduce((t, [d, v]) => t + (d >= from && d <= to ? v[k] : 0), 0);

// Views gained since `from`, from the running totals. null until there are two days to compare.
export function gained(views, from) {
  const ds = Object.keys(views || {}).sort();
  if (ds.length < 2) return null;
  const base = ds.filter((d) => d < from).at(-1) || ds[0];
  return { n: views[ds.at(-1)] - views[base], since: base < from ? null : base };
}

// Google (green) and Bing (blue) stacked per day.
function chart(p, from, to, k, unit) {
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const val = (s, d) => p[s]?.days?.[d]?.[k] || 0;
  const max = Math.max(1, ...days.map((d) => val('google', d) + val('bing', d)));
  const W = 640, H = 200, top = 20, bottom = 24, slot = W / days.length, bw = Math.max(3, Math.min(24, slot - 2));
  const every = Math.ceil(days.length / 7);
  const peak = days.findIndex((d) => val('google', d) + val('bing', d) === max);
  const bars = days.map((d, i) => {
    const g = val('google', d), b = val('bing', d), x = i * slot + (slot - bw) / 2;
    const h = (v) => v / max * (H - top - bottom);
    const gap = g && b ? 2 : 0, y1 = H - bottom - h(g), y2 = y1 - h(b);
    const bar = (y, hh, cls, round) => { if (hh <= 0) return ''; const r = round ? Math.min(4, hh / 2, bw / 2) : 0; return `<path class="${cls}" d="M${x},${y + hh}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + hh}Z"/>`; };
    const tip = `${ddmm(d)}|Google ${num(g)}|Bing ${num(b)}`;
    return `<g data-tip="${tip}"><rect x="${i * slot}" y="0" width="${slot}" height="${H - bottom}" fill="transparent"/>${bar(y1, h(g), 'g', !b)}${bar(y2, Math.max(b ? 1 : 0, h(b) - gap), 'b', true)}${i === peak && g + b ? `<text x="${Math.min(W - 16, Math.max(16, x + bw / 2))}" y="${y2 - 6}" text-anchor="middle" class="v">${num(g + b)}</text>` : ''}${i % every === 0 ? `<text x="${Math.max(14, x + bw / 2)}" y="${H - 6}" text-anchor="middle">${ddmm(d)}</text>` : ''}</g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${unit} por día"><line x1="0" x2="${W}" y1="${H - bottom}" y2="${H - bottom}"/>${bars}</svg>`;
}

const table = (head, rows) => rows.length ? `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="small">Sin datos todavía.</p>';
const tile = (label, value, sub = '') => `<div class="tile"><div class="small">${label}</div><div class="n">${value}</div><div class="small">${sub}</div></div>`;

const NET = { tiktok: 'TikTok', instagram: 'Instagram' };
const latest = (v) => v[Object.keys(v).sort().at(-1)] || 0;

// Total and recent views of a list of channels.
function views(list, from) {
  const cs = (list || []).filter((c) => c.views);
  const g = cs.map((c) => gained(c.views, from));
  const total = cs.reduce((t, c) => t + latest(c.views), 0);
  const known = g.filter(Boolean);
  const since = known.map((x) => x.since).filter(Boolean).sort().at(0);
  return { has: cs.length > 0, total, gained: known.length ? known.reduce((t, x) => t + x.n, 0) : null, since };
}
const gain = (g, since) => g == null ? 'desde mañana se ve cuánto suma' : `+${num(g)}${since ? ` desde el ${ddmm(since)}` : ' en el período'}`;

export function render(data, n) {
  const to = data.today, from = addDays(to, 1 - n);
  const web = data.projects.filter((p) => p.site), yt = data.projects.filter((p) => p.youtube);
  const of = (p, net) => (p.social || []).filter((c) => c.service === net);
  const s = (p, src, k) => sum(p[src]?.days, from, to, k);
  const has = (p, src) => !!p[src]?.days;
  const cell = (p, src, k) => has(p, src) ? num(s(p, src, k)) : '–';
  const both = (p, k) => s(p, 'google', k) + s(p, 'bing', k);
  const all = web.reduce((t, p) => t + both(p, 'clicks'), 0);
  const v = yt.map((p) => views(p.youtube, from));
  const soc = data.projects.map((p) => views(p.social, from));
  const totalViews = v.reduce((t, x) => t + x.total, 0);
  const row = (p) => {
    const x = views(p.youtube, from);
    const net = (n) => { const y = views(of(p, n), from); return y.has ? num(y.total) : '–'; };
    return [`<b>${esc(p.name)}</b>`, ...(p.site ? [cell(p, 'google', 'clicks'), cell(p, 'bing', 'clicks'), `<b>${num(both(p, 'clicks'))}</b>`, num(both(p, 'impressions'))] : ['–', '–', '–', '–']), x.has ? num(x.total) : '–', net('tiktok'), net('instagram')];
  };
  const project = (p) => {
    const x = p.youtube ? views(p.youtube, from) : null;
    const nets = Object.keys(NET).filter((n) => of(p, n).length).map((n) => { const y = views(of(p, n), from); return tile(`Vistas en ${NET[n]}`, num(y.total), gain(y.gained, y.since)); }).join('');
    return `<section><h2>${esc(p.name)}</h2>
<div class="tiles">${p.site ? tile('Visitas desde buscadores', num(both(p, 'clicks')), `Google ${cell(p, 'google', 'clicks')} · Bing ${cell(p, 'bing', 'clicks')}`) + tile('Impresiones', num(both(p, 'impressions')), `Google ${cell(p, 'google', 'impressions')} · Bing ${cell(p, 'bing', 'impressions')}`) : ''}${x ? tile('Vistas en YouTube', x.has ? num(x.total) : '–', x.has ? gain(x.gained, x.since) : '') : ''}${nets}</div>
${note('Google', p.google)}${note('Bing', p.bing)}${(p.youtube || []).map((c) => note(`YouTube ${c.handle}`, c)).join('')}
${p.site ? `<p class="small legend"><i class="g"></i>Google <i class="b"></i>Bing</p><div class="cards"><div class="card"><h3>Visitas por día</h3>${chart(p, from, to, 'clicks', 'Visitas')}</div><div class="card"><h3>Impresiones por día</h3>${chart(p, from, to, 'impressions', 'Impresiones')}</div></div>
<details><summary>Páginas y búsquedas con más visitas (28 días)</summary>${['google', 'bing'].filter((k) => has(p, k)).map((k) => { const N = k === 'google' ? 'Google' : 'Bing'; const rows = (l) => (l || []).map((r) => [esc(r.name), num(r.clicks), num(r.impressions), r.position.toLocaleString('es-AR')]); return `<h3>Páginas en ${N}</h3>${table(['Página', 'Visitas', 'Impresiones', 'Posición'], rows(p[k].pages))}<h3>Búsquedas en ${N}</h3>${table(['Búsqueda', 'Visitas', 'Impresiones', 'Posición'], rows(p[k].queries))}`; }).join('')}</details>
<details><summary>Números por día</summary>${table(['Día', 'Google: visitas', 'Bing: visitas', 'Google: impresiones', 'Bing: impresiones'], Array.from({ length: n }, (_, i) => addDays(to, -i)).map((d) => [ddmm(d), ...['clicks', 'impressions'].flatMap((k) => ['google', 'bing'].map((q) => p[q]?.days?.[d] ? num(p[q].days[d][k]) : '–'))]))}</details>` : ''}
${p.youtube ? `<h3>Canales de YouTube</h3>${table(['Canal', 'Vistas', 'Suma', 'Suscriptores', 'Videos'], p.youtube.map((c) => { const g = c.views && gained(c.views, from); return [`<a href="https://www.youtube.com/${encodeURI(c.handle)}" rel="noreferrer">${esc(c.title || c.handle)}</a>`, c.views ? num(c.views[Object.keys(c.views).sort().at(-1)]) : '–', g ? `+${num(g.n)}` : '–', c.subscribers == null ? '–' : num(c.subscribers), c.videos == null ? '–' : num(c.videos)]; }))}` : ''}${p.social ? `<h3>TikTok e Instagram</h3>${p.social.some((c) => c.status !== 'ok') ? note('TikTok e Instagram', p.social.find((c) => c.status !== 'ok')) : ''}${table(['Red', 'Vistas', 'Suma', 'Videos'], p.social.map((c) => { const g = gained(c.views, from); return [`${NET[c.service]} · ${esc(c.handle)}`, num(latest(c.views)), g ? `+${num(g.n)}` : '–', num(c.videos)]; }))}<p class="small">Cuenta los videos publicados con Buffer. Los números se renuevan una vez por día.</p>` : ''}</section>`;
  };
  return `<div class="tiles">${tile('Visitas desde buscadores', num(all), 'todos los proyectos')}${tile('Vistas en YouTube', v.some((x) => x.has) ? num(totalViews) : '–', 'todos los canales, desde siempre')}${soc.some((x) => x.has) ? tile('Vistas en TikTok e Instagram', num(soc.reduce((t, x) => t + x.total, 0)), 'desde siempre') : ''}</div>
${note('TikTok e Instagram', data.buffer && data.buffer !== 'ok' ? { status: data.buffer } : null)}
<h2>Total por proyecto</h2>${table(['Proyecto', 'Google', 'Bing', 'Visitas', 'Impresiones', 'YouTube', 'TikTok', 'Instagram'], data.projects.map(row))}
${data.projects.map(project).join('')}`;
}

function show(data) {
  $('login').remove();
  $('panel').hidden = false;
  $('updated').textContent = `Actualizado: ${new Date(data.updated).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short', hour12: false })} h. Google entrega los datos con 2 o 3 días de retraso, y Bing cada varios días.`;
  const draw = () => { $('data').innerHTML = render(data, +document.querySelector('[name=n]:checked').value); };
  document.querySelectorAll('[name=n]').forEach((r) => r.addEventListener('change', draw));
  draw();
  const tip = $('tip');
  addEventListener('pointerover', (e) => {
    const g = e.target.closest?.('[data-tip]');
    tip.hidden = !g;
    if (!g) return;
    tip.innerText = g.dataset.tip.split('|').join('\n');
    const r = g.getBoundingClientRect();
    tip.style.left = `${Math.min(innerWidth - 130, Math.max(8, r.left + r.width / 2 - 55))}px`;
    tip.style.top = `${Math.max(8, r.top - 30)}px`;
  });
}

if (typeof document !== 'undefined' && $('login')) {
  const boxed = fetch('data.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null);
  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('msg'), btn = e.target.querySelector('button');
    btn.disabled = true; msg.textContent = 'Abriendo…';
    const box = await boxed;
    if (!box?.data) msg.textContent = 'Todavía no hay datos: falta la primera actualización.';
    else try { show(await open(box, $('pw').value)); return; } catch { msg.textContent = 'La contraseña no es correcta.'; }
    btn.disabled = false;
  });
}
