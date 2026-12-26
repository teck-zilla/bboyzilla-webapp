(function (global) {
  'use strict';

  const { Config, I18n, State, AudioEngine, TimerEngine, UI, PWA } = global.BBoyZilla;
  const { EPS, BEAT_PATTERNS, BUILT_IN_BREAKS, DEFAULTS } = Config;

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
    audio.setSfxVolume(state.sfxVolume);
    audio.setBeatVolume(state.beatVolume);

    function persist() {
      State.savePersistedState(state);
    }

    function logHistory(entry) {
      State.addHistoryEntry(state, entry);
      persist();
      ui.renderHistory(state);
    }

    const timer = TimerEngine.createTimerEngine({
      state,
      audio,
      onUpdate: () => ui.renderTimer(state),
      onWorkRoundComplete(info) {
        if (info.mode === 'solo') {
          const ep = EPS[state.epIndex] || EPS[0];
          logHistory({
            mode: 'solo',
            title: `Solo Lab — Round ${info.round}`,
            detail: `${ep.short} vibe • ${info.durationSec}s work`,
            durationSec: info.durationSec
          });
        }
      },
      onBattleComplete(info) {
        logHistory({
          mode: '1v1',
          title: `${info.dancerAName} vs ${info.dancerBName}`,
          detail: `1v1 Battle • ${info.roundsPerDancer} ${
            info.roundsPerDancer === 1 ? 'rd' : 'rds'
          } each`,
          durationSec: info.totalDurationSec
        });
      },
      onSmokeClockEnd() {
        const { leader, tied, leaders } = State.getSmokeLeader(state);
        const detail = !leader
          ? '25:00 time up • No points scored'
          : tied
          ? `25:00 tie: ${leaders.map((d) => d.name).join(' / ')} (${leader.score} pts)`
          : `25:00 winner: ${leader.name} (${leader.score} pts)`;
        logHistory({
          mode: '7tosmoke',
          title: '7-to-Smoke — 25:00 Complete',
          detail,
          durationSec: DEFAULTS.smokeClockDuration
        });
        ui.renderSmokeBoard(state, smokeHandlers);
      }
    });

    const smokeHandlers = {
      onScore(idx, delta) {
        const result = State.adjustSmokeScore(state, idx, delta);
        if (!result.updated) return;
        if (delta > 0) {
          audio.playCountdownBeep(result.reachedWin);
        }
        if (result.reachedWin && result.dancer) {
          logHistory({
            mode: '7tosmoke',
            title: `👑 ${result.dancer.name} — 7-to-Smoke Champion`,
            detail: `Reached 7 pts after ${state.smokeBattlesDecided} battles`,
            durationSec: Math.max(0, DEFAULTS.smokeClockDuration - Math.round(state.smokeClockLeft))
          });
        }
        persist();
        ui.renderSmokeBoard(state, smokeHandlers);
      },
      onRename(idx, value) {
        if (State.renameSmokeDancer(state, idx, value)) {
          persist();
          ui.renderSmokeBoard(state, smokeHandlers);
          ui.renderTimer(state);
        }
      }
    };

    function handleSmokeDecision(outcome) {
      const res = State.resolveSmokeBattle(state, outcome);
      if (!res.updated) return;

      if (outcome === 'tie') {
        audio.playCountdownBeep(false);
      } else {
        audio.playCountdownBeep(Boolean(res.winner));
      }

      if (res.winner) {
        timer.pause();
        logHistory({
          mode: '7tosmoke',
          title: `👑 ${res.winner.name} — 7-to-Smoke Champion`,
          detail: `7 pts in ${state.smokeBattlesDecided} battles`,
          durationSec: Math.max(0, DEFAULTS.smokeClockDuration - Math.round(state.smokeClockLeft))
        });
      }

      persist();
      ui.renderSmokeBoard(state, smokeHandlers);
      ui.renderTimer(state);
    }

    // Language toggle (EN / FR / ES)
    function setLanguage(langCode) {
      state.lang = I18n ? I18n.normalizeLang(langCode) : 'en';
      persist();
      ui.renderLanguage(state);
      ui.applyEPTheme(state);
      ui.renderStreamCard(state);
      ui.renderModeUI(state);
      ui.renderSettingsPills(state);
      ui.renderSmokeBoard(state, smokeHandlers);
      ui.renderHistory(state);
      ui.renderAudioControls(state, audio.isBeatPlaying());
      ui.renderTimer(state);
    }

    els.langBtns.forEach((btn) => {
      btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
    });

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

    // Round duration presets + custom duration
    function setRoundDuration(seconds) {
      const clamped = Math.round(
        Math.min(
          DEFAULTS.maxRoundDuration,
          Math.max(DEFAULTS.minRoundDuration, Number(seconds) || DEFAULTS.roundDuration)
        )
      );
      state.roundDuration = clamped;
      persist();
      ui.renderSettingsPills(state);
      timer.syncDurationIfIdle('work', state.roundDuration);
    }

    els.durBtns.forEach((btn) => {
      btn.addEventListener('click', () => setRoundDuration(Number(btn.dataset.dur)));
    });

    function applyCustomDuration() {
      if (!els.customDurInput) return;
      const val = Number(els.customDurInput.value);
      if (!Number.isFinite(val) || val < DEFAULTS.minRoundDuration) return;
      setRoundDuration(val);
    }

    if (els.applyCustomDurBtn) {
      els.applyCustomDurBtn.addEventListener('click', applyCustomDuration);
    }
    if (els.customDurInput) {
      els.customDurInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyCustomDuration();
          els.customDurInput.blur();
        }
      });
    }

    // Editable 1v1 dancer names
    if (els.dancerAInput) {
      els.dancerAInput.addEventListener('change', (e) => {
        const val = e.target.value.trim().slice(0, 24);
        state.dancerAName = val || DEFAULTS.dancerAName;
        persist();
        ui.renderSettingsPills(state);
        ui.renderTimer(state);
      });
    }
    if (els.dancerBInput) {
      els.dancerBInput.addEventListener('change', (e) => {
        const val = e.target.value.trim().slice(0, 24);
        state.dancerBName = val || DEFAULTS.dancerBName;
        persist();
        ui.renderSettingsPills(state);
        ui.renderTimer(state);
      });
    }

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

    // 7-to-Smoke rotation queue controls (side panel + big-screen stage buttons)
    [els.smokeHolderWinBtn, els.displayHolderWinBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', () => handleSmokeDecision('holder'));
    });
    [els.smokeTieBtn, els.displayTieBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', () => handleSmokeDecision('tie'));
    });
    [els.smokeChallengerWinBtn, els.displayChallengerWinBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', () => handleSmokeDecision('challenger'));
    });

    if (els.undoSmokeBtn) {
      els.undoSmokeBtn.addEventListener('click', () => {
        if (State.undoSmokeDecision(state)) {
          persist();
          ui.renderSmokeBoard(state, smokeHandlers);
          ui.renderTimer(state);
        }
      });
    }

    if (els.resetSmokeClockBtn) {
      els.resetSmokeClockBtn.addEventListener('click', () => {
        timer.resetSmokeClock();
        persist();
        ui.renderSmokeBoard(state, smokeHandlers);
      });
    }

    els.resetScoresBtn.addEventListener('click', () => {
      State.resetSmokeSession(state);
      persist();
      ui.renderSmokeBoard(state, smokeHandlers);
      ui.renderTimer(state);
    });

    // Audio SFX mute toggle
    function toggleMute() {
      state.muted = !state.muted;
      persist();
      ui.renderAudioControls(state, audio.isBeatPlaying());
    }
    els.muteBtn.addEventListener('click', toggleMute);

    // Breakbeat drum machine + Built-In Teck-Zilla Breaks + Mixer + Tap Tempo + Sample Deck
    function syncSampleRateDisplay(rate) {
      if (els.sampleRateSlider) {
        const clampedPct = Math.round(Math.min(115, Math.max(85, rate * 100)));
        els.sampleRateSlider.value = String(clampedPct);
      }
      if (els.sampleRateValue) {
        els.sampleRateValue.textContent = `${rate.toFixed(2)}x`;
      }
    }

    async function selectBuiltInBreak(breakId, autoPlay = true) {
      const track = (BUILT_IN_BREAKS || []).find((b) => b.id === breakId);
      if (!track) return;

      // Unlock Web Audio & iOS Media Playback channel synchronously inside the tap gesture before any await
      audio.unlock();

      state.activeBreakId = track.id;
      state.customSampleName = `${track.label} (${track.bpm} BPM)`;
      state.bpm = track.bpm;
      persist();
      ui.renderSettingsPills(state);
      ui.renderAudioControls(state, audio.isBeatPlaying());
      if (els.audioSourceLabel) {
        els.audioSourceLabel.textContent = I18n
          ? I18n.t(state.lang, 'audio.loading', { name: track.label })
          : `Loading ${track.label}...`;
      }

      try {
        const loaded = await audio.loadSampleFromUrl(track.src, track.label, track.bpm, track.bars);
        if (loaded.stale) return;
        state.bpm = loaded.bpm;
        syncSampleRateDisplay(loaded.playbackRate);
        if (autoPlay && !audio.isBeatPlaying()) {
          audio.startBeat();
        }
        persist();
        ui.renderSettingsPills(state);
        ui.renderAudioControls(state, audio.isBeatPlaying());
      } catch (err) {
        audio.stopBeat();
        ui.renderAudioControls(state, false);
        if (els.audioSourceLabel) {
          const reason = err && err.message ? ` (${err.message})` : '';
          els.audioSourceLabel.textContent = I18n
            ? I18n.t(state.lang, 'audio.loadError', { name: track.label, reason })
            : `Could not load ${track.label}${reason}`;
        }
      }
    }

    async function toggleBeat() {
      audio.unlock();
      if (!audio.isBeatPlaying() && state.activeBreakId && !audio.hasCustomSample()) {
        await selectBuiltInBreak(state.activeBreakId, true);
        return;
      }
      const playing = audio.toggleBeat();
      ui.renderAudioControls(state, playing);
    }

    els.beatToggleBtn.addEventListener('click', () => {
      toggleBeat();
    });
    if (els.displayBeatBtn) {
      els.displayBeatBtn.addEventListener('click', () => {
        toggleBeat();
      });
    }

    els.builtinBreakBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectBuiltInBreak(btn.dataset.break, true);
      });
    });

    els.bpmSlider.addEventListener('input', (e) => {
      state.bpm = Number(e.target.value);
      const res = audio.setBpm(state.bpm);
      if (audio.hasCustomSample() && audio.getSampleNativeBpm()) {
        syncSampleRateDisplay(res.playbackRate);
      }
      ui.renderSettingsPills(state);
    });
    els.bpmSlider.addEventListener('change', persist);

    if (els.tapTempoBtn) {
      els.tapTempoBtn.addEventListener('click', () => {
        const res = audio.recordTap();
        if (res && res.bpm !== null) {
          state.bpm = res.bpm;
          if (audio.hasCustomSample() && audio.getSampleNativeBpm()) {
            syncSampleRateDisplay(res.playbackRate);
          }
          ui.renderSettingsPills(state);
          persist();
        }
      });
    }

    if (els.sfxVolSlider) {
      els.sfxVolSlider.addEventListener('input', (e) => {
        state.sfxVolume = Number(e.target.value) / 100;
        audio.setSfxVolume(state.sfxVolume);
        ui.renderSettingsPills(state);
      });
      els.sfxVolSlider.addEventListener('change', persist);
    }

    if (els.beatVolSlider) {
      els.beatVolSlider.addEventListener('input', (e) => {
        state.beatVolume = Number(e.target.value) / 100;
        audio.setBeatVolume(state.beatVolume);
        ui.renderSettingsPills(state);
      });
      els.beatVolSlider.addEventListener('change', persist);
    }

    function selectSynthPattern(patternKey, autoPlay = false) {
      state.beatPattern = patternKey;
      state.activeBreakId = null;
      audio.setPattern(state.beatPattern);
      if (audio.hasCustomSample() || state.customSampleName) {
        audio.clearCustomSample();
        state.customSampleName = null;
        syncSampleRateDisplay(1.0);
      }
      if (autoPlay && !audio.isBeatPlaying()) {
        audio.startBeat();
      }
      persist();
      ui.renderSettingsPills(state);
      ui.renderAudioControls(state, audio.isBeatPlaying());
    }

    els.beatPatternBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectSynthPattern(btn.dataset.pattern, false);
      });
    });

    // Cypher Display Beat Selector (dropdown + prev/next cycle buttons)
    const displayBeatChoices = [
      ...(BUILT_IN_BREAKS || []).map((b) => `break:${b.id}`),
      ...Object.keys(BEAT_PATTERNS || {}).map((k) => `synth:${k}`)
    ];

    function applyDisplayBeatSelection(value, autoPlay = true) {
      if (typeof value !== 'string') return;
      if (value.startsWith('break:')) {
        selectBuiltInBreak(value.slice(6), autoPlay);
      } else if (value.startsWith('synth:')) {
        selectSynthPattern(value.slice(6), autoPlay);
      }
    }

    function cycleDisplayBeat(direction) {
      if (displayBeatChoices.length === 0) return;
      const currentVal = state.activeBreakId
        ? `break:${state.activeBreakId}`
        : `synth:${state.beatPattern}`;
      const currentIdx = displayBeatChoices.indexOf(currentVal);
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + direction + displayBeatChoices.length) % displayBeatChoices.length;
      applyDisplayBeatSelection(displayBeatChoices[nextIdx], true);
    }

    if (els.displayBeatSelect) {
      els.displayBeatSelect.addEventListener('change', (e) => {
        applyDisplayBeatSelection(e.target.value, true);
        e.target.blur();
      });
    }
    if (els.displayPrevBeatBtn) {
      els.displayPrevBeatBtn.addEventListener('click', () => cycleDisplayBeat(-1));
    }
    if (els.displayNextBeatBtn) {
      els.displayNextBeatBtn.addEventListener('click', () => cycleDisplayBeat(1));
    }

    if (els.loadSampleBtn && els.sampleFileInput) {
      els.loadSampleBtn.addEventListener('click', () => els.sampleFileInput.click());
      els.sampleFileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const buf = await file.arrayBuffer();
          const loaded = await audio.loadSampleFromArrayBuffer(buf, file.name);
          if (loaded.stale) return;
          state.activeBreakId = null;
          state.customSampleName = loaded.name;
          syncSampleRateDisplay(1.0);
          if (!audio.isBeatPlaying()) {
            audio.startBeat();
          }
          persist();
          ui.renderSettingsPills(state);
          ui.renderAudioControls(state, audio.isBeatPlaying());
        } catch (_) {
          if (els.audioSourceLabel) {
            els.audioSourceLabel.textContent = I18n
              ? I18n.t(state.lang, 'audio.unsupportedFile')
              : 'Unsupported audio file — try MP3/WAV/OGG';
          }
        } finally {
          e.target.value = '';
        }
      });
    }

    if (els.clearSampleBtn) {
      els.clearSampleBtn.addEventListener('click', () => {
        audio.clearCustomSample();
        state.activeBreakId = null;
        state.customSampleName = null;
        syncSampleRateDisplay(1.0);
        persist();
        ui.renderSettingsPills(state);
        ui.renderAudioControls(state, audio.isBeatPlaying());
      });
    }

    if (els.sampleRateSlider) {
      els.sampleRateSlider.addEventListener('input', (e) => {
        const rate = Number(e.target.value) / 100;
        const res = audio.setSamplePlaybackRate(rate);
        if (els.sampleRateValue) {
          els.sampleRateValue.textContent = `${res.playbackRate.toFixed(2)}x`;
        }
        if (audio.getSampleNativeBpm()) {
          state.bpm = res.bpm;
          ui.renderSettingsPills(state);
        }
      });
      els.sampleRateSlider.addEventListener('change', persist);
    }

    // Big-Screen / Projector "Cypher Display" Mode
    function setCypherDisplay(enabled) {
      state.cypherDisplay = Boolean(enabled);
      ui.renderCypherDisplay(state);

      if (state.cypherDisplay) {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }

    if (els.cypherDisplayBtn) {
      els.cypherDisplayBtn.addEventListener('click', () => setCypherDisplay(!state.cypherDisplay));
    }
    if (els.exitCypherDisplayBtn) {
      els.exitCypherDisplayBtn.addEventListener('click', () => setCypherDisplay(false));
    }
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && state.cypherDisplay) {
        state.cypherDisplay = false;
        ui.renderCypherDisplay(state);
      }
    });

    // Battle History Log Export & Clear
    if (els.clearHistoryBtn) {
      els.clearHistoryBtn.addEventListener('click', () => {
        State.clearHistory(state);
        persist();
        ui.renderHistory(state);
      });
    }

    if (els.exportHistoryBtn) {
      els.exportHistoryBtn.addEventListener('click', () => {
        const payload = JSON.stringify(
          {
            app: 'B-Boy Zilla Cypher & Battle Timer',
            exportedAt: new Date().toISOString(),
            stats: State.getHistoryStats(state),
            history: state.history
          },
          null,
          2
        );
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bboy-zilla-history-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });
    }

    // Keyboard shortcuts (ignore modifiers & editable inputs)
    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.cypherDisplay) {
        setCypherDisplay(false);
        return;
      }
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
      } else if (e.key.toLowerCase() === 'f') {
        setCypherDisplay(!state.cypherDisplay);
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

    // Unlock mobile Web Audio + iOS media channel on first user interaction anywhere
    const handleFirstGesture = () => {
      audio.unlock();
      global.removeEventListener('touchstart', handleFirstGesture);
      global.removeEventListener('pointerdown', handleFirstGesture);
      global.removeEventListener('click', handleFirstGesture);
    };
    global.addEventListener('touchstart', handleFirstGesture, { passive: true });
    global.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    global.addEventListener('click', handleFirstGesture, { passive: true });

    // Restore saved built-in break display name on boot
    if (state.activeBreakId) {
      const savedBreak = (BUILT_IN_BREAKS || []).find((b) => b.id === state.activeBreakId);
      if (savedBreak) {
        state.customSampleName = `${savedBreak.label} (${savedBreak.bpm} BPM)`;
      }
    }

    // Initial render
    ui.renderLanguage(state);
    ui.applyEPTheme(state);
    ui.renderStreamCard(state);
    ui.renderModeUI(state);
    ui.renderSettingsPills(state);
    ui.renderSmokeBoard(state, smokeHandlers);
    ui.renderHistory(state);
    ui.renderAudioControls(state, audio.isBeatPlaying());
    ui.renderCypherDisplay(state);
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
