// Tells Bing, Yandex and other IndexNow search engines that the site changed.
// Run after a deploy: reads the live sitemap and submits every URL in it.
// Google does not use IndexNow; it reads the sitemap submitted in Search Console.
import { readFileSync } from 'node:fs';

const SITE = 'https://cashfigure.com';
const key = readFileSync(new URL('../assets/indexnow-key.txt', import.meta.url), 'utf8').trim();

const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'cache-control': 'no-cache' } });
if (!res.ok) throw new Error(`sitemap: HTTP ${res.status}`);
const urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const keyCheck = await fetch(`${SITE}/${key}.txt`);
if (!keyCheck.ok) throw new Error(`key file not live yet: HTTP ${keyCheck.status}`);

const body = { host: 'cashfigure.com', key, keyLocation: `${SITE}/${key}.txt`, urlList: urls.slice(0, 10000) };
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
console.log(`IndexNow: submitted ${body.urlList.length} URLs, HTTP ${r.status}`);
if (r.status >= 400) process.exit(1);
