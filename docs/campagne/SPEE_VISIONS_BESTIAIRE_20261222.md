# SPEE — visions du masque et bestiaire (22/12/2026)

Référence : `docs/spee/SPEE_Biomask_Visions_V91.md` et `docs/spee/SPEE_Bestiaire_V36.md`.
Portée : à pied sur les mondes lointains. La vision thermique terrestre ne change pas.

## Visions (touche T, gâchette haute droite, bouton tactile)
Le masque passe de la vision nue à la chaleur, aux traces, au relevé, puis revient à la vision nue.

| Vision | Ce qu'elle montre | Ce qui la gêne |
|---|---|---|
| Chaleur | Les corps, avec l'écart réel de chaque espèce avec son sol. Une bête plus froide que le sol paraît sombre. | La pluie et la neige réduisent l'écart de moitié au plus. |
| Traces | Les pas des bêtes adultes (vert : proie, orange : prédateur) et le sang. | Le sol mouillé efface les pas plus tôt. |
| Relevé | Les arêtes, les niveaux du terrain, les points faibles connus jusqu'à 120 m, les stèles. | La portée. |

- Aucune vision ne traverse un obstacle. Chacune a une portée.
- Un pas n'apparaît que si la bête a réellement marché là depuis l'arrivée du chasseur, à moins de 150 m. Rien n'est inventé pour le passé et rien n'est sauvegardé.
- Traces et Relevé sont des modes originaux du jeu, sans valeur de canon.
- Les réglages sont dans `app/game/spee/data/exoVisionTuning.json`.
- La transition est supprimée quand le système demande moins d'animations.

## Bestiaire (touche L, page Espèces)
Une espèce analysée affiche sa taille, son régime, son attaque, son point faible, son écart de chaleur, la vision conseillée et l'honneur maximal. Ces données existaient déjà ; elles n'étaient pas montrées.

## Reste ouvert
- Retrait, chute, dégâts et panne du masque (VIS91-08 à 12).
- Consommation d'énergie des visions : aucune pour l'instant.
- Compagnons et créatures nommées du bestiaire V3.6.
- Coût mesuré sur une vraie carte graphique (VIS91-14).

## Preuves
`tests/spee-exo-vision.test.mjs` ; scènes `masque` et `traces` de `scripts/qa-spee-exo-hunt.mjs` ; captures dans `production/qa/evidence/visions-spee-20261222/`.
