# Pigments de l’arsenal — V285

11 décembre 2026. Base examinée : `e181d65f8fd5efa44cdf32b3717c72c3d12a31da` (V284).

## Correction

Le contrôle `build-yautja-arsenal-colors.py --check` échouait sur trois PNG
conservés après les révisions V280 : `elder-sword-phg`,
`feral-crossbolt-gun-phg` et `war-club-phg`. Le catalogue sélectionnait déjà
les nouveaux fichiers, mais le nuancier ne savait affecter les prédécesseurs
qu’à un état actif ou à un accessoire. Le [journal initial](baseline-check.log)
conserve cette erreur ; [baseline.json](baseline.json) identifie les entrées
et le reçu historique de départ.

Le générateur suit maintenant les relations **`revisionOf` effectivement
déclarées dans le catalogue**. Une source antérieure existante reçoit un
échantillon historique dans la palette de son modèle. Un ancien fichier absent
du catalogue ne fournit aucun pigment ; un objet sans relation déclarée reste
une erreur d’affectation. Les cycles sont refusés et un prédécesseur commun à
deux révisions n’est ajouté qu’une fois dans la même palette.

| Modèle conservé | Premier échantillon et source active | Source historique conservée |
| --- | --- | --- |
| `elder-sword-phg` | `elder-sword-phg-v280` | `elder-sword-phg` |
| `feral-crossbolt-gun-phg` | `feral-crossbolt-gun-phg-v280` | `feral-crossbolt-gun-phg` |
| `war-club-phg` | `war-club-phg-v280` | `war-club-phg` |

Le libellé **« Pigments de l’illustration antérieure »**, `sourceStatus:
historical` et `supersededByAssetIds` rendent l’origine explicite. Ces sources
ne sont pas réinstallées dans les visuels équipés. Les 235 modèles, leurs noms,
leurs liaisons et le catalogue d’arsenal restent inchangés.

## Source active et archives reproductibles

Le seul import arsenal du module de personnalisation
[`hunterColorCatalog.ts`](../../../../app/game/hunterColorCatalog.ts) utilise
[`yautjaArsenalColorPalettesV285.json`](../../../../app/game/data/yautjaArsenalColorPalettesV285.json).
Le catalogue actif contient **242 palettes : 235 modèles et 7 groupes
d’accessoires ; 260 échantillons couvrent 258 PNG distincts**. Deux sources
partagées par plusieurs modèles expliquent l’écart entre échantillons et PNG.

[`yautjaArsenalColorPalettes.json`](../../../../app/game/data/yautjaArsenalColorPalettes.json)
reste la base historique exacte du générateur de pigments supplémentaires.
Le modifier aurait invalidé les empreintes des reçus existants. Le générateur
étendu, son catalogue, son reçu, l’ancien reçu arsenal et l’ancien rapport de
couverture sont conservés à leurs octets publiés. Les **3 370 échantillons
étendus**, dont **1 961 pièces modulaires supplémentaires**, restent reliés à
leurs identifiants de source. Les nouveaux PNG V280 reçoivent leurs triplets
propres ; ce lot ne leur attribue pas les pigments supplémentaires de leurs
prédécesseurs.

L’[audit de révision](revision-audit.json) vérifie que les **257 triplets
antérieurs** conservent leurs identifiants, canaux et valeurs. Les trois
nouveaux triplets viennent des trois nouveaux PNG. Parmi les 242 palettes,
238 sont strictement identiques à la base historique ; trois ajoutent leur
révision et leur histoire ; Exalted ajoute seulement les trois URL primaires
déjà présentes dans son entrée V280, sans modification de pigments.

| Illustration V280 | Primaire | Secondaire | Accent |
| --- | --- | --- | --- |
| Elder Sword | `#bbb9b9` | `#53483a` | `#e5e5e5` |
| War Club | `#474744` | `#252524` | `#f0ecea` |
| Feral Crossbolt | `#2a231f` | `#130e0b` | `#9d9188` |

Ce sont des groupes de couleurs de pixels du jeu, calculés par la méthode
existante `opaque-pixel-weighted-clusters-v2`. Le nom d’un canal ne désigne
aucune zone physique canonique et ces valeurs ne certifient pas un albédo PHG.

## Vérification

Les 258 PNG publiés ont été matérialisés depuis Git puis vérifiés par taille
et SHA-256. Le générateur contrôle également leurs dimensions, leur répertoire
et la présence de pixels suffisamment opaques avant l’échantillonnage. Les
trois paires ancien/nouveau PNG ont été inspectées visuellement ; leurs
mesures d’alpha et leurs empreintes sont dans `revision-audit.json`.

Commandes de la version finale :

```bash
python3 tests/test_yautja_arsenal_colors.py
python3 scripts/build-yautja-arsenal-colors.py --check
python3 scripts/build-yautja-extended-pigments.py --check --verify-local
node scripts/audit-yautja-color-coverage.mjs --check
node --experimental-strip-types --test --test-concurrency=1 tests/yautja-arsenal-colors.test.mjs
node --experimental-strip-types --test --test-concurrency=1 \
  --test-name-pattern='every modular piece|extensions preserve|additional pigments are unique|a supplementary source pigment' \
  tests/yautja-extended-pigments.test.mjs
```

Les cinq cas Python vérifient les relations de révision, les états encore
actifs, les prédécesseurs partagés, les sources absentes et les cycles. Les
sept cas arsenal vérifient toutes les images sources, les noms, l’identité,
les trois révisions, la recherche et la réutilisation d’un pigment sans
modifier la géométrie ni l’équipement. Les quatre cas étendus sélectionnés
vérifient les pièces déjà déclarées, la conservation de chaque ancien
échantillon, les pigments supplémentaires et leur sauvegarde. Le cinquième
cas étendu, qui exige physiquement les 1 961 autres PNG de pièces modulaires,
reste au parcours CI complet ; il n’est pas compté dans ces quatre cas.

Résultats finaux : **5/5 cas Python, 7/7 cas arsenal et 4/4 cas étendus
sélectionnés**. Les trois contrôles de génération/reproductibilité ci-dessus
passent. Le générateur étendu retrouve ses 3 370 échantillons et 19 756
pigments supplémentaires sans réécrire ses preuves. Le rapport courant
contient 923 palettes et 3 869 échantillons pour l’ensemble de la bibliothèque.
Le lint des quatre fichiers JS/TS concernés termine avec zéro erreur et les
quatre avertissements de variables inutilisées déjà présents dans le test
arsenal. L’ancienne variable locale `module` du script d’audit a été renommée
pour respecter la règle Next appliquée à ce fichier ; le rapport généré reste
identique après ce renommage.

[`checks.json`](checks.json) conserve les commandes, les durées, les sorties
et les phases. Le premier essai JavaScript a échoué avant les tests parce que
trois manifestes étaient absents du checkout partiel ; leurs fichiers Git
exacts ont ensuite été matérialisés. Ce premier essai reste dans
`palette-tests.log`. Les journaux suffixés `final` correspondent au catalogue
actif versionné ; les essais précédents ne sont pas présentés comme une
preuve de cette source finale.

Le [nouveau reçu arsenal](arsenal-sampling-receipt.json) enregistre chaque
source avec sa provenance et l’empreinte du générateur. Le
[nouveau rapport de couverture](coverage.json) utilise le catalogue actif
et son empreinte ; son contrôle reste strict. Les anciens reçus datés du
7 décembre ne sont pas réécrits.

## Portée artistique

Aucune génération ni retouche d’image n’a été faite dans ce lot. Les PNG et
le catalogue d’identité sont conservés. Les statuts `generated-unvalidated`
et `not-certified-1-to-1` restent inchangés. L’inspection technique des six
fichiers n’accorde aucune validation artistique humaine, et aucun parcours
navigateur de personnalisation n’est revendiqué ici.

Le guide de développement du projet, le chapitre culturel et sa fiche de
relecture, les notes artistiques V279/V280 et les suites V282/V283 ont été lus.
Les deux guides externes épinglés `create-game-assets` et `custom-engines`
n’ont pas été accessibles par le service de lecture ; les règles locales
ont servi de référence. La documentation TypeScript installée de Next a été
consultée avant le changement d’import, sans migration de dépendances.

Le manque proposé pour la suite est le
[mécanisme ouvert et le réarmement du City Wrist Launcher](city-wrist-launcher-followup.md).
