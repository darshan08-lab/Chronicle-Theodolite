/* ==========================================================================
   audio.js - Procedural Web Audio API Medieval & Mechanical Sound Engine
   ========================================================================== */
(function (root) {
  'use strict';

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.sfxVolume = 0.75;
      this.musicVolume = 0.40;
      this.muted = false;
      this.ambienceTimer = null;
      this.ambiencePlaying = false;
      this._lastGearSoundAt = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      if (typeof window === 'undefined') return false;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        return true;
      } catch (_) {
        return false;
      }
    }

    applySettings(settings) {
      if (!settings) return;
      this.sfxVolume = typeof settings.sfxVolume === 'number' ? settings.sfxVolume : 0.75;
      this.musicVolume = typeof settings.musicVolume === 'number' ? settings.musicVolume : 0.40;
      this.muted = !!settings.muted;
    }

    _gainSfx(mult = 1) {
      if (this.muted || this.sfxVolume <= 0.001) return 0;
      return this.sfxVolume * mult;
    }

    _gainMusic(mult = 1) {
      if (this.muted || this.musicVolume <= 0.001) return 0;
      return this.musicVolume * mult;
    }

    _playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.2, gain = 0.2, delay = 0 }) {
      if (!this.init() || gain <= 0.001) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _playNoise({ duration = 0.12, gain = 0.1, filterFreq = 900, filterType = 'bandpass', delay = 0 }) {
      if (!this.init() || gain <= 0.001) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      const now = this.ctx.currentTime + delay;
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
    }

    playGearTick() {
      const nowMs = Date.now();
      if (nowMs - this._lastGearSoundAt < 55) return;
      this._lastGearSoundAt = nowMs;
      const vol = this._gainSfx(0.16);
      this._playTone({ freq: 260, endFreq: 140, type: 'triangle', duration: 0.04, gain: vol });
    }

    playTheodoliteActivate() {
      const vol = this._gainSfx(0.28);
      this._playTone({ freq: 330, endFreq: 660, type: 'triangle', duration: 0.16, gain: vol });
      this._playTone({ freq: 523.25, type: 'sine', duration: 0.25, gain: vol * 0.7, delay: 0.06 });
    }

    playLaserConstruct() {
      const vol = this._gainSfx(0.32);
      this._playTone({ freq: 293.66, type: 'sine', duration: 0.45, gain: vol });
      this._playTone({ freq: 440, type: 'triangle', duration: 0.45, gain: vol * 0.8, delay: 0.06 });
      this._playTone({ freq: 587.33, type: 'sine', duration: 0.55, gain: vol * 0.7, delay: 0.12 });
      this._playTone({ freq: 880, type: 'sine', duration: 0.45, gain: vol * 0.4, delay: 0.18 });
    }

    playReject() {
      const vol = this._gainSfx(0.25);
      this._playTone({ freq: 185, endFreq: 110, type: 'sawtooth', duration: 0.18, gain: vol * 0.7 });
      this._playTone({ freq: 145, endFreq: 92, type: 'sawtooth', duration: 0.2, gain: vol * 0.6, delay: 0.08 });
    }

    playConveyorReverse() {
      const vol = this._gainSfx(0.3);
      this._playTone({ freq: 220, endFreq: 130, type: 'sawtooth', duration: 0.18, gain: vol * 0.6 });
      this._playTone({ freq: 261.63, endFreq: 392, type: 'triangle', duration: 0.24, gain: vol * 0.8, delay: 0.14 });
      this._playNoise({ duration: 0.15, gain: vol * 0.4, filterFreq: 600, delay: 0.05 });
    }

    playConveyorTick() {
      const vol = this._gainSfx(0.08);
      this._playTone({ freq: 130, endFreq: 100, type: 'triangle', duration: 0.05, gain: vol });
    }

    playResourceCollect() {
      const vol = this._gainSfx(0.26);
      this._playTone({ freq: 587.33, type: 'sine', duration: 0.14, gain: vol });
      this._playTone({ freq: 880, type: 'sine', duration: 0.22, gain: vol, delay: 0.07 });
    }

    playPageTurn() {
      const vol = this._gainSfx(0.22);
      this._playNoise({ duration: 0.2, gain: vol, filterFreq: 1400, filterType: 'bandpass' });
    }

    playInkWarning() {
      const vol = this._gainSfx(0.22);
      this._playTone({ freq: 311.13, endFreq: 246.94, type: 'sine', duration: 0.28, gain: vol });
    }

    playInkRestore() {
      const vol = this._gainSfx(0.26);
      this._playNoise({ duration: 0.14, gain: vol * 0.5, filterFreq: 1800 });
      this._playTone({ freq: 392, type: 'sine', duration: 0.2, gain: vol });
      this._playTone({ freq: 587.33, type: 'sine', duration: 0.26, gain: vol * 0.8, delay: 0.08 });
    }

    playVictory() {
      const vol = this._gainSfx(0.32);
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        this._playTone({ freq: n, type: 'triangle', duration: 0.42, gain: vol * 0.85, delay: idx * 0.1 });
      });
    }

    playFail() {
      const vol = this._gainSfx(0.28);
      const notes = [329.63, 293.66, 246.94, 196.0];
      notes.forEach((n, idx) => {
        this._playTone({ freq: n, type: 'triangle', duration: 0.3, gain: vol * 0.75, delay: idx * 0.12 });
      });
    }

    startAmbience() {
      if (this.ambiencePlaying) return;
      this.ambiencePlaying = true;
      // Gentle medieval Dorian-mode lute/harp harmonic pulse every 3.2s
      const scale = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63]; // D Dorian
      let step = 0;
      const tick = () => {
        if (!this.ambiencePlaying) return;
        const vol = this._gainMusic(0.08);
        if (vol > 0.001 && this.ctx && this.ctx.state === 'running') {
          const note = scale[(step * 3 + (step % 2)) % scale.length];
          this._playTone({ freq: note, type: 'sine', duration: 1.8, gain: vol });
          if (step % 2 === 0) {
            this._playTone({ freq: 146.83, type: 'triangle', duration: 2.4, gain: vol * 0.55 });
          }
          step++;
        }
        this.ambienceTimer = setTimeout(tick, 2800);
      };
      this.ambienceTimer = setTimeout(tick, 1200);
    }

    stopAmbience() {
      this.ambiencePlaying = false;
      if (this.ambienceTimer) {
        clearTimeout(this.ambienceTimer);
        this.ambienceTimer = null;
      }
    }
  }

  const audioInstance = new AudioEngine();
  root.Chronicle = root.Chronicle || {};
  root.Chronicle.Audio = audioInstance;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = audioInstance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
