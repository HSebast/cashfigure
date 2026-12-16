import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fr0, fr2, frPct } from '../src/fr.js';
import { buildQuebecPages, QC, QC_SAL } from '../src/content/quebec.js';
import { calculateCanadaPaycheck } from '../src/canada.js';
import { landTransferTax } from '../src/canada-mortgage.js';
import { addRemoveTax } from '../src/intl.js';

const plain = (s) => s.replace(/[  ]/g, ' ');

test('French (Canada) number formats use a space, a decimal comma and a trailing $', () => {
  assert.equal(plain(fr0(60000)), '60 000 $');
  assert.equal(plain(fr2(1234.5)), '1 234,50 $');
  assert.equal(plain(frPct(0.145)), '14,5 %');
  assert.equal(plain(frPct(14.975, 3, true)), '14,975 %');
});

test('Quebec pay: RRQ, EI at the Quebec rate, RQAP and the 16.5% federal abatement', () => {
  const r = calculateCanadaPaycheck({ province: 'quebec', frequency: 'annual', mode: 'salary', salary: 60000 });
  assert.equal(r.annual.cpp, 3559.5); // 6.3% x (60,000 - 3,500)
  assert.equal(r.annual.ei, 774); // 1.29%
  assert.equal(r.annual.qpip, 258); // 0.43%
  assert.ok(r.annual.net > 44000 && r.annual.net < 47000);
});

test('Quebec welcome tax uses the 0.5% / 1% / 1.5% schedule and has no first-time rebate', () => {
  const t = landTransferTax({ province: 'quebec', price: 400000 });
  assert.equal(Math.round(t.total), Math.round(64400 * 0.005 + (322600 - 64400) * 0.01 + (400000 - 322600) * 0.015));
  assert.equal(landTransferTax({ province: 'quebec', price: 400000, firstTime: true }).total, t.total);
});

test('GST + QST are both taken on the price before tax: 14.975%', () => {
  const r = addRemoveTax(100, 14.975, 'add');
  assert.equal(r.gross, 114.98);
  assert.equal(addRemoveTax(114.975, 14.975, 'remove').net, 100);
});

test('Quebec pages: French titles with the searched phrase, forms wired up, one page per salary', () => {
  const pages = buildQuebecPages();
  const paths = pages.map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length);
  for (const p of pages) {
    assert.equal(p.region, 'qc');
    assert.ok(p.path.startsWith('/qc/'));
    assert.match(p.calc, /data-calc="qc-/);
    assert.ok(p.title.length < 90, p.title);
    assert.ok(p.description.length > 80 && p.description.length < 260, p.path);
    assert.ok(!/[A-Za-z]{3,} (the|and|your) /.test(p.lead), `English left in ${p.path}`);
  }
  const hub = pages.find((p) => p.path === QC.pay);
  assert.match(hub.title, /^Calculateur salaire net Québec/);
  for (const s of QC_SAL) assert.ok(paths.includes(`${QC.salary}${s}/`));
});
