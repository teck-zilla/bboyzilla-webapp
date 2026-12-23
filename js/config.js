(function (global) {
  'use strict';

  const RING_RADIUS = 112;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const EPS = [
    {
      id: 'zilla-1',
      name: 'B-Boy Zilla (A B-Boy Breaks EP)',
      short: 'Zilla I',
      vibe: 'Kaiju Green',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-b-boy-breaks-ep',
      // Replace with the actual Bandcamp album ID from Share/Embed -> Standard layout
      albumId: 'PLACEHOLDER_ZILLA_1_ID',
      cover: 'assets/images/bboyzilla1.jpg',
      coverAlt: 'Teck-Zilla — B-Boy Zilla (A B-Boy Breaks EP) cover artwork',
      desc: 'Raw classic breaks, heavy kicks & cypher stamina. Stream or grab Volume I directly on Bandcamp.',
      primary: '#00e676',
      secondary: '#22c55e',
      glow: 'rgba(0, 230, 118, 0.35)',
      contrastText: '#0a0b0f'
    },
    {
      id: 'zilla-2',
      name: 'B-Boy Zilla 2 (A B-Boy Breaks EP)',
      short: 'Zilla II',
      vibe: 'Electric Purple',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-2-a-b-boy-breaks-ep',
      // Replace with the actual Bandcamp album ID from Share/Embed -> Standard layout
      albumId: 'PLACEHOLDER_ZILLA_2_ID',
      cover: 'assets/images/bboyzilla2.jpg',
      coverAlt: 'Teck-Zilla — B-Boy Zilla 2 (A B-Boy Breaks EP) cover artwork',
      desc: 'Faster footwork pockets & electric battle cuts. Stream or grab Volume II directly on Bandcamp.',
      primary: '#b026ff',
      secondary: '#a855f7',
      glow: 'rgba(176, 38, 255, 0.38)',
      contrastText: '#ffffff'
    },
    {
      id: 'zilla-3',
      name: 'B-Boy Zilla III (A B-Boy Breaks EP)',
      short: 'Zilla III',
      vibe: 'Fiery Red',
      url: 'https://str8buttah.bandcamp.com/album/b-boy-zilla-iii-b-boy-breaks-ep',
      // Replace with the actual Bandcamp album ID from Share/Embed -> Standard layout
      albumId: 'PLACEHOLDER_ZILLA_3_ID',
      cover: 'assets/images/bboyzilla3.jpg',
      coverAlt: 'Teck-Zilla — B-Boy Zilla III (A B-Boy Breaks EP) cover artwork',
      desc: 'Kaiju-sized drums for final rounds & 7-to-Smoke heat. Stream or grab Volume III directly on Bandcamp.',
      primary: '#ff3d00',
      secondary: '#f59e0b',
      glow: 'rgba(255, 61, 0, 0.36)',
      contrastText: '#ffffff'
    }
  ];

  const BEAT_PATTERNS = {
    boombap: {
      label: 'Classic Boom-Bap',
      kick: [1, 0, 0, 1, 0, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
      hat: [1, 1, 1, 1, 1, 1, 1, 1]
    },
    footwork: {
      label: 'Footwork Pocket',
      kick: [1, 0, 1, 0, 0, 1, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0],
      hat: [1, 1, 1, 1, 1, 1, 1, 1]
    },
    apache: {
      label: 'Cypher Bounce',
      kick: [1, 0, 0, 1, 0, 1, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 1],
      hat: [1, 0, 1, 1, 1, 0, 1, 1]
    }
  };

  const VALID_MODES = ['solo', '1v1', '7tosmoke'];
  const ROUND_PRESETS = [30, 45, 60, 90];
  const REST_PRESETS = [10, 15, 20, 30];
  const SWAP_PRESETS = [5, 10, 15];
  const BATTLE_ROUNDS_PRESETS = [1, 2, 3];

  const DEFAULTS = {
    epIndex: 0,
    mode: 'solo',
    roundDuration: 45,
    restDuration: 15,
    swapDuration: 10,
    roundsPerDancer: 2,
    bpm: 110,
    minBpm: 90,
    maxBpm: 130,
    beatPattern: 'boombap',
    muted: false,
    targetSmokeScore: 7,
    smokeDancerCount: 8,
    warningThresholdSec: 5,
    countdownBeepStartSec: 3
  };

  const STORAGE_KEY = 'bboyzilla_cypher_timer_v2';

  const Config = {
    RING_RADIUS,
    RING_CIRCUMFERENCE,
    EPS,
    BEAT_PATTERNS,
    VALID_MODES,
    ROUND_PRESETS,
    REST_PRESETS,
    SWAP_PRESETS,
    BATTLE_ROUNDS_PRESETS,
    DEFAULTS,
    STORAGE_KEY
  };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.Config = Config;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Config;
  }
})(typeof window !== 'undefined' ? window : globalThis);
