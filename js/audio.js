(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  const { BEAT_PATTERNS, DEFAULTS } = Config;

  const LOOKAHEAD_MS = 25;
  const SCHEDULE_AHEAD_SEC = 0.1;
  const TAP_RESET_MS = 2000;
  const MAX_TAP_SAMPLES = 6;

  function clamp(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function createAudioEngine(options = {}) {
    const getMuted = typeof options.getMuted === 'function' ? options.getMuted : () => false;
    const onStep = typeof options.onStep === 'function' ? options.onStep : () => {};

    let audioCtx = null;
    let noiseBuffer = null;
    let sfxGain = null;
    let beatGain = null;

    let sfxVolume = DEFAULTS.sfxVolume;
    let beatVolume = DEFAULTS.beatVolume;

    // Drum / sample playback state
    let beatPlaying = false;
    let bpm = DEFAULTS.bpm;
    let patternKey = DEFAULTS.beatPattern;
    let currentStep = 0;
    let nextNoteTime = 0;
    let schedulerId = null;
    const visualTimeouts = new Set();

    // Custom / built-in break sample deck
    const decodedBufferCache = new Map();
    let customBuffer = null;
    let customName = null;
    let customSource = null;
    let fallbackAudioEl = null;
    let fallbackAudioUrl = null;
    let fallbackAudioKey = null;
    let sampleNativeBpm = null;
    let samplePlaybackRate = DEFAULTS.sampleRate;
    let loadGeneration = 0;
    let unlocked = false;

    // Tap tempo history
    let tapTimestamps = [];

    function ensureContext() {
      const AudioContextCtor = global.AudioContext || global.webkitAudioContext;
      if (!AudioContextCtor) return null;

      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
        noiseBuffer = createNoiseBuffer(audioCtx);

        sfxGain = audioCtx.createGain();
        sfxGain.gain.value = sfxVolume;
        sfxGain.connect(audioCtx.destination);

        beatGain = audioCtx.createGain();
        beatGain.gain.value = beatVolume;
        beatGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer synchronously inside user gesture to unlock iOS/mobile Web Audio
      if (!unlocked) {
        try {
          const silent = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
          const src = audioCtx.createBufferSource();
          src.buffer = silent;
          src.connect(audioCtx.destination);
          src.start(0);
          unlocked = true;
        } catch (_) {}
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
    // Volume Mixer Controls
    // ---------------------------------------------------------
    function setSfxVolume(vol) {
      sfxVolume = clamp(vol, 0, 1, DEFAULTS.sfxVolume);
      if (sfxGain && audioCtx) {
        sfxGain.gain.setTargetAtTime(sfxVolume, audioCtx.currentTime, 0.015);
      }
    }

    function setBeatVolume(vol) {
      beatVolume = clamp(vol, 0, 1, DEFAULTS.beatVolume);
      if (beatGain && audioCtx) {
        beatGain.gain.setTargetAtTime(beatVolume, audioCtx.currentTime, 0.015);
      }
      if (fallbackAudioEl) {
        fallbackAudioEl.volume = beatVolume;
      }
    }

    // ---------------------------------------------------------
    // Sound Effects (routed through sfxGain)
    // ---------------------------------------------------------
    function playCountdownBeep(isFinal = false) {
      if (getMuted() || sfxVolume <= 0) return;
      const ctx = ensureContext();
      if (!ctx || !sfxGain) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isFinal ? 1046.5 : 740, now);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    function playStartAirhorn() {
      if (getMuted() || sfxVolume <= 0) return;
      const ctx = ensureContext();
      if (!ctx || !sfxGain) return;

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
        gain.gain.linearRampToValueAtTime(0.13, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(filter).connect(gain).connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.45);
      });
    }

    function playEndBuzzer() {
      if (getMuted() || sfxVolume <= 0) return;
      const ctx = ensureContext();
      if (!ctx || !sfxGain) return;

      const now = ctx.currentTime;
      [110, 146.83].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.linearRampToValueAtTime(f * 0.88, now + 0.5);
        gain.gain.setValueAtTime(0.19, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.56);
      });
    }

    // ---------------------------------------------------------
    // Drum Synthesis (routed through beatGain)
    // ---------------------------------------------------------
    function triggerKick(ctx, time) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      gain.gain.setValueAtTime(0.75, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(gain).connect(beatGain);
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
      gain.gain.setValueAtTime(0.38, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      noise.connect(filter).connect(gain).connect(beatGain);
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
      gain.gain.setValueAtTime(0.11, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noise.connect(filter).connect(gain).connect(beatGain);
      noise.start(time, 0, 0.05);
    }

    // ---------------------------------------------------------
    // Custom & Built-In Break Sample Deck (MP3 / WAV / OGG)
    // ---------------------------------------------------------
    function stopCustomSource() {
      if (customSource) {
        try {
          customSource.stop();
          customSource.disconnect();
        } catch (_) {}
        customSource = null;
      }
      if (fallbackAudioEl) {
        try {
          fallbackAudioEl.pause();
          fallbackAudioEl.currentTime = 0;
        } catch (_) {}
      }
    }

    function startCustomSource(ctx) {
      stopCustomSource();
      if (customBuffer && beatGain && ctx) {
        const launch = () => {
          if (!beatPlaying || !customBuffer) return;
          stopCustomSource();
          const src = ctx.createBufferSource();
          src.buffer = customBuffer;
          src.loop = true;
          src.playbackRate.value = samplePlaybackRate;
          src.connect(beatGain);
          src.start(ctx.currentTime + 0.02);
          customSource = src;
        };

        if (ctx.state === 'suspended') {
          ctx.resume().then(launch).catch(() => {});
        } else {
          launch();
        }
        return;
      }
      if (fallbackAudioUrl && typeof global.Audio === 'function') {
        if (!fallbackAudioEl || fallbackAudioKey !== fallbackAudioUrl) {
          fallbackAudioEl = new global.Audio(fallbackAudioUrl);
          fallbackAudioKey = fallbackAudioUrl;
        }
        fallbackAudioEl.loop = true;
        fallbackAudioEl.volume = beatVolume;
        fallbackAudioEl.playbackRate = samplePlaybackRate;
        fallbackAudioEl.currentTime = 0;
        fallbackAudioEl.play().catch(() => {});
      }
    }

    function applyPlaybackRateLive() {
      if (customSource && audioCtx) {
        customSource.playbackRate.setTargetAtTime(samplePlaybackRate, audioCtx.currentTime, 0.02);
      }
      if (fallbackAudioEl) {
        fallbackAudioEl.playbackRate = samplePlaybackRate;
      }
    }

    async function loadSampleFromArrayBuffer(arrayBuffer, filename, nativeBpm = null) {
      const ctx = ensureContext();
      if (!ctx) throw new Error('Web Audio API is unavailable in this browser.');

      const gen = ++loadGeneration;
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      if (gen !== loadGeneration) {
        return { name: customName, bpm, playbackRate: samplePlaybackRate, stale: true };
      }

      fallbackAudioUrl = null;
      customBuffer = decoded;
      customName = String(filename || 'Custom Break').slice(0, 48);
      sampleNativeBpm = Number.isFinite(Number(nativeBpm)) ? Number(nativeBpm) : null;
      samplePlaybackRate = 1.0;

      if (sampleNativeBpm) {
        bpm = Math.round(clamp(sampleNativeBpm, DEFAULTS.minBpm, DEFAULTS.maxBpm, DEFAULTS.bpm));
      }

      if (beatPlaying) {
        startCustomSource(ctx);
      }

      return {
        name: customName,
        durationSec: decoded.duration,
        bpm,
        playbackRate: samplePlaybackRate,
        stale: false
      };
    }

    async function loadSampleFromUrl(url, label, nativeBpm = null) {
      const ctx = ensureContext();
      const gen = ++loadGeneration;
      const resolvedBpm = Number.isFinite(Number(nativeBpm))
        ? Math.round(clamp(Number(nativeBpm), DEFAULTS.minBpm, DEFAULTS.maxBpm, DEFAULTS.bpm))
        : null;

      // Fast path: already decoded in memory
      if (ctx && decodedBufferCache.has(url)) {
        fallbackAudioUrl = null;
        customBuffer = decodedBufferCache.get(url);
        customName = String(label || 'Built-In Break').slice(0, 48);
        sampleNativeBpm = resolvedBpm;
        samplePlaybackRate = 1.0;
        if (resolvedBpm) bpm = resolvedBpm;
        if (beatPlaying) startCustomSource(ctx);
        return {
          name: customName,
          durationSec: customBuffer.duration,
          bpm,
          playbackRate: samplePlaybackRate,
          stale: false
        };
      }

      const isFileProtocol = Boolean(global.location && global.location.protocol === 'file:');

      // Preferred path: fetch + decodeAudioData (gapless Web Audio loop + offline SW cache)
      if (ctx && typeof global.fetch === 'function' && !isFileProtocol) {
        const response = await global.fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} loading ${url}`);
        }
        const contentType = response.headers && response.headers.get('content-type');
        if (contentType && contentType.includes('text/html')) {
          throw new Error(`Audio file not found at ${url}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        try {
          const decoded = await ctx.decodeAudioData(arrayBuffer);
          decodedBufferCache.set(url, decoded);
          if (gen !== loadGeneration) {
            return { name: customName, bpm, playbackRate: samplePlaybackRate, stale: true };
          }
          fallbackAudioUrl = null;
          fallbackAudioKey = null;
          customBuffer = decoded;
          customName = String(label || 'Built-In Break').slice(0, 48);
          sampleNativeBpm = resolvedBpm;
          samplePlaybackRate = 1.0;
          if (resolvedBpm) bpm = resolvedBpm;
          if (beatPlaying) startCustomSource(ctx);
          return {
            name: customName,
            durationSec: decoded.duration,
            bpm,
            playbackRate: samplePlaybackRate,
            stale: false
          };
        } catch (_) {
          // If Web Audio decodeAudioData fails on a valid audio response, fall through to HTML5 <audio>
        }
      }

      if (gen !== loadGeneration) {
        return { name: customName, bpm, playbackRate: samplePlaybackRate, stale: true };
      }

      // Fallback path for local file:// launches or browsers that prefer native <audio> MP3 decoding
      customBuffer = null;
      fallbackAudioUrl = url;
      customName = String(label || 'Built-In Break').slice(0, 48);
      sampleNativeBpm = resolvedBpm;
      samplePlaybackRate = 1.0;
      if (resolvedBpm) bpm = resolvedBpm;
      if (beatPlaying) startCustomSource(ctx);
      return {
        name: customName,
        durationSec: 0,
        bpm,
        playbackRate: samplePlaybackRate,
        stale: false
      };
    }

    function clearCustomSample() {
      loadGeneration++;
      stopCustomSource();
      customBuffer = null;
      customName = null;
      fallbackAudioUrl = null;
      fallbackAudioKey = null;
      sampleNativeBpm = null;
      samplePlaybackRate = 1.0;
    }

    function setSamplePlaybackRate(rate) {
      samplePlaybackRate = clamp(rate, 0.75, 1.25, 1.0);
      applyPlaybackRateLive();
      if (sampleNativeBpm) {
        bpm = Math.round(
          clamp(sampleNativeBpm * samplePlaybackRate, DEFAULTS.minBpm, DEFAULTS.maxBpm, bpm)
        );
      }
      return { playbackRate: samplePlaybackRate, bpm };
    }

    function hasCustomSample() {
      return Boolean(customBuffer || fallbackAudioUrl);
    }

    function getCustomSampleName() {
      return customName;
    }

    function getSamplePlaybackRate() {
      return samplePlaybackRate;
    }

    function getSampleNativeBpm() {
      return sampleNativeBpm;
    }

    // ---------------------------------------------------------
    // Lookahead Breakbeat Scheduler
    // ---------------------------------------------------------
    function scheduleStep(ctx, stepIndex, time) {
      if (!hasCustomSample()) {
        const pattern = BEAT_PATTERNS[patternKey] || BEAT_PATTERNS.boombap;
        if (pattern.kick[stepIndex]) triggerKick(ctx, time);
        if (pattern.snare[stepIndex]) triggerSnare(ctx, time);
        if (pattern.hat[stepIndex]) triggerHat(ctx, time);
      }

      const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
      const tid = setTimeout(() => {
        visualTimeouts.delete(tid);
        if (beatPlaying) onStep(stepIndex);
      }, delayMs);
      visualTimeouts.add(tid);
    }

    function runScheduler() {
      if (!beatPlaying || !audioCtx) return;
      const effectiveBpm =
        hasCustomSample() && !sampleNativeBpm ? bpm * samplePlaybackRate : bpm;
      const secondsPerEighth = 60 / effectiveBpm / 2;

      while (nextNoteTime < audioCtx.currentTime + SCHEDULE_AHEAD_SEC) {
        scheduleStep(audioCtx, currentStep, nextNoteTime);
        nextNoteTime += secondsPerEighth;
        currentStep = (currentStep + 1) % 8;
      }
    }

    function startBeat() {
      if (beatPlaying) return true;
      const ctx = ensureContext();
      if (!ctx && !fallbackAudioUrl) return false;

      beatPlaying = true;
      currentStep = 0;
      nextNoteTime = ctx ? ctx.currentTime + 0.03 : 0;

      if (hasCustomSample()) {
        startCustomSource(ctx);
      }

      if (ctx) {
        runScheduler();
        schedulerId = setInterval(runScheduler, LOOKAHEAD_MS);
      }
      return true;
    }

    function stopBeat() {
      beatPlaying = false;
      stopCustomSource();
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
      bpm = Math.round(clamp(nextBpm, DEFAULTS.minBpm, DEFAULTS.maxBpm, DEFAULTS.bpm));
      if (hasCustomSample() && sampleNativeBpm) {
        samplePlaybackRate = clamp(bpm / sampleNativeBpm, 0.75, 1.25, 1.0);
        applyPlaybackRateLive();
      }
      return { bpm, playbackRate: samplePlaybackRate };
    }

    function setPattern(nextPattern) {
      if (Object.prototype.hasOwnProperty.call(BEAT_PATTERNS, nextPattern)) {
        patternKey = nextPattern;
      }
    }

    // ---------------------------------------------------------
    // Tap Tempo Calculator
    // ---------------------------------------------------------
    function recordTap(nowMs) {
      const ts = typeof nowMs === 'number'
        ? nowMs
        : typeof performance !== 'undefined'
        ? performance.now()
        : Date.now();

      if (tapTimestamps.length > 0 && ts - tapTimestamps[tapTimestamps.length - 1] > TAP_RESET_MS) {
        tapTimestamps = [];
      }

      tapTimestamps.push(ts);
      if (tapTimestamps.length > MAX_TAP_SAMPLES) {
        tapTimestamps.shift();
      }

      if (tapTimestamps.length < 2) {
        return { bpm: null, tapCount: tapTimestamps.length };
      }

      let totalInterval = 0;
      for (let i = 1; i < tapTimestamps.length; i++) {
        totalInterval += tapTimestamps[i] - tapTimestamps[i - 1];
      }
      const avgMs = totalInterval / (tapTimestamps.length - 1);
      if (avgMs <= 0) return { bpm: null, tapCount: tapTimestamps.length };

      const computedBpm = Math.round(
        clamp(60000 / avgMs, DEFAULTS.minBpm, DEFAULTS.maxBpm, bpm)
      );
      setBpm(computedBpm);
      return { bpm: computedBpm, tapCount: tapTimestamps.length, playbackRate: samplePlaybackRate };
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
      setSfxVolume,
      setBeatVolume,
      recordTap,
      loadSampleFromArrayBuffer,
      loadSampleFromUrl,
      clearCustomSample,
      setSamplePlaybackRate,
      hasCustomSample,
      getCustomSampleName,
      getSamplePlaybackRate,
      getSampleNativeBpm,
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
