import assert from 'node:assert/strict';
import test from 'node:test';

import { formatMZLongDate, formatMZTime, mzLocalToISO } from '../src/utils/dateMZ.js';

test('formats UTC timestamps in Mozambique time', () => {
  const timestamp = '2026-11-28T10:00:00Z';
  assert.equal(formatMZTime(timestamp), '12:00');
  assert.match(formatMZLongDate(timestamp), /28 de novembro de 2026/);
});

test('converts datetime-local input as UTC+02:00', () => {
  assert.equal(mzLocalToISO('2026-11-28T12:00'), '2026-11-28T10:00:00.000Z');
});
