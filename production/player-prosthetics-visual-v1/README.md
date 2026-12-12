# Reconstruction visible du bras — tranche du 10 décembre 2026

**Complément — absence avant soin :** la [qualification suivante](../../docs/campagne/atelier-absence-bras-v1-20261210.md) couvre désormais le bras réellement omis après impact, le retour, le rechargement avant traitement, la reconstruction visible et le second rechargement : 21/21 contrôles et 175/175 tests sur `ebc1d32e4` propre. Son [reçu distinct](missing-arms-20261210/verification.json) conserve les deux essais et leurs sources. Les résultats historiques ci-dessous ne sont pas réécrits.

**Suite qualifiée :** le [parcours clinique du 10 décembre](../../docs/campagne/atelier-reconstruction-visible-v1-20261210.md)
rejoue impact natif, marche au poste, reconstruction visible et rechargement sur
`9201f34e8` propre : 15/15 contrôles, aucune ressource absente et quatre captures
inspectées. Le [reçu de reprise](resume-20261210/verification.json) conserve
ses propres sources et la tentative interrompue ; les preuves historiques
ci-dessous gardent leur portée et leurs limites.

## Résultat et provenance

Le dossier clinique du propriétaire produit désormais une projection de rendu séparée de son apparence. Un bras `clan-arm` réellement installé remplace ses trois segments biologiques dans le rig DOM, le déplacement Canvas et le compositeur de chasse. Une blessure seule, un accessoire cosmétique, un dossier d'un autre propriétaire ou une version inconnue ne produisent pas de reconstruction.

Les six PNG proviennent exactement de `public/assets/user-variants/ref12-crowned-cyber-hunter/` : `upper-arm-back`, `forearm-back`, `hand-back`, `upper-arm-front`, `forearm-front` et `hand-front`. Aucun PNG source n'a été modifié. Leur réemploi est une **adaptation originale du clan**, marquée `generated-unvalidated`, avec l'identité de source `ref-12` conservée. Ce travail ne constitue ni une reproduction Bionic/Jotun, ni une validation artistique humaine, ni une certification de fidélité 1:1. Les modèles cliniques de référence restent `reference-only`.

Le bras gauche est attaché aux os `armFrontUpper`, `armFrontLower`, `handFront` ; le droit aux os `armBackUpper`, `armBackLower`, `handBack`. Ce contrat suit le placement historique du calculateur de poignet et des lames dans le rig V3. L'inversion du personnage déplace la même anatomie à l'écran sans changer le côté clinique.

Les pièces conservent leurs proportions et rejoignent les deux articulations du membre receveur avec l'ajustement existant `fitUserHunterForeignPartV251`. Elles ne reçoivent ni pigmentation de peau, ni filet biologique, ni nouvelle valeur de dégâts. L'armure utilise la véritable silhouette alpha du bras remplacé. L'équipement porté reste équipé. Les banques de compagnons de la chasse ne reçoivent pas le dossier du joueur.

## Preuves de cette tranche

Les preuves ci-dessous proviennent du worktree basé sur `c8345f74a01ef491f1145fd20d71f72c0cf04766`. Les empreintes des fichiers ciblés du rendu et de la recette figurent dans le reçu navigateur ; le SHA de base ne doit pas être présenté comme contenant les changements non encore committés de cette exécution.

| Preuve | Résultat observé | Portée exacte |
| --- | --- | --- |
| `NODE_TARGETED_TESTS.txt` | 20 tests réussis, 0 échec, environ 7,7 secondes | 8 nouveaux tests cliniques visuels et 12 tests adjacents d'ajustement et de déplacement ; aucune certification visuelle implicite |
| `browser/primary-attempt-03/PLAYER_PROSTHETIC_VISUAL_RECEIPT.json` | 4 contrôles réussis, 5 captures, aucun asset absent ni erreur JavaScript | Vrais renderers de production hébergés dans une fixture React déclarée, gabarit `classic` ; blessure et propriétaire sont des entrées de fixture |
| `source-raster-inspection.json` | Six PNG RGBA non vides et transparents, dimensions et SHA256 relevés | Inspection technique des sources ; ne valide pas leur fidélité à une référence de franchise |

Commande des tests ciblés :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/player-prosthetics-visual-v1.test.mjs \
  tests/user-hunter-part-fit-v251.test.mjs \
  tests/homeworld-traversal-avatar-v246.test.mjs
```

Commande de la preuve navigateur primaire :

```sh
CHROMIUM_PATH=/tmp/chromium \
YAUTJA_PROSTHETICS_VISUAL_QA_SCOPE=primary \
YAUTJA_PROSTHETICS_VISUAL_QA_OUTPUT=production/player-prosthetics-visual-v1/browser/primary-attempt-03 \
node scripts/qa-player-prosthetics-render-v1.mjs
```

Les tests vérifient le propriétaire, l'immuabilité de la projection, les soins gratuits, la persistance via le normaliseur réel, le côté anatomique explicite, l'absence de pigments biologiques sur le métal, les passes de profondeur montées et l'alpha de l'armure. Les raccords proximal et distal sont vérifiés dans 72 combinaisons de corps/côté/orientation/pose, incluant le corps natif et deux références utilisateur segmentées. Ces assertions de géométrie ne remplacent pas une inspection d'animation.

Le navigateur attend le décodage des trois pièces médicales et la correspondance du gabarit/côté clinique des deux Canvas avant chaque capture. Il anime réellement la course avant de la figer. Les cinq captures suivantes ont été ouvertes et inspectées individuellement par l'agent :

| Capture dans `browser/primary-attempt-03/` | Observation technique |
| --- | --- |
| `classic-right-idle.png` | Bras mécanique droit visible dans les trois renderers, raccord à l'épaule, au coude et au poignet ; acteur témoin sans reconstruction |
| `classic-right-run.png` | Pose de course animée puis figée ; aucune double anatomie visible sur le bras remplacé |
| `classic-right-mirrored-run.png` | Le même bras droit change de côté à l'écran avec le corps ; le dossier reste droit |
| `classic-left-mounted-contact-fixture.png` | Bras gauche conservé sur la pose résolue par les contacts montés ; pas de retour de la main biologique remplacée |
| `classic-left-reloaded.png` | Bras gauche retrouvé après rechargement du vrai normaliseur de sauvegarde ; acteur témoin inchangé |

Ces observations sont une inspection technique de raccord. Elles n'attribuent pas le statut artistique `validated`. Les bords de certaines découpes sources sont occupés par des pixels visibles ; cette caractéristique préexistante figure dans le rapport raster et n'a pas été dissimulée par un changement des sources.

Les tentatives antérieures sont conservées : la première s'est arrêtée sur des assets absents du checkout partiel ; `primary-attempt-02` a capturé repos/course/inversion avant de s'arrêter sur la main biologique de grip opposée absente. La troisième tentative, après hydratation des fichiers exacts, est le résultat navigateur primaire réussi. Aucun de ces résultats ne remplace ou ne renomme les preuves cliniques historiques 47/19/12.

## Limites fonctionnelles et graphiques

Cette tranche dessine les bras reconstruits. Les jambes et les yeux cliniques n'ont pas de reconstruction graphique produite ici. Avant le soin, un membre perdu reste enregistré et traité par les règles cliniques existantes, mais le rendu ne dessine pas encore son absence ou un moignon. Le descripteur conserve l'état endommagé d'une prothèse ; aucun sprite spécifique de dommage n'a été inventé.

La recette de renderers utilise une fixture déclarée. Elle ne prouve pas une blessure déclenchée par le combat, le trajet jusqu'au soigneur, un départ de mission ou une balade à dos de monture. Le cas monté montre un solveur de contacts sans scène de transport. Les parcours GameClient appartiennent à leur recette distincte et à leurs propres reçus. La recette primaire n'a pas effectué la revue visuelle des cinq autres gabarits natifs ni de toutes les apparences utilisateur ; les tests de transformations ont une portée plus large, sans conférer à ces apparences une validation visuelle.

Le raccord des renderers est opt-in par propriété `prostheticsVisualV1`. Une vue qui ne la transmet pas ne reçoit pas automatiquement le dossier du joueur. Les appels suivants, lus pendant la clôture de cette tranche, restent sans cette projection et doivent être traités dans une suite dédiée si leur joueur doit refléter l'état clinique :

| Famille | Appels encore non raccordés repérés dans le code |
| --- | --- |
| Autres déplacements du monde d'origine | `HomeworldRegionV68.tsx`, `HomeworldPassageV67.tsx` ; certaines branches gardent une plaque de personnage entière |
| Réserve et déploiement | `ReserveHuntFieldV1.tsx`, `ReserveHuntFieldV2.tsx`, `ReserveHuntDeploymentSceneV1.tsx` |
| Expéditions et Terre | `HomeworldExpedition.tsx`, `GlassDesertExpedition.tsx`, `EarthFieldPanel.tsx`, `EarthOkavangoV171.tsx` |
| Isles | Le kit transmis par `IslesModeV1.tsx` au compositeur ne porte pas la projection clinique |
| Autres présentations du vaisseau | `ShipHub.tsx`, `ShipLevelScene.tsx`, `ClanShipInterior.tsx` |
| Scènes spécialisées et narratives | Par exemple `TrophyTutorialBay.tsx`, `WarpModuleBay.tsx`, `PlayerAnchorage.tsx`, `SpaceRescueTransferSceneR1EE.tsx`, `SpaceRescueRecoverySceneR1EH.tsx`, `QuatzaRijScene.tsx` |

Cet inventaire est une lecture de callsites, pas une exécution de ces modes. Les PNJ, compagnons et catalogues de pièces doivent conserver leur identité propre ; l'absence du dossier médical du joueur dans leurs aperçus est intentionnelle. Aucun nouveau bonus, malus de combat, coût de réparation, règle d'honneur ou mutation de sauvegarde n'a été ajouté par les renderers.

La revue des raccords dans le parcours clinique réel, les autres gates de CI et le commit final sont suivis séparément par l'intégration. Le seul essai local de typecheck global de cet agent s'est arrêté sur la limite mémoire du processus Node ; il ne constitue pas un succès de compilation ni un diagnostic TypeScript.
