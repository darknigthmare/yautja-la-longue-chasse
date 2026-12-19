# The Isles — lot T : un légendaire par île, sols, façades et toits

Date : 15 décembre 2026. Story : ISLES-LOT-T. Décisions : LD7 et IA5 de `ISLES_DECISIONS_DESIGN_20261215.md`.

## Ce qui vient du lot C et ce qui est nouveau

Le lot C (PR #357, branche `claude/isles-lot-c-legendaires-1797346064`, fusionnée dans cette branche) donnait déjà à chaque île une proie signature et un légendaire, une conduite à phases (`islesLegendaryMindV1.json`) et une mémoire du chasseur sauvegardée dans le profil (`legendaryMemoryV1`). Il ajoutait six légendaires à `islesLivingWorldV1.json` : le Seize-Cors (Highland), le Solitaire des Garrigues (Solana), Sultane (Eastbank), le Molosse de l'abattoir (Steelwater), le Bouc de Basalte (Ember) et Dent-de-Corail (Halcyon Cay).

Le lot T ajoute :

- **Routine** (`islesLegendaryRoutinesV1.json`, `islesLegendaryRoutineV1.ts`) : les heures où chaque légendaire tient son territoire ; hors de ces heures il est à son gîte, une autre zone de son île, et commence dans la phase `gite` (il réagit plus tard, se réveille dans sa phase de départ ou frappe si on le touche). Après assez de fuites, le territoire choisi par la mémoire du lot C l'emporte.
- **Ruses** : au moins deux par légendaire, chacune une phase de sa conduite ou son affût de mémoire (`piege`), annoncées au journal la première fois qu'il les montre. Trois nouvelles phases : Cendre feint de rompre avant sa charge (`feinte`), le Molosse recule dans sa cour pour qu'on l'y suive (`recule`), le Bouc toise depuis la crête avant de cogner (`toise`). Une phase `gite` pour chaque conduite.
- **Allure** : taille et teinte propres au légendaire sur le modèle de son espèce, et son trophée.
- **Le Boucher de Calder dans le monde** : posé comme personne nommée (gangster des docks, santé ×3) la nuit sur Calder, à son territoire ou à son gîte ; sa mémoire (rencontre, blessure, rupture, fuite) suit les règles du lot C ; sa prise est enregistrée dans `legendariesTaken`.
- **Liste de la Bible** (`islesStoryV2.json`, `legendaries.list`) : sept entrées marquées `lot: "T"` pour que chacune des quatorze îles y ait son légendaire (Cendre, Seize-Cors, Solitaire, Sultane, Molosse, Bouc, Dent-de-Corail). Les neuf de la Bible ne changent pas.
- **Crochet QA** `forceLegendary(id, mètres)`.

| Île | Légendaire | Espèce ou type | Heures du territoire | Gîte |
|---|---|---|---|---|
| Grayhaven | Cendre | lion | 19 h – 5 h | 1N.5 |
| Redmesa | Fantôme-des-Canyons | puma | 18 h – 6 h | 1S.6 |
| Hollowpine | Vieille-Griffe | ours brun | 16 h – 23 h | 2.1 |
| Ember | Le Bouc de Basalte | chèvre sauvage | 6 h – 18 h | 3.2 |
| Calder | Le Boucher de Calder | gangster des docks | 21 h – 5 h | 4.2 |
| Steelwater | Le Molosse de l'abattoir | chien de garde | 20 h – 6 h | 5.4 |
| Eastbank | Sultane | fauve échappé du zoo | 20 h – 5 h | 6.9 |
| Highland | Le Seize-Cors | cerf des landes | 5 h – 10 h | 7.2 |
| Halcyon Cay | Dent-de-Corail | requin de récif | 17 h – 7 h | 8.4 |
| Verdant | Roi-de-Verdant | jaguar | 19 h – 5 h | 9.2 |
| Solana | Le Solitaire des Garrigues | sanglier | 18 h – 7 h | 11.5 |
| Saltmarsh | Mâchoire-Noire | alligator | 6 h – 20 h | 12.4 |
| Frost Isle | Roi-des-Glaces | ours polaire | toute la journée | 13.2 |
| Tallgrass | Hale's Pride | lion | 16 h – 22 h | 14.4 |

Toutes les créatures sont originales. Aucun enfant n'est concerné : le seul légendaire humain repose sur un type armé adulte, ce que vérifie le test.

## Sols, façades et toits (vue de dessus)

Revue en jeu de douze lieux sur dix îles (captures dans `production/qa/evidence/isles-lot-t-20261215/`). Les défauts les plus visibles : grandes surfaces pavées et chaussées d'un seul aplat (Gull Pier, Northwick, Ashgrove), chemins qui se lisent mal sur l'herbe, façades grises et toits plats tous de la même couleur dans les villes, toits en pente tous du même rouge.

Changements, dans le pipeline existant et sans nouvelle texture :

- `islesTerrainLookV1.json` → `overview.ground` : par finition de sol (herbe, route, roche, sable et neige, vase), marbrure, taches sombres et reprises, bordure poussiéreuse le long des chemins. Appliqué dans le shader de la vue de dessus (`islesTerrainOverview` de `islesFpsSurfaceV1.ts`) avec un bruit arithmétique : aucune texture, aucune requête.
- `overview.built` : palettes de façades, de toits plats et de toits en pente ; la couleur est tirée par bâtiment (cellules voisines de même sorte et de même hauteur, regroupées une fois par surface dans `islesTerrainSurfaceV1.ts`). Une façade reste sous le seuil rouge/bleu de 1,6 qui ferait passer un mur pour un toit de tuiles.

Les couleurs sont des valeurs de départ à valider par la direction artistique. Coût mesuré (SwiftShader) : temps d'image moyen 96,5 → 97,9 ms sur douze lieux, dans le bruit ; ni géométrie, ni maillage, ni texture en plus.

## Limites

- Le Boucher est mû par l'IA des personnes et non par les phases du lot C ; ses dégâts restent ceux de son type.
- La condition « crimes signalés à la radio » du Boucher n'est pas modélisée dans le monde (comme au lot C) : elle ne bloque pas.
- La passe visuelle ne touche pas la première personne, l'eau ni l'éclairage selon la météo.
