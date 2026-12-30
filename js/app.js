(function (global) {
  'use strict';

  const { Config, I18n, State, AudioEngine, TimerEngine, UI, PWA } = global.BBoyZilla;
  const { EPS, BUILT_IN_BREAKS, DEFAULTS, FEEDBACK } = Config;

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
    audio.setSfxVolume(state.sfxVolume);
    audio.setBeatVolume(state.beatVolume);

    let isLoadingBreak = false;
    let loadingBreakId = null;
    let helpModalOpen = false;
    let feedbackModalOpen = false;
    let feedbackCategory = 'general';
    let isSubmittingFeedback = false;

    function t(key, vars) {
      return I18n ? I18n.t(state.lang, key, vars) : key;
    }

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
      onWorkRoundStart(info) {
        if (info && info.isFirstRound) {
          if (state.syncBreakWithTimer && !audio.isBeatPlaying() && !isLoadingBreak) {
            toggleBeat();
          }
          return;
        }
        if (state.autoSwitchBreak && audio.isBeatPlaying()) {
          const nextId = State.pickNextBreakId(state.activeBreakId, BUILT_IN_BREAKS);
          if (nextId) {
            selectBuiltInBreak(nextId, true);
          }
        }
      },
      onStateStop() {
        persist();
        if (state.syncBreakWithTimer && audio.isBeatPlaying()) {
          audio.stopBeat();
          ui.renderAudioControls(state, false, isLoadingBreak);
        }
      },
      onPeriodicPersist: persist,
      onWorkRoundComplete(info) {
        if (info.mode === 'solo') {
          const ep = EPS[state.epIndex] || EPS[0];
          logHistory({
            mode: 'solo',
            title: t('history.soloTitle', { round: info.round }),
            detail: t('history.soloDetail', { ep: ep.short, sec: info.durationSec }),
            durationSec: info.durationSec
          });
        }
      },
      onBattleComplete(info) {
        const unit =
          info.roundsPerDancer === 1 ? t('timer.roundSingular') : t('timer.roundPlural');
        logHistory({
          mode: '1v1',
          title: `${info.dancerAName} vs ${info.dancerBName}`,
          detail: t('history.battleDetail', { count: info.roundsPerDancer, unit }),
          durationSec: info.totalDurationSec
        });
      },
      onSmokeClockEnd() {
        const { leader, tied, leaders } = State.getSmokeLeader(state);
        const detail = !leader
          ? t('history.smokeTimeUpNone')
          : tied
          ? t('history.smokeTimeUpTie', {
              names: leaders.map((d) => d.name).join(' / '),
              score: leader.score
            })
          : t('history.smokeTimeUpWinner', {
              name: leader.name,
              score: leader.score
            });
        logHistory({
          mode: '7tosmoke',
          title: t('history.smokeDoneTitle'),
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
          const unit =
            state.smokeBattlesDecided === 1
              ? t('smoke.battleSingular')
              : t('smoke.battlePlural');
          logHistory({
            mode: '7tosmoke',
            title: t('history.smokeChampTitle', { name: result.dancer.name }),
            detail: t('history.smokeChampDetail', {
              count: state.smokeBattlesDecided,
              unit
            }),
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
        const unit =
          state.smokeBattlesDecided === 1
            ? t('smoke.battleSingular')
            : t('smoke.battlePlural');
        logHistory({
          mode: '7tosmoke',
          title: t('history.smokeChampTitle', { name: res.winner.name }),
          detail: t('history.smokeChampDetail', {
            count: state.smokeBattlesDecided,
            unit
          }),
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
      ui.renderAudioControls(state, audio.isBeatPlaying(), isLoadingBreak);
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
      const raw = els.customDurInput.value.trim();
      if (!raw) return;
      const val = Number(raw);
      if (!Number.isFinite(val)) return;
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

    // Count-in presets (Off / 3s / 5s)
    els.countInBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.countInDuration = Number(btn.dataset.countin);
        persist();
        ui.renderSettingsPills(state);
      });
    });

    // Editable 1v1 dancer names
    if (els.dancerAInput) {
      els.dancerAInput.addEventListener('change', (e) => {
        const val = e.target.value.trim().slice(0, 24);
        state.dancerAName = val || DEFAULTS.dancerAName;
        persist();
        ui.renderSettingsPills(state);
        ui.renderTimer(state);
      });
      els.dancerAInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.target.blur();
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
      els.dancerBInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.target.blur();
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
      const hasProgress =
        state.smokeBattlesDecided > 0 ||
        state.smokeClockLeft < DEFAULTS.smokeClockDuration - 1 ||
        state.smokeDancers.some((d) => d.score > 0);
      if (hasProgress && typeof global.confirm === 'function' && !global.confirm(t('confirm.resetSmoke'))) {
        return;
      }
      State.resetSmokeSession(state);
      persist();
      ui.renderSmokeBoard(state, smokeHandlers);
      ui.renderTimer(state);
    });

    // Audio SFX mute toggle
    function toggleMute() {
      state.muted = !state.muted;
      persist();
      ui.renderAudioControls(state, audio.isBeatPlaying(), isLoadingBreak);
    }
    els.muteBtn.addEventListener('click', toggleMute);

    // Break Deck Mixer + Built-In Teck-Zilla Breaks + Mixer + Tap Tempo
    function syncSampleRateDisplay(rate) {
      if (els.sampleRateSlider) {
        const clampedPct = Math.round(Math.min(115, Math.max(85, rate * 100)));
        els.sampleRateSlider.value = String(clampedPct);
      }
      if (els.sampleRateValue) {
        els.sampleRateValue.textContent = `${rate.toFixed(2)}x`;
      }
    }

    async function selectBuiltInBreak(breakId, autoPlay = true, opts = {}) {
      const track = (BUILT_IN_BREAKS || []).find((b) => b.id === breakId);
      if (!track) return;
      if (isLoadingBreak && loadingBreakId === breakId) return;

      // Unlock Web Audio & iOS Media Playback channel synchronously inside the tap gesture before any await
      audio.unlock();

      const preserveTempo = Boolean(opts && opts.preserveTempo);
      isLoadingBreak = true;
      loadingBreakId = breakId;

      state.activeBreakId = track.id;
      state.customSampleName = `${track.label} (${track.bpm} BPM)`;
      if (!preserveTempo) {
        state.bpm = track.bpm;
      }
      persist();
      ui.renderSettingsPills(state);
      ui.renderAudioControls(state, audio.isBeatPlaying(), true);
      if (els.audioSourceLabel) {
        els.audioSourceLabel.textContent = t('audio.loading', { name: track.label });
      }

      try {
        const loaded = await audio.loadSampleFromUrl(
          track.src,
          track.label,
          track.bpm,
          track.bars,
          { preserveTempo }
        );
        if (loaded.stale) return;
        state.bpm = loaded.bpm;
        syncSampleRateDisplay(loaded.playbackRate);
        if (autoPlay && !audio.isBeatPlaying()) {
          audio.startBeat();
        }
        persist();
        ui.renderSettingsPills(state);
        if (loadingBreakId === breakId) {
          isLoadingBreak = false;
          loadingBreakId = null;
        }
        ui.renderAudioControls(state, audio.isBeatPlaying(), isLoadingBreak);
      } catch (err) {
        if (loadingBreakId === breakId) {
          isLoadingBreak = false;
          loadingBreakId = null;
        }
        audio.stopBeat();
        ui.renderAudioControls(state, false, isLoadingBreak);
        if (els.audioSourceLabel) {
          const reason = err && err.message ? ` (${err.message})` : '';
          els.audioSourceLabel.textContent = t('audio.loadError', { name: track.label, reason });
        }
      }
    }

    async function toggleBeat() {
      if (isLoadingBreak) return;
      audio.unlock();
      if (!audio.isBeatPlaying() && state.activeBreakId && !audio.hasCustomSample()) {
        await selectBuiltInBreak(state.activeBreakId, true, { preserveTempo: true });
        return;
      }
      const playing = audio.toggleBeat();
      ui.renderAudioControls(state, playing, isLoadingBreak);
    }

    els.beatToggleBtn.addEventListener('click', () => {
      toggleBeat();
    });
    if (els.displayBeatBtn) {
      els.displayBeatBtn.addEventListener('click', () => {
        toggleBeat();
      });
    }

    // Build data-driven Break Deck Mixer preset buttons + Cypher Display dropdown from Config.BUILT_IN_BREAKS
    ui.renderBreakCatalog(state, (breakId) => {
      selectBuiltInBreak(breakId, true);
    });

    if (els.syncBreakWithTimerBtn) {
      els.syncBreakWithTimerBtn.addEventListener('click', () => {
        state.syncBreakWithTimer = !state.syncBreakWithTimer;
        persist();
        ui.renderSettingsPills(state);
      });
    }

    if (els.autoSwitchBreakBtn) {
      els.autoSwitchBreakBtn.addEventListener('click', () => {
        state.autoSwitchBreak = !state.autoSwitchBreak;
        persist();
        ui.renderSettingsPills(state);
      });
    }

    els.bpmSlider.addEventListener('input', (e) => {
      state.bpm = Number(e.target.value);
      const res = audio.setBpm(state.bpm);
      if (audio.getSampleNativeBpm()) {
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
          if (audio.getSampleNativeBpm()) {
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

    // Break Deck & Cypher Display Beat Switcher (dropdown + prev/next cycle buttons)
    function cycleBreak(direction) {
      const tracks = BUILT_IN_BREAKS || [];
      if (tracks.length === 0) return;
      const currentIdx = tracks.findIndex((b) => b.id === state.activeBreakId);
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + direction + tracks.length) % tracks.length;
      const targetId = tracks[nextIdx].id;
      selectBuiltInBreak(targetId, true);
      const activeBtn = Array.from(els.builtinBreakBtns || []).find(
        (b) => b.dataset.break === targetId
      );
      if (activeBtn && els.builtInBreaksGrid) {
        const grid = els.builtInBreaksGrid;
        const gridRect = grid.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        if (btnRect.top < gridRect.top) {
          grid.scrollTop -= gridRect.top - btnRect.top;
        } else if (btnRect.bottom > gridRect.bottom) {
          grid.scrollTop += btnRect.bottom - gridRect.bottom;
        }
      }
    }

    if (els.displayBeatSelect) {
      els.displayBeatSelect.addEventListener('change', (e) => {
        selectBuiltInBreak(e.target.value, true);
        e.target.blur();
      });
    }
    if (els.displayPrevBeatBtn) {
      els.displayPrevBeatBtn.addEventListener('click', () => cycleBreak(-1));
    }
    if (els.displayNextBeatBtn) {
      els.displayNextBeatBtn.addEventListener('click', () => cycleBreak(1));
    }
    if (els.breakPrevBtn) {
      els.breakPrevBtn.addEventListener('click', () => cycleBreak(-1));
    }
    if (els.breakNextBtn) {
      els.breakNextBtn.addEventListener('click', () => cycleBreak(1));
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

    // Click-Only Mode Instructions Modal
    function setHelpTab(tabId) {
      const valid = ['solo', '1v1', '7tosmoke', 'deck'];
      const active = valid.includes(tabId) ? tabId : 'solo';
      if (els.helpTabBtns) {
        els.helpTabBtns.forEach((btn) => {
          const isMatch = btn.dataset.helpTab === active;
          btn.dataset.active = String(isMatch);
          btn.setAttribute('aria-selected', String(isMatch));
        });
      }
      if (els.helpPanels) {
        els.helpPanels.forEach((panel) => {
          panel.classList.toggle('hidden', panel.dataset.helpPanel !== active);
        });
      }
    }

    function syncBodyModalLock() {
      document.body.classList.toggle('modal-open', Boolean(helpModalOpen || feedbackModalOpen));
    }

    function setHelpModalOpen(open, initialTab) {
      helpModalOpen = Boolean(open);
      if (!els.helpModal) return;
      if (helpModalOpen && initialTab) {
        setHelpTab(initialTab);
      }
      els.helpModal.classList.toggle('hidden', !helpModalOpen);
      els.helpModal.classList.toggle('flex', helpModalOpen);
      syncBodyModalLock();
      if (helpModalOpen && els.closeHelpModalBtn) {
        els.closeHelpModalBtn.focus();
      } else if (!helpModalOpen && els.helpBtn) {
        els.helpBtn.focus();
      }
    }

    if (els.helpBtn) {
      els.helpBtn.addEventListener('click', () => setHelpModalOpen(true, state.mode));
    }
    if (els.closeHelpModalBtn) {
      els.closeHelpModalBtn.addEventListener('click', () => setHelpModalOpen(false));
    }
    if (els.helpModalBackdrop) {
      els.helpModalBackdrop.addEventListener('click', () => setHelpModalOpen(false));
    }
    if (els.helpTabBtns) {
      els.helpTabBtns.forEach((btn) => {
        btn.addEventListener('click', () => setHelpTab(btn.dataset.helpTab));
      });
    }

    // Trial Feedback Modal (Formspree)
    const feedbackConfig = FEEDBACK || { enabled: false, endpoint: '' };

    function renderFeedbackCategory() {
      if (!els.feedbackCatBtns) return;
      els.feedbackCatBtns.forEach((btn) => {
        const active = btn.dataset.feedbackCat === feedbackCategory;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function setFeedbackStatus(type, message) {
      if (!els.feedbackStatus) return;
      if (!message) {
        els.feedbackStatus.textContent = '';
        els.feedbackStatus.classList.add('hidden');
        return;
      }
      els.feedbackStatus.textContent = message;
      els.feedbackStatus.className = `rounded-xl px-3 py-2 text-xs font-mono-timer border ${
        type === 'success'
          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
          : type === 'warn'
          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
          : 'bg-red-500/15 border-red-400/50 text-red-200'
      }`;
    }

    function setFeedbackModalOpen(open) {
      feedbackModalOpen = Boolean(open);
      if (!els.feedbackModal) return;
      els.feedbackModal.classList.toggle('hidden', !feedbackModalOpen);
      els.feedbackModal.classList.toggle('flex', feedbackModalOpen);
      syncBodyModalLock();
      if (feedbackModalOpen) {
        setFeedbackStatus(null, '');
        renderFeedbackCategory();
        if (els.feedbackMessageInput) els.feedbackMessageInput.focus();
      } else if (els.feedbackBtn) {
        els.feedbackBtn.focus();
      }
    }

    if (els.feedbackBtn) {
      if (!feedbackConfig.enabled) {
        els.feedbackBtn.classList.add('hidden');
      } else {
        els.feedbackBtn.addEventListener('click', () => setFeedbackModalOpen(true));
      }
    }
    if (els.closeFeedbackModalBtn) {
      els.closeFeedbackModalBtn.addEventListener('click', () => setFeedbackModalOpen(false));
    }
    if (els.feedbackModalBackdrop) {
      els.feedbackModalBackdrop.addEventListener('click', () => setFeedbackModalOpen(false));
    }
    if (els.feedbackCatBtns) {
      els.feedbackCatBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          feedbackCategory = btn.dataset.feedbackCat || 'general';
          renderFeedbackCategory();
        });
      });
    }

    if (els.feedbackForm) {
      els.feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmittingFeedback) return;

        // Honeypot spam trap
        if (els.feedbackGotchaInput && els.feedbackGotchaInput.value.trim() !== '') {
          setFeedbackModalOpen(false);
          return;
        }

        const message = els.feedbackMessageInput ? els.feedbackMessageInput.value.trim() : '';
        if (!message) {
          setFeedbackStatus('error', t('feedback.emptyError'));
          if (els.feedbackMessageInput) els.feedbackMessageInput.focus();
          return;
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setFeedbackStatus('warn', t('feedback.offline'));
          return;
        }

        const endpoint = (feedbackConfig.endpoint || '').trim();
        if (!endpoint || endpoint.includes('YOUR_FORMSPREE_ID')) {
          setFeedbackStatus('warn', t('feedback.notConfigured'));
          return;
        }

        const name = els.feedbackNameInput ? els.feedbackNameInput.value.trim() : '';
        const contact = els.feedbackContactInput ? els.feedbackContactInput.value.trim() : '';
        const ep = EPS[state.epIndex] || EPS[0];
        const isStandalone = Boolean(
          (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
            (typeof navigator !== 'undefined' && navigator.standalone === true)
        );

        const payload = {
          _subject: `[B-Boy Zilla Trial] ${feedbackCategory.toUpperCase()} feedback`,
          category: feedbackCategory,
          message,
          name: name || '(anonymous)',
          contact: contact || '(not provided)',
          appMode: state.mode,
          activeBreak: `${state.activeBreakId} (${state.bpm} BPM)`,
          epTheme: ep.short,
          language: state.lang,
          displayMode: state.cypherDisplay ? 'cypher-display' : 'standard',
          pwaStandalone: isStandalone ? 'yes' : 'no',
          viewport: `${global.innerWidth || 0}x${global.innerHeight || 0}`,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
        };

        if (contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
          payload._replyto = contact;
        }

        isSubmittingFeedback = true;
        if (els.feedbackSubmitBtn) {
          els.feedbackSubmitBtn.disabled = true;
          els.feedbackSubmitBtn.textContent = t('feedback.sending');
        }
        setFeedbackStatus(null, '');

        try {
          const response = await global.fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify(payload)
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          if (els.feedbackMessageInput) els.feedbackMessageInput.value = '';
          setFeedbackStatus('success', t('feedback.success'));
        } catch (_) {
          setFeedbackStatus('error', t('feedback.sendError'));
        } finally {
          isSubmittingFeedback = false;
          if (els.feedbackSubmitBtn) {
            els.feedbackSubmitBtn.disabled = false;
            els.feedbackSubmitBtn.textContent = t('feedback.send');
          }
        }
      });
    }

    // Battle History Log Export & Clear
    if (els.clearHistoryBtn) {
      els.clearHistoryBtn.addEventListener('click', () => {
        if (state.history.length === 0) return;
        if (typeof global.confirm === 'function' && !global.confirm(t('confirm.clearHistory'))) {
          return;
        }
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
      if (e.key === 'Escape') {
        if (feedbackModalOpen) {
          setFeedbackModalOpen(false);
          return;
        }
        if (helpModalOpen) {
          setHelpModalOpen(false);
          return;
        }
        if (state.cypherDisplay) {
          setCypherDisplay(false);
          return;
        }
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      if (feedbackModalOpen || helpModalOpen) return;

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

    // Save 7-to-Smoke clock & session state if tab is backgrounded/closed
    global.addEventListener('pagehide', persist);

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

    // Restore saved built-in break display name & prime tempo ratio on boot
    if (state.activeBreakId) {
      const savedBreak = (BUILT_IN_BREAKS || []).find((b) => b.id === state.activeBreakId);
      if (savedBreak) {
        state.customSampleName = `${savedBreak.label} (${savedBreak.bpm} BPM)`;
        const primed = audio.primeTrackTempo(savedBreak.bpm, state.bpm);
        syncSampleRateDisplay(primed.playbackRate);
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
