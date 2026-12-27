# SPEE : le lieu du siège, refait (27/12/2026)

Story : `SPEE-SIEGE-V27`. Demande : « que tous les modèles […] soient ultra beaux. Parce que là on dirait des modèles Roblox ».
Code : `app/game/spee/warWorks.ts` (enceinte, donjon, camp, débris), `WarField.ts` (sol, crêtes, semis, matières).

## Ce qui n'allait pas

L'enceinte rivale était un château fort européen : tours rondes, créneaux, blocs lisses. Rien n'y disait un clan yautja.
Le sol était lisse, les collines molles, les tentes des cônes.

## Ce qui change

| Lieu | Avant | Maintenant |
|---|---|---|
| Enceinte | mur droit à merlons | trois assises en retrait, dalles en surplomb, lames de pierre, dents de bronze, fentes ambrées, trophées |
| Portes | trou carré entre deux tours | deux défenses croisées sous le crâne d'une grande bête, linteau d'une seule pierre |
| Tours | cylindres à huit pans | fût taluté, balcon de bronze, dalle inclinée, cornes |
| Donjon | blocs empilés | trois étages en retrait, bouche de temple, défenses sur la façade |
| Camp | cônes pliés | peaux tendues sur huit grandes côtes, sas, râteliers ligaturés, foyer de pierres et de braises |
| Sol | bruit lisse | terre craquelée, cailloux, crêtes brisées, affleurements de dalles |
| Débris | icosaèdres, planches | pierres taillées, lances brisées, boucliers fendus, ossements, chevaux de frise |

Le jeu ne change pas : secteurs, épaisseurs, portes, collisions, tireurs et brasier gardent leurs mesures (`warSiege.json`).

## Références

Aucun siège de clan n'existe dans les films. L'enceinte reprend donc la langue bâtie de la cité natale du projet, elle-même tirée des
films de 2007 et de 2025 (sources dans `SPEE_CITE_NATALE_20261226.md`) : gradins minces, dalles lourdes en surplomb, lumières ambrées
rares, épines et défenses. Les couleurs restent celles du siège 2D.

**Interprétation** : le plan de l'enceinte, la forme des tours, les crânes au-dessus des portes, l'allure du camp et des débris.

## Défauts anciens corrigés

- Les teintes des morceaux de porte étaient mélangées : le tri des morceaux ne triait pas leurs couleurs.
- Une barre claire flottait au-dessus des flammes : bord du plan visible.

## Coût et limites

- Au camp, environ 1,2 million de triangles par image, ombres comprises, contre 0,17 avant. Mesuré sur un rendu logiciel ;
  aucune carte graphique réelle n'a été mesurée.
- Aucun assaut complet n'a été joué à la main ; la recette couvre l'entrée, les ordres, le balayage et la retraite.

## Preuves

`production/qa/evidence/spee-siege-20261227/` : avant et après, camp, vue en jeu. Recette : `scripts/qa-spee-exo-hunt.mjs`, scène `siege`.
