# Production des variantes utilisateur — série 03

Agrégat courant de la seconde reprise du 7 décembre 2026 : **34 personnages**, **510 segments corporels**, **471 équipements propres aux personnages**, **52 modèles d’armes** — 46 de personnages et six de collections — et **cinq collections regroupant 33 pièces**. Le catalogue global contient **80 personnages, 2 368 pièces et sept collections** ; l’arsenal global contient **166 modèles et 185 PNG**.

La première continuation a ajouté le sujet 9 (`series03-white-mask-red-streaks`, quinze segments, quatorze équipements, aucune arme) et deux collections indépendantes : Exiled (`series03-bronze-engraved-equipment`, quatorze équipements et trois armes) et Chitine verte (`series03-green-chitin-warrior-equipment`, treize équipements et trois armes). Chacune conserve son étude entièrement équipée fixe, ses pièces et ses identifiants.

La seconde reprise ajoute les quatre corps dédiés auparavant manquants : **Exiled (6), Pirate (7), Chitine verte (12) et guerrier vert à hache (29)**. Exiled réutilise les quatorze pièces de sa collection ; Chitine réutilise douze pièces par défaut et conserve la coiffe de sa collection en option. Chacun a quinze segments propres et garde les trois armes de sa collection, sans nouveau record d’arme. Pirate ajoute onze équipements et deux armes ; le guerrier à hache ajoute dix-neuf équipements et une arme. Seize panneaux de filet natif ajouré sont répartis sur quatre sujets : cinq pour le 20, cinq pour le 29, trois pour le 35 et trois pour le 36.

Aucun personnage de référence de la série 03 n’est encore absent de l’agrégat. [missing-assets.json](missing-assets.json) conserve les limites de fidélité et les manquants des séries antérieures, notamment le corps Radiant, les surfaces inconnues des anciens noir/rouge et bleu acier, et le fusil recadré non attesté. Le [rapport de la seconde reprise](continuation-20261207b/README.md) et son [relevé de vérification](continuation-20261207b/verification.json) décrivent l’état courant. Le [rapport précédent](continuation-20261207/README.md) et ses preuves restent historiques. Le [guide fonctionnel](../../docs/USER_REFERENCE_VARIANTS_SERIES03.md) détaille les sujets, la recherche de références, les limites et l’utilisation en jeu.

Toutes les sorties artistiques restent `generated-unvalidated`, avec `canonicalFidelity: not-certified-1-to-1`. Une preuve d’alpha, de conservation de ratio ou de fonctionnement ne certifie pas une ressemblance 1:1.

## Sources et responsabilités

| Chemin | Rôle |
| --- | --- |
| `reference-inventory.json` | 39 images uniques regroupées en 34 personnages et trois collections de référence ; identifications primaires Exiled/Pirate conservées |
| `source/` | Photographies et illustrations originales conservées avec leurs empreintes |
| `prompts/` | Demandes de création/édition native conservées pour la traçabilité |
| `generated/` | Kits, corps corrigés et suppléments natifs effectivement reçus |
| `layouts/` | Zones d’extraction, contours, échelles uniformes, pivots et limites de fidélité |
| `compiled/` | 34 personnages, pièces propres, armes, liens aux équipements existants et vérification par sujet |
| `accessory-compiled/` | Cinq collections, 33 pièces et six armes ; aucun segment corporel n’appartient à une collection, même lorsqu’un corps dédié l’utilise |
| `baseline-retention.json` | Empreintes ordonnées des entrées antérieures à cette reprise |
| `verification.json` | Bilan des exports, reconstruction RGBA et conservation historique |
| `review/` | Recherche historique de provenance, reçus des refus, éléments rejetés, planche et comparatifs du premier lot de 29 personnages |
| `qa/` | Vérifications historiques du premier lot, dont le bilan de 92 cas unitaires et son suivi CI |
| `browser-final/` | Passe navigateur historique de 29 personnages et trois collections sur le premier gel des données |
| `browser-carried-weapons/` | Reprise historique ciblée des canons portés/équipés, avec ses propres empreintes |
| `browser-narin-shoulder/` | Contrôle historique des deux épaules de Narin, avec les empreintes finales du premier lot |
| `continuation-20261207/` | Rapport, références complémentaires, décisions et preuves propres au sujet 9 et aux collections Exiled/Chitine verte |
| `continuation-20261207b/` | Quatre nouveaux corps, partitions natives Pirate/hache, seize filets, mesures d’articulations et preuves de la seconde reprise |

Les fichiers publics sont dans `public/assets/user-variants/series03-*` et les armes dans `public/assets/produced-arsenal/user-series03-*`. Les catalogues consommés par le jeu sont `app/game/data/userHunterVariants.json` et `app/game/data/producedArsenal.json`.

Les identités **Exiled Predator** et **Pirate Predator** sont attestées dans l’inventaire par les sources [IllFonic](https://predator.illfonic.com/), [Head Hoppers Studios](https://headhoppersstudios.artstation.com/projects/QXxAl8) et [Pedro Varella](https://pedro-varella.artstation.com/projects/qQg8zy). Les sujets 12 et 29 gardent des noms descriptifs. Une identité retrouvée ne certifie pas la ressemblance 1:1 de sa production générée.

## Construire et vérifier

Depuis la racine du dépôt, avec Python, Pillow, NumPy et SciPy disponibles :

```sh
# Un seul personnage, sans modifier les catalogues agrégés
python scripts/build-user-variants-series03.py --only series03-twin-breather --no-aggregate

# Collections accessoires puis assemblage des compilés admis
python scripts/build-user-variants-series03-accessories.py
python scripts/build-user-variants-series03.py --aggregate-only

# Contrôles en lecture seule des sources et des fichiers livrés
python scripts/build-user-variants-series03.py --check
python scripts/build-user-variants-series03-accessories.py --check
python scripts/build-produced-arsenal-manifest.py --check
```

Dans le constructeur de personnages, `--only` est répétable. `--detect` aide à inspecter les régions alpha ; il ne valide pas automatiquement un sujet. Le constructeur de série 03 utilise l’extracteur commun et ajoute uniquement les entrées compilées réellement présentes. Un sujet manquant ne reçoit pas de corps générique. Le contrôle de l’arsenal exige les métadonnées historiques de `production/produced-arsenal/` et les anciens PNG ; un checkout partiel doit les inclure.

Le constructeur d’accessoires accepte un `--only` pour chacune de ses cinq collections. Pour Exiled et Chitine verte, le layout déclare `characterSubjectId`, la même référence que ce sujet, un `sourceKit` d’équipements séparés, un `equippedStudyFile` distinct et une liste `weapons` explicite. L’étude est copiée octet pour octet ; elle n’est ni une base corporelle ni un donneur de segments. Les sujets inconnus, associations ambiguës et références croisées sont refusés. Les armes utilisent le contrat d’arsenal existant, avec pivots, bouche de tir et orientation déclarés.

Le placement des équipements utilise une seule échelle pour les deux axes. Une rotation non nulle exige un pivot source central ; l’échelle est calculée avant rotation et les dimensions avant/après sont enregistrées. `carriedWeaponEntryId` peut relier un `backpack` ou un `chest-accent` à un canon plasma de la même collection : son modèle actif remplace alors la seule représentation portée liée. Ces règles ne modifient ni les familles d’armes ni leurs statistiques.

Les offsets anatomiques `bodyAnatomyTop` des sujets 14/15 et le contour `bodyHeadPolygon` du 14 sont explicites. Leur absence conserve exactement les seuils et pivots historiques. Ces paramètres répartissent les pixels entre articulations sans redessiner ni étirer le corps. Une modification de layout ou de source doit être suivie d’une recompilation du sujet et d’une nouvelle agrégation.

### Ajouter un corps à une collection existante

Le corps garde l’identifiant du sujet, par exemple `series03-bronze-engraved`, et sa collection conserve `series03-bronze-engraved-equipment`. Les quinze segments sont exportés sous le nouveau corps. Les listes locales `gear` et `weapons` restent vides lorsque tout l’équipement existe déjà dans la collection.

| Champ du layout corporel | Contrat |
| --- | --- |
| `bodyFile` | Base native distincte du kit équipé ; le nettoyage et le recadrage alpha existants déterminent le corps réellement segmenté |
| `equipmentCollectionId` | Collection déjà admise, dont `characterSubjectId` et la référence correspondent exactement au nouveau corps |
| `defaultEquipmentExcludedSlots` | Liste explicite de pièces de collection exclues des défauts ; `[]` pour Exiled, `["head-crown"]` pour Chitine |
| `linkedEquipmentAnchors` | Option par identifiant de pièce liée pour raccorder un canon porté à son épaule active ; uniquement une pièce amovible de la même collection, avec `carriedWeaponEntryId` valide |

Les pièces de collection entrent dans `variant.defaultPartIds`, sans être recopiées dans `parts`. Le compilé corporel conserve `weapons: []`, `weaponAssets: []` et `variant.weaponEntryIds: []` pour Exiled et Chitine. L’éditeur retrouve les trois armes existantes parmi les propriétaires des équipements portés ; l’arsenal garde les identifiants, statistiques et règles d’acquisition antérieurs. Les exclusions ne suppriment aucune pièce de collection.

Le constructeur vérifie que la collection et ses pièces sont déjà admises sans modification. Il conserve son chemin de compilé, son SHA-256, ses identifiants et exclusions dans `verification.linkedEquipment`. Une dépendance modifiée exige une recompilation du corps avant agrégation. Un lien vers une autre référence, des segments corporels empruntés ou deux défauts pour un même emplacement sont refusés.

`full.png` compose réellement les nouveaux segments et les équipements liés, avec le même déplacement vers les pivots corporels que l’aperçu au repos. `equipped-source.png` reste la copie de l’étude fixe précédente. Pour Exiled, `linkedEquipmentAnchors` relie `series03-bronze-engraved-equipment-backpack` à `armFrontUpper` : le support porté garde l’orientation du torse et sa translation rejoint l’épaule du canon actif. Ce raccord ne modifie aucun PNG de collection. La correction séparée du plastron Exiled retire par alpha les bandes de peau autour du pendentif, en conservant son canevas, son placement et son identifiant ; les autres PNG de ces deux collections sont conservés. L’activation de l’arme masque seulement la pièce portée explicitement liée.

### Mesurer les pivots et les raccords du corps

`sourceBindPoints` associe un os à `{ "x": nombre, "y": nombre }`, avec des coordonnées entre 0 et 1 **dans la bbox alpha du corps réellement extrait**. Pour `bodyFile`, il s’agit du corps nettoyé et recadré. Pour un corps dans un kit, il s’agit de la bbox alpha à l’intérieur de `layout.body` après son éventuel `bodyPolygon` ; les marges transparentes de ce rectangle sont prises en compte. Les coordonnées ne sont jamais normalisées dans l’ensemble d’un kit à plusieurs figures. La hauteur `rigHeight` applique ensuite une seule échelle aux deux axes.

Les mêmes pivots servent aux attaches du rig et aux recouvrements opaques des articulations. `sourceJointCapRadii` permet de limiter un recouvrement local, avec un rayon exprimé comme fraction de la **largeur du canevas corporel extrait**. La valeur `head: 0.025` utilisée pour Chitine évite de reporter la bouche dans le torse ; une valeur nulle désactive seulement ce recouvrement. Les pixels viennent toujours du corps source. Les paramètres omis conservent les valeurs historiques ; sans ces nouvelles options, les exports antérieurs restent identiques.

`bodySegmentTransfers` corrige localement la propriété des pixels internes de biceps restés sur le torse. Le champ accepte au plus deux objets contenant `from: "torso"`, une destination `to` égale à `"upper-arm-back"` ou `"upper-arm-front"`, et un tableau `polygon` de sommets `[u, v]`, avec une seule déclaration par destination. Les sommets suivent la même bbox alpha que `sourceBindPoints` : chaque coordonnée source vaut `round(origineAlpha + coordonnéeNormalisée × étendueAlpha)`. Le polygone est rempli dans le canevas extrait.

Le transfert intervient **après les recouvrements articulaires** et sélectionne les pixels du torse dont l’alpha est supérieur à zéro, y compris les franges semi-transparentes. Il retire ces pixels du masque du torse et les ajoute au masque du bras, sans les déplacer, les repeindre ni les dupliquer. Les contours mesurés préservent le recouvrement utile de l’épaule. Les régions vides, les destinations répétées et les chevauchements entre transferts sont rejetés avant toute écriture. `verification.bodySegmentTransfers` enregistre les contours en pixels, les comptes de pixels visibles et semi-transparents, l’absence de reliquat dans la région, les empreintes des masques et la conservation des pixels non sélectionnés. Le contrôle des compilés remesure cette preuve depuis la source ; une preuve falsifiée ou périmée est refusée.

### Panneaux de filet

Les nouveaux filets sont des vêtements seuls, avec de la transparence entre les cordons. Les panneaux natifs restent dans `generated/` et leurs mesures dans [continuation-20261207b/nets/registration-proof.json](continuation-20261207b/nets/registration-proof.json). Les cibles des layouts sont mesurées par sujet ; la normalisation alpha16, l’échelle uniforme et les éventuelles rotations techniques suivent le pipeline ordinaire des équipements.

| Emplacement | Articulation | Ordre de rendu |
| --- | --- | ---: |
| `torso-net` | `torso` | 26 |
| `upper-arm-net-back` | `armBackUpper` | 19 |
| `upper-arm-net-front` | `armFrontUpper` | 36 |
| `thigh-net-back` | `legBackUpper` | 13 |
| `thigh-net-front` | `legFrontUpper` | 29 |

Ces cinq emplacements restent amovibles et se composent sous leurs armures. Ils ne remplacent ni les plaques existantes ni les tissus permanents des bases. Les panneaux dont les mailles contenaient de la peau ne sont pas admis comme vêtements indépendants.

## Tests utiles

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/user-variant-series03-pipeline.test.mjs \
  tests/user-variant-series03-accessories.test.mjs \
  tests/user-variant-series03-character-equipment.test.mjs \
  tests/user-variant-series03-cannon-reflection.test.mjs \
  tests/user-variant-series03-linked-equipment.test.mjs \
  tests/user-variant-series03-segment-transfers.test.mjs \
  tests/user-hunter-variants-series03.test.mjs \
  tests/user-hunter-variants.test.mjs \
  tests/produced-arsenal-pipeline.test.mjs \
  tests/produced-arsenal-render.test.mjs \
  tests/produced-arsenal-aim.test.mjs \
  tests/hunter-preview-framing-lot15.test.mjs \
  tests/user-hunter-carried-weapons-pipeline.test.mjs

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
USER_VARIANTS_REVIEW_IDS=all-series03 \
USER_VARIANTS_ACCESSORY_IDS=all-series03 \
USER_VARIANTS_REPORT_DIR=production/user-variants-series03/continuation-20261207b/browser-reproduction \
node scripts/qa-user-hunter-variants-series03.mjs

# Reconstitution des comparatifs : conserver leur périmètre et leurs empreintes
python production/user-variants-series03/review/build-series03-comparisons.py
```

Le navigateur utilise la fixture et les vrais composants de jeu. Il ne publie pas de site. Pour une reprise ciblée, `USER_VARIANTS_REVIEW_IDS` accepte une liste d’identifiants séparés par des virgules ; le dossier de rapport doit distinguer chaque gel testé. Le chemin de reproduction ci-dessus évite de réécrire les preuves historiques ou celles des reprises. Vérifier les empreintes du rapport avant d’associer ses résultats à un nouveau catalogue. La planche des 29 assemblages et les cinq comparatifs déjà présents sont historiques : ils ne couvrent pas les 34 personnages actuels. Leur manifeste conserve les empreintes de ses entrées et sorties.

La suite `user-variant-series03-linked-equipment.test.mjs` construit des fixtures temporaires à partir des collections existantes, vérifie les sources corporelles internes et séparées, les exclusions, les dépendances, les retours de sauvegarde et l’absence de copies d’équipements ou d’armes. Elle compare aussi le support Exiled avec son canon actif dans six poses et deux orientations, avec retrait et remise. Ces contrôles comportementaux restent distincts de l’inspection visuelle des vrais personnages dans le navigateur.

La suite `user-variant-series03-segment-transfers.test.mjs` exporte des fixtures temporaires avec un corps dans un kit à marges transparentes et un `bodyFile` séparé. Elle contrôle le déplacement exact d’un bord d’alpha 128, l’absence de pixels restants dans le torse, les douze autres segments inchangés, la reconstruction RGBA exacte et le rejet des déclarations invalides avant écriture. Sans les nouvelles options, les PNG sont comparés octet pour octet à ceux de l’extracteur historique.

Les rapports navigateur hachent la représentation UTF-8 de `JSON.stringify(JSON.parse(fichier))`. Les tests de sources et les bilans hachent les octets bruts des fichiers ; ces deux types d’empreintes diffèrent pour un JSON indenté. Le bilan historique [qa/verification.json](qa/verification.json) conserve les deux et consolide les **92 cas unitaires uniques réussis du premier lot de 29 personnages**, avec les retests ciblés, sans additionner les cas rejoués. Ce chiffre ne valide pas les ajouts de la continuation.

Les résultats actuels et leurs limites doivent être lus dans [continuation-20261207b/verification.json](continuation-20261207b/verification.json) et le [rapport associé](continuation-20261207b/README.md). Aucun total définitif de tests de cette seconde reprise n’est annoncé dans ce document avant consolidation du rapport. Les preuves de la première continuation restent dans [continuation-20261207/verification.json](continuation-20261207/verification.json).

Les dossiers navigateur historiques conservent leurs captures complètes dans `screenshots-*.zip`, avec `capture-archive-index.json` pour les noms, tailles et SHA-256. Une sélection reste disponible en PNG directement. Ces archives sont un empaquetage des fichiers originaux, validé octet pour octet ; aucune image n’est redessinée ni recompressée. Une extraction ZIP rétablit les noms attendus par les comptes rendus de revue. Le rapport de continuation indique l’emplacement de ses propres captures.

Les preuves historiques indiquent les versions alors utilisées : Node 24.22.3, Chromium 158.0.8127.0, esbuild 0.25.12, React/ReactDOM 19.2.6 et Playwright Core 1.62.1. Le projet demande React/ReactDOM 19.2.8 et Playwright Core 1.63.0. Ces passes ciblées ne remplacent pas un build complet dans l’environnement verrouillé du projet. Les versions et commandes de la continuation sont consignées avec ses propres preuves.

## Frontières du lot

La série réutilise le rig, les familles d’armes, les sauvegardes et les règles de progression existants. Les animations de pose sont calculées sur les segments ; aucun nouveau cycle dessiné du chasseur, système de double tir ou comportement de bouclier n’est ajouté. Les vêtements permanents de certaines bases et les ornements groupés sont explicités dans les notes par sujet.

Les sources et preuves de la série 02, des gabarits natifs et des montures restent dans leurs propres dossiers. Les nouvelles pièces ne réécrivent pas les anciens assets. Les registres de cette série ajoutent l’état courant des références retrouvées et des manquants, sans remplacer l’historique des refus ou les rapports des lots antérieurs.
