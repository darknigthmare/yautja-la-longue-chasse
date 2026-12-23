# SPEE — Espèces, peuples et plantes chasseuses (22 décembre 2026)

Story : SPEE-ESPECES-1222

Tout est sculpté en code : aucune image générée, aucune nouvelle dépendance. SPEE reste facultatif et désactivé par défaut.

## Catalogue

| Règne | Espèces | Silhouettes | Rôle |
|---|---:|---:|---|
| Animaux | 224 | 14 plans de corps | quatre rôles de chasse, plus la vie du ciel et du sol |
| Peuples humanoïdes | 216 | 8 têtes, 5 parures, 6 vêtements, 2 ou 4 bras | hameaux, jamais des cibles |
| Plantes | 216 | 18 plans | couvert, taillis, herbes hautes |
| Plantes chasseuses | 208 | 8 plans | sentent les pas, attaquent, se cueillent |

Une espèce est un petit jeu de gènes (`exoLineages.ts`, `data/exoLineages.json`) : plan de corps, proportions, parures, motif et couleurs. Son nom et sa forme ne changent jamais.

**Cohérence.** `ecologyOf` attribue à chaque monde quatre animaux chassables, sa faune de ciel et de sol, onze plantes, trois plantes chasseuses et, sur 40 des 68 mondes relevés, un peuple. Les espèces sont tirées dans le biome du monde ; les plantes se regroupent par bosquets.

**Répétition.** Chaque individu garde une carrure, une taille, une teinte et une force de motif propres.

## Rendu

- Un seul matériau vivant : peau, écaille, corne, feuille, écorce, tissu ; relief, usure, humidité et motifs calculés dans le shader.
- Le squelette est dans les sommets : marche, respiration, regard, mâchoire, ailes, vent. Rien n’est posé par le processeur.
- Un lot par espèce et par distance, trois niveaux de détail. De loin, une espèce reste sous 2 700 triangles ; de près, sous 16 000.
- Les lots d’un monde sont libérés quand on en change. En vision thermique, les corps chauds changent de matériau.

## Plantes chasseuses

Elles sentent les pas par le sol, voile ou non. Immobile, le chasseur est oublié. L’attaque est toujours annoncée.

| Attaque | Parade |
|---|---|
| Morsure, épines | devant elle seulement : contourner, esquiver |
| Fouets | tout autour : reculer ou esquiver |
| Nuage | sortir du nuage |
| Prise des jambes | trancher aux lames ; elle lâche seule après quelques secondes |
| Jet d’acide | quitter le cercle marqué au sol |

Une plante abattue se cueille en maintenant E. Le premier spécimen d’une espèce compose un soin, les suivants rendent de la charge. **Aucun honneur** : seuls les trophées en donnent. La place reste vide vingt jours. Réglages : `data/exoNaturalist.json`.

## Peuples

Trois à cinq maisons autour d’un feu, quatre à sept adultes. Ils marchent, s’arrêtent, se tournent vers un visiteur visible et se réfugient chez eux au premier tir. Ils ne peuvent être ni visés ni blessés ; aucun enfant n’est représenté. La première rencontre s’inscrit au registre, sans honneur. La navette ne se pose pas sur un hameau.

## Sauvegarde

Nouvelle clé `spee.exo.naturalist` (version 1) : plantes coupées, herbier, peuples rencontrés. Le format de chasse ne change pas. Une version inconnue est conservée intacte et signalée.

## Vérification

- `tests/spee-lineages.test.mjs`, `tests/spee-naturalist.test.mjs`.
- Recettes : `scripts/qa-spee-exo-hunt.mjs plantes hameau faune` ; planches : `scripts/qa-spee-lineages.mjs`.
- Captures : `production/qa/evidence/spee-especes-20261222/`.

## Limites

- Les animaux gardent le nom du bestiaire existant ; leur fiche décrit maintenant la robe et les parures de l’espèce.
- Cadence mesurée en rendu logiciel seulement : médiane 182 ms au calme et 194 ms en combat, contre 157 et 173 ms avant ce lot (une mesure de chaque). Rien n’a été mesuré sur une carte graphique ni un téléphone réel.
- On ne parle pas encore avec un peuple ; la rencontre se limite à une présence paisible.
