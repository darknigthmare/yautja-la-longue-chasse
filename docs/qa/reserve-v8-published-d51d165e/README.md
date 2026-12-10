# Réserve V8 — recettes fraîches sur la tête publiée

## Résultat

Les quatre recettes navigateur actuelles ont été exécutées de nouveau, sériellement, sur le commit publié `d51d165e76fbd6731d8d6d38e4ee7270bc70e909` : **684 contrôles réussis** (183 chasseur, 383 art, 25 admission, 93 terrain hybride), sans exception navigateur ni ressource demandée manquante. Les assertions et sources du jeu sont inchangées.

Ces résultats constituent de nouvelles exécutions locales. Ils ne sont ni une réattribution des preuves historiques V8, ni des runs GitHub Actions. Les anciens rapports et leurs horodatages restent intacts. La validation complète distante et le déploiement restent distincts.

## Environnement et récupération

Node 24.22.3 ; Chromium 158.0.8127.0 ; versions React, Next, TypeScript, esbuild et playwright-core identiques au verrouillage du projet. `RESERVE_QA_CHROMIUM=/tmp/chromium` ; `NODE_OPTIONS=--max-old-space-size=2048`. Les limites et options propres aux quatre scripts sont conservées.

Le checkout isolé contient les sources exactes de cette tête. Les 1 441 empreintes des rapports historiques ont permis de retrouver uniquement les ressources nécessaires : 1 174 fichiers déjà présents et 267 ressources publiques ajoutées au checkout, soit 43 974 277 octets. Chaque ressource a été vérifiée contre son SHA-256 et son blob Git, sans substitution. La première tentative Hybrid a ensuite révélé 35 chemins natifs supplémentaires absents du checkout (40 réponses 404) ; le garde de chargement a retenu le départ. Les 76 ressources des dossiers pertinents déclarés par le workflow ont été matérialisées depuis la même tête, soit 19 493 836 octets, puis Hybrid seul a été relancé sans changement de délai ni de code. Le premier échec brut reste dans `checkout-attempts/`. Pour les ressources absentes du précédent inventaire, le blob Git exact est la référence et le SHA-256 calculé est consigné séparément ; aucun inventaire historique n'est réécrit. Les 1441 sources et ressources consignées par les nouveaux rapports sont à nouveau hachées après les recettes et comparées au commit publié.

Les premières tentatives de transfert demandaient des blobs avec le filtre `blob:none` et ont échoué avant les essais. Le transfert ciblé sans filtre a réussi. L'outil optionnel `/usr/bin/time` était absent ; cette tentative a été arrêtée avant tout lancement de la recette, puis une mesure native Python a été utilisée. Ces incidents de préparation sont conservés séparément, sans être décrits comme des erreurs de jeu.

## Preuves

Les dossiers `hunter/`, `art/`, `intake/` et `hybrid/` contiennent les rapports bruts de ces nouvelles exécutions. Les fichiers `*-execution.json` conservent les commandes, variables, dates, SHA de recette, tête et arbre avant lancement, code de sortie et empreinte de rapport. Intake et Hybrid ne produisent pas de champ Git dans leur format propre : l'identité de leur exécution est donc attestée séparément, sans modifier leurs rapports.

Les journaux `*-resource-usage.log` mesurent le maximum de mémoire résidente avec `getrusage(RUSAGE_CHILDREN)` ; ce chiffre n'est pas une somme instantanée de tous les processus. `summary.json`, `fresh-source-and-asset-check.json` et `screenshots-manifest.json` donnent les contrôles, durées et empreintes vérifiées.

Les 76 PNG bruts restent disponibles dans le dossier de travail. Deux captures représentatives sont livrées séparément. L'archive compacte ne duplique pas les planches et captures historiques.

## Portée

Il s'agit de véritables composants et moteurs de production dans des bancs isolés documentés. Ces parcours ne couvrent pas une campagne complète dans GameClient depuis une sauvegarde personnelle, ni une manette physique, ni une certification de performance sur le matériel cible. Ils ne confèrent aucune validation artistique humaine 1:1. Aucune fusion, mise en production ou réussite CI officielle n'est déduite de ce dossier local.
