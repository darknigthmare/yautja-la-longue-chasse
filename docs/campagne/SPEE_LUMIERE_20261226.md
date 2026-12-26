# SPEE : finition de l'image (26 décembre 2026)

Demande : porter au plus haut la qualité graphique de ce qui reste laid — cartes de matière, occlusion, ombres douces, transluminescence, reflets, caustiques, brume volumétrique, Fresnel, courbe de film, halo lumineux.

## État avant ce lot

| Effet demandé | Avant | Ce lot |
|---|---|---|
| Relief, creux, rugosité, métal, bruit procédural | Présents (`matter.ts`) | — |
| Ombres directionnelles douces | Présentes | — |
| Fresnel, courbe ACES | Présents, matière par matière | Hautes lumières : la teinte tient plus longtemps avant le blanc |
| Occlusion ambiante de l'image | Absente | Ajoutée |
| Faisceaux de lumière dans la brume | Brume seule | Ajoutés, coupés par les ombres portées |
| Halo de ce qui brûle | Absent | Ajouté : flammes, néons, moteurs, yeux |
| Reflets du sol mouillé | Ciel seul | Le décor s'y reflète : arbres, silhouettes, portes |
| Transluminescence de la peau yautja | Absente | Ajoutée : rouge au bord de l'ombre, lumière à contre-jour |
| Caustiques des rivières lointaines | Absentes | Ajoutées près des berges |

## Corrigé au passage

- L'eau des rivières était laiteuse et surexposée en plein jour : elle est sombre, et sa lueur propre s'efface sous le soleil.
- L'herbe poussait dans le lit des rivières.
- La recette `salles` attendait un ancien libellé.

## Comment

`app/game/spee/Finish.ts` : le monde se dessine dans un tampon avec sa profondeur, puis une passe à demi-taille calcule creux et faisceaux, une chaîne de cinq tailles le halo, et une dernière compose. L'alpha du tampon dit ce qu'une couleur ne peut pas dire : au-dessus de un, le point éclaire ; en dessous, il est mouillé. Aucune dépendance ajoutée.

Niveau `économique`, ou machine sans tampon flottant : l'image reste celle d'avant, sans coût. En `auto`, un appareil qui peine redescend seul à ce niveau.

## Où cela s'applique

Mondes lointains (à pied, en vol), espace des autres systèmes, hangar et salles du clan, stations (branchées, pas encore revues en image). À travers une vision du masque, seul le halo reste. **Pas encore** : la Terre et les mondes du système solaire, le siège de guerre de clan, l'établi. L'espace du système solaire garde l'ancienne image exprès, pour ne pas créer de saut au passage vers le sol.

## Preuves

`production/qa/evidence/spee-lumiere-20261226/` : le haut de chaque paire est l'image d'avant, le bas celle d'après. Recettes : `cite`, `reserve`, `presence`, `salles`, `atmosphere`. Test : `tests/spee-finish.test.mjs`.

## Limites

- Les reflets ne montrent que ce qui est à l'écran ; leurs bords gardent un grain fin.
- Il n'y a pas d'éclairage global en temps réel, seulement l'occlusion.
- Aucune mesure sur une vraie carte graphique : le coût réel reste à relever.
- La force de chaque effet est un choix de rendu.
