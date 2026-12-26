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

  /**
   * Builds a valid 0.1s silent 8kHz 8-bit mono PCM WAV Blob URL.
   * Playing this silently inside a user tap switches iOS Safari/Chrome
   * from the muted ringer channel to the full Media Playback channel
   * so Web Audio works even when the iPhone Silent Switch is ON.
   */
  function createSilentWavUrl() {
    if (typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return null;
    }
    const samples = 800;
    const sr = 8000;
    const buf = new ArrayBuffer(44 + samples);
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + samples, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    writeStr(36, 'data');
    view.setUint32(40, samples, true);
    bytes.fill(128, 44);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }

  function decodeAudioDataSafe(ctx, arrayBuffer) {
    return new Promise((resolve, reject) => {
      try {
        const ret = ctx.decodeAudioData(
          arrayBuffer,
          (decoded) => resolve(decoded),
          (err) => reject(err || new Error('Audio decode failed'))
        );
        if (ret && typeof ret.then === 'function') {
          ret.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Computes sample-accurate gapless loop bounds for a decoded AudioBuffer.
   * Strips leading/trailing MP3 encoder silence padding, aligns to nearest
   * zero-crossings to prevent clicks, and snaps loopEnd to the exact bar grid
   * when within ~45ms (1-2 MP3 frames) of the expected musical duration.
   */
  function computeLoopBounds(buffer, options = {}) {
    if (!buffer || !buffer.length || !buffer.sampleRate) {
      return { loopStart: 0, loopEnd: buffer && buffer.duration ? buffer.duration : 0 };
    }

    const sr = buffer.sampleRate;
    const totalSamples = buffer.length;
    const duration = buffer.duration || totalSamples / sr;
    const threshold = typeof options.threshold === 'number' ? options.threshold : 0.006;
    const maxTrimSamples = Math.min(Math.floor(totalSamples * 0.2), Math.floor(sr * 0.15));
    const zeroCrossWindow = Math.min(128, Math.floor(sr * 0.003));

    const numChannels = Math.max(1, buffer.numberOfChannels || 1);
    const channels = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(buffer.getChannelData(c));
    }

    function peakAt(idx) {
      let peak = 0;
      for (let c = 0; c < channels.length; c++) {
        const v = Math.abs(channels[c][idx]);
        if (v > peak) peak = v;
      }
      return peak;
    }

    // 1. Find first sample above silence threshold (skips MP3 leading encoder delay)
    let startSample = 0;
    let foundStart = false;
    for (let i = 0; i < maxTrimSamples; i++) {
      if (peakAt(i) >= threshold) {
        startSample = i;
        foundStart = true;
        break;
      }
    }

    // Step backward slightly to nearest zero-crossing on ch0 so transient attack isn't clipped
    if (foundStart && startSample > 0) {
      const ch0 = channels[0];
      const minIdx = Math.max(0, startSample - zeroCrossWindow);
      let bestIdx = startSample;
      let bestAbs = Math.abs(ch0[startSample]);
      for (let i = startSample; i > minIdx; i--) {
        if ((ch0[i] >= 0 && ch0[i - 1] <= 0) || (ch0[i] <= 0 && ch0[i - 1] >= 0)) {
          bestIdx = i;
          break;
        }
        const a = Math.abs(ch0[i]);
        if (a < bestAbs) {
          bestAbs = a;
          bestIdx = i;
        }
      }
      startSample = bestIdx;
    }

    // 2. Find last sample above silence threshold (skips MP3 trailing frame padding)
    let endSample = totalSamples;
    const minEndSearch = Math.max(startSample + 1, totalSamples - maxTrimSamples);
    let foundEnd = false;
    for (let i = totalSamples - 1; i >= minEndSearch; i--) {
      if (peakAt(i) >= threshold) {
        endSample = i + 1;
        foundEnd = true;
        break;
      }
    }

    // Step forward slightly to nearest zero-crossing
    if (foundEnd && endSample < totalSamples) {
      const ch0 = channels[0];
      const maxIdx = Math.min(totalSamples - 1, endSample + zeroCrossWindow);
      let bestIdx = endSample;
      let bestAbs = Math.abs(ch0[Math.min(endSample, totalSamples - 1)]);
      for (let i = endSample; i < maxIdx; i++) {
        if ((ch0[i] >= 0 && ch0[i - 1] <= 0) || (ch0[i] <= 0 && ch0[i - 1] >= 0)) {
          bestIdx = i;
          break;
        }
        const a = Math.abs(ch0[i]);
        if (a < bestAbs) {
          bestAbs = a;
          bestIdx = i;
        }
      }
      endSample = bestIdx;
    }

    if (!foundStart || endSample <= startSample) {
      return { loopStart: 0, loopEnd: duration };
    }

    let loopStart = startSample / sr;
    let loopEnd = endSample / sr;

    // 3. Snap loopEnd to exact musical bar duration when within 1-2 MP3 frames (~45ms)
    const nativeBpm = Number(options.nativeBpm);
    const bars = Number(options.bars);
    if (Number.isFinite(nativeBpm) && nativeBpm > 0 && Number.isFinite(bars) && bars > 0) {
      const expectedSec = (bars * 4 * 60) / nativeBpm;
      const detectedSec = loopEnd - loopStart;
      if (Math.abs(detectedSec - expectedSec) <= 0.045 && loopStart + expectedSec <= duration) {
        loopEnd = loopStart + expectedSec;
      }
    }

    if (loopEnd <= loopStart + 0.1) {
      return { loopStart: 0, loopEnd: duration };
    }

    return { loopStart, loopEnd };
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
    let customLoopStart = 0;
    let customLoopEnd = 0;
    let customName = null;
    let customSource = null;
    let fallbackAudioEl = null;
    let fallbackAudioUrl = null;
    let fallbackAudioKey = null;
    let sampleNativeBpm = null;
    let samplePlaybackRate = DEFAULTS.sampleRate;
    let loadGeneration = 0;
    let keepAliveEl = null;
    let silentWavUrl = null;

    // Tap tempo history
    let tapTimestamps = [];

    function enablePlaybackAudioSession() {
      // iOS 17+ Safari AudioSession API: route Web Audio to Media Playback channel (ignores Silent Switch)
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        try {
          if (navigator.audioSession.type !== 'playback') {
            navigator.audioSession.type = 'playback';
          }
        } catch (_) {}
      }
    }

    function ensureKeepAliveEl() {
      if (keepAliveEl || typeof global.Audio !== 'function') return keepAliveEl;
      if (!silentWavUrl) silentWavUrl = createSilentWavUrl();
      if (!silentWavUrl) return null;
      const el = new global.Audio(silentWavUrl);
      el.loop = true;
      el.preload = 'auto';
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      keepAliveEl = el;
      return keepAliveEl;
    }

    function startKeepAlive() {
      const el = ensureKeepAliveEl();
      if (el && el.paused) {
        el.play().catch(() => {});
      }
    }

    function stopKeepAlive() {
      if (keepAliveEl && !keepAliveEl.paused) {
        try {
          keepAliveEl.pause();
        } catch (_) {}
      }
    }

    function ensureContext() {
      enablePlaybackAudioSession();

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

      // Handle both 'suspended' and iOS 'interrupted' states
      if (audioCtx.state !== 'running') {
        audioCtx.resume().catch(() => {});
        try {
          const silent = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
          const src = audioCtx.createBufferSource();
          src.buffer = silent;
          src.connect(audioCtx.destination);
          src.start(0);
        } catch (_) {}
      }

      return audioCtx;
    }

    function unlock() {
      ensureContext();
      // Briefly engage the HTML5 media playback channel inside the user gesture for iOS
      const el = ensureKeepAliveEl();
      if (el && el.paused && !beatPlaying) {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!beatPlaying) el.pause();
          }).catch(() => {});
        }
      }
    }

    // Re-activate iOS interrupted AudioContext when returning to the browser tab
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && audioCtx && beatPlaying) {
          if (audioCtx.state !== 'running') {
            audioCtx.resume().catch(() => {});
          }
          startKeepAlive();
        }
      });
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
        startKeepAlive();
        const launch = () => {
          if (!beatPlaying || !customBuffer) return;
          stopCustomSource();
          const src = ctx.createBufferSource();
          src.buffer = customBuffer;
          src.loop = true;
          if (customLoopEnd > customLoopStart) {
            src.loopStart = customLoopStart;
            src.loopEnd = customLoopEnd;
          }
          src.playbackRate.value = samplePlaybackRate;
          src.connect(beatGain);
          src.start(ctx.currentTime + 0.02, customLoopStart);
          customSource = src;
        };

        if (ctx.state !== 'running') {
          ctx.resume().then(launch).catch(() => {});
        } else {
          launch();
        }
        return;
      }
      if (fallbackAudioUrl && typeof global.Audio === 'function') {
        if (!fallbackAudioEl) {
          fallbackAudioEl = new global.Audio();
          fallbackAudioEl.playsInline = true;
          fallbackAudioEl.setAttribute('playsinline', '');
          fallbackAudioEl.setAttribute('webkit-playsinline', '');
        }
        if (fallbackAudioKey !== fallbackAudioUrl) {
          fallbackAudioEl.src = fallbackAudioUrl;
          fallbackAudioKey = fallbackAudioUrl;
        }
        fallbackAudioEl.loop = true;
        fallbackAudioEl.volume = beatVolume;
        fallbackAudioEl.playbackRate = samplePlaybackRate;
        try {
          fallbackAudioEl.currentTime = 0;
        } catch (_) {}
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

    async function loadSampleFromArrayBuffer(arrayBuffer, filename, nativeBpm = null, bars = null) {
      const ctx = ensureContext();
      if (!ctx) throw new Error('Web Audio API is unavailable in this browser.');

      const gen = ++loadGeneration;
      const decoded = await decodeAudioDataSafe(ctx, arrayBuffer.slice(0));
      if (gen !== loadGeneration) {
        return { name: customName, bpm, playbackRate: samplePlaybackRate, stale: true };
      }

      const bounds = computeLoopBounds(decoded, { nativeBpm, bars });
      fallbackAudioUrl = null;
      fallbackAudioKey = null;
      customBuffer = decoded;
      customLoopStart = bounds.loopStart;
      customLoopEnd = bounds.loopEnd;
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
        durationSec: bounds.loopEnd - bounds.loopStart,
        loopStart: bounds.loopStart,
        loopEnd: bounds.loopEnd,
        bpm,
        playbackRate: samplePlaybackRate,
        stale: false
      };
    }

    async function loadSampleFromUrl(url, label, nativeBpm = null, bars = null) {
      const ctx = ensureContext();
      const gen = ++loadGeneration;
      const resolvedBpm = Number.isFinite(Number(nativeBpm))
        ? Math.round(clamp(Number(nativeBpm), DEFAULTS.minBpm, DEFAULTS.maxBpm, DEFAULTS.bpm))
        : null;

      // Fast path: already decoded in memory
      if (ctx && decodedBufferCache.has(url)) {
        const cached = decodedBufferCache.get(url);
        fallbackAudioUrl = null;
        fallbackAudioKey = null;
        customBuffer = cached.buffer;
        customLoopStart = cached.loopStart;
        customLoopEnd = cached.loopEnd;
        customName = String(label || 'Built-In Break').slice(0, 48);
        sampleNativeBpm = resolvedBpm;
        samplePlaybackRate = 1.0;
        if (resolvedBpm) bpm = resolvedBpm;
        if (beatPlaying) startCustomSource(ctx);
        return {
          name: customName,
          durationSec: cached.loopEnd - cached.loopStart,
          loopStart: cached.loopStart,
          loopEnd: cached.loopEnd,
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
          const decoded = await decodeAudioDataSafe(ctx, arrayBuffer);
          const bounds = computeLoopBounds(decoded, { nativeBpm: resolvedBpm, bars });
          decodedBufferCache.set(url, {
            buffer: decoded,
            loopStart: bounds.loopStart,
            loopEnd: bounds.loopEnd
          });
          if (gen !== loadGeneration) {
            return { name: customName, bpm, playbackRate: samplePlaybackRate, stale: true };
          }
          fallbackAudioUrl = null;
          fallbackAudioKey = null;
          customBuffer = decoded;
          customLoopStart = bounds.loopStart;
          customLoopEnd = bounds.loopEnd;
          customName = String(label || 'Built-In Break').slice(0, 48);
          sampleNativeBpm = resolvedBpm;
          samplePlaybackRate = 1.0;
          if (resolvedBpm) bpm = resolvedBpm;
          if (beatPlaying) startCustomSource(ctx);
          return {
            name: customName,
            durationSec: bounds.loopEnd - bounds.loopStart,
            loopStart: bounds.loopStart,
            loopEnd: bounds.loopEnd,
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
      customLoopStart = 0;
      customLoopEnd = 0;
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
      customLoopStart = 0;
      customLoopEnd = 0;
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
      startKeepAlive();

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
      stopKeepAlive();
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
      unlock,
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

  const AudioModule = { createAudioEngine, computeLoopBounds };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.AudioEngine = AudioModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
