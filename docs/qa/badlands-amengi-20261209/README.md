# Badlands et Amengi — livraison du 9 décembre 2026

La continuation relie la côte Badlands au Désert de Verre existant, utilise le véritable système de mobilité pour une patrouille de skiff, conserve les observations du bestiaire à la sauvegarde et raccorde les sept modèles d’armes déjà produits. Le contrôle de leur âge est partagé avec l’armurerie générale ; les choix historiques importés ne sont pas effacés.

Le DLC conserve la continuation de treize sources graphiques : statues Amengi, squelette côtier, décors en couches, pose assise sur skiff, épée ouverte, piège, poses de prédateurs, trophées et cristaux. Une nouvelle lame détachable isolée est dessinée depuis les captures fournies et utilisée au lancer, au sol et plantée. Son trajet visuel accompagne la règle de tir existante ; il ne constitue pas un nouveau calcul balistique.

## Livrables Amengi

- Vingt PNG RGBA 1024 × 1536 distincts, vingt prompts, empreintes et contrôles alpha ; dix parias et dix rôles du règne ancien.
- Exports WebP, catalogue de sources du jeu et galerie autonome accessible depuis `/dev`.
- Bible française illustrée de 30 pages, données de vingt missions, archive des vingt PNG séparés. Le pack inclut une galerie dont les liens ouvrent les PNG et documents extraits localement ; ce parcours hors ligne a été vérifié dans Chromium.
- Les missions sont spécifiées ; les poses ne sont pas des animations. Les corps vivants et costumes sont des reconstructions originales depuis les trois ensembles de références : statues Badlands, costume Boss Films et restes Alpha NECA.

## Révision des apparences

Huit sprites ont été révisés : P03/P08/I02/I03 depuis le costume Boss Films de 1987, P05/P10/I07/I08 depuis les restes portés par Alpha NECA. Les douze autres restent inchangés. Chaque époque présente six références statuaires, deux Boss Films et deux Alpha. Ces familles ne constituent pas des castes biologiques officielles.

La galerie filtre les références et les époques ensemble, affiche les sources, sépare équipement visible et accessoires à produire, et permet huit comparaisons avant/après. La revue, la bible et les données de mission partagent la même répartition. A09/A10 ne font plus du régent statuaire le donateur automatique du masque d’Alpha : la dépouille retenue est anonyme, avec des formes compatibles avec le trophée NECA.

Les 40 contrôles de galerie passent. Les quatre tests du catalogue d’espèces ont été relancés avec les images révisées ; ils passent et confirment que les Amengi ne remplacent pas un corps Yautja. Les contrôles précédents du raccord Badlands ci-dessous sont conservés ; ce changement d’apparence ne modifie pas ces systèmes. Le pack final de 49 entrées a été extrait et ouvert dans Chromium sans accès réseau ; son lien PNG ouvre l’image révisée P03, et ses quatre liens documentaires ciblent des fichiers locaux existants.

## Vérification

| Périmètre | Résultat |
|---|---|
| Mécaniques DLC, motion et destructibles The PIT | 123 tests passent |
| Intégration native, mobilité, sauvegarde, arsenal et écologie | 159 tests passent |
| Espèces du catalogue et restauration des sources depuis Git | 11 tests passent |
| Lecteur DLC dans Chromium | 96 contrôles, 23 captures ; aucune erreur JavaScript |
| Galerie Amengi dans Chromium | 40 contrôles, 7 captures ; images chargées, filtres, fiches, mobile, bible et fonctionnement hors ligne |
| Composants natifs du jeu de base | 4 scénarios ; seuil Homeworld et retour, chasse/déplacement/abandon/rapport, skiff, briefing mobile ; zéro erreur JavaScript et zéro ressource manquante |
| Exports et documents | Douze PNG conservés, huit PNG révisés avec précédents archivés ; WebP et HTML reproductibles ; PDF de 30 pages inspecté, dont les planches de personnages |

Le [reçu JSON](delivery.json) conserve les empreintes des fichiers livrés et des principales sources. Les rapports navigateur détaillent les actions réellement effectuées. La recette native utilise de vrais composants et une campagne d’essai ; elle ne prétend pas avoir joué toute la campagne dans GameClient. La victoire complète de la chasse côtière n’a pas été effectuée dans cette recette navigateur.

## Suivi du premier passage de CI

Le premier passage de la PR #296 a révélé un manifeste exclu du checkout partiel, une attente PIT antérieure aux cristaux destructibles, deux contextes de callbacks incomplets, une fixture de couleurs sans l’époque requise et une incompatibilité TypeScript entre un tableau readonly et le contrat de retour mutable. Les corrections fournissent les données requises et conservent les gardes de production.

Après reproduction des échecs, la commande cœur exacte du workflow passe à **253/253 dans un vrai checkout Git sparse isolé**. Les suites compagnons donnent **64/64**, le routage de réserve **13/13**, et les couleurs d’équipement **4/4**. Les **3 tests d’admission chronologique** et les **15 tests PIT** passent aussi ; ils recoupent la commande cœur et ne sont pas additionnés pour gonfler un total. Le fichier TypeScript corrigé ne présente plus de diagnostic de syntaxe ni de sémantique avec TypeScript 5.9.3 et les options du projet ; cela ne constitue pas un contrôle global de l’application dans cet environnement.

Le [point de contrôle des corrections](ci-followup-20261209.json) conserve les chemins, empreintes et résultats avant relance GitHub. Les images, le PDF, le ZIP et la galerie sont inchangés par ces corrections. Les résultats distants ultérieurs se consultent sur la PR.

Le passage suivant a confirmé le contrôle TypeScript et les suites réserve/pigments, puis révélé les recettes navigateur suivantes. Le serveur PIT sert maintenant les **deux PNG réels** nécessaires au chargeur : panorama et stalactite. La recette passe ses trois contrôles, y compris le panorama volontairement absent puis le vrai bouton de réessai, sans augmenter les délais. La recette Alien Base distingue les 30 profils historiques des 4 profils côtiers et vérifie que le filtre historique conserve ces derniers ; ses cinq tests associés passent. Sa portée reste le DOM avec images placeholders.

Le bouton de départ Badlands lit désormais un état React pour son affichage désactivé ; le contrôle de session active reste dans le handler au moment de l’action. Les dix tests d’intégration passent. La tentative locale de lint complet du très grand `GameClient` a été arrêtée par la limite de ressources (code 137) ; aucun succès local de lint global n’est déclaré. La relance GitHub du correctif assure ce contrôle.

## Commandes de reprise

```sh
node --experimental-strip-types --test dlc/predator-badlands/runtime/tests/hunt-kit.test.mjs dlc/predator-badlands/runtime/tests/expansion-motion.test.mjs tests/pit-badlands-destruction-v1.test.mjs tests/pit-badlands-amber-cave-v1.test.mjs
node --test tests/badlands-base-integration-v1.test.mjs tests/mobility-core.test.mjs tests/mobility-hardening.test.mjs tests/mobility-forge-delivery.test.mjs tests/homeworld-region-hunt-save-v1.test.mjs tests/produced-arsenal-save.test.mjs tests/save-social-reconciliation.test.mjs tests/ecology-encounter-v8.test.mjs tests/ecology-v8.test.mjs
node --test --test-name-pattern='all models equip|locked families|each equipped model' tests/produced-arsenal.test.mjs tests/produced-arsenal-render.test.mjs
node --test tests/recent-source-species-v85.test.mjs tests/dlc-build-inputs.test.mjs
node scripts/build-amengi-assets-v1.mjs --check
python3 scripts/build-amengi-guide-v1.py --check
node scripts/build-badlands-continuation-assets.mjs --check
python3 dlc/predator-badlands/runtime/tests/check_codex_assets.py
python3 dlc/predator-badlands/runtime/build.py --check
python3 scripts/qa-amengi-guide-v1.py
node scripts/qa-badlands-base-integration-v1.mjs
python3 dlc/predator-badlands/runtime/tests/test_codex_player.py
```

Les navigateurs sont configurables par `CHROMIUM_PATH` pour Python et `QA_CHROMIUM` pour la fixture native. Le navigateur système de cet environnement était incomplet ; les recettes utilisent le binaire Chromium disponible sous `/tmp/chromium`. Le build global Vinext et le contrôle TypeScript général ne sont pas déclarés passants dans cet environnement aux dépendances partielles.

## Portée de la livraison

Les chemins d’accès, la couverture de Dek/Thia/Bud/Tessa/Kwei/Njohrr et les limites des équipements se trouvent dans [le raccord de base](../../BADLANDS_BASE_INTEGRATION_20261209.md). Les vingt nouvelles missions Amengi, les rigs et les animations restent à implémenter. La certification artistique 1:1 reste distincte des contrôles de fonctionnement et de transparence. Aucun nouveau compagnon n’est créé à partir d’un portrait et aucune créature de Genna n’est distribuée automatiquement sur Prime.
