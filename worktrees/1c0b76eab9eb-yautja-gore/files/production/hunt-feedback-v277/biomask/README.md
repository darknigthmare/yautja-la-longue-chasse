# V277 — Continuité de la mémoire sonore terminée

## Défaut reproduit avant correction

Base publiée : `16c05dc`. La banque vocale appelait systématiquement `stop()`
lors du choix d’une autre restitution ou d’une autre phrase. Même après la fin
réelle du fichier audio, ce chemin remplaçait l’état média par `stopped`.

Dans Chromium **158.0.8127.0**, après les **4.655083 secondes** du véritable
`releve-radio.mp3`, le lecteur était bien `ended: true` et `paused: true`.
Pourtant, choisir la restitution suivante produisait :

- « Empreinte mémorisée » → « Écoute interrompue » après une capture ;
- « Restitution terminée » → « Écoute interrompue » après une restitution ;
- le remplacement de **69 des 72 colonnes** de l’aperçu complet par la fenêtre
  de signal finale, avec disparition du cadre de mémorisation ;
- l’arrêt de l’analyse en cours à **35 %** dans la reproduction conservée.

Choisir une autre phrase enregistrée provoquait le même problème. À mouvements
réduits, la géométrie de l’aperçu restait fixe, mais le statut devenait également
« Écoute interrompue ». La mémoire enregistrée par le système de terrain restait
correcte : le défaut concernait sa présentation.

La première régression native comporte **6 cas : 5 échecs et 1 réussite**.
La vraie interruption d’une lecture active fonctionnait déjà.
Voir le [rapport baseline](baseline/report.json), la
[capture avant correction](baseline/02-capture-output-choice.png) et la
[copie exacte du runner alors exécuté](baseline/qa-biomask-continuity-v277.mjs.txt).
Cette copie est une archive de source, pas un point d’entrée à lancer depuis
le dossier de preuves. Son empreinte correspond à celle du rapport ; celle
du composant de production correspond au fichier publié dans `16c05dc`.

## Raccord

Dans [EarthCongoVoiceBank.tsx](../../../app/game/EarthCongoVoiceBank.tsx),
`stop()` conserve désormais les états terminaux `ended` et `failed`.
La sélection de la phrase ou de la sortie suivante ne change donc pas
rétroactivement le résultat de la lecture précédente. L’analyse après fin du
signal peut achever ses 720 ms existantes.

L’état et l’aperçu conservés restent attachés à **l’ancienne source réelle**.
Sélectionner « La relève » après la capture du guetteur ne représente pas une
nouvelle capture : le HUD continue de nommer « Le guetteur · 2/2 » et le lecteur
garde `guetteur-radio.mp3`. Une nouvelle source n’est ouverte qu’au prochain
appui explicite sur la lecture. Le même contrat vaut après une indisponibilité.

Les sessions encore actives ou mises en pause restent interrompues par un
changement de choix. Aucune durée, ressource audio, progression, transcription,
préférence, règle de capture ou méthode de calcul de l’enveloppe n’est modifiée.

## Vérification après correction

Le [runner V277](../../../scripts/qa-biomask-continuity-v277.mjs) utilise la
fixture V270 existante, la banque de production, le réducteur de terrain et les
MP3 originaux. Les événements de fin proviennent du vrai élément audio. Un
débit de lecture de 4× accélère certaines étapes ; aucun faux événement média
ni oscillateur de remplacement n’est injecté.

| Parcours final | Résultat |
| --- | --- |
| Capture terminée puis choix de sortie | Statut mémorisé, aperçu PCM, glyphes, rail, horloge et source identiques. |
| Restitution terminée puis choix de sortie | État terminé conservé, sans fausse interruption. |
| File B terminée puis choix d’une autre phrase | Ancienne source et titre explicites conservés ; sélection différente sans nouveau reçu. |
| Choix de sortie pendant une lecture active | Vraie interruption, média en pause et temps figé. |
| Choix de sortie pendant une pause manuelle | Session inachevée interrompue, sans reprise automatique. |
| Échec HTTP puis choix d’une autre phrase | Indisponibilité attribuée à l’ancienne source ; la lecture explicite ouvre la nouvelle et efface l’avertissement périmé. |
| 390 px, mouvements réduits et son coupé | État terminé et aperçu fixes, volume réel nul, sans balayage ni débordement horizontal. |
| Choix de sortie pendant l’analyse après fin | Analyse conservée jusqu’au statut mémorisé, sans seconde capture. |

**8/8 réussis** dans le [rapport final V277](qa/report.json).
Les 6 contrôles initiaux avaient également tous réussi après correction ; leur
[rapport intermédiaire](attempt01/report.json) est conservé. Les deux contrôles
supplémentaires portent sur la pause manuelle et l’attribution d’un échec après
changement de phrase.

Les trois parcours du runner V274 ont aussi été exécutés contre le code corrigé,
avec de nouvelles sorties V277 : **3/3 réussis**. Ils couvrent le réessai après
HTTP 503, l’échec du dernier extrait B et le changement de source pendant une
véritable attente de décodage. Voir le [rapport de continuité V274 réexécuté](lifecycle-v274/report.json).

Pour chacun de ces deux rapports finaux : **20 empreintes de sources**, **9 assets
réels**, **aucune erreur JavaScript de page** et **aucune ressource locale
manquante**. Les HTTP 503 sont délibérés. Les empreintes de sources ont été
comparées de nouveau au disque après les exécutions, sans écart.

ESLint ciblé du composant et du nouveau runner : **0 erreur**, **1 avertissement
préexistant** `@next/next/no-img-element` sur la vignette du composant. `git diff
--check` ne rapporte aucune erreur d’espacement.

## Captures inspectées

- [Capture complète avant le choix](qa/01-capture-complete.png).
- [Capture conservée après le choix](qa/02-capture-output-choice.png).
- [Restitution terminée conservée](qa/03-playback-output-choice.png).
- [Mouvements réduits et son coupé à 390 px](qa/04-reduced-muted-output-choice.png).

## Commandes exécutées

Depuis la racine du dépôt, avant le raccord :

```sh
CHROMIUM_EXECUTABLE=/tmp/chromium BIOMASK_QA_OUTPUT=production/hunt-feedback-v277/biomask/baseline node scripts/qa-biomask-continuity-v277.mjs
```

Après le raccord et l’ajout des deux contrôles complémentaires :

```sh
CHROMIUM_EXECUTABLE=/tmp/chromium BIOMASK_QA_OUTPUT=production/hunt-feedback-v277/biomask/qa node scripts/qa-biomask-continuity-v277.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium BIOMASK_QA_OUTPUT=production/hunt-feedback-v277/biomask/lifecycle-v274 node scripts/qa-biomask-audio-v274.mjs
./node_modules/.bin/eslint app/game/EarthCongoVoiceBank.tsx scripts/qa-biomask-continuity-v277.mjs
```

## Portée

Ces contrôles vérifient les composants de production dans une fixture navigateur
isolée. Ils n’attestent pas un parcours complet de campagne, Safari/iOS, une
validation artistique humaine ou une fidélité au film image par image. Les
preuves historiques V274, V275 et V276 sont préservées.
