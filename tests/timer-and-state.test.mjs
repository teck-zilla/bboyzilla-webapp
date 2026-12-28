import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const Config = require('../js/config.js');
const I18n = require('../js/i18n.js');
const State = require('../js/state.js');
const AudioEngine = require('../js/audio.js');
const TimerEngine = require('../js/timer.js');

test('formatTime and formatDurationSummary format seconds cleanly', () => {
  assert.equal(State.formatTime(0), '00:00');
  assert.equal(State.formatTime(-3), '00:00');
  assert.equal(State.formatTime(0.1), '00:01');
  assert.equal(State.formatTime(45), '00:45');
  assert.equal(State.formatTime(90), '01:30');
  assert.equal(State.formatTime(1500), '25:00');

  assert.equal(State.formatDurationSummary(45), '45s');
  assert.equal(State.formatDurationSummary(120), '2m');
  assert.equal(State.formatDurationSummary(135), '2m 15s');
});

test('createInitialState sanitizes corrupt saved data and allows custom round durations', () => {
  const state = State.createInitialState({
    epIndex: 99,
    mode: 'invalid-mode',
    roundDuration: 999,
    restDuration: -5,
    swapDuration: 100,
    roundsPerDancer: 10,
    bpm: 300,
    beatPattern: 'unknown',
    sfxVolume: 5,
    beatVolume: -2,
    muted: 1,
    smokeDancers: 'bad'
  });

  assert.equal(state.epIndex, 0);
  assert.equal(state.mode, 'solo');
  assert.equal(state.roundDuration, Config.DEFAULTS.maxRoundDuration);
  assert.equal(state.restDuration, 15);
  assert.equal(state.swapDuration, 10);
  assert.equal(state.roundsPerDancer, 2);
  assert.equal(state.bpm, Config.DEFAULTS.maxBpm);
  assert.equal(state.activeBreakId, 'zilla1');
  assert.equal(state.sfxVolume, 1);
  assert.equal(state.beatVolume, 0);
  assert.equal(state.muted, true);
  assert.equal(state.smokeDancers.length, 8);

  // Custom round duration (e.g., 20s sprint or 120s showcase) is preserved
  const custom = State.createInitialState({ roundDuration: 120 });
  assert.equal(custom.roundDuration, 120);
  assert.equal(custom.timeLeft, 120);
});

test('persist and load round-trip preserves preferences, dancer names, mixer, and history', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };

  const state = State.createInitialState();
  state.epIndex = 2;
  state.mode = '1v1';
  state.roundDuration = 75;
  state.dancerAName = 'B-Boy Zilla';
  state.dancerBName = 'B-Girl Nova';
  state.sfxVolume = 0.6;
  state.beatVolume = 0.5;
  state.bpm = 122;
  state.activeBreakId = 'zilla4';
  State.addHistoryEntry(state, {
    mode: 'solo',
    title: 'Solo Lab — Round 1',
    detail: 'Zilla III • 75s',
    durationSec: 75
  });

  assert.equal(State.savePersistedState(state, mockStorage), true);

  const restored = State.createInitialState(State.loadPersistedState(mockStorage));
  // Users always land on Zilla I (epIndex 0) when opening the app
  assert.equal(restored.epIndex, 0);
  assert.equal(restored.mode, '1v1');
  assert.equal(restored.roundDuration, 75);
  assert.equal(restored.dancerAName, 'B-Boy Zilla');
  assert.equal(restored.dancerBName, 'B-Girl Nova');
  assert.equal(restored.sfxVolume, 0.6);
  assert.equal(restored.beatVolume, 0.5);
  assert.equal(restored.bpm, 122);
  assert.equal(restored.activeBreakId, 'zilla4');
  assert.equal(restored.history.length, 1);
  assert.equal(restored.history[0].durationSec, 75);
});

test('solo, 1v1, and 7-to-Smoke phase state machine transitions cleanly', () => {
  const solo = State.createInitialState({ mode: 'solo', roundDuration: 45, restDuration: 15 });
  assert.equal(State.computeNextPhase(solo).phase, 'work');
  solo.phase = 'work';
  assert.equal(State.computeNextPhase(solo).phase, 'rest');
  solo.phase = 'rest';
  const r2 = State.computeNextPhase(solo);
  assert.equal(r2.phase, 'work');
  assert.equal(r2.currentRound, 2);

  const battle = State.createInitialState({ mode: '1v1', roundDuration: 30, swapDuration: 5, roundsPerDancer: 2 });
  const seq = [];
  for (let i = 0; i < 8; i++) {
    const next = State.computeNextPhase(battle);
    seq.push(`${next.phase}:${next.activeDancer}:R${next.currentRound}`);
    battle.phase = next.phase;
    battle.activeDancer = next.activeDancer;
    battle.currentRound = next.currentRound;
    if (next.phase === 'done') break;
  }
  assert.deepEqual(seq, [
    'work:A:R1',
    'swap:A:R1',
    'work:B:R1',
    'swap:B:R1',
    'work:A:R2',
    'swap:A:R2',
    'work:B:R2',
    'done:B:R2'
  ]);
  assert.equal(State.computeNextPhase(battle).phase, 'ready');
});

test('7-to-Smoke true rotation queue handles holder win, challenger win, tie, undo, and champion', () => {
  const state = State.createInitialState({ mode: '7tosmoke' });
  // Initial queue: [D1, D2, D3, D4, D5, D6, D7, D8]

  // 1. Holder (D1) wins -> D1 stays at 0 with 1 pt, D3 becomes challenger, D2 goes to back
  let res = State.resolveSmokeBattle(state, 'holder');
  assert.equal(res.updated, true);
  assert.equal(res.winner, null);
  assert.deepEqual(
    state.smokeDancers.map((d) => d.id),
    [1, 3, 4, 5, 6, 7, 8, 2]
  );
  assert.equal(state.smokeDancers[0].score, 1);

  // 2. Challenger (D3) wins -> D3 takes slot 0 with 1 pt, D4 becomes challenger, D1 goes to back
  res = State.resolveSmokeBattle(state, 'challenger');
  assert.equal(res.updated, true);
  assert.deepEqual(
    state.smokeDancers.map((d) => d.id),
    [3, 4, 5, 6, 7, 8, 2, 1]
  );
  assert.equal(state.smokeDancers[0].score, 1);

  // 3. Tie -> neither scores, D3 & D4 rotate to back, D5 & D6 step up
  res = State.resolveSmokeBattle(state, 'tie');
  assert.equal(res.updated, true);
  assert.deepEqual(
    state.smokeDancers.map((d) => d.id),
    [5, 6, 7, 8, 2, 1, 3, 4]
  );
  assert.equal(state.smokeBattlesDecided, 3);

  // 4. Undo reverses tie cleanly
  assert.equal(State.undoSmokeDecision(state), true);
  assert.deepEqual(
    state.smokeDancers.map((d) => d.id),
    [3, 4, 5, 6, 7, 8, 2, 1]
  );
  assert.equal(state.smokeBattlesDecided, 2);

  // 5. D3 wins 6 more times -> reaches 7 pts and is crowned champion
  for (let i = 0; i < 6; i++) {
    res = State.resolveSmokeBattle(state, 'holder');
  }
  assert.ok(res.winner);
  assert.equal(res.winner.id, 3);
  assert.equal(res.winner.score, 7);

  // Subsequent judge decisions are locked once champion reaches 7
  const locked = State.resolveSmokeBattle(state, 'challenger');
  assert.equal(locked.updated, false);
});

test('Tap Tempo computes accurate BPM, clamps bounds, and resets after idle pause', () => {
  const audio = AudioEngine.createAudioEngine();

  // First tap has no BPM yet
  assert.deepEqual(audio.recordTap(1000), { bpm: null, tapCount: 1 });

  // 500ms interval -> 120 BPM
  assert.deepEqual(audio.recordTap(1500), { bpm: 120, tapCount: 2, playbackRate: 1 });
  assert.deepEqual(audio.recordTap(2000), { bpm: 120, tapCount: 3, playbackRate: 1 });

  // Idle pause > 2000ms resets tap history
  assert.deepEqual(audio.recordTap(5000), { bpm: null, tapCount: 1 });

  // 600ms interval -> 100 BPM
  assert.deepEqual(audio.recordTap(5600), { bpm: 100, tapCount: 2, playbackRate: 1 });
});

test('TimerEngine tracks wall-clock time, fires history hooks, and runs 7-to-Smoke 25-min clock', () => {
  let fakeNow = 1000;
  const completedRounds = [];
  let smokeClockEnded = false;
  const mockAudio = {
    ensureContext: () => {},
    playStartAirhorn: () => {},
    playEndBuzzer: () => {},
    playCountdownBeep: () => {}
  };

  // Solo Lab completion hook
  const soloState = State.createInitialState({ mode: 'solo', roundDuration: 20, restDuration: 10 });
  const soloEngine = TimerEngine.createTimerEngine({
    state: soloState,
    audio: mockAudio,
    now: () => fakeNow,
    onWorkRoundComplete: (info) => completedRounds.push(info),
    onUpdate: () => {}
  });

  soloEngine.start();
  fakeNow += 20100;
  soloEngine.tick();
  assert.equal(soloState.phase, 'rest');
  assert.equal(completedRounds.length, 1);
  assert.equal(completedRounds[0].durationSec, 20);
  soloEngine.destroy();

  // 7-to-Smoke 25-minute battle clock countdown & expiration
  const smokeState = State.createInitialState({ mode: '7tosmoke', roundDuration: 45, smokeClockLeft: 10 });
  const smokeEngine = TimerEngine.createTimerEngine({
    state: smokeState,
    audio: mockAudio,
    now: () => fakeNow,
    onSmokeClockEnd: () => {
      smokeClockEnded = true;
    },
    onUpdate: () => {}
  });

  smokeEngine.start();
  fakeNow += 4000;
  smokeEngine.tick();
  assert.ok(Math.abs(smokeState.smokeClockLeft - 6) < 0.05);

  fakeNow += 6500;
  smokeEngine.tick();
  assert.equal(smokeState.smokeClockLeft, 0);
  assert.equal(smokeState.phase, 'done');
  assert.equal(smokeState.isRunning, false);
  assert.equal(smokeClockEnded, true);
  smokeEngine.destroy();
});

test('Battle history log caps entries and computes total cypher time', () => {
  const state = State.createInitialState();
  for (let i = 1; i <= 55; i++) {
    State.addHistoryEntry(state, {
      mode: 'solo',
      title: `Round ${i}`,
      detail: 'Test',
      durationSec: 30
    });
  }
  assert.equal(state.history.length, Config.DEFAULTS.maxHistoryEntries);
  assert.equal(state.history[0].title, 'Round 55');
  assert.deepEqual(State.getHistoryStats(state), {
    totalEntries: 50,
    totalDurationSec: 1500
  });

  State.clearHistory(state);
  assert.equal(state.history.length, 0);
});

test('EP catalog has real Bandcamp album IDs and existing WebP + JPG cover assets', () => {
  assert.deepEqual(
    Config.EPS.map((ep) => ep.albumId),
    ['3933066688', '164519588', '961172642']
  );

  for (const ep of Config.EPS) {
    assert.ok(/^\d+$/.test(ep.albumId), `Expected numeric albumId for ${ep.id}`);
    assert.ok(fs.existsSync(path.join(ROOT, ep.cover)), `Missing JPG cover: ${ep.cover}`);
    assert.ok(fs.existsSync(path.join(ROOT, ep.coverWebp)), `Missing WebP cover: ${ep.coverWebp}`);
  }

  // Verify dynamic full-screen EP backdrop layers default to Zilla I active
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('data-ep-bg="0" data-active="true"'));
  assert.ok(html.includes('data-ep-bg="1" data-active="false"'));
  assert.ok(html.includes('data-ep-bg="2" data-active="false"'));
});

test('PWA manifest, Service Worker precache list, and compiled Tailwind CSS are valid', () => {
  const manifestPath = path.join(ROOT, 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'any');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(ROOT, icon.src)), `Missing manifest icon: ${icon.src}`);
  }

  const swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precacheBlock = swSource.match(/APP_SHELL_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  const audioBlock = swSource.match(/AUDIO_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(precacheBlock, 'Expected APP_SHELL_ASSETS array in sw.js');
  assert.ok(audioBlock, 'Expected AUDIO_ASSETS array in sw.js');
  const assets = [
    ...[...precacheBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]),
    ...[...audioBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
  ];
  assert.ok(assets.length > 20);
  for (const asset of assets) {
    if (asset === './') continue;
    const rel = asset.replace(/^\.\//, '');
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing SW precache asset: ${rel}`);
  }

  const tailwindCss = fs.readFileSync(path.join(ROOT, 'css', 'tailwind.css'), 'utf8');
  assert.ok(tailwindCss.length > 1000, 'Expected compiled Tailwind CSS output');

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(html.includes('cdn.tailwindcss.com'), false, 'Tailwind Play CDN should be removed');
  assert.equal(html.includes('css/tailwind.css'), true);
  assert.equal(html.includes('manifest.webmanifest'), true);
  assert.equal(html.includes('property="og:image"'), true, 'Expected Open Graph share preview image');
  assert.equal(html.includes('name="twitter:card"'), true, 'Expected Twitter Card meta tag');
  assert.equal(html.includes('id="helpModal"'), true, 'Expected Mode Instructions modal');
  assert.equal(html.includes('data-help-tab="solo"'), true, 'Expected Solo Lab help tab');
  assert.equal(html.includes('data-help-tab="1v1"'), true, 'Expected 1v1 Battle help tab');
  assert.equal(html.includes('data-help-tab="7tosmoke"'), true, 'Expected 7-to-Smoke help tab');
  assert.equal(html.includes('data-help-tab="deck"'), true, 'Expected Breaks & TV help tab');
  assert.equal(html.includes('id="feedbackModal"'), true, 'Expected Trial Feedback modal');
  assert.equal(html.includes('id="feedbackBtn"'), true, 'Expected Feedback header button');
  assert.equal(typeof Config.FEEDBACK.enabled, 'boolean');
  assert.ok(
    /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(Config.FEEDBACK.endpoint),
    'Expected valid Formspree feedback endpoint'
  );
  assert.equal(html.includes('id="syncBreakWithTimerBtn"'), true, 'Expected Timer Sync toggle');
  assert.equal(html.includes('data-countin="3"'), true, 'Expected Count-In presets');
});

test('Built-in Teck-Zilla break loops exist, use URL-safe slugs, are cached in sw.js, and auto-sync BPM', async () => {
  assert.deepEqual(
    Config.BUILT_IN_BREAKS.map((b) => b.label),
    [
      'Afro Truffle B-Boy',
      'Iron B-Boy',
      'Open Up B-Boy',
      "Dumebi's B-Boy",
      'Radio B-Boy',
      'Nothing but JB B-boys',
      'Attack of the B-Boy 1',
      'Attack of the B-Boy 2',
      'GOAT B-Boy',
      'Jimmy & Billy The B-Boys',
      'Open Fire B-Boy',
      'Return of B-Boy Zilla',
      'Skelewu B-Boys',
      'Slap Instrumental'
    ]
  );

  const swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  for (const track of Config.BUILT_IN_BREAKS) {
    assert.ok(fs.existsSync(path.join(ROOT, track.src)), `Missing audio file: ${track.src}`);
    assert.ok(
      /^assets\/audio\/[a-z0-9-]+\.mp3$/.test(track.src),
      `Expected URL-safe lowercase slug for ${track.src}`
    );
    assert.ok(track.bpm >= 80 && track.bpm <= 145, `BPM out of range for ${track.id}`);
    assert.ok(swSource.includes(`./${track.src}`), `Expected ${track.src} in sw.js precache`);
  }
  assert.ok(html.includes('id="builtInBreaksGrid"'), 'Expected data-driven #builtInBreaksGrid container');
  assert.ok(html.includes('id="breakPrevBtn"'), 'Expected #breakPrevBtn quick switcher');
  assert.ok(html.includes('id="breakNextBtn"'), 'Expected #breakNextBtn quick switcher');
  assert.ok(html.includes('id="breakCounterLabel"'), 'Expected #breakCounterLabel track counter');
  assert.ok(html.includes('Break Deck Mixer'), 'Expected renamed Break Deck Mixer heading');
  assert.ok(html.includes('B-Boy Zilla Sound Station'), 'Expected renamed B-Boy Zilla Sound Station subtitle');
  assert.equal(html.includes('beat-pattern-btn'), false, 'Synth Drum Grooves buttons should be removed');

  // State sanitizes invalid activeBreakId back to default zilla1 and preserves valid IDs
  const invalid = State.createInitialState({ activeBreakId: 'does-not-exist' });
  assert.equal(invalid.activeBreakId, 'zilla1');

  const valid = State.createInitialState({ activeBreakId: 'slap-instrumental' });
  assert.equal(valid.activeBreakId, 'slap-instrumental');

  // AudioEngine auto-matches BPM and syncs playbackRate when BPM changes
  const audio = AudioEngine.createAudioEngine();
  const loaded = await audio.loadSampleFromUrl('assets/audio/zilla2-break.mp3', 'Iron B-Boy', 120);
  assert.equal(loaded.bpm, 120);
  assert.equal(loaded.playbackRate, 1);

  const pitchedUp = audio.setBpm(132);
  assert.equal(pitchedUp.bpm, 132);
  assert.ok(Math.abs(pitchedUp.playbackRate - 1.1) < 0.001);

  const slowed = audio.setSamplePlaybackRate(0.95);
  assert.equal(slowed.bpm, 114);
});

test('computeLoopBounds and buildSeamlessLoopBuffer strip MP3 padding and all audio remainder past bar 8', () => {
  const sr = 44100;
  const leadSamples = Math.round(sr * 0.026); // 26ms MP3 encoder delay
  const bodySamples = Math.round(sr * 16.0); // Exact 8 bars at 120 BPM
  const remainderSamples = Math.round(sr * 0.18); // 180ms loud trailing audio remainder
  const trailSamples = Math.round(sr * 0.018); // 18ms trailing frame padding
  const total = leadSamples + bodySamples + remainderSamples + trailSamples;

  const pcm = new Float32Array(total);
  // Fill body AND remainder with non-zero audio
  for (let i = 0; i < bodySamples + remainderSamples; i++) {
    pcm[leadSamples + i] = Math.sin((2 * Math.PI * 100 * i) / sr) * 0.5;
  }

  const fakeBuffer = {
    sampleRate: sr,
    length: total,
    duration: total / sr,
    numberOfChannels: 1,
    getChannelData: () => pcm
  };

  const bounds = AudioEngine.computeLoopBounds(fakeBuffer, { nativeBpm: 120, bars: 8 });
  assert.ok(Math.abs(bounds.loopStart - 0.026) < 0.004, `Expected ~0.026s start, got ${bounds.loopStart}`);
  assert.ok(
    Math.abs((bounds.loopEnd - bounds.loopStart) - 16.0) < 0.001,
    `Expected exact 16.000s loop with zero remainder, got ${bounds.loopEnd - bounds.loopStart}`
  );

  // buildSeamlessLoopBuffer slices to exact bar sample count with zero remainder and micro-faded tail
  const mockCtx = {
    createBuffer(channels, frames, sampleRate) {
      const chData = Array.from({ length: channels }, () => new Float32Array(frames));
      return {
        numberOfChannels: channels,
        length: frames,
        sampleRate,
        duration: frames / sampleRate,
        getChannelData: (c) => chData[c]
      };
    }
  };
  const seamless = AudioEngine.buildSeamlessLoopBuffer(mockCtx, fakeBuffer, bounds.loopStart, bounds.loopEnd);
  assert.equal(seamless.loopStart, 0);
  assert.equal(seamless.buffer.length, bodySamples);
  assert.ok(Math.abs(seamless.loopEnd - 16.0) < 0.0001);
  assert.equal(seamless.buffer.getChannelData(0)[bodySamples - 1], 0);

  // Silent buffer falls back safely without crashing
  const silent = {
    sampleRate: sr,
    length: sr,
    duration: 1,
    numberOfChannels: 1,
    getChannelData: () => new Float32Array(sr)
  };
  assert.deepEqual(AudioEngine.computeLoopBounds(silent), { loopStart: 0, loopEnd: 1 });
});

test('i18n has 100% EN/FR/ES key parity, valid HTML data-i18n keys, interpolation, and persistence', () => {
  const enKeys = Object.keys(I18n.TRANSLATIONS.en).sort();
  for (const code of ['fr', 'es']) {
    const keys = Object.keys(I18n.TRANSLATIONS[code]).sort();
    assert.deepEqual(keys, enKeys, `Translation keys mismatch for locale "${code}"`);
  }

  // Verify every data-i18n* attribute in index.html maps to a real key
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlKeys = [
    ...html.matchAll(/data-i18n(?:-(?:placeholder|title|label))?="([^"]+)"/g)
  ].map((m) => m[1]);
  assert.ok(htmlKeys.length >= 25, 'Expected data-i18n hooks in index.html');
  for (const key of htmlKeys) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(I18n.TRANSLATIONS.en, key),
      `Missing i18n key referenced in index.html: ${key}`
    );
  }

  // Interpolation & locale detection
  assert.equal(I18n.t('fr', 'timer.labRound', { round: 3 }), 'LAB — PASSAGE 3');
  assert.equal(I18n.t('es', 'timer.labRound', { round: 3 }), 'LAB — RONDA 3');
  assert.equal(I18n.detectBrowserLang({ languages: ['fr-CA', 'en-US'] }), 'fr');
  assert.equal(I18n.detectBrowserLang({ language: 'es-MX' }), 'es');
  assert.equal(I18n.detectBrowserLang({ language: 'ja-JP' }), 'en');

  // State persistence preserves chosen language
  const restored = State.createInitialState({ lang: 'fr' });
  assert.equal(restored.lang, 'fr');
});

test('Auto-Switch Break Each Round cycles all 14 breaks cleanly and local file uploader is removed', () => {
  // Cycles cleanly across all 14 breaks without repeating
  assert.equal(State.pickNextBreakId(null), 'zilla1');
  assert.equal(State.pickNextBreakId('zilla1'), 'zilla2');
  assert.equal(State.pickNextBreakId('zilla6'), 'attack-of-the-bboy-1');
  assert.equal(State.pickNextBreakId('slap-instrumental'), 'zilla1');

  // Persists autoSwitchBreak preference
  const state = State.createInitialState({ autoSwitchBreak: true, mode: 'solo', roundDuration: 10, restDuration: 10 });
  assert.equal(state.autoSwitchBreak, true);

  // TimerEngine fires onWorkRoundStart with isFirstRound=true on R1 and false on R2
  let fakeNow = 1000;
  const startedRounds = [];
  const engine = TimerEngine.createTimerEngine({
    state,
    audio: { ensureContext: () => {}, playStartAirhorn: () => {}, playEndBuzzer: () => {}, playCountdownBeep: () => {} },
    now: () => fakeNow,
    onWorkRoundStart: (info) => startedRounds.push(info),
    onUpdate: () => {}
  });
  try {
    engine.start();
    assert.equal(startedRounds.length, 1);
    assert.equal(startedRounds[0].round, 1);
    assert.equal(startedRounds[0].isFirstRound, true);
    fakeNow += 10100;
    engine.tick(); // work -> rest
    assert.equal(state.phase, 'rest');
    assert.equal(startedRounds.length, 1);
    fakeNow += 10100;
    engine.tick(); // rest -> round 2 work
    assert.equal(state.phase, 'work');
    assert.equal(startedRounds.length, 2);
    assert.equal(startedRounds[1].round, 2);
    assert.equal(startedRounds[1].isFirstRound, false);
  } finally {
    engine.destroy();
  }

  // Local sample file uploader removed; speed slider & auto-switch toggle present
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(html.includes('id="sampleFileInput"'), false);
  assert.equal(html.includes('id="loadSampleBtn"'), false);
  assert.equal(html.includes('id="sampleRateSlider"'), true);
  assert.equal(html.includes('id="autoSwitchBreakBtn"'), true);
});

test('Count-In phase transitions cleanly, preserves 7-to-Smoke clock during count-in, and fires onStateStop', () => {
  const sanitized = State.createInitialState({ countInDuration: 99, syncBreakWithTimer: 1 });
  assert.equal(sanitized.countInDuration, 0);
  assert.equal(sanitized.syncBreakWithTimer, true);

  let fakeNow = 1000;
  let buzzers = 0;
  let horns = 0;
  const started = [];
  const stops = [];
  let periodicPersists = 0;

  const state = State.createInitialState({
    mode: '7tosmoke',
    roundDuration: 20,
    countInDuration: 3,
    smokeClockLeft: 100
  });
  const engine = TimerEngine.createTimerEngine({
    state,
    audio: {
      ensureContext: () => {},
      playStartAirhorn: () => { horns++; },
      playEndBuzzer: () => { buzzers++; },
      playCountdownBeep: () => {}
    },
    now: () => fakeNow,
    onWorkRoundStart: (info) => started.push(info),
    onStateStop: (reason) => stops.push(reason),
    onPeriodicPersist: () => { periodicPersists++; },
    onUpdate: () => {}
  });

  try {
    engine.start();
    assert.equal(state.phase, 'countin');
    assert.equal(state.timeLeft, 3);
    assert.equal(started.length, 0);

    // 2s into count-in: 7-to-Smoke 25:00 clock must NOT have decremented yet
    fakeNow += 2000;
    engine.tick();
    assert.equal(state.phase, 'countin');
    assert.equal(state.smokeClockLeft, 100);

    // Finish count-in -> enters Round 1 work with airhorn, NO buzzer
    fakeNow += 1100;
    engine.tick();
    assert.equal(state.phase, 'work');
    assert.equal(horns, 1);
    assert.equal(buzzers, 0);
    assert.equal(started.length, 1);
    assert.equal(started[0].isFirstRound, true);

    // 6s into work: 7-to-Smoke clock decrements and triggers periodic persist
    fakeNow += 6000;
    engine.tick();
    assert.ok(state.smokeClockLeft < 95);
    assert.ok(periodicPersists >= 1);

    // Pause and reset both trigger onStateStop
    engine.pause();
    engine.reset();
    assert.deepEqual(stops, ['pause', 'reset']);
  } finally {
    engine.destroy();
  }
});

test('primeTrackTempo and preserveTempo keep pre-play BPM/speed adjustments on first Play Beat', async () => {
  const audio = AudioEngine.createAudioEngine();
  const primed = audio.primeTrackTempo(117, 117);
  assert.equal(primed.bpm, 117);
  assert.equal(primed.playbackRate, 1);

  // User pitches up to 129 BPM before pressing Play Beat
  const prePlay = audio.setBpm(129);
  assert.equal(prePlay.bpm, 129);
  assert.ok(Math.abs(prePlay.playbackRate - 129 / 117) < 0.001);

  // First Play Beat loads with preserveTempo: true -> keeps 129 BPM
  const loadedPreserved = await audio.loadSampleFromUrl(
    'assets/audio/zilla1-break.mp3',
    'Afro Truffle B-Boy',
    117,
    8,
    { preserveTempo: true }
  );
  assert.equal(loadedPreserved.bpm, 129);
  assert.ok(Math.abs(loadedPreserved.playbackRate - 129 / 117) < 0.001);

  // Switching to a different preset without preserveTempo auto-matches native BPM (120)
  const loadedSwitched = await audio.loadSampleFromUrl(
    'assets/audio/zilla2-break.mp3',
    'Iron B-Boy',
    120,
    8
  );
  assert.equal(loadedSwitched.bpm, 120);
  assert.equal(loadedSwitched.playbackRate, 1);
});

