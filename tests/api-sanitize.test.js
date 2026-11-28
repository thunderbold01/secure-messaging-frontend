import assert from 'node:assert/strict';
import test from 'node:test';

import { sanitizeObject } from '../src/utils/sanitize.js';

test('request sanitizer preserves arrays and sanitizes their string values', () => {
  const result = sanitizeObject({
    participants: [1, 2],
    nested: ['<b>texto</b>', { value: '"ok"' }],
  });
  assert.deepEqual(result.participants, [1, 2]);
  assert.equal(result.nested[0], '&lt;b&gt;texto&lt;/b&gt;');
  assert.equal(result.nested[1].value, '&quot;ok&quot;');
  assert.ok(Array.isArray(result.nested));
});
