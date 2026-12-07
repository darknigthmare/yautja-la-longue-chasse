# Production des variantes utilisateur — série 03

Agrégat courant de la reprise du 7 décembre 2026 : **30 personnages**, **450 segments corporels**, **430 équipements de personnages**, **49 modèles d’armes** — 43 de personnages et six de collections — et **cinq collections regroupant 33 pièces**. Le catalogue global contient **76 personnages, 2 267 pièces et sept collections** ; l’arsenal global contient **163 modèles et 182 PNG**.

La continuation ajoute le sujet 9 (`series03-white-mask-red-streaks`, quinze segments, quatorze équipements, aucune arme) et deux collections indépendantes : Exiled (`series03-bronze-engraved-equipment`, quatorze équipements et trois armes) et Chitine verte (`series03-green-chitin-warrior-equipment`, treize équipements et trois armes). Chacune possède une étude entièrement équipée fixe ; aucune ne crée de corps modulaire supplémentaire.

Les corps modulaires des sujets **6, 7, 12 et 29** restent manquants ; le **sujet 9 est résolu**. [missing-assets.json](missing-assets.json) répertorie les limites courantes et historiques. Le [rapport de continuation](continuation-20261207/README.md) et son [relevé de vérification](continuation-20261207/verification.json) documentent les ajouts et leurs preuves. Le [guide fonctionnel](../../docs/USER_REFERENCE_VARIANTS_SERIES03.md) détaille les sujets, la recherche de références, les limites et l’utilisation en jeu.

Toutes les sorties artistiques restent `generated-unvalidated`, avec `canonicalFidelity: not-certified-1-to-1`. Une preuve d’alpha, de conservation de ratio ou de fonctionnement ne certifie pas une ressemblance 1:1.

## Sources et responsabilités

| Chemin | Rôle |
| --- | --- |
| `reference-inventory.json` | 39 images uniques regroupées en 34 personnages et trois collections de référence ; identifications primaires Exiled/Pirate conservées |
| `source/` | Photographies et illustrations originales conservées avec leurs empreintes |
| `prompts/` | Demandes de création/édition native conservées pour la traçabilité |
| `generated/` | Kits, corps corrigés et suppléments natifs effectivement reçus |
| `layouts/` | Zones d’extraction, contours, échelles uniformes, pivots et limites de fidélité |
| `compiled/` | 30 personnages, pièces, armes, liens et vérification par sujet |
| `accessory-compiled/` | Cinq collections sans corps, 33 pièces et six armes ; les deux nouvelles collections restent liées aux sujets 6 et 12 |
| `baseline-retention.json` | Empreintes ordonnées des entrées antérieures à cette reprise |
| `verification.json` | Bilan des exports, reconstruction RGBA et conservation historique |
| `review/` | Recherche historique de provenance, reçus des refus, éléments rejetés, planche et comparatifs du premier lot de 29 personnages |
| `qa/` | Vérifications historiques du premier lot, dont le bilan de 92 cas unitaires et son suivi CI |
| `browser-final/` | Passe navigateur historique de 29 personnages et trois collections sur le premier gel des données |
| `browser-carried-weapons/` | Reprise historique ciblée des canons portés/équipés, avec ses propres empreintes |
| `browser-narin-shoulder/` | Contrôle historique des deux épaules de Narin, avec les empreintes finales du premier lot |
| `continuation-20261207/` | Rapport, références complémentaires, décisions et preuves propres au sujet 9 et aux collections Exiled/Chitine verte |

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

## Tests utiles

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/user-variant-series03-pipeline.test.mjs \
  tests/user-variant-series03-accessories.test.mjs \
  tests/user-variant-series03-character-equipment.test.mjs \
  tests/user-variant-series03-cannon-reflection.test.mjs \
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
USER_VARIANTS_REPORT_DIR=production/user-variants-series03/continuation-20261207/browser-reproduction \
node scripts/qa-user-hunter-variants-series03.mjs

# Reconstitution des comparatifs : conserver leur périmètre et leurs empreintes
python production/user-variants-series03/review/build-series03-comparisons.py
```

Le navigateur utilise la fixture et les vrais composants de jeu. Il ne publie pas de site. Pour une reprise ciblée, `USER_VARIANTS_REVIEW_IDS` accepte une liste d’identifiants séparés par des virgules ; le dossier de rapport doit distinguer chaque gel testé. Le chemin de reproduction ci-dessus évite de réécrire les preuves historiques ou celles de la continuation. Vérifier les empreintes du rapport avant d’associer ses résultats à un nouveau catalogue. La planche des 29 assemblages et les cinq comparatifs déjà présents sont historiques : ils ne couvrent pas les trente personnages actuels. Leur manifeste conserve les empreintes de ses entrées et sorties.

Les rapports navigateur hachent la représentation UTF-8 de `JSON.stringify(JSON.parse(fichier))`. Les tests de sources et les bilans hachent les octets bruts des fichiers ; ces deux types d’empreintes diffèrent pour un JSON indenté. Le bilan historique [qa/verification.json](qa/verification.json) conserve les deux et consolide les **92 cas unitaires uniques réussis du premier lot de 29 personnages**, avec les retests ciblés, sans additionner les cas rejoués. Ce chiffre ne valide pas les ajouts de la continuation.

Les résultats actuels et leurs limites doivent être lus dans [continuation-20261207/verification.json](continuation-20261207/verification.json) et le [rapport associé](continuation-20261207/README.md). Aucun total définitif de tests de cette continuation n’est annoncé dans ce document avant consolidation du rapport.

Les dossiers navigateur historiques conservent leurs captures complètes dans `screenshots-*.zip`, avec `capture-archive-index.json` pour les noms, tailles et SHA-256. Une sélection reste disponible en PNG directement. Ces archives sont un empaquetage des fichiers originaux, validé octet pour octet ; aucune image n’est redessinée ni recompressée. Une extraction ZIP rétablit les noms attendus par les comptes rendus de revue. Le rapport de continuation indique l’emplacement de ses propres captures.

Les preuves historiques indiquent les versions alors utilisées : Node 24.22.3, Chromium 158.0.8127.0, esbuild 0.25.12, React/ReactDOM 19.2.6 et Playwright Core 1.62.1. Le projet demande React/ReactDOM 19.2.8 et Playwright Core 1.63.0. Ces passes ciblées ne remplacent pas un build complet dans l’environnement verrouillé du projet. Les versions et commandes de la continuation sont consignées avec ses propres preuves.

## Frontières du lot

La série réutilise le rig, les familles d’armes, les sauvegardes et les règles de progression existants. Les animations de pose sont calculées sur les segments ; aucun nouveau cycle dessiné du chasseur, système de double tir ou comportement de bouclier n’est ajouté. Les vêtements permanents de certaines bases et les ornements groupés sont explicités dans les notes par sujet.

Les sources et preuves de la série 02, des gabarits natifs et des montures restent dans leurs propres dossiers. Les nouvelles pièces ne réécrivent pas les anciens assets. Les registres de cette série ajoutent l’état courant des références retrouvées et des manquants, sans remplacer l’historique des refus ou les rapports des lots antérieurs.
