# Production des variantes utilisateur — série 03

Reprise du 7 décembre 2026 : **29 personnages**, **435 segments corporels**, **416 équipements**, **43 modèles/PNG d’armes**, et **trois collections regroupant six accessoires**. Les cinq personnages non admis et les manquants historiques sont répertoriés dans [missing-assets.json](missing-assets.json). Le [guide fonctionnel](../../docs/USER_REFERENCE_VARIANTS_SERIES03.md) détaille les sujets, la recherche de références, les limites et l’utilisation en jeu.

Toutes les sorties artistiques restent `generated-unvalidated`, avec `canonicalFidelity: not-certified-1-to-1`. Une preuve d’alpha, de conservation de ratio ou de fonctionnement ne certifie pas une ressemblance 1:1.

## Sources et responsabilités

| Chemin | Rôle |
| --- | --- |
| `reference-inventory.json` | 39 images uniques regroupées en 34 personnages et trois collections |
| `source/` | Photographies et illustrations originales conservées avec leurs empreintes |
| `prompts/` | Demandes de création/édition native conservées pour la traçabilité |
| `generated/` | Kits, corps corrigés et suppléments natifs effectivement reçus |
| `layouts/` | Zones d’extraction, contours, échelles uniformes, pivots et limites de fidélité |
| `compiled/` | 29 personnages, pièces, armes, liens et vérification par sujet |
| `accessory-compiled/` | Trois collections sans corps, six pièces |
| `baseline-retention.json` | Empreintes ordonnées des entrées antérieures à cette reprise |
| `verification.json` | Bilan des exports, reconstruction RGBA et conservation historique |
| `review/` | Recherche de provenance, reçus des refus, éléments rejetés, comparatifs et revue visuelle |
| `qa/` | Résultats des vérifications et tests ciblés |
| `browser-final/` | Passe navigateur de tous les sujets sur le premier gel des données, avec ses empreintes |
| `browser-carried-weapons/` | Reprise ciblée des canons portés/équipés, avec ses propres empreintes |
| `browser-narin-shoulder/` | Contrôle final des deux épaules de Narin, avec les empreintes finales |

Les fichiers publics sont dans `public/assets/user-variants/series03-*` et les armes dans `public/assets/produced-arsenal/user-series03-*`. Les catalogues consommés par le jeu sont `app/game/data/userHunterVariants.json` et `app/game/data/producedArsenal.json`.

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

`--only` est répétable. `--detect` aide à inspecter les régions alpha ; il ne valide pas automatiquement un sujet. Le constructeur de série 03 utilise l’extracteur commun et ajoute uniquement les entrées compilées réellement présentes. Un sujet manquant ne reçoit pas de corps générique. Le contrôle de l’arsenal exige les métadonnées historiques de `production/produced-arsenal/` et les anciens PNG ; un checkout partiel doit les inclure.

Les offsets anatomiques `bodyAnatomyTop` des sujets 14/15 et le contour `bodyHeadPolygon` du 14 sont explicites. Leur absence conserve exactement les seuils et pivots historiques. Ces paramètres répartissent les pixels entre articulations sans redessiner ni étirer le corps. Une modification de layout ou de source doit être suivie d’une recompilation du sujet et d’une nouvelle agrégation.

## Tests utiles

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/user-variant-series03-pipeline.test.mjs \
  tests/user-variant-series03-accessories.test.mjs \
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
USER_VARIANTS_REPORT_DIR=production/user-variants-series03/browser-final \
node scripts/qa-user-hunter-variants-series03.mjs

python production/user-variants-series03/review/build-series03-comparisons.py
```

Le navigateur utilise la fixture et les vrais composants de jeu. Il ne publie pas de site. Pour une reprise ciblée, `USER_VARIANTS_REVIEW_IDS` accepte une liste d’identifiants séparés par des virgules ; le dossier de rapport doit distinguer chaque gel testé. Vérifier les empreintes du rapport avant d’associer ses résultats à un nouveau catalogue. Le manifeste des comparatifs contient les empreintes de ses entrées et sorties.

Les rapports navigateur hachent la représentation UTF-8 de `JSON.stringify(JSON.parse(fichier))`. Les tests de sources et le bilan final hachent les octets bruts des fichiers ; ces deux types d’empreintes diffèrent pour un JSON indenté. [qa/verification.json](qa/verification.json) conserve les deux et consolide les **92 cas unitaires uniques réussis** avec les retests ciblés, sans additionner les cas rejoués.

Chaque dossier navigateur conserve ses captures complètes dans `screenshots-*.zip`, avec `capture-archive-index.json` pour les noms, tailles et SHA-256. Une sélection reste disponible en PNG directement. Ces archives sont un empaquetage des fichiers originaux, validé octet pour octet ; aucune image n’est redessinée ni recompressée. Une extraction ZIP rétablit les noms attendus par les comptes rendus de revue.

Les preuves de cette session indiquent les versions réellement utilisées : Node 24.22.3, Chromium 158.0.8127.0, esbuild 0.25.12, React/ReactDOM 19.2.6 et Playwright Core 1.62.1. Le projet demande React/ReactDOM 19.2.8 et Playwright Core 1.63.0. Le lockfile du projet n’a pas été modifié. Cette passe ciblée ne remplace donc pas un build complet dans l’environnement verrouillé du projet.

## Frontières du lot

La série réutilise le rig, les familles d’armes, les sauvegardes et les règles de progression existants. Les animations de pose sont calculées sur les segments ; aucun nouveau cycle dessiné du chasseur, système de double tir ou comportement de bouclier n’est ajouté. Les vêtements permanents de certaines bases et les ornements groupés sont explicités dans les notes par sujet.

Les sources et preuves de la série 02, des gabarits natifs et des montures restent dans leurs propres dossiers. Les nouvelles pièces ne réécrivent pas les anciens assets. Les registres de cette série ajoutent l’état courant des références retrouvées et des manquants, sans remplacer l’historique des refus ou les rapports des lots antérieurs.
