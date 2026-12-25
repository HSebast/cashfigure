import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE_LIST } from '../src/data/states.js';
import { NEIGHBORS, NO_BORDER, GROCERY, CLOTHING, HOLIDAYS } from '../src/data/state-local.js';
import { PROPERTY_COUNTIES } from '../src/data/property-counties.js';

test('neighbors cover every state and go both ways', () => {
  const slugs = STATE_LIST.map((s) => s.slug);
  assert.deepEqual(Object.keys(NEIGHBORS).sort(), [...slugs].sort());
  for (const [slug, list] of Object.entries(NEIGHBORS)) {
    for (const n of list) {
      assert.ok(slugs.includes(n) && n !== slug, `${slug}: ${n}`);
      if (!NO_BORDER.includes(slug)) assert.ok(NEIGHBORS[n].includes(slug), `${n} should list ${slug}`);
    }
  }
});

test('sales tax facts use known state slugs', () => {
  const slugs = STATE_LIST.map((s) => s.slug);
  for (const o of [GROCERY, CLOTHING, HOLIDAYS]) for (const k of Object.keys(o)) assert.ok(slugs.includes(k), k);
  assert.equal(Object.keys(HOLIDAYS).length, 20);
});

test('county property tax covers every state, with believable rates', () => {
  const slugs = STATE_LIST.map((s) => s.slug).filter((s) => s !== 'washington-dc');
  assert.deepEqual(Object.keys(PROPERTY_COUNTIES).sort(), slugs.sort());
  for (const [slug, d] of Object.entries(PROPERTY_COUNTIES)) for (const [name, tax, value] of [...d.big, d.high, d.low].filter(Boolean)) {
    assert.ok(tax / value > 0.0005 && tax / value < 0.04, `${slug} ${name} ${tax / value}`);
  }
  const franklin = PROPERTY_COUNTIES.ohio.big.find((c) => c[0] === 'Franklin County');
  assert.deepEqual(franklin, ['Franklin County', 4244, 288400]);
});
