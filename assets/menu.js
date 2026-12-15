// Top menu ("Country" and "Calculators" panels) and the home page country picker. No dependencies.
const btns = [...document.querySelectorAll('.nx-btn')];
const panel = (b) => document.getElementById(b.getAttribute('aria-controls'));
const closeAll = (except) => btns.forEach((b) => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); panel(b).hidden = true; } });
btns.forEach((b) => b.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = b.getAttribute('aria-expanded') !== 'true';
  closeAll(b);
  b.setAttribute('aria-expanded', String(open));
  panel(b).hidden = !open;
  if (open && e.detail === 0) panel(b).querySelector('[aria-selected=true],a')?.focus({ preventScroll: true });
}));
document.addEventListener('click', (e) => { if (!e.target.closest('.nx-panel')) closeAll(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = btns.find((b) => b.getAttribute('aria-expanded') === 'true');
  if (open) { closeAll(); open.focus(); }
});

function setCountry(c, save) {
  document.querySelectorAll('.mm-tabs button').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.c === c)));
  document.querySelectorAll('.mm-links,.clinks').forEach((l) => { l.hidden = l.dataset.c !== c; });
  document.querySelectorAll('.chip').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.c === c)));
  if (!save) return;
  document.querySelectorAll('[data-cur]').forEach((el) => { el.textContent = c.toUpperCase(); });
  try { localStorage.setItem('cf-country', c); } catch {}
}
document.querySelectorAll('.mm-tabs button,.chip').forEach((t) => t.addEventListener('click', () => setCountry(t.dataset.c, true)));
document.querySelectorAll('.mm-tabs button').forEach((t) => t.addEventListener('mouseenter', () => {
  if (matchMedia('(hover: hover)').matches) setCountry(t.dataset.c, false);
}));
// Arrow keys move between countries in the menu.
document.querySelector('.mm-tabs')?.addEventListener('keydown', (e) => {
  const tabs = [...document.querySelectorAll('.mm-tabs button')];
  const i = tabs.indexOf(document.activeElement);
  if (i < 0 || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  const n = tabs[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
  n.focus(); setCountry(n.dataset.c, false);
});
// Country pages show their own country; elsewhere, the one the visitor picked last.
let saved = null;
try { saved = localStorage.getItem('cf-country'); } catch {}
if (saved && document.querySelector('.chips') && document.querySelector(`.chip[data-c="${saved}"]`)) setCountry(saved, true);
