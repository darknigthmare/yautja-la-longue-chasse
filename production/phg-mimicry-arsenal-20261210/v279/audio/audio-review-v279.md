# Revue audio V279 — fin réelle et interruption

Base : `145ab27bdcbde05a74589a08af264ba67c287207`.
Les quatre modules audio et le nouveau test sont gelés pour la validation globale.

## Défauts reproduits et corrigés

1. Les trois MP3 Congo terminent leur lecture bien avant la fenêtre de simulation de huit secondes. L’ancienne préécoute restait pourtant en état `playing` ; le premier clic sur le même extrait ne faisait qu’arrêter cet état périmé. Le canal expose désormais sa lecture effective, et le contrôleur le libère à la fin de ses sources. Le clic rafraîchit cet état avant de décider s’il faut arrêter ou rejouer.
2. Le reçu synthétique du cliquetis restait valide après la fin de toutes ses couches ; la priorité d’une autre vocalisation pouvait aussi survivre à ses sources. Les reçus et la priorité active suivent maintenant les sources réellement possédées. Le visage natif revient au repos sans reconstruire l’ancien cue de simulation.
3. Une suspension réelle de `AudioContext`, observée via le contrat du graphe propriétaire, invalidait le reçu vocal sans arrêter les sources. La reprise du transport rejouait donc la fin de ce son avec un reçu déjà nul. L’observation d’une indisponibilité annule et déconnecte désormais ces sources. Une reprise seule reste silencieuse.

## Résultats

- 66/66 tests ciblés, dont 11 cas V279. Le premier passage des dix cas initiaux donnait huit échecs et deux gardes déjà vertes.
- 7/7 vérifications Chromium OfflineAudioContext avec les trois vrais MP3 du projet, contre 0/7 avant le correctif. Durées PCM décodées : relève 4,655083 s ; pirogue 3,830750 s ; guetteur 4,010708 s.
- 8/8 vérifications d’interruption dans un AudioContext vivant, avec un AnalyserNode. Avant correction, le signal RMS après reprise restait à environ 0,08578 pour l’enregistrement de calibration et 0,02484 pour le rugissement synthétique. Après correction, les deux signaux sont exactement nuls.

Ces preuves vérifient le cycle de vie, les sources et le PCM effectivement rendu. Elles ne constituent ni une recette de l’interface HuntCanvas montée, ni une certification artistique.

## Reproduction portable

Les scripts sont prêts pour `production/phg-mimicry-arsenal-20261210/v279/audio/`. Leur racine par défaut est calculée depuis `import.meta.url`.

```bash
CHROMIUM_PATH=/path/to/chromium \
QA_MIMICRY_LIFECYCLE_V279_OUT=/tmp/preview-end.json \
node production/phg-mimicry-arsenal-20261210/v279/audio/verify-preview-end.mjs

CHROMIUM_PATH=/path/to/chromium \
QA_MIMICRY_INTERRUPTION_V279_OUT=/tmp/audio-interruption.json \
node production/phg-mimicry-arsenal-20261210/v279/audio/verify-audio-interruption.mjs
```

La variable optionnelle `QA_MIMICRY_LIFECYCLE_V279_REF` relit les quatre modules à un SHA historique avec `git show`, sans modifier le checkout. `QA_MIMICRY_LIFECYCLE_V279_ROOT` permet d’exécuter la copie préparatoire hors dépôt. Les arguments positionnels navigateur, sortie et SHA restent utilisables. Les rapports contiennent les SHA256 des sources, des prises et du bundle.

## Périmètre

Aucun changement des enregistrements, des enveloppes, des durées artistiques, de la cadence des pièges ou des numéros consommés. Les ports anciens sans interrogation de lecture effective gardent leur fenêtre bornée. Aucun changement de HuntCanvas, d’inventaire, de golden, de référence Git ou de publication effectué par cette revue.
