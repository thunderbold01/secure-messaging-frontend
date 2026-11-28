import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AttentionService,
  CALL_VIBRATION,
  MESSAGE_VIBRATION,
} from '../src/services/attention.js';

function fakeTimers() {
  let nextId = 1;
  const intervals = new Map();
  const timeouts = new Map();
  return {
    intervals,
    timeouts,
    setInterval(callback, delay) {
      const id = nextId++;
      intervals.set(id, { callback, delay });
      return id;
    },
    clearInterval(id) { intervals.delete(id); },
    setTimeout(callback, delay) {
      const id = nextId++;
      timeouts.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timeouts.delete(id); },
  };
}

function fakeAudio() {
  const oscillators = [];
  const gains = [];
  return {
    oscillators,
    gains,
    createOscillator() {
      const oscillator = {
        frequency: { value: 0, setValueAtTime(value) { this.value = value; } },
        type: '',
        connect() {},
        start() { oscillator.started = true; },
        stop() { oscillator.stopped = true; },
      };
      oscillators.push(oscillator);
      return oscillator;
    },
    createGain() {
      const gain = {
        gain: {
          value: 0,
          setValueAtTime(value) { this.value = value; },
          linearRampToValueAtTime(value) { this.value = value; },
          exponentialRampToValueAtTime(value) { this.value = value; },
        },
        connect() {},
      };
      gains.push(gain);
      return gain;
    },
  };
}

function setup(overrides = {}) {
  const timers = fakeTimers();
  const audio = fakeAudio();
  const vibrations = [];
  const nativeCalls = [];
  const notifications = [];
  const document = { title: 'ChatAAEE' };
  const service = new AttentionService({
    audioContextFactory: () => function FakeAudioContext() { return audio; },
    timers,
    document,
    navigator: { vibrate: (pattern) => vibrations.push(pattern) },
    Notification: class {
      static permission = 'granted';
      constructor(title, options) { notifications.push({ title, options }); }
    },
    native: {
      message: (data) => nativeCalls.push(['message', data]),
      call: (data) => nativeCalls.push(['call', data]),
      clear: () => nativeCalls.push(['clear']),
    },
    ...overrides,
  });
  return { service, timers, audio, vibrations, nativeCalls, notifications, document };
}

test('message attention plays two tones, vibrates and flashes title', () => {
  const { service, audio, vibrations, document } = setup();

  service.startMessage();

  assert.deepEqual(audio.oscillators.map((oscillator) => oscillator.frequency.value), [660, 880]);
  assert.deepEqual(vibrations, [MESSAGE_VIBRATION]);
  assert.match(document.title, /Nova mensagem/);
});

test('message attention is idempotent and stop restores title', () => {
  const { service, timers, audio, document } = setup();

  service.startMessage();
  service.startMessage();
  assert.equal(audio.oscillators.length, 2);

  service.stopMessage();
  assert.equal(document.title, 'ChatAAEE');
  assert.equal(timers.intervals.size, 0);
  assert.equal(timers.timeouts.size, 0);
});

test('call attention repeats ringtone and does not stack intervals', () => {
  const { service, timers, audio, vibrations } = setup();

  service.startCall();
  service.startCall();
  const ringtoneIntervals = [...timers.intervals.values()].filter((timer) => timer.delay === 2000);
  assert.equal(ringtoneIntervals.length, 1);
  assert.deepEqual(vibrations, [CALL_VIBRATION]);

  const before = audio.oscillators.length;
  const interval = ringtoneIntervals[0];
  interval.callback();
  assert.equal(audio.oscillators.length, before + 2);

  service.stopCall();
  assert.equal(timers.intervals.size, 0);
});

test('message popup notifies native and browser notification without message text', () => {
  const { service, nativeCalls, notifications } = setup();

  const shown = service.showMessagePopup({ sender: 'alice', type: 'TEXTO' });

  assert.equal(shown, true);
  assert.deepEqual(nativeCalls, [['message', { sender: 'alice', type: 'TEXTO' }]]);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].title, 'Nova mensagem de alice');
  assert.doesNotMatch(notifications[0].options.body, /conteudo|mensagem secreta/i);
});

test('clear stops call and message attention', () => {
  const { service, timers, document, nativeCalls } = setup();

  service.startMessage();
  service.startCall();
  service.clear();

  assert.equal(timers.intervals.size, 0);
  assert.equal(timers.timeouts.size, 0);
  assert.equal(document.title, 'ChatAAEE');
  assert.deepEqual(nativeCalls, [['call', {}], ['clear']]);
});
