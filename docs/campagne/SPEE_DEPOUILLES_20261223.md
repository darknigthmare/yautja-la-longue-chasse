# SPEE : dépouilles, trophées travaillés et lames enchaînées

Story : `SPEE-DEPOUILLES-V28`. Demande du 23 décembre 2026 : porter dans SPEE les systèmes de jeu de la version 2D.
Premier lot sur quatorze.

## Repris de la version 2D

| Système 2D | Dans SPEE |
|---|---|
| Rites de la dépouille (`huntRites`) | Près d'un corps, P choisit le geste, E maintenu l'accomplit : marquer, croc, griffe, corne, écorcher, peau, os, colonne, suspendre, porter le corps, effacer. Mêmes durées. |
| Découverte des corps | Une harde fuit un corps exposé. Un prédateur vient le lire, sept secondes. La peur monte, puis retombe. |
| Atelier des trophées (`trophyWorkshop`) | Même mini-jeu, mêmes fenêtres de temps, au mur du hangar et dans la salle des trophées. |
| Trophées portés (`wornTrophyHuntV1`) | Trois au plus, visibles sur le chasseur. Les bêtes rompent plus tôt, jusqu'au plafond de 24 %. |
| Étude et échange | Une pièce étudiée apprend le point faible de l'espèce (+10 % de dégâts). Une pièce offerte rend du métal et du cristal. |
| Lames en trois temps | Trois coups enchaînés, dégâts × 1, 1,08 et 1,4. Une touche un peu tôt est gardée. |
| Coup de grâce | F sur une bête digne sous 20 % de vie, à 2,2 m : elle est tenue, puis achevée. |

## Règles

- Aucun de ces gestes ne donne d'honneur : seul le crâne en vaut.
- Une proie sans valeur ne se découpe pas ; sa trace peut être effacée.
- Un dominant est trop lourd pour être suspendu.
- Une blessure, un pas de côté ou la touche relâchée fait perdre le geste.
- Un corps porté empêche de courir. Il tombe au premier coup donné ou reçu.
- Le dépeceur divise les durées par deux.
- Registre séparé `spee.exo.rites`. Illisible, il est conservé et jamais écrasé.

## Fichiers

`data/exoRites.json`, `exoRites.ts` (règles), `exoRitesSession.ts`, `RitesHud.tsx`, `ExoRitesView.ts` (pièces, mât, signe),
`exoHunt.ts` et `data/exoHuntTuning.json` (enchaînement, coup de grâce, corps découverts).

## Interprétation

Le mât de suspension, le signe au sol, la forme des pièces et leur place sur l'armure. Dans la version 2D, étudier donne
une piste ; ici, un avantage contre l'espèce.

## Vérifications et limites

- `tests/spee-exo-rites.test.mjs`, neuf tests. Recettes `depouille` et `atelier`.
- Équilibre calculé, jamais joué à la main sur une longue partie.
- Les corps des proies humaines des réserves ne sont pas concernés.
