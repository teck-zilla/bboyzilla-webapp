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
      'header.help': 'Quick Guide',
      'header.feedback': 'Feedback',

      'tooltip.installApp': 'Install B-Boy Zilla App',
      'tooltip.cypherDisplay': 'Big-Screen / Projector Cypher Display Mode (F)',
      'tooltip.mute': 'Toggle Sound Effects (M)',
      'tooltip.tapTempo': 'Tap rhythmically to match live DJ BPM',
      'tooltip.exportHistory': 'Download history as JSON',
      'tooltip.help': 'Open Quick Guide (?)',
      'tooltip.feedback': 'Send Trial Feedback to Teck-Zilla',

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
      'ep.offlineCaption': 'You are offline. Play any of the 14 built-in Teck-Zilla breaks in the Break Deck below.',
      'ep.openOnBandcamp': 'Open EP on Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': '1v1 Battle',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Exit Display [Esc]',
      'display.prevBeat': 'Previous Beat',
      'display.nextBeat': 'Next Beat',
      'display.groupBreaks': 'B-Boy Zilla Breaks',

      'timer.ready': 'READY',
      'timer.countIn': 'GET READY!',
      'timer.countInSub': 'Drop in...',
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
      'controls.countInLabel': 'Count-In:',
      'controls.off': 'Off',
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

      'audio.title': 'Break Deck Mixer',
      'audio.sourceStation': 'B-Boy Zilla Sound Station',
      'audio.loading': 'Loading {name}...',
      'audio.loadError': 'Could not load {name}{reason}',
      'audio.playBeat': 'Play Beat',
      'audio.stopBeat': 'Stop Beat',
      'audio.loadingBtn': 'Loading...',
      'audio.builtInHeading': 'Teck-Zilla Break Loops',
      'audio.autoBpm': 'Auto-BPM',
      'audio.autoSwitchOn': 'Auto-Switch: ON',
      'audio.autoSwitchOff': 'Auto-Switch: OFF',
      'audio.autoSwitchTitle': 'Automatically drop the next Teck-Zilla break on each new round',
      'audio.syncOn': 'Timer Sync: ON',
      'audio.syncOff': 'Timer Sync: OFF',
      'audio.syncTitle': 'Auto-start break when Round 1 starts and pause when timer stops',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'SFX Vol',
      'audio.beatVol': 'Break Vol',
      'audio.speedLabel': 'Break Pitch / Speed',

      'history.title': 'Battle History',
      'history.logged': '{count} logged',
      'history.cypherTime': 'cypher time',
      'history.export': 'Export',
      'history.clear': 'Clear',
      'history.empty': 'Completed lab rounds, 1v1 battles, and 7-to-Smoke results will log here.',
      'history.soloTitle': 'Solo Lab — Round {round}',
      'history.soloDetail': '{ep} vibe • {sec}s work',
      'history.battleDetail': '1v1 Battle • {count} {unit} each',
      'history.smokeDoneTitle': '7-to-Smoke — 25:00 Complete',
      'history.smokeTimeUpNone': '25:00 time up • No points scored',
      'history.smokeTimeUpTie': '25:00 tie: {names} ({score} pts)',
      'history.smokeTimeUpWinner': '25:00 winner: {name} ({score} pts)',
      'history.smokeChampTitle': '👑 {name} — 7-to-Smoke Champion',
      'history.smokeChampDetail': '7 pts in {count} {unit}',

      'confirm.resetSmoke': 'Reset all 7-to-Smoke scores and the 25:00 clock?',
      'confirm.clearHistory': 'Clear all saved battle history entries?',

      'help.title': 'Quick Guide — B-Boy Zilla',
      'help.close': 'Close',
      'help.soloTitle': '1. Solo Lab',
      'help.soloBody': 'Drill stamina with alternating work and rest rounds. Pick a preset or enter a custom duration (10–300s), and enable a 3s or 5s Count-In to get back to the floor before Round 1 drops.',
      'help.battleTitle': '2. 1v1 Battle',
      'help.battleBody': 'Run head-to-head battles with configurable rounds per dancer and swap countdowns. Type custom names in Dancer A / Dancer B and press Enter to save.',
      'help.smokeTitle': '3. 7-to-Smoke Rotation Queue',
      'help.smokeBody': 'Tap Holder +1, Chal +1, or Tie to rotate all 8 dancers automatically alongside the 25:00 battle clock. Click any name in the queue list to rename a dancer, or tap Undo to fix a call.',
      'help.deckTitle': '4. Break Deck Mixer (B-Boy Zilla Sound Station)',
      'help.deckBody': 'Play any of the 14 gapless Teck-Zilla break loops offline. Adjust tempo/pitch (0.85x–1.15x), use Auto-Switch to drop a fresh break every round, or turn on Timer Sync so the beat starts and pauses with the timer.',
      'help.displayTitle': '5. Cypher Display & Shortcuts',
      'help.displayBody': 'Tap Cypher Display (or press F) for a fullscreen TV/projector view with an on-stage beat switcher. Keys: Space (Start/Pause), N (Skip), R (Reset), M (Mute SFX), B (Play/Stop Beat), F (Display).',

      'feedback.title': 'Send Trial Feedback',
      'feedback.subtitle': 'Help improve B-Boy Zilla before official launch — report bugs, audio issues, or feature ideas.',
      'feedback.categoryLabel': 'Topic',
      'feedback.catBug': 'Bug / Audio',
      'feedback.catFeature': 'Feature Idea',
      'feedback.catGeneral': 'General',
      'feedback.messageLabel': 'Your Feedback',
      'feedback.messagePlaceholder': 'What worked well, or what broke? (e.g. phone model, audio lag, timer suggestion...)',
      'feedback.nameLabel': 'Name / B-Boy Handle (optional)',
      'feedback.namePlaceholder': 'e.g. B-Boy / B-Girl Name',
      'feedback.contactLabel': 'Email or IG (optional)',
      'feedback.contactPlaceholder': 'If you want a reply',
      'feedback.diagNote': 'Automatically includes device type, active mode, and active break to help fix bugs faster.',
      'feedback.send': 'Send Feedback',
      'feedback.sending': 'Sending...',
      'feedback.success': 'Thank you! Your feedback has been sent to Teck-Zilla.',
      'feedback.offline': 'You are offline. Reconnect to the internet to send feedback.',
      'feedback.notConfigured': 'Feedback endpoint is not configured yet. Add your Formspree ID in js/config.js.',
      'feedback.emptyError': 'Please enter a short message before sending.',
      'feedback.sendError': 'Could not send right now. Please try again in a moment.'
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
      'header.help': 'Guide Rapide',
      'header.feedback': 'Avis',

      'tooltip.installApp': 'Installer l’application B-Boy Zilla',
      'tooltip.cypherDisplay': 'Mode Grand Écran / Projecteur (F)',
      'tooltip.mute': 'Activer / Couper les effets sonores (M)',
      'tooltip.tapTempo': 'Tapez en rythme pour caler le BPM',
      'tooltip.exportHistory': 'Télécharger l’historique en JSON',
      'tooltip.help': 'Ouvrir le Guide Rapide (?)',
      'tooltip.feedback': 'Envoyer un avis sur le test à Teck-Zilla',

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
      'ep.offlineCaption': 'Vous êtes hors-ligne. Lancez l’un des 14 breaks Teck-Zilla intégrés dans la Platine Breaks.',
      'ep.openOnBandcamp': 'Ouvrir l’EP sur Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': 'Battle 1v1',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Quitter [Esc]',
      'display.prevBeat': 'Beat Précédent',
      'display.nextBeat': 'Beat Suivant',
      'display.groupBreaks': 'Breaks B-Boy Zilla',

      'timer.ready': 'PRÊT',
      'timer.countIn': 'PRÉPARE-TOI !',
      'timer.countInSub': 'Départ imminent...',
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
      'controls.countInLabel': 'Décompte :',
      'controls.off': 'Off',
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

      'audio.title': 'Break Deck Mixer',
      'audio.sourceStation': 'B-Boy Zilla Sound Station',
      'audio.loading': 'Chargement de {name}...',
      'audio.loadError': 'Impossible de charger {name}{reason}',
      'audio.playBeat': 'Jouer Beat',
      'audio.stopBeat': 'Arrêter Beat',
      'audio.loadingBtn': 'Chargement...',
      'audio.builtInHeading': 'Boucles Breaks Teck-Zilla',
      'audio.autoBpm': 'BPM Auto',
      'audio.autoSwitchOn': 'Auto-Change : ON',
      'audio.autoSwitchOff': 'Auto-Change : OFF',
      'audio.autoSwitchTitle': 'Changer automatiquement de break Teck-Zilla à chaque nouveau passage',
      'audio.syncOn': 'Synchro Chrono : ON',
      'audio.syncOff': 'Synchro Chrono : OFF',
      'audio.syncTitle': 'Lancer le break automatiquement au Round 1 et le couper à l’arrêt',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'Vol SFX',
      'audio.beatVol': 'Vol Beat',
      'audio.speedLabel': 'Vitesse / Pitch du Break',

      'history.title': 'Historique des Battles',
      'history.logged': '{count} enregistrés',
      'history.cypherTime': 'en cypher',
      'history.export': 'Exporter',
      'history.clear': 'Effacer',
      'history.empty': 'Les passages Solo Lab, battles 1v1 et résultats 7-to-Smoke apparaîtront ici.',
      'history.soloTitle': 'Solo Lab — Passage {round}',
      'history.soloDetail': 'Ambiance {ep} • {sec}s',
      'history.battleDetail': 'Battle 1v1 • {count} {unit} chacun',
      'history.smokeDoneTitle': '7-to-Smoke — 25:00 Terminé',
      'history.smokeTimeUpNone': '25:00 écoulé • Aucun point marqué',
      'history.smokeTimeUpTie': 'Égalité 25:00 : {names} ({score} pts)',
      'history.smokeTimeUpWinner': 'Vainqueur 25:00 : {name} ({score} pts)',
      'history.smokeChampTitle': '👑 {name} — Champion 7-to-Smoke',
      'history.smokeChampDetail': '7 pts en {count} {unit}',

      'confirm.resetSmoke': 'Réinitialiser tous les scores 7-to-Smoke et le chrono 25:00 ?',
      'confirm.clearHistory': 'Effacer tout l’historique des battles enregistré ?',

      'help.title': 'Guide Rapide — B-Boy Zilla',
      'help.close': 'Fermer',
      'help.soloTitle': '1. Solo Lab',
      'help.soloBody': 'Enchaînez passages et repos pour l’endurance. Choisissez une durée (10–300s) et activez un Décompte de 3s ou 5s pour vous placer sur le sol avant le début.',
      'help.battleTitle': '2. Battle 1v1',
      'help.battleBody': 'Gérez des battles 1v1 avec passages configurables et temps de changement. Saisissez les noms dans Danseur A / Danseur B puis appuyez sur Entrée.',
      'help.smokeTitle': '3. File 7-to-Smoke',
      'help.smokeBody': 'Cliquez sur Tenant +1, Chal +1 ou Égalité pour faire tourner les 8 danseurs avec le chrono de 25:00. Cliquez sur un nom pour le modifier ou sur Annuler en cas d’erreur.',
      'help.deckTitle': '4. Break Deck Mixer (B-Boy Zilla Sound Station)',
      'help.deckBody': 'Jouez les 14 breaks sans coupure de Teck-Zilla hors-ligne. Ajustez la vitesse (0.85x–1.15x), activez Auto-Change pour changer de break à chaque passage ou Synchro Chrono pour lier le beat au chrono.',
      'help.displayTitle': '5. Mode Projecteur & Raccourcis',
      'help.displayBody': 'Cliquez sur Mode Projecteur (ou F) pour le plein écran TV/vidéoprojecteur avec sélecteur de beat. Touches : Espace (Lancer/Pause), N (Suivant), R (Réinit.), M (Muet), B (Beat), F (Projecteur).',

      'feedback.title': 'Envoyer un Avis (Test)',
      'feedback.subtitle': 'Aidez à améliorer B-Boy Zilla avant le lancement — signalez un bug, un souci audio ou une idée.',
      'feedback.categoryLabel': 'Sujet',
      'feedback.catBug': 'Bug / Audio',
      'feedback.catFeature': 'Idée',
      'feedback.catGeneral': 'Général',
      'feedback.messageLabel': 'Votre Message',
      'feedback.messagePlaceholder': 'Qu’est-ce qui marche bien ou pose problème ? (modèle de téléphone, audio, chrono...)',
      'feedback.nameLabel': 'Nom / Blase (optionnel)',
      'feedback.namePlaceholder': 'ex. Nom B-Boy / B-Girl',
      'feedback.contactLabel': 'Email ou IG (optionnel)',
      'feedback.contactPlaceholder': 'Si vous souhaitez une réponse',
      'feedback.diagNote': 'Inclut automatiquement votre appareil, mode actif et break en cours pour corriger les bugs plus vite.',
      'feedback.send': 'Envoyer',
      'feedback.sending': 'Envoi...',
      'feedback.success': 'Merci ! Votre avis a bien été envoyé à Teck-Zilla.',
      'feedback.offline': 'Vous êtes hors-ligne. Reconnectez-vous à Internet pour envoyer votre message.',
      'feedback.notConfigured': 'Le lien Formspree n’est pas encore configuré dans js/config.js.',
      'feedback.emptyError': 'Veuillez écrire un court message avant d’envoyer.',
      'feedback.sendError': 'Envoi impossible pour le moment. Veuillez réessayer.'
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
      'header.help': 'Guía Rápida',
      'header.feedback': 'Opinión',

      'tooltip.installApp': 'Instalar la app B-Boy Zilla',
      'tooltip.cypherDisplay': 'Modo Pantalla Grande / Proyector (F)',
      'tooltip.mute': 'Activar / Silenciar efectos de sonido (M)',
      'tooltip.tapTempo': 'Pulsa al ritmo para igualar el BPM',
      'tooltip.exportHistory': 'Descargar historial en JSON',
      'tooltip.help': 'Abrir Guía Rápida (?)',
      'tooltip.feedback': 'Enviar comentarios de prueba a Teck-Zilla',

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
      'ep.offlineCaption': 'Estás sin conexión. Reproduce cualquiera de los 14 breaks de Teck-Zilla integrados abajo.',
      'ep.openOnBandcamp': 'Abrir EP en Bandcamp ↗',

      'mode.solo': 'Solo Lab',
      'mode.1v1': 'Batalla 1v1',
      'mode.7tosmoke': '7-to-Smoke',

      'display.exit': 'Salir [Esc]',
      'display.prevBeat': 'Beat Anterior',
      'display.nextBeat': 'Beat Siguiente',
      'display.groupBreaks': 'Breaks B-Boy Zilla',

      'timer.ready': 'LISTO',
      'timer.countIn': '¡PREPÁRATE!',
      'timer.countInSub': 'Entrando...',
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
      'controls.countInLabel': 'Previo:',
      'controls.off': 'Off',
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

      'audio.title': 'Break Deck Mixer',
      'audio.sourceStation': 'B-Boy Zilla Sound Station',
      'audio.loading': 'Cargando {name}...',
      'audio.loadError': 'No se pudo cargar {name}{reason}',
      'audio.playBeat': 'Poner Beat',
      'audio.stopBeat': 'Parar Beat',
      'audio.loadingBtn': 'Cargando...',
      'audio.builtInHeading': 'Breaks de Teck-Zilla',
      'audio.autoBpm': 'BPM Auto',
      'audio.autoSwitchOn': 'Auto-Cambio: ON',
      'audio.autoSwitchOff': 'Auto-Cambio: OFF',
      'audio.autoSwitchTitle': 'Cambiar automáticamente al siguiente break de Teck-Zilla en cada ronda nueva',
      'audio.syncOn': 'Sincro Reloj: ON',
      'audio.syncOff': 'Sincro Reloj: OFF',
      'audio.syncTitle': 'Iniciar el break automáticamente en Ronda 1 y pausarlo al detener el reloj',
      'audio.tempo': 'Tempo',
      'audio.tap': 'TAP',
      'audio.sfxVol': 'Vol SFX',
      'audio.beatVol': 'Vol Beat',
      'audio.speedLabel': 'Velocidad / Pitch del Break',

      'history.title': 'Historial de Batallas',
      'history.logged': '{count} guardados',
      'history.cypherTime': 'de cypher',
      'history.export': 'Exportar',
      'history.clear': 'Borrar',
      'history.empty': 'Aquí se guardarán tus rondas Solo Lab, batallas 1v1 y resultados de 7-to-Smoke.',
      'history.soloTitle': 'Solo Lab — Ronda {round}',
      'history.soloDetail': 'Vibra {ep} • {sec}s',
      'history.battleDetail': 'Batalla 1v1 • {count} {unit} c/u',
      'history.smokeDoneTitle': '7-to-Smoke — 25:00 Completado',
      'history.smokeTimeUpNone': '25:00 agotado • Sin puntos',
      'history.smokeTimeUpTie': 'Empate 25:00: {names} ({score} pts)',
      'history.smokeTimeUpWinner': 'Ganador 25:00: {name} ({score} pts)',
      'history.smokeChampTitle': '👑 {name} — Campeón 7-to-Smoke',
      'history.smokeChampDetail': '7 pts en {count} {unit}',

      'confirm.resetSmoke': '¿Reiniciar todos los puntos del 7-to-Smoke y el reloj de 25:00?',
      'confirm.clearHistory': '¿Borrar todo el historial de batallas guardado?',

      'help.title': 'Guía Rápida — B-Boy Zilla',
      'help.close': 'Cerrar',
      'help.soloTitle': '1. Solo Lab',
      'help.soloBody': 'Entrena resistencia alternando rondas y descansos. Elige un tiempo (10–300s) y activa un Previo de 3s o 5s para posicionarte antes de empezar.',
      'help.battleTitle': '2. Batalla 1v1',
      'help.battleBody': 'Organiza batallas 1v1 con rondas por bailarín y cuenta de cambio. Escribe los nombres en Bailarín A / Bailarín B y pulsa Enter.',
      'help.smokeTitle': '3. Fila 7-to-Smoke',
      'help.smokeBody': 'Pulsa Defensor +1, Retador +1 o Empate para rotar a los 8 bailarines junto al reloj de 25:00. Haz clic en cualquier nombre para editarlo o en Deshacer si te equivocas.',
      'help.deckTitle': '4. Break Deck Mixer (B-Boy Zilla Sound Station)',
      'help.deckBody': 'Reproduce los 14 breaks continuos de Teck-Zilla sin conexión. Ajusta la velocidad (0.85x–1.15x), activa Auto-Cambio para rotar break en cada ronda o Sincro Reloj para iniciar el beat con el cronómetro.',
      'help.displayTitle': '5. Modo Proyector y Atajos',
      'help.displayBody': 'Pulsa Modo Proyector (o F) para pantalla completa en TV/proyector con selector de beats. Teclas: Espacio (Iniciar/Pausa), N (Saltar), R (Reiniciar), M (Silencio), B (Beat), F (Proyector).',

      'feedback.title': 'Enviar Comentarios (Prueba)',
      'feedback.subtitle': 'Ayuda a mejorar B-Boy Zilla antes del lanzamiento — reporta errores, audio o ideas.',
      'feedback.categoryLabel': 'Tema',
      'feedback.catBug': 'Error / Audio',
      'feedback.catFeature': 'Idea',
      'feedback.catGeneral': 'General',
      'feedback.messageLabel': 'Tu Mensaje',
      'feedback.messagePlaceholder': '¿Qué funcionó bien o qué falló? (teléfono, audio, cronómetro...)',
      'feedback.nameLabel': 'Nombre / Apodo (opcional)',
      'feedback.namePlaceholder': 'ej. Nombre B-Boy / B-Girl',
      'feedback.contactLabel': 'Email o IG (opcional)',
      'feedback.contactPlaceholder': 'Si deseas respuesta',
      'feedback.diagNote': 'Incluye automáticamente tu dispositivo, modo activo y break actual para resolver fallos más rápido.',
      'feedback.send': 'Enviar',
      'feedback.sending': 'Enviando...',
      'feedback.success': '¡Gracias! Tus comentarios se han enviado a Teck-Zilla.',
      'feedback.offline': 'Estás sin conexión. Conéctate a Internet para enviar tus comentarios.',
      'feedback.notConfigured': 'El enlace de Formspree aún no está configurado en js/config.js.',
      'feedback.emptyError': 'Escribe un mensaje corto antes de enviar.',
      'feedback.sendError': 'No se pudo enviar ahora. Inténtalo de nuevo en un momento.'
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
