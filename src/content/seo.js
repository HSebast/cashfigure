// Search-result snippets: Google shows about 60 characters of a title and ~155 of a description.
// fitTitle keeps the searched phrase first and adds the first hook that still fits.
export const TITLE_MAX = 60;
export const DESC_MAX = 155;
export function fitTitle(base, ...hooks) {
  for (const h of hooks) {
    const t = `${base} – ${h}`;
    if (t.length <= TITLE_MAX) return t;
  }
  return base;
}
// Joins sentences in order and stops before going over the limit (the first one is always kept).
export function fitDesc(...parts) {
  let out = '';
  for (const p of parts.filter(Boolean)) {
    const next = out ? `${out} ${p}` : p;
    if (out && next.length > DESC_MAX) break;
    out = next;
  }
  return out;
}
