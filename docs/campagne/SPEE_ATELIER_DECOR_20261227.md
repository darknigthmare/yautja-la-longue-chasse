# SPEE : l'établi des trophées, refait (27/12/2026)

Story : `SPEE-ATELIER-V28`. Même demande que `SPEE_SIEGE_DECOR_20261227.md` : ne plus avoir l'air d'un jeu de cubes.
Code : `app/game/spee/benchWorks.ts` (objets), `ExoBenchView.ts` (scène, geste inchangé).

| Élément | Avant | Maintenant |
|---|---|---|
| Plateau | un bloc lisse | trois madriers de métal sombre, cadre de bronze riveté, pieds en défenses |
| Dalle | octogone uni | pierre taillée, rigole, taches anciennes, traits de lame |
| Fioles | quatre cylindres de couleur | verre épais, liquide à mi-hauteur, pièce conservée, collier griffu, bouchon |
| Outils | cylindres | racloir, poinçon et marteau sculptés, manche ligaturé, posés sur une trousse de cuir |
| Fond | mur nu, une barre orange | côtes de coque, fentes ambrées, crânes de bêtes sur plaques |

Le mini-jeu, ses touches, ses délais et ses résultats ne changent pas.

**Référence** : le mur de crânes et les parois nervurées du vaisseau suivent la salle des trophées du film de 1990, déjà décrite dans
`SPEE_SALLES_CLAN_20261223.md`. **Interprétation** : aucun film ne montre un établi de nettoyage de près ; fioles, dalle, trousse et
outils sont inventés dans la même langue. Aucun crâne du mur n'est celui d'une personne.

Limites : contrôlé en rendu logiciel, environ 0,35 million de triangles avec les ombres ; aucune carte graphique réelle mesurée.
Preuves : `production/qa/evidence/spee-atelier-20261227/`. Recette : scène `atelier`.
