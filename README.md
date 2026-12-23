# B-Boy Zilla — Cypher & Battle Timer

An installable, offline-ready breaking cypher and battle timer inspired by the **B-Boy Zilla Trilogy** by **Teck-Zilla / str8buttah**.

## Features

- **3 EP Visual Themes & Live Bandcamp Players** (`Zilla I`, `Zilla II`, `Zilla III`) with optimized WebP/JPG cover artwork, dynamic CSS theme tokens, contrast-tuned controls, and live embedded Bandcamp players (with graceful offline cover-art fallback).
- **Installable Offline PWA**: Includes `manifest.webmanifest`, generated app icons (including Android maskable & Apple touch icons), an **Install App** prompt, an offline status badge, and a Service Worker (`sw.js`) that precaches the app shell, compiled CSS, JS, and cover art for zero-signal jams.
- **3 Battle Modes**:
  - **Solo Lab**: Alternating work and rest rounds with customizable round and rest durations.
  - **1v1 Battle**: Alternating Dancer A / Dancer B rounds with configurable rounds per dancer and swap countdowns.
  - **7-to-Smoke**: Continuous cypher timer paired with an editable 8-dancer scoreboard (`+` / `−` scoring, editable names, crown highlight at 7 points).
- **Drift-Free Timer Engine**: Timestamp-based countdown (`performance.now()`) with automatic Screen Wake Lock while running.
- **Built-In Web Audio Engine**: Synthesized start airhorn, countdown beeps, end buzzer, and a lookahead-scheduled breakbeat drum machine (`Boom-Bap`, `Footwork`, `Bounce`) from 90–130 BPM.
- **Persistent Settings**: Automatically saves your theme, mode, durations, BPM, groove, mute state, and 7-to-Smoke scoreboard in `localStorage`.

## Project Structure

```text
├── index.html                   # Semantic PWA entry point (works via file:// or HTTP)
├── manifest.webmanifest         # Web App Manifest for home-screen / desktop install
├── sw.js                        # Offline-first Service Worker
├── package.json                 # Production build & test scripts
├── tailwind.config.js           # Tailwind CSS content config
├── src/input.css                # Tailwind source entry
├── css/
│   ├── tailwind.css             # Compiled, minified production Tailwind CSS
│   └── styles.css               # Theme variables, active states, reduced-motion styles
├── assets/
│   ├── icons/                   # Generated PWA & Apple touch icons
│   └── images/                  # Optimized WebP + JPG B-Boy Zilla I–III cover artwork
├── js/
│   ├── config.js                # EP catalog (with Bandcamp album IDs), presets, beat patterns
│   ├── state.js                 # State factory, validation, pure phase transitions, persistence
│   ├── audio.js                 # Web Audio SFX + lookahead breakbeat scheduler
│   ├── timer.js                 # Drift-free timer engine + Screen Wake Lock
│   ├── ui.js                    # Safe DOM rendering, lazy Bandcamp embed, scoreboard UI
│   ├── pwa.js                   # Service worker registration, install prompt & offline badge
│   └── app.js                   # Event wiring & keyboard shortcuts
├── scripts/
│   └── optimize-assets.mjs      # WebP/JPEG optimization & PWA icon generator (sharp)
└── tests/
    └── timer-and-state.test.mjs # Node.js unit tests (`npm test`)
```

## Quick Start & Build Commands

- **Direct Open**: Double-click `index.html` (works locally via `file://`), or serve via HTTPS / `localhost` (`npx serve .`) to enable PWA install and offline Service Worker caching.
- **Install Dev Dependencies**: `npm install`
- **Build Production CSS**: `npm run build:css`
- **Optimize Cover Images & Generate PWA Icons**: `npm run optimize:assets`
- **Full Production Build**: `npm run build`
- **Run Unit Tests**: `npm test`

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause timer |
| `N` | Skip to next phase |
| `R` | Reset timer |
| `M` | Mute / Unmute SFX |
| `B` | Start / Stop Breakbeat loop |
