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
- Sans place libre sur son côté, un chevron rejoint un chevron du même type qu’il touche (son compte augmente, « ×N »).
  Sinon il va dans la pastille de débordement « +N » de ce côté. Aucun chevron n’est posé sur un autre repère.
- Pastille de débordement : une par côté, au bout du côté (en bas ou à droite d’abord), placée selon les mêmes règles.
  Elle pointe vers l’extérieur du côté et prend la couleur et le groupe de la menace la plus grave qu’elle porte (la
  première dans l’ordre de priorité).
  - Si le côté n’a plus de place, son chevron de plus faible priorité rejoint la pastille.
  - Un côté entièrement couvert passe ses chevrons au côté suivant, dans le sens horaire.
  - Elle figure dans `overflow` (côté, compte, ton, groupe, ids, position) et parmi les `edges` (`overflow: true`) ; le
    HUD la dessine sans changement de `IslesModeV1.tsx`.
- `hidden` ne garde que les étiquettes sans place à moins de `maxShift`, et un cas dégénéré : les quatre côtés entièrement
  couverts.
- Jeton `ISLES_HUD_MARKERS_V1.edgeSpacing` = 6 dans `islesHudTokensV1.ts`.
- Les rangées de glyphes du visor portent `data-isles-hud-glyphs` (`IslesBiomaskHudV1.tsx`) et font partie de
  `ISLES_HUD_MARKER_PANELS_V1` : les chevrons passent au-dessus ou au-dessous. Aspect du Bio-mask inchangé.
- Panneau Infestation (`app/game/isles/IslesInfestationV1.module.css`), uniquement en CSS. Sur un petit écran (largeur
  ≤ 1100 px ou hauteur ≤ 640 px), il devient un bloc étroit en haut à droite : sous la bande de la boussole, à gauche du
  rail, au-dessus de la carte de récit. Ses lignes défilent à l’intérieur. À 720 px de large ou moins, il commence sous la
  boussole, qui descend.

## Vérification
- Tests : `tests/isles-lot-y-hud-chevrons.test.mjs` (anneau dense, glyphes, étiquettes immobiles, côté plein, fusion,
  déterminisme) et `tests/isles-lot-u-hud-marqueurs.test.mjs`.
- Recette navigateur : `scripts/qa-isles-lot-y-20261216.mjs --phase avant|apres`. Preuves et mesures :
  `production/qa/evidence/isles-lot-y-20261216/`.
- La scène vivante (Calder 4.1, quatorze personnes en fouille) bouge d’un passage à l’autre. La comparaison exacte se fait
  sur une scène fixe : 4 étiquettes et 14 états hors cadre de trois types, avec les panneaux mesurés dans la page.

| Scène fixe (18 repères) | Chevauchements | À moins de 6 px | Sur les glyphes | Sur un panneau | Pastilles (repères) | Masqués |
|---|---|---|---|---|---|---|
| 960×540 avant | 6 | 1 | 2 | 2 | 0 | 0 |
| 960×540 après | 0 | 0 | 0 | 0 | 3 (11) | 0 |
| 1920×1080 avant | 2 | 0 | 1 | 2 | 0 | 0 |
| 1920×1080 après | 0 | 0 | 0 | 0 | 1 (4) | 0 |

Les 18 repères sont tous comptés : étiquettes, chevrons et pastilles.

Scène vivante, après : 0 chevauchement, 0 repère sur les glyphes ou un panneau, aux deux tailles.

| Panneau Infestation | Carte de récit | Groupe de navigation | Onglets | Bible | Barre du haut |
|---|---|---|---|---|---|
| 720×405 avant / après | recouverte / non | touché / non | non / non | non / non | non / non |
| 960×540 avant / après | recouverte / non | touché / non | non / non | non / non | non / non |
| 1920×1080 avant / après | non / non | non / non | non / non | non / non | non / non |

## Reste
- La pastille « +N » se distingue par son texte et sa flèche vers l’extérieur, sans style propre : un style distinct
  demanderait de modifier `IslesModeV1.tsx`.
- Le panneau Infestation, compact sur petit écran, défile : à 720×405, seuls le titre et le compte restent visibles sans
  défilement.
- La puce d’un chevron avec compte (« ×2 ») mesure 52 px de large dans le DOM, au-delà de `edgeSize` (46) ; elle peut
  déborder de 3 px sur la marge.
- Rendu logiciel (SwiftShader) ; pas de mesure de contraste chiffrée.
