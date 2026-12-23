(function (global) {
  'use strict';

  const { State, AudioEngine, TimerEngine, UI, PWA } = global.BBoyZilla;

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      Boolean(target.isContentEditable)
    );
  }

  function initApp() {
    const saved = State.loadPersistedState();
    const state = State.createInitialState(saved);
    const ui = UI.createUI(document);
    const { els } = ui;

    const audio = AudioEngine.createAudioEngine({
      getMuted: () => state.muted,
      onStep: (step) => ui.renderBeatStep(step)
    });
    audio.setBpm(state.bpm);
    audio.setPattern(state.beatPattern);

    const timer = TimerEngine.createTimerEngine({
      state,
      audio,
      onUpdate: () => ui.renderTimer(state)
    });

    function persist() {
      State.savePersistedState(state);
    }

    const smokeHandlers = {
      onScore(idx, delta) {
        const result = State.adjustSmokeScore(state, idx, delta);
        if (!result.updated) return;
        if (delta > 0) {
          audio.playCountdownBeep(result.reachedWin);
        }
        persist();
        ui.renderSmokeBoard(state, smokeHandlers);
      },
      onRename(idx, value) {
        if (State.renameSmokeDancer(state, idx, value)) {
          persist();
          ui.renderSmokeBoard(state, smokeHandlers);
        }
      }
    };

    // EP theme selection
    els.epBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.epIndex = Number(btn.dataset.ep);
        persist();
        ui.applyEPTheme(state);
      });
    });

    // Bandcamp stream card & player toggles
    els.toggleStreamCardBtn.addEventListener('click', () => {
      state.streamCardOpen = !state.streamCardOpen;
      if (state.streamCardOpen) {
        state.embedOpen = true;
      }
      ui.renderStreamCard(state);
    });

    els.toggleEmbedBtn.addEventListener('click', () => {
      state.embedOpen = !state.embedOpen;
      ui.renderStreamCard(state);
    });

    // Mode tabs
    els.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        persist();
        ui.renderModeUI(state);
        timer.reset();
      });
    });

    // Round duration presets
    els.durBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.roundDuration = Number(btn.dataset.dur);
        persist();
        ui.renderSettingsPills(state);
        timer.syncDurationIfIdle('work', state.roundDuration);
      });
    });

    // Solo rest presets
    els.restBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.restDuration = Number(btn.dataset.rest);
        persist();
        ui.renderSettingsPills(state);
        timer.syncDurationIfIdle('rest', state.restDuration);
      });
    });

    // 1v1 swap presets
    els.swapBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.swapDuration = Number(btn.dataset.swap);
        persist();
        ui.renderSettingsPills(state);
        timer.syncDurationIfIdle('swap', state.swapDuration);
      });
    });

    // 1v1 rounds per dancer presets
    els.roundsBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.roundsPerDancer = Number(btn.dataset.rounds);
        persist();
        ui.renderSettingsPills(state);
        ui.renderTimer(state);
      });
    });

    // Primary timer controls
    els.startPauseBtn.addEventListener('click', () => timer.toggle());
    els.resetBtn.addEventListener('click', () => timer.reset());
    els.skipBtn.addEventListener('click', () => timer.skip());

    // Audio SFX mute toggle
    function toggleMute() {
      state.muted = !state.muted;
      persist();
      ui.renderAudioControls(state, audio.isBeatPlaying());
    }
    els.muteBtn.addEventListener('click', toggleMute);

    // 7-to-Smoke reset scores
    els.resetScoresBtn.addEventListener('click', () => {
      State.resetSmokeScores(state);
      persist();
      ui.renderSmokeBoard(state, smokeHandlers);
    });

    // Breakbeat drum machine controls
    function toggleBeat() {
      const playing = audio.toggleBeat();
      ui.renderAudioControls(state, playing);
    }
    els.beatToggleBtn.addEventListener('click', toggleBeat);

    els.bpmSlider.addEventListener('input', (e) => {
      state.bpm = Number(e.target.value);
      audio.setBpm(state.bpm);
      ui.renderSettingsPills(state);
    });
    els.bpmSlider.addEventListener('change', persist);

    els.beatPatternBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.beatPattern = btn.dataset.pattern;
        audio.setPattern(state.beatPattern);
        persist();
        ui.renderSettingsPills(state);
      });
    });

    // Keyboard shortcuts (ignore modifiers & editable inputs)
    global.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        timer.toggle();
      } else if (e.key.toLowerCase() === 'r') {
        timer.reset();
      } else if (e.key.toLowerCase() === 'n') {
        timer.skip();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'b') {
        toggleBeat();
      }
    });

    // PWA install prompt, Service Worker registration, and online/offline sync
    if (PWA && typeof PWA.initPWA === 'function') {
      PWA.initPWA({
        installBtn: els.installAppBtn,
        offlineBadge: els.offlineBadge,
        onConnectivityChange: () => {
          ui.invalidateEmbed();
          ui.renderStreamCard(state);
        }
      });
    }

    // Initial render
    ui.applyEPTheme(state);
    ui.renderStreamCard(state);
    ui.renderModeUI(state);
    ui.renderSettingsPills(state);
    ui.renderSmokeBoard(state, smokeHandlers);
    ui.renderAudioControls(state, audio.isBeatPlaying());
    ui.renderTimer(state);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
