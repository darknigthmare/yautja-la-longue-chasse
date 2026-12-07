# Reprise des manquants — 7 décembre 2026, complément B

Cette livraison poursuit la demande « continue les manquants et les refusée » à partir du commit publié **`4b14dcd0658d5edd87ebfdcc7c903cf4feeee7c9`**. Les quatre personnages encore absents de la série 03 disposent maintenant d’un corps modulaire intégré : **Exiled, Pirate, Chitine verte et le guerrier vert à hache**. La série atteint ainsi **34 personnages admis sur les 34 sujets de personnages inventoriés**.

Les images demeurent **`generated-unvalidated` ; leur fidélité artistique 1:1 n’est pas certifiée**. L’admission technique, le fonctionnement de la personnalisation et la conformité artistique aux références sont des contrôles distincts.

![Quatre nouveaux assemblages exportés](new-characters-review.png)

## Livraisons nouvelles

| Sujet | Corps propres | Équipements par défaut | Armes disponibles |
| --- | ---: | --- | --- |
| 6 — Exiled | 15 segments | 14 pièces réutilisées de sa collection existante | Les trois modèles existants : Hook, lames de poignet et canon plasma |
| 7 — Pirate | 15 segments | 11 nouvelles pièces | Deux nouveaux modèles : lame de poignet et canon plasma |
| 12 — Chitine verte | 15 segments | 12 pièces réutilisées ; la coiffe détachable est exclue des défauts pour conserver la plaque biologique de tête | Les trois modèles existants : canon plasma, lame de poignet et épée |
| 29 — Guerrier vert à hache | 15 segments | 19 nouvelles pièces, dont cinq panneaux de filet | Une nouvelle hache, sur la famille de combat existante |

Le complément ajoute au catalogue **quatre personnages, 60 segments corporels, 41 équipements et trois modèles d’armes**, soit **101 nouvelles pièces**. Les 26 équipements réutilisés par défaut sur Exiled et Chitine ne sont pas comptés une seconde fois. Aucun identifiant d’arme n’est dupliqué dans leurs nouveaux corps : l’interface retrouve les armes par les collections des équipements sélectionnés.

Les 41 nouveaux équipements comprennent **16 panneaux de filet**, issus de quatre planches natives distinctes :

| Sujet | Panneaux | Zones couvertes |
| --- | ---: | --- |
| 20 — Couronne osseuse | 5 | Torse, deux bras supérieurs, deux cuisses |
| 35 — Trophées dorés et cape rouge | 3 | Torse et deux cuisses |
| 36 — Hybride xéno | 3 | Torse et deux bras supérieurs |
| 29 — Guerrier vert à hache | 5 | Torse, deux bras supérieurs, deux cuisses |

Ces filets possèdent de vraies ouvertures transparentes, sans peau entre les cordons. Ils suivent les os correspondants et se retirent indépendamment des armures. Leur placement utilise une échelle uniforme avant rotation. Les sources, les prompts, les mesures des ouvertures et les preuves de conservation sont dans le [dossier filets](nets/README.md) et son [relevé géométrique](nets/registration-proof.json).

## Sources et décisions d’intégration

Les [neuf demandes de génération](generation-events.json) ont livré **huit images** : deux bases corporelles, deux kits modulaires complets et quatre planches de filet. La neuvième demande, pour le corps Radiant, a été refusée. Les découpes, masques alpha et montages de contrôle ne sont pas comptés comme de nouvelles générations. Les prompts exacts sont conservés dans les dossiers de chaque sujet et sous `nets/*-prompt.txt`.

- [Exiled : sources, corps et réutilisation de la collection](exiled/README.md). Les pivots sont mesurés dans la bbox réelle du corps ; un cap de cou réduit évite de répéter le bas du visage sur le torse. L’ancrage du canon porté est traduit vers la même épaule que l’arme active, sans déplacer les autres équipements ni modifier les sauvegardes.
- [Pirate : partitions natives et visage corrigé](pirate/README.md). L’œillère et le demi-masque sont séparés ; l’étoffe jade est séparée de la ceinture. Les partitions recomposent leurs groupes sources avec une erreur RGBA de zéro. La contre-revue a conduit à abaisser le demi-masque et à aligner l’œillère : l’œil libre conserve un alpha d’équipement nul à son centre, l’autre est couvert.
- [Chitine verte : anatomie et cap de tête](chitin/README.md). La plaque verte et les pointes appartiennent à la tête biologique. Les deux yeux et les mandibules restent sur son segment. Le rayon local du cap de cou évite la duplication de la bouche dans le torse. La coiffe de la collection reste disponible mais n’est pas équipée par défaut.
- [Guerrier vert à hache : masque évidé et pièces retenues](green-axe/README.md). La mâchoire orange incorporée au masque du kit a été exclue de son alpha ; le vrai visage apparaît à travers l’ouverture. Deux jambières sont utilisées, le troisième doublon de la planche est écarté. L’unité d’épaule reste un support mécanique ; elle n’est pas inventoriée comme un canon non attesté. L’identité canonique de ce sujet demeure non établie.

La revue des corps en course a ensuite révélé de fines portions internes de biceps encore rattachées au torse. Les quatre layouts déclarent maintenant deux contours `bodySegmentTransfers`, appliqués après les raccords articulaires. Les pixels sélectionnés, y compris les franges semi-transparentes, sont réattribués au bras correspondant ; aucun pixel source n’est repeint. Les huit régions sont vides sur le torse après transfert, les autres segments restent identiques et chaque corps se reconstitue avec une erreur RGBA de zéro. Les [preuves avant/après](body-segment-transfers/) conservent les découpes et les captures qui ont motivé cette correction.

La revue indépendante a aussi corrigé un défaut de l’ancien plastron Exiled : **1 319 pixels de bandes peau/filet** autour de sa languette inférieure ont été retirés par un contour alpha plus serré. Le canevas **274 × 264**, les placements, les identifiants et les enregistrements de la collection restent identiques. Les valeurs RGBA des pixels survivants et les 17 autres PNG de la collection/armes sont inchangés. Le [reçu de correction](exiled/chest-alpha-correction.json) distingue cette exception de la réutilisation générale des équipements.

## État des catalogues

| Périmètre | Personnages | Segments corporels | Équipements propres | Collections / pièces | Modèles d’armes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Série 03 | 34 | 510 | 471 | 5 / 33 | 52 : 46 de personnages et 6 de collections |
| Catalogue global | 80 | Inclus dans les 2 368 pièces | Inclus dans les 2 368 pièces | 7 | 166 modèles / 185 PNG |

Les six morphologies natives du jeu et les montures restent comptées séparément. La série utilise les animations de pose, les familles d’armes et les règles de possession existantes. Sélectionner un personnage ou un équipement ne débloque pas automatiquement ses armes.

## Vérification

Le [bilan consolidé](verification.json) constitue le résultat courant, avec empreintes des catalogues, commandes et versions. Il est accompagné de la [conservation du socle publié](retention.json), du [contrôle des fichiers publics](public-assets-check.json), des [résultats navigateur](browser/verification.json) et de la [revue visuelle des poses](visual-review.json).

La passe technique comprend **109 cas réussis, aucun échec**, couvrant l’import, les dépendances des collections, l’admission des quinze segments, le retrait et la sauvegarde, le raccord des canons, la réaffectation des pixels des bras, les cinq nouveaux emplacements de filet, l’arsenal et son cadrage. Les exports des quatre nouveaux corps reconstituent leurs bases normalisées avec une erreur RGBA maximale de zéro. Le contrôle global de l’arsenal vérifie **185 PNG**.

La recette navigateur utilise les vrais composants de personnalisation, le DOM, Homeworld et le rendu Canvas partagé. Elle inspecte les sept personnages concernés, leurs références et aperçus, chaque équipement retiré, le corps sans équipement, l’emprunt d’un masque, les armes sélectionnées et la persistance après rechargement. Les six poses sont l’attente, la course, le saut, la chute, l’escalade et l’extraction, chacune dans les deux orientations. La passe finale compte **44 scénarios réussis et 84 combinaisons de pose/orientation équipées**, avec **14 combinaisons supplémentaires de course sans équipement**. Aucune erreur JavaScript ni ressource manquante n’a été relevée. La revue visuelle indépendante porte sur **56 captures finales**, sans anomalie technique bloquante restante observée. Les **284 captures PNG** sont conservées octet pour octet : 82 restent directement consultables et 202 sont rangées dans sept archives ZIP contrôlées. L’[index des captures](capture-archives/index.json) associe chaque image à son emplacement et à son empreinte.

Le cadrage du Canvas de recette utilise désormais la caméra de contenance déjà présente dans la fixture. La précédente caméra fixe pouvait couper les mains de Chitine en course ; le renderer de jeu n’a pas été modifié. Chaque vue équipée et chaque contrôle de course sans équipement vérifie aussi une bordure transparente de quatre pixels autour de la silhouette. Le [reçu de cadrage](qa/inspection-camera-correction.json) distingue cette correction des changements de segmentation.

Une première passe a été interrompue par une saturation de l’espace de travail pendant l’écriture des diagnostics. Les deux documents affectés ont été restaurés, les exports finaux préservés et la recette entière relancée après les corrections visuelles. Les journaux `qa/enospc-incomplete-*` sont des traces d’interruption ; ils ne sont pas utilisés pour compter les résultats réussis.

L’environnement local emploie Node 24.22.3, TypeScript 5.9.3, esbuild 0.25.12, Chromium 158.0.8127.0, React/ReactDOM 19.2.6 et Playwright Core 1.62.1. Le projet déclare React/ReactDOM 19.2.8 et Playwright Core 1.63.0. Cette recette ciblée ne constitue pas un build Next complet, un contrôle TypeScript de toute l’application ou une passe ESLint avec le lockfile exact. Aucun parcours de campagne complet ni validation artistique humaine n’est revendiqué.

## Manques et limites qui restent

**Radiant reste sans nouveau corps.** Sa nouvelle demande unique a été refusée au stade `output`, catégorie `other`, sans cause plus précise. Aucune relance n’a suivi ce refus ; ses 13 équipements, ses deux armes et son étude équipée restent disponibles. Le [reçu exact](../../user-variants-series02/continuation-20261207b/radiant/generation-result.json) est conservé.

Pirate conserve ses vêtements de cuir, son pantalon, ses sandales et les fines mailles d’avant-bras/cuisses dans la base. Ces dernières ne sont donc pas des accessoires entièrement détachables dans ce complément. Exiled conserve sa couverture opaque et une texture losangée dont la lecture écailles/filet reste à revoir artistiquement. Le large pagne de Chitine se répartit en partie sur les segments de cuisse ; la course a été contrôlée dans les deux orientations, sans que cela certifie tous les cycles possibles de l’adaptation. Les vêtements opaques permanents des autres bases restent décrits par sujet.

Les surfaces cachées, visages sous masque et portions absentes des références sont reconstruits. Les anciennes bases noir/rouge et bleu acier ne deviennent pas des anatomies biologiques certifiées. Le fusil bleu reste incomplet dans sa source, et l’utilisateur n’a pas de référence entière supplémentaire. Les profils anatomiques montés en trois quarts du rhino et des six corps natifs restent des chantiers historiques séparés ; les images, animations et profils déjà intégrés ne sont pas remplacés.

Le [registre courant des manquants](../missing-assets.json) conserve ces limites, les états historiques des refus et les nouvelles résolutions séparément. Aucun corps manquant n’est remplacé silencieusement par un personnage générique.

## Publication et reproduction

Ce complément est destiné à la **PR #265**, toujours en brouillon sur `feat/user-variants-continuation-20261207`, avec `codex/bible-consolidation-20261203` comme base. Il ne fusionne aucune PR et ne déploie pas de production.

Les commandes principales sont documentées dans le [README de production](../README.md). Pour reproduire la recette ciblée :

```sh
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 \
  tests/user-variant-series03-pipeline.test.mjs \
  tests/user-variant-series03-accessories.test.mjs \
  tests/user-variant-series03-character-equipment.test.mjs \
  tests/user-variant-series03-linked-equipment.test.mjs \
  tests/user-variant-series03-segment-transfers.test.mjs \
  tests/user-variant-series03-cannon-reflection.test.mjs \
  tests/user-hunter-variants-series03.test.mjs \
  tests/user-hunter-variants.test.mjs \
  tests/produced-arsenal-pipeline.test.mjs \
  tests/produced-arsenal-render.test.mjs \
  tests/produced-arsenal-aim.test.mjs \
  tests/hunter-preview-framing-lot15.test.mjs \
  tests/user-hunter-carried-weapons-pipeline.test.mjs \
  tests/produced-arsenal-ci-inputs.test.mjs

python scripts/build-user-variants-series03.py --check
python scripts/build-user-variants-series03-accessories.py --check
python scripts/build-produced-arsenal-manifest.py --check

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
USER_VARIANTS_REVIEW_IDS=series03-bronze-engraved,series03-green-chitin-warrior,series03-phg-halfmask-jade-sash,series03-green-axe-warrior,series03-bone-crown-lineart,series03-gold-trophy-red-cape,series03-xeno-ribbed-hybrid \
USER_VARIANTS_REPORT_DIR=production/user-variants-series03/continuation-20261207b/browser-reproduction \
node scripts/qa-user-hunter-variants-series03.mjs
```

Le dossier de reproduction distinct évite d’écraser les preuves de cette livraison ou celles des reprises précédentes. Les sorties de `image_gen.imagegen` sont conservées dans le dépôt avec leurs prompts et leurs références ; la reconstruction des exports ne relance pas le générateur.
