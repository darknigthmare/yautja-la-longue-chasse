# SPEE : course dans les arbres

Story : SPEE-PREDKOUR-V31. Demande du 23 décembre : « Predkour » et bonds.

## Commandes

| Situation | Touche | Effet |
|---|---|---|
| Au sol, face à un arbre à moins de 3,6 m | `N` | Monter |
| Sur une branche | Avancer | Courir vers la branche suivante, sans s'arrêter tant que la touche est tenue |
| Sur une branche | `Maj` + avancer | Même course, plus rapide |
| Sur une branche | `N` | Bondir au-dessus ; le corps peut reprendre une branche en retombant |
| Sur une branche | Reculer | Descendre le long du tronc, ou sauter en arrière du bord d'un chapeau |
| Sur une branche | Lames | Se laisser tomber sur ce qui est dessous |

Le masque trace en rouge les quatre prochains appuis. Visage nu, la route disparaît mais la course reste possible.
Un coup d'au moins 27 jette le chasseur en bas. Monter coûte 8 de souffle, chaque bond 4.

## Où l'on court

Les appuis sont lus sur la forme même des arbres affichés : bois presque plat, place pour un corps au-dessus, entre 3,6 et 15 m du sol. Aucun appui n'est posé dans le vide.
Un bond va de 2,4 à 21 m, monte de 5 m au plus et descend de 9 m au plus.
Mesure sur tous les mondes de chasse : 22 à 63 appuis à portée de vue dans les marais, 47 à 72 dans les forêts de champignons, presque aucun dans les déserts et les terres volcaniques.
En partant du meilleur côté, une course compte en moyenne 1,2 à 6,2 bonds dans les marais selon le monde, 2,1 à 5,2 dans les forêts de champignons.

## Image

Les feuilles et le bois placés entre l'œil et le chasseur s'ouvrent en trame, et restent en cadre sur les bords. Le corps grimpe mains sur l'écorce, s'accroupit sur la branche, alterne la jambe d'appel.
La lecture d'un arbre nouveau prend 14 ms au pire et moins de 1 ms en général, une forme par image (mesure Node, sans carte graphique).

## Fichiers

Règles : `exoCanopy.ts`, `data/exoCanopy.json`, `exoLeapSession.ts`. Appuis : `perchesOf` dans `exoAnchors.ts`, `ExoHabitat.limbs`. Image : `ExoCanopyView.ts`, `ExoLeapView.ts`, `exoLiving.ts`.
Rien n'est enregistré : une partie reprise en pleine course repart du sol.

## Sources

- https://playstation.com/en-hr/editorial/7-ways-predator-hunting-grounds-isnt-your-typical-team-shooter : parcours des cimes à grande vitesse.
- https://www.supercheats.com/pc/predatorhuntinggrounds.htm : ligne rouge des chemins possibles.
- https://steamdb.info/patchnotes/13436553 : arbres d'entrée mis en évidence.
- `docs/campagne/culture-yautja/GESTES_ET_VOIX.md` : fluidité féline du chasseur de 2022.

## Interprétation

Les touches, distances, coûts et vitesses ; le nombre d'appuis tracés ; la chute sur un coup lourd ; les chapeaux de champignons pris comme appuis ; le lien entre la route rouge et le masque.

## Vérification

`tests/spee-exo-canopy.test.mjs` ; recette `node scripts/qa-spee-exo-hunt.mjs predkour` (`SPEE_QA_BIOME=jungle` pour un autre monde) ; captures dans `production/qa/evidence/spee-predkour-20261223/`.
Sons synthétisés, non écoutés. Aucune mesure sur carte graphique réelle.
