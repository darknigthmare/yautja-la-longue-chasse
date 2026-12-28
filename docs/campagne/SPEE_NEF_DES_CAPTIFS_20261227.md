# SPEE — La Nef des captifs

À l'ouest de la Fosse, une salle où les clans gardent, endormis, ceux qui ont déjà tué un chasseur.
On y marche librement ; rien n'y donne ni ne retire d'honneur.

## Références regardées

Images fixes du film d'animation de 2025 (non ajoutées au dépôt) et trois pages de lecture :
[enlèvements d'humains](https://www.avpcentral.com/predators-kidnapping-humans-guide),
[seigneur de guerre](https://www.avpcentral.com/warlord-predator-grendel-king-profile),
[vaisseaux](https://www.avpcentral.com/predator-spaceships).

| Vu dans le film | Fait ici |
|---|---|
| Caisson vert-gris, fenêtre à pans coupés cerclée de cuivre, nervures en pointe | `pod` dans `captiveBodies.ts` |
| Tubes de lumière pâle de chaque côté du dormeur, givre par plaques | tubes, paroi givrée, vitre en transparence (`CaptiveHallView.ts`) |
| Caissons empilés très haut, tours en gradins derrière | 8 blocs de 16 caissons, 10 tours |
| Fenêtre très large, créature sombre à longs membres, tête hérissée | `vault`, `captiveBeast` |
| Deux gardes au casque en crâne à crête, épaulières rondes polies | `guardGear` |
| Caisson couché sur ses rails | `coffin` |
| Chambre de réveil sombre, relief en circuits, traits rouges inclinés, porte rouge en arche, garde à la lance, caisson ouvert flottant | `panel`, `cradle` |
| Collier fin, point rouge à la gorge | `collar`, posé sur le bord du caisson ouvert |

## Interprétation, à garder en tête

- La place près de la Fosse, le plan, toutes les dimensions, le nombre de caissons.
- Les quatre captifs nommés (Halvard Skene, Mirela Dunn, Josué Amari, Teru Hamasaki) et leurs textes : personnages originaux.
- La bête : membres fourchus, mâchoire et yeux précisés par nous, le film la montre peu.
- Le dallage et ses deux rails de lumière.

## En jeu

- Lieu « Nef des captifs », relié au point de dépose par la « Voie des captifs ».
- Un toit (`ReserveCountry.roof`) coupe le vent, la tempête et la lumière du ciel ; il compte comme abri.
- À moins de 3,4 m d'un captif (7 m pour la bête), le panneau de la Fosse donne son nom et son histoire.

## Vérifié, et pas encore

- Test : sol plat, allée libre, toit, un vrai corps par caisson laissé vide, textes sans nom de franchise (`tests/spee-exo-arena.test.mjs`).
- Photos : `production/qa/evidence/spee-nef-captifs-20261227/`, recette `qa-spee-exo-hunt.mjs captifs`.
- Pas fait : réveiller un captif pour l'affronter dans le cercle ; bruit propre à la salle ; mesure sur vraie carte graphique.
