# Validation distante des planètes — 11 décembre 2026

## Sources et périmètre

La source V3 [8b231da0](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/8b231da0f4eb6768df0185f0a6de7b266b076617) porte la faune régionale et ses raccords. Son arbre est `be12fa37c88776d20d58ab24a5e74fc5b40a36da`.

L’admission [e50e7439](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/e50e74396db848d02850e6fceccf8decec92fc01) a cette source pour parent direct. Ses 168 chemins sont documentaires ; l’application, les ressources et les treize gardes sont inchangées. Les deux commits partagent l’arbre applicatif `12ddd4dc0f8e8982f97bebbc3c972cbd31496f21`.

## Résultats de la source V3

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Typage complet | Types de routes puis `tsc --noEmit` réussis | [Job 149615222979](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149615222979) |
| Suites planétaires V1/V2/V3 | 451 tests, 22 suites, zéro échec/erreur/skip | [Job 149615225040](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676331225/job/149615225040) |
| Faune dans le navigateur | 56 contrôles, zéro erreur JavaScript et zéro ressource manquante | Même job ; rapport original conservé dans les preuves CI |
| Domaine historique | 164 tests réussis | [Job 149615222557](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149615222557) |
| Interfaces du générateur | 197 contrôles dans huit rapports | [Job 149625387368](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330746/job/149625387368) |
| Soins, blessures et retours | 47 tests, 19 contrôles vaisseau/clan, 12 contrôles blessure/retour | [Job 149618002035](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330776/job/149618002035) |

Les rapports, journaux, JUnit et liaisons de source sélectionnés sont conservés dans le [dossier CI de la source](../../../qa/current-integration-20261208/planetary-v3-8b231da0/ci-source/README.md). Les 52 tests locaux déjà publiés sont inclus dans les 451 distants. Les jobs sur le ref de fusion `4861dfb3` utilisaient exactement le même arbre que la source V3.

## Inventaire admis et vraie production Next

Le candidat officiel comporte 6 714 entrées pour 2 761 235 683 octets d’entrées. Le JSON de 1 301 124 octets porte le SHA256 `cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d`. Il décrit 4 ajouts, 12 modifications et aucun retrait par rapport à l’admission D. Les 6 698 autres lignes et objets Git, dont 1 796 ressources publiques, sont identiques.

Le ZIP officiel, les deux revues, le reçu dérivé et les 43 fichiers directs de l’admission précédente sont préservés. La [décision d’admission](../../../qa/current-integration-20261208/admission.json) reste séparée de la génération initiale : le job producteur garde son refus historique face à V2, et son reçu garde son état candidat.

Sur le commit d’admission e50, le [job capsules 149646022690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/job/149646022690) a terminé **success** : récupération des ressources originales, contrôle officiel inchangé de l’inventaire, typage/lint, régressions, préparation des entrées DLC, build de production et recette navigateur. Ce build utilise `npm run build:production`, le script de production du dépôt et le binaire Next `build --webpack` ; ce n’est pas la seule construction diagnostique `vinext`.

Ce succès qualifie ce job et cette source. Les exécutions intérieur/dialogue et les autres vérifications gardent leurs propres statuts ; il n’en est déduit aucune fusion ou mise en production.

## Correctif ciblé du test Wolf et de l’arrivée

Le [job V3 149615223008](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676330753/job/149615223008) et le [job antérieur D 149593235919](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48670005814/job/149593235919) avaient la même conclusion : 522 tests réussis, 31 contrôles navigateur réussis, puis un refus final pour une seule image absente du checkout de test.

Le fichier `tests/fixtures/wolf-arrival-browser-assets.json` omettait `public/game/planetary-v1/planetary-new-worlds-a-v1.png`, dont le blob original `6a9a7a4585352972c7f540f200715084ae389f11` existe déjà dans le dépôt. Le workflow utilise directement les chemins de cette fixture pour son checkout. Le correctif ajoute seulement cette ligne : 390 → 391 chemins uniques et sûrs, ordre existant conservé, aucune assertion modifiée et aucune image remplacée.

La nouvelle recette complète avec la fixture corrigée reste à effectuer. Le fichier de test et les documents de suivi sont hors du périmètre figé de l’inventaire ; l’application et le candidat admis restent identiques. Le succès historique de 31 contrôles n’est pas présenté comme celui de la version corrigée.

## Limites conservées

V2 comprend 240 voies parcourues dans le moteur et V1 80 approches. La faune V3 compte sept extractions natives représentatives et deux scénarios navigateur ; elle ne revendique pas 240 traversées avec la faune. Les 120 individus utilisent deux espèces existantes. Les conditions fixes et les fixtures des recettes ne couvrent pas toutes les météos ni tous les périphériques.

Les tentatives locales de typage du 10 et du 11 décembre conservent leur arrêt mémoire puis leur SIGKILL. Leurs journaux ne sont pas réécrits par les succès distants ultérieurs. La validation artistique humaine, les villes, les économies locales et les services supplémentaires des camps restent des qualifications ou développements distincts.
