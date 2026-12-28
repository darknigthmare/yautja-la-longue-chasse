# SPEE — La pyramide des épreuves

Au nord-ouest de la Fosse, la pyramide où les jeunes chasseurs passaient leur épreuve. On gravit l'escalier jusqu'au
sommet, ou on entre par le porche de la base : onze salles à traverser, et des murs que commande le sarcophage.
Rien n'y donne ni ne retire d'honneur.

## Références regardées

Six images fixes du film de 2004 (non ajoutées au dépôt) et ces pages :
[critique et images](https://moriareviews.com/sciencefiction/avp-alien-vs-predator-2004.htm),
[créatures du film](https://monsterlegacy.net/2015/08/18/starbeast-alien-vs-predator/),
[résumé](https://en.wikipedia.org/wiki/Alien_vs._Predator_(film)),
[du scénario à l'écran](https://www.avpgalaxy.net/avp-movies/avp-movie/from-script-to-screen/),
[anecdotes](https://www.avpgalaxy.net/avp-movies/avp-movie/trivia/),
[murs toutes les dix minutes](https://tvtropes.org/pmwiki/pmwiki.php/Film/AlienVsPredator2004).
Bible du projet : `culture-yautja/EPREUVE_DE_BOUVETOYA.md`, `culture-yautja/FILMS_ET_SCENES.md`.

| Vu dans le film | Fait ici |
|---|---|
| Bas de pyramide en pente lisse, blocs visibles, neuf gradins étroits, sommet plat | `outside` dans `pyramidBodies.ts` |
| Un seul escalier dans l'axe, bordé, pan large à la base | escalier qu'on gravit à pied |
| Vasques de feu | quatre feux au sommet |
| Gardiens en colonne, coiffe à bandes, lance à deux pointes en travers, contre-jour orange et bleu, chaînes | `guardian`, lampes de `PyramidView.ts` |
| Sceau au sol en anneaux de glyphes | `seal` |
| Salle des sacrifiés : lumière bleue du dessus, dalles en cercle, torses ouverts, œufs à quatre lobes | `offerings`, `offered`, `eggBody` |
| Sarcophage et ses trois canons d'épaule | `sarcophagus`, modèle `temple-caster` déjà fait |
| Murs qui se déplacent et referment les couloirs | trois dalles, `Pyramid`, `stepPyramid` |
| La reine enchaînée, crête rejetée en arrière, barres à pointe rouge | `motherBody`, `irons` |

## Ce qui marche

- Le sceau du sarcophage (E, ou le bouton) lance les murs ; le presser de nouveau les calme et les relève.
- Il reste toujours un passage ouvert. Une dalle attend tant que quelqu'un est dessous.
- Sous le toit, les tempêtes n'entrent pas et rien ne pousse.

## Interprétation, à garder en tête

- La place : le monde de la Fosse, parce que la chasse sur Terre est hors du jeu.
- Le plan, l'ordre des salles, toutes les dimensions (112 m de côté, 38 m de haut).
- Quarante-cinq secondes entre deux mouvements, contre dix minutes dans le film ; 3,2 s de course.
- Les murs dorment tant que le sceau n'est pas pressé.
- Les noms et les textes des salles, la couleur exacte des lumières, les sons.

## Limites

- La Mère dort et ne bouge pas ; les œufs restent fermés aux visiteurs ; aucun ennemi à l'intérieur.
- Les trois canons restent dans le coffre.
- Les gradins de part et d'autre de l'escalier ne se gravissent pas.
- Sons non écoutés ; coût d'image non mesuré sur une vraie carte graphique.

## Preuves

`production/qa/evidence/spee-pyramide-20261227/` ; essais dans `tests/spee-exo-arena.test.mjs`
(sol, escalier, accès à chaque salle, issue toujours ouverte, dalle qui attend, sceau).
Recette : `node scripts/qa-spee-exo-hunt.mjs pyramide`.

Sous un toit, la vue recule seulement jusqu'au premier mur (`roofView.ts`) : elle ne passe plus derrière la pierre.
Les contreforts des salles arrêtent aussi le marcheur.
