# Qualification distante de la source planétaire V3

Source examinée : `8b231da0f4eb6768df0185f0a6de7b266b076617`, arbre `be12fa37c88776d20d58ab24a5e74fc5b40a36da`.

Ces preuves concernent la source V3 publiée avant l’admission documentaire de son inventaire. Elles ne qualifient pas un futur commit documentaire ni une fusion ultérieure. Les trois workflows examinés ont terminé avec succès le 11 décembre 2026 UTC. Aucun build de production Next n’est revendiqué ici : son contrôle est encore arrêté par l’inventaire courant V2 dans le workflow producteur distinct.

## Résultats vérifiés

| Périmètre | Preuve observée | Résultat |
|---|---|---|
| Typage complet de l’application | Génération des types de routes, puis `npm run typecheck` exécutant `tsc --noEmit` | Succès |
| Anciens systèmes planétaires et générateur | Rapport Node du job `149615222557` | 164 tests réussis, aucun échec ni test sauté |
| Suite planétaire V1/V2/V3 | 22 rapports JUnit, source explicite et tableau des suites | 451 tests réussis, aucun échec, erreur ni test sauté |
| Faune V3 dans le navigateur | Rapport de recette et journal | 56 contrôles réussis, aucune erreur JavaScript, aucune ressource manquante |
| Interfaces historiques du générateur planétaire | Huit rapports du job V124 et suivants | 197 contrôles réussis, aucun élément dans les tableaux `errors` |
| Transactions de soins et persistance | Rapport Node du job médical | 47 tests réussis, aucun échec ni test sauté |
| Station médicale et clan | Rapport original de GameClient | 19 contrôles réussis, aucune erreur JavaScript ni ressource manquante |
| Blessure native, retour, reconstruction et rechargement | Rapport de parcours natif | 12 contrôles réussis, aucune erreur JavaScript ni ressource manquante |

Les 52 tests ciblés exécutés précédemment en local font partie des 451 tests planétaires distants. Ils ne constituent pas 52 tests supplémentaires. Les ensembles de tests, les contrôles navigateur et les reprises d’un même test restent présentés séparément.

Les huit rapports historiques contiennent respectivement 37, 65, 27, 17, 13, 12, 14 et 12 contrôles. Leur schéma ne contient pas de relevé global `missingAssets` ; aucun zéro de ressources manquantes n’est déduit pour cet ensemble.

## Correspondance exacte avec la source

Les jobs historiques, le typage et les interfaces du générateur ont utilisé le commit de fusion technique GitHub `4861dfb312f524c6e1b2de2bf4a8419ccaadb527`. Son arbre est exactement `be12fa37c88776d20d58ab24a5e74fc5b40a36da`, celui de la source V3. Les jobs planétaires V1/V2/V3 et médicaux ont extrait directement `8b231da0f4eb6768df0185f0a6de7b266b076617`.

La revue a comparé aux octets Git de cette source :

- les 17 empreintes déclarées par la recette navigateur faune ;
- les 13 références de source des trois rapports natifs V1/V2/V3 ;
- chacun des deux ensembles de 2 619 fichiers déclarés par les recettes médicales ;
- les 13 entrées de recette déclarées dans chacun de leurs deux contextes CI.

Toutes correspondent. Le rapport faune ne relève aucune modification de source pendant l’exécution. Les preuves conservent leurs octets originaux ; les champs `date` historiques de certains rapports natifs ne sont pas réécrits. Les horodatages du workflow et des journaux datent l’exécution distante.

## Couverture et limites

La suite native V2 a parcouru les 240 voies des 120 régions et 40 destinations ; la suite V1 a parcouru 80 approches. La V3 faune a validé sept extractions natives représentatives et deux scénarios navigateur, un par espèce. Cela ne constitue pas 240 parcours complets de la faune V3.

Les tests natifs utilisent des conditions de départ fixes et ne couvrent pas chaque cycle météorologique ni les appareils physiques. La recette faune déplace explicitement le joueur et ajoute un obstacle temporaire pour isoler la ligne de vue ; elle n’injecte ni observation, ni santé, ni objectif accompli, ni résultat de sortie. Son moteur Canvas fonctionne en rendu logiciel.

La recette médicale station/clan utilise des blessures graves de torse déclarées au départ. La recette chasse/retour part d’un point de contrôle avant impact. Elles qualifient leurs interactions GameClient, sans qualifier une campagne complète, le routage Next, le rendu serveur, l’hydratation ou la navigation du monde natal pilotée par ses workers.

Aucune validation artistique humaine 1:1, fusion ou mise en production n’est attribuée à ces contrôles. Les dix captures de faune et les images médicales restent disponibles dans les artefacts ; elles ne sont pas dupliquées dans ce dossier compact.

## Liens des contrôles

- [Tests historiques](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149615222557)
- [Typage complet](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149615222979)
- [PNG, ZIP et interfaces du générateur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149625387368)
- [Suite planétaire V1/V2/V3 et navigateur faune](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676331225/job/149615225040)
- [Parcours médicaux](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330776/job/149618002035)

## Provenance des fichiers conservés

`artifact-manifest.json` contient les identifiants, tailles et SHA256 des trois ZIP téléchargés. Leurs SHA256 correspondent exactement aux digests publiés par GitHub et chaque archive passe sa vérification CRC. `artifacts/` contient les rapports, journaux et JUnit sélectionnés, extraits sans réécriture. Les grands ZIP, PNG et autres exports restent dans leurs artefacts d’origine.

`runs.json` contient les métadonnées normalisées et les résultats des étapes. `logs/` conserve les cinq journaux décodés fournis par GitHub. `review-summary.json`, `browser-review.json` et `source-binding-review.json` consignent la revue indépendante et ses limites.
