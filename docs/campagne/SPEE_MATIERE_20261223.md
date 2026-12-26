# SPEE : matières et visages des chasseurs (23/12/2026)

Demande : textures à plusieurs couches (métal, occlusion…), détails précis de près, allègement de loin, et des Yautja moins « brouillon ».

## Six matières

`matter.ts` fait pousser six couches qui se répètent sans couture : peau, gravier, métal, cuir, os, tresse.
Chacune porte la pente, le creux et le poli. Le relief, la rugosité, la saleté des creux et l'ombre de contact en sortent ;
la couleur reste celle de chaque chasseur et le métal celui de chaque pièce. Aucune image n'est téléchargée.
Une ombre propre à chaque pli est calculée sur la forme elle-même (`hollows`).
Les métaux reflètent le sol, l'horizon et le ciel du lieu, plus nets quand la pièce est polie.

## Le visage, comparé aux références

| Observé | Repris |
|---|---|
| Grandes voiles de chair pâle, des yeux au menton, autour des mandibules | voiles plissées qui s'étirent quand la gueule s'ouvre |
| Front à deux lobes, sillon central, deux bosses au-dessus des yeux | sillon sur toute la hauteur |
| 1990 : front en plaques séparées par des veines sombres, bord perlé | plaques, veines, perles et piquants |
| Bord de couronne brun, verruqueux | gravier et verrues |
| Petits yeux au fond d'une ombre noire | orbites creusées et assombries |
| Taches fines, plus denses vers le bord | trois tailles de taches et marbrures |
| Tresses mates, à fibres | couche propre, plus aucun angle cassé |
| Masque de 1987 : calotte bordée en V, deux longues fentes, museau lisse, joues creuses | masque resculpté |

Sources, fiches illustrées :
[1987](https://www.avpcentral.com/jungle-hunter-predator-profile), [1990](https://www.avpcentral.com/city-hunter-predator-profile),
[2007](https://www.avpcentral.com/wolf-predator-yautja-cleaner-profile), [2010](https://www.avpcentral.com/berserker-predator-mr-black-profile),
[2022](https://www.avpcentral.com/feral-predator-a-yautja-profile), [2025](https://www.avpcentral.com/dek-predator-badlands-yautja-profile).
Aucune image consultée n'est ajoutée au dépôt.

**Interprétation** : les mesures sont lues sur les images. Les références gardent plus de variété dans la peau du torse et des épaulières plus élancées en 1990.
Les autres masques sont repris dans la suite ci-dessous.

## De loin

| Distance | Triangles d'un chasseur, équipement compris | Grain |
|---|---|---|
| moins de 9 m | 141 000 à 206 000 | forme entière |
| 9 à 30 m | moins de 120 000 | 2,2 cm |
| plus de 30 m | moins de 70 000 | 4,5 cm |

Les versions légères réutilisent les sommets de la forme fine : seule la liste des triangles est nouvelle.
Le budget de près passe de 190 000 à 280 000 triangles dans les tests ; deux budgets lointains sont ajoutés.

## Vérifications

- `tests/spee-matter.test.mjs` : couches sans couture et reproductibles, creux plus sombres, versions légères fidèles au contour.
- `tests/spee-yautja-hunters.test.mjs` : budgets des trois distances pour chaque chasseur.
- Recette du jeu : `pied`, `visions`, `presence`, `tresses`, `chasseurs`. La dernière a dépassé un délai quand elle partageait la machine, puis est passée seule.
- La planche de portraits du choix de chasseur est redessinée. Captures : `production/qa/evidence/spee-matiere-20261223/`.

## Limites

- Aucune mesure sur une vraie carte graphique. Les couches se préparent en une demi-seconde environ, une fois ; un chasseur se construit en 1,5 s environ au lieu de 1,1 s ici.
- Le reflet vient des lumières du lieu, pas d'une image du ciel.
- Les chiens de chasse, les coursiers et la trousse de soins gardent leur ancienne finition.

## Suite : proies, armes, coques et douze masques

Les mêmes six couches servent maintenant à tout ce qui se voit de près :

- **Proies, peuples et colosses** : peau à écailles irrégulières et grands plis, gravier le long du dos, os pour les cornes et plaques. L'ancien quadrillage en briques a disparu. Les peuples ont un grain plus fin.
- **Armes** : coups de marteau et entailles sur l'acier, pores de l'os, plis du cuir, fibres du bois.
- **Coques** : une même couche de métal lue à trois tailles (tôle, bosses, rayures), suie qui coule vers l'arrière, reflets du lieu. L'ancien grain en carrés a disparu.

Masques comparés à deux à quatre vues chacun, puis repris une seconde fois après comparaison :

| Chasseur | Repris de la référence |
|---|---|
| 1990 | calotte sombre cerclée de laiton, front de métal nu, plaque de museau qui s'élargit |
| 2004, novice marqué | large cuvette, marque du clan, deux ailes et une encoche derrière la calotte |
| 2004, barreaux | cylindres aux joues, faisceaux de barreaux, yeux clairs grands ouverts |
| 2004, longues lames | trois sillons ondulés, fente étroite, côtes qui s'enroulent sur les joues |
| 2007 | métal froissé et rayé, collerette déchiquetée, piquants, balafre |
| 2010, chef | laque noire, collerette brune à deux pointes, joues et mâchoire d'os, longues dents |
| 2010, fauconnier | dôme dans une large collerette à oreilles, yeux encadrés, bec |
| 2010, pisteur | dôme lisse, trous obliques, deux défenses ligaturées |
| 2018 | dôme noir, agrafe et bouche d'or, yeux de braise |
| 2022 | crâne à sutures, crochets latéraux, longue cavité nasale, appareil à la tempe |
| 2025, père | front fendillé, yeux enfoncés, joues cannelées, second visage à crocs, bois ramifiés |
| 2025, Nord | deux grandes ailes pointues, front de bronze, bouche ouverte entre des plaques |

Sources de la suite :
[bio-masques](https://www.avpcentral.com/top-10-predator-bio-masks), [casques d'os](https://www.avpcentral.com/skull-masked-yautja-predators-who-wore-bone-helmets),
[barreaux](https://www.avpcentral.com/celtic-predator-leader-of-yautja-young-bloods), [longues lames](https://www.avpcentral.com/chopper-predator-short-lived-young-blood),
[pisteur](https://www.avpcentral.com/tracker-predator-yautja-dog-handler), [2018](https://www.avpcentral.com/fugitive-predator-rogue-yautja),
[Nord](https://www.avpcentral.com/viking-killer-predator-profile).

**Non repris** : les deux frères de 2025, le duelliste du château, le seigneur de guerre et le chasseur entravé. Les vues trouvées ne montrent pas leur masque assez nettement ; leur forme reste l'ancienne.
**Interprétation** : les mesures sont lues sur les images. Sous le masque du Nord, la bouche ouverte est une cavité peinte, pas la vraie gueule.
