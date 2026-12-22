# Trophées portés et codes des mondes (22 décembre 2026)

Story : CHASSE-TROPHEES-CODES-1222

## Trophées portés

Les effets décrits par la bible (« Trophées : usages ») agissent maintenant pendant la chasse. Une proie ne réagit qu'à un trophée qu'elle peut voir.

- La pression morale relève le seuil de fuite, avec un plafond.
- Un Xénomorphe isolé qui voit le trophée fuit ; acculé, il se bat.
- Les soldats provoqués cherchent plus longtemps, s'approchent et fuient moins.
- Sans trophée porté, rien ne change.

Les trophées sont relevés au départ, puis conservés si l'on recommence la chasse. Ils comptent dans la campagne, la guerre de clan, l'expédition planétaire et la réserve. Réglages : `WORN_TROPHY_HUNT_TUNING_V1`, des propositions d'équilibrage.

## Codes des mondes, chasses 4 à 8

| Monde | Épreuve facultative | Honneur |
|---|---|---:|
| Naraka-Delta | Couper chaque tête de l'Hydre avant de frapper la suivante | +30 |
| Serekh-9 | Finir les relevés sans être entendu | +30 |
| Pelagos-M | N'être touché ni par les lames, ni par les décharges, ni par l'évent | +30 |
| Mycora-V | Aucune arme à énergie | +30 |
| Acheron-Sigma | Vaincre le Gardien sans le toucher à distance | +35 |

Échouer ne retire rien. Données : `app/game/data/huntPlanetCodeV1.json`.

## Vérification

- `tests/worn-trophy-hunt-v1.test.mjs` et `tests/hunt-planet-code-v1.test.mjs`.
- `production/qa/evidence/trophees-portes-codes-20261222/codes-des-mondes.jpg` : le bloc du briefing, rendu isolément avec le vrai balisage, les vraies données et la feuille de style du jeu.

## Limites

- Aucune chasse complète n'a été jouée dans un navigateur pour ce lot.
- Les contrats de ruche attendent un acteur Reine, donc de l'art.
