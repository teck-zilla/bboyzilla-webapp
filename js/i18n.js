(function (global) {
  'use strict';

  const SUPPORTED_LOCALES = [
    { code: 'en', label: 'EN', nativeName: 'English', dir: 'ltr' },
    { code: 'fr', label: 'FR', nativeName: 'Français', dir: 'ltr' },
    { code: 'es', label: 'ES', nativeName: 'Español', dir: 'ltr' }
  ];

  const VALID_LANG_CODES = SUPPORTED_LOCALES.map((l) => l.code);

  const TRANSLATIONS = {
    en: {
      'app.subtitle': 'Cypher & Battle Timer // Teck-Zilla • str8buttah',
      'app.baseTitle': 'B-Boy Zilla — Cypher & Battle Timer',
      'app.footer': 'B-Boy Zilla Trilogy by Teck-Zilla / str8buttah • Offline-Ready Cypher & Battle PWA',

      'header.offlineReady': 'Offline Ready',
      'header.installApp': 'Install App',
      'header.cypherDisplay': 'Cypher Display',
      'header.sfxOn': 'SFX ON',
      'header.sfxMuted': 'SFX MUTED',
      'header.bandcampEp': 'Bandcamp EP',

      'ep.selectorLabel': 'Select EP Vibe / Theme',
      'ep.showStreamCard': 'Show Bandcamp Stream Card ▾',
      'ep.hideStreamCard': 'Hide Bandcamp Stream Card ▴',
      'ep.showPlayer': 'Show Player ▾',
      'ep.hidePlayer': 'Hide Player ▴',
      'ep.openBandcamp': 'Open Bandcamp ↗',
      'ep.vibe.zilla-1': 'Kaiju Green',
      'ep.vibe.zilla-2': 'Electric Purple',
      'ep.vibe.zilla-3': 'Fiery Red',
      'ep.desc.zilla-1': 'Raw classic breaks, heavy kicks & cypher stamina. Stream or grab Volume I directly on Bandcamp.',
      'ep.desc.zilla-2': 'Faster footwork pockets & electric battle cuts. Stream or grab Volume II directly on Bandcamp.',
      'ep.desc.zilla-3': 'Kaiju-sized drums for final rounds & 7-to-Smoke heat. Stream or grab Volume III directly on Bandcamp.',
      'ep.offlineNote': 'Offline mode active — Bandcamp streaming will reconnect automatically when online.',
      'ep.offlineBadge': 'Offline • Built-In Break Deck Ready',
      'ep.offlineCaption': 'You are offline. Play any of the 6 built-in Teck-Zilla breaks in the Break Deck below.',
      'ep.openOnBandcamp': 'Open EP on Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': '1v1 Battle',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Exit Display [Esc]',
      'display.prevBeat': 'Previous Beat',
      'display.nextBeat': 'Next Beat',
      'display.groupBreaks': 'Teck-Zilla Breaks',
      'display.groupSynth': 'Synth Grooves',

      'timer.ready': 'READY',
      'timer.pressStart': 'Press Start',
      'timer.go': 'Go!',
      'timer.paused': 'Paused',
      'timer.inCypher': 'In the cypher',
      'timer.wrapUp': 'WRAP IT UP!',
      'timer.rest': 'REST',
      'timer.swap': 'SWAP!',
      'timer.done': 'TIME! / BATTLE DONE',
      'timer.hitReset': 'Hit Reset to run it back',
      'timer.nextRound': 'Next: Round {round}',
      'timer.labRound': 'LAB — ROUND {round}',
      'timer.smokeRound': 'SMOKE ROUND {round}',
      'timer.battleBanner': '{dancer} — RD {round}/{total}',
      'timer.roundsEachStart': '{count} {unit} Each • Press Start',
      'timer.roundSingular': 'Round',
      'timer.roundPlural': 'Rounds',
      'timer.upNextBattle': 'Up next: {dancer} (Rd {round}/{total})',
      'timer.clockLabel': '25:00 Clock: {time}',
      'timer.upNextLineup': 'Up Next: {names}',

      'controls.reset': 'Reset',
      'controls.start': 'Start',
      'controls.pause': 'Pause',
      'controls.restart': 'Restart',
      'controls.skip': 'Skip / Next',
      'controls.roundLabel': 'Round:',
      'controls.customPlaceholder': 'Sec',
      'controls.set': 'Set',
      'controls.keysHint': 'Keys: [Space] Start/Pause • [N] Skip • [R] Reset • [M] Mute • [B] Beat • [F] Display',

      'settings.title.solo': 'Solo Lab Settings',
      'settings.title.1v1': '1v1 Battle Settings',
      'settings.title.7tosmoke': '7-to-Smoke Queue',
      'settings.restPeriod': 'Rest Period',
      'settings.dancerA': '● Dancer A',
      'settings.dancerB': '● Dancer B',
      'settings.dancerALabel': 'Dancer A',
      'settings.dancerBLabel': 'Dancer B',
      'settings.roundsPerDancer': 'Rounds per Dancer',
      'settings.round1': '1 Round',
      'settings.round2': '2 Rounds',
      'settings.round3': '3 Rounds',
      'settings.swapCountdown': 'Swap Countdown',

      'smoke.clockTitle': '25-Min Battle Clock',
      'smoke.undo': 'Undo',
      'smoke.reset': 'Reset',
      'smoke.holderRole': 'Champion / Holder',
      'smoke.challengerRole': 'Challenger',
      'smoke.holderWin': 'Holder +1',
      'smoke.holderWinStage': 'Holder Wins +1',
      'smoke.tie': 'Tie',
      'smoke.tieStage': 'Tie / Rotate',
      'smoke.challengerWin': 'Chal +1',
      'smoke.challengerWinStage': 'Challenger Wins +1',
      'smoke.queueHeading': 'Rotation Queue (Edit Names / Scores)',
      'smoke.battleCount': '{count} {unit}',
      'smoke.battleSingular': 'battle',
      'smoke.battlePlural': 'battles',
      'smoke.champBadge': 'CHAMP',
      'smoke.chalBadge': 'CHAL',
      'smoke.winner7': '👑 {name} wins 7-to-Smoke (7 pts)!',
      'smoke.timeUpNone': '25:00 TIME UP — No points scored.',
      'smoke.timeUpTie': '25:00 TIEBREAKER: {names} ({score} pts)',
      'smoke.timeUpWinner': '👑 25:00 WINNER: {name} ({score} pts)!',

      'audio.title': 'Break Deck & Mixer',
      'audio.sourceSynth': 'Web Audio Synth Drum Machine',
      'audio.sourceBuiltIn': 'Teck-Zilla Built-In Break Loop',
      'audio.loading': 'Loading {name}...',
      'audio.loadError': 'Could not load {name}{reason}',
      'audio.playBeat': 'Play Beat',
      'audio.stopBeat': 'Stop Beat',
      'audio.builtInHeading': 'Teck-Zilla Break Loops',
      'audio.autoBpm': 'Auto-BPM',
      'audio.autoSwitchOn': 'Auto-Switch: ON',
      'audio.autoSwitchOff': 'Auto-Switch: OFF',
      'audio.autoSwitchTitle': 'Automatically drop the next Teck-Zilla break on each new round',
      'audio.synthHeading': 'Synth Drum Grooves',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'SFX Vol',
      'audio.beatVol': 'Break Vol',
      'audio.speedLabel': 'Break Pitch / Speed',
      'audio.useSynth': 'Use Synth',

      'history.title': 'Battle History',
      'history.logged': '{count} logged',
      'history.cypherTime': 'cypher time',
      'history.export': 'Export',
      'history.clear': 'Clear',
      'history.empty': 'Completed lab rounds, 1v1 battles, and 7-to-Smoke results will log here.'
    },

    fr: {
      'app.subtitle': 'Chrono Cypher & Battle // Teck-Zilla • str8buttah',
      'app.baseTitle': 'B-Boy Zilla — Chrono Cypher & Battle',
      'app.footer': 'Trilogie B-Boy Zilla par Teck-Zilla / str8buttah • PWA Cypher & Battle Hors-Ligne',

      'header.offlineReady': 'Hors-Ligne Prêt',
      'header.installApp': 'Installer',
      'header.cypherDisplay': 'Mode Projecteur',
      'header.sfxOn': 'SFX ACTIF',
      'header.sfxMuted': 'SFX COUPÉ',
      'header.bandcampEp': 'EP Bandcamp',

      'ep.selectorLabel': 'Choisir l’Ambiance / Thème EP',
      'ep.showStreamCard': 'Afficher la Carte Bandcamp ▾',
      'ep.hideStreamCard': 'Masquer la Carte Bandcamp ▴',
      'ep.showPlayer': 'Afficher le Lecteur ▾',
      'ep.hidePlayer': 'Masquer le Lecteur ▴',
      'ep.openBandcamp': 'Ouvrir Bandcamp ↗',
      'ep.vibe.zilla-1': 'Vert Kaiju',
      'ep.vibe.zilla-2': 'Violet Électrique',
      'ep.vibe.zilla-3': 'Rouge Ardent',
      'ep.desc.zilla-1': 'Breaks classiques bruts, kicks lourds et endurance de cypher. Écoutez ou téléchargez le Volume I sur Bandcamp.',
      'ep.desc.zilla-2': 'Poches de footwork rapides et cuts de battle électriques. Écoutez ou téléchargez le Volume II sur Bandcamp.',
      'ep.desc.zilla-3': 'Batteries titanesques pour les finales et les 7-to-Smoke brûlants. Écoutez ou téléchargez le Volume III sur Bandcamp.',
      'ep.offlineNote': 'Mode hors-ligne actif — le streaming Bandcamp se reconnectera automatiquement en ligne.',
      'ep.offlineBadge': 'Hors-Ligne • Platine Breaks Prête',
      'ep.offlineCaption': 'Vous êtes hors-ligne. Lancez l’un des 6 breaks Teck-Zilla intégrés dans la Platine Breaks.',
      'ep.openOnBandcamp': 'Ouvrir l’EP sur Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': 'Battle 1v1',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Quitter [Esc]',
      'display.prevBeat': 'Beat Précédent',
      'display.nextBeat': 'Beat Suivant',
      'display.groupBreaks': 'Breaks Teck-Zilla',
      'display.groupSynth': 'Grooves Synthé',

      'timer.ready': 'PRÊT',
      'timer.pressStart': 'Appuyez sur Lancer',
      'timer.go': 'C’est parti !',
      'timer.paused': 'En pause',
      'timer.inCypher': 'Dans le cypher',
      'timer.wrapUp': 'TERMINE !',
      'timer.rest': 'REPOS',
      'timer.swap': 'CHANGEMENT !',
      'timer.done': 'FIN DU TEMPS / BATTLE TERMINÉ',
      'timer.hitReset': 'Réinitialiser pour relancer',
      'timer.nextRound': 'Suivant : Passage {round}',
      'timer.labRound': 'LAB — PASSAGE {round}',
      'timer.smokeRound': 'ROUND SMOKE {round}',
      'timer.battleBanner': '{dancer} — RD {round}/{total}',
      'timer.roundsEachStart': '{count} {unit} chacun • Lancer',
      'timer.roundSingular': 'Passage',
      'timer.roundPlural': 'Passages',
      'timer.upNextBattle': 'À suivre : {dancer} (Rd {round}/{total})',
      'timer.clockLabel': 'Chrono 25:00 : {time}',
      'timer.upNextLineup': 'À suivre : {names}',

      'controls.reset': 'Réinit.',
      'controls.start': 'Lancer',
      'controls.pause': 'Pause',
      'controls.restart': 'Relancer',
      'controls.skip': 'Suivant',
      'controls.roundLabel': 'Round :',
      'controls.customPlaceholder': 'Sec',
      'controls.set': 'OK',
      'controls.keysHint': 'Touches : [Espace] Lancer/Pause • [N] Suivant • [R] Réinit. • [M] Muet • [B] Beat • [F] Projecteur',

      'settings.title.solo': 'Réglages Solo Lab',
      'settings.title.1v1': 'Réglages Battle 1v1',
      'settings.title.7tosmoke': 'File 7-to-Smoke',
      'settings.restPeriod': 'Temps de Repos',
      'settings.dancerA': '● Danseur A',
      'settings.dancerB': '● Danseur B',
      'settings.dancerALabel': 'Danseur A',
      'settings.dancerBLabel': 'Danseur B',
      'settings.roundsPerDancer': 'Passages par Danseur',
      'settings.round1': '1 Passage',
      'settings.round2': '2 Passages',
      'settings.round3': '3 Passages',
      'settings.swapCountdown': 'Compte de Changement',

      'smoke.clockTitle': 'Chrono Battle 25 Min',
      'smoke.undo': 'Annuler',
      'smoke.reset': 'Réinit.',
      'smoke.holderRole': 'Champion / Tenant',
      'smoke.challengerRole': 'Challenger',
      'smoke.holderWin': 'Tenant +1',
      'smoke.holderWinStage': 'Tenant Gagne +1',
      'smoke.tie': 'Égalité',
      'smoke.tieStage': 'Égalité / Tourner',
      'smoke.challengerWin': 'Chal +1',
      'smoke.challengerWinStage': 'Challenger Gagne +1',
      'smoke.queueHeading': 'File de Rotation (Noms / Scores)',
      'smoke.battleCount': '{count} {unit}',
      'smoke.battleSingular': 'battle',
      'smoke.battlePlural': 'battles',
      'smoke.champBadge': 'CHAMP',
      'smoke.chalBadge': 'CHAL',
      'smoke.winner7': '👑 {name} remporte le 7-to-Smoke (7 pts) !',
      'smoke.timeUpNone': '25:00 TERMINÉ — Aucun point marqué.',
      'smoke.timeUpTie': '25:00 ÉGALITÉ : {names} ({score} pts)',
      'smoke.timeUpWinner': '👑 VAINQUEUR 25:00 : {name} ({score} pts) !',

      'audio.title': 'Platine Breaks & Mix',
      'audio.sourceSynth': 'Boîte à Rythmes Synthé Web Audio',
      'audio.sourceBuiltIn': 'Boucle Break Teck-Zilla Intégrée',
      'audio.loading': 'Chargement de {name}...',
      'audio.loadError': 'Impossible de charger {name}{reason}',
      'audio.playBeat': 'Jouer Beat',
      'audio.stopBeat': 'Arrêter Beat',
      'audio.builtInHeading': 'Boucles Breaks Teck-Zilla',
      'audio.autoBpm': 'BPM Auto',
      'audio.autoSwitchOn': 'Auto-Change : ON',
      'audio.autoSwitchOff': 'Auto-Change : OFF',
      'audio.autoSwitchTitle': 'Changer automatiquement de break Teck-Zilla à chaque nouveau passage',
      'audio.synthHeading': 'Grooves Synthé',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'Vol SFX',
      'audio.beatVol': 'Vol Beat',
      'audio.speedLabel': 'Vitesse / Pitch du Break',
      'audio.useSynth': 'Synthé',

      'history.title': 'Historique des Battles',
      'history.logged': '{count} enregistrés',
      'history.cypherTime': 'en cypher',
      'history.export': 'Exporter',
      'history.clear': 'Effacer',
      'history.empty': 'Les passages Solo Lab, battles 1v1 et résultats 7-to-Smoke apparaîtront ici.'
    },

    es: {
      'app.subtitle': 'Cronómetro de Cypher y Batallas // Teck-Zilla • str8buttah',
      'app.baseTitle': 'B-Boy Zilla — Cronómetro de Cypher y Batallas',
      'app.footer': 'Trilogía B-Boy Zilla por Teck-Zilla / str8buttah • PWA de Cypher y Batallas Sin Conexión',

      'header.offlineReady': 'Listo Sin Conexión',
      'header.installApp': 'Instalar',
      'header.cypherDisplay': 'Modo Proyector',
      'header.sfxOn': 'SFX ACTIVO',
      'header.sfxMuted': 'SFX SILENCIO',
      'header.bandcampEp': 'EP Bandcamp',

      'ep.selectorLabel': 'Elegir Vibra / Tema de EP',
      'ep.showStreamCard': 'Mostrar Tarjeta de Bandcamp ▾',
      'ep.hideStreamCard': 'Ocultar Tarjeta de Bandcamp ▴',
      'ep.showPlayer': 'Mostrar Reproductor ▾',
      'ep.hidePlayer': 'Ocultar Reproductor ▴',
      'ep.openBandcamp': 'Abrir Bandcamp ↗',
      'ep.vibe.zilla-1': 'Verde Kaiju',
      'ep.vibe.zilla-2': 'Púrpura Eléctrico',
      'ep.vibe.zilla-3': 'Rojo Ardiente',
      'ep.desc.zilla-1': 'Breaks clásicos crudos, bombos pesados y resistencia de cypher. Escucha o consigue el Volumen I en Bandcamp.',
      'ep.desc.zilla-2': 'Ritmos rápidos de footwork y cortes eléctricos de batalla. Escucha o consigue el Volumen II en Bandcamp.',
      'ep.desc.zilla-3': 'Baterías descomunales para finales y calor de 7-to-Smoke. Escucha o consigue el Volumen III en Bandcamp.',
      'ep.offlineNote': 'Modo sin conexión — el streaming de Bandcamp se reconectará al volver en línea.',
      'ep.offlineBadge': 'Sin Conexión • Mesa de Breaks Lista',
      'ep.offlineCaption': 'Estás sin conexión. Reproduce cualquiera de los 6 breaks de Teck-Zilla integrados abajo.',
      'ep.openOnBandcamp': 'Abrir EP en Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': 'Batalla 1v1',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Salir [Esc]',
      'display.prevBeat': 'Beat Anterior',
      'display.nextBeat': 'Beat Siguiente',
      'display.groupBreaks': 'Breaks de Teck-Zilla',
      'display.groupSynth': 'Grooves Synth',

      'timer.ready': 'LISTO',
      'timer.pressStart': 'Pulsa Iniciar',
      'timer.go': '¡Dale!',
      'timer.paused': 'Pausado',
      'timer.inCypher': 'En el cypher',
      'timer.wrapUp': '¡CIERRA EL ROUND!',
      'timer.rest': 'DESCANSO',
      'timer.swap': '¡CAMBIO!',
      'timer.done': '¡TIEMPO! / BATALLA TERMINADA',
      'timer.hitReset': 'Pulsa Reiniciar para repetir',
      'timer.nextRound': 'Siguiente: Ronda {round}',
      'timer.labRound': 'LAB — RONDA {round}',
      'timer.smokeRound': 'RONDA SMOKE {round}',
      'timer.battleBanner': '{dancer} — RD {round}/{total}',
      'timer.roundsEachStart': '{count} {unit} c/u • Pulsa Iniciar',
      'timer.roundSingular': 'Ronda',
      'timer.roundPlural': 'Rondas',
      'timer.upNextBattle': 'Siguiente: {dancer} (Rd {round}/{total})',
      'timer.clockLabel': 'Reloj 25:00: {time}',
      'timer.upNextLineup': 'Siguientes: {names}',

      'controls.reset': 'Reiniciar',
      'controls.start': 'Iniciar',
      'controls.pause': 'Pausa',
      'controls.restart': 'Repetir',
      'controls.skip': 'Saltar',
      'controls.roundLabel': 'Ronda:',
      'controls.customPlaceholder': 'Seg',
      'controls.set': 'Fijar',
      'controls.keysHint': 'Teclas: [Espacio] Iniciar/Pausa • [N] Saltar • [R] Reiniciar • [M] Silencio • [B] Beat • [F] Proyector',

      'settings.title.solo': 'Ajustes Solo Lab',
      'settings.title.1v1': 'Ajustes Batalla 1v1',
      'settings.title.7tosmoke': 'Fila 7-to-Smoke',
      'settings.restPeriod': 'Descanso',
      'settings.dancerA': '● Bailarín A',
      'settings.dancerB': '● Bailarín B',
      'settings.dancerALabel': 'Bailarín A',
      'settings.dancerBLabel': 'Bailarín B',
      'settings.roundsPerDancer': 'Rondas por Bailarín',
      'settings.round1': '1 Ronda',
      'settings.round2': '2 Rondas',
      'settings.round3': '3 Rondas',
      'settings.swapCountdown': 'Cuenta de Cambio',

      'smoke.clockTitle': 'Reloj Batalla 25 Min',
      'smoke.undo': 'Deshacer',
      'smoke.reset': 'Reiniciar',
      'smoke.holderRole': 'Campeón / Defensor',
      'smoke.challengerRole': 'Retador',
      'smoke.holderWin': 'Defensor +1',
      'smoke.holderWinStage': 'Gana Defensor +1',
      'smoke.tie': 'Empate',
      'smoke.tieStage': 'Empate / Rotar',
      'smoke.challengerWin': 'Retador +1',
      'smoke.challengerWinStage': 'Gana Retador +1',
      'smoke.queueHeading': 'Fila de Rotación (Nombres / Puntos)',
      'smoke.battleCount': '{count} {unit}',
      'smoke.battleSingular': 'batalla',
      'smoke.battlePlural': 'batallas',
      'smoke.champBadge': 'CAMP',
      'smoke.chalBadge': 'RET',
      'smoke.winner7': '👑 ¡{name} gana el 7-to-Smoke (7 pts)!',
      'smoke.timeUpNone': '25:00 TIEMPO AGOTADO — Sin puntos.',
      'smoke.timeUpTie': '25:00 DESEMPATE: {names} ({score} pts)',
      'smoke.timeUpWinner': '👑 GANADOR 25:00: {name} ({score} pts)!',

      'audio.title': 'Mesa de Breaks y Mezcla',
      'audio.sourceSynth': 'Caja de Ritmos Synth Web Audio',
      'audio.sourceBuiltIn': 'Loop Break Integrado de Teck-Zilla',
      'audio.loading': 'Cargando {name}...',
      'audio.loadError': 'No se pudo cargar {name}{reason}',
      'audio.playBeat': 'Poner Beat',
      'audio.stopBeat': 'Parar Beat',
      'audio.builtInHeading': 'Breaks de Teck-Zilla',
      'audio.autoBpm': 'BPM Auto',
      'audio.autoSwitchOn': 'Auto-Cambio: ON',
      'audio.autoSwitchOff': 'Auto-Cambio: OFF',
      'audio.autoSwitchTitle': 'Cambiar automáticamente al siguiente break de Teck-Zilla en cada ronda nueva',
      'audio.synthHeading': 'Grooves Synth',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'Vol SFX',
      'audio.beatVol': 'Vol Beat',
      'audio.speedLabel': 'Velocidad / Pitch del Break',
      'audio.useSynth': 'Usar Synth',

      'history.title': 'Historial de Batallas',
      'history.logged': '{count} guardados',
      'history.cypherTime': 'de cypher',
      'history.export': 'Exportar',
      'history.clear': 'Borrar',
      'history.empty': 'Aquí se guardarán tus rondas Solo Lab, batallas 1v1 y resultados de 7-to-Smoke.'
    }
  };

  function normalizeLang(raw) {
    if (typeof raw !== 'string') return 'en';
    const base = raw.trim().toLowerCase().split(/[-_]/)[0];
    return VALID_LANG_CODES.includes(base) ? base : 'en';
  }

  function detectBrowserLang(nav) {
    const source = nav || (typeof navigator !== 'undefined' ? navigator : null);
    if (!source) return 'en';
    const candidates = Array.isArray(source.languages) && source.languages.length
      ? source.languages
      : [source.language];
    for (const candidate of candidates) {
      if (typeof candidate !== 'string') continue;
      const base = candidate.trim().toLowerCase().split(/[-_]/)[0];
      if (VALID_LANG_CODES.includes(base)) return base;
    }
    return 'en';
  }

  function getLocaleMeta(lang) {
    const code = normalizeLang(lang);
    return SUPPORTED_LOCALES.find((l) => l.code === code) || SUPPORTED_LOCALES[0];
  }

  function t(lang, key, vars = null) {
    const code = normalizeLang(lang);
    const dict = TRANSLATIONS[code] || TRANSLATIONS.en;
    let template = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : Object.prototype.hasOwnProperty.call(TRANSLATIONS.en, key)
      ? TRANSLATIONS.en[key]
      : key;

    if (vars && typeof vars === 'object') {
      template = template.replace(/\{(\w+)\}/g, (_, name) =>
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : `{${name}}`
      );
    }
    return template;
  }

  function applyDOMTranslations(doc, lang) {
    if (!doc) return;
    const meta = getLocaleMeta(lang);

    if (doc.documentElement) {
      doc.documentElement.lang = meta.code;
      doc.documentElement.dir = meta.dir;
    }

    doc.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(meta.code, el.dataset.i18n);
    });

    doc.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(meta.code, el.dataset.i18nPlaceholder);
    });

    doc.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = t(meta.code, el.dataset.i18nTitle);
    });

    doc.querySelectorAll('[data-i18n-label]').forEach((el) => {
      el.label = t(meta.code, el.dataset.i18nLabel);
    });
  }

  const I18n = {
    SUPPORTED_LOCALES,
    VALID_LANG_CODES,
    TRANSLATIONS,
    normalizeLang,
    detectBrowserLang,
    getLocaleMeta,
    t,
    applyDOMTranslations
  };

  global.BBoyZilla = global.BBoyZilla || {};
  global.BBoyZilla.I18n = I18n;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = I18n;
  }
})(typeof window !== 'undefined' ? window : globalThis);
