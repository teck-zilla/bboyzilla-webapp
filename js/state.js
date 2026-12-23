(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  const {
    EPS,
    BEAT_PATTERNS,
    VALID_MODES,
    ROUND_PRESETS,
    REST_PRESETS,
    SWAP_PRESETS,
    BATTLE_ROUNDS_PRESETS,
    DEFAULTS,
    STORAGE_KEY
  } = Config;

  function createDefaultDancers(count = DEFAULTS.smokeDancerCount) {
    return Array.from({ length: count }, (_, idx) => ({
      name: `Dancer ${idx + 1}`,
      score: 0
    }));
  }

  function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function pickAllowed(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
  }

  function sanitizeDancers(dancers) {
    if (!Array.isArray(dancers) || dancers.length !== DEFAULTS.smokeDancerCount) {
      return createDefaultDancers();
    }
    return dancers.map((d, idx) => {
      const rawName = d && typeof d.name === 'string' ? d.name.trim().slice(0, 24) : '';
      const score = clampNumber(d && d.score, 0, DEFAULTS.targetSmokeScore, 0);
      return {
        name: rawName || `Dancer ${idx + 1}`,
        score: Math.round(score)
      };
    });
  }

  function createInitialState(saved = null) {
    const src = saved && typeof saved === 'object' ? saved : {};
    const epIndex = Math.round(clampNumber(src.epIndex, 0, EPS.length - 1, DEFAULTS.epIndex));
    const mode = pickAllowed(src.mode, VALID_MODES, DEFAULTS.mode);
    const roundDuration = pickAllowed(Number(src.roundDuration), ROUND_PRESETS, DEFAULTS.roundDuration);
    const restDuration = pickAllowed(Number(src.restDuration), REST_PRESETS, DEFAULTS.restDuration);
    const swapDuration = pickAllowed(Number(src.swapDuration), SWAP_PRESETS, DEFAULTS.swapDuration);
    const roundsPerDancer = pickAllowed(
      Number(src.roundsPerDancer),
      BATTLE_ROUNDS_PRESETS,
      DEFAULTS.roundsPerDancer
    );
    const bpm = Math.round(clampNumber(src.bpm, DEFAULTS.minBpm, DEFAULTS.maxBpm, DEFAULTS.bpm));
    const beatPattern = Object.prototype.hasOwnProperty.call(BEAT_PATTERNS, src.beatPattern)
      ? src.beatPattern
      : DEFAULTS.beatPattern;

    return {
      // User preferences (persisted)
      epIndex,
      mode,
      roundDuration,
      restDuration,
      swapDuration,
      roundsPerDancer,
      muted: Boolean(src.muted),
      bpm,
      beatPattern,
      smokeDancers: sanitizeDancers(src.smokeDancers),

      // Runtime timer state (ephemeral)
      isRunning: false,
      phase: 'ready', // 'ready' | 'work' | 'rest' | 'swap' | 'done'
      timeLeft: roundDuration,
      totalPhaseTime: roundDuration,
      currentRound: 1,
      activeDancer: 'A', // 'A' | 'B'
      lastBeepSecond: null,

      // UI toggles (ephemeral)
      streamCardOpen: false,
      embedOpen: false
    };
  }

  function extractPersistableState(state) {
    return {
      epIndex: state.epIndex,
      mode: state.mode,
      roundDuration: state.roundDuration,
      restDuration: state.restDuration,
      swapDuration: state.swapDuration,
      roundsPerDancer: state.roundsPerDancer,
      muted: state.muted,
      bpm: state.bpm,
      beatPattern: state.beatPattern,
      smokeDancers: state.smokeDancers
    };
  }

  function loadPersistedState(storage) {
    const store = storage || (typeof global.localStorage !== 'undefined' ? global.localStorage : null);
    if (!store) return null;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function savePersistedState(state, storage) {
    const store = storage || (typeof global.localStorage !== 'undefined' ? global.localStorage : null);
    if (!store) return false;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(extractPersistableState(state)));
      return true;
    } catch (_) {
      return false;
    }
  }

  function formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const minutes = Math.floor(clamped / 60);
    const seconds = clamped % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  /**
   * Pure phase transition state machine.
   * Returns the next phase descriptor without mutating input state.
   */
  function computeNextPhase(state) {
    const {
      mode,
      phase,
      currentRound,
      activeDancer,
      roundDuration,
      restDuration,
      swapDuration,
      roundsPerDancer
    } = state;

    // Starting or skipping out of 'done' resets cleanly to ready
    if (phase === 'done') {
      return {
        phase: 'ready',
        currentRound: 1,
        activeDancer: 'A',
        duration: roundDuration,
        shouldStop: true,
        playStartHorn: false
      };
    }

    // Transitioning out of 'ready' always enters Round 1 'work'
    if (phase === 'ready') {
      return {
        phase: 'work',
        currentRound: 1,
        activeDancer: 'A',
        duration: roundDuration,
        shouldStop: false,
        playStartHorn: true
      };
    }

    if (mode === 'solo') {
      if (phase === 'work') {
        return {
          phase: 'rest',
          currentRound,
          activeDancer: 'A',
          duration: restDuration,
          shouldStop: false,
          playStartHorn: false
        };
      }
      return {
        phase: 'work',
        currentRound: currentRound + 1,
        activeDancer: 'A',
        duration: roundDuration,
        shouldStop: false,
        playStartHorn: true
      };
    }

    if (mode === '1v1') {
      if (phase === 'work') {
        if (activeDancer === 'B' && currentRound >= roundsPerDancer) {
          return {
            phase: 'done',
            currentRound,
            activeDancer,
            duration: 0,
            shouldStop: true,
            playStartHorn: false
          };
        }
        return {
          phase: 'swap',
          currentRound,
          activeDancer,
          duration: swapDuration,
          shouldStop: false,
          playStartHorn: false
        };
      }

      if (phase === 'swap') {
        const nextDancer = activeDancer === 'A' ? 'B' : 'A';
        const nextRound = activeDancer === 'B' ? currentRound + 1 : currentRound;
        return {
          phase: 'work',
          currentRound: nextRound,
          activeDancer: nextDancer,
          duration: roundDuration,
          shouldStop: false,
          playStartHorn: true
        };
      }
    }

    // 7-to-Smoke continuous rounds
    return {
      phase: 'work',
      currentRound: currentRound + 1,
      activeDancer: 'A',
      duration: roundDuration,
      shouldStop: false,
      playStartHorn: true
    };
  }

  function adjustSmokeScore(state, index, delta) {
    const dancer = state.smokeDancers[index];
    if (!dancer) return { updated: false, reachedWin: false };

    const nextScore = clampNumber(dancer.score + delta, 0, DEFAULTS.targetSmokeScore, dancer.score);
    if (nextScore === dancer.score) {
      return { updated: false, reachedWin: false };
    }

    const reachedWin = delta > 0 && nextScore === DEFAULTS.targetSmokeScore;
    dancer.score = nextScore;
    return { updated: true, reachedWin };
  }

  function renameSmokeDancer(state, index, rawName) {
    const dancer = state.smokeDancers[index];
    if (!dancer) return false;

    const trimmed = typeof rawName === 'string' ? rawName.trim().slice(0, 24) : '';
    dancer.name = trimmed || `Dancer ${index + 1}`;
    return true;
  }

  function resetSmokeScores(state) {
    state.smokeDancers.forEach((d) => {
      d.score = 0;
    });
  }

  const State = {
    createDefaultDancers,
    createInitialState,
    extractPersistableState,
    loadPersistedState,
    savePersistedState,
    formatTime,
    computeNextPhase,
    adjustSmokeScore,
    renameSmokeDancer,
    resetSmokeScores
  };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.State = State;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = State;
  }
})(typeof window !== 'undefined' ? window : globalThis);
