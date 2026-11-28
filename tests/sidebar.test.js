import assert from 'node:assert/strict';
import test from 'node:test';

import { getSidebarLayout } from '../src/utils/sidebar.js';

test('desktop sidebar collapses to an icon rail', () => {
  assert.deepEqual(getSidebarLayout(false, false), {
    width: 72,
    margin: 12,
    borderRadius: 24,
    expanded: false,
  });
});

test('desktop sidebar expands to a glass panel', () => {
  assert.deepEqual(getSidebarLayout(true, false), {
    width: 288,
    margin: 12,
    borderRadius: 24,
    expanded: true,
  });
});

test('mobile sidebar uses the full viewport', () => {
  assert.deepEqual(getSidebarLayout(false, true), {
    width: '100%',
    margin: 0,
    borderRadius: 0,
    expanded: true,
  });
});
