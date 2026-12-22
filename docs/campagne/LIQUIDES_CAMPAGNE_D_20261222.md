# Liquides de la campagne (LIQUIDES-D)

Demande : « Améliore en parallèle l'eau et tout liquide en qualité AAA ». The Isles est traité dans `ISLES_RENDU_C_EAU_LAVE_20261222.md` ; ce lot traite les chasses de campagne (Canvas 2D) et le lac de lave du monde natal (SVG).

## Ce qui change à l'écran

| Liquide | Avant | Maintenant |
|---|---|---|
| Eau (bandes de mission, bassins, chenaux, marée) | aplat et trait | houle, seconde vague derrière, dégradé de profondeur, rayons obliques, reflets mouvants, éclats, écume aux rives |
| Lave | dégradé et bulles | croûte en plaques, veines, bulles, lueur au-dessus |
| Acide | aplat vert | film luisant, mousse, bulles qui montent, vapeur |
| Boue | aplat brun | surface luisante, lente |
| Crue, marée soudaine, vague scélérate | bande et trait | front qui avance, deux houles, écume, embruns |
| Lac de lave du monde natal | tirets | cœur clair des courants et plaques de croûte à la dérive, découpées à la forme du lac |

La lave refroidie entre deux coulées garde son ancienne croûte sombre : elle ne doit pas passer pour de la lave active.

## Où

- `app/game/huntLiquidsV1.ts` : dessin commun, sans état. Le même lieu garde la même vague quand la caméra avance ; seule la partie visible est dessinée.
- `huntCustomMaterialsV1.ts`, `worldHazardRendering.ts`, `huntTerrainPrimitivesDrawV1.ts`, `HuntCanvas.tsx` : l'appellent. `HomeworldLavaSceneV77.tsx` : lac de lave.

Aucun rectangle de contact, dégât, cycle ou hauteur de marée ne change. En mouvement réduit, l'eau est immobile.

## Vérifié

- `tests/hunt-liquids-v1.test.mjs` : reste dans sa bande, houle bornée, stable avec la caméra, rien hors écran, front de vague respecté, bassin arrondi.
- `scripts/qa-hunt-liquids-20261222.mjs` : planche avant/après. Coût mesuré sur le processeur du conteneur : 0,04 à 0,3 ms par bande, contre 0,01 à 0,17 avant.
- `scripts/qa-world-hazard-vfx-20261128.mjs` (vraies scènes) : passe. Son repère de code périmé a été remis à jour.
- Captures relues : `production/qa/evidence/liquides-campagne-20261222/`.

## Limites

- Non mesuré sur téléphone.
- Les scènes réelles ont été vues avec les décors de secours, sans les images des biomes.
- Le sang (`huntBloodV270.ts`), déjà soigné, n'est pas modifié.
