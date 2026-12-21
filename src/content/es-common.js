// Small HTML helpers shared by the Spanish-language pages (/es/ and /mx/).
export const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
export const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
export const calcForm = (calc, fields, results) => `<form class="calc" data-calc="${calc}" novalidate>
  <div class="grid">
    ${fields.join('\n    ')}
  </div>
</form>
<div class="results" aria-live="polite">
${results.join('\n')}
</div>`;
export const head = (label, key, sub = '', zero = '0') => `  <div class="headline"><span class="label">${label}</span><strong data-out="${key}">${zero}</strong>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`;
export const brk = (list) => `  <table class="breakdown"><tbody>${rows(list)}</tbody></table>`;
export const warnP = '  <p class="meta warn" data-out="warn" hidden></p>';
export const scheduleTable = (cols) => `  <div class="table-wrap"><table class="data"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody data-out-html="schedule"></tbody></table></div>`;
export const linkSection = (links, self, title = 'Calculadoras relacionadas') => `<section><h2>${title}</h2><ul class="link-grid">${links.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;
