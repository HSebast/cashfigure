// Site search: type a state, province or tool and jump to its calculator. The index (/search-index.json) is
// written by build.mjs and only downloaded the first time someone uses a search box.
let index = null;
let loading = null;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function load() {
  if (index) return Promise.resolve(index);
  if (!loading) {
    loading = fetch('/search-index.json')
      .then((r) => r.json())
      .then((list) => (index = list.map((e) => ({ ...e, title: norm(e.t), all: norm(`${e.t} ${e.k || ''}`) }))));
  }
  return loading;
}

/** Every word typed must match the start of a word in the title or keywords. Best matches first. */
export function search(list, query, limit = 8) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const e of list) {
    const tokens = e.all.split(' ');
    if (!words.every((w) => tokens.some((t) => t.startsWith(w)))) continue;
    let score = e.title.length / 100 + (e.p || 0);
    if (e.title.startsWith(words.join(' '))) score -= 2;
    if (words.every((w) => e.title.split(' ').some((t) => t.startsWith(w)))) score -= 1;
    hits.push([score, e]);
  }
  return hits.sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, e]) => e);
}

const escHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function wire(form) {
  const input = form.querySelector('input[type="search"]');
  const box = form.querySelector('.search-results');
  let results = [];
  let active = -1;

  const render = () => {
    if (!input.value.trim()) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    box.innerHTML = results.length
      ? results.map((e, i) => `<li role="option" id="${box.id}-${i}"${i === active ? ' aria-selected="true"' : ''}><a href="${e.u}">${escHtml(e.t)}${e.c ? `<small>${escHtml(e.c)}</small>` : ''}</a></li>`).join('')
      : '<li class="empty">No calculator found. Try a state, a province or words like "paycheck" or "mortgage".</li>';
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', active >= 0 ? `${box.id}-${active}` : '');
  };

  const update = async () => {
    const list = await load();
    results = search(list, input.value);
    active = -1;
    render();
  };

  input.addEventListener('focus', () => { load(); });
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!results.length) return;
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      render();
    } else if (e.key === 'Escape') {
      input.value = ''; results = []; render(); input.blur();
    }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = await load();
    const hit = results[active] || search(list, input.value, 1)[0];
    if (hit) location.href = hit.u;
  });
  document.addEventListener('click', (e) => { if (!form.contains(e.target)) box.hidden = true; });
}

if (typeof document !== 'undefined') document.querySelectorAll('form.site-search').forEach(wire);
