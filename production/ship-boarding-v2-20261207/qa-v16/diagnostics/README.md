# Diagnostics V16 antérieurs à la tentative navigateur 03

Ce dossier conserve les deux premiers essais navigateur **non qualifiés**, puis les logs des suites locales. Les huit pièces sont copiées sans modification ; `index.json` donne leur provenance, leur taille et les SHA-256 des originaux et des copies, vérifiés identiques. Les captures intermédiaires sont exclues. Aucune exécution supplémentaire n’a été réalisée pour constituer cette archive.

## Chronologie et portée

Toutes les heures ci-dessous sont en UTC, le 8 décembre 2026. Pour les deux logs Node, l’heure est celle de dernière modification du fichier, pas une heure de lancement attestée.

| Pièce | Heure / intervalle | Résultat conservé |
| --- | --- | --- |
| `integrated-tests-375-of-376.log` | 18:28:12 | 375 réussites sur 376, un échec ; durée 48,699 s |
| `art-tests-8-of-8.log` | 18:28:42 | 8 réussites sur 8 après matérialisation de la ressource ; durée 1,284 s |
| `browser-attempt-01/` | 18:29:23.312–18:31:18.734 | Échec de l’assertion du parcours, aucun groupe terminé |
| `browser-attempt-02/` | 18:35:22.954–18:39:40.471 | Parcours natif réussi, puis timeout au désarmement ; un groupe terminé |

Chaque dossier navigateur contient le `result.json` original, `failure.png` et `run.log`. Les deux essais utilisent le rendu logiciel. Leurs rapports indiquent le checkout `1b221962caa98157764ec91f8ea2d58dbb36d756` et les empreintes des fichiers réellement utilisés dans l’arbre de travail V16 ; le commit seul ne décrit donc pas toutes les sources exécutées.

## Causes établies et limites

**Suite intégrée.** L’unique échec est un `ENOENT` lors de la lecture de `public/game/ship-interior/v21/door-frame.webp`, porte existante réutilisée mais absente du checkout local. Après matérialisation, les huit tests d’art réussissent. Ce second log porte sur ces huit tests : il ne constitue pas une nouvelle exécution complète des 376 tests.

**Tentative 01 — prérequis du montage.** Le joueur est placé sur la passerelle moteur avant la phase d’extraction. Dans `app/game/HuntCanvas.tsx`, `updatePlayer` limite réellement sa position lorsque `!state.boss.active && state.phase !== "extraction"`, avec `maximumX = state.world.bossArena.x - 90`. Ici cette limite vaut 3970. Le rapport montre ensuite le joueur à `x=3970`, `y=508`, au plancher, en phase `tracking` ; descente et passage au sol observés, mais aucune montée. Cette divergence vient des prérequis du fixture, pas d’un défaut démontré de navigation. Le montage suivant appelle `prepareExtraction()` une seule fois avant `arrangeDeckJourney()`, puis `arrangeExtractionPoint()` pour rejoindre l’interaction finale, en conservant la condition de production.

**Tentative 02 — délai atteint, cause précise non prouvée.** La navigation réelle entre passerelles réussit avec le même captif. Le test expire ensuite après 45 secondes murales en attendant `reactorDisarmedV5`. La pose finale satisfait les conditions de console : progression 1236, soit `armingAt - 24`, pieds à 624 comme le plancher, vitesses nulles, au sol ; aucune pause, aucun blocage de sauvegarde ni refus dans les checkpoints enregistrés.

Le désarmement natif exige 5,5 secondes continues de simulation. Le rendu avance lentement et `HuntCanvas` plafonne son delta par frame à 0,05 seconde : le délai mural est donc une explication plausible. Cependant, les 6,933 secondes natives écoulées depuis l’armement incluent d’autres opérations. L’entrée maintenue n’est pas tracée et l’observation finale intervient **après** `mouse.up()`, qui peut remettre le compteur de maintien à zéro. Cette archive ne prouve ni un délai insuffisant à lui seul, ni une entrée effectivement maintenue pendant 5,5 secondes, ni un défaut du mécanisme de production.

Les deux rapports ne consignent aucune erreur JavaScript, requête échouée ou ressource manquante. Cela ne transforme pas leurs parcours incomplets en qualification navigateur. Les résultats ultérieurs et la qualification finale appartiennent au rapport global V16.
