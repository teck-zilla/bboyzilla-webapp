(function (global) {
  'use strict';

  const Config =
    (global.BBoyZilla && global.BBoyZilla.Config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  const State =
    (global.BBoyZilla && global.BBoyZilla.State) ||
    (typeof require !== 'undefined' ? require('./state.js') : null);

  const { EPS, RING_CIRCUMFERENCE, DEFAULTS } = Config;
  const { formatTime } = State;

  const BASE_TITLE = 'B-Boy Zilla — Cypher & Battle Timer';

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
      headerBandcampLink: doc.getElementById('headerBandcampLink'),
      cardBandcampLink: doc.getElementById('cardBandcampLink'),
      installAppBtn: doc.getElementById('installAppBtn'),
      offlineBadge: doc.getElementById('offlineBadge'),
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
      restValueLabel: doc.getElementById('restValueLabel'),
      swapValueLabel: doc.getElementById('swapValueLabel'),
      roundsPerDancerLabel: doc.getElementById('roundsPerDancerLabel'),
      smokeBoard: doc.getElementById('smokeBoard'),
      resetScoresBtn: doc.getElementById('resetScoresBtn'),
      beatToggleBtn: doc.getElementById('beatToggleBtn'),
      bpmSlider: doc.getElementById('bpmSlider'),
      bpmValue: doc.getElementById('bpmValue'),
      epBtns: doc.querySelectorAll('.ep-btn'),
      modeBtns: doc.querySelectorAll('.mode-btn'),
      durBtns: doc.querySelectorAll('.dur-btn'),
      restBtns: doc.querySelectorAll('.rest-btn'),
      swapBtns: doc.querySelectorAll('.swap-btn'),
      roundsBtns: doc.querySelectorAll('.rounds-btn'),
      beatPatternBtns: doc.querySelectorAll('.beat-pattern-btn'),
      beatSteps: doc.querySelectorAll('.beat-step')
    };

    let lastRenderedEmbedKey = null;

    function clearElement(node) {
      while (node.firstChild) {
        node.removeChild(node.firstChild);
      }
    }

    function invalidateEmbed() {
      lastRenderedEmbedKey = null;
    }

    function renderBandcampEmbed(ep) {
      if (!els.bandcampIframeContainer) return;
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
      const hasRealId = Boolean(ep.albumId) && !ep.albumId.startsWith('PLACEHOLDER_');
      const embedKey = `${ep.id}:${isOnline ? 'online' : 'offline'}`;

      if (lastRenderedEmbedKey === embedKey) return;
      lastRenderedEmbedKey = embedKey;

      clearElement(els.bandcampIframeContainer);
      const linkColor = ep.primary.replace('#', '');

      if (els.embedStatusNote) {
        if (!isOnline) {
          els.embedStatusNote.textContent =
            'Offline mode active — Bandcamp streaming will reconnect automatically when online.';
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
      badge.textContent = isOnline ? 'Standard Embed Layout (350 × 470)' : 'Offline • Built-In Break Loop Ready';

      artFrame.appendChild(picture);
      artFrame.appendChild(badge);

      const caption = doc.createElement('p');
      caption.className = 'text-[11px] font-mono-timer text-zinc-400';
      caption.textContent = isOnline
        ? `Ready for ${ep.name} live Bandcamp player.`
        : `You are offline. Use the Quick Break Loop while away from Wi-Fi, or reconnect to stream ${ep.name}.`;

      const cta = doc.createElement('a');
      cta.href = ep.url;
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
      cta.className =
        'arcade-btn w-full py-2.5 rounded-lg font-mono-timer font-bold text-xs uppercase tracking-wider text-center';
      cta.style.backgroundColor = ep.primary;
      cta.style.color = ep.contrastText;
      cta.textContent = 'Open EP on Bandcamp ↗';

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
        ? 'Hide Bandcamp Stream Card ▴'
        : 'Show Bandcamp Stream Card ▾';
      els.toggleStreamCardBtn.setAttribute('aria-expanded', String(state.streamCardOpen));

      els.bandcampEmbedWrapper.classList.toggle('hidden', !state.embedOpen);
      els.bandcampEmbedWrapper.classList.toggle('flex', state.embedOpen);
      els.toggleEmbedBtn.textContent = state.embedOpen ? 'Hide Player ▴' : 'Show Player ▾';
      els.toggleEmbedBtn.setAttribute('aria-expanded', String(state.embedOpen));

      // Lazy-render embed only when visible
      if (state.streamCardOpen && state.embedOpen) {
        renderBandcampEmbed(ep);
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
      els.epDescription.textContent = ep.desc;

      if (els.epCoverWebp && ep.coverWebp) {
        els.epCoverWebp.srcset = ep.coverWebp;
      }

      if (els.epCoverImg) {
        els.epCoverImg.src = ep.cover;
        els.epCoverImg.alt = ep.coverAlt;
      }

      els.epBtns.forEach((btn, idx) => {
        const active = idx === state.epIndex;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (state.streamCardOpen && state.embedOpen) {
        renderBandcampEmbed(ep);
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

      const titles = {
        solo: 'Solo Lab Settings',
        '1v1': '1v1 Battle Settings',
        '7tosmoke': '7-to-Smoke Scoreboard'
      };
      els.modeSettingsTitle.textContent = titles[state.mode] || 'Settings';
    }

    function renderSettingsPills(state) {
      els.durBtns.forEach((btn) => {
        const active = Number(btn.dataset.dur) === state.roundDuration;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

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

      els.beatPatternBtns.forEach((btn) => {
        const active = btn.dataset.pattern === state.beatPattern;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
      });

      els.bpmSlider.value = String(state.bpm);
      els.bpmValue.textContent = `${state.bpm} BPM`;
    }

    function renderSmokeBoard(state, handlers) {
      clearElement(els.smokeBoard);

      state.smokeDancers.forEach((dancer, idx) => {
        const isWinner = dancer.score >= DEFAULTS.targetSmokeScore;

        const row = doc.createElement('div');
        row.className = `flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all ${
          isWinner
            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
            : 'border-white/10 bg-black/30 hover:border-white/25 text-white'
        }`;

        // Left: editable dancer name + crown when winner
        const nameWrap = doc.createElement('div');
        nameWrap.className = 'flex items-center gap-1.5 min-w-0 flex-1';

        const nameInput = doc.createElement('input');
        nameInput.type = 'text';
        nameInput.value = dancer.name;
        nameInput.maxLength = 24;
        nameInput.setAttribute('aria-label', `Dancer ${idx + 1} name`);
        nameInput.className =
          'w-full min-w-0 bg-transparent text-xs font-mono-timer uppercase tracking-wider focus:bg-black/50 rounded px-1.5 py-0.5 text-inherit';
        nameInput.addEventListener('change', (e) => handlers.onRename(idx, e.target.value));
        nameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') e.target.blur();
        });

        nameWrap.appendChild(nameInput);

        if (isWinner) {
          const crown = doc.createElement('span');
          crown.textContent = '👑';
          crown.title = '7-to-Smoke Champion';
          crown.className = 'shrink-0 text-sm';
          nameWrap.appendChild(crown);
        }

        // Right: - / score / + controls
        const controls = doc.createElement('div');
        controls.className = 'flex items-center gap-1.5 shrink-0';

        const decBtn = doc.createElement('button');
        decBtn.type = 'button';
        decBtn.textContent = '−';
        decBtn.disabled = dancer.score <= 0;
        decBtn.setAttribute('aria-label', `Remove point from ${dancer.name}`);
        decBtn.className =
          'arcade-btn w-7 h-7 rounded-lg border border-white/15 bg-black/40 hover:border-white/35 text-xs font-mono-timer font-bold disabled:opacity-30 disabled:cursor-not-allowed';
        decBtn.addEventListener('click', () => handlers.onScore(idx, -1));

        const scoreLabel = doc.createElement('span');
        scoreLabel.className = `font-display text-2xl leading-none w-11 text-center ${
          isWinner ? 'text-amber-300' : 'accent-text'
        }`;
        scoreLabel.textContent = `${dancer.score} / ${DEFAULTS.targetSmokeScore}`;

        const incBtn = doc.createElement('button');
        incBtn.type = 'button';
        incBtn.textContent = '+';
        incBtn.disabled = isWinner;
        incBtn.setAttribute('aria-label', `Add point to ${dancer.name}`);
        incBtn.className =
          'arcade-btn w-7 h-7 rounded-lg border accent-border bg-black/40 hover:bg-white/10 accent-text text-xs font-mono-timer font-bold disabled:opacity-30 disabled:cursor-not-allowed';
        incBtn.addEventListener('click', () => handlers.onScore(idx, 1));

        controls.appendChild(decBtn);
        controls.appendChild(scoreLabel);
        controls.appendChild(incBtn);

        row.appendChild(nameWrap);
        row.appendChild(controls);
        els.smokeBoard.appendChild(row);
      });
    }

    function renderAudioControls(state, beatPlaying) {
      els.muteIcon.textContent = state.muted ? '🔇' : '🔊';
      els.muteLabel.textContent = state.muted ? 'SFX MUTED' : 'SFX ON';
      els.muteBtn.setAttribute('aria-pressed', String(state.muted));

      els.beatToggleBtn.textContent = beatPlaying ? 'Stop Beat' : 'Play Beat';
      els.beatToggleBtn.dataset.active = String(beatPlaying);
      els.beatToggleBtn.setAttribute('aria-pressed', String(beatPlaying));
    }

    function renderBeatStep(activeStep) {
      els.beatSteps.forEach((el, idx) => {
        el.dataset.active = String(idx === activeStep);
      });
    }

    function renderTimer(state) {
      const formatted = formatTime(state.timeLeft);
      els.timeDisplay.textContent = formatted;

      const ratio = state.totalPhaseTime > 0 ? state.timeLeft / state.totalPhaseTime : 0;
      const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)));
      els.progressRing.style.strokeDasharray = String(RING_CIRCUMFERENCE);
      els.progressRing.style.strokeDashoffset = String(offset);

      const isWarning =
        state.isRunning && state.timeLeft <= DEFAULTS.warningThresholdSec && state.timeLeft > 0;
      els.timerWrapper.classList.toggle('warning-pulse', isWarning);

      let ringColor = 'var(--accent-primary)';
      let bannerText = 'READY';
      let subText = state.isRunning ? 'Go!' : 'Press Start';

      if (state.phase === 'ready') {
        bannerText = 'READY';
        if (state.mode === '1v1') {
          subText = `${state.roundsPerDancer} ${
            state.roundsPerDancer === 1 ? 'Round' : 'Rounds'
          } Each • Press Start`;
        }
      } else if (state.phase === 'done') {
        bannerText = 'TIME! / BATTLE DONE';
        ringColor = 'var(--danger)';
        subText = 'Hit Reset to run it back';
      } else if (state.phase === 'rest') {
        bannerText = 'REST';
        ringColor = 'var(--rest-color)';
        subText = `Next: Round ${state.currentRound + 1}`;
      } else if (state.phase === 'swap') {
        bannerText = 'SWAP!';
        ringColor = 'var(--swap-color)';
        const nextDancer = state.activeDancer === 'A' ? 'B' : 'A';
        const nextRound =
          state.activeDancer === 'B' ? state.currentRound + 1 : state.currentRound;
        subText = `Up next: Dancer ${nextDancer} (Rd ${nextRound}/${state.roundsPerDancer})`;
      } else if (state.phase === 'work') {
        if (state.mode === 'solo') {
          bannerText = `LAB — ROUND ${state.currentRound}`;
        } else if (state.mode === '1v1') {
          bannerText = `DANCER ${state.activeDancer} — RD ${state.currentRound}/${state.roundsPerDancer}`;
          ringColor = state.activeDancer === 'A' ? 'var(--dancer-a)' : 'var(--dancer-b)';
        } else {
          bannerText = `SMOKE ROUND ${state.currentRound}`;
        }
        subText = isWarning ? 'WRAP IT UP!' : state.isRunning ? 'In the cypher' : 'Paused';
      }

      if (isWarning) {
        ringColor = 'var(--danger)';
      }

      els.progressRing.style.stroke = ringColor;
      els.phaseBanner.textContent = bannerText;
      els.phaseBanner.style.borderColor = ringColor;
      els.subStatus.textContent = subText;
      els.startPauseBtn.textContent = state.isRunning
        ? 'Pause'
        : state.phase === 'done'
        ? 'Restart'
        : 'Start';

      doc.title = state.isRunning ? `${formatted} • ${bannerText} | B-Boy Zilla` : BASE_TITLE;
    }

    return {
      els,
      invalidateEmbed,
      applyEPTheme,
      renderStreamCard,
      renderModeUI,
      renderSettingsPills,
      renderSmokeBoard,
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
