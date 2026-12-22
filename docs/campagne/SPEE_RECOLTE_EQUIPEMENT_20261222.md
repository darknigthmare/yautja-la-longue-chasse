# SPEE — récolte et équipement hors de la Terre (22/12/2026)

Références : `docs/spee/SPEE_Inventaire_Equipements_V62.md` et `docs/spee/SPEE_Economie_Factions.md`.
Portée : à pied sur les mondes lointains. Le kit de terrain terrestre ne change pas.

## Boucle
1. Repérer un filon. La vision Relevé le fait ressortir.
2. L'extraire de près et de face (E, manette A ou bouton tactile).
3. Rentrer à bord et forger un outil : carnet de chasse, page Équipement.

## Règles
- Un filon a une place fixe sur son monde et ne se prend qu'une fois. Il n'y en a jamais près des vestiges.
- Briser un filon s'entend d'aussi loin qu'un forage. La récolte se prépare donc comme une approche.
- Le paquetage contient 24 parts. Plein, il ne prend rien et le filon reste entier. On peut jeter une part.
- Le registre retient les 2 048 derniers filons vidés ; au-delà, les plus anciens repoussent.
- Trois matières : métal noir, cristal chantant, résine fossile. Leur proportion dépend du biome.
- Un outil forgé est porté pour toujours. **Aucun outil ne donne d'honneur** : l'honneur vient seulement des trophées.

| Outil | Métal | Cristal | Résine | Effet |
|---|---|---|---|---|
| Bobine de canon | 3 | 5 | 0 | tir de plasma à 26 de charge au lieu de 32 |
| Plaques de poitrine | 7 | 0 | 3 | charges des prédateurs −15 % |
| Semelles de chasse | 0 | 1 | 7 | bruit des pas −30 % |
| Cœur d'énergie | 4 | 6 | 1 | recharge du masque +25 % |
| Lentille de piste | 1 | 6 | 3 | pas visibles deux fois plus longtemps |

Les matières et les outils sont des créations du jeu, sans valeur de canon.

## Sauvegarde
Registre séparé `spee.exo.gear`, version 1. Un registre illisible ou plus récent est conservé tel quel. La sauvegarde de chasse ne change pas de format.

## Reste ouvert
- Commerce, factions et dépôt de matières.
- Usure, réparation et dangers environnementaux (V7.8).
- Équilibrage à confirmer par une partie réelle.

## Preuves
`tests/spee-exo-gear.test.mjs` ; scènes `recolte` et `recoltetactile` de `scripts/qa-spee-exo-hunt.mjs` ; captures dans `production/qa/evidence/recolte-spee-20261222/`.
