(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  const I18n =
    (global.BBoyZilla && global.BBoyZilla.I18n) ||
    (typeof require !== 'undefined' ? require('./i18n.js') : null);
  const State =
    (global.BBoyZilla && global.BBoyZilla.State) ||
    (typeof require !== 'undefined' ? require('./state.js') : null);

  const { EPS, BUILT_IN_BREAKS, RING_CIRCUMFERENCE, ROUND_PRESETS, DEFAULTS } = Config;
  const {
    formatTime,
    formatDurationSummary,
    getSmokeChampion,
    getSmokeLeader,
    getHistoryStats
  } = State;

  function tr(state, key, vars) {
    if (!I18n) return key;
    return I18n.t(state && state.lang ? state.lang : 'en', key, vars);
  }

  function formatTimestamp(ms, lang) {
    try {
      return new Date(ms).toLocaleTimeString(lang || undefined, {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  function createUI(doc = document) {
    const els = {
      phaseBanner: doc.getElementById('phaseBanner'),
      timerWrapper: doc.getElementById('timerWrapper'),
      progressRing: doc.getElementById('progressRing'),
      timeDisplay: doc.getElementById('timeDisplay'),
      subStatus: doc.getElementById('subStatus'),
      startPauseBtn: doc.getElementById('startPauseBtn'),
      skipBtn: doc.getElementById('skipBtn'),
      resetBtn: doc.getElementById('resetBtn'),
      muteBtn: doc.getElementById('muteBtn'),
      muteIcon: doc.getElementById('muteIcon'),
      muteLabel: doc.getElementById('muteLabel'),
      helpBtn: doc.getElementById('helpBtn'),
      helpModal: doc.getElementById('helpModal'),
      helpModalBackdrop: doc.getElementById('helpModalBackdrop'),
      closeHelpModalBtn: doc.getElementById('closeHelpModalBtn'),
      helpTabBtns: doc.querySelectorAll('.help-tab-btn'),
      helpPanels: doc.querySelectorAll('.help-panel'),
      feedbackBtn: doc.getElementById('feedbackBtn'),
      feedbackModal: doc.getElementById('feedbackModal'),
      feedbackModalBackdrop: doc.getElementById('feedbackModalBackdrop'),
      closeFeedbackModalBtn: doc.getElementById('closeFeedbackModalBtn'),
      feedbackForm: doc.getElementById('feedbackForm'),
      feedbackGotchaInput: doc.getElementById('feedbackGotchaInput'),
      feedbackMessageInput: doc.getElementById('feedbackMessageInput'),
      feedbackNameInput: doc.getElementById('feedbackNameInput'),
      feedbackContactInput: doc.getElementById('feedbackContactInput'),
      feedbackStatus: doc.getElementById('feedbackStatus'),
      feedbackSubmitBtn: doc.getElementById('feedbackSubmitBtn'),
      feedbackCatBtns: doc.querySelectorAll('.feedback-cat-btn'),
      headerBandcampLink: doc.getElementById('headerBandcampLink'),
      cardBandcampLink: doc.getElementById('cardBandcampLink'),
      installAppBtn: doc.getElementById('installAppBtn'),
      offlineBadge: doc.getElementById('offlineBadge'),
      cypherDisplayBtn: doc.getElementById('cypherDisplayBtn'),
      exitCypherDisplayBtn: doc.getElementById('exitCypherDisplayBtn'),
      displayEpCover: doc.getElementById('displayEpCover'),
      displayModeLabel: doc.getElementById('displayModeLabel'),
      displayEpLabel: doc.getElementById('displayEpLabel'),
      displayPrevBeatBtn: doc.getElementById('displayPrevBeatBtn'),
      displayBeatSelect: doc.getElementById('displayBeatSelect'),
      displayNextBeatBtn: doc.getElementById('displayNextBeatBtn'),
      displayBeatBtn: doc.getElementById('displayBeatBtn'),
      stageMatchupBar: doc.getElementById('stageMatchupBar'),
      stageLeftSlot: doc.getElementById('stageLeftSlot'),
      stageLeftRole: doc.getElementById('stageLeftRole'),
      stageLeftName: doc.getElementById('stageLeftName'),
      stageLeftScore: doc.getElementById('stageLeftScore'),
      stageRightSlot: doc.getElementById('stageRightSlot'),
      stageRightRole: doc.getElementById('stageRightRole'),
      stageRightName: doc.getElementById('stageRightName'),
      stageRightScore: doc.getElementById('stageRightScore'),
      stageSmokeClock: doc.getElementById('stageSmokeClock'),
      displaySmokeJudgeBar: doc.getElementById('displaySmokeJudgeBar'),
      displayHolderWinBtn: doc.getElementById('displayHolderWinBtn'),
      displayTieBtn: doc.getElementById('displayTieBtn'),
      displayChallengerWinBtn: doc.getElementById('displayChallengerWinBtn'),
      stageUpNextText: doc.getElementById('stageUpNextText'),
      customDurInput: doc.getElementById('customDurInput'),
      applyCustomDurBtn: doc.getElementById('applyCustomDurBtn'),
      epCoverWebp: doc.getElementById('epCoverWebp'),
      epCoverImg: doc.getElementById('epCoverImg'),
      epTitle: doc.getElementById('epTitle'),
      epDescription: doc.getElementById('epDescription'),
      toggleStreamCardBtn: doc.getElementById('toggleStreamCardBtn'),
      bandcampStreamCard: doc.getElementById('bandcampStreamCard'),
      toggleEmbedBtn: doc.getElementById('toggleEmbedBtn'),
      bandcampEmbedWrapper: doc.getElementById('bandcampEmbedWrapper'),
      bandcampIframeContainer: doc.getElementById('bandcampIframeContainer'),
      embedStatusNote: doc.getElementById('embedStatusNote'),
      modeSettingsTitle: doc.getElementById('modeSettingsTitle'),
      soloSettings: doc.getElementById('soloSettings'),
      battleSettings: doc.getElementById('battleSettings'),
      smokeSettings: doc.getElementById('smokeSettings'),
      dancerAInput: doc.getElementById('dancerAInput'),
      dancerBInput: doc.getElementById('dancerBInput'),
      restValueLabel: doc.getElementById('restValueLabel'),
      swapValueLabel: doc.getElementById('swapValueLabel'),
      roundsPerDancerLabel: doc.getElementById('roundsPerDancerLabel'),
      smokeClockDisplay: doc.getElementById('smokeClockDisplay'),
      resetSmokeClockBtn: doc.getElementById('resetSmokeClockBtn'),
      undoSmokeBtn: doc.getElementById('undoSmokeBtn'),
      resetScoresBtn: doc.getElementById('resetScoresBtn'),
      smokeWinnerBanner: doc.getElementById('smokeWinnerBanner'),
      smokeHolderName: doc.getElementById('smokeHolderName'),
      smokeHolderScore: doc.getElementById('smokeHolderScore'),
      smokeChallengerName: doc.getElementById('smokeChallengerName'),
      smokeChallengerScore: doc.getElementById('smokeChallengerScore'),
      smokeHolderWinBtn: doc.getElementById('smokeHolderWinBtn'),
      smokeTieBtn: doc.getElementById('smokeTieBtn'),
      smokeChallengerWinBtn: doc.getElementById('smokeChallengerWinBtn'),
      smokeBattlesCount: doc.getElementById('smokeBattlesCount'),
      smokeBoard: doc.getElementById('smokeBoard'),
      audioSourceLabel: doc.getElementById('audioSourceLabel'),
      beatToggleBtn: doc.getElementById('beatToggleBtn'),
      bpmSlider: doc.getElementById('bpmSlider'),
      bpmValue: doc.getElementById('bpmValue'),
      tapTempoBtn: doc.getElementById('tapTempoBtn'),
      sfxVolSlider: doc.getElementById('sfxVolSlider'),
      sfxVolValue: doc.getElementById('sfxVolValue'),
      beatVolSlider: doc.getElementById('beatVolSlider'),
      beatVolValue: doc.getElementById('beatVolValue'),
      builtInBreaksGrid: doc.getElementById('builtInBreaksGrid'),
      breakCounterLabel: doc.getElementById('breakCounterLabel'),
      breakPrevBtn: doc.getElementById('breakPrevBtn'),
      breakNextBtn: doc.getElementById('breakNextBtn'),
      syncBreakWithTimerBtn: doc.getElementById('syncBreakWithTimerBtn'),
      autoSwitchBreakBtn: doc.getElementById('autoSwitchBreakBtn'),
      sampleControlsBar: doc.getElementById('sampleControlsBar'),
      sampleNameLabel: doc.getElementById('sampleNameLabel'),
      sampleRateValue: doc.getElementById('sampleRateValue'),
      sampleRateSlider: doc.getElementById('sampleRateSlider'),
      historyCountLabel: doc.getElementById('historyCountLabel'),
      historyTotalTimeLabel: doc.getElementById('historyTotalTimeLabel'),
      exportHistoryBtn: doc.getElementById('exportHistoryBtn'),
      clearHistoryBtn: doc.getElementById('clearHistoryBtn'),
      historyList: doc.getElementById('historyList'),
      epBackdropLayers: doc.querySelectorAll('.ep-backdrop-layer'),
      langBtns: doc.querySelectorAll('.lang-btn'),
      epBtns: doc.querySelectorAll('.ep-btn'),
      modeBtns: doc.querySelectorAll('.mode-btn'),
      durBtns: doc.querySelectorAll('.dur-btn'),
      countInBtns: doc.querySelectorAll('.countin-btn'),
      restBtns: doc.querySelectorAll('.rest-btn'),
      swapBtns: doc.querySelectorAll('.swap-btn'),
      roundsBtns: doc.querySelectorAll('.rounds-btn'),
      builtinBreakBtns: [],
      beatSteps: doc.querySelectorAll('.beat-step')
    };

    let lastRenderedEmbedKey = null;
    let lastTimerSnapshot = {
      formatted: null,
      ringColor: null,
      bannerText: null,
      subText: null,
      startBtnText: null,
      isWarning: null,
      smokeClock: null,
      matchupKey: null,
      docTitle: null
    };

    if (els.progressRing) {
      els.progressRing.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    }

    function clearElement(node) {
      while (node && node.firstChild) {
        node.removeChild(node.firstChild);
      }
    }

    function invalidateEmbed() {
      lastRenderedEmbedKey = null;
    }

    function renderBreakCatalog(state, onSelectBreak) {
      const tracks = BUILT_IN_BREAKS || [];

      if (els.builtInBreaksGrid) {
        clearElement(els.builtInBreaksGrid);
        tracks.forEach((track) => {
          const btn = doc.createElement('button');
          btn.type = 'button';
          btn.dataset.break = track.id;
          btn.title = `${track.label} (${track.bpm} BPM)`;
          btn.className =
            'builtin-break-btn pill-btn arcade-btn min-w-0 overflow-hidden py-1.5 px-2 rounded-lg border text-left flex items-center justify-between gap-1';

          const nameSpan = doc.createElement('span');
          nameSpan.className = 'text-[11px] font-mono-timer font-bold truncate';
          nameSpan.textContent = track.label;

          const bpmSpan = doc.createElement('span');
          bpmSpan.className = 'text-[9px] font-mono-timer opacity-75 shrink-0';
          bpmSpan.textContent = String(track.bpm);

          btn.appendChild(nameSpan);
          btn.appendChild(bpmSpan);
          btn.addEventListener('click', () => {
            if (typeof onSelectBreak === 'function') onSelectBreak(track.id);
          });
          els.builtInBreaksGrid.appendChild(btn);
        });
        els.builtinBreakBtns = els.builtInBreaksGrid.querySelectorAll('.builtin-break-btn');
      }

      if (els.displayBeatSelect) {
        clearElement(els.displayBeatSelect);
        const group = doc.createElement('optgroup');
        group.dataset.i18nLabel = 'display.groupBreaks';
        group.label = tr(state, 'display.groupBreaks');

        tracks.forEach((track) => {
          const opt = doc.createElement('option');
          opt.value = track.id;
          opt.textContent = `${track.label} (${track.bpm})`;
          group.appendChild(opt);
        });
        els.displayBeatSelect.appendChild(group);
      }
    }

    function renderLanguage(state) {
      if (I18n) {
        I18n.applyDOMTranslations(doc, state.lang);
      }
      els.langBtns.forEach((btn) => {
        const active = btn.dataset.lang === state.lang;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function renderBandcampEmbed(ep, state) {
      if (!els.bandcampIframeContainer) return;
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
      const hasRealId = Boolean(ep.albumId) && !ep.albumId.startsWith('PLACEHOLDER_');
      const embedKey = `${ep.id}:${isOnline ? 'online' : 'offline'}:${state ? state.lang : 'en'}`;

      if (lastRenderedEmbedKey === embedKey) return;
      lastRenderedEmbedKey = embedKey;

      clearElement(els.bandcampIframeContainer);
      const linkColor = ep.primary.replace('#', '');

      if (els.embedStatusNote) {
        if (!isOnline) {
          els.embedStatusNote.textContent = tr(state, 'ep.offlineNote');
          els.embedStatusNote.classList.remove('hidden');
        } else if (!hasRealId) {
          els.embedStatusNote.textContent =
            'Preview mode. Set each EP albumId in js/config.js for live embedded playback.';
          els.embedStatusNote.classList.remove('hidden');
        } else {
          els.embedStatusNote.classList.add('hidden');
        }
      }

      if (hasRealId && isOnline) {
        const iframe = doc.createElement('iframe');
        iframe.style.border = '0';
        iframe.style.width = '100%';
        iframe.style.height = '470px';
        iframe.loading = 'lazy';
        iframe.src = `https://bandcamp.com/EmbeddedPlayer/album=${encodeURIComponent(
          ep.albumId
        )}/size=large/bgcol=12141c/linkcol=${encodeURIComponent(
          linkColor
        )}/tracklist=true/transparent=true/`;
        iframe.setAttribute('seamless', '');
        iframe.title = `${ep.name} by ${ep.artist || 'Teck-Zilla'} Bandcamp Player`;

        const fallbackLink = doc.createElement('a');
        fallbackLink.href = ep.url;
        fallbackLink.textContent = `${ep.name} by ${ep.artist || 'Teck-Zilla'}`;
        iframe.appendChild(fallbackLink);

        els.bandcampIframeContainer.appendChild(iframe);
        return;
      }

      // Offline or preview fallback card using cached EP cover artwork
      const wrapper = doc.createElement('div');
      wrapper.className = 'p-4 flex flex-col items-center text-center gap-3';

      const artFrame = doc.createElement('div');
      artFrame.className = 'relative w-full aspect-square rounded-lg overflow-hidden border-2';
      artFrame.style.borderColor = ep.primary;
      artFrame.style.boxShadow = `0 0 22px ${ep.glow}`;

      const picture = doc.createElement('picture');
      if (ep.coverWebp) {
        const source = doc.createElement('source');
        source.srcset = ep.coverWebp;
        source.type = 'image/webp';
        picture.appendChild(source);
      }
      const img = doc.createElement('img');
      img.src = ep.cover;
      img.alt = ep.coverAlt;
      img.className = 'w-full h-full object-cover';
      img.loading = 'lazy';
      picture.appendChild(img);

      const badge = doc.createElement('span');
      badge.className =
        'absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full border border-white/20 bg-black/80 text-[10px] font-mono-timer text-zinc-200 backdrop-blur-sm';
      badge.textContent = isOnline
        ? 'Standard Embed Layout (350 × 470)'
        : tr(state, 'ep.offlineBadge');

      artFrame.appendChild(picture);
      artFrame.appendChild(badge);

      const caption = doc.createElement('p');
      caption.className = 'text-[11px] font-mono-timer text-zinc-400';
      caption.textContent = isOnline
        ? `Ready for ${ep.name} live Bandcamp player.`
        : tr(state, 'ep.offlineCaption');

      const cta = doc.createElement('a');
      cta.href = ep.url;
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
      cta.className =
        'arcade-btn w-full py-2.5 rounded-lg font-mono-timer font-bold text-xs uppercase tracking-wider text-center';
      cta.style.backgroundColor = ep.primary;
      cta.style.color = ep.contrastText;
      cta.textContent = tr(state, 'ep.openOnBandcamp');

      wrapper.appendChild(artFrame);
      wrapper.appendChild(caption);
      wrapper.appendChild(cta);
      els.bandcampIframeContainer.appendChild(wrapper);
    }

    function renderStreamCard(state) {
      const ep = EPS[state.epIndex] || EPS[0];

      els.bandcampStreamCard.classList.toggle('hidden', !state.streamCardOpen);
      els.bandcampStreamCard.classList.toggle('flex', state.streamCardOpen);
      els.toggleStreamCardBtn.textContent = state.streamCardOpen
        ? tr(state, 'ep.hideStreamCard')
        : tr(state, 'ep.showStreamCard');
      els.toggleStreamCardBtn.setAttribute('aria-expanded', String(state.streamCardOpen));

      els.bandcampEmbedWrapper.classList.toggle('hidden', !state.embedOpen);
      els.bandcampEmbedWrapper.classList.toggle('flex', state.embedOpen);
      els.toggleEmbedBtn.textContent = state.embedOpen
        ? tr(state, 'ep.hidePlayer')
        : tr(state, 'ep.showPlayer');
      els.toggleEmbedBtn.setAttribute('aria-expanded', String(state.embedOpen));

      if (state.streamCardOpen && state.embedOpen) {
        renderBandcampEmbed(ep, state);
      }
    }

    function applyEPTheme(state) {
      const ep = EPS[state.epIndex] || EPS[0];
      const root = doc.documentElement.style;
      root.setProperty('--accent-primary', ep.primary);
      root.setProperty('--accent-secondary', ep.secondary);
      root.setProperty('--accent-glow', ep.glow);
      root.setProperty('--accent-contrast', ep.contrastText);

      els.headerBandcampLink.href = ep.url;
      els.cardBandcampLink.href = ep.url;
      els.epTitle.textContent = ep.name;
      els.epDescription.textContent = tr(state, `ep.desc.${ep.id}`);

      if (els.epCoverWebp && ep.coverWebp) {
        els.epCoverWebp.srcset = ep.coverWebp;
      }

      if (els.epCoverImg) {
        els.epCoverImg.src = ep.cover;
        els.epCoverImg.alt = ep.coverAlt;
      }

      if (els.displayEpCover) {
        els.displayEpCover.src = ep.cover;
      }
      if (els.displayEpLabel) {
        els.displayEpLabel.textContent = `${ep.short} • ${tr(state, `ep.vibe.${ep.id}`)} // Teck-Zilla`;
      }

      els.epBackdropLayers.forEach((layer) => {
        const active = Number(layer.dataset.epBg) === state.epIndex;
        layer.dataset.active = String(active);
      });

      els.epBtns.forEach((btn, idx) => {
        const active = idx === state.epIndex;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (state.streamCardOpen && state.embedOpen) {
        renderBandcampEmbed(ep, state);
      }

      renderTimer(state);
    }

    function renderModeUI(state) {
      els.modeBtns.forEach((btn) => {
        const active = btn.dataset.mode === state.mode;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-selected', String(active));
      });

      els.soloSettings.classList.toggle('hidden', state.mode !== 'solo');
      els.battleSettings.classList.toggle('hidden', state.mode !== '1v1');
      els.smokeSettings.classList.toggle('hidden', state.mode !== '7tosmoke');

      els.modeSettingsTitle.textContent = tr(state, `settings.title.${state.mode}`);

      if (els.displayModeLabel) {
        els.displayModeLabel.textContent = tr(state, `mode.${state.mode}`);
      }

      renderStageMatchup(state);
    }

    function renderCypherDisplay(state) {
      doc.body.classList.toggle('cypher-display', Boolean(state.cypherDisplay));
      if (els.cypherDisplayBtn) {
        els.cypherDisplayBtn.setAttribute('aria-pressed', String(Boolean(state.cypherDisplay)));
      }
      renderStageMatchup(state);
    }

    function renderStageMatchup(state) {
      if (!els.stageMatchupBar) return;

      if (state.mode === 'solo') {
        els.stageMatchupBar.classList.add('hidden');
        els.stageMatchupBar.classList.remove('flex');
        return;
      }

      els.stageMatchupBar.classList.remove('hidden');
      els.stageMatchupBar.classList.add('flex');

      if (state.mode === '1v1') {
        els.stageLeftRole.textContent = tr(state, 'settings.dancerALabel');
        els.stageLeftRole.className = 'text-[10px] font-mono-timer uppercase tracking-widest dancer-a-text';
        els.stageLeftName.textContent = state.dancerAName;
        els.stageLeftScore.classList.add('hidden');

        els.stageRightRole.textContent = tr(state, 'settings.dancerBLabel');
        els.stageRightRole.className = 'text-[10px] font-mono-timer uppercase tracking-widest dancer-b-text';
        els.stageRightName.textContent = state.dancerBName;
        els.stageRightScore.classList.add('hidden');

        els.stageLeftSlot.dataset.active =
          state.phase === 'work' && state.activeDancer === 'A' ? 'a' : 'none';
        els.stageRightSlot.dataset.active =
          state.phase === 'work' && state.activeDancer === 'B' ? 'b' : 'none';

        els.stageSmokeClock.classList.add('hidden');
        els.displaySmokeJudgeBar.classList.add('hidden');
        els.displaySmokeJudgeBar.classList.remove('flex');
        els.stageUpNextText.classList.add('hidden');
        return;
      }

      // 7-to-Smoke live matchup strip
      const holder = state.smokeDancers[0];
      const challenger = state.smokeDancers[1];
      const upNext = state.smokeDancers.slice(2, 5).map((d) => d.name);
      const champion = getSmokeChampion(state);

      if (holder && challenger) {
        els.stageLeftRole.textContent = tr(state, 'smoke.holderRole');
        els.stageLeftRole.className = 'text-[10px] font-mono-timer uppercase tracking-widest accent-text';
        els.stageLeftName.textContent = holder.name;
        els.stageLeftScore.textContent = `${holder.score}/${DEFAULTS.targetSmokeScore}`;
        els.stageLeftScore.classList.remove('hidden');

        els.stageRightRole.textContent = tr(state, 'smoke.challengerRole');
        els.stageRightRole.className = 'text-[10px] font-mono-timer uppercase tracking-widest text-cyan-400';
        els.stageRightName.textContent = challenger.name;
        els.stageRightScore.textContent = `${challenger.score}/${DEFAULTS.targetSmokeScore}`;
        els.stageRightScore.classList.remove('hidden');

        els.stageLeftSlot.dataset.active = 'accent';
        els.stageRightSlot.dataset.active = 'b';
      }

      els.stageSmokeClock.textContent = formatTime(state.smokeClockLeft);
      els.stageSmokeClock.classList.remove('hidden');

      const showStageJudge = Boolean(state.cypherDisplay) && !champion;
      els.displaySmokeJudgeBar.classList.toggle('hidden', !showStageJudge);
      els.displaySmokeJudgeBar.classList.toggle('flex', showStageJudge);

      if (upNext.length > 0) {
        els.stageUpNextText.textContent = tr(state, 'timer.upNextLineup', {
          names: upNext.join('  →  ')
        });
        els.stageUpNextText.classList.remove('hidden');
      } else {
        els.stageUpNextText.classList.add('hidden');
      }
    }

    function renderSettingsPills(state) {
      const isPreset = ROUND_PRESETS.includes(state.roundDuration);
      els.durBtns.forEach((btn) => {
        const active = Number(btn.dataset.dur) === state.roundDuration;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      els.countInBtns.forEach((btn) => {
        const active = Number(btn.dataset.countin) === state.countInDuration;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (els.customDurInput) {
        els.customDurInput.value = isPreset ? '' : String(state.roundDuration);
        els.customDurInput.placeholder = `${state.roundDuration}s`;
        els.customDurInput.classList.toggle('accent-border', !isPreset);
      }

      if (els.dancerAInput && doc.activeElement !== els.dancerAInput) {
        els.dancerAInput.value = state.dancerAName;
      }
      if (els.dancerBInput && doc.activeElement !== els.dancerBInput) {
        els.dancerBInput.value = state.dancerBName;
      }

      els.restBtns.forEach((btn) => {
        const active = Number(btn.dataset.rest) === state.restDuration;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });
      els.restValueLabel.textContent = `${state.restDuration}s`;

      els.swapBtns.forEach((btn) => {
        const active = Number(btn.dataset.swap) === state.swapDuration;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (els.swapValueLabel) {
        els.swapValueLabel.textContent = `${state.swapDuration}s`;
      }

      els.roundsBtns.forEach((btn) => {
        const active = Number(btn.dataset.rounds) === state.roundsPerDancer;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });
      els.roundsPerDancerLabel.textContent = String(state.roundsPerDancer);

      els.builtinBreakBtns.forEach((btn) => {
        const active = btn.dataset.break === state.activeBreakId;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (els.breakCounterLabel) {
        const tracks = BUILT_IN_BREAKS || [];
        const idx = tracks.findIndex((b) => b.id === state.activeBreakId);
        els.breakCounterLabel.textContent =
          tracks.length > 0 ? `${idx >= 0 ? idx + 1 : 1}/${tracks.length}` : '0/0';
      }

      if (els.syncBreakWithTimerBtn) {
        const syncEnabled = Boolean(state.syncBreakWithTimer);
        els.syncBreakWithTimerBtn.dataset.active = String(syncEnabled);
        els.syncBreakWithTimerBtn.setAttribute('aria-pressed', String(syncEnabled));
        els.syncBreakWithTimerBtn.textContent = syncEnabled
          ? tr(state, 'audio.syncOn')
          : tr(state, 'audio.syncOff');
      }

      if (els.autoSwitchBreakBtn) {
        const enabled = Boolean(state.autoSwitchBreak);
        els.autoSwitchBreakBtn.dataset.active = String(enabled);
        els.autoSwitchBreakBtn.setAttribute('aria-pressed', String(enabled));
        els.autoSwitchBreakBtn.textContent = enabled
          ? tr(state, 'audio.autoSwitchOn')
          : tr(state, 'audio.autoSwitchOff');
      }

      // Keep Cypher Display beat selector synced with active B-Boy Zilla break
      if (els.displayBeatSelect && state.activeBreakId) {
        els.displayBeatSelect.value = state.activeBreakId;
      }

      els.bpmSlider.value = String(state.bpm);
      els.bpmValue.textContent = `${state.bpm} BPM`;

      if (els.sfxVolSlider) {
        const pct = Math.round(state.sfxVolume * 100);
        els.sfxVolSlider.value = String(pct);
        els.sfxVolValue.textContent = `${pct}%`;
      }
      if (els.beatVolSlider) {
        const pct = Math.round(state.beatVolume * 100);
        els.beatVolSlider.value = String(pct);
        els.beatVolValue.textContent = `${pct}%`;
      }
    }

    function renderSmokeBoard(state, handlers) {
      if (els.smokeClockDisplay) {
        els.smokeClockDisplay.textContent = formatTime(state.smokeClockLeft);
      }

      const holder = state.smokeDancers[0];
      const challenger = state.smokeDancers[1];
      const champ = getSmokeChampion(state);
      const clockExpired = state.smokeClockLeft <= 0;

      if (holder && challenger) {
        els.smokeHolderName.textContent = holder.name;
        els.smokeHolderScore.textContent = `${holder.score} / ${DEFAULTS.targetSmokeScore}`;
        els.smokeChallengerName.textContent = challenger.name;
        els.smokeChallengerScore.textContent = `${challenger.score} / ${DEFAULTS.targetSmokeScore}`;
      }

      const disableJudge = Boolean(champ) || clockExpired;
      [els.smokeHolderWinBtn, els.smokeTieBtn, els.smokeChallengerWinBtn].forEach((btn) => {
        if (btn) btn.disabled = disableJudge;
      });

      if (els.undoSmokeBtn) {
        els.undoSmokeBtn.disabled = !state.smokeUndoStack || state.smokeUndoStack.length === 0;
      }

      if (els.smokeBattlesCount) {
        els.smokeBattlesCount.textContent = tr(state, 'smoke.battleCount', {
          count: state.smokeBattlesDecided,
          unit:
            state.smokeBattlesDecided === 1
              ? tr(state, 'smoke.battleSingular')
              : tr(state, 'smoke.battlePlural')
        });
      }

      if (els.smokeWinnerBanner) {
        if (champ) {
          els.smokeWinnerBanner.textContent = tr(state, 'smoke.winner7', {
            name: champ.winner.name
          });
          els.smokeWinnerBanner.classList.remove('hidden');
        } else if (clockExpired) {
          const { leader, tied, leaders } = getSmokeLeader(state);
          if (!leader) {
            els.smokeWinnerBanner.textContent = tr(state, 'smoke.timeUpNone');
          } else if (tied) {
            els.smokeWinnerBanner.textContent = tr(state, 'smoke.timeUpTie', {
              names: leaders.map((d) => d.name).join(' vs '),
              score: leader.score
            });
          } else {
            els.smokeWinnerBanner.textContent = tr(state, 'smoke.timeUpWinner', {
              name: leader.name,
              score: leader.score
            });
          }
          els.smokeWinnerBanner.classList.remove('hidden');
        } else {
          els.smokeWinnerBanner.classList.add('hidden');
        }
      }

      clearElement(els.smokeBoard);

      state.smokeDancers.forEach((dancer, idx) => {
        const isWinner = dancer.score >= DEFAULTS.targetSmokeScore;
        const roleLabel =
          idx === 0
            ? tr(state, 'smoke.champBadge')
            : idx === 1
            ? tr(state, 'smoke.chalBadge')
            : `#${idx + 1}`;
        const roleClass =
          idx === 0
            ? 'accent-bg font-bold'
            : idx === 1
            ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/50'
            : 'bg-white/5 text-zinc-400 border border-white/10';

        const row = doc.createElement('div');
        row.className = `flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl border transition-all ${
          isWinner
            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
            : idx === 0
            ? 'accent-border bg-white/5 text-white'
            : idx === 1
            ? 'border-cyan-500/40 bg-cyan-500/5 text-white'
            : 'border-white/10 bg-black/30 hover:border-white/25 text-white'
        }`;

        const left = doc.createElement('div');
        left.className = 'flex items-center gap-1.5 min-w-0 flex-1';

        const badge = doc.createElement('span');
        badge.className = `px-1.5 py-0.5 rounded text-[9px] font-mono-timer uppercase tracking-wider shrink-0 ${roleClass}`;
        badge.textContent = roleLabel;

        const nameInput = doc.createElement('input');
        nameInput.type = 'text';
        nameInput.value = dancer.name;
        nameInput.maxLength = 24;
        nameInput.setAttribute('aria-label', `${roleLabel} dancer name`);
        nameInput.className =
          'w-full min-w-0 bg-transparent text-xs font-mono-timer uppercase tracking-wider focus:bg-black/50 rounded px-1 py-0.5 text-inherit';
        nameInput.addEventListener('change', (e) => handlers.onRename(idx, e.target.value));
        nameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') e.target.blur();
        });

        left.appendChild(badge);
        left.appendChild(nameInput);

        if (isWinner) {
          const crown = doc.createElement('span');
          crown.textContent = '👑';
          crown.title = '7-to-Smoke Champion';
          crown.className = 'shrink-0 text-sm';
          left.appendChild(crown);
        }

        const controls = doc.createElement('div');
        controls.className = 'flex items-center gap-1 shrink-0';

        const decBtn = doc.createElement('button');
        decBtn.type = 'button';
        decBtn.textContent = '−';
        decBtn.disabled = dancer.score <= 0;
        decBtn.setAttribute('aria-label', `Remove point from ${dancer.name}`);
        decBtn.className =
          'arcade-btn w-6 h-6 rounded-md border border-white/15 bg-black/40 hover:border-white/35 text-xs font-mono-timer font-bold disabled:opacity-30 disabled:cursor-not-allowed';
        decBtn.addEventListener('click', () => handlers.onScore(idx, -1));

        const scoreLabel = doc.createElement('span');
        scoreLabel.className = `font-display text-xl leading-none w-9 text-center ${
          isWinner ? 'text-amber-300' : 'accent-text'
        }`;
        scoreLabel.textContent = `${dancer.score}/${DEFAULTS.targetSmokeScore}`;

        const incBtn = doc.createElement('button');
        incBtn.type = 'button';
        incBtn.textContent = '+';
        incBtn.disabled = isWinner;
        incBtn.setAttribute('aria-label', `Add point to ${dancer.name}`);
        incBtn.className =
          'arcade-btn w-6 h-6 rounded-md border accent-border bg-black/40 hover:bg-white/10 accent-text text-xs font-mono-timer font-bold disabled:opacity-30 disabled:cursor-not-allowed';
        incBtn.addEventListener('click', () => handlers.onScore(idx, 1));

        controls.appendChild(decBtn);
        controls.appendChild(scoreLabel);
        controls.appendChild(incBtn);

        row.appendChild(left);
        row.appendChild(controls);
        els.smokeBoard.appendChild(row);
      });

      renderStageMatchup(state);
    }

    function renderHistory(state) {
      if (!els.historyList) return;
      const stats = getHistoryStats(state);
      els.historyCountLabel.textContent = tr(state, 'history.logged', {
        count: stats.totalEntries
      });
      els.historyTotalTimeLabel.textContent = formatDurationSummary(stats.totalDurationSec);

      clearElement(els.historyList);

      if (state.history.length === 0) {
        const empty = doc.createElement('p');
        empty.className = 'text-[11px] font-mono-timer text-zinc-500 text-center py-3';
        empty.textContent = tr(state, 'history.empty');
        els.historyList.appendChild(empty);
        return;
      }

      state.history.forEach((item) => {
        const card = doc.createElement('div');
        card.className = 'rounded-xl bg-black/35 border border-white/10 px-2.5 py-2 space-y-0.5';

        const topRow = doc.createElement('div');
        topRow.className = 'flex items-center justify-between gap-2';

        const title = doc.createElement('span');
        title.className = 'text-xs font-mono-timer font-bold text-white truncate';
        title.textContent = item.title;

        const time = doc.createElement('span');
        time.className = 'text-[10px] font-mono-timer text-zinc-500 shrink-0';
        time.textContent = formatTimestamp(item.timestamp, state.lang);

        topRow.appendChild(title);
        topRow.appendChild(time);

        const bottomRow = doc.createElement('div');
        bottomRow.className = 'flex items-center justify-between gap-2 text-[10px] font-mono-timer';

        const detail = doc.createElement('span');
        detail.className = 'text-zinc-400 truncate';
        detail.textContent = item.detail;

        const dur = doc.createElement('span');
        dur.className = 'accent-text shrink-0';
        dur.textContent =
          item.durationSec > 0
            ? formatDurationSummary(item.durationSec)
            : tr(state, `mode.${item.mode}`);

        bottomRow.appendChild(detail);
        bottomRow.appendChild(dur);

        card.appendChild(topRow);
        card.appendChild(bottomRow);
        els.historyList.appendChild(card);
      });
    }

    function renderAudioControls(state, beatPlaying, isLoading = false) {
      els.muteIcon.textContent = state.muted ? '🔇' : '🔊';
      els.muteLabel.textContent = state.muted
        ? tr(state, 'header.sfxMuted')
        : tr(state, 'header.sfxOn');
      els.muteBtn.setAttribute('aria-pressed', String(state.muted));

      const beatText = isLoading
        ? tr(state, 'audio.loadingBtn')
        : beatPlaying
        ? tr(state, 'audio.stopBeat')
        : tr(state, 'audio.playBeat');
      [els.beatToggleBtn, els.displayBeatBtn].forEach((btn) => {
        if (!btn) return;
        btn.textContent = beatText;
        btn.disabled = Boolean(isLoading);
        btn.dataset.active = String(beatPlaying && !isLoading);
        btn.setAttribute('aria-pressed', String(beatPlaying && !isLoading));
      });

      if (els.audioSourceLabel) {
        els.audioSourceLabel.textContent = tr(state, 'audio.sourceStation');
      }
      if (els.sampleNameLabel) {
        els.sampleNameLabel.textContent = state.customSampleName || 'Afro Truffle B-Boy (117 BPM)';
      }
    }

    function renderBeatStep(activeStep) {
      els.beatSteps.forEach((el, idx) => {
        el.dataset.active = String(idx === activeStep);
      });
    }

    function renderTimer(state) {
      const formatted = formatTime(state.timeLeft);
      if (lastTimerSnapshot.formatted !== formatted) {
        lastTimerSnapshot.formatted = formatted;
        els.timeDisplay.textContent = formatted;
      }

      const ratio = state.totalPhaseTime > 0 ? state.timeLeft / state.totalPhaseTime : 0;
      const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)));
      els.progressRing.style.strokeDashoffset = offset.toFixed(2);

      const isWarning =
        state.isRunning &&
        state.phase !== 'countin' &&
        state.timeLeft <= DEFAULTS.warningThresholdSec &&
        state.timeLeft > 0;
      if (lastTimerSnapshot.isWarning !== isWarning) {
        lastTimerSnapshot.isWarning = isWarning;
        els.timerWrapper.classList.toggle('warning-pulse', isWarning);
      }

      let ringColor = 'var(--accent-primary)';
      let bannerText = tr(state, 'timer.ready');
      let subText = state.isRunning ? tr(state, 'timer.go') : tr(state, 'timer.pressStart');

      const activeBattleName = state.activeDancer === 'A' ? state.dancerAName : state.dancerBName;
      const nextBattleName = state.activeDancer === 'A' ? state.dancerBName : state.dancerAName;

      if (state.phase === 'ready') {
        bannerText = tr(state, 'timer.ready');
        if (state.mode === '1v1') {
          subText = tr(state, 'timer.roundsEachStart', {
            count: state.roundsPerDancer,
            unit:
              state.roundsPerDancer === 1
                ? tr(state, 'timer.roundSingular')
                : tr(state, 'timer.roundPlural')
          });
        } else if (state.mode === '7tosmoke') {
          subText = tr(state, 'timer.clockLabel', {
            time: formatTime(state.smokeClockLeft)
          });
        }
      } else if (state.phase === 'countin') {
        bannerText = tr(state, 'timer.countIn');
        ringColor = 'var(--dancer-a)';
        subText = tr(state, 'timer.countInSub');
      } else if (state.phase === 'done') {
        bannerText = tr(state, 'timer.done');
        ringColor = 'var(--danger)';
        subText = tr(state, 'timer.hitReset');
      } else if (state.phase === 'rest') {
        bannerText = tr(state, 'timer.rest');
        ringColor = 'var(--rest-color)';
        subText = tr(state, 'timer.nextRound', { round: state.currentRound + 1 });
      } else if (state.phase === 'swap') {
        bannerText = tr(state, 'timer.swap');
        ringColor = 'var(--swap-color)';
        const nextRound =
          state.activeDancer === 'B' ? state.currentRound + 1 : state.currentRound;
        subText = tr(state, 'timer.upNextBattle', {
          dancer: nextBattleName,
          round: nextRound,
          total: state.roundsPerDancer
        });
      } else if (state.phase === 'work') {
        if (state.mode === 'solo') {
          bannerText = tr(state, 'timer.labRound', { round: state.currentRound });
        } else if (state.mode === '1v1') {
          bannerText = tr(state, 'timer.battleBanner', {
            dancer: activeBattleName,
            round: state.currentRound,
            total: state.roundsPerDancer
          });
          ringColor = state.activeDancer === 'A' ? 'var(--dancer-a)' : 'var(--dancer-b)';
        } else {
          const holder = state.smokeDancers[0];
          const challenger = state.smokeDancers[1];
          bannerText =
            holder && challenger
              ? `${holder.name} VS ${challenger.name}`
              : tr(state, 'timer.smokeRound', { round: state.currentRound });
        }
        subText = isWarning
          ? tr(state, 'timer.wrapUp')
          : state.isRunning
          ? tr(state, 'timer.inCypher')
          : tr(state, 'timer.paused');
      }

      if (isWarning) {
        ringColor = 'var(--danger)';
      }

      if (lastTimerSnapshot.ringColor !== ringColor) {
        lastTimerSnapshot.ringColor = ringColor;
        els.progressRing.style.stroke = ringColor;
        els.phaseBanner.style.borderColor = ringColor;
      }
      if (lastTimerSnapshot.bannerText !== bannerText) {
        lastTimerSnapshot.bannerText = bannerText;
        els.phaseBanner.textContent = bannerText;
      }
      if (lastTimerSnapshot.subText !== subText) {
        lastTimerSnapshot.subText = subText;
        els.subStatus.textContent = subText;
      }

      const startBtnText = state.isRunning
        ? tr(state, 'controls.pause')
        : state.phase === 'done'
        ? tr(state, 'controls.restart')
        : tr(state, 'controls.start');
      if (lastTimerSnapshot.startBtnText !== startBtnText) {
        lastTimerSnapshot.startBtnText = startBtnText;
        els.startPauseBtn.textContent = startBtnText;
      }

      const smokeFormatted = state.mode === '7tosmoke' ? formatTime(state.smokeClockLeft) : '';
      if (state.mode === '7tosmoke' && lastTimerSnapshot.smokeClock !== smokeFormatted) {
        lastTimerSnapshot.smokeClock = smokeFormatted;
        if (els.smokeClockDisplay) {
          els.smokeClockDisplay.textContent = smokeFormatted;
        }
        if (els.stageSmokeClock) {
          els.stageSmokeClock.textContent = smokeFormatted;
        }
      }

      const holder = state.smokeDancers[0];
      const challenger = state.smokeDancers[1];
      const matchupKey = `${state.mode}|${state.phase}|${state.activeDancer}|${state.dancerAName}|${state.dancerBName}|${state.cypherDisplay}|${state.lang}|${holder ? `${holder.name}:${holder.score}` : ''}|${challenger ? `${challenger.name}:${challenger.score}` : ''}`;
      if (lastTimerSnapshot.matchupKey !== matchupKey) {
        lastTimerSnapshot.matchupKey = matchupKey;
        renderStageMatchup(state);
      }

      const nextTitle = state.isRunning
        ? `${formatted} • ${bannerText} | B-Boy Zilla`
        : tr(state, 'app.baseTitle');
      if (lastTimerSnapshot.docTitle !== nextTitle) {
        lastTimerSnapshot.docTitle = nextTitle;
        doc.title = nextTitle;
      }
    }

    return {
      els,
      invalidateEmbed,
      renderBreakCatalog,
      renderLanguage,
      applyEPTheme,
      renderStreamCard,
      renderModeUI,
      renderCypherDisplay,
      renderStageMatchup,
      renderSettingsPills,
      renderSmokeBoard,
      renderHistory,
      renderAudioControls,
      renderBeatStep,
      renderTimer
    };
  }

  const UIModule = { createUI };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.UI = UIModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
