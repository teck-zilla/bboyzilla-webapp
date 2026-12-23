import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const Config = require('../js/config.js');
const State = require('../js/state.js');
const TimerEngine = require('../js/timer.js');

test('formatTime formats ceiling seconds into MM:SS safely', () => {
  assert.equal(State.formatTime(0), '00:00');
  assert.equal(State.formatTime(-3), '00:00');
  assert.equal(State.formatTime(0.1), '00:01');
  assert.equal(State.formatTime(45), '00:45');
  assert.equal(State.formatTime(90), '01:30');
  assert.equal(State.formatTime(125.01), '02:06');
});

test('createInitialState sanitizes corrupt saved data safely', () => {
  const state = State.createInitialState({
    epIndex: 99,
    mode: 'invalid-mode',
    roundDuration: 999,
    restDuration: -5,
    swapDuration: 100,
    roundsPerDancer: 10,
    bpm: 300,
    beatPattern: 'unknown',
    muted: 1,
    smokeDancers: 'bad'
  });

  assert.equal(state.epIndex, Config.EPS.length - 1);
  assert.equal(state.mode, 'solo');
  assert.equal(state.roundDuration, 45);
  assert.equal(state.restDuration, 15);
  assert.equal(state.swapDuration, 10);
  assert.equal(state.roundsPerDancer, 2);
  assert.equal(state.bpm, 130);
  assert.equal(state.beatPattern, 'boombap');
  assert.equal(state.muted, true);
  assert.equal(state.smokeDancers.length, 8);
});

test('persist and load round-trip preserves user preferences', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v)
  };

  const state = State.createInitialState();
  state.epIndex = 2;
  state.mode = '1v1';
  state.roundDuration = 60;
  state.swapDuration = 5;
  state.bpm = 122;
  state.beatPattern = 'footwork';
  State.renameSmokeDancer(state, 0, 'B-Boy Zilla');
  State.adjustSmokeScore(state, 0, 1);

  assert.equal(State.savePersistedState(state, mockStorage), true);

  const restored = State.createInitialState(State.loadPersistedState(mockStorage));
  assert.equal(restored.epIndex, 2);
  assert.equal(restored.mode, '1v1');
  assert.equal(restored.roundDuration, 60);
  assert.equal(restored.swapDuration, 5);
  assert.equal(restored.bpm, 122);
  assert.equal(restored.beatPattern, 'footwork');
  assert.equal(restored.smokeDancers[0].name, 'B-Boy Zilla');
  assert.equal(restored.smokeDancers[0].score, 1);
});

test('solo mode state machine transitions cleanly from ready -> work -> rest -> round 2', () => {
  const state = State.createInitialState({ mode: 'solo', roundDuration: 45, restDuration: 15 });

  // From ready -> Round 1 work (fixing legacy bug that jumped to rest)
  let next = State.computeNextPhase(state);
  assert.equal(next.phase, 'work');
  assert.equal(next.currentRound, 1);
  assert.equal(next.duration, 45);

  state.phase = 'work';
  next = State.computeNextPhase(state);
  assert.equal(next.phase, 'rest');
  assert.equal(next.currentRound, 1);
  assert.equal(next.duration, 15);

  state.phase = 'rest';
  next = State.computeNextPhase(state);
  assert.equal(next.phase, 'work');
  assert.equal(next.currentRound, 2);
  assert.equal(next.duration, 45);
});

test('1v1 battle state machine alternates Dancer A and B through all rounds then stops', () => {
  const state = State.createInitialState({
    mode: '1v1',
    roundDuration: 30,
    swapDuration: 5,
    roundsPerDancer: 2
  });

  const sequence = [];
  for (let i = 0; i < 8; i++) {
    const next = State.computeNextPhase(state);
    sequence.push(`${next.phase}:${next.activeDancer}:R${next.currentRound}`);
    state.phase = next.phase;
    state.activeDancer = next.activeDancer;
    state.currentRound = next.currentRound;
    if (next.phase === 'done') break;
  }

  assert.deepEqual(sequence, [
    'work:A:R1',
    'swap:A:R1',
    'work:B:R1',
    'swap:B:R1',
    'work:A:R2',
    'swap:A:R2',
    'work:B:R2',
    'done:B:R2'
  ]);

  // Skipping from done resets cleanly to ready
  const afterDone = State.computeNextPhase(state);
  assert.equal(afterDone.phase, 'ready');
  assert.equal(afterDone.currentRound, 1);
  assert.equal(afterDone.activeDancer, 'A');
});

test('7-to-Smoke mode starts at Round 1 from ready and increments thereafter', () => {
  const state = State.createInitialState({ mode: '7tosmoke', roundDuration: 45 });

  let next = State.computeNextPhase(state);
  assert.equal(next.phase, 'work');
  assert.equal(next.currentRound, 1);

  state.phase = 'work';
  next = State.computeNextPhase(state);
  assert.equal(next.phase, 'work');
  assert.equal(next.currentRound, 2);
});

test('7-to-Smoke scoreboard supports increment, decrement, clamping, and renaming', () => {
  const state = State.createInitialState();

  // Cannot go below 0
  assert.deepEqual(State.adjustSmokeScore(state, 0, -1), { updated: false, reachedWin: false });

  // Increment to 7 triggers win flag
  for (let i = 1; i <= 6; i++) {
    const res = State.adjustSmokeScore(state, 0, 1);
    assert.equal(res.updated, true);
    assert.equal(res.reachedWin, false);
  }
  const winRes = State.adjustSmokeScore(state, 0, 1);
  assert.deepEqual(winRes, { updated: true, reachedWin: true });

  // Cannot exceed 7
  assert.deepEqual(State.adjustSmokeScore(state, 0, 1), { updated: false, reachedWin: false });

  // Can decrement back to 6 on misclick
  assert.deepEqual(State.adjustSmokeScore(state, 0, -1), { updated: true, reachedWin: false });
  assert.equal(state.smokeDancers[0].score, 6);

  // Blank name falls back cleanly
  State.renameSmokeDancer(state, 0, '   ');
  assert.equal(state.smokeDancers[0].name, 'Dancer 1');
});

test('TimerEngine tracks time accurately using wall-clock timestamps without drift', () => {
  let fakeNow = 1000;
  const events = [];
  const mockAudio = {
    ensureContext: () => events.push('ctx'),
    playStartAirhorn: () => events.push('horn'),
    playEndBuzzer: () => events.push('buzzer'),
    playCountdownBeep: (isFinal) => events.push(isFinal ? 'beep-final' : 'beep')
  };

  const state = State.createInitialState({ mode: 'solo', roundDuration: 30, restDuration: 10 });
  const engine = TimerEngine.createTimerEngine({
    state,
    audio: mockAudio,
    now: () => fakeNow,
    onUpdate: () => {}
  });

  engine.start();
  assert.equal(state.isRunning, true);
  assert.equal(state.phase, 'work');
  assert.equal(events.includes('horn'), true);

  // Jump forward 27.2 seconds (simulating background tab throttle!) -> 2.8s remaining -> beep 3
  fakeNow += 27200;
  engine.tick();
  assert.ok(Math.abs(state.timeLeft - 2.8) < 0.001);
  assert.deepEqual(events.filter((e) => e.startsWith('beep')), ['beep']);

  // Jump to 0.5s remaining -> final beep
  fakeNow += 2300;
  engine.tick();
  assert.deepEqual(events.filter((e) => e.startsWith('beep')), ['beep', 'beep-final']);

  // Pause & advance clock while paused -> timeLeft must not change
  engine.pause();
  const pausedTime = state.timeLeft;
  fakeNow += 10000;
  engine.tick();
  assert.equal(state.timeLeft, pausedTime);

  // Resume and finish round -> buzzer + transition to rest
  engine.start();
  fakeNow += 600;
  engine.tick();
  assert.equal(state.phase, 'rest');
  assert.equal(state.timeLeft, 10);
  assert.equal(events.includes('buzzer'), true);

  engine.destroy();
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
});

test('PWA manifest, Service Worker precache list, and compiled Tailwind CSS are valid', () => {
  const manifestPath = path.join(ROOT, 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(ROOT, icon.src)), `Missing manifest icon: ${icon.src}`);
  }

  const swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precacheBlock = swSource.match(/APP_SHELL_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(precacheBlock, 'Expected APP_SHELL_ASSETS array in sw.js');
  const assets = [...precacheBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(assets.length > 10);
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
});

