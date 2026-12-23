(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  const State =
    (global.BBoyZilla && global.BBoyZilla.State) ||
    (typeof require !== 'undefined' ? require('./state.js') : null);

  const { DEFAULTS } = Config;
  const { computeNextPhase } = State;

  const TICK_MS = 50;

  function createTimerEngine(options) {
    const { state, audio, onUpdate } = options;
    const now = typeof options.now === 'function'
      ? options.now
      : () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

    let intervalId = null;
    let phaseEndMs = null;
    let wakeLockSentinel = null;

    async function requestWakeLock() {
      if (typeof navigator === 'undefined' || !navigator.wakeLock) return;
      if (wakeLockSentinel) return;
      try {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      } catch (_) {
        // Ignore if battery saver / tab visibility rejects Wake Lock
      }
    }

    function releaseWakeLock() {
      if (!wakeLockSentinel) return;
      const sentinel = wakeLockSentinel;
      wakeLockSentinel = null;
      sentinel.release().catch(() => {});
    }

    function handleVisibilityChange() {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'visible' && state.isRunning) {
        requestWakeLock();
        tick();
      }
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    function notify() {
      if (typeof onUpdate === 'function') {
        onUpdate(state);
      }
    }

    function clearTicker() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function applyPhaseTransition(next, playSound) {
      state.phase = next.phase;
      state.currentRound = next.currentRound;
      state.activeDancer = next.activeDancer;
      state.timeLeft = next.duration;
      state.totalPhaseTime = next.duration;
      state.lastBeepSecond = null;

      if (next.shouldStop) {
        state.isRunning = false;
        phaseEndMs = null;
        clearTicker();
        releaseWakeLock();
      } else if (state.isRunning) {
        phaseEndMs = now() + next.duration * 1000;
      } else {
        phaseEndMs = null;
      }

      if (playSound && next.playStartHorn && audio) {
        audio.playStartAirhorn();
      }
    }

    function advancePhase(playSound = false) {
      if (playSound && audio && state.phase !== 'ready' && state.phase !== 'done') {
        audio.playEndBuzzer();
      }
      const next = computeNextPhase(state);
      applyPhaseTransition(next, playSound);
      notify();
    }

    function tick() {
      if (!state.isRunning || phaseEndMs === null) return;

      const remainingSec = Math.max(0, (phaseEndMs - now()) / 1000);
      state.timeLeft = remainingSec;

      const ceilSec = Math.ceil(remainingSec);
      if (
        ceilSec <= DEFAULTS.countdownBeepStartSec &&
        ceilSec >= 1 &&
        ceilSec !== state.lastBeepSecond
      ) {
        state.lastBeepSecond = ceilSec;
        if (audio) audio.playCountdownBeep(ceilSec === 1);
      }

      if (remainingSec <= 0) {
        advancePhase(true);
      } else {
        notify();
      }
    }

    function start() {
      if (audio) audio.ensureContext();

      if (state.phase === 'done') {
        reset();
      }

      if (state.phase === 'ready') {
        state.phase = 'work';
        state.currentRound = 1;
        state.activeDancer = 'A';
        state.timeLeft = state.roundDuration;
        state.totalPhaseTime = state.roundDuration;
        state.lastBeepSecond = null;
        if (audio) audio.playStartAirhorn();
      }

      state.isRunning = true;
      phaseEndMs = now() + state.timeLeft * 1000;
      requestWakeLock();
      notify();

      clearTicker();
      intervalId = setInterval(tick, TICK_MS);
    }

    function pause() {
      if (state.isRunning && phaseEndMs !== null) {
        state.timeLeft = Math.max(0, (phaseEndMs - now()) / 1000);
      }
      state.isRunning = false;
      phaseEndMs = null;
      clearTicker();
      releaseWakeLock();
      notify();
    }

    function toggle() {
      if (state.isRunning) {
        pause();
      } else {
        start();
      }
    }

    function reset() {
      state.isRunning = false;
      phaseEndMs = null;
      clearTicker();
      releaseWakeLock();

      state.phase = 'ready';
      state.currentRound = 1;
      state.activeDancer = 'A';
      state.timeLeft = state.roundDuration;
      state.totalPhaseTime = state.roundDuration;
      state.lastBeepSecond = null;
      notify();
    }

    function skip() {
      advancePhase(false);
    }

    function syncDurationIfIdle(targetPhase, duration) {
      if (state.isRunning) return;
      if (
        (targetPhase === 'work' && (state.phase === 'ready' || state.phase === 'work')) ||
        state.phase === targetPhase
      ) {
        state.timeLeft = duration;
        state.totalPhaseTime = duration;
        notify();
      }
    }

    function destroy() {
      clearTicker();
      releaseWakeLock();
      if (typeof document !== 'undefined' && document.removeEventListener) {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    }

    return {
      start,
      pause,
      toggle,
      reset,
      skip,
      tick,
      advancePhase,
      syncDurationIfIdle,
      destroy
    };
  }

  const TimerModule = { createTimerEngine };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.TimerEngine = TimerModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TimerModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
