# Recette — suite culturelle du 5 décembre 2026

## Code concerné

Cette recette accompagne [le rapport de correction](../../campagne/culture-yautja/CORRECTIONS_DU_JEU_20261205_RETOURS_ET_PREUVES.md), sur la PR #236. La base du lot est `28a9230fd552076ea8c163e5cddd101fc51d84e2`. La vérification finale a été exécutée à partir de `HEAD` `9ebdb7737929b49621e655a0ea26a3017365702d`, avec le complément distant `5bd67a483d88c836d65201027cdbaa72b83e805c` fusionné dans l'arbre de travail ; les rapports de recette indiquent les empreintes exactes des sources utilisées. Les dépendances restent celles du lockfile du dépôt.

Les contrôles portent sur les comportements corrigés et leurs raccords : première observation V69, consignes après médicomp, attribution et reprise du chien en chasse, tribunal et retour de réparation, capture et attribution dans le monde natal, effondrement et retour durable d'une traversée.

## Tests natifs

**459 tests réussis sur 459, dans 34 fichiers, aucun échec ni test ignoré**, après intégration des commits `e5ddcc5`, `b5e5943` et `5bd67a4`. Le bilan est enregistré dans [native-verification.json](native-verification.json) et la sortie dans [native-tests.log](native-tests.log). Les sources sont restées identiques pendant cette exécution. Les lots antérieurs de 304 puis 368 tests ne s'ajoutent pas à ce total.

Les groupes couvrent l'observation V69, les chiens et compagnons, les prises et rites, le tribunal et ses transactions, les vrais callbacks de départ/retour, le monde natal, le règlement atomique, les contrats, les dialogues à bord, la résidence des compagnons et les conséquences de la réserve.

Commande exacte du lot final, avec les arguments et leur ordre consignés dans `native-verification.json` :

```sh
node --experimental-strip-types --test --test-reporter=spec --test-concurrency=1 \
  tests/first-hunt-solo-v69.test.mjs tests/campaign-solo-v69.test.mjs tests/solo-save-v69.test.mjs \
  tests/hunt-insertion.test.mjs tests/hunting-hounds-v147.test.mjs tests/hunt-hound-runtime-v147.test.mjs \
  tests/hunt-melee-combat.test.mjs tests/hunt-contact-runtime.test.mjs tests/mission-honor-rules.test.mjs \
  tests/honor-tribunal-v147.test.mjs tests/tribunal-reparation-save.test.mjs tests/earth-hunt-tribunal.test.mjs \
  tests/game-client-ship-flow.test.mjs \
  tests/homeworld-open-world-v225.test.mjs tests/open-world-life-v227.test.mjs \
  tests/homeworld-wilds-v229.test.mjs tests/homeworld-culture-20261205.test.mjs \
  tests/open-travel-settlement-v229.test.mjs tests/homeworld-contracts-v68-integration.test.mjs \
  tests/homeworld-region-return-v68.test.mjs tests/mobility-integration.test.mjs \
  tests/endgame-culture-v18.test.mjs tests/endgame-hunt-captures-v221.test.mjs tests/endgame-v213.test.mjs \
  tests/hunt-group-culture-v18.test.mjs tests/homeworld-wilds-culture-v17.test.mjs \
  tests/tribunal-reparation-hunt-v147.test.mjs tests/homeworld-contract-narrative-v70.test.mjs \
  tests/clan-ship-hunt-dialogue.test.mjs tests/clan-ship-voices-v19.test.mjs \
  tests/companion-residence.test.mjs tests/endgame-consequences-v19.test.mjs \
  tests/hunt-culture-v19.test.mjs tests/reserve-tribunal-culture-v19.test.mjs
```

Les suites de raccord exécutent les fonctions de production, notamment les vrais callbacks extraits de `GameClient`, les réducteurs de campagne, les validateurs d'import et la persistance locale. Elles utilisent des refus d'écriture et des reprises pour vérifier ce qui a réellement été confirmé sur le support durable.

## Recettes navigateur

**17 scénarios réussis sur 17**, avec Chromium 153.0.8010.0, et **26 captures**, après réexécution séquentielle des trois recettes sur l'arbre intégrant `5bd67a4`. Aucun débordement horizontal ni erreur JavaScript/HTTP n'a été observé dans ces parcours. Le [contrôle agrégé des empreintes](browser-verification-5bd67a.json) vérifie **445 sources uniques et les 26 captures**, sans différence avec les fichiers utilisés pour ces rapports.

| Recette | Résultat | Captures | Parcours exercés | Rapport |
| --- | --- | --- | --- | --- |
| Tribunal | 6/6 | 10 | Accusation sans charge, réparation sans reçu, présentation d'un retour recevable, rechargement ; 1 200 × 900 et 390 × 844. | [Rapport](tribunal/README.md) et [résultats](tribunal/verification.json). |
| Monde natal | 5/5 | 5 | Capture vivante, effondrement au village ou dans un danger, ordres du chien depuis les Forges ; 1 100 px et 390 px. | [Résultats et empreintes](openworld/results.json). |
| Retour de traversée | 6/6 | 11 | Porte refusée puis continuation, retour vide, quota et relecture refusée au retour et à la porte ; 390 px. | [Rapport](openworld-return/README.md) et [résultats](openworld-return/results.json). |

```sh
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-culture-tribunal-20261205.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-culture-openworld-20261205.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-culture-openworld-return-20261205.mjs
```

Les recettes montent les vrais composants React avec les réducteurs de production et vérifient les erreurs JavaScript, les erreurs HTTP et le débordement horizontal. Les captures sont relues visuellement. Le départ et le combat de la mission de réparation sont préparés dans la fixture tribunal ; les rencontres de capture et d'effondrement sont préparées dans celle du monde natal. Le chien part des Forges avec des commandes clavier jouées.

La recette de retour exerce le composant joué, la préparation du règlement et le vrai writer de sauvegarde dans le navigateur, avec injection du premier refus de quota ou de confirmation par relecture. Elle ne monte pas `GameClient` ni `MobilityGarage` ; les suites natives exercent leurs vrais callbacks et la persistance sociale. Le relevé figé, sa date, sa destination et l'ordre du chien au tick final restent identiques lors de la reprise.

## Vérification statique

**Le contrôle TypeScript global a réussi : code de sortie 0, aucun diagnostic**, avec le `tsconfig` du dépôt sur l'arbre intégré final. Le [rapport TypeScript](typecheck-verification.json) consigne la commande, la version du compilateur et la durée de 86,913 secondes. Il confirme également que les 1 975 sources du manifeste natif sont inchangées après ce contrôle.

```sh
node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit
```

**ESLint a validé 69 des 70 fichiers modifiés concernés, sans diagnostic sur ces 69 fichiers.** Le seul fichier non validé par ESLint est `app/game/GameClient.tsx` : son analyse s'est interrompue par épuisement de la mémoire JavaScript, avec le message `JavaScript heap out of memory`. Le [rapport ESLint](lint-verification.json) consigne les fichiers vérifiés, les sources inchangées et cette limite ; les traces des différentes tentatives sont conservées. Ce résultat ne constitue pas une réussite ESLint sur l'ensemble des 70 fichiers.

Le contrôle `git diff --check 5bd67a4` n'a signalé aucune erreur. Les rapports historiques restent conservés séparément.

Le [bilan final](final-verification.json) rapproche les rapports et leurs empreintes. Les espaces de fin de ligne des deux sorties ESLint contenant une erreur mémoire ont été retirés des versions lisibles ; les sorties originales sont conservées dans les archives `.raw.log.gz` correspondantes.

## Limites

Cette recette n'est pas un parcours intégral de la campagne, une construction de production de tous les assets, une validation artistique générale ou une mesure sur téléphone physique. Elle ne prétend pas résoudre les conflits préexistants entre la branche de la PR et sa branche de base, ni publier le jeu en production. Les limites de lore et de fonctionnalités restent celles du [rapport de correction](../../campagne/culture-yautja/CORRECTIONS_DU_JEU_20261205_RETOURS_ET_PREUVES.md).
