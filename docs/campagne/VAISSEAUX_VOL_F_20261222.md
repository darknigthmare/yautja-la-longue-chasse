# Vaisseaux — caractéristiques de vol (PR F)

Story : COQUES-F. Le hangar affichait déjà les écarts de chaque coque ; le vol manuel de SPEE les applique.

| Coque | Poussée ressentie | Appuis latéraux | Virage | Résistance de l'air | Tenue au sol |
|---|---|---|---|---|---|
| 1987 | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 |
| Wolf | 1,20 | 1,15 | 1,20 | 1,13 | 0,92 |
| Feral | 0,81 | 1,13 | 1,04 | 1,08 | 1,20 |
| Kwei | 1,02 | 0,93 | 0,86 | 0,92 | 1,10 |

Poussée, appuis et résistance sont divisés par la masse, puis bornés à ±20 %. Source : `app/game/data/flagshipHullsV1.json`, fonction `handling` de `planetFlight.ts`.

Ne changent pas : plafonds de vitesse, freinage, atterrissage, trajets guidés, marche, sauvegardes. La coque de 1987 vole au bit près comme avant.

Limite : seul le vol dans l'atmosphère terrestre est concerné. Vol spatial et autres mondes gardent le vol commun.
