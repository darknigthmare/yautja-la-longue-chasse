# SPEE · Oth-Varr, les terres de largage

Story : SPEE-CARRIERE-V38. Cinquième terre de la réserve, à côté de Vharuun, Avar'Kesh, Khar-Duun et Iskhel.
Un clan qui ne suit pas le code y lâche ses proies du ciel, dans des cages.

## Reproduit d'après le film de 2010

| Élément | Repris de la référence | Où |
|---|---|---|
| Cages | métal bleu-gris rouillé, cadre à deux fenêtres carrées boulonnées, hautes ailettes sur les flancs, rails sur le toit | clairière des cages : au sol ou pendues de travers aux arbres |
| Voiles | toile kaki en longs plis, prise dans une branche ou posée sur une cage | clairière des cages |
| Ciel | un monde immense au-dessus, une géante rayée à gauche, une lune entamée près du soleil | crête des trois mondes |
| Camp | bois mort pâle et tordu, chapelets de vertèbres, peaux côtelées sur des tendons rouges, grand crâne sur un pieu, torches | camp des dépouilles |
| Poteau et captif | bloc carré couvert de volutes en relief, chasseur classique sans masque, bras ramenés en arrière par des liens de cuir | camp des dépouilles |
| Foreuse | masse déchiquetée sur deux chenilles, trois bras au-dessus de la crête, jour qui passe entre les lames, câbles qui pendent | foreuse échouée |

Sources : [la planète-réserve](https://www.avpcentral.com/predator-game-preserve-planet),
[le chasseur entravé](https://www.avpcentral.com/crucified-predator-profile),
[le seigneur de guerre](https://www.avpcentral.com/warlord-predator-grendel-king-profile).
Les images consultées ne sont pas dans le dépôt et les textes du jeu ne citent pas la franchise.

## En jeu

- Pays ouvert de 1,8 km, sept lieux, neuf pistes, trois points de dépose. Les règles de la réserve ne changent pas.
- On passe sous le ventre de la foreuse, entre ses chenilles.
- Devant le poteau, tenir **E** pendant 2,6 s tranche les liens. Relâcher annule. Le captif se redresse, puis désigne les proies encore libres pendant 60 s.
- Le clan descend à une heure où les trois mondes sont levés, sans éclipse et par temps clair au départ. Le temps change ensuite.

## Les autres mondes se voient de jour

Défaut trouvé en vérifiant la crête : de jour, l'air était peint par-dessus les astres. Aucune lune ni planète voisine ne se voyait en plein jour, sur aucun monde.
La capture `lune.webp` de l'arène ne montrait donc pas sa lune ; elle est refaite.

- Les quatre mondes voisins les plus proches percent maintenant l'air du jour. Ils pâlissent vers l'horizon et passent derrière les nuages.
- Les étoiles restent noyées de jour.
- Chaque géante gazeuse porte des bandes tirées de sa propre teinte. Avant, toutes étaient beige et cyan.

## Interprétation

- Le nom, le plan du pays, les distances et la charge des lieux.
- Le film montre le captif se battre après sa libération. Ici, il renseigne le chasseur et reste au camp.
- Les orbites sont réglées pour retrouver la composition du ciel, pas pour décrire un système réel.
- Les proies sont celles de la réserve, pas les personnages du film.
- Derrière un astre de jour, le ciel est un peu assombri pour garder son dessin lisible.

## Vérifications

- `tests/spee-exo-reserve.test.mjs` et `tests/spee-exo-arena.test.mjs` : 23 tests, dont la libération du captif.
- Recette `reserveoth` : descente, lieux, captif libéré, proie prise vivante, compte rendu, retour à la salle, honneur inchangé, aucune erreur de page.
- Captures : `production/qa/evidence/spee-terres-largage-20261226/`.

## Limites

- La géante rayée se tient bas : sur la capture, les nuages en cachent la plus grande partie.
- Les anneaux d'une géante ne percent pas le ciel de jour.
- Écarts restants avec la référence : jungle du film plus sombre et plus dense, camp plus encombré.
- Chasse jamais jouée à la main ; aucune mesure sur une vraie carte graphique.
