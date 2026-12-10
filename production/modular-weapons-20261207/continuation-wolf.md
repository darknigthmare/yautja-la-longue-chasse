# Reprise — combistick et shuriken de Wolf

Date : 7 décembre 2026. Branche de travail : `feat/yautja-arsenal-continuation-20261207`.

## État livré

| Mesure | Valeur |
| --- | ---: |
| Entrées du catalogue | 210 |
| Images du catalogue | 231 |
| Entrées liées à une arme | 208 |
| Kits modulaires actifs | 47 |
| Pièces séparées | 172 |
| Nouvelles armes Wolf dans cette reprise | 2 |

Les deux nouveaux modèles sont `wolf-combistick-avpr` et `wolf-shuriken-avpr`. La mine Wolf n’est pas incluse dans ce lot visuel.

Le catalogue a été reconstruit avec `include_modular_weapon_arsenal` à partir du manifeste de `git 4b14dcd`, puis le lot modulaire compilé. La base comprend 163 entrées et 182 images. Les identités et l’ordre déjà installés sont conservés sans duplication. Les profils de jeu exportés couvrent 208 modèles d’armes, dont les 47 modèles du lot modulaire ; aucun identifiant n’est rejeté.

## Combistick — neuf pièces

Le master natif mesure **2172 × 724 pixels**. Les séparations suivent les raccords visibles : une poignée centrale, deux tubes intérieurs en acier, deux colliers à ailettes, deux tiges extérieures fines et deux pointes ajourées.

Chaque côté suit la même hiérarchie : poignée → tube intérieur → collier → tige fine → pointe. Le tube intérieur se déplace de 130 pixels source et la tige fine de 140 pixels source dans le sens de la poignée. Les colliers et les pointes suivent leur parent sans déformation. Les deux translations se cumulent donc à 270 pixels par extrémité pour la démonstration de rétraction. Ces courses limitées ne prétendent pas reproduire un état entièrement replié documenté.

Le pivot de prise est `(1090, 359)` dans le master. Le placement provisoire sur le chasseur utilise l’ancre de main existante ; il ne constitue pas une mesure physique de l’objet.

Master conservé sans modification de pixels :

`ab2074896bfe9d24d3c73a070fbed78f9a09aa12d6e836765b1d3f0ac25c39cc`

## Shuriken V2 — treize pièces

Le master actif mesure **1254 × 1254 pixels**. Il comporte un moyeu à poignée décalée, six bras fixes ajourés et six lames articulées. Chaque lame est découpée au raccord de son propre bras.

| Lame | Pivot dans le master | Alpha du rivet dans la pièce |
| --- | --- | ---: |
| Haut gauche | `(531, 444)` | 253 |
| Haut | `(751, 463)` | 253 |
| Haut droite | `(863, 630)` | 253 |
| Bas droite | `(799, 824)` | 253 |
| Bas | `(617, 925)` | 253 |
| Gauche | `(405, 553)` | 253 |

Les pivots ont été remesurés sur V2 : ils ne reprennent pas les coordonnées de V1. La poignée utilise le point `(526, 748)`. Les six bras restent fixes ; chaque lame tourne sur son rivet et non sur le centre du moyeu.

Les charnières vont de **−12° à 0°**, avec 0° correspondant exactement au master ouvert. Cette amplitude sert uniquement à montrer un début de repli. Elle ne représente pas un mécanisme complet validé et peut exposer des surfaces absentes du dessin.

Les ouvertures transparentes sont conservées dans les pixels sources. Six points de contrôle, répartis entre les bras, ont un alpha nul : `(560,490)`, `(722,501)`, `(824,655)`, `(759,809)`, `(598,841)` et `(452,560)`.

Master V2 conservé sans modification de pixels :

`cf34306e2f34d24f2ef2a6c3d2e7a4c381d04c6f5d8ea5dd03f304f647410182`

La revue indépendante finale des treize PNG confirme les six rivets et l’absence de morceau identifiable d’un bras voisin dans une lame mobile. Le constat artistique détaillé est dans `qa/continuation/art-review.md`.

### Version V1 écartée

La première génération avait des bras pleins et gravés, alors que la photo MMS443 montre des évidements. Elle a été remplacée par une nouvelle génération ; aucune ouverture n’a été inventée par effacement logiciel.

La preuve de V1 reste disponible dans :

- `qa/continuation/rejected/wolf-shuriken-v1-filled-arms.png` ;
- `qa/continuation/rejected/wolf-shuriken-v1-filled-arms-spec.json`.

Les références principales inspectées sont les photos `wolf-review-combi2.jpg` et `wolf-wix-detail-1.jpg` issues de la [revue du modèle Hot Toys MMS443](https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator). La photo de pièce [ToyAnxiety](https://toyanxiety.com/avp2-wolf-predator-shuriken/) représente une édition antérieure et ne sert que de comparaison. Le fichier ancien `wolf-promo-18.jpg` indiqué lors de la reprise n’a pas été retrouvé localement ; il n’est pas déclaré inspecté.

## Bornes et supports indépendants

La tâche principale a harmonisé les bornes de placement du compilateur avec le validateur global : **alpha ≥ 128**. L’extraction conserve toujours les pixels ayant un alpha supérieur à zéro. Cette correction ne supprime donc aucun pixel des masters ou des pièces.

Les valeurs `longSideRigPx` des supports extraits avec `sourceParts` ont été recalculées pour conserver exactement l’échelle de leur canon parent :

| Support | `longSideRigPx` |
| --- | ---: |
| Wolf | 64,03326403326403 |
| Scar | 33,13477289650037 |
| Celtic | 20,235467255334804 |
| Chopper | 42,28949858088931 |

Le détail des bornes parent/enfant et des rapports d’échelle est dans `continuation-support-bounds-128.json`. La correction de découpe Viper gauche préparée par la tâche principale a également été synchronisée depuis sa spec individuelle avant le build final.

## Vérification finale

- `node scripts/build-modular-weapons.mjs --check` : **PASS**, 47 kits et 172 pièces reproductibles.
- `python scripts/build-produced-arsenal-manifest.py --check` : **PASS**, 210 entrées, 231 images, 231 PNG vérifiés, 15 images de génération retenues vérifiées.
- `node --test tests/modular-weapons.test.mjs tests/produced-arsenal-wrist-side.test.mjs` : **10/10 PASS**. Ce lancement inclut le contrôle de gameplay des supports ajouté en parallèle.
- Recomposition pixel par pixel : aucune différence d’alpha ou de couleur visible, aucune double attribution de pixel.
- Supports indépendants : pixels conservés et échelle identique au parent.
- Masters Wolf : fichiers copiés sans redimensionnement ni transformation destructive de l’alpha.
- `git diff --check` : **PASS**.

Les résultats bruts sont conservés dans `continuation-wolf-build-check.log`, `continuation-wolf-catalogue-check.log` et `continuation-wolf-tests.log`. Le résumé exploitable par script est `continuation-wolf.json`.

Ces contrôles garantissent la cohérence des fichiers et des articulations disponibles. Le statut artistique reste `generated-unvalidated` / `not-certified-1-to-1` : une recomposition exacte du master ne certifie pas à elle seule sa fidélité canonique ni ses surfaces cachées.
