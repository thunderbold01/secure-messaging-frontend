import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createMediaPacket,
  formatCallTime,
  getVideoProfile,
  readMediaPacket,
} from '../src/utils/mediaCall.js';

test('media packet prefixes audio and video payloads with their type byte', () => {
  assert.deepEqual(
    Array.from(createMediaPacket(1, new Uint8Array([10, 20]))),
    [1, 10, 20],
  );
  assert.deepEqual(
    Array.from(createMediaPacket(2, new Uint8Array([30, 40]))),
    [2, 30, 40],
  );
});

test('media packet reader separates type from payload', () => {
  const packet = readMediaPacket(new Uint8Array([2, 9, 8, 7]).buffer);
  assert.equal(packet.type, 2);
  assert.deepEqual(Array.from(packet.payload), [9, 8, 7]);
});

test('media packet rejects unknown types and oversized payloads', () => {
  assert.throws(() => createMediaPacket(3, new Uint8Array([1])), /Unknown media type/);
  assert.throws(() => createMediaPacket(2, new Uint8Array(262145)), /too large/);
});

test('video profile lowers resolution and frame rate on mobile', () => {
  assert.deepEqual(getVideoProfile(true), { width: 320, height: 240, fps: 8, quality: 0.5 });
  assert.deepEqual(getVideoProfile(false), { width: 480, height: 360, fps: 12, quality: 0.55 });
});

test('call timer formats hours, minutes and seconds', () => {
  assert.equal(formatCallTime(0), '00:00:00');
  assert.equal(formatCallTime(3661), '01:01:01');
});
