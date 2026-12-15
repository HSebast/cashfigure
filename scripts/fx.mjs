// Daily exchange rates for the currency converter pages: writes data/fx.json (rates per 1 USD).
// Source: fawazahmed0/exchange-api (free, no key, updated daily). Run by .github/workflows/stats.yml before the build.
// Never fails the run: if every source is down, the previous data/fx.json stays.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../data/fx.json', import.meta.url);
const URLS = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
  'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json',
];

const old = JSON.parse(readFileSync(FILE, 'utf8'));
for (const url of URLS) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rates = {};
    for (const code of Object.keys(old.rates)) {
      const v = data.usd?.[code.toLowerCase()];
      if (!(v > 0)) throw new Error(`missing ${code}`);
      rates[code] = +v.toPrecision(8);
    }
    writeFileSync(FILE, JSON.stringify({ ...old, date: data.date, rates }, null, 1) + '\n');
    console.log(`fx: ${data.date} from ${url}`);
    process.exit(0);
  } catch (e) {
    console.warn(`fx: ${url} failed: ${e.message}`);
  }
}
console.warn('fx: kept previous rates');
