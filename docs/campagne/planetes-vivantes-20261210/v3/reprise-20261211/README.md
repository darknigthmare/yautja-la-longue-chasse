# Reprise V3 — 11 décembre 2026

Cette reprise conserve les **deux espèces voyageuses et leurs 120 individus régionaux**, communs aux deux voies des 120 régions. Elle s’appuie sur la base publiée **D `d390d16e99d6abdd9d750ed6e2830df5ee2c6b22`**, issue du source corrigé S2 `70d8f6f58d964b885b858bd61bc6a830b9ae7904`. Les dates de cette note suivent l’heure de Paris ; les horodatages JSON restent en UTC.

**52 tests ciblés et 56 contrôles navigateur passent ; le lint de 13 fichiers réussit. Le typage global V3 reste non qualifié et le build V3 n’a pas été exécuté.** La publication dans la PR brouillon existante nº 322 est préparée, sans fusion ni déploiement. Les résultats automatisés et la revue de captures ne constituent pas une validation artistique humaine.

## Tests et conservation des sources

Le [bilan de vérification](verification-summary.json) conserve 25 empreintes de sources et les 13 empreintes des fichiers de garde protégés, inchangés par rapport à D. Le [bilan des tests](tests-summary.json) atteste 52 réussites, sans échec ni test ignoré, avec les journaux bruts de chaque suite :

| Suite | Réussites | Journal |
| --- | ---: | --- |
| Domaine de faune V3 | 9 | [Domaine](planetary-fauna-v3.log) |
| Pont de sprites V3 | 7 | [Sprites](planetary-fauna-sprites-v3.log) |
| Moteur natif V3 | 9 | [Natif](planetary-native-fauna-v3.log) |
| Callbacks GameClient V3 | 5 | [Callbacks](planetary-root-dispatch-v3.log) |
| Persistance V1 | 7 | [Persistance](planetary-persistence-v1.log) |
| Journal et sauvegarde V2 | 5 | [Journal](planetary-journal-save-v2.log) |
| Réessai d’écriture V2 | 6 | [Réessai](planetary-pending-retry-v2.log) |
| Changement de campagne V1 | 4 | [Campagne](planetary-replacement-guards-v1.log) |

Les neuf scénarios du [rapport natif](planetary-native-fauna-v3.native.json) comprennent sept extractions physiques représentatives, trois régions, deux voies et une revisite de camp. Les 240 définitions sont validées structurellement ; ce résultat ne représente pas 240 traversées avec faune. Les revalidations exhaustives V2 et les anciennes suites restent dans le [bilan historique du 10 décembre](../regressions/validation-summary-v3.json).

Le [lint ciblé](lint-summary.json) s’est terminé avec le code 0 en 3,21 secondes sur 13 fichiers ; son [journal](lint.log) est conservé. Il ne couvre pas les grands fichiers GameClient/HuntCanvas, dont la tentative historique avait atteint la limite mémoire.

## Navigateur et ressources restaurées

Le [nouveau rapport navigateur](../../art-verification/v3/fauna-ui-reprise-20261211/report.json) contient **56 contrôles réussis, zéro erreur JavaScript, zéro ressource manquante et aucune source modifiée pendant l’exécution**. Ses 17 empreintes décrivent le source réellement exécuté. Le banc utilise Chromium `158.0.8127.0`, React en mode production et un Canvas 2D logiciel. Son [journal d’exécution](browser.log) est conservé.

Le rang initial, les placements du joueur et le mur temporaire sont déclarés dans la fixture. L’acquisition du vaisseau, le scan orbital, les scans vivants, le combat, les checkpoints, la suspension, le rechargement et les écritures utilisent leurs composants et réducteurs réels. Le banc n’injecte ni santé de l’animal, ni observation, ni objectif ou résultat. Les deux retraits conservent observation et blessure sans créditer extraction ou cache. Les valeurs de santé reprises sont **49,28 / 71,28** pour le charognard et **16,28 / 38,28** pour la tique, selon le rapport et la [fiche de faune](../../FAUNE_REGIONALE_V3.md).

Les **dix nouvelles captures ont été inspectées**, sans problème visuel bloquant. Les deux vues `01-obstacle` montrent le chasseur, le mur et l’animal. Les vues `04-reprise` montrent la pause ; les valeurs restaurées sont prouvées par le rapport. Les captures d’observation, de blessure et de carnet restent distinctes de cette preuve de sauvegarde.

Le [manifeste de restauration](resources-restored.json) recense **136 images, totalisant 34 006 781 octets**, vérifiées par leur objet Git contre D. Les octets existants du dépôt ont été rétablis localement ; aucune image de production n’a été créée ou retouchée. Les deux anciens PNG `gauntlet-native-base.png` et `gauntlet-native-lid.png` n’ont pas été retrouvés pendant cette récupération et ne sont plus demandés dans le parcours exécuté : `missingAssets` est vide. L’apparence complète du chasseur est visible dans les captures actuelles, sans étendre cette vérification à tous les équipements du jeu.

L’[ancien rapport navigateur du 10 décembre](../../art-verification/v3/fauna-ui/report.json) conserve ses **138 chemins manquants** et ses vues de mur prises avant le rattrapage de la caméra. Ce rapport et ses captures n’ont pas été remplacés. Le champ générique de portée artistique du nouveau rapport reste limité aux faunes et accessoires ; l’absence actuelle de ressource manquante décrit les requêtes exécutées, sans attribuer une approbation artistique à tout le jeu.

## Qualification de la base et correction de CI

Les journaux officiels de la base D ont été relus après le premier état consigné dans la [note CI de reprise](../CI_REPRISE_20261211.md). Les étapes d’inventaire, de typage/build et de recettes sont désormais toutes réussies dans les jobs [149593233696](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48670006296/job/149593233696) et [149593233025](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48670006230/job/149593233025). Cette qualification porte sur le source V2 D ; elle ne qualifie pas les modifications V3 préparées ici.

La note CI détaille aussi le helper planétaire absent du checkout partiel médical, sa présence dans le dépôt, la correction de quatre lignes du workflow et **47 tests locaux réussis**. Aucun scénario médical navigateur complet n’est déduit de ces tests. Les assertions et fichiers de garde protégés restent inchangés.

## Contrôles restant ouverts

Le [nouveau résultat de typage global](typecheck-summary.json), lancé avec `--max-old-space-size=3584`, s’est terminé par **`SIGKILL` (sortie `-9`) après 56,53 secondes**. Le [log](typecheck.log) est vide ; aucun diagnostic TypeScript n’a été produit. La cause du signal n’est pas établie. Il ne s’agit donc ni d’un succès du typage, ni d’un diagnostic d’erreur de source. L’ancien arrêt mémoire du 10 décembre (heap de 2 560 Mio, 38 secondes, sortie 134) conserve son [journal historique](../regressions/planet-v3-typecheck.log.gz).

Le typage complet et le build de production V3 restent à qualifier par leurs contrôles globaux. Les tests ciblés, le navigateur et le lint ne les remplacent pas. Le parcours complet de GameClient, les périphériques physiques, toutes les météos et tous les équipements ne sont pas certifiés. Aucune fusion, mise en production, validation artistique humaine ou fidélité canonique image pour image n’est attribuée à cette reprise.

## Normalisation finale des fichiers

Quatre lignes vides superflues de fin de fichier ont été retirées après les essais. Le [contrôle d’équivalence](whitespace-equivalence.json) conserve les empreintes avant/après et confirme des JavaScript compilés identiques, sans sourcemaps. Les journaux et leurs empreintes historiques restent inchangés. Cette normalisation ne remplace aucun contrôle global de TypeScript ou de build.
