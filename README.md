# B-Boy Zilla — Cypher & Battle Timer

A lightweight, client-side breaking cypher and battle timer inspired by the **B-Boy Zilla Trilogy** by **Teck-Zilla / str8buttah**.

## Features

- **3 EP Visual Themes** (`Zilla I`, `Zilla II`, `Zilla III`) featuring official EP cover artwork, dynamic CSS theme tokens, contrast-tuned controls, and lazy-loaded Bandcamp embed support.
- **3 Battle Modes**:
  - **Solo Lab**: Alternating work and rest rounds with customizable round and rest durations.
  - **1v1 Battle**: Alternating Dancer A / Dancer B rounds with configurable rounds per dancer and swap countdowns.
  - **7-to-Smoke**: Continuous cypher timer paired with an editable 8-dancer scoreboard (`+` / `−` scoring, editable names, crown highlight at 7 points).
- **Drift-Free Timer Engine**: Timestamp-based countdown (`performance.now()`) with automatic Screen Wake Lock while running.
- **Built-In Web Audio Engine**: Synthesized start airhorn, countdown beeps, end buzzer, and a lookahead-scheduled breakbeat drum machine (`Boom-Bap`, `Footwork`, `Bounce`) from 90–130 BPM.
- **Persistent Settings**: Automatically saves your theme, mode, durations, BPM, groove, mute state, and 7-to-Smoke scoreboard in `localStorage`.

## Project Structure

```text
├── index.html                  # Semantic entry point (works via file:// or HTTP)
├── assets/images/              # Official B-Boy Zilla I–III EP cover artwork
├── css/styles.css              # Theme variables, active states, reduced-motion styles
├── js/
│   ├── config.js               # EP catalog, theme tokens, presets, beat patterns
│   ├── state.js                # State factory, validation, pure phase transitions, persistence
│   ├── audio.js                # Web Audio SFX + lookahead breakbeat scheduler
│   ├── timer.js                # Drift-free timer engine + Screen Wake Lock
│   ├── ui.js                   # Safe DOM rendering, lazy Bandcamp embed, scoreboard UI
│   └── app.js                  # Event wiring & keyboard shortcuts
└── tests/
    └── timer-and-state.test.mjs # Node.js unit tests (`node --test`)
```

## Quick Start

- **Direct Open**: Double-click `index.html` in your file explorer (works directly over `file://` with no build step).
- **Local Server** (optional): `npx serve .`
- **Run Unit Tests**: `node --test`

## Enabling Live Bandcamp Embedded Players

Open `js/config.js` and replace `PLACEHOLDER_ZILLA_1_ID`, `PLACEHOLDER_ZILLA_2_ID`, and `PLACEHOLDER_ZILLA_3_ID` with each album's numeric Bandcamp ID (found via **Share / Embed → Standard layout** on Bandcamp).

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause timer |
| `N` | Skip to next phase |
| `R` | Reset timer |
| `M` | Mute / Unmute SFX |
| `B` | Start / Stop Breakbeat loop |
