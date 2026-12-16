# The Isles · Lot Y — chevrons de bord du HUD (2026-12-16)

## Problème
Après le lot U, les chevrons de bord (états du Bio-mask hors cadre) évitaient les panneaux fixes mais pas les étiquettes ni
les autres chevrons ; à gauche, à mi-hauteur, ils se posaient sur la rangée de glyphes décoratifs du visor. Le panneau
Infestation, déplacé par le lot U, n’avait pas été capturé.

## Règles
- `app/game/isles/hud/islesHudMarkerLayoutV1.ts` (pur, déterministe) : après le regroupement par type, chaque chevron, dans
  l’ordre de priorité, glisse le long de son côté (pas de 2 px, d’abord vers le haut ou la gauche) jusqu’à la place libre
  la plus proche :
  - hors des panneaux (écart `panelGap`) ;
  - à `edgeSpacing` (6 px) des étiquettes et des chevrons déjà posés.
- Les étiquettes gardent leur place : le chevron cède.
- Sans place libre sur son côté, un chevron rejoint un chevron du même type qu’il touche (son compte augmente, « ×N ») ;
  sinon il est masqué (`hidden`). Jamais de puce mêlant deux types, jamais de chevron sur un autre repère.
- Jeton `ISLES_HUD_MARKERS_V1.edgeSpacing` = 6 dans `islesHudTokensV1.ts`.
- Les rangées de glyphes du visor portent `data-isles-hud-glyphs` (`IslesBiomaskHudV1.tsx`) et font partie de
  `ISLES_HUD_MARKER_PANELS_V1` : les chevrons passent au-dessus ou au-dessous. Aspect du Bio-mask inchangé.

## Vérification
- Tests : `tests/isles-lot-y-hud-chevrons.test.mjs` (anneau dense, glyphes, étiquettes immobiles, côté plein, fusion,
  déterminisme) et `tests/isles-lot-u-hud-marqueurs.test.mjs`.
- Recette navigateur : `scripts/qa-isles-lot-y-20261216.mjs --phase avant|apres`. Preuves et mesures :
  `production/qa/evidence/isles-lot-y-20261216/`.
- La scène vivante (Calder 4.1, quatorze personnes en fouille) bouge d’un passage à l’autre. La comparaison exacte se fait
  sur une scène fixe : 4 étiquettes et 14 états hors cadre de trois types, avec les panneaux mesurés dans la page.

| Scène fixe | Paires qui se chevauchent | Paires à moins de 6 px | Sur les glyphes | Sur un panneau | Chevrons masqués |
|---|---|---|---|---|---|
| 960×540 avant | 6 | 1 | 2 | 2 | 0 |
| 960×540 après | 0 | 0 | 0 | 0 | 8 |
| 1920×1080 avant | 2 | 0 | 1 | 2 | 0 |
| 1920×1080 après | 0 | 0 | 0 | 0 | 4 |

Scène vivante, après : 0 chevauchement, 0 repère sur les glyphes ou un panneau, aux deux tailles.

- Panneau Infestation (capturé aux deux tailles) : entier dans l’écran ; ne touche ni les onglets du rail ni le bouton
  Bible ni la barre du haut.

## Reste
- À 960×540, le panneau Infestation recouvre la carte de récit (« I-SC-01 ») et touche le groupe de navigation (puce d’état
  sous la boussole).
- Sur un côté encombré, des chevrons sont masqués : 8 sur 13 dans la scène fixe à 960×540.
- La puce d’un chevron avec compte (« ×2 ») mesure 52 px de large dans le DOM, au-delà de `edgeSize` (46) ; elle peut
  déborder de 3 px sur la marge.
- Rendu logiciel (SwiftShader) ; pas de mesure de contraste chiffrée.
