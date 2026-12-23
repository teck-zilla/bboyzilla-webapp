(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  const { BEAT_PATTERNS, DEFAULTS } = Config;

  const LOOKAHEAD_MS = 25;
  const SCHEDULE_AHEAD_SEC = 0.1;

  function createAudioEngine(options = {}) {
    const getMuted = typeof options.getMuted === 'function' ? options.getMuted : () => false;
    const onStep = typeof options.onStep === 'function' ? options.onStep : () => {};

    let audioCtx = null;
    let noiseBuffer = null;

    // Lookahead drum scheduler state
    let beatPlaying = false;
    let bpm = DEFAULTS.bpm;
    let patternKey = DEFAULTS.beatPattern;
    let currentStep = 0;
    let nextNoteTime = 0;
    let schedulerId = null;
    const visualTimeouts = new Set();

    function ensureContext() {
      const AudioContextCtor = global.AudioContext || global.webkitAudioContext;
      if (!AudioContextCtor) return null;

      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
        noiseBuffer = createNoiseBuffer(audioCtx);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function createNoiseBuffer(ctx) {
      const length = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // ---------------------------------------------------------
    // Sound Effects (SFX)
    // ---------------------------------------------------------
    function playCountdownBeep(isFinal = false) {
      if (getMuted()) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isFinal ? 1046.5 : 740, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    function playStartAirhorn() {
      if (getMuted()) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freqs = [330, 415.3, 493.88, 659.25];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.96, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.05);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(filter).connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      });
    }

    function playEndBuzzer() {
      if (getMuted()) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      [110, 146.83].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.linearRampToValueAtTime(f * 0.88, now + 0.5);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.56);
      });
    }

    // ---------------------------------------------------------
    // Drum Synthesis (reuses cached white-noise AudioBuffer)
    // ---------------------------------------------------------
    function triggerKick(ctx, time) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      gain.gain.setValueAtTime(0.65, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    function triggerSnare(ctx, time) {
      if (!noiseBuffer) return;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 950;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(time, 0, 0.13);
    }

    function triggerHat(ctx, time) {
      if (!noiseBuffer) return;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6000;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(time, 0, 0.05);
    }

    // ---------------------------------------------------------
    // Lookahead Breakbeat Scheduler
    // ---------------------------------------------------------
    function scheduleStep(ctx, stepIndex, time) {
      const pattern = BEAT_PATTERNS[patternKey] || BEAT_PATTERNS.boombap;
      if (pattern.kick[stepIndex]) triggerKick(ctx, time);
      if (pattern.snare[stepIndex]) triggerSnare(ctx, time);
      if (pattern.hat[stepIndex]) triggerHat(ctx, time);

      const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
      const tid = setTimeout(() => {
        visualTimeouts.delete(tid);
        if (beatPlaying) onStep(stepIndex);
      }, delayMs);
      visualTimeouts.add(tid);
    }

    function runScheduler() {
      if (!beatPlaying || !audioCtx) return;
      const secondsPerEighth = 60 / bpm / 2;

      while (nextNoteTime < audioCtx.currentTime + SCHEDULE_AHEAD_SEC) {
        scheduleStep(audioCtx, currentStep, nextNoteTime);
        nextNoteTime += secondsPerEighth;
        currentStep = (currentStep + 1) % 8;
      }
    }

    function startBeat() {
      if (beatPlaying) return true;
      const ctx = ensureContext();
      if (!ctx) return false;

      beatPlaying = true;
      currentStep = 0;
      nextNoteTime = ctx.currentTime + 0.03;
      runScheduler();
      schedulerId = setInterval(runScheduler, LOOKAHEAD_MS);
      return true;
    }

    function stopBeat() {
      beatPlaying = false;
      if (schedulerId !== null) {
        clearInterval(schedulerId);
        schedulerId = null;
      }
      visualTimeouts.forEach((tid) => clearTimeout(tid));
      visualTimeouts.clear();
      onStep(-1);
    }

    function toggleBeat() {
      if (beatPlaying) {
        stopBeat();
      } else {
        startBeat();
      }
      return beatPlaying;
    }

    function setBpm(nextBpm) {
      bpm = Math.min(DEFAULTS.maxBpm, Math.max(DEFAULTS.minBpm, Number(nextBpm) || DEFAULTS.bpm));
    }

    function setPattern(nextPattern) {
      if (Object.prototype.hasOwnProperty.call(BEAT_PATTERNS, nextPattern)) {
        patternKey = nextPattern;
      }
    }

    function isBeatPlaying() {
      return beatPlaying;
    }

    return {
      ensureContext,
      playCountdownBeep,
      playStartAirhorn,
      playEndBuzzer,
      startBeat,
      stopBeat,
      toggleBeat,
      setBpm,
      setPattern,
      isBeatPlaying
    };
  }

  const AudioModule = { createAudioEngine };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.AudioEngine = AudioModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
