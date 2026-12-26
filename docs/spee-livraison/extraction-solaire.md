# SPEE 15 · Extraction sur les mondes solides du système solaire

Les 29 astres de `SOLID_IDS` acceptent les chantiers à pied, depuis Mercure jusqu’aux satellites et planètes naines. La Terre et les géantes gazeuses sont exclues. Les anciens creux terrestres de la version 14 restent lisibles. Les commandes de forage des mondes extrasolaires suivent le panneau de la navette.

## Utilisation

Se poser, sortir à pied et désactiver le guidage. Garder le masque actif et une réserve de survie. Choisir du terrain libre, loin de l’appareil, du point de retour et des dépôts scientifiques. Le panneau affiche le nombre de travaux ou la distance au front de taille.

| Geste | Effet | Charge |
| --- | --- | ---: |
| Appuyer sur N en terrain libre | Ouvrir une fosse à 6,5 m devant soi, avec un rayon de 5,5 m. Garder le même cap pour atteindre successivement 1,2, 2,4, 3,6 et 4,8 m. | 4 par palier |
| Appuyer sur J | Ouvrir à 3 m devant soi une rampe de 12 m et un premier tronçon couvert de 7 m. | 7 |
| Approcher à 5 m ou moins du front, puis appuyer sur J | Ajouter un tronçon de 7 m, jusqu’à six tronçons et 54 m de longueur totale, rampe comprise. | 7 |
| Reculer derrière le dernier support, puis choisir Éboulement | Fermer une partie du dernier tronçon. Le jeu refuse de placer les gravats entre le pilote et sa sortie. | 4 |
| Approcher à 5 m ou moins des gravats, puis appuyer sur N ou J | Dégager le front. Les troisième et cinquième tronçons s’éboulent à leur ouverture. | 3 |

À moins de 3 m du front dégagé, **O** amorce le [forage libre](volumes.md) ou prolonge une branche pour 5 unités de charge. Dans ce volume, **L** détache de la roche pour 4 unités et **N** déblaye pour 3 unités à 4,8 m ou moins.

Le raccourci B conserve le demi-tour. Pour sortir, suivre les chevrons vers la rampe. Un treuillage sous une voûte est refusé. Revenir à ciel ouvert sur un sol stable et dégagé pour rappeler l’appareil. La commande de retour guidé vise les repères de mission et ne calcule aucun itinéraire souterrain.

## Géométrie et collisions

Les six grilles de mission et les 23 terrains simulés gardent leur relief régional. Chaque fosse suit la surface existante avec une profondeur maximale au centre et une pente nulle au bord. Le jeu masque le sol d’origine dans l’ouverture et ajoute une grille radiale de 18 anneaux et 48 secteurs. La collision évalue le profil continu, ce qui évite de dépendre de la résolution du maillage orbital. Les pierres retirées de l’ouverture disparaissent aussi de la grille de collision.

Les galeries partagent `gallery.ts` et `GalleryMesh.ts` avec les mondes générés. À un même X/Z, le pilote peut marcher à la surface ou sur un second plancher situé 5,2 m plus bas. La rampe relie les deux niveaux. Les parois sont espacées de 4,8 m et la hauteur libre au centre atteint 3,5 m. La voûte borne le saut et la caméra. Le front de roche et les gravats arrêtent la marche. Les éclats visuels tiennent compte de la gravité de l’astre et ne sont pas rejoués au chargement.

Les tronçons droits suivent la hauteur du terrain. Le forage libre peut ensuite bifurquer, monter ou descendre. Le jeu écarte les intersections et les fortes pentes. Les éboulements modifient la partie accessible du dernier tronçon sans simulation géotechnique. La déformation est locale et ne modifie pas les fichiers altimétriques ni la silhouette orbitale.

## Sauvegarde et reprise

`SpeeState.solarCuts` conserve le site d’origine et les coordonnées locales en mètres vers l’est et le sud. Une fosse contient son palier. Une galerie contient son cap, son nombre de tronçons et son état d’obstruction. Une galerie ramifiée conserve aussi la graine et les tirs de forage. Le chargement accepte les anciennes parties sans ce champ. La validation contrôle les sites, les limites spatiales et les valeurs des champs.

Le jeu reprojette les travaux du même astre sur la carte de proximité, y compris au changement de méridien ou de repère polaire. Le relief procédural sous-jacent et la zone de pose nivelée peuvent varier avec le site sélectionné. Les limites du journal sont de 128 chantiers, dont 16 galeries au total, avec un maximum de 32 fosses par astre. Une demande dépassant une limite est refusée sans dépense de charge.

## Vérification

```sh
node --experimental-strip-types --test tests/spee-solar-excavation.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-solar-excavation-view.test.mjs
```

Le premier test parcourt les 29 mondes, vérifie les quatre paliers et les deux surfaces de marche, puis contrôle rechargement, éboulements, erreurs d’import et protection terrestre. Le second utilise Chromium hors ligne sur Mars et Europe. Après la pose et le débarquement, il positionne le pilote sur deux bandes d’essai, compare les pixels avant et après le forage, descend à pied, exporte et réimporte la partie sous terre, dégage le passage et ressort par la rampe. Il couvre le rendu dynamique des astres cartographiés et le terrain géologique des autres astres. La variable `SPEE_QA_CAPTURE` accepte un répertoire existant pour les captures.
