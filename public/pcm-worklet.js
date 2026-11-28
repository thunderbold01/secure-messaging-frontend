const TARGET_SAMPLE_RATE = 16000;
const FRAME_SAMPLES = 320;
const MAX_QUEUED_FRAMES = 10;

class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.pending = [];
    this.muted = false;
    this.ratio = sampleRate / TARGET_SAMPLE_RATE;
    this.requiredSamples = Math.max(FRAME_SAMPLES, Math.round(this.ratio * FRAME_SAMPLES));
    this.port.onmessage = (event) => {
      if (event.data && event.data.type === 'mute') {
        this.muted = Boolean(event.data.muted);
        if (this.muted) this.pending.length = 0;
      }
    };
  }

  emitFrame() {
    const chunk = this.pending.splice(0, this.requiredSamples);
    const buffer = new ArrayBuffer(FRAME_SAMPLES * 2);
    const view = new DataView(buffer);

    for (let outputIndex = 0; outputIndex < FRAME_SAMPLES; outputIndex++) {
      const start = outputIndex * this.ratio;
      const end = (outputIndex + 1) * this.ratio;
      let sum = 0;
      let count = 0;
      for (let inputIndex = Math.floor(start); inputIndex < Math.ceil(end); inputIndex++) {
        sum += chunk[inputIndex] || 0;
        count++;
      }
      const sample = Math.max(-1, Math.min(1, count ? sum / count : 0));
      const int16 = sample < 0 ? sample * 32768 : sample * 32767;
      view.setInt16(outputIndex * 2, Math.round(int16), true);
    }

    this.port.postMessage(buffer);
  }

  process(inputs) {
    const input = inputs[0] && inputs[0][0];
    if (!input || this.muted) return true;

    for (let index = 0; index < input.length; index++) {
      this.pending.push(input[index]);
    }
    while (this.pending.length >= this.requiredSamples) {
      this.emitFrame();
    }
    return true;
  }
}

class PcmPlayerProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.current = null;
    this.offset = 0;
    this.port.onmessage = (event) => {
      const buffer = event.data;
      if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 2 || buffer.byteLength % 2 !== 0) {
        return;
      }
      const view = new DataView(buffer);
      const samples = new Float32Array(buffer.byteLength / 2);
      for (let index = 0; index < samples.length; index++) {
        samples[index] = view.getInt16(index * 2, true) / 32768;
      }
      this.queue.push(samples);
      while (this.queue.length > MAX_QUEUED_FRAMES) {
        this.queue.shift();
      }
    };
  }

  process(inputs, outputs) {
    const output = outputs[0] && outputs[0][0];
    if (!output) return true;

    for (let index = 0; index < output.length; index++) {
      if (!this.current || this.offset >= this.current.length) {
        this.current = this.queue.shift() || null;
        this.offset = 0;
      }
      output[index] = this.current ? this.current[this.offset++] : 0;
    }
    return true;
  }
}

registerProcessor('pcm-capture', PcmCaptureProcessor);
registerProcessor('pcm-player', PcmPlayerProcessor);
