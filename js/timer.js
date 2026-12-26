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
    const onWorkRoundStart =
      typeof options.onWorkRoundStart === 'function' ? options.onWorkRoundStart : () => {};
    const onWorkRoundComplete =
      typeof options.onWorkRoundComplete === 'function' ? options.onWorkRoundComplete : () => {};
    const onBattleComplete =
      typeof options.onBattleComplete === 'function' ? options.onBattleComplete : () => {};
    const onSmokeClockEnd =
      typeof options.onSmokeClockEnd === 'function' ? options.onSmokeClockEnd : () => {};

    const now = typeof options.now === 'function'
      ? options.now
      : () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

    let intervalId = null;
    let phaseEndMs = null;
    let lastTickMs = null;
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
        lastTickMs = null;
        clearTicker();
        releaseWakeLock();
      } else if (state.isRunning) {
        const currentNow = now();
        phaseEndMs = currentNow + next.duration * 1000;
        lastTickMs = currentNow;
      } else {
        phaseEndMs = null;
        lastTickMs = null;
      }

      if (playSound && next.playStartHorn && audio) {
        audio.playStartAirhorn();
      }
    }

    function advancePhase(playSound = false, naturalCompletion = false) {
      const completedPhase = state.phase;
      const completedRound = state.currentRound;
      const completedDancer = state.activeDancer;
      const completedDuration = state.totalPhaseTime;

      if (playSound && audio && completedPhase !== 'ready' && completedPhase !== 'done') {
        audio.playEndBuzzer();
      }

      const next = computeNextPhase(state);
      applyPhaseTransition(next, playSound);

      if (completedPhase !== 'ready' && next.phase === 'work') {
        onWorkRoundStart({
          mode: state.mode,
          round: next.currentRound,
          dancer: next.activeDancer
        });
      }

      if (naturalCompletion && completedPhase === 'work') {
        onWorkRoundComplete({
          mode: state.mode,
          round: completedRound,
          dancer: completedDancer,
          durationSec: completedDuration
        });

        if (next.phase === 'done' && state.mode === '1v1') {
          onBattleComplete({
            mode: '1v1',
            dancerAName: state.dancerAName,
            dancerBName: state.dancerBName,
            roundsPerDancer: state.roundsPerDancer,
            totalDurationSec: state.roundsPerDancer * 2 * state.roundDuration
          });
        }
      }

      notify();
    }

    function tick() {
      if (!state.isRunning || phaseEndMs === null) return;

      const currentNow = now();

      // Advance overall 25-minute 7-to-Smoke battle clock alongside active rounds
      if (state.mode === '7tosmoke' && lastTickMs !== null && state.smokeClockLeft > 0) {
        const deltaSec = Math.max(0, (currentNow - lastTickMs) / 1000);
        state.smokeClockLeft = Math.max(0, state.smokeClockLeft - deltaSec);
        lastTickMs = currentNow;

        if (state.smokeClockLeft <= 0) {
          state.phase = 'done';
          state.isRunning = false;
          state.timeLeft = 0;
          phaseEndMs = null;
          lastTickMs = null;
          clearTicker();
          releaseWakeLock();
          if (audio) audio.playEndBuzzer();
          onSmokeClockEnd(state);
          notify();
          return;
        }
      } else {
        lastTickMs = currentNow;
      }

      const remainingSec = Math.max(0, (phaseEndMs - currentNow) / 1000);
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
        advancePhase(true, true);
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

      const currentNow = now();
      state.isRunning = true;
      phaseEndMs = currentNow + state.timeLeft * 1000;
      lastTickMs = currentNow;
      requestWakeLock();
      notify();

      clearTicker();
      intervalId = setInterval(tick, TICK_MS);
    }

    function pause() {
      const currentNow = now();
      if (state.isRunning && phaseEndMs !== null) {
        state.timeLeft = Math.max(0, (phaseEndMs - currentNow) / 1000);
        if (state.mode === '7tosmoke' && lastTickMs !== null && state.smokeClockLeft > 0) {
          state.smokeClockLeft = Math.max(0, state.smokeClockLeft - Math.max(0, (currentNow - lastTickMs) / 1000));
        }
      }
      state.isRunning = false;
      phaseEndMs = null;
      lastTickMs = null;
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
      lastTickMs = null;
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
      advancePhase(false, false);
    }

    function resetSmokeClock() {
      state.smokeClockLeft = DEFAULTS.smokeClockDuration;
      lastTickMs = state.isRunning ? now() : null;
      notify();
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
      resetSmokeClock,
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
