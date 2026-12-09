# V254 — ordinateurs de poignet Jungle et City

## Résultat et statut artistique

Les deux références disposent d'un assemblage articulé sur l'avant-bras avant,
avec une coque fixe et deux faces de couvercle séparées. La même géométrie est
consommée par le DOM et le Canvas. Le rendu ne remplace plus un appareil entier
par une autre photographie quand son couvercle s'ouvre.

Les nouvelles planches sont des **reconstructions générées, non validées**.
Leur fidélité cinéma/figurine **1:1 n'est pas certifiée**. En particulier, la face
extérieure du couvercle City est interprétée : la source existante ne montrait
que l'appareil ouvert. Les nouveaux fichiers ne changent pas le statut ni les
octets des trois études précédentes.

Base du chantier : `f42716b0187e5d555828020953809e407c070e6e`, 9 décembre 2026.

## Pourquoi produire des pièces séparées

L'examen des sources V253 a confirmé deux appareils Jungle complets avec des
perspectives et des coques différentes. Leur canal alpha existe, mais un halo
partiellement transparent accompagne les pièces. City possède une seule vue
complète ouverte. Un simple échange de ces images aurait déplacé la coque et
la charnière et n'aurait pas décrit une ouverture mécanique.

Les SVG V139 existants possèdent bien un mécanisme indépendant, mais leur source
les déclare prototypes originaux non vérifiés cinéma. Ils restent le chemin
natif antérieur ; aucune de ces images n'est rebaptisée en ressource exacte NECA.

Les deux nouvelles planches ont été éditées avec `image_gen` à partir des études
existantes. Chaque planche conserve trois pièces spatialement séparées : coque
ouverte, extérieur du couvercle, intérieur du couvercle. Les fichiers sont copiés
intacts dans `public/assets/produced-arsenal/` ; leur séparation au rendu utilise
des clips enregistrés, sans réécriture des pixels. Les prompts et les sorties
sont consignés dans
[`generation-prompts.json`](../production/freeroam-continuation-v254/wrist-computers/generation-prompts.json).

| Assemblage | Fichier | Dimensions | SHA-256 |
| --- | --- | --- | --- |
| Jungle | `jungle-wrist-computer-parts-v254.png` | 1774 × 887 | `5771687b15e38258cc0d6be3beeefb96317f27a757f325f7156f6ec42bdf037e` |
| City | `city-wrist-computer-parts-v254.png` | 1774 × 887 | `b0d4a2871bead2338f528f61ebb59696180eb7067e3b46984177ebd23ff24ce0` |

La traçabilité vers les trois PNG précédents, leurs empreintes, les polygones
des pièces et les mesures de pose sont dans
[`wristComputersV254.json`](../app/game/data/wristComputersV254.json).
Les références fabricant restent les pages
[Jungle Hunter](https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1)
et [City Hunter](https://store.necaonline.com/blogs/news/shipping-this-week-predator-2-ultimate-city-hunter-action-figure).
Elles identifient les références ; elles ne certifient pas les reconstructions.

## Raccord anatomique et charnière

`wristComputerV254` consomme le `HunterRigFrame` déjà adapté au corps et, si
nécessaire, à la pose montée. Son propriétaire est `armFrontLower`.
La translation locale de `handFront` fournit le vrai vecteur coude–poignet.
Deux sockets mesurés sur la coque sont placés à 12 % et 88 % de cette longueur.
Une transformation uniforme aligne l'appareil sur cet axe, sans étirement
indépendant de sa hauteur et de sa largeur. Le mouvement de la main seule ne
peut donc pas entraîner la coque. Rotation du bras, miroir, échelle mondiale et
pose montée viennent du frame existant.

Chaque face du couvercle possède deux points sur son axe de charnière et un
troisième point hors de cet axe. Ces trois points produisent une registration
de la face dans le plan de la coque. Les charnières des panneaux générés sont
à gauche ; celles des coques sont à droite. Les matrices utilisent les mesures
réelles et retournent la face extérieure lorsque c'est nécessaire, au lieu de
supposer que les trois colonnes sont directement superposables.

| Modèle | Axe de la coque | Axe extérieur | Axe intérieur |
| --- | --- | --- | --- |
| Jungle | (543, 164) → (543, 817) | (759, 164) → (759, 817) | (1323, 164) → (1323, 817) |
| City | (514, 214) → (519, 525) | (777, 218) → (777, 588) | (1322, 218) → (1322, 588) |

L'animation conserve les **deux** extrémités de la charnière. Elle fait tourner
l'étendue perpendiculaire du couvercle avec une projection orthographique de
profondeur, jusqu'à 2,67 radians. La face visible change au passage sur l'arête ;
un panneau exactement sur l'arête n'est pas dessiné. Ce modèle est une
articulation plane dans le moteur 2D actuel, pas un modèle volumétrique 3D ni
une mesure certifiée du mécanisme de tournage.

## État, priorité, sauvegarde et mains occupées

Le propriétaire de l'état en chasse reste `player.gauntletOpen`. Le helper
normalise sa valeur et fournit `stepWristComputerOpenV254` pour une réponse
exponentielle à 11/s indépendante de la fréquence d'images. Le scan et
l'extraction restent les propriétaires de la demande d'ouverture ; ce module
n'ajoute aucune commande ni capacité de combat.

L'option `handsOccupied` ramène la pose visible à l'état fermé. Elle permet au
rendu des rênes et des commandes de rester cohérent sans modifier la solution
de prise ni la position des mains.

La sélection conserve les références existantes dans
`appearance.officialSelectionsV181.gauntlet`. Elle ne change ni l'inventaire,
ni l'emport, ni le modèle de campagne V134, ni ses droits de déblocage. Une
source explicitement sélectionnée et réellement raccordable prend la place du
slot modulaire `gauntlet-front`. Le choix modulaire antérieur demeure en
sauvegarde et réapparaît au retrait. `clearWristComputerV254` est également
prévu pour le choix explicite ultérieur d'une autre pièce de ce slot.

`resolveWristComputerOwnerV254` exprime la priorité entre assemblage V254,
gantelet modulaire et préférence native de campagne. Il valide seulement
l'identité à dessiner ; les droits de campagne restent gérés par V134.

## DOM, Canvas et camouflage

Le DOM utilise les polygones et matrices de chaque couche via
`WristComputerLayerV254`. Le parent conserve l'opacité de l'acteur et ses
passes de profondeur.

Le Canvas doit employer **`drawWristComputerAssemblyV254`** pour l'ensemble.
Dessiner coque et couvercle séparément avec un alpha de camouflage aurait
révélé les commandes à travers le couvercle fermé. L'assemblage est maintenant
composé en coordonnées source avec alpha 1, puis atténué une seule fois par
l'alpha du propriétaire. Deux surfaces au maximum sont conservées par atlas
décodé ; les changements de pose et de direction réutilisent la même surface
lorsque le degré d'ouverture ne change pas. Le rééchantillonnage de la surface
réduite utilise la qualité haute, restaurée avec le contexte après le dessin.

`drawWristComputerLayerV254` reste disponible pour un dessin de couche isolée,
mais ne remplace pas l'appel d'assemblage lorsque l'acteur est transparent.

Les cartes d'atelier utilisent `HunterEquipmentChoicesV254` et le vrai
`HunterRigPreview` avec l'apparence proposée. Les boutons d'inspection changent
uniquement la pose de cet aperçu ; les callbacks du parent gardent la gestion
du brouillon, de l'annulation, de la confirmation et du retrait.

## Vérification réalisée

Commande des tests ciblés :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/wrist-computers-v254.test.mjs
```

Neuf tests réussis couvrent les empreintes des cinq sources, les trois régions
occupées de chaque planche, la priorité des propriétaires, l'aller-retour de
sauvegarde, les états invalides, les prises, le lissage temporel, la restauration
du contexte et la composition unique avant camouflage.

La géométrie a été exercée sur **7 000 combinaisons** de corps courant, pose,
direction et degré d'ouverture. L'erreur numérique maximale des sockets et des
deux points de charnière était de **6,36 × 10⁻¹⁴ pixel**. Cela vérifie le contrat
de transformée, pas l'exactitude artistique des corps ou des accessoires.

Commande de la QA navigateur dédiée :

```bash
node scripts/qa-wrist-computers-v254.mjs
```

Vingt configurations réelles du helper et des adaptateurs DOM/Canvas ont été
vérifiées, avec huit captures. Après correction du camouflage et du filtrage,
l'écart moyen maximal DOM/Canvas était de **1,005/255**, et de **0,237/255** et
**0,209/255** pour les deux cas de camouflage. Les captures fermé, mi-course,
ouvert et prise sous camouflage ont été inspectées. Les commandes restent
couvertes à la fermeture et la coque ne change pas pendant l'ouverture.

Rapport :
[`browser-verification.json`](../production/freeroam-continuation-v254/wrist-computers/browser-verification.json).
Cette QA dédiée ne constitue pas un parcours complet de chasse/atelier ni une
validation artistique humaine. La recette d'intégration centrale V254 est
consignée séparément par le chantier commun.
