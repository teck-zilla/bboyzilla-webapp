(function (global) {
  'use strict';

  const RING_RADIUS = 112;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const EPS = [
    {
      id: 'zilla-1',
      name: 'B-Boy Zilla (B-Boy Breaks EP)',
      artist: 'Teck-Zilla',
      short: 'Zilla I',
      vibe: 'Kaiju Green',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-b-boy-breaks-ep',
      albumId: '3933066688',
      coverWebp: 'assets/images/bboyzilla1.webp',
      cover: 'assets/images/bboyzilla1.jpg',
      coverAlt: 'Teck-Zilla — B-Boy Zilla (B-Boy Breaks EP) cover artwork',
      desc: 'Raw classic breaks, heavy kicks & cypher stamina. Stream or grab Volume I directly on Bandcamp.',
      primary: '#00e676',
      secondary: '#22c55e',
      glow: 'rgba(0, 230, 118, 0.35)',
      contrastText: '#0a0b0f'
    },
    {
      id: 'zilla-2',
      name: 'B Boy Zilla 2 (A B-Boy Breaks EP)',
      artist: 'Teck-Zilla',
      short: 'Zilla II',
      vibe: 'Electric Purple',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-2-a-b-boy-breaks-ep',
      albumId: '164519588',
      coverWebp: 'assets/images/bboyzilla2.webp',
      cover: 'assets/images/bboyzilla2.jpg',
      coverAlt: 'Teck-Zilla — B Boy Zilla 2 (A B-Boy Breaks EP) cover artwork',
      desc: 'Faster footwork pockets & electric battle cuts. Stream or grab Volume II directly on Bandcamp.',
      primary: '#b026ff',
      secondary: '#a855f7',
      glow: 'rgba(176, 38, 255, 0.38)',
      contrastText: '#ffffff'
    },
    {
      id: 'zilla-3',
      name: 'B-Boy Zilla III (B-Boy Breaks EP)',
      artist: 'Teck-Zilla',
      short: 'Zilla III',
      vibe: 'Fiery Red',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-iii-b-boy-breaks-ep',
      albumId: '961172642',
      coverWebp: 'assets/images/bboyzilla3.webp',
      cover: 'assets/images/bboyzilla3.jpg',
      coverAlt: 'Teck-Zilla — B-Boy Zilla III (B-Boy Breaks EP) cover artwork',
      desc: 'Kaiju-sized drums for final rounds & 7-to-Smoke heat. Stream or grab Volume III directly on Bandcamp.',
      primary: '#ff3d00',
      secondary: '#f59e0b',
      glow: 'rgba(255, 61, 0, 0.36)',
      contrastText: '#ffffff'
    }
  ];

  const BEAT_PATTERNS = {
    boombap: {
      label: 'Boom-Bap',
      kick: [1, 0, 0, 1, 0, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
      hat: [1, 1, 1, 1, 1, 1, 1, 1]
    },
    footwork: {
      label: 'Footwork',
      kick: [1, 0, 1, 0, 0, 1, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
      hat: [1, 1, 1, 1, 1, 1, 1, 1]
    },
    apache: {
      label: 'Bounce',
      kick: [1, 0, 0, 1, 0, 1, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 1],
      hat: [1, 0, 1, 1, 1, 0, 1, 1]
    },
    zilla: {
      label: 'Zilla Funk',
      kick: [1, 0, 0, 1, 0, 1, 0, 1],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
      hat: [1, 1, 0, 1, 1, 1, 0, 1]
    }
  };

  const BUILT_IN_BREAKS = [
    {
      id: 'zilla1',
      label: 'Afro Truffle B-Boy',
      bpm: 117,
      bars: 8,
      src: 'assets/audio/zilla1-break.mp3'
    },
    {
      id: 'zilla2',
      label: 'Iron B-Boy',
      bpm: 120,
      bars: 8,
      src: 'assets/audio/zilla2-break.mp3'
    },
    {
      id: 'zilla3',
      label: 'Open Up B-Boy',
      bpm: 119,
      bars: 8,
      src: 'assets/audio/zilla3-break.mp3'
    },
    {
      id: 'zilla4',
      label: "Dumebi's B-Boy",
      bpm: 120,
      bars: 8,
      src: 'assets/audio/zilla4-break.mp3'
    },
    {
      id: 'zilla5',
      label: 'Radio B-Boy',
      bpm: 117,
      bars: 8,
      src: 'assets/audio/zilla5-break.mp3'
    },
    {
      id: 'zilla6',
      label: 'Nothing but JB B-boys',
      bpm: 120,
      bars: 8,
      src: 'assets/audio/zilla6-break.mp3'
    }
  ];

  const VALID_MODES = ['solo', '1v1', '7tosmoke'];
  const ROUND_PRESETS = [30, 45, 60, 90];
  const REST_PRESETS = [10, 15, 20, 30];
  const SWAP_PRESETS = [5, 10, 15];
  const BATTLE_ROUNDS_PRESETS = [1, 2, 3];

  const DEFAULTS = {
    epIndex: 0,
    mode: 'solo',
    roundDuration: 45,
    minRoundDuration: 10,
    maxRoundDuration: 300,
    restDuration: 15,
    swapDuration: 10,
    roundsPerDancer: 2,
    dancerAName: 'Dancer A',
    dancerBName: 'Dancer B',
    bpm: 110,
    minBpm: 80,
    maxBpm: 145,
    beatPattern: 'boombap',
    sfxVolume: 0.85,
    beatVolume: 0.8,
    sampleRate: 1.0,
    muted: false,
    targetSmokeScore: 7,
    smokeDancerCount: 8,
    smokeClockDuration: 25 * 60, // 25-minute official 7-to-Smoke clock
    maxSmokeUndo: 15,
    maxHistoryEntries: 50,
    warningThresholdSec: 5,
    countdownBeepStartSec: 3
  };

  const STORAGE_KEY = 'bboyzilla_cypher_timer_v3';
  const LEGACY_STORAGE_KEY = 'bboyzilla_cypher_timer_v2';

  const Config = {
    RING_RADIUS,
    RING_CIRCUMFERENCE,
    EPS,
    BEAT_PATTERNS,
    BUILT_IN_BREAKS,
    VALID_MODES,
    ROUND_PRESETS,
    REST_PRESETS,
    SWAP_PRESETS,
    BATTLE_ROUNDS_PRESETS,
    DEFAULTS,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY
  };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.Config = Config;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Config;
  }
})(typeof window !== 'undefined' ? window : globalThis);
