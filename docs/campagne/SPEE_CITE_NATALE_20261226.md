# SPEE : la première cité, monde natal en monde ouvert (26/12/2026)

Story SPEE-CARRIERE-V39. Demandes : « Transformer la ville haute du monde natal en monde ouvert 3D » (point 4 de « Fait de 1 a 5 »)
et « doit totalement être repenser en monde ouvert en 3d ».

## Un pays, pas une suite d'écrans

On descend depuis le conseil de la grande salle (« Descendre à la cité natale »). La navette laisse le chasseur aux quais, à pied.
La cité tient dans un cercle de 660 m sur sa propre planète. On y marche sans chargement : bas quartiers, terrasse à +12 m, plateau du trône à +24,8 m,
sous-cité à −14 m, gouffre à −44 m où la roche coule.

| Élément | Observé sur les références | Reproduit |
|---|---|---|
| Grande pyramide à gradins minces, seule au-dessus de la ville | film de 2007 | neuf gradins, escalier praticable, feu au sommet |
| Mer de blocs bas, sombres et plats, peu de lumières ambrées | film de 2007 | 598 maisons de six formes, fentes ambrées |
| Dalles lourdes en surplomb sur blocs empilés, au bord d'un gouffre de lave | film de 2007 | `block`, `rim`, rivière fondue |
| Éclaireurs en l'air au-dessus des toits | film de 2007 | trois vaisseaux en ronde, trois à quai |
| Trois bustes casqués colossaux, faisceaux orange verticaux | affiche de 2007 | `bust`, quatre faisceaux |
| Trois soleils en triangle | film de 2025 | trois étoiles égales, à 7,7° l'une de l'autre, à toute date |
| Lames de roche penchées | film de 2025 | `tilt` |
| Deux jambes d'une statue géante brisée | film de 2025 | `leg` |
| Longue maison basse sous un toit d'épines courbes sur poteaux | film de 2025 | vieux foyer (`homestead`) |
| Basalte, arêtes de bronze, bannières rouges, salle aux deux défenses, forge à cheminée | planches 2D du projet, `public/game/homeworld/city-v1` | façades des quinze lieux |

Sources : [monde natal](https://www.avpcentral.com/yautja-prime-predator-homeworld), [architecture et statues](https://www.avpcentral.com/yautja-architecture-predator-structures-and-statues),
[planète](https://www.avpcentral.com/yautja-prime), [lieux du film de 2025](https://www.avpcentral.com/predator-badlands-locations), bible du projet `docs/campagne/culture-yautja/`.
Aucune image consultée n'est ajoutée au dépôt.

Les statues ne sont pas des formes approchées : ce sont les corps mêmes des chasseurs du jeu, figés dans la pierre.

**Interprétation, à déclarer comme telle** : réunir le film de 2007 et celui de 2025 dans un même paysage ; le plan des rues, leurs noms et les cotes ;
la taille et l'écart exact des soleils ; la place de chaque service ; les paroles des habitants ; les rues dallées ; l'arrivée toujours à l'aube, quand les trois soleils se lèvent ensemble dans la brume orange.

## Ce qui vient de la 2D

- Les lieux et services de la ville haute et basse (`homeworld/city-v1`) : quais, marche, forges, esplanade, dojo, maison des soins, mémoire, fosse, bastion, temple, trône, sous-cité, remparts, vieux foyer.
- Les 98 habitants, avec leur métier et leur quartier. Chacun suit son trajet : sa place ne dépend que de l'heure du monde.

## Règles

- Personne n'est une cible. Aucun combat, aucun honneur gagné ou perdu dans la cité.
- `E` ouvre la porte du lieu, ou parle à la personne la plus proche (devant une porte, seulement si on la touche) : soins, forge (page de la forge), armes (page des armes), registre, aîné, trône, fosse, retour au vaisseau.
- La forge de la cité accepte les mêmes améliorations que celle du vaisseau.
- Le ciel reste calme : ni catastrophe, ni pluie de météores, ni faune sauvage. On n'y fore pas.
- Rien n'est sauvegardé en plus : la cité se reconstruit à l'identique.

## Limites connues

- Les bâtiments n'ont pas d'intérieur ; les services s'ouvrent devant leur porte.
- Les corps complets sont réservés aux neuf habitants les plus proches ; plus loin, cinq silhouettes allégées les remplacent.
- La fabrication des corps et des statues se fait par étapes pendant les premières secondes, ce qui peut provoquer de brefs à-coups.
- Rendu contrôlé en rendu logiciel seulement : aucune mesure sur une vraie carte graphique, aucun son écouté.

## Preuves

Vues retenues : `production/qa/evidence/spee-cite-natale-20261226/`. Recette : `scripts/qa-spee-exo-hunt.mjs`, scène `cite`. Tests : `tests/spee-exo-home.test.mjs`.
