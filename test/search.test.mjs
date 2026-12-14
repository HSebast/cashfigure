import { test } from 'node:test';
import assert from 'node:assert/strict';
import { search } from '../assets/search.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const list = [
  { t: 'Paycheck Calculator', u: '/paycheck-calculator/', k: 'us take home', p: -0.5 },
  { t: 'Texas Paycheck Calculator', u: '/paycheck-calculator/texas/', k: 'us TX take home' },
  { t: 'Texas Mortgage Calculator', u: '/mortgage-calculator/texas/', k: 'us TX home loan' },
  { t: 'Ontario Paycheck Calculator', u: '/ca/paycheck-calculator/ontario/', k: 'canada ON take home' },
  { t: 'Quebec Paycheck Calculator', u: '/ca/paycheck-calculator/quebec/', k: 'canada QC' },
].map((e) => ({ ...e, title: norm(e.t), all: norm(`${e.t} ${e.k}`) }));

test('search matches word starts, all words required', () => {
  assert.deepEqual(search(list, 'tex').map((e) => e.u), ['/paycheck-calculator/texas/', '/mortgage-calculator/texas/']);
  assert.deepEqual(search(list, 'mortgage tex').map((e) => e.u), ['/mortgage-calculator/texas/']);
  assert.deepEqual(search(list, 'TX').length, 2);
  assert.deepEqual(search(list, 'Québec')[0].u, '/ca/paycheck-calculator/quebec/');
  assert.deepEqual(search(list, 'ontario')[0].u, '/ca/paycheck-calculator/ontario/');
  assert.deepEqual(search(list, 'zzz'), []);
  assert.deepEqual(search(list, '  '), []);
});
