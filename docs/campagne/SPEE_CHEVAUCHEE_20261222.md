# SPEE · Chevaucher les colosses

Story : SPEE-CHEVAUCHEE-1222. Suite de [SPEE_COLOSSES](SPEE_COLOSSES_20261222.md) et de l'escalade de [SPEE_RELIEF](SPEE_RELIEF_20261222.md).

## Ce que fait le joueur
1. À portée d'une patte ou d'un flanc, **E · Grimper** (même bouton au tactile et à la manette).
2. Avancer fait monter le long du membre, puis ramper sur le dos. La flèche indique le nœud de la nuque.
3. Le colosse prévient (« Il se débat »), puis se secoue. **Maintenir E** garde la prise ; sans cela, on tombe.
4. Près du nœud de la nuque, les lames l'entament. Rompu, il s'effondre et les lames l'achèvent.
5. **Espace** saute à terre. Un saut voulu amortit la chute.

## Règles (`data/exoTitans.json`, clé `ride`)
| Réglage | Valeur | Rôle |
|---|---|---|
| `drain.climb` / `rest` | 5 / 16 par s | grimper fatigue, s'arrêter sur le dos repose |
| `drain.braced` / `shaken` | 24 / 96 par s | secousse agrippé ou non |
| `restTicks` | 210 | calme entre deux secousses, à 40 ticks par seconde |
| `masterHp` | 96 | solidité du nœud de la nuque |
| `harm` | 6 m francs, 24 m en saut, 1,5 par m, 45 au plus | chute |

- Le dos est mesuré une fois sur le corps réellement dessiné, sans ses arbres ni ses cristaux. Seule la plus grande surface d'un seul tenant compte.
- Un colosse doux porte son cavalier sans s'en soucier tant qu'on ne le frappe pas.
- En haut, ni les bêtes ni les plantes du sol n'atteignent le chasseur ; forage, tir et camp sont suspendus.
- Rien n'est enregistré de la prise : une partie rechargée reprend au sol, au même endroit.
- Aucun honneur : il ne vient que des trophées.

## Preuves
- `tests/spee-titan-ride.test.mjs` : les plans terrestres ont tous une prise, un dos et une nuque atteignables ; prise sans saut ; secousse, chute, mise à terre et mise à mort.
- Scènes `monture` (montée complète jusqu'à l'effondrement) et `monturetactile` de `scripts/qa-spee-exo-hunt.mjs`. Captures dans `production/qa/evidence/spee-chevauchee-20261222/`.

## Limites
- Les cloches et voilures célestes ne se chevauchent pas.
- Le chasseur traverse les arbres et cristaux portés par le dos.
- Vu dans le navigateur sur le seul bélier ; les autres plans sont prouvés par les règles.
