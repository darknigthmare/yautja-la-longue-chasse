# Réserve V3 — preuves locales du 10 décembre 2026

Ce dossier accompagne [la documentation de continuation](../../gameplay/RESERVE_CONTINUATION_V3_2026-12-10.md) : filtres et raisons de capture, présentation figée du paquetage et sons synchronisés du déploiement.

Les exécutions ci-dessous portent sur l’arbre local de `codex/reserve-loadout-deployment-20261210`, commencé depuis `c8345f74a01ef491f1145fd20d71f72c0cf04766`, avant publication du lot. Ce SHA est le point de départ de la continuation ; il ne désigne pas à lui seul les fichiers modifiés testés. Le rapport navigateur conserve les empreintes exactes de 811 sources testées ainsi que l’état de l’arbre. La révision publiée et les résultats distants sont consultables dans la PR associée à cette branche. La [PR 305](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/305) est une référence historique distincte.

## État des vérifications

| Vérification | Résultat établi | Preuve conservée |
| --- | --- | --- |
| Tests Node | **270 / 270 réussis**, 24 fichiers, Node v22.24.0, concurrence 1, code de sortie 0 ; 312,5 s. | [node-tests.log](node-tests.log) et commande ci-dessous. |
| ESLint | Code de sortie 0 sur 16 fichiers stables, puis dernière passe sur les trois fichiers navigateur ; **17 fichiers distincts** au total. Aucune erreur ni aucun avertissement ESLint. | [eslint.log](eslint.log), [browser-eslint.log](browser-eslint.log) et périmètre ci-dessous. |
| TypeScript ciblé audio | Contrôle ciblé réussi ; contrôleur et hook avec leurs dépendances importées. | [typescript-audio.log](typescript-audio.log), produit par l’exécution dédiée. |
| TypeScript global | Deux exécutions interrompues localement sous Node 24 puis Node 22 ; **aucune validation globale**. | [typescript-global-node24.log](typescript-global-node24.log), [typescript-global-node22.log](typescript-global-node22.log). |
| Navigateur | **35 / 35 contrôles réussis**, trois scénarios, Chromium 158.0.8127.0 ; aucune erreur JavaScript, aucune ressource manquante. | [Rapport](browser-final/report.json), [traces](browser-final/played-traces.json), [journal](browser.log), six captures. |
| CI distante | Les résultats locaux sont établis avant publication. Les gates GitHub restent une qualification distincte. | Consulter la PR de `codex/reserve-loadout-deployment-20261210` et son commit courant. |

Les journaux Node et ESLint ont été copiés sans ajout ni réécriture depuis les sorties locales de l’exécution. L’avertissement `UNDICI-EHPA` porte sur l’agent proxy expérimental de l’environnement ; il n’est pas un diagnostic ESLint. Les codes de sortie sont ceux relevés lors des exécutions et ne sont pas des lignes ajoutées aux journaux.

## Suite Node finale

Commande exécutée depuis `/workspace/scratch/7ed369999505/yautja-reserve` :

```bash
/workspace/scratch/7ed369999505/qa-node22/node_modules/node/bin/node --experimental-strip-types --test --test-reporter=spec --test-concurrency=1 \
  tests/reserve-hunt-presentation-v1.test.mjs \
  tests/reserve-hunt-deployment-audio-v1.test.mjs \
  tests/reserve-capture-availability-v3.test.mjs \
  tests/reserve-hunt-deployment-v1.test.mjs \
  tests/reserve-hunt-deployment-renderer-v1.test.mjs \
  tests/reserve-hunt-v1.test.mjs \
  tests/reserve-hunt-campaign-v1.test.mjs \
  tests/reserve-hunt-campaign-v2.test.mjs \
  tests/reserve-hunt-simulation-v2.test.mjs \
  tests/reserve-hunt-tactics-v1.test.mjs \
  tests/reserve-hunt-rescue-v1.test.mjs \
  tests/reserve-hunt-rescue-campaign-v1.test.mjs \
  tests/reserve-hunt-renderer-v1.test.mjs \
  tests/reserve-hunt-renderer-v2.test.mjs \
  tests/reserve-capture-catalogue-v2.test.mjs \
  tests/reserve-capture-native-equipment-v2.test.mjs \
  tests/reserve-capture-expedition-v2.test.mjs \
  tests/reserve-capture-intake-v2.test.mjs \
  tests/reserve-capture-panel-renderer-v2.test.mjs \
  tests/game-client-reserve-capture-v2.test.mjs \
  tests/save-storage-status.test.mjs \
  tests/save-recovery-import.test.mjs \
  tests/save-social-reconciliation.test.mjs \
  tests/reserve-hunt-intake-v2.test.mjs \
  > ../reserve-final-node-tests.log 2>&1
```

Le bilan brut indique 270 tests, 270 réussites, 0 échec, 0 annulation, 0 test ignoré et 0 `todo`, pour `312515.51699` ms. Les 17 tests du contrôleur audio ainsi que les tests de présentation et de filtrage sont inclus dans ce total.

La sélection couvre les nouvelles fonctions et leurs raccords : états du catalogue, protections des profils, corps natifs de capture, reçus et reprise du writer, commandes de chasse, simulation hybride, tactique, secours, rendus de terrain/déploiement et récupération des sauvegardes. Une réussite de ces scénarios Node ne vaut pas capture jouée de chaque profil dans sa campagne d’origine, ni parcours navigateur complet de `GameClient`.

## ESLint

Première passe finale sur les 16 fichiers stables, exécutée depuis le même répertoire :

```bash
/workspace/scratch/7ed369999505/qa-node22/node_modules/node/bin/node node_modules/eslint/bin/eslint.js \
  app/game/ReserveCaptureExpeditionPanelV2.tsx \
  app/game/ReserveHuntCommandV1.tsx \
  app/game/ReserveHuntDeploymentSceneV1.tsx \
  app/game/ReserveHuntEquipmentManifestV1.tsx \
  app/game/ReserveHuntFieldV2.tsx \
  app/game/useReserveHuntDeploymentAudioV1.ts \
  app/game/systems/reserveCaptureAvailabilityV3.ts \
  app/game/systems/reserveHuntDeploymentAudioV1.ts \
  app/game/systems/reserveHuntPresentationV1.ts \
  app/game/systems/reserveHuntSimulationV1.ts \
  app/game/systems/reserveHuntV1.ts \
  scripts/qa-reserve-presentation-worker-v3.mjs \
  tests/browser/reserve-presentation-v3.fixture.tsx \
  tests/reserve-capture-availability-v3.test.mjs \
  tests/reserve-hunt-deployment-audio-v1.test.mjs \
  tests/reserve-hunt-presentation-v1.test.mjs \
  > ../reserve-final-eslint.log 2>&1
```

Le runner navigateur était encore en cours de modification lors de cette passe. Après les corrections de la recette, une nouvelle passe a contrôlé ensemble :

- `tests/browser/reserve-presentation-v3.fixture.tsx` ;
- `scripts/qa-reserve-presentation-worker-v3.mjs` ;
- `scripts/qa-reserve-presentation-browser-v3.mjs`.

Cette passe est conservée dans [browser-eslint.log](browser-eslint.log). La fixture et le worker apparaissent dans les deux passes : le total est donc **17 fichiers uniques**, et non 19.

## TypeScript : portée et limites

Le contrôle ciblé audio utilise Node v24.22.3 et les deux entrées suivantes, avec leurs dépendances importées :

```bash
node_modules/.bin/tsc --noEmit --skipLibCheck --strict \
  --target ES2017 --lib dom,dom.iterable,esnext \
  --module esnext --moduleResolution bundler --jsx react-jsx \
  --resolveJsonModule --allowImportingTsExtensions \
  types/clan-war-v120-css.d.ts \
  app/game/systems/reserveHuntDeploymentAudioV1.ts \
  app/game/useReserveHuntDeploymentAudioV1.ts
```

La déclaration CSS du projet et la bibliothèque ESNext font partie de cette commande. `strict` est activé, tandis que `skipLibCheck` exclut la vérification interne des déclarations de bibliothèques. Le [journal dédié](typescript-audio.log) conserve l’exécution et son résultat. Ce contrôle ne valide ni toutes les entrées de l’application ni un build Next global.

Les deux contrôles globaux ont été tués par la limite locale de ressources sans produire de diagnostic TypeScript. Le journal Node 24 contient `Killed`. Le relevé du processus Node 22 indique `exit_code: -9`, soit SIGKILL, équivalent au code shell 137, après 57,78 s et avec un pic RSS relevé à 3 071 068 Ko. Ces interruptions restent des **contrôles incomplets** ; l’absence de diagnostic avant l’arrêt ne constitue pas un résultat de typage réussi.

## Navigateur — 35 contrôles réussis

Exécution sous Node v22.24.0, avec Chromium **158.0.8127.0**, sur les composants de production. Le navigateur local provient d’un paquet temporaire hors du dépôt ; le runtime Chromium système était absent et le téléchargement Playwright local n’était pas disponible. La CI conserve son installation Chromium épinglée par le lockfile, sans ajout de dépendance au projet.

```bash
RESERVE_QA_CHROMIUM=/tmp/chromium \
RESERVE_PRESENTATION_QA_OUTPUT=outputs/reserve-presentation-v3-final \
/workspace/scratch/7ed369999505/qa-node22/node_modules/node/bin/node \
  scripts/qa-reserve-presentation-browser-v3.mjs \
  > ../reserve-browser-final.log 2>&1
```

| Scénario | Parcours réellement exécuté |
| --- | --- |
| Ordinateur, 1440 × 900 | Filtres d’exclusion, motif et départ fermé, recherche sans résultat, hostilité conditionnelle ; départ normal, audio accepté, pause, rechargement du même manifeste, signaux déclarés blur/focus, caisse et fiche de paquetage, voile complètement ouverte, arrivée naturelle sur le terrain et contact final unique. |
| Mobile, 390 × 844, mouvements réduits | Choix mains nues, départ via les boutons, pause, coupure des effets par le contrôleur de réglages de la fixture, reprise et saut canonique ; absence d’armure et de masque, pas de rattrapage des contacts de descente, largeur du terrain contenue dans le viewport. |
| Ordinateur, 1440 × 900, lames seules | Départ avec mix activé et sons de descente acceptés, saut de déploiement, absence de rattrapage audio, même présentation figée, fiche des lames de poignet et absence d’armure/masque. |

Le [rapport brut](browser-final/report.json) contient les 35 contrôles, les dimensions, les **811 empreintes de sources**, les **89 empreintes de ressources natives** servies, les origines de ces ressources, les empreintes des bundles et six captures. Aucune source n’a changé pendant la recette. Les [traces jouées](browser-final/played-traces.json) conservent les commandes, les sauvegardes et les appels audio délégués aux ports réels.

Les appels propres au directeur de déploiement portent le nom de leur contact. Le terrain possède également son propre port de feedback ; un appel de ce port n’est pas compté comme un ancien largage rejoué. Les assertions d’interruption sont associées aux contacts de déploiement, tandis que le mix existant demeure l’autorité du volume final.

La perte de focus est exercée par **des événements blur/focus explicitement émis**, reçus par les vrais listeners React montés. Elle n’est pas présentée comme une manipulation du système de fenêtres. Le headless utilisé ne modélise pas de façon fiable le focus de deux onglets : une tentative antérieure a rencontré un crash de cible, et un contrôle de deux pages vides conservait `document.hasFocus()` vrai sur les deux. La recette finale n’utilise donc pas ce comportement comme oracle.

La préparation utilise les vrais reducers de fondation du clan, d’acquisition du vaisseau, de capture Endgame et d’admission en stase. Les prérequis déclarés restent explicites dans le rapport. L’acolyte est affecté à la coque réellement acquise, et les conditions du départ sont vérifiées avant montage. La [fixture](../../../tests/browser/reserve-presentation-v3.fixture.tsx) monte les composants Réserve et leur writer ; `GameClient`, le panneau général de réglages et la campagne entière ne sont pas parcourus dans cette recette.

### Contrôle visuel

La fiche de paquetage est lisible sur ordinateur et dans la pause mobile. Chaque voile ouverte reste au-dessus du rig de son propre acteur, vérifié par ses bornes DOM. Le joueur et Ka’rhek restent proches en projection : la voile de l’acolyte peut passer devant le corps du joueur. Cela constitue une limite de lisibilité du groupe ; aucune modification artificielle de leur position physique n’a été introduite.

![Paquetage pendant la descente](browser-final/desktop-cargo-manifest.jpg)

![Pause mobile sans armement](browser-final/mobile-unarmed-paused.jpg)

### Ajustements de la recette avant le résultat final

Les tentatives intermédiaires ont identifié un navigateur système absent, une affectation de coque erronée dans la préparation du test, un contrôle de réglages de fixture masqué par la scène plein écran, la limite de focus headless décrite ci-dessus et une assertion qui mélangeait feedback du terrain et contacts de déploiement. Ces points ont été corrigés dans le harnais de recette. Aucun de ces essais partiels n’est ajouté aux 35 contrôles finaux, et leurs captures intermédiaires ne remplacent pas les preuves finales.

## Intégrité des journaux copiés

| Fichier conservé | Source locale | SHA-256 |
| --- | --- | --- |
| `node-tests.log` | `../reserve-final-node-tests.log` | `08a9a8d22ecccb8ed9781d55a5373c0e7983d0913b75f9a9c2913e070315a765` |
| `eslint.log` | `../reserve-final-eslint.log` | `db12ad97221988bf346c55d06788e21a01bb6a683d69266bf732ed4d6d9763c8` |
| `browser-eslint.log` | `../reserve-browser-final-eslint.log` | `db12ad97221988bf346c55d06788e21a01bb6a683d69266bf732ed4d6d9763c8` |
| `typescript-global-node24.log` | `../reserve-typecheck.log` | `f3a2009c77e364f42f983eb6fd7ccfd052066dbde8b3bd669eb46c94f251b929` |
| `typescript-global-node22.log` | `../reserve-typecheck-node22.log` | `07ef1072ef515ab64c480ff763401f2ff0b5ad8472fa33b8f898e722c569f5ab` |

Les chemins sources sont relatifs au checkout lors de l’exécution. Les deux journaux ESLint sont identiques parce qu’ils ne contiennent que le même avertissement environnemental. Les empreintes ci-dessus établissent l’identité des copies ; elles ne certifient pas à elles seules les sources de l’application.

## Portée de la livraison

Ces preuves ne constituent ni une validation artistique 1:1, ni une validation d’écoute, ni une campagne entière parcourue de bout en bout. Les profils exclus restent exclus ; une approche disponible ne constitue pas une prise acquise. Les résultats d’un build, d’une CI ou d’un déploiement ne sont à annoncer qu’après leur exécution et leur rattachement à la révision correspondante.
