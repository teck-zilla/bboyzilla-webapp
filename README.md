# B-Boy Zilla — Cypher & Battle Timer

An installable, offline-ready breaking cypher and battle timer inspired by the **B-Boy Zilla Trilogy** by **Teck-Zilla / str8buttah**.

## Features

- **3 EP Visual Themes & Live Bandcamp Players** (`Zilla I`, `Zilla II`, `Zilla III`) with optimized WebP/JPG cover artwork, dynamic CSS theme tokens, contrast-tuned controls, and live embedded Bandcamp players (with graceful offline cover-art fallback).
- **Installable Offline PWA**: Includes `manifest.webmanifest`, generated app icons (including Android maskable & Apple touch icons), an **Install App** prompt, an offline status badge, and a Service Worker (`sw.js`) that precaches the app shell, compiled CSS, JS, and cover art for zero-signal jams.
- **3 Battle Modes + Custom Durations**:
  - **Solo Lab**: Alternating work and rest rounds with preset (`30s`, `45s`, `60s`, `90s`) or **custom round durations** (`10–300s`).
  - **1v1 Battle**: Editable Dancer A & Dancer B names, live matchup spotlight, configurable rounds per dancer (`1–3`), and swap countdowns (`5s/10s/15s`).
  - **7-to-Smoke True Rotation Queue**: Official **Champion/Holder vs Challenger** queue rotation (`Holder +1`, `Tie / Rotate Both`, `Challenger +1`, `Undo`), **25-minute overall battle clock**, up-next lineup preview, editable dancer names, and manual `−`/`+` overrides.
- **Big-Screen / Projector "Cypher Display" Mode (`[F]`)**: Fullscreen high-contrast event view scaling up the countdown ring, phase banner, live matchup strip, and on-stage 7-to-Smoke judge buttons for TVs and projectors.
- **Break Deck, Audio Mixer & Custom Sample Loader**:
  - **6 Built-In Teck-Zilla Break Loops** (`Afro Truffle B-Boy`, `Iron B-Boy`, `Open Up B-Boy`, `Dumebi's B-Boy`, `Radio B-Boy`, `Nothing but JB B-boys`, 117–120 BPM) with automatic BPM matching, live tempo/pitch lock, and full offline PWA caching.
  - Independent **SFX Volume** and **Break Volume** sliders.
  - **Tap Tempo** (`TAP`) button + 80–145 BPM lookahead-scheduled synth drum machine (`Boom-Bap`, `Footwork`, `Bounce`, `Zilla Funk`).
  - **Custom Break Sample Loader**: Load any local MP3/WAV/OGG drum break directly from disk with seamless looping and speed/pitch control (`0.85x–1.15x`).
- **Battle History Log**: Automatically records completed Solo Lab rounds, 1v1 Battles, and 7-to-Smoke champions/25:00 results with total cypher time stats and **JSON export**.
- **Drift-Free Timer & Screen Wake Lock**: Timestamp-based countdown (`performance.now()`) with automatic Screen Wake Lock while running and sanitized `localStorage` persistence.

## Mode-by-Mode Breakdown (How to Use Each Mode & Edit Dancer Names)

Your custom names are saved automatically on your device (up to 24 characters each), and typing a name will never accidentally trigger timer keyboard shortcuts.

### 1. Solo Lab (Individual Practice)
- **What it does:** Alternates between active dancing rounds and rest breaks so you can drill stamina, sets, and footwork at your own pace. Choose a preset round time (`30s`, `45s`, `60s`, or `90s`) or type any custom length (`10–300` seconds), and pick a rest period (`10s`, `15s`, `20s`, or `30s`).
- **Editing dancer names:** Not available in this mode — Solo Lab is designed for solo training and simply counts your round numbers (such as *LAB — ROUND 1*) without dancer name fields.

### 2. 1v1 Battle (Head-to-Head)
- **What it does:** Runs alternating rounds between two dancers with a built-in swap countdown (`5s`, `10s`, or `15s`) between turns, for `1`, `2`, or `3` rounds each.
- **How to edit dancer names:**
  1. Select the **1v1 Battle** tab.
  2. In the **1v1 Battle Settings** panel on the right, click the **Dancer A** or **Dancer B** name box.
  3. Type the breaker's name and click or tab out of the box to save it.
  4. Leave a box blank at any time to restore the default (*Dancer A* / *Dancer B*).
- **Where names appear:** Custom names update live on the matchup display above the timer, the active turn banner, the swap callout, the fullscreen **Cypher Display** projector view, and your **Battle History** log.

### 3. 7-to-Smoke (8-Dancer Rotation Queue)
- **What it does:** Runs an official 8-dancer 7-to-Smoke battle with a **25-minute overall battle clock** alongside each round timer. The **Champion / Holder** defends the floor against the **Challenger** while the remaining 6 dancers wait in line:
  - Tap **Holder +1** when the defending dancer wins (they score a point and stay on the floor; the challenger goes to the back of the line).
  - Tap **Chal +1** when the challenger wins (they score a point and take over the Champion spot; the previous holder goes to the back of the line).
  - Tap **Tie** for a draw (no points awarded; both dancers move to the back and the next two step up).
  - Tap **Undo** to reverse an accidental call, or use the **− / +** buttons beside any dancer to adjust scores manually.
- **How to edit dancer names:**
  1. Select the **7-to-Smoke** tab.
  2. In the **7-to-Smoke Queue** panel on the right, find the **Rotation Queue** list (`CHAMP`, `CHAL`, `#3` through `#8`).
  3. Click directly on any dancer's name, type their new name, and press **Enter** (or click outside the box) to save.
  4. Leave a name blank to reset it back to its default number (such as *Dancer 1*).
  5. *(Note: Names are edited in the regular view's side panel — fullscreen **Cypher Display** mode is streamlined for big-screen viewing and live judging.)*
- **Where names appear:** Renamed dancers update immediately across the Champion & Challenger cards, the stage matchup strip, the *Up Next* lineup, the winner announcement, and your **Battle History** log.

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
│   └── styles.css               # Theme variables, Cypher Display mode, reduced-motion styles
├── assets/
│   ├── audio/                   # 6 built-in Teck-Zilla MP3 break loops (offline-cached)
│   ├── icons/                   # Generated PWA & Apple touch icons
│   └── images/                  # Optimized WebP + JPG B-Boy Zilla I–III cover artwork
├── js/
│   ├── config.js                # EP catalog (Bandcamp album IDs), presets, beat patterns
│   ├── state.js                 # State factory, rotation queue, history log, persistence
│   ├── audio.js                 # Web Audio mixer, Tap Tempo, synth grooves, custom sample deck
│   ├── timer.js                 # Drift-free timer engine, 25:00 battle clock & Wake Lock
│   ├── ui.js                    # Safe DOM rendering, Cypher Display, queue & history UI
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
| `B` | Start / Stop Break Deck |
| `F` | Toggle Big-Screen Cypher Display |
| `Esc` | Exit Cypher Display |
