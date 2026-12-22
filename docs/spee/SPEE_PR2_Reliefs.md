# SPEE PR2 : reliefs mesurés et images des astres

Suite de la PR1 (#427), reprise de `codex/spee-15-horizons` (`e4177e69`). SPEE reste derrière le drapeau `NEXT_PUBLIC_YAUTJA_SPEE`, éteint par défaut.

| Contenu | Détail |
| --- | --- |
| Reliefs mesurés | Lune, Mars, Mercure, Vénus, Cérès et Encelade : `app/game/spee/data/*DEM.json`. `bodyDEM.ts` remplace le relief neutre de la PR1. |
| Images | `public/game/spee/earth/` et `public/game/spee/solar/` : fonds et textures des astres, avec leurs manifestes. |
| Tests | Sept fichiers propres aux reliefs et aux images entrent. Neuf tests que la PR1 avait assouplis pour tolérer une image absente retrouvent leur version stricte. |
| Outils | Scripts de préparation des données et recettes `qa-spee-*`, bilans de livraison des chapitres 13 à 15. |

## Hors de cette PR

- `earthRegister.json` : la relecture lore des sites terrestres attend une décision de l'utilisateur.
- Hunter Speeder et sa sauvegarde : PR3.
