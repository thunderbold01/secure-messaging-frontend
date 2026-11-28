export const MESSAGE_VIBRATION = [120, 60, 120];
export const CALL_VIBRATION = [400, 200, 400, 200, 400];

const MESSAGE_LABELS = {
  TEXTO: 'Nova mensagem',
  IMAGEM: 'Nova imagem',
  VIDEO: 'Novo video',
  AUDIO: 'Novo audio',
  ARQUIVO: 'Novo ficheiro',
};

export class AttentionService {
  constructor(overrides = {}) {
    this.audioContextFactory = overrides.audioContextFactory || (() => (
      globalThis.AudioContext || globalThis.webkitAudioContext
    ));
    this.timers = overrides.timers || {
      setInterval: globalThis.setInterval?.bind(globalThis),
      clearInterval: globalThis.clearInterval?.bind(globalThis),
      setTimeout: globalThis.setTimeout?.bind(globalThis),
      clearTimeout: globalThis.clearTimeout?.bind(globalThis),
    };
    this.document = overrides.document || globalThis.document;
    this.navigator = overrides.navigator || globalThis.navigator;
    this.Notification = overrides.Notification || globalThis.Notification;
    this.nativeBridge = overrides.native || null;
    this.originalTitle = this.document?.title || '';
    this.audio = null;
    this.messageActive = false;
    this.callActive = false;
    this.messageTimeout = null;
    this.callInterval = null;
    this.messageTitleInterval = null;
    this.callTitleInterval = null;
    this.titleFlash = false;
  }

  getNative() {
    return this.nativeBridge || globalThis.window?.chataaeeNative || null;
  }

  getAudio() {
    if (this.audio) return this.audio;
    try {
      const AudioContextClass = this.audioContextFactory();
      if (!AudioContextClass) return null;
      this.audio = new AudioContextClass();
      return this.audio;
    } catch (error) {
      return null;
    }
  }

  playTone(frequency, delay, duration) {
    const audio = this.getAudio();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = (audio.currentTime || 0) + delay;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  playChime() {
    this.playTone(660, 0, 0.16);
    this.playTone(880, 0.2, 0.22);
  }

  playRingtone() {
    this.playTone(660, 0, 0.28);
    this.playTone(880, 0.34, 0.34);
  }

  vibrate(pattern) {
    try {
      this.navigator?.vibrate?.(pattern);
    } catch (error) {}
  }

  startTitleFlash(prefix, key) {
    if (!this.document || this[key]) return;
    this.titleFlash = true;
    const update = () => {
      this.document.title = this.titleFlash ? `${prefix} — ${this.originalTitle}` : this.originalTitle;
      this.titleFlash = !this.titleFlash;
    };
    update();
    this[key] = this.timers.setInterval(update, 700);
  }

  stopTitleFlash(key) {
    if (this[key]) {
      this.timers.clearInterval(this[key]);
      this[key] = null;
    }
    if (!this.messageTitleInterval && !this.callTitleInterval && this.document) {
      this.titleFlash = false;
      this.document.title = this.originalTitle;
    }
  }

  startMessage() {
    if (this.messageActive) return;
    this.messageActive = true;
    this.playChime();
    this.vibrate(MESSAGE_VIBRATION);
    this.startTitleFlash('Nova mensagem', 'messageTitleInterval');
    this.messageTimeout = this.timers.setTimeout(() => this.stopMessage(), 5000);
  }

  stopMessage() {
    this.messageActive = false;
    if (this.messageTimeout) {
      this.timers.clearTimeout(this.messageTimeout);
      this.messageTimeout = null;
    }
    this.stopTitleFlash('messageTitleInterval');
  }

  startCall() {
    if (this.callActive) return;
    this.callActive = true;
    this.playRingtone();
    this.vibrate(CALL_VIBRATION);
    this.callInterval = this.timers.setInterval(() => this.playRingtone(), 2000);
    this.startTitleFlash('Chamada recebida', 'callTitleInterval');
    this.getNative()?.call?.({});
  }

  stopCall() {
    this.callActive = false;
    if (this.callInterval) {
      this.timers.clearInterval(this.callInterval);
      this.callInterval = null;
    }
    this.stopTitleFlash('callTitleInterval');
    this.getNative()?.clear?.();
  }

  showMessagePopup(data = {}) {
    const sender = data.sender || 'ChatAAEE';
    const label = MESSAGE_LABELS[data.type] || 'Nova mensagem';
    let shown = false;
    const native = this.getNative();
    if (native?.message) {
      native.message({ sender, type: data.type || 'TEXTO' });
      shown = true;
    }
    if (this.Notification && this.Notification.permission === 'granted') {
      new this.Notification(`${label} de ${sender}`, {
        body: 'Toque para abrir a conversa.',
        tag: `message-${data.conversation_id || Date.now()}`,
        data: { url: '/chat' },
      });
      shown = true;
    }
    return shown;
  }

  clear() {
    this.stopMessage();
    this.stopCall();
  }
}

const attention = new AttentionService();
export default attention;
