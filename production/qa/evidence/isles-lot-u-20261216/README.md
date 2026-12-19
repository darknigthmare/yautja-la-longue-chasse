# Lot U · lisibilité des repères du HUD Bio-mask — preuves (2026-12-16)

Recette : `node scripts/qa-isles-lot-u-20261216.mjs --phase avant|apres` (esbuild + Chromium sans écran, SwiftShader,
crochets QA `window.__islesV1` seulement). `avant` = IslesModeV1 et sa CSS du commit 9c31e19759 (base du lot) ; `apres` = cette
branche. Calder 4.1 Downtown à 11 h (lieu de la capture du lot T), en 960×540 et 1920×1080, puis la même place avec six
personnes en fouille (crochet QA `qaSearchers` : deux proches, quatre à 38-44 m). Mesures DOM dans `verification-*.json`.

| Scène | avant : repères / coupés / sur un panneau | après : repères / coupés / sur un panneau / chevrons |
|---|---|---|
| Calder 4.1 · 960×540 | 0 / 0 / 0 | 2 / 0 / 0 / 2 |
| Fouilles · 960×540 | 3 / 3 / 2 | 4 / 0 / 0 / 2 |
| Calder 4.1 · 1920×1080 | 6 / 2 / 3 | 5 / 0 / 0 / 0 |
| Fouilles · 1920×1080 | 6 / 2 / 3 | 5 / 0 / 0 / 0 |

(La passe `avant` a mesuré avec une liste de panneaux sans le bandeau ni les notifications : ses chiffres « sur un panneau »
sont un minimum.)

## Vérifié (captures regardées)
- Plus aucun repère coupé par le bord : `avant-reperes-hors-ecran-960x540.png` montre « FOUILLE » collés à x = 0 ;
  `apres-*` les garde dans le cadre sûr (10 px), sous la barre du haut.
- Un état hors écran devient un chevron sur le cadre (« ◆ » + flèche vers les corps), avec un compte quand plusieurs se
  regroupent (« ◆ ×2 »), au lieu d’un mot tronqué.
- Les fouilles proches se regroupent en une étiquette « FOUILLE ×2 ».
- Les chevrons glissent le long du bord hors du rail des tiroirs, du bouton Bible et du bloc d’arme ; les étiquettes évitent
  les cartes de mission, le bloc de statistiques, la boussole, le bandeau et les notifications (0 recouvrement mesuré après).

## Partiel
- Un chevron et une étiquette peuvent encore se toucher (ils ne s’évitent pas entre eux) : `apres-reperes-hors-ecran-960x540.png`,
  coin haut droit.
- Les chevrons du bord gauche passent sur la rangée décorative de glyphes du visor.
- Contraste et tailles des cartes : non retouchés (lisibles à 960×540 et 1920×1080 sur ces captures ; pas de mesure de contraste).

## Non observé
- Panneau Infestation (repositionné à gauche du rail et au-dessus de la Bible) : pas de capture en mode Infestation dans cette
  recette ; correctif CSS seulement.
- Vue FPS (couche des repères masquée par conception), manette, préférences de mouvement réduit.
