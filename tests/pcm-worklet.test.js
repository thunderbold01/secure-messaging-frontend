import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const workletPath = new URL('../public/pcm-worklet.js', import.meta.url);
const workletSource = readFileSync(workletPath, 'utf8');

function loadWorklet(sampleRate = 16000) {
  const processors = new Map();

  class AudioWorkletProcessor {
    constructor() {
      this.messages = [];
      this.port = {
        onmessage: null,
        postMessage: (data) => this.messages.push(data),
      };
    }
  }

  const context = {
    AudioWorkletProcessor,
    registerProcessor: (name, processor) => processors.set(name, processor),
    sampleRate,
    ArrayBuffer,
    DataView,
    Float32Array,
    Math,
  };
  vm.runInNewContext(workletSource, context, { filename: 'pcm-worklet.js' });
  return processors;
}

function int16Buffer(samples) {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  samples.forEach((sample, index) => view.setInt16(index * 2, sample, true));
  return buffer;
}

test('capture emits one 640-byte 16 kHz frame with correct Int16 samples', () => {
  const processors = loadWorklet(16000);
  const Capture = processors.get('pcm-capture');
  assert.equal(typeof Capture, 'function');

  const capture = new Capture();
  const input = new Float32Array(320);
  [-1, -0.5, 0, 0.5, 1].forEach((value, index) => { input[index] = value; });
  capture.process([[input]], [], {});

  assert.equal(capture.messages.length, 1);
  const frame = capture.messages[0];
  assert.ok(frame instanceof ArrayBuffer);
  assert.equal(frame.byteLength, 640);
  const view = new DataView(frame);
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((index) => view.getInt16(index * 2, true)),
    [-32768, -16384, 0, 16384, 32767],
  );
});

test('capture downsamples 960 samples at 48 kHz into 320 samples', () => {
  const processors = loadWorklet(48000);
  const Capture = processors.get('pcm-capture');
  assert.equal(typeof Capture, 'function');

  const capture = new Capture();
  const input = new Float32Array(960).fill(0.25);
  capture.process([[input]], [], {});

  assert.equal(capture.messages.length, 1);
  const frame = capture.messages[0];
  assert.equal(frame.byteLength, 640);
  const view = new DataView(frame);
  for (let index = 0; index < 320; index++) {
    assert.equal(view.getInt16(index * 2, true), 8192);
  }
});

test('player converts received Int16 samples to Float32 output', () => {
  const processors = loadWorklet(16000);
  const Player = processors.get('pcm-player');
  assert.equal(typeof Player, 'function');

  const player = new Player();
  player.port.onmessage({ data: int16Buffer([0, 16384, 32767, -32768]) });
  const output = new Float32Array(128);
  player.process([], [[output]], {});

  assert.deepEqual(
    Array.from(output.slice(0, 4)),
    [0, 0.5, 32767 / 32768, -1],
  );
  assert.equal(output[4], 0);
});

test('player drops oldest frames beyond ten queued frames', () => {
  const processors = loadWorklet(16000);
  const Player = processors.get('pcm-player');
  assert.equal(typeof Player, 'function');

  const player = new Player();
  for (let frame = 0; frame < 12; frame++) {
    player.port.onmessage({ data: int16Buffer(new Array(320).fill(frame * 1000)) });
  }

  const first = new Float32Array(320);
  player.process([], [[first]], {});
  assert.equal(first[0], 2000 / 32768);
  assert.equal(first[319], 2000 / 32768);
});
