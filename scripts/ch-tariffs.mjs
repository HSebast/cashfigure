// Builds src/data/ch-tariffs.js from the official Swiss tax-at-source tariffs. Run once a year, in December:
//   1. Download "Schweiz <year> TXT" from https://www.estv.admin.ch/de/quellensteuertarife-import-in-lohnbuchhaltungssysteme and unzip it.
//   2. node scripts/ch-tariffs.mjs <folder with tarYYxx.txt> <year>
// Each tariff has one rate per CHF 50 of monthly pay. We keep only the points needed to redraw the curve within 0.04 percentage points.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, year] = process.argv.slice(2);
const GROUPS = ['A0', 'B0', 'B1', 'B2', 'B3', 'C0', 'C1', 'C2', 'C3', 'H1', 'H2', 'H3'];
const TOLERANCE = 4, CAP = 60000; // hundredths of a point; highest monthly pay kept

/** Rows [from, step, rate × 100] to the fewest [CHF 50 band, rate] points within the tolerance. */
function simplify(rows) {
  const pts = [];
  for (const [from, step, rate] of rows) {
    if (from > CAP) break;
    pts.push([Math.round((from - 1) / 50), rate]);
    if (step > 50 && from > 10000) pts.push([Math.round(Math.min(from + step - 1, CAP) / 50) - 1, rate]);
  }
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1;) {
    let best = i + 1, lo = -Infinity, hi = Infinity;
    for (let j = i + 1; j < pts.length && lo <= hi; j++) {
      const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1];
      if (dy / dx >= lo && dy / dx <= hi) best = j;
      lo = Math.max(lo, (dy - TOLERANCE) / dx); hi = Math.min(hi, (dy + TOLERANCE) / dx);
    }
    out.push(pts[best]); i = best;
  }
  return out;
}
/** Differences between points in base 36: "band.rate" (rate up) or "band-rate" (rate down). */
function encode(points) {
  let x = 0, y = 0;
  return points.map(([a, b]) => { const s = `${(a - x).toString(36)}${b < y ? '-' : '.'}${Math.abs(b - y).toString(36)}`; x = a; y = b; return s; }).join(' ');
}

const result = {};
for (const file of readdirSync(dir).filter((f) => /^tar\d\d[a-z]{2}\.txt$/.test(f)).sort()) {
  const canton = file.slice(5, 7).toUpperCase(), tariffs = {};
  for (const line of readFileSync(join(dir, file), 'latin1').split(/\r?\n/)) {
    if (!line.startsWith('0601')) continue;
    const code = line.slice(6, 16).trim();
    if (!GROUPS.includes(code.slice(0, 2))) continue;
    if (line.slice(16, 20) !== year) throw new Error(`${file}: tariff valid from ${line.slice(16, 24)}`);
    (tariffs[code] ??= []).push([Number(line.slice(24, 33)) / 100, Number(line.slice(33, 42)) / 100, Number(line.slice(54, 59))]);
  }
  result[canton] = Object.fromEntries(Object.entries(tariffs).map(([k, rows]) => [k, encode(simplify(rows))]));
}
if (Object.keys(result).length !== 26) throw new Error(`Expected 26 cantons, found ${Object.keys(result).length}`);
writeFileSync('src/data/ch-tariffs.js', `// Swiss tax-at-source tariffs ${year} (ESTV), compressed by scripts/ch-tariffs.mjs. Do not edit by hand.\nexport const CH_TARIFFS = ${JSON.stringify(result).replace(/\},/g, '},\n')};\n`);
