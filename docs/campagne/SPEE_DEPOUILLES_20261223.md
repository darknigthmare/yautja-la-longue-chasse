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

## La corde

Deuxième demande du même jour : « le posage de dépouille sur corde doit être fait pas dans le vide mais avec de la
physique cohérente et des endroits de dépôt pour la corde ».

- **Une vraie prise.** `exoAnchors.ts` lit la forme dessinée des grands arbres et des repères de roche. Une prise est le dessous
  d'une branche ou d'une voûte, entre 2,95 et 14 m, à plus de 0,85 m du tronc, sans rien dessous. Sans prise, le geste est
  refusé : « Aucune prise pour la corde ».
- **Aller à la prise.** Le corps sur l'épaule, une flèche donne le lieu et la distance de la plus proche ; un anneau d'ambre
  montre la branche et le sol dessous.
- **La physique** (`exoRope.ts`). Huit segments, 120 pas par seconde, gravité du monde, vent, sol et passage du chasseur. Le corps
  monte, se balance, tourne, puis s'immobilise. La touche relâchée, il retombe.
- **L'attache** (`ExoRopeView.ts`). La corde est lancée par-dessus la branche, puis nouée au tronc ou à un piquet.

## Les gestes joués

« Faire en plus des mini-jeux l'animation visuelle, pour que ce soit plus en jeu que du texte. »

- Chaque rite a son mouvement (`ExoRiteHands.ts`) : à genoux, lames sorties ou mains nues, à la bonne place du corps. La pièce arrachée
  est dans la main. L'interface s'efface et la caméra passe de l'autre côté du corps.
- Écorcher ouvre la peau du cou à la queue, sur le muscle.
- À l'atelier (`ExoBenchView.ts`), le chasseur travaille la pièce sur la pierre. Chaque signe réussi enlève une bande de sang et de terre,
  ou pose une ligature. Une erreur fait déraper l'outil. Achevée, la pièce est levée à deux mains.

## Règles

- Aucun de ces gestes ne donne d'honneur : seul le crâne en vaut.
- Une proie sans valeur ne se découpe pas ; sa trace peut être effacée.
- Un dominant est trop lourd pour être suspendu.
- Une blessure, un pas de côté ou la touche relâchée fait perdre le geste.
- Un corps porté empêche de courir. Il tombe au premier coup donné ou reçu.
- Le dépeceur divise les durées par deux.
- Registre séparé `spee.exo.rites`. Illisible, il est conservé et jamais écrasé.

## Fichiers

`data/exoRites.json`, `exoRites.ts` (règles), `exoRitesSession.ts`, `RitesHud.tsx`, `ExoRitesView.ts` (pièces, signe),
`exoAnchors.ts`, `exoRope.ts`, `ExoRopeView.ts` (corde), `yautjaReach.ts`, `ExoRiteHands.ts`, `ExoBenchView.ts` (gestes),
`exoHunt.ts` et `data/exoHuntTuning.json` (enchaînement, coup de grâce, corps découverts).

## Interprétation

La suspension par les pieds, à une branche et avec une corde, vient du film de 1987 ; la colonne levée et le corps écorché appartiennent aussi
aux films. Interprétés : les mouvements des mains, l'établi et ses outils, le signe au sol, la forme des pièces et leur place sur l'armure. Dans la version 2D, étudier donne
une piste ; ici, un avantage contre l'espèce.

## Vérifications et limites

- `tests/spee-exo-rites.test.mjs`, treize tests (dont prises, corde et gestes). Recettes `depouille`, `atelier` et `lames`.
- Sur 82 espèces de grands arbres, 45 offrent une prise. Chaque monde essayé en a au moins une.
- Pas de son propre à la corde.
- Équilibre calculé, jamais joué à la main sur une longue partie.
- Les corps des proies humaines des réserves ne sont pas concernés.
