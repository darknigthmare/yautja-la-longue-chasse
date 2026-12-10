# Réserve V5 — clôture locale et preuves

Ce dossier accompagne la reprise de « Interface de chasse Réserve 3-Old » du 10 décembre 2026 et la publication du lot V5 dans la [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314). Le point de départ Git est `c1895947d6bd14afdb6126fe999bf6544f574d1d` ; les rapports enregistrent les empreintes des fichiers V5 alors présents dans l’arbre de travail. Ces empreintes, et non le seul HEAD de départ, identifient les sources exercées.

Le [compte rendu fonctionnel](../../gameplay/RESERVE_CONTINUATION_V5_2026-12-10.md) décrit les poses vivantes, les six corps Endgame, les protections V242, les contrôleurs de mobilité et la compatibilité des sauvegardes. L’[audit artistique](../../art/reserve-native-art-audit-v5-20261210.md) conserve les manquants.

## Résultats et portée

| Vérification | Résultat | Preuve et portée |
| --- | --- | --- |
| Campagne Node initiale | 492 tests, 480 réussis, 12 échoués | [Rapport original](initial/node-tests-result.json), [journal brut archivé](initial/node-tests-log.zip). Les échecs restent dans les preuves historiques. |
| Reprise habitats | 31/31 | [Journal](reprise/habitat-tests.log). Trois décors existants ont été matérialisés avec leurs octets Git ; les onze échecs d’absence locale sont résolus. |
| Reprise rendu | 34/34 | [Journal](reprise/renderer-v2-reprise.log). L’assertion obsolète en pourcentages a été remplacée par la source exacte, la cellule 256×192 et son échelle uniforme. |
| Consolidation Node | 12 échecs résolus, aucun échec connu restant | [Consolidation](verification-summary.json). 65 tests ont été rejoués ; les 492 tests distincts ne sont pas présentés comme une nouvelle exécution intégrale. Le renommage du test de rendu est explicitement enregistré. |
| Art DOM/Canvas et Endgame | 349/349, nouvelle exécution après correction de la fixture | [Rapport final](art/report.json), [journal](reprise/art-browser.log), [traces](art/played-traces.json). 18 captures, 979 sources et 49 ressources ; aucune erreur de page, ressource manquante ou modification pendant la recette. |
| Capture et dépose jouées | 39/39, exécution conservée | [Rapport](capture/report.json), [checkpoints joués](capture/played-checkpoints.json), [reçus navigateur](capture/browser-receipts.json). Filet, sécurisation, embarquement, retour, admission unique, reprise et dépose. 12 captures ; 960 sources et 154 ressources. |
| Typage ciblé final | 21/21 cibles, 0 diagnostic | [Rapport](reprise/types-final.json), [journal](reprise/types-final.log). TypeScript 5.9.3, options strictes du projet, 1 632 fichiers résolus. Les diagnostics des dépendances ne sont pas tous vérifiés : ce résultat n’est pas un typage global ni un build. |
| ESLint final | 36 fichiers, 0 erreur, 0 avertissement | [Synthèse](reprise/eslint-final-summary.json), [résultats](reprise/eslint-final.json), [commande](reprise/eslint-final-command.txt). Aucune désactivation de règle pour corriger la fixture. |
| Images nouvelles | 11 PNG, 18 055 125 octets | [Empreintes](new-art-files.json). Cinq planches de deux poses vivantes et six créatures originales. |

La [vérification finale des octets](byte-verification-final.json) compare de nouveau toutes les sources et ressources des deux recettes navigateur au lot à publier. Les ensembles de sources et ressources se recouvrent : leurs nombres ne s’additionnent pas comme des fichiers uniques. L’ancienne [recette artistique](historical/art-v5-initial-report.json) et le [lint avant correction de fixture](historical/eslint-before-fixture-correction.json) restent disponibles comme historique, sans être substitués aux résultats finaux.

## Ce qui a été corrigé à la reprise

Le lot de jeu V5 et ses images ont été retrouvés dans l’ancienne copie, non commités. La reprise a conservé ces fichiers dans une copie isolée, restauré trois décors déjà présents dans Git et corrigé le contrat du test de rendu. Aucun test de gameplay réussi n’a été retiré pour réduire le total.

La clôture ESLint a ensuite révélé des mutations de props et des accès aux refs pendant le rendu dans la seule fixture artistique. Les rapports Canvas passent maintenant par un callback stable, la banque d’images par un état React, le snapshot par un effet et le nettoyage par la liste locale d’images. La recette artistique complète a été rejouée après ces corrections, puis le typage et le lint finaux ont réussi. Les fichiers de jeu ne changent pas entre la campagne Node initiale et cette clôture ; la [consolidation](verification-summary.json) vérifie leurs empreintes.

Le script de capture V5 corrige également la recherche du tissu de parachute après l’ajout du groupe SVG de protection du sujet focal en V4. Ses octets sont ceux des 39 contrôles locaux réussis. L’échec distant V4 reste un échec historique de ce head.

## Exemples visuels

### Six corps Endgame dans leur composant de rencontre

![Six créatures Endgame distinctes dans les scènes préparées](art/desktop-endgame-prepared-grid.png)

Ces scènes sont préparées pour le cadrage : aucun combat ni récompense n’est joué dans cette grille. Le chasseur y garde sa silhouette simplifiée ; elle ne constitue pas un rendu du personnage modulaire.

### Xeno Drone vivant, immobilisé puis en stase

![Comparaison des poses du Xeno Drone dans les rendus DOM et Canvas](art/desktop-xeno-drone.png)

Le trait vert repère le pivot au sol. Ces trois états ne sont pas un cycle d’animation complet. Les poses générées restent soumises à une revue artistique.

### Dépose du chasseur

![Chasseur pendant l’ouverture de son parachute](capture/desktop-hunter-parachute.jpg)

La recette de capture utilise les composants et le writer réels avec des prérequis déclarés. Elle ne parcourt pas le GameClient complet et utilise un tactile émulé.

## Reproduire les contrôles ciblés

Depuis la racine du dépôt, avec les dépendances verrouillées et Node 22.24.0 utilisés pour la recette :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/reserve-hunt-habitat-worlds-v1.test.mjs tests/reserve-hunt-habitat-worlds-v2.test.mjs tests/reserve-hunt-renderer-v2.test.mjs
node --max-old-space-size=3072 scripts/check-reserve-continuation-v5-types.mjs outputs/reserve-continuation-v5-reprise/types-final.json
RESERVE_ART_QA_OUTPUT=outputs/reserve-art-v5-reprise RESERVE_QA_CHROMIUM=/tmp/chromium node scripts/qa-reserve-art-browser-v5.mjs
```

Le chemin Chromium ci-dessus est celui de cette exécution ; fournir le chemin réel de l’installation locale. Le script de capture correspondant est `scripts/qa-reserve-capture-browser-v2.mjs`. La commande de la campagne initiale et ses 48 fichiers restent dans [initial/](initial/). Son journal brut est conservé sans altération dans `node-tests-log.zip` (entrée `node-tests.log`) ; son SHA-256 décompressé correspond au reçu original. L’archive conserve aussi les espaces du diagnostic d’origine.

## Limites et validation distante

- Les 156 profils admissibles avec `artGap` restent ouverts : 75 contours Homeworld et 81 projections des Isles. Les modèles sources substitués ne deviennent pas fidèles par une simple projection.
- Les six corps Endgame ne disposent pas tous des cycles de marche, attaque, chute, mort et captivité. Le mouvement d’un corps statique ne remplace pas ces images.
- Le captif sombre sur fond végétal et la silhouette simplifiée du chasseur dans EarthDuel demandent encore une reprise visuelle.
- Les onze images restent `human-review-pending`. Les contrôles techniques et cette inspection ne constituent pas une certification canonique 1:1.
- Le typage global, le build, l’admission officielle de l’inventaire et le déploiement Vercel V5 sont distincts de cette clôture locale. Les succès CI du head V4 ne sont pas attribués à V5.

Les garde-fous d’admission restent inchangés : candidat officiel du bon head, reçus et journaux exacts, deux revues indépendantes, conservation de l’admission précédente avant son remplacement documentaire. Ce lot ne modifie aucun fichier de l’inventaire admis.
