# Réserve V5 — inventaire des sources, raccords natifs et dettes artistiques

Date : 10 décembre 2026. Base du contrôle de fichiers : `c1895947d6bd14afdb6126fe999bf6544f574d1d`.

Le rendu V5 retrouve les cadres, orientations et marches déjà disponibles et sépare désormais la capture vivante de la mort. Les six sources Endgame qui partageaient un polygone disposent désormais chacune d’un sprite original identifié. **Cette intégration ne certifie pas une fidélité canonique 1:1 de tout le bestiaire.** Les silhouettes procédurales restantes, modèles substituts, poses absentes et revues artistiques ouvertes sont recensés ci-dessous.

## Périmètre et méthode

L’[inventaire JSON associé](reserve-native-art-audit-v5-20261210.json) contient **774 définitions** : les 755 profils de capture, les 10 offres du convoyeur et les 9 sources Endgame. Chaque entrée garde son identifiant, sa source, son art exact, les métadonnées graphiques connues, le modèle natif éventuel, la dette `artGap`, ses ressources de présentation et sa liaison éventuelle à une pose vivante V5. Les états issus de l’image de base sont regroupés sans perte dans `sourcePoseSets`, référencés par `sourcePoseSetId` ; leur origine distingue aussi les créations originales récentes.

L’inventaire contient aussi les 28 scènes des 4 mondes, leurs fonds et props, les ressources structurelles utilisées par les rendus, les 4 compagnons documentés et le manifeste de 40 mobilités. Ce dernier est un inventaire de ressources potentielles ; il ne signifie pas que les 40 mobilités sont admissibles au départ dans la Réserve. Les équipements combinatoires de `HunterRigPreview` restent régis par leurs manifestes propres ; ils ne sont pas recomptés comme des proies.

Les chemins ont été confrontés à `git ls-tree -r HEAD public/game`. Le catalogue et les résolveurs de production ont été chargés par le même chargeur TypeScript que les tests SSR. Les dimensions 1536×192 de plusieurs atlas V7/V8 ont été lues dans leurs images natives ; les autres dimensions déclarées dans cet inventaire proviennent des manifestes de production, sans prétendre à une inspection visuelle individuelle de 774 portraits.

Les compteurs d’admission ci-dessous décrivent le code V5 courant, après protection séparée des 30 figures V242 uniques. Ils comptent les profils `eligible` ou `requires-combat-proof` ; ils ne prouvent ni une occurrence hostile, ni une capture jouée, ni une acquisition.

### Résultats de l’inventaire de fichiers

| Mesure | Résultat observé |
| --- | ---: |
| Fichiers d’art de base distincts des 774 définitions | 303 : 297 historiques et 6 créations Endgame |
| Parmi les 297 fichiers historiques, absents de l’arbre Git de référence | 0 |
| Parmi les 297 fichiers historiques, non matérialisés localement lors de l’audit | 287 |
| Ressources distinctes de présentation d’acteurs V5, animations comprises | 704 |
| URLs de modèles natifs distinctes | 23 : 17 modèles et 6 animations de course |
| Fonds des scènes | 4 |
| Fichiers de props des scènes | 46 |
| Fichiers inventoriés au total, toutes fonctions confondues | 821 |
| Fichiers ni présents dans Git, ni présents localement | 0 |
| Nouvelles planches de poses vivantes | 5 planches, 10 poses |
| Nouveaux sprites originaux Endgame | 6 |
| Nouveaux PNG dont le SHA-256 a été recalculé et comparé au manifeste | 11 sur 11 conformes |

Les catégories se recouvrent : un PNG peut être à la fois source d’acteur et image d’une animation. Les totaux ne doivent donc pas être additionnés. Les fichiers non matérialisés relèvent du checkout partiel et ne constituent pas une absence d’art dans le dépôt. Les six sources Endgame nouvelles et les cinq planches de poses sont présentes dans l’arbre de travail, hors du commit de base ; leurs octets ont été contrôlés par SHA-256. Deux lignes du manifeste de mobilité, `blade_fighter_k93` et `hunter_speeder`, ont explicitement `src: null` et `usage: source-correction-required` ; elles ne sont pas des URLs cassées cachées dans les 821 fichiers.

## Couverture par famille

Les types visuels ci-dessous sont les déclarations du catalogue, pas des certifications artistiques nouvelles.

| Source | Profils | Admissibles sous conditions | Représentation déclarée | Admissibles avec `artGap` | Admissibles avec modèle natif |
| --- | ---: | ---: | --- | ---: | ---: |
| `hunt-ecology-v8` | 207 | 207 | 203 atlas distincts, 4 images distinctes | 0 | 0 |
| `hunt-legacy-v7` | 30 | 30 | Atlas distincts | 0 | 0 |
| `hunt-base` | 7 | 7 | 6 images distinctes, 1 image partagée | 0 | 0 |
| `homeworld-life-v229` | 135 | 122 | 45 atlas partagés, 88 contours procéduraux, 2 fenêtres V74 | 75 | 0 |
| `homeworld-hunt-v242` | 40 | 10 | Atlas partagés | 0 | 0 |
| `amengi-native-v1` | 20 | 6 | Images natives distinctes | 0 | 0 |
| `isles-fauna-v1` | 53 | 53 | Projection de volumes procéduraux | 53 | 35 |
| `isles-people-v1` | 43 | 20 | Projection de volumes procéduraux | 20 | 8 |
| `isles-verdant-v1` | 10 | 8 | Projection de volumes procéduraux | 8 | 8 |
| `isles-named-v1` | 15 | 0 | Projection de volumes procéduraux | 0 | 0 |
| `war-unit-v6` | 30 | 30 | Fenêtres natives des unités RTS | 0 | 0 |
| `war-fauna-v239` | 1 | 1 | Fenêtre native de la proie de sous-bois | 0 | 0 |
| `legacy-reserve-v66` | 160 | 0 | Atlas partagés historiques | 0 | 0 |
| `legacy-reserve-generic-v2` | 4 | 4 | Atlas partagés | 0 | 0 |
| **Total capture** | **755** | **498** | | **156** | **51** |

À la base `c1895947`, le même catalogue avait 528 profils admissibles sous conditions : les 30 boss, géants et world-bosses V242 étaient encore ouverts. Cette différence est une correction de politique de capture réalisée séparément ; le rendu V5 ne change aucune admission.

## Défauts corrigés dans le rendu V5

### Cellules natives, proportions et clipping

Les atlas de chasse utilisés ici comportent six cellules de **256×192**, dans une bande de **1536×192**. Le portrait d’intake utilisait un cadre 256×256 et `preserveAspectRatio="none"`. Son CSS `overflow: visible` laissait également la bande déborder du viewport SVG.

Le [résolveur de présentation](../../app/game/systems/reserveHuntArtPresentationV5.ts) fournit désormais les dimensions natives et la fenêtre exacte. Le [composant commun](../../app/game/ReserveHuntActorArtV5.tsx) utilise un SVG clipsé pour les portraits, un viewport distinct du pivot au sol pour les acteurs et une échelle uniforme. `ReserveHuntIntakePanelV1`, `ReserveCaptureExpeditionPanelV2`, `ReserveHuntFieldV2` et `ReserveHuntDeploymentSceneV1` partagent ce chemin. Le raccord Canvas de l’expédition source consomme le même résolveur dans `reserveHuntArtCanvasV5.ts`.

Le cadrage 4:3 décrit la cellule des atlas natifs. Une nouvelle pose détourée peut avoir une fenêtre serrée d’un autre ratio ; elle conserve son ratio réel, avec un cadre de référence 768×576 et un pivot mesuré. Elle n’est pas étirée pour remplir 4:3.

### Un captif vivant ne prend plus la pose de mort

Le contrat des atlas V7/V8 est : repos 0, marche 1/2, attaque 3, impact 4, mort 5. Les rendus Réserve associaient précédemment `stunned` à 5. Ils demandent maintenant `restrained` ; `captured` demande `stasis`, et seul `dead` demande `dead`.

Une pose vivante dédiée est utilisée lorsqu’elle existe pour l’image exacte. À défaut, l’atlas conserve la cellule d’impact 4 ; un acteur natif sans cette cellule reste dans sa pose tenue ou de repos. Cette solution de repli est explicitement mesurable (`living-native-hurt`, `living-native-idle`, `living-native-held` ou `living-native-still`). Elle évite un cadavre pour un vivant, mais ne constitue pas une animation de captivité complète.

Tant qu’une nouvelle image n’est pas chargée, `reserveHuntArtFallbackPresentationV5` garde les pixels de la source originale. Le changement de pose ne crée aucun acteur, ne modifie aucun état de combat, aucune occurrence de capture, aucun pivot physique ou aucune sauvegarde.

### Sens natif de Badlands

Les quatre définitions `badlands--prime-beetle`, `badlands--prime-scorpion`, `badlands--prime-lizard` et `badlands--prime-serpent` déclarent une image tournée vers la gauche (`singleSpriteV1.facing = -1`). Le transfert Réserve perdait cette information. Le catalogue conserve maintenant `art.nativeFacing`, et le retournement visuel vaut `facing × nativeFacing` pour une image unidirectionnelle.

Pour les vrais dessins gauche/droite RTS et les huit directions V74, le résolveur sélectionne le bon dessin et conserve `flipX = 1`.

## Animations natives réutilisables et raccordées

| Famille | Ressources réellement disponibles | Raccord V5 | Ce qui reste absent |
| --- | --- | --- | --- |
| Atlas V7/V8 | Deux dessins de marche, attaque, impact et mort ; cadence native déclarée selon l’ennemi | Cellules exactes et cadence source ; impact lisible ; mort séparée | Cycles de marche plus longs, vraie chute, captivité propre à la majorité des silhouettes |
| 30 unités `W3-U01` à `W3-U30` | 30 marches, 11 vrais clips de repos, 10 clips d’attaque ; vrais côtés gauche/droite | `resolveCombatArtV235` conserve la famille d’identité et ses recadrages/pivots | 20 unités sans clip d’attaque propre ; gestes d’impact, mort et captivité non universels |
| `war-fauna-v239/understory-prey` | 4 dessins de marche par côté | `resolveClanWarFaunaV239`, sans miroir pour fabriquer l’autre côté | Attaque, chute, mort et captivité dédiées |
| `homeworld-life-v229/ruines-badbloods` et `pillard-bad-blood` | V74 : 8 directions, repos et 4 dessins de marche par direction | Direction projetée, vrai crop, pivot et correction de hauteur native | Captivité, impact, chute et mort propres à cette famille |
| 20 profils Amengi, dont 6 admissibles | Images natives de production/calibration, une pose par acteur | Source conservée, aucun atlas d’une autre espèce emprunté | Marche et états d’action propres à chaque acteur |
| Six faunes originales Endgame | Six nouveaux PNG distincts, un dessin vivant par créature | Source propre et cadre alpha mesuré, origine générée explicite | Cycles de marche, attaque, chute, mort et captivité dédiés |
| 4 compagnons documentés | PNG de l’acteur, mesures alpha et appuis ; statut `static-draft` | Source native maintenue | Cycles animés et calibration des marges natives dans la Réserve |
| Mobilités | Manifeste de 40 entrées, 38 images ; `single-pose-static` | Image source admissible conservée | Animations et validation artistique/canonique du manifeste |

La Réserve utilisait auparavant la première image droite des unités RTS, bien que leurs autres images existent. Le contrôle initial de ces 30 images d’origine n’a trouvé aucune substitution d’identité : le problème était le raccord d’animation. Les familles les plus récentes restent préférées par le résolveur natif, notamment la marche/attaque V240 de `W3-U01` et le repos/attaque V244 de `W3-U11` avec sa marche V236.

Un clip spécialisé n’est déclenché que lorsque son `actionSemantic` correspond à l’action réellement engagée. Un tir générique ne reçoit pas un lancer de disque ou de filet. Un geste incompatible reste dans une pose native tenue, avec `native-action-unavailable`.

Le contrôle complémentaire `unusedNativeActionCandidates` du JSON conserve aussi les ressources existantes qui n’ont pas d’action correspondante dans cette Réserve : `carry` pour `W3-U16/U17/U19`, `work` pour `W3-U01/U16/U19/U20/U24` et `stabilize` pour `W3-U18`, chacune en vrais côtés gauche et droite. Tous leurs fichiers existent dans Git. Ils ne sont pas préchargés pour les proies et ne sont pas comptés comme de nouvelles actions jouables.

`clanWarCasualtyArtV243.json` contient en outre quatre poses statiques de patient `W3-U19` : `ground` et `carried`, gauche et droite, sous `/game/clan-war/v243/casualties/u19/`. La famille source est `generated-v236`, cohérente avec l’image V236 utilisée dans la Réserve. Ces ressources peuvent alimenter un futur état de blessure explicite. La pose portée exige son propre point d’attache au porteur ; aucune de ces poses médicales n’a été automatiquement assimilée à une contention au filet ou à une mort. Ces candidats supplémentaires sont séparés du compteur des 821 ressources de présentation/catalogue ci-dessus.

L’animation est échantillonnée depuis le tick de simulation existant à 30 Hz. Aucun minuteur supplémentaire n’a été ajouté. `reducedMotion` tient une image native ; à tick égal, le résultat est déterministe. Une pause conserve donc l’image échantillonnée, sous réserve de la fin normale du chargement d’une ressource jusque-là en repli.

## Poses vivantes générées : liaison et statut

Le [manifeste de poses vivantes](../../app/game/data/reserveLiveCapturePosesV5.json) lie exactement cinq images natives V7 à cinq nouvelles planches de deux poses. La [provenance](reserve-live-capture-v5-provenance.json) conserve les références, hashes, prompts, dimensions, observations d’alpha et limites de revue.

| Référence exacte | Nouvelle planche sous `/game/reserve-v5/poses/` |
| --- | --- |
| `/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png` | `colonial-marine-live-capture.png` |
| `/game/sprites/v7/enemies/humanoid-badblood/bad-blood-netmaster-sheet.png` | `bad-blood-netmaster-live-capture.png` |
| `/game/sprites/v7/enemies/fauna/hell-hound-stalker-sheet.png` | `hell-hound-stalker-live-capture.png` |
| `/game/sprites/v7/enemies/fauna/river-ghost-brute-sheet.png` | `river-ghost-brute-live-capture.png` |
| `/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png` | `xeno-drone-live-capture.png` |

Les images sources partagées ont plusieurs utilisateurs : ces cinq liaisons concernent 6 profils de capture admissibles, 5 offres du convoyeur et 66 anciennes définitions exclues qui partageaient déjà ces sprites. Les anciennes définitions restent exclues ; une pose ne rouvre aucun droit de capture. Une variante V8 portant un nom semblable ne reçoit pas automatiquement une pose V7.

L’origine de ces nouvelles poses est **`generated-native-reference`**, leur revue **`human-review-pending`**, leur fidélité canonique **non certifiée**. Les données QA sont séparées des libellés de jeu. Les planches ne sont pas des pixels natifs retrouvés ni des animations de marche nouvelles. Une attention particulière reste nécessaire pour le River Ghost : le raccord garde la référence du jeu, sans valider sa crête ou sa carapace contre un costume de tournage.

## Six silhouettes Endgame remplacées par leur art original

Les six identités ci-dessous utilisaient le même polygone de `endgameCaptureArtV2.ts` au début de l’audit. Elles ont maintenant chacune un PNG distinct de 1536×1024, une fenêtre mesurée, une orientation native déclarée et une provenance propre. Le [manifeste](../../app/game/data/reserveEndgameArtV5.json) lie les identités aux fichiers ; le [dossier de provenance](reserve-endgame-v5-provenance.json) conserve les prompts, limites alpha et empreintes complètes.

| Identité Réserve | PNG sous `/game/reserve-v5/endgame/` | SHA-256, préfixe vérifié |
| --- | --- | --- |
| `serekh-dune-burrower` | `dune-burrower.png` | `9f6aba75830f57bf` |
| `oseris-canopy-prowler` | `canopy-prowler.png` | `351915af7f1aac28` |
| `cinder-ash-salamander` | `ash-salamander.png` | `4259b44c940212ad` |
| `naraka-mire-hydra-young` | `mire-hydra-young.png` | `7c5dbc0f76889220` |
| `mycora-spore-bearer` | `spore-bearer.png` | `aa386dbcec357265` |
| `acheron-obsidian-sentry` | `obsidian-sentry.png` | `27a63650ed758037` |

Les six empreintes complètes recalculées correspondent à leur manifeste et figurent aussi dans `resources[].sha256` de l’inventaire. Les PNG sont conservés sans retouche locale des pixels ; le rendu recadre la fenêtre déclarée. Leur statut est **`generated-original` / `human-review-pending`**. Ce sont des créations d’espèces originales du projet, et non des reproductions de créatures de film certifiées 1:1.

Les neuf sources Endgame ont ainsi un fichier propre ou une ressource native explicitement attribuée ; aucune des neuf ne retombe désormais sur le polygone générique. Les trois sources existantes restent Cryostalker (`/game/sprites/cryostalker.webp`), mercenaire (`/game/sprites/mercenary.webp`) et Reef Stalker (`/game/sprites/v8/ecology/pelagos-m/reef-stalker-sheet.png`). Le repli procédural demeure uniquement pour une identité inconnue, sans lui emprunter l’anatomie d’une autre créature.

Le dessin unique de ces six créations n’est pas une famille d’animation complète. Leur marche et leur captivité utilisent encore une image tenue ; les animations et la revue artistique restent à produire. Leur cadrage est raccordé à l’expédition Endgame, à la Réserve et à l’intake, avec une origine générée conservée jusque dans les attributs de contrôle.

## Dettes qui empêchent encore une affirmation « tous les sprites 1:1 »

### P1 — 156 profils admissibles gardent une silhouette procédurale

Les 75 contours de Homeworld et les 81 volumes admissibles des Isles restent explicitement marqués `artGap`. Leurs propriétés physiques, leur origine et leur identité peuvent être précises alors que leur image reste générique.

51 de ces profils disposent d’une référence de modèle natif dans le catalogue. Le dépôt contient les 23 URLs de modèle/course recensées, mais la Réserve n’effectue pas encore une projection animée de ces GLB. Une capture de ces modèles, à direction et échelle contrôlées, est un chantier possible ; elle doit conserver leur armement, leurs variantes, leurs appuis et leurs vraies animations.

Ces 51 profils admissibles se répartissent sur 14 modèles de base : `ours-brun` (3), `loup` (4), `buffle` (3), `cerf` (8), `jaguar` (5), `sanglier` (3), `chien` (4), `crocodile` (6), `lion` (2), `requin` (2), `unite-tactique` (3), `braconnier` (6), `biker` (1) et `detenu` (1). Les quatre derniers disposent aussi d’une URL `*-course.glb`. L’absence de `runUrl` pour les autres ne prouve pas l’absence d’animations embarquées dans leur GLB : cette inspection n’a pas décodé leurs clips internes.

Le modèle source peut lui-même être un substitut. Exemples vérifiés dans les données :

| Identité déclarée | Modèle actuellement référencé | Conséquence |
| --- | --- | --- |
| `morse` | `buffle.glb`, teinte brune | La projection exacte du modèle reste anatomiquement un buffle. |
| `mouton` | `sanglier.glb`, teinte claire | Une recoloration ne suffit pas à obtenir un mouton. |
| `puma` | `jaguar.glb` | La fidélité de la silhouette et de la robe reste à revoir. |
| `ours-polaire` | `ours-brun.glb`, teinte claire | Variante source existante ; proportions et pelage ne sont pas validés par ce transfert. |
| `loup-arctique` | `loup.glb`, teinte claire | Variante source existante ; ne pas compter la teinte comme une animation. |

Les raccords de modèles proviennent notamment de `reserveCaptureExtendedSourcesV2.ts` et `data/islesModelsV1.json`. Il faut d’abord décider si le substitut source est accepté ou corriger la référence, puis produire la projection 2D. Le brancher sans cette distinction ferait disparaître le diagnostic sans résoudre la fidélité.

### P1 — poses et cycles absents au-delà des cinq familles traitées

La plupart des sources n’ont toujours pas de pose native de contention ou de stase. Les cinq planches V5 couvrent une partie précise des références, et le repli vivant reste visible ailleurs. La suite utile consiste à prioriser les acteurs effectivement rencontrés, avec une fiche par source : côté natif, marche, attaque réelle, impact, chute, immobilisation vivante, stase et mort. Le nombre de fichiers ne doit pas servir de substitut à une vérification d’anatomie ou de geste.

### P2 — réemplois historiques à ne pas confondre avec des portraits uniques

- `sere-voss` et `oren-kest` utilisent exactement `frontier-raider-sheet.png`.
- `ghost-amber` et `ghost-dusk` partagent `river-ghost-brute-sheet.png`.
- `marek-toll` utilise le marine colonial ; `ilya-rhen`, le sniper colonial. Ce sont des liaisons de jeu existantes, pas des portraits individuels nouvellement validés.
- `hunt-base/razor-hound` utilise `/game/sprites/v4/cryostalker-runner.png`. Le catalogue le déclare comme image source partagée ; cela ne valide pas l’anatomie d’un chien.
- Les 160 anciennes définitions `legacy-reserve-v66` réutilisent des atlas génériques. Elles restent exclues des nouvelles acquisitions. Une ancienne sauvegarde conserve leur source sans prétendre restaurer un portrait propre à chacun.
- Les créatures régionales V242 partagent leurs atlas avec les rôles natifs. Les 30 figures à trophée unique ou mort imposée sont protégées séparément ; la présence d’un atlas ne justifie pas leur duplication.

### P2 — compagnons, montures, préparation et transports

Les quatre PNG `eclisse`, `breche`, `lance-fendue` et `opale` sont répertoriés dans `companionPilotArt.ts` avec leurs dimensions, limites alpha et pivots. Le rendu Réserve conserve leur image mais ne consomme pas encore ces mesures comme fenêtres d’animation. Les boucles génériques de chien du menu, dont `ac-hound-idle.sheet.webp`, ne prouvent pas qu’il s’agit de Brèche : elles ne sont pas un remplacement automatique acceptable.

Les lignes de soutien de préparation/débrief ont encore des cas où l’acolyte ou le chien reçoit un sigil plutôt que sa ressource disponible. Les personnages équipés utilisent déjà `HunterRigPreview` en scène ; une vignette devrait réutiliser cette identité et le paquetage gelé. Les chiens peuvent réutiliser leur image exacte. Ce raccord de vignettes est distinct de la production de cycles manquants.

Les montures conservent leur ressource du manifeste de mobilité, dont les statuts `single-pose-static`, `artValidated: false` et `canonValidated: false` restent ouverts. La présence d’une image de catalogue n’atteste pas une animation de transport.

La cinématique utilise les vrais corps, l’art natif de la caisse (`/game/clan-war/v240/terrain/mission-cargo-crate-ground.png`), les fonds et props existants, ainsi que des dispositifs de dépose et effets vectoriels originaux. Les cages de stase sont aussi des éléments graphiques de présentation. Le dépôt contient des pods de vaisseaux et des cages dans d’autres contextes, mais il n’existe pas ici de preuve qu’un véhicule complet ou une cage au sol constitue le bon sprite de capsule suspendue pour chaque passager. Ces effets ne doivent pas être annoncés comme des sprites canoniques retrouvés.

## Contrats de rendu et critères de recette

Les sélecteurs DOM communs sont `data-reserve-art-v5` (pose demandée), `data-reserve-art-src`, `data-reserve-art-source` (origine), `data-reserve-art-review`, `data-reserve-art-clip`, `data-reserve-art-frame`, `data-reserve-art-fallback`, `data-reserve-art-native-facing`, `data-reserve-art-flip` et `data-reserve-art-window-v5` (fenêtre interne). En cinématique, `data-deployment-art-source` distingue aussi les poses générées du natif.

Critères à observer dans les parcours desktop et mobile, en mouvement normal et réduit :

1. Une proie `stunned` ou `captured` n’affiche jamais la cellule 5. Une nouvelle pose chargée remplace le repli vivant sans supprimer le corps.
2. Le portrait d’atlas natif montre une seule cellule 256×192, avec un clipping effectif et sans étirement. Une pose générée montre uniquement sa fenêtre mesurée.
3. Le pied du sprite reste au pivot de l’acteur ; une marche ou un changement de direction ne déplace ni le corps physique, ni la cage, ni la ligne de transport.
4. Les unités RTS montrent leurs dessins gauche/droite et les sujets V74 leurs fenêtres directionnelles. Le retournement n’inverse pas deux fois une image Badlands déjà tournée à gauche.
5. Une pause conserve le tick et l’image d’animation. En mouvement réduit, une vraie image native tenue reste visible ; les callouts de dépose continuent leur contrat V4.
6. Après capture et retour, l’intake et la liste de stase gardent la même source d’identité ; aucune recherche par simple nom d’espèce ne substitue un autre acteur.
7. Les 5 sources générées portent `generated-native-reference` et `human-review-pending`. Les variantes V8 semblables restent sur leur propre source tant qu’elles n’ont pas de liaison exacte.

## Vérification réalisée pour ce périmètre

Les tests ciblés suivants ont été exécutés ensemble :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/reserve-hunt-art-presentation-v5.test.mjs \
  tests/reserve-hunt-deployment-renderer-v1.test.mjs \
  tests/reserve-hunt-intake-v2.test.mjs
```

**22 tests réussis** : 12 contrats de présentation V5, 8 contrats de dépose et 2 contrats d’intake. Ils couvrent les 774 définitions pour l’absence de cellule de mort chez les vivants, les 30 unités RTS, les deux côtés de la faune, les 8 directions V74, les 4 faunes Badlands, les 10 poses dédiées, les échelles/pivots, le repli de chargement, l’isolation des sources, les URLs natives et le déterminisme. Les tests de Canvas et la recette navigateur de bout en bout sont conduits séparément dans le chantier principal ; leurs résultats ne sont pas déduits de ces tests SSR.

Cette passe n’a pas effectué de revue artistique humaine, de certification canonique générale ou de mesure de performance. Les statuts ouverts du manifeste restent inchangés.
