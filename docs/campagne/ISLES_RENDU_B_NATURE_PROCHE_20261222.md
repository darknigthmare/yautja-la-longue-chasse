# The Isles — nature à hauteur d'œil (story ISLES-RENDU-B)

En vue subjective, les arbres étaient des boules à facettes et la pluie un calque plat. Les plantes proches ont maintenant de vraies feuilles, et ce qui tombe du ciel entoure le chasseur.

## Ce qui change à l'écran

- **Plantes et rochers** : feuillus, pins, palmiers, cactus, bois mort, buissons, roseaux, touffes, fougères, fleurs, troncs évasés, rochers usés. Chaque forme reprend la place, la taille et la couleur du volume simple qu'elle remplace.
- **Herbe** : des brins entre les plantes de la carte, sur l'herbe, la jungle, la savane et la boue, avec des zones clairsemées. Ils rapetissent avant de disparaître.
- **Vent** : celui de la météo. Une rafale traverse le terrain, les pointes tremblent.
- **Précipitations** : pluie, neige, blizzard, sable et cendre en volume, cachés par les murs et les troncs. Un seul appel de dessin.
- **Dépôts** : neige, cendre et sable s'accumulent peu à peu sur le sol, dans les deux vues, et sur le feuillage en vue subjective. Ils s'en vont trois fois plus vite.

## Réglages

- `app/game/data/islesFpsNatureV1.json` : portées par qualité, densité et hauteur de l'herbe.
- `app/game/data/islesDaylightV1.json` : `fall` (ce qui tombe) et `lay` (ce qui reste au sol) par temps.
- La qualité est celle du menu du jeu. **Basse** : seulement la zone sous les pieds et ses abords, sans herbe. **Moyenne** (défaut) et **haute** vont plus loin.
- Mouvements réduits : ni vent, ni chute animée.

Dessin seulement : cachettes, collisions, tirs et visibilité gardent les volumes d'origine. La vue de dessus ne construit et ne dessine aucune de ces plantes.

## Coût mesuré

Même lieu (lisière de Verdant, midi, 1100 × 620), dessin logiciel : seule la comparaison compte. Les mesures ont été prises deux à deux en parallèle, donc les temps sont approximatifs.

| Réglage | Triangles | Appels | Temps par image |
| --- | --- | --- | --- |
| Avant | 287 000 | 178 | 197 ms |
| Basse | 465 000 | 184 | 287 ms |
| Moyenne | 1 154 000 | 194 | 334 ms |
| Haute | 1 571 000 | 190 | 489 ms |

## Vérifications

- `tests/isles-fps-nature-v1.test.mjs`, `tests/isles-first-person-scene-v1.test.mjs`, `tests/isles-daylight-v1.test.mjs`.
- `QA_SEEK=tree QA_QUALITY=high node scripts/qa-isles-rendu-20261222.mjs`. Captures : `production/qa/evidence/isles-rendu-20261222/`.

## Limites

- Aucune mesure sur une vraie carte graphique ni sur téléphone : le réglage par défaut est à confirmer sur machine de joueur.
- Au-delà de la portée, les arbres redeviennent des volumes simples ; le passage se voit si on le cherche.
- Vus de dessus, les arbres ne blanchissent pas sous la neige.
- L'herbe ne s'écarte pas sous les pas.
