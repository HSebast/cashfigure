import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caOvertime, CA_LABOR } from '../src/data/canada-labor.js';
import { PROVINCE_LIST } from '../src/data/canada.js';

test('Every province has a minimum wage and overtime rule', () => {
  for (const p of PROVINCE_LIST) {
    const l = CA_LABOR[p.slug];
    assert.ok(l && l.minWage >= 15 && l.minWage < 25 && l.ot.weekly >= 40, p.name);
  }
});

test('Ontario: overtime after 44 hours at 1.5x the regular wage', () => {
  const o = caOvertime({ province: 'ontario', rate: 25, hoursPerWeek: 50 });
  assert.equal(o.otHours, 6);
  assert.equal(o.otRate, 37.5);
  assert.equal(o.weekly, 44 * 25 + 6 * 37.5);
});

test('New Brunswick: overtime at 1.5x the minimum wage', () => {
  const low = caOvertime({ province: 'new-brunswick', rate: 16, hoursPerWeek: 50 });
  assert.equal(low.otHours, 6);
  assert.ok(Math.abs(low.otRate - 1.5 * 15.9) < 1e-9);
  // Above 1.5x the minimum wage, the agreed wage still applies to overtime hours.
  assert.equal(caOvertime({ province: 'new-brunswick', rate: 25, hoursPerWeek: 50 }).otRate, 25);
  const custom = caOvertime({ province: 'new-brunswick', rate: 25, hoursPerWeek: 50, basis: 'custom', multiplier: 2 });
  assert.equal(custom.otRate, 50);
});

test('Nova Scotia: weekly overtime only after 48 hours', () => {
  assert.equal(caOvertime({ province: 'nova-scotia', rate: 20, hoursPerWeek: 46 }).otHours, 0);
});
