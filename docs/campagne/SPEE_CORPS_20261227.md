# SPEE : machines des proies et blocs aux arêtes usées

Story: SPEE-CORPS-V1. Suite de la demande du 26 décembre 2026 sur la beauté des modèles.

## Ce qui change

- **Tous les blocs sculptés** (ville haute, arène, terres de largage, réserves, repères, peuples) ont des arêtes arrondies qui prennent la lumière. Les 24 points restent ; seuls des triangles s'ajoutent. De loin, le bloc simple revient.
- **Six machines refaites**, aux mêmes mesures que leur volume de collision :

| Ouvrage | Pièces |
|---|---|
| Conteneur | Tôles pliées, coins de levage, portes à quatre barres et poignées, passages de fourches, bande jaune, plaque peinte. |
| Sonde (relais) | Bouclier brûlé, plaques boulonnées dont une arrachée, œil dans son boîtier, tuyères, antenne brisée, ailes solaires au sol. |
| Balise | Trépied, tambour à ailettes, lanterne à anneaux sous sa cage, panneaux solaires, antenne. |
| Conduite | Brides boulonnées, isolant cerclé, une section nue, berceaux, vannes à volant, cadran, évent. |
| Foreuse | Deux chenilles à patins et galets, cabine vitrée, grilles, échappements, flèche à vérins, vis hélicoïdale. |
| Cargo des glaces | Bordé en plaques, hublots encadrés, tuyères, passerelle, coque ouverte sur ses membrures. |

- **Palissades** : chaque pieu a ses propres veines ; un lierre sur tiges remplace les grands losanges verts.

## Contrôles

- Nouvelle planche : `node scripts/qa-spee-lineages.mjs work [premier] [nombre] [colonnes]`, un exemplaire de chaque ouvrage par monde.
- Sens des 88 triangles de deux blocs vérifié (droit, tourné, évasé).
- Suite SPEE complète. Trois tests de navigateur ont planté pendant une capture lancée en même temps ; relancés seuls, ils passent.
- Vue en jeu sur Khar-Duun. Iskhel n'a été vu qu'au banc : la capture a dépassé le temps.

Preuves : `production/qa/evidence/spee-corps-20261227/`.

## Interprétation et écarts restants

- Aucun modèle connu dans les films pour ces machines : formes tirées d'engins réels courants, sans marque.
- Coût : une foreuse passe de 6 500 à 38 000 triangles de près, une conduite de 4 600 à 41 000. Pas de mesure sur une vraie carte graphique.
- La foreuse est désormais debout ; l'ancienne se voulait renversée.

## Suite : pierres, idoles et ossements (SPEE-CORPS-V2)

- **Pierres détachées** : `Morph.rock` coupe une boule par treize plans. Elles ont de vraies faces ; la même graine redonne la même pierre.
- **Pierre ancienne** : taches et mousse sans direction, à la place des rayures en spirale qui cachaient le visage des idoles.
- **Idole tombée** : la vraie tête sculptée, brisée au cou, couronne dans le sol.
- **Ossements** : cage thoracique sur sa colonne et crâne de bête avec orbites, dents, mâchoire et cornes. Animal inventé.
- **Obsidienne et glace** : pointes droites de cristal ; la neige de la banquise forme des plaques et non des pastilles.

Preuve : `pierres.webp`. Suite SPEE complète sans échec. Les volumes de collision n'ont pas changé.
