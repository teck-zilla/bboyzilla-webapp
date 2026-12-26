(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  const I18n =
    (global.BBoyZilla && global.BBoyZilla.I18n) ||
    (typeof require !== 'undefined' ? require('./i18n.js') : null);

  const {
    EPS,
    BUILT_IN_BREAKS,
    VALID_MODES,
    COUNTIN_PRESETS,
    REST_PRESETS,
    SWAP_PRESETS,
    BATTLE_ROUNDS_PRESETS,
    DEFAULTS,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY
  } = Config;

  function createDefaultDancers(count = DEFAULTS.smokeDancerCount) {
    return Array.from({ length: count }, (_, idx) => ({
      id: idx + 1,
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

  function sanitizeName(raw, fallback) {
    const trimmed = typeof raw === 'string' ? raw.trim().slice(0, 24) : '';
    return trimmed || fallback;
  }

  function sanitizeDancers(dancers) {
    if (!Array.isArray(dancers) || dancers.length !== DEFAULTS.smokeDancerCount) {
      return createDefaultDancers();
    }
    return dancers.map((d, idx) => {
      const id = d && Number.isInteger(d.id) ? d.id : idx + 1;
      const score = clampNumber(d && d.score, 0, DEFAULTS.targetSmokeScore, 0);
      return {
        id,
        name: sanitizeName(d && d.name, `Dancer ${id}`),
        score: Math.round(score)
      };
    });
  }

  function sanitizeHistory(history) {
    if (!Array.isArray(history)) return [];
    return history
      .filter((entry) => entry && typeof entry === 'object' && typeof entry.title === 'string')
      .slice(0, DEFAULTS.maxHistoryEntries)
      .map((entry) => ({
        id: String(entry.id || Date.now()),
        mode: VALID_MODES.includes(entry.mode) ? entry.mode : 'solo',
        title: String(entry.title).slice(0, 64),
        detail: String(entry.detail || '').slice(0, 96),
        durationSec: Math.max(0, Math.round(Number(entry.durationSec) || 0)),
        timestamp: Number(entry.timestamp) || Date.now()
      }));
  }

  function createInitialState(saved = null) {
    const src = saved && typeof saved === 'object' ? saved : {};
    // Always land on Zilla I (index 0) when opening the app
    const epIndex = DEFAULTS.epIndex;
    const mode = pickAllowed(src.mode, VALID_MODES, DEFAULTS.mode);
    const roundDuration = Math.round(
      clampNumber(
        src.roundDuration,
        DEFAULTS.minRoundDuration,
        DEFAULTS.maxRoundDuration,
        DEFAULTS.roundDuration
      )
    );
    const countInDuration = pickAllowed(
      Number(src.countInDuration),
      COUNTIN_PRESETS,
      DEFAULTS.countInDuration
    );
    const restDuration = pickAllowed(Number(src.restDuration), REST_PRESETS, DEFAULTS.restDuration);
    const swapDuration = pickAllowed(Number(src.swapDuration), SWAP_PRESETS, DEFAULTS.swapDuration);
    const roundsPerDancer = pickAllowed(
      Number(src.roundsPerDancer),
      BATTLE_ROUNDS_PRESETS,
      DEFAULTS.roundsPerDancer
    );
    const validBreakIds = (BUILT_IN_BREAKS || []).map((b) => b.id);
    const defaultBreakId = validBreakIds[0] || null;
    const activeBreakId =
      typeof src.activeBreakId === 'string' && validBreakIds.includes(src.activeBreakId)
        ? src.activeBreakId
        : defaultBreakId;
    const defaultTrack = (BUILT_IN_BREAKS || []).find((b) => b.id === activeBreakId);
    const fallbackBpm = defaultTrack ? defaultTrack.bpm : DEFAULTS.bpm;
    const bpm = Math.round(clampNumber(src.bpm, DEFAULTS.minBpm, DEFAULTS.maxBpm, fallbackBpm));
    const sfxVolume = clampNumber(src.sfxVolume, 0, 1, DEFAULTS.sfxVolume);
    const beatVolume = clampNumber(src.beatVolume, 0, 1, DEFAULTS.beatVolume);
    const smokeClockLeft = Math.round(
      clampNumber(src.smokeClockLeft, 0, DEFAULTS.smokeClockDuration, DEFAULTS.smokeClockDuration)
    );
    const lang = I18n
      ? typeof src.lang === 'string' && I18n.VALID_LANG_CODES.includes(src.lang)
        ? src.lang
        : I18n.detectBrowserLang()
      : 'en';

    return {
      // User preferences (persisted)
      epIndex,
      lang,
      mode,
      roundDuration,
      countInDuration,
      restDuration,
      swapDuration,
      roundsPerDancer,
      dancerAName: sanitizeName(src.dancerAName, DEFAULTS.dancerAName),
      dancerBName: sanitizeName(src.dancerBName, DEFAULTS.dancerBName),
      muted: Boolean(src.muted),
      sfxVolume,
      beatVolume,
      bpm,
      activeBreakId,
      autoSwitchBreak: Boolean(src.autoSwitchBreak),
      syncBreakWithTimer: Boolean(src.syncBreakWithTimer),
      smokeDancers: sanitizeDancers(src.smokeDancers),
      smokeClockLeft,
      smokeBattlesDecided: Math.max(0, Math.round(Number(src.smokeBattlesDecided) || 0)),
      history: sanitizeHistory(src.history),

      // Ephemeral 7-to-Smoke undo stack
      smokeUndoStack: [],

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
      embedOpen: false,
      cypherDisplay: false,
      customSampleName: null
    };
  }

  function extractPersistableState(state) {
    return {
      lang: state.lang,
      mode: state.mode,
      roundDuration: state.roundDuration,
      countInDuration: state.countInDuration,
      restDuration: state.restDuration,
      swapDuration: state.swapDuration,
      roundsPerDancer: state.roundsPerDancer,
      dancerAName: state.dancerAName,
      dancerBName: state.dancerBName,
      muted: state.muted,
      sfxVolume: state.sfxVolume,
      beatVolume: state.beatVolume,
      bpm: state.bpm,
      activeBreakId: state.activeBreakId,
      autoSwitchBreak: Boolean(state.autoSwitchBreak),
      syncBreakWithTimer: Boolean(state.syncBreakWithTimer),
      smokeDancers: state.smokeDancers,
      smokeClockLeft: Math.ceil(state.smokeClockLeft),
      smokeBattlesDecided: state.smokeBattlesDecided,
      history: state.history
    };
  }

  function loadPersistedState(storage) {
    const store = storage || (typeof global.localStorage !== 'undefined' ? global.localStorage : null);
    if (!store) return null;
    try {
      const raw = store.getItem(STORAGE_KEY) || (LEGACY_STORAGE_KEY && store.getItem(LEGACY_STORAGE_KEY));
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

  function formatDurationSummary(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    if (s < 60) return `${s}s`;
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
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

    if (phase === 'ready' || phase === 'countin') {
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

  // ---------------------------------------------------------
  // 7-to-Smoke True Rotation Queue
  // queue[0] = Champion/Holder, queue[1] = Challenger, queue[2..7] = Waiting Line
  // ---------------------------------------------------------
  function snapshotSmokeQueue(state) {
    return {
      smokeDancers: state.smokeDancers.map((d) => ({ ...d })),
      smokeBattlesDecided: state.smokeBattlesDecided
    };
  }

  function pushSmokeUndo(state) {
    state.smokeUndoStack.push(snapshotSmokeQueue(state));
    if (state.smokeUndoStack.length > DEFAULTS.maxSmokeUndo) {
      state.smokeUndoStack.shift();
    }
  }

  function getSmokeChampion(state) {
    const exactWinner = state.smokeDancers.find((d) => d.score >= DEFAULTS.targetSmokeScore);
    if (exactWinner) return { winner: exactWinner, reason: '7pts', tied: false };
    return null;
  }

  function getSmokeLeader(state) {
    const sorted = [...state.smokeDancers].sort((a, b) => b.score - a.score);
    const top = sorted[0];
    if (!top || top.score === 0) return { leader: null, tied: false, leaders: [] };
    const leaders = sorted.filter((d) => d.score === top.score);
    return { leader: top, tied: leaders.length > 1, leaders };
  }

  /**
   * Resolves a 7-to-Smoke battle outcome:
   * - 'holder': queue[0] scores +1 and stays; queue[1] goes to back of queue.
   * - 'challenger': queue[1] scores +1 and takes slot 0; queue[0] goes to back of queue.
   * - 'tie': no points; both queue[0] and queue[1] go to back of queue.
   */
  function resolveSmokeBattle(state, outcome) {
    if (state.smokeDancers.length < 2) {
      return { updated: false, winner: null };
    }
    if (getSmokeChampion(state)) {
      return { updated: false, winner: getSmokeChampion(state).winner };
    }

    pushSmokeUndo(state);
    const [holder, challenger, ...rest] = state.smokeDancers;
    let scorer = null;

    if (outcome === 'holder') {
      holder.score = Math.min(DEFAULTS.targetSmokeScore, holder.score + 1);
      scorer = holder;
      state.smokeDancers = [holder, ...rest, challenger];
    } else if (outcome === 'challenger') {
      challenger.score = Math.min(DEFAULTS.targetSmokeScore, challenger.score + 1);
      scorer = challenger;
      state.smokeDancers = [challenger, ...rest, holder];
    } else if (outcome === 'tie') {
      state.smokeDancers = [...rest, holder, challenger];
    } else {
      state.smokeUndoStack.pop();
      return { updated: false, winner: null };
    }

    state.smokeBattlesDecided += 1;
    const winner = scorer && scorer.score >= DEFAULTS.targetSmokeScore ? scorer : null;
    return { updated: true, winner, scorer, outcome };
  }

  function undoSmokeDecision(state) {
    if (!state.smokeUndoStack || state.smokeUndoStack.length === 0) {
      return false;
    }
    const prev = state.smokeUndoStack.pop();
    state.smokeDancers = prev.smokeDancers;
    state.smokeBattlesDecided = prev.smokeBattlesDecided;
    return true;
  }

  function adjustSmokeScore(state, index, delta) {
    const dancer = state.smokeDancers[index];
    if (!dancer) return { updated: false, reachedWin: false };

    const nextScore = clampNumber(dancer.score + delta, 0, DEFAULTS.targetSmokeScore, dancer.score);
    if (nextScore === dancer.score) {
      return { updated: false, reachedWin: false };
    }

    pushSmokeUndo(state);
    const reachedWin = delta > 0 && nextScore === DEFAULTS.targetSmokeScore;
    dancer.score = nextScore;
    return { updated: true, reachedWin, dancer };
  }

  function renameSmokeDancer(state, index, rawName) {
    const dancer = state.smokeDancers[index];
    if (!dancer) return false;
    dancer.name = sanitizeName(rawName, `Dancer ${dancer.id || index + 1}`);
    return true;
  }

  function resetSmokeSession(state) {
    state.smokeDancers.forEach((d) => {
      d.score = 0;
    });
    state.smokeDancers.sort((a, b) => (a.id || 0) - (b.id || 0));
    state.smokeClockLeft = DEFAULTS.smokeClockDuration;
    state.smokeBattlesDecided = 0;
    state.smokeUndoStack = [];
  }

  // Backward-compatible alias
  function resetSmokeScores(state) {
    resetSmokeSession(state);
  }

  // ---------------------------------------------------------
  // Battle History Log
  // ---------------------------------------------------------
  function addHistoryEntry(state, entry) {
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: entry.mode || state.mode,
      title: String(entry.title || 'Cypher Session').slice(0, 64),
      detail: String(entry.detail || '').slice(0, 96),
      durationSec: Math.max(0, Math.round(Number(entry.durationSec) || 0)),
      timestamp: Number(entry.timestamp) || Date.now()
    };
    state.history.unshift(record);
    if (state.history.length > DEFAULTS.maxHistoryEntries) {
      state.history.length = DEFAULTS.maxHistoryEntries;
    }
    return record;
  }

  function clearHistory(state) {
    state.history = [];
  }

  function getHistoryStats(state) {
    const totalEntries = state.history.length;
    const totalDurationSec = state.history.reduce((sum, item) => sum + (item.durationSec || 0), 0);
    return { totalEntries, totalDurationSec };
  }

  /**
   * Cycles cleanly to the next built-in Teck-Zilla break loop,
   * never repeating the currently active break.
   */
  function pickNextBreakId(currentBreakId, breaks = BUILT_IN_BREAKS) {
    if (!Array.isArray(breaks) || breaks.length === 0) return null;
    if (breaks.length === 1) return breaks[0].id;
    const idx = breaks.findIndex((b) => b.id === currentBreakId);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % breaks.length;
    return breaks[nextIdx].id;
  }

  const State = {
    createDefaultDancers,
    createInitialState,
    extractPersistableState,
    loadPersistedState,
    savePersistedState,
    formatTime,
    formatDurationSummary,
    computeNextPhase,
    getSmokeChampion,
    getSmokeLeader,
    resolveSmokeBattle,
    undoSmokeDecision,
    adjustSmokeScore,
    renameSmokeDancer,
    resetSmokeSession,
    resetSmokeScores,
    addHistoryEntry,
    clearHistory,
    getHistoryStats,
    pickNextBreakId
  };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.State = State;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = State;
  }
})(typeof window !== 'undefined' ? window : globalThis);
