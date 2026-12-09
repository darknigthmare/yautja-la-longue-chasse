# Réserve V2 — preuves de capture et de largage

Le code de la recette finale est lié au commit local `fcd8b98ac0a83e584131f70265d0875e2ffb2bd9`, reporté sur l’intégration `5ea6c7ac5ab75a9f8e260f8630662b085b685aa6`. Le [lien aux sources](source-binding.json) vérifie les **906 fichiers exécutés** et constate l’absence de changement du code Réserve exécuté depuis ce gel. La publication ajoute cette documentation et les preuves. Deux commits d’intégration supplémentaires ont été conservés jusqu’à `f394b320820891b47d95173e8d775486f92fd851` ; leurs chemins sont recensés dans le même lien aux sources. Aucun des 906 fichiers de la recette ni aucun module Réserve exécuté ne change dans ce rapprochement.

## Résultats locaux sur le lot intégré

| Vérification | Résultat et preuve |
| --- | --- |
| Catalogue et panneau | [24/24](validation/integrated-catalogue-panel-tests.log) |
| Configurations, Endgame et déploiement | [31/31](validation/integrated-source-deployment-tests.log) |
| Source physique, équipements natifs, admission et callbacks GameClient | [36/36](validation/integrated-physical-writer-tests.log) |
| **Total distinct** | **91 cas ; les rejeux antérieurs ne sont pas additionnés** |
| Recette ordinateur et mobile | [39 contrôles, aucune exception et aucune ressource manquante](browser-attempt6/report.json) |
| Sources et assets de la recette | 906 sources, 154 assets natifs et deux bundles hachés ; aucune modification pendant l’exécution |
| Comparaison historique contre l’intégration | [33 parcours, 12 027 instantanés et 11 984 ticks identiques](validation/integrated-legacy-comparison.json) |
| Lint des modules source ciblés | [Passage local réussi](validation/integrated-source-lint.log) ; [rendu et recette ciblés également réussis](validation/integrated-ui-recipe-lint.log). Lint global et TypeScript attribués à la CI de publication |

Le [rapport de validation](../../gameplay/reserve-capture-and-deployment-v2-validation-20261209.md) décrit les limites et l’[audit de couverture](../../gameplay/reserve-capture-coverage-v2-20261209.md) détaille les 755 profils. Les 528 profils ouvrables ont tous été montés et restaurés à l’identique ; les captures intégrales jouées sont les représentants nommés dans le rapport. Ces nombres ne désignent pas 755 espèces ni autant de campagnes jouées.

## Images de la recette finale

- [Caisse sous parachute](browser-attempt6/desktop-cargo-parachute.jpg).
- [Chasseur et caisse sous leurs voiles](browser-attempt6/desktop-hunter-parachute.jpg).
- [Réception et préparation avant la chasse](browser-attempt6/desktop-hunter-landing-ready.jpg).
- [Transfert vers le terrain](browser-attempt6/desktop-handoff-field.jpg).
- [Réessai de sauvegarde sur mobile](browser-attempt6/mobile-airdrop-quota-retry.jpg).
- [Arrivée mobile en mouvements réduits](browser-attempt6/mobile-reduced-motion-handoff.jpg).

Ces images sont produites par le renderer du jeu. La recette monte les composants de capture et de Réserve, leurs reducers et le writer réels ; elle ne monte pas GameClient complet. Les callbacks GameClient sont exercés séparément. Le pilote lit une copie des coordonnées pour émettre ses entrées ; aucun corps, filet ou reçu n’est injecté. Les clips et prérequis de campagne des fixtures sont déclarés dans les scripts et le rapport.

## Conservation des diagnostics

Les journaux des tentatives 1 à 5 et les répertoires d’images `browser-attempt2` à `browser-attempt5` sont conservés sans réécriture de leurs résultats. La première tentative ne possède que son journal, puisqu’elle a été interrompue avant les premiers contrôles. Ils documentent notamment une interruption 137, deux erreurs de ciblage du harnais, le champ vide ajouté à tort lors de la reprise, puis un crash de renderer mobile. Le passage 6 utilise un processus Chromium neuf par scénario et réussit les deux parcours ; cette observation ne prouve pas à elle seule une cause système unique du crash précédent.

## Reproduction

La recette navigateur est `scripts/qa-reserve-capture-browser-v2.mjs`. Elle accepte `RESERVE_QA_CHROMIUM` pour l’exécutable et `RESERVE_CAPTURE_QA_OUTPUT` pour sa sortie. Ses préparations et sa référence de saut tournent dans `scripts/qa-reserve-capture-worker-v2.mjs`. La comparaison historique utilise `scripts/qa-reserve-canopy-legacy.mjs` avec la base ci-dessus et les options `--include-canopy --include-continuation`.

Le workflow `.github/workflows/reserve-hunt-tactics.yml` conserve ses gates antérieurs, ajoute les nouvelles suites et la recette, et matérialise les chemins natifs nécessaires. Le résultat CI doit être lu sur le commit distant publié ; aucun résultat CI n’est déduit des seuls passages locaux.
