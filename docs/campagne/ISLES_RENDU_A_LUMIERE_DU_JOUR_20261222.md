# The Isles — lumière du jour (story ISLES-RENDU-A)

L'heure et la météo du monde pilotent maintenant la lumière de la vue 3D. Avant, le soleil restait au même endroit, les nuages ne bougeaient pas et un orage gardait un ciel bleu.

## Ce qui change à l'écran

- **Soleil** : il se lève à l'est, culmine au sud, se couche à l'ouest. Ses ombres suivent et sa lumière chauffe quand il est bas. Vu de dessus, il ne descend pas sous 30° pour que les ombres restent lisibles.
- **Ciel (vue subjective)** : disque et halo du soleil, lune, étoiles, nuages qui dérivent et s'éclairent du côté de la lumière.
- **Météo** : chacun des dix temps a sa couverture, sa noirceur, sa teinte d'air, sa portée de brume, son vent et son humidité. Le passage d'un temps à l'autre est progressif.
- **Sol mouillé** : il fonce sous la pluie ; en vue subjective, ses creux renvoient l'air aux angles rasants.
- **Éclair** : le ciel et les ombres s'éclairent, selon le réglage « flashs » du jeu, et jamais si les mouvements réduits sont demandés.

## Où c'est

- Réglages : `app/game/data/islesDaylightV1.json`. Calcul pur : `app/game/isles/islesDaylightV1.ts`.
- Application : `applyDaylight` dans `islesSceneV1.ts` ; ciel et sol dans `islesFpsSurfaceV1.ts`.
- `IslesModeV1.tsx` fournit `daylight` à la vue. Sans lui, la vue garde sa lumière d'origine.

Rendu seulement : aucune règle de vue, de bruit, de camouflage ou de déplacement ne lit ces valeurs. Les visions du biomasque, les souterrains et la plongée gardent leur propre lumière. Aucun objet n'est ajouté à la scène.

## Vérifications

- `tests/isles-daylight-v1.test.mjs` et `tests/isles-first-person-scene-v1.test.mjs`.
- `node scripts/qa-isles-rendu-20261222.mjs` : le vrai mode, heure et temps posés par les crochets de recette. `QA_AVANT=1` donne l'image d'avant. Captures : `production/qa/evidence/isles-rendu-20261222/`.

## Limites

- Dessin logiciel dans le conteneur : aucune mesure sur une vraie carte graphique.
- Pas d'illumination globale : l'ambiance varie, la lumière ne rebondit pas.
- La brume de la vue subjective raccourcit la vue du joueur par mauvais temps, pas celle des PNJ : leur perception suit ses propres règles de météo.
- Vues de dessus, la pluie et la neige restent un calque à l’écran ; en vue subjective, voir ISLES-RENDU-B.
