# The Isles · Lot U — lisibilité du HUD (2026-12-16)

## Problème
Sur une capture de Calder 4.1 (960×540), les repères « FOUILLE » sortaient du cadre (« ILLE » en haut à gauche, x = 0) et
passaient sur le bloc de statistiques. La largeur estimée des états (majuscules espacées + glyphe) était trop courte et
aucun panneau fixe n’était évité.

## Règles
- `app/game/isles/hud/islesHudMarkerLayoutV1.ts` (pur, testé) : `layoutIslesWorldMarkersV1`, `islesEdgePointV1`,
  `collapseIslesMarksV1`.
  - Tout repère reste entier dans le cadre sûr (marge, sous la barre du haut).
  - Les étiquettes glissent en haut puis en bas pour éviter les autres étiquettes et les panneaux fixes ; sans place libre,
    elles sont masquées plutôt que dessinées sur un panneau.
  - Un état du Bio-mask dont le corps est hors cadre devient un chevron sur le bord, orienté vers lui, qui glisse le long
    du bord hors des panneaux.
  - Les états de même type proches fusionnent avec un compte (« FOUILLE ×3 », « ◆ ×2 »).
- Réglages : `ISLES_HUD_MARKERS_V1` dans `islesHudTokensV1.ts` (marge, écarts, rayons de regroupement, taille du chevron).
- Panneaux évités : `ISLES_HUD_MARKER_PANELS_V1` (barre du haut, rail, tiroirs ouverts, Bible, cartes, invites, groupes
  du Bio-mask, bandeau, notifications), mesurés au plus toutes les 250 ms ; largeurs réelles des étiquettes mesurées une fois.
- Panneau Infestation : placé à gauche du rail et au-dessus de la Bible et du bloc d’arme.
- Crochet QA `qaSearchers` pour mettre en scène des fouilles.

## Vérification
`tests/isles-lot-u-hud-marqueurs.test.mjs` ; recette navigateur `scripts/qa-isles-lot-u-20261216.mjs`, preuves dans
`production/qa/evidence/isles-lot-u-20261216/` (vérifié / partiel / non observé).

## Reste
Chevrons et étiquettes ne s’évitent pas entre eux ; panneau Infestation non capturé ; pas de mesure de contraste chiffrée.
