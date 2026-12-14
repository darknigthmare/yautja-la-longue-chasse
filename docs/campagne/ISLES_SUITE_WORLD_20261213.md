# The Isles · Suite de la Bible, monde : branchements (13 décembre 2026)

Décisions de l’utilisateur, section D. Modules : `app/game/isles/islesBibleSuiteWorldV1.ts` (budgets, image par image,
points de zone) et `app/game/isles/islesBibleSuiteInteriorsV1.ts` (intérieurs). Test :
`tests/isles-bible-suite-world-v1.test.mjs`. Phase 1 : rien n’est encore branché dans `IslesModeV1.tsx`.

## Règle de fond

La qualité graphique ne change jamais le jeu. Tracés de route (ils forment le sol), paliers des cheminées de Steelwater
(sol, prises du grappin) et lieux souterrains sont identiques à toutes les qualités : deux chasseurs d’une même partie,
ou une sauvegarde changée de machine, voient le même monde. Seuls lampadaires, détail lointain, lumières de nuit, fumée
et feux d’aviation sont soumis au budget. « Basse = coupé » s’applique donc à ces extras visuels.

## 1. Budgets par qualité

| | haute | moyenne | basse | pourquoi |
|---|---|---|---|---|
| lampadaires : un sur n | 1 | 2 | — | la moitié suffit à lire la route de nuit |
| lampadaires : rayon / max | 900 m / 600 | 450 m / 200 | 0 | 900 m = anneau « moyen » ; au-delà ils deviennent les lumières de nuit |
| anneaux de détail gardés | proche, moyen, loin, horizon | proche, moyen, loin | proche | l’anneau « horizon » (3,5 à 14 km) est le plus coûteux en silhouettes |
| repères au-delà du dernier anneau | horizon × 1, 64 max | horizon × 0,6, 24 max | aucun | les plus hauts d’abord (cheminées, phares, tours) |
| lumières de nuit : max / portée | 256 / × 1 | 96 / × 0,6 | 0 | les plus proches d’abord |
| clignotements / faisceaux tournants | oui / oui | oui / non (lueur fixe à 50 %) | — | le faisceau demande un calcul d’angle par lumière |
| cheminées : paliers / fumée / feux rouges | oui / oui / oui | oui / non / oui | non / non / non | la collision des paliers reste à toutes les qualités |
| lumières d’un intérieur | 12 | 6 | 1 | la lumière d’entrée reste : un lieu n’est jamais noir |

Qualité inconnue : moyenne. Un feu clignotant sans clignotement reste allumé (sa phase allumée).
La mesure de performance demandée pour la PR reste à faire en phase 2 (navigateur, trois qualités, nuit à Steelwater).

## 2. Intérieurs

28 fiches : 15 repaires (les 14 de `islesHunterTravelV1.json` + `nihon-poudriere`), 12 souterrains `todo` qui ne sont pas
des repaires, 1 lieu `new` qui n’est pas un repaire (`redmesa-bunker`). Les 6 `todo` qui sont des repaires (9.2, 10.3,
12.1, 13.1, 15.5, 2.1 mine) sont couverts par la fiche du repaire. Il y a 18 `todo` dans le fichier, pas 17.

Chaque fiche : entrée(s) (zone + décalage en mètres), apparition, pièces (rectangles en tuiles, hauteurs en mètres),
objets, lumières (la première éclaire l’entrée), rencontres, missions. Les plans neufs suivent le format du générateur
d’intérieurs : `islesSuiteInteriorPlaceV1` en fait un lieu `interior` prêt pour le registre. Gabarit standard : palier
à 0 m, escalier de 7 tuiles jusqu’à −4 m, salle principale, pièces latérales. Six fiches réutilisent un lieu existant
(`redmesa-underground`, `ember-lava-tubes`, `highland-crypt`, `solana-cistern`, `grayhaven-cellar`, `redmesa-bunker`)
et n’ajoutent que lumières, rencontres et missions.

Règles vérifiées : toute pièce atteignable depuis l’entrée (marche ≤ 1 m, escalier ≤ 1 m par tuile) ; une pièce
`repaire` dans chaque repaire ; dans un repaire, une rencontre n’a lieu qu’avant sa prise (`unclaimed` : faune ou
pillards à chasser pour gagner le lieu) ; aucun enfant ; civils et captifs jamais ciblables. Le jeune Yautja du ring
(Bible 4.6) est un captif à libérer, jamais blessé par le jeu.

À trancher : le repaire de Hollowpine est en 2.1 (Bible, voyage) mais en 2.2 dans `lairs` de `islesLivingWorldV1.json` ;
Redmesa : 1S.6 (voyage) contre 1S.1 (`lairs`) ; `nihon-poudriere` à ajouter à `islesHunterTravelV1.json` ; les
décalages d’entrée sont proposés et doivent être recalés sur les plans des zones.

## 3. Points de zone

| point | rayon | effet | répétable |
|---|---|---|---|
| viewpoint | 12 m | dévoile 1 200 m de carte | non |
| lair | 20 m | repaire trouvé, 400 m dévoilés ; ouvert au vaisseau seulement une fois pris (section A) | non |
| fragment | 6 m | +1 fragment de l’autel, +1 honneur | non |
| cache | 6 m | butin tiré d’une graine fixe par point | non |
| entrance | 10 m | passage noté sur la carte, 150 m dévoilés | non |
| transport | 15 m | destination du vaisseau, 300 m dévoilés | non |
| exchange | 8 m | lieu d’échange ouvert | non |
| prime | 10 m | la proie de la prime est marquée | non |
| sabotage | 10 m | cible de sabotage repérée | non |
| meat | 8 m | +25 % de vie | toutes les 900 s |

L’honneur vient de la chasse : découvrir un lieu n’en rapporte pas, sauf le fragment de l’autel (relique du clan).
