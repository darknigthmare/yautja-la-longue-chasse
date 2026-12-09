# Recette du mentorat et des vingt apprentis

## Périmètre observé

Le panneau `ApprenticeMentorshipPanelV2`, le réducteur de mentorat et la sauvegarde sont contrôlés par les vrais modules du projet. Les tests de domaine utilisent le vrai `applyMissionResult`, la résidence et la formation V23 des deux cadets historiques. La recette Chromium utilise une campagne de camp préparée et un rapport de chasse synthétique ; elle ne prétend pas avoir joué toute la chasse native ni traversé GameClient.

Les parcours couvrent les soixante combinaisons personne/enseignement des trois plans coopératifs. Le mentor et l'apprenti se déplacent distinctement ; les cloisons, signaux, distances, souffle et retour commun sont appliqués. La validation géométrique ne crée pas de leçon durable avant le débrief.

## Éléments de preuve

| Fichier | Ce qu'il établit |
| --- | --- |
| `mentorship-tests-final.log` | Tests ciblés des parcours, différences individuelles, recettes natives, accords, preuves fraîches, convalescence, droits judiciaires, sauvegardes et SSR |
| `mentorship-browser-report.json` | Boucle jouée avec vraies commandes du panneau ; écriture refusée ; reprise après rechargement ; retour, débrief et reprise d'accord ; vingt images chargées et zéro erreur JavaScript |
| `mentorship-desktop.png` | Les vingt candidats affichés avec leurs portraits et le dossier de Kaïra-Thal |
| `mentorship-mobile.png` | L'exercice à 390 pixels de largeur, sans débordement horizontal |
| `mentorship-return.png` | Le retour des deux acteurs avant la consignation durable |

Le rapport navigateur conserve les empreintes des quatre sources de production examinées. La capture de chaque portrait natif conserve séparément les paramètres de caméra, la recette du personnage, les empreintes des couches et celles du résultat dans `public/game/assets/life-paths-v2/apprentices/*.provenance.json`.

## Portraits et fidélité

Les vingt fichiers sont distincts : dix-sept images générées pour ces personnages originaux et trois rendus natifs. Vrakh-Sen conserve exactement `acolyteAppearanceV1("cadet-cendre")`. Vorr-Tek et Torek-Sa utilisent leurs recettes propres, composées avec les véritables modules et teintures existants. Chacun de ces trois rendus charge 46 ressources, sans ressource absente ni erreur du navigateur. Les trois cadrages ont été inspectés : biomask entier et buste visibles.

Les captures de Vorr et Torek sont des interprétations modulaires. Les portraits générés ne constituent pas une certification 1:1, un pack complet de sprites animés ou une intégration dans le trio d'expédition des dix-huit nouveaux apprentis. Ces derniers sont des apprentis de camp : leurs exercices utilisent le retour réel de chasse du mentor sans leur attribuer une participation fictive. Trois leçons ouvrent la préparation d'une épreuve personnelle ; elles ne donnent pas automatiquement le rang Blooded.

## Reproduction

```bash
node --max-old-space-size=700 --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/apprentice-mentorship-v2.test.mjs
node --max-old-space-size=512 scripts/qa-apprentice-mentorship-v2.mjs
node --max-old-space-size=512 scripts/render-existing-cadet-cendre-portrait-v2.mjs cadet-cendre
node --max-old-space-size=512 scripts/render-existing-cadet-cendre-portrait-v2.mjs apprentice-vorr
node --max-old-space-size=512 scripts/render-existing-cadet-cendre-portrait-v2.mjs apprentice-torek
```

Exécuter les recettes lourdes successivement. Le rendu peut récupérer les ressources suivies dans le commit courant lorsque le checkout est partiel ; il n'invente pas les fichiers manquants.
