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
Seul le masque de 1987 a été resculpté ici ; les autres reçoivent la matière, pas encore une nouvelle forme.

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
- Les armes, les proies et les vaisseaux n'ont pas encore ces matières.
