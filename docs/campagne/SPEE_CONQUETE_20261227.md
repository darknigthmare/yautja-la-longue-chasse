# SPEE · Conseil de guerre et batailles en monde ouvert

Système 2D porté : « Guerre de clan » (P44). Règles de campagne inchangées : `app/game/systems/clanWarConquestV1.ts`.

## Déroulé

1. La porte « Conseil de guerre » du vaisseau ouvre le globe du monde disputé : relief réel, régions teintées, points de mission.
2. Un point choisi dépose le chasseur sur la vraie planète, à la latitude et à la longitude du point.
3. La bataille se joue dans le monde ouvert, avec les armes et les règles de la chasse.
4. Victoire, repli ou défaite sont rendus à la campagne 2D ; la région change de main selon ses règles.

Batailles : raid, front, assaut, escorte, évacuation, canyon, infiltration, duel, chasse. Le siège garde son propre terrain, derrière les murs.

## Sources

- Clans, régions, points, seuils : données de `clanWarConquestV1`.
- Sceaux : textes `sigil` des onze clans, dessinés dans `warSigils.ts`.
- Ouvrages : planches `public/game/clan-war/v235/terrain/` et `v243/`.

## Interprétation

Plans et mesures des lieux, positions, vitesses, santés, nombre d'alliés (trois à l'assaut et au front, deux au raid, à l'escorte, à l'évacuation et au canyon), renforts limités à six éveillés, bannière du joueur à trois griffures, planète tirée parmi les terres préférées du clan. La guerre ne donne ni ne retire d'honneur. Une chute est une défaite sans mort. À plus de 330 m du lieu, c'est un repli.

## Limites

- Une bataille interrompue par un rechargement n'est pas reprise ; son point reste ouvert.
- Équilibrage simulé, jamais joué à la main de bout en bout.

## Contrôles

- `tests/spee-exo-war.test.mjs`.
- `SPEE_QA_GUERRE=gardiens-du-confinement/8 node scripts/qa-spee-exo-hunt.mjs conquete`.
- Captures : `production/qa/evidence/spee-conquete-20261227/`.
