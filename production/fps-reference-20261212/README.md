# Premiers plans FPS · Contrôles du 12 décembre

[Voir les aperçus](final/previews/README.md) · [Lire la bible, section 21](../../docs/MODE_FPS_YAUTJA.md#21-compositions-subjectives-daprès-les-captures-du-12-décembre) · [Consulter la note de gameplay](../../docs/gameplay/fps-reference-20261212.md)

**391 tests ciblés réussis dans 38 fichiers**, 52 présentations statiques et 15 contrôles avec commandes réelles. Les six rapports de la [qualification navigateur](final/qualification.json) ne signalent aucune erreur JavaScript, HTTP ou de chargement des ressources. Les empreintes des sources utilisées sont restées identiques pendant les vérifications.

## Vérifier les fichiers livrés

Depuis la racine du dépôt, lancer la commande suivante pour comparer les fichiers au [manifeste](delivery-manifest.json) et au [bilan final](final-checks.json), sans réécrire les rapports.

```sh
node production/fps-reference-20261212/attest-final.mjs --verify
```

Les 66 captures brutes ont 66 empreintes distinctes. Elles comprennent 52 images de galerie, huit captures du canevas ou du calque de premier plan et six captures de l’interface complète. Les deux phases du soin ont été enregistrées directement sur le canevas. Les [trois planches de comparaison](final/previews/provenance-index.json) reprennent quinze images de galerie.

## Rendu et commandes en jeu

| Rapport | Résultat | Ce qui a été vérifié |
| --- | --- | --- |
| [Galerie principale](final/gallery-core/browser-report.json) | 45/45 | Cinq situations, trois familles et trois formats. Les douze illustrations ont été effectivement dessinées. |
| [Lames rétractées](final/gallery-folded/browser-report.json) | 3/3 | Retour à l’image des lames repliées pour chaque famille. |
| [Autres équipements](final/gallery-legacy/browser-report.json) | 4/4 | Conservation des images du combistick, de l’épée, du disque et du lance-filet. |
| [Chasse mobile](final/native-mobile/browser-report.json) | 7/7 | Canon sélectionné, soin refusé à pleine santé, charge visible pendant une annonce, pause, tir et relâchement. Après une blessure, la santé remonte de 152 à 160 et les doses de médicomp passent de trois à deux. |
| [Affût en portrait](final/native-fixed-portrait/browser-report.json) | 5/5 | Ordinateur, charge visible, pause, tir avec consommation d’énergie et absence de soin à pleine santé. |
| [Îles](final/isles/browser-report.json) | 3/3 | Charge et tir avec consommation d’énergie, refus du soin à pleine santé sans changement de pose ou de stock, ordinateur visible en mode fixe. |

Seule la chasse mobile a donné lieu à un soin complet dans l’interface. Les tests de simulation couvrent aussi le soin dans les Îles. Les [mesures de l’espace réservé](hosts-occlusion-checks.json) et les contrôles `chargeBarVisibility` des trois rapports de jeu vérifient que la barre de charge reste visible. Les trois parcours montrent respectivement 87/87, 58/58 et 83/83 colonnes colorées hors graduations, sans intersection avec les éléments d’interface mesurés.

## Images et provenance

Les [cinq captures de référence](reference-audit.md) ont guidé quatre poses, déclinées en Classic, AvP et Feral. Le canon d’épaule reste intentionnellement hors champ pendant la commande au poignet. Le fusil à deux mains est réservé au modèle Broken Tusk. Les modèles non couverts gardent leurs propres images et leurs prises. En portrait, une partie de l’arme ou des doigts peut sortir du cadre.

| Document | Contenu |
| --- | --- |
| [Reprise des prises de mains](recovery-audit.json) | Les 14 sources précédentes sont identiques aux originaux. |
| [Manifeste des images](generated-assets.json) et [registre du jeu](../../app/game/data/fpsReferenceViewmodelsV1.json) | Douze PNG avec dimensions, empreintes et provenance. Le statut artistique reste `generated-unvalidated`. |
| [Mesures](measurements/measurement-index.json) | 24 contacts, 24 découpes d’avant-bras en 46 segments et trois axes apparents de fusil. |
| [Rendu partagé](../../app/game/fps/fpsHandsV1.ts) et [sélection des vues](../../app/game/fps/fpsReferenceViewmodelsV1.ts) | Conditions de sélection, transformation uniforme et retour à l’image du modèle si le premier plan manque ou ne peut pas être cadré. |
| [HUD](hud-contract.json), [commandes et soins](hosts-contract.json), [correction du soin](hosts-fix-contract.json) | Données transmises au premier plan par la chasse et les Îles. |
| [Plan de vérification](qa-plan.json), [audit](harness-audit.json) et [corrections](harness-audit-resolution.json) | Séparation des présentations statiques et des actions réellement jouées. |
| [Revue visuelle finale](visual-review-final.json) | Huit vues AvP et Feral en 4∶3, deux portraits et les deux vues en charge dans la chasse et les Îles. |

La revue porte sur la continuité et la perspective visibles dans ces captures. Une validation artistique humaine, une reproduction 1:1 de la franchise et une nouvelle pose pour chacun des 235 modèles restent hors de ce périmètre.

## Contrôles de source

| Contrôle | Résultat |
| --- | --- |
| [Compilation vinext](source-build-result.json) · [Journal](source-build.log) | Réussie avec `npm --ignore-scripts run build`. Cette copie partielle omet la préparation des DLC, des sons et des biomes. La compilation des sources ne qualifie pas un paquet de distribution complet. |
| [Génération des types](typegen-result.json) · [Journal](typegen.log) | Réussie. |
| [TypeScript](typecheck-result.json) · [Journal](typecheck.log) | Réussi. |
| [Lint ciblé](lint-result.json) · [Journal](lint.log) | Réussi sur les fichiers de code, tests et scripts sélectionnés. |
| [Tests ciblés](regressions-result.json) · [Commande](regressions-command.txt) · [Journal](regressions.log) | 391/391, aucun échec et aucun test ignoré. La sélection porte sur le FPS, la chasse et les Îles. |

## Essais antérieurs conservés

- Les [premières vues Classic](classic-preflight-01/browser-report.json) et leur [revue](visual-review-preflight-01.json) documentent la perspective et les limites du cadrage en portrait.
- Les essais de chasse mobile [01](native-mobile-preflight-01/browser-report.json), [02](native-mobile-preflight-02/browser-report.json) et [03](native-mobile-preflight-03/browser-report.json) conservent les étapes de vérification de la pause et la correction de la progression du soin.
- La [première série](final-attempt-01/qualification.json) et ses [contrôles de source](checks-attempt-01/attempt-index.json) précèdent la correction de la barre de charge. La [revue initiale](visual-review-attempt-01.json) et la [correspondance des fichiers archivés](visual-review-attempt-01-mapping.json) permettent de retrouver les images examinées. La [mesure initiale](charge-visibility-analysis-initial.json) et la [mesure après correction](charge-visibility-analysis-corrected.json) documentent le changement de visibilité.
