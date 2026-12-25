import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE_LIST } from '../src/data/states.js';
import { NEIGHBORS, NO_BORDER, GROCERY, CLOTHING, HOLIDAYS } from '../src/data/state-local.js';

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
