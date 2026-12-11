# V280 — continuité audio et visage de The Isles

État : code gelé pour intégration root. Base `0d4edafb8f22e1d61247e94b7f127600c6ca77c8`.

## Correctifs

### isles-audio-live-loop-ownership

Cached scene keys suppressed beds, vehicle loops and pad after native pause, and after an initial refused autoplay unlock.

Require the actual owned scene channel to be playing before using same-key suppression; paused updates/cues are ignored and stride accumulation resets. Existing GameSceneAudio generation protects pending unlock.

### isles-vehicle-stereo

Rotor pan existed only in diagnostics; neither vehicle group routed through an actual stereo panner.

Update one shared spatial output per engine/rotor from the current listener yaw and nearest source. No source recreation for a position or yaw change at the same gain step.

### isles-music-volume

Synth pad/pulse used the effects bus and a capped gain ratio; effects=0 silenced music despite musicVolume>0. Volume changes also rebuilt pad sources.

Optional GameAudio.createSceneAudio({bus:music}); effects remains the default. Pad and beat own music-bus channels, with original authored recipe gains.

### isles-legacy-face-lifecycle

A legacy V269 facial event seen or interrupted during pause/death/staleness/missing presentation kept its simulation anchor and could animate on return.

Keep its sequence watermark while clearing the playable anchor. Only a new event/session can create a fresh anchor. Current V270 receipt projection and original curves remain independent.

## Résultats

| Contrôle | Avant | Après |
| --- | --- | --- |
| Nouveaux tests audio | 1/7 | 7/7 |
| Nouveaux tests visage | 1/6 | 6/6 |
| Régressions ciblées (11 suites) | — | 100/100 |
| Chromium natif : activation, pause, PCM stéréo, musique | 6/13 | 13/13 |
| ESLint (3 sources) | — | exit 0 |

Le contrôle Chromium exécute les classes de production. Le premier chargement part du parser HTML sans activation ; le déverrouillage vient ensuite d’un vrai clic DOM. Les autres cas utilisent les vrais AudioContext.suspend/resume et AnalyserNode. L’inventaire d’enregistrements optionnels est vide pour isoler les synthèses originales. Aucun scénario UI complet des Îles ni validation artistique n’est déclaré.

Le signal musical avec effets à zéro est 0.0024031620819068775 RMS ; musique à zéro donne 0 RMS ; après pause/reprise, 0.0022505548442119648 RMS. Les moteurs et rotors changent réellement de canal en conservant leurs sources ; leur retrait donne 0 sur les deux canaux.

## Reproduction

Dans le dépôt, lancer les deux nouveaux fichiers de tests avec `node --test`. Le script Chromium accepte CHROMIUM_PATH (ou argv[2]), QA_ISLES_AUDIO_V280_OUT (ou argv[3]), QA_ISLES_AUDIO_V280_ROOT pour son exécution depuis ce répertoire externe, et QA_ISLES_AUDIO_V280_REF/argv[4] pour reproduire une source historique. Sa racine par défaut est relative au futur chemin production/phg-mimicry-arsenal-20261210/v280/audio/.

Les anciens essais de harnais restent archivés, mais ils ne participent pas aux totaux ci-dessus. La passe TypeScript stricte est laissée à l’intégration root.

## Empreintes gelées

| Chemin | SHA-256 |
| --- | --- |
| app/game/sound.ts | `6b9383109dec0eee651e03f9c85ca405c58d32125e43b16331c945864e999fd1` |
| app/game/isles/islesAudioEngineV1.ts | `da6a2be745fc1b93c624a4af578a70ef095dc773ad8851be740c256d61adf3d9` |
| app/game/isles/islesRemoteHunterV269.ts | `486813690c1dcebea0e7e6c72350a17af0dd5dd1086e15f68882450de5771bff` |
| tests/isles-audio-continuity-v280.test.mjs | `7b891e6e05ba8ec3975ffb56aecdcc3c8e97bd92d25d75e0a78be67e43ce50f0` |
| tests/isles-face-continuity-v280.test.mjs | `eb50e015f3cfea786b995b1160aa83a05644eaafc97b714088eefa220e854e5d` |
