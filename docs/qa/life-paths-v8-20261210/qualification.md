# Qualification locale — parcours de vie V8

## Résultat et statut

La tranche V8 corrige le calendrier des voyages et partage la mémoire des apprentis entre le dossier vivant et le mémorial. Les **81 tests des huit suites ciblées** aboutissent, ainsi que **111 assertions de présentation Chromium**. Cette qualification reste locale : le contrôle TypeScript complet n’est pas validé et le lint du grand fichier `GameClient.tsx` a été interrompu. La PR demeure un brouillon ; ce document n’atteste ni fusion ni déploiement.

Le [bilan fonctionnel](../../gameplay/life-paths-v8-20261210.md) décrit les comportements du joueur. Les seuils de calendrier sont ceux de cette campagne ; ils ne constituent pas une règle biologique ou une chronologie universelle de la franchise.

## Corrections couvertes

- Les identifiants de départ incluent les annulations ; ils ne servent plus directement à faire avancer les années. Seule une arrivée finale native incrémente le compteur V8.
- La migration conserve la position historique déjà atteinte. Elle ne prétend pas reconstituer le nombre exact des anciennes arrivées et ne s’installe pas par une simple lecture ou un import.
- Le compteur persiste au-delà de la fenêtre des 64 reçus. Une écriture ordinaire refuse son retrait, son recul, un ancrage modifié ou une arrivée sans le voyage durable correspondant. L’import et le remplacement explicitement demandés conservent leurs chemins propres.
- La prévision emploie la prochaine arrivée effective, tandis que le consentement demeure lié à l’identité exacte du voyage. L’arrivée et les départs historiques de compagnons restent dans la même transaction de sauvegarde.
- Le dossier et le mémorial distinguent proposition d’épreuve, retour personnel, reconnaissance Blooded et disponibilité actuelle. Un décès ultérieur conserve le rite acquis. Un registre protégé produit un avertissement au lieu d’inventer un compagnon disponible.
- `successionSourceGateV6` reste identique ; aucun nouveau déclencheur d’héritage n’est ajouté. Le panneau ne confond plus étape de carrière et âge biologique.

## Tests de domaine et de campagne

| Ensemble | Passage final | Preuve |
| --- | ---: | --- |
| Arrivées V8 et chronologie V1 | 17/17 | [TAP](chronology-arrivals-tests.log) |
| Routes V159, dont W3-S18 | 10/10 | [TAP](space-routes-tests.log) |
| Repli spatial SYS02 | 9/9 | [TAP](space-route-return-tests.log) |
| Alertes et consentements temporels | 15/15 | [TAP](temporal-departure-tests.log) |
| Callbacks réels et stockage de campagne V8 | 10/10 | [TAP durable](integration/chronology-campaign-isolated.log) |
| Mémoire V8 et succession V6 | 20/20 : huit nouveaux cas et douze régressions | [TAP](life-memory/tests.log) |

Ces huit suites représentent 81 cas distincts dans cette tranche. Les passes diagnostiques et les relances ne sont pas ajoutées au total. Ce nombre ne mesure pas la complétude du jeu ou celle de toutes ses campagnes.

Les cas du calendrier incluent 24 annulations puis trois arrivées, une quatrième arrivée correctement annoncée en 1987, 70 arrivées alternées avec 70 annulations et la rotation à 64 reçus. Une archive à la position 19 conserve 2003. Son ancien voyage 74 ne fait progresser que d’une arrivée vers 2004 ; un consentement préparé autrefois pour 2025 doit être confirmé de nouveau avec la bonne année.

La recette de campagne utilise les closures actuelles de `GameClient`, les réducteurs natifs et le vrai stockage, avec une implantation de stockage de test qui provoque les erreurs de quota et de relecture. Le recrutement initial du compagnon historique et sa cabine sont admis, puis validés par l’import. Le chantier d’acquisition et la navigation suivante sont exécutés. Ce contrôle ne constitue pas un parcours de recrutement complet. Voir [la note de campagne](campaign/README.md).

La recette W3-S18 sauvegarde maintenant l’engagement et chaque commande acceptée, comme le callback de production. Sa version initiale tentait d’écrire directement l’arrivée depuis un état durable encore au départ : le nouveau garde la refusait correctement. Le garde n’a pas été assoupli. Les [diagnostics initiaux](chronology-initial-diagnostics.md) restent conservés.

## Présentation réelle des deux composants

La recette [qa-life-memory-v8.mjs](../../../scripts/qa-life-memory-v8.mjs) monte `LifePathsPanelV1` et `LifeMemoryV2`, leurs vrais styles et les styles globaux. Les sept états proviennent de la préparation CPU partagée : épreuve proposée, retour, reconnaissance, mort ultérieure, roster futur, roster étranger et cadet historique.

Le passage final comporte **111 assertions**, **16 captures**, **zéro exception collectée** et **zéro ressource manquante** : [rapport](browser/report.json), [journal](integration/browser-final.log). Les sept états sont vérifiés en 1280 × 900 et 390 × 844. Une sonde supplémentaire en 320 × 740 contrôle le débordement horizontal de l’état initial.

Les mesures portent séparément sur le texte du dossier et du mémorial. Les boutons de consultation transmettent le bon événement aux callbacks au clavier et au toucher ; la consultation n’émet pas de commande de campagne. La recette ne monte pas toute la navigation `GameClient` et ne joue aucun combat dans Chromium.

La première passe comportait 97 assertions. Sa mesure nommée « memory text fits » concernait seulement la carte du dossier et sa page de 320 px n’écoutait pas `pageerror`. La relecture a corrigé ces deux limites de preuve, puis une passe complète a produit le rapport final. Les **16 PNG sont identiques octet pour octet** entre les deux passes. Les instantanés natifs, qui contiennent aussi des dates d’exécution, ont leur propre empreinte finale ; leur identité entre passes n’est pas revendiquée.

Deux captures ont aussi été examinées visuellement : le dossier mobile après décès et le mémorial bureau après retour. Le rite Blooded coexiste avec la mort enregistrée ; le retour non reconnu montre son témoin et son état de soin. Voir [la revue de présentation](integration/browser-review.json).

## Conditions de la mémoire native

La préparation réutilise le combat borné V5 avec la graine V7. Formation, recrutement, arène dégagée, aide préalable aux proies résistantes et objectifs à la frontière d’extraction conservent les admissions de cette recette. Les vingt propositions préparées ne sont pas présentées comme vingt nouveaux combats.

Pour la perte ultérieure, l’allié commence blessé dans une nappe de lave native. Le moteur produit douze secondes d’exposition et son reçu de décès. Le placement du survivant à l’extraction et les objectifs de mission sont admis ; l’embarquement, le règlement, l’export et l’import sont exécutés. Il ne s’agit pas d’une traversée complète du volcan. Les archives futures et étrangères servent à vérifier une lecture protégée ; elles ne sont pas des parties jouables valides. Voir [le rapport de mémoire](life-memory/README.md).

## Typage, lint et ressources

Le contrôle local de **11 entrées TypeScript** n’a pas terminé. Une passe à 2 600 Mo a été tuée avant son premier résultat sémantique ; une passe à 1 200 Mo a atteint la limite de tas. Le mode explicite `--scope=v8-domain` retire uniquement `GameClient.tsx` et `save.ts` de cette passe locale, sans changer le contrôle complet de CI. Il a terminé sept entrées sans diagnostic, puis a été interrompu. Les deux entrées restantes de ce périmètre réduit ont été vérifiées dans un processus isolé avec les mêmes options et déclarations ambiantes : zéro diagnostic, code 0.

Il existe donc **neuf résultats sémantiques ciblés sans diagnostic**, mais **aucune passe complète des onze fichiers**. Le typage de `GameClient.tsx` et `save.ts` reste non validé pour V8. Les commandes, statuts, périmètres et journaux sont conservés dans [type-results.json](integration/type-results.json).

ESLint a terminé avec le code 0 pour **18 des 19 sources modifiées**, dont `save.ts`, les nouveaux domaines, les panneaux et les recettes. Le processus consacré à `GameClient.tsx` a été tué ; aucun succès de lint n’est revendiqué pour ce fichier ou pour l’ensemble des 19. Les tentatives groupées interrompues restent conservées : [cibles](integration/lint-targets.json), [résultats séparés](integration/lint-separated-results.json), [journal des 18 fichiers](integration/lint-remaining-final.log).

La première tentative d’enregistrement des dix tests de campagne a également été interrompue avant ses sous-tests. La relance isolée à 384 Mo, avec reporter TAP, a terminé les dix cas ; seule cette passe enregistrée est utilisée dans le tableau. La première observation réussie de l’agent reste décrite comme une sortie d’outil sans fichier, jamais comme un TAP reconstitué.

Le workflow conserve `npx tsc --noEmit --incremental false` et les régressions antérieures. Les suites V8, la présentation et leurs artefacts ont été ajoutés ; la structure YAML et les chemins de déclenchement ont été relus. [Contrôle de structure](integration/workflow-check.json). Cela ne remplace pas un résultat exécuté par GitHub Actions.

## Inventaire et identité des preuves

L’inventaire officiel V113 a été écrit puis vérifié avec succès : **6 764 entrées**, contre 6 750 dans la copie V7 conservée. Il ajoute quatorze entrées et actualise onze empreintes, sans retrait ni modification de banque native ou de fichier artistique. Son SHA-256 est `c6667051d26368c87fa2e3667e5e2612afce40b8e74ef954d137c533e06803b0`. Voir [l’écriture terminée](integration/inventory-write-isolated.log), [la vérification](integration/inventory-check.log), [la comparaison](integration/inventory-review.json) et [le reçu des lectures Git exactes](integration/runtime-git-read.json).

La copie V7 reste dans `integration/runtime-inputs-before-v8.json`. La première invocation a refusé la référence distante équivalente, car le lecteur sparse exige exactement le HEAD local ; ce garde n’a pas été modifié. Le passage final emploie `f102ded1`, dont l’arbre est celui du commit publié V6–V7, et donne priorité aux fichiers V8 présents. Une tentative d’écriture intermédiaire a été interrompue ; les essais interrompus ne sont pas des inventaires validés. L’admission historique d’intégration n’est pas réécrite par ce nouvel inventaire.

La relecture indépendante retrouve les 20 empreintes des sources navigateur, les 16 tailles et empreintes des captures, les six sources de mémoire, les cinq sources de calendrier et les quatre sources de callbacks. Les sources de production sont celles réellement exécutées. Le [manifeste final](integration/source-manifest-sha256.json) permet la vérification du lot.

## Publication et limites restantes

V6–V7 a été publié après accord explicite dans la PR [#315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315), au commit `c807c8a64dd3016e3e596387ca2c6bc56ce880c9`, arbre `3578c17ab61d681883a436a43546c0d3cc894e71`, identique au checkpoint local `f102ded1`. Le [reçu de publication](integration/v6-v7-publication-receipt.json) conserve cette vérification. Les documents historiques de préparation V6–V7 ne sont pas réécrits.

Les lectures de GitHub Actions pour cette tête publiée n’ont retourné aucun run correspondant. Aucun succès de CI distant n’est annoncé. Avant V8, l’API signale déjà la PR en conflit avec `main` (`mergeable: false`, `mergeable_state: dirty`, base `c8345f74`). La publication V8 transmet le code et cette qualification locale à la même PR en brouillon ; la résolution d’intégration et ses contrôles demeurent nécessaires avant fusion.

**BB-E2 demeure non jouable et non prêt.** Le [diagnostic](bad-blood-e2-scope.md) détaille l’arc du prototype Warp absent, le duel terminal à créer, la clôture durable et le conflit à résoudre avec un testament Elder déjà scellé. V8 n’ajoute ni faux reçu terminal ni simple drapeau d’accès à cette fin.

Le vieillissement biologique continu, la généalogie étendue, les nouvelles cinématiques funéraires et de nouveaux sprites ne sont pas livrés par cette tranche. Aucun parcours complet de naissance à mort, aucune couverture de toutes les cartes et aucune nouvelle certification artistique 1:1 ne sont revendiqués.
