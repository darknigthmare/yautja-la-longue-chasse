# SPEE · Une identité pour chaque monde (SPEE-MONDES-1222)

Avant ce lot, deux planètes du même biome se ressemblaient : mêmes couleurs, mêmes repères, mêmes plantes.
Chaque monde porte maintenant une **signature**, tirée de sa graine et toujours la même. Deux mondes d'un même
système n'ont jamais la même.

## Ce que change une signature
Les 24 signatures sont dans `app/game/spee/data/exoIdentity.json`. Chacune règle :
- cinq teintes (sol, crêtes, ciel, feuillage, floraison) parmi deux jeux ;
- le relief : sommets, falaises, gorges, aiguilles, cratères ;
- les repères géants, la densité, la taille et la lueur des plantes ;
- les silhouettes de plantes et de bêtes qu'elle préfère ;
- parfois un fleuve, parfois des colosses à l'échelle d'une colline.

| Exemple | Ce qu'on y voit |
| --- | --- |
| Cavernes de cristal | Dômes de roche où l'on entre, tapissés de cristaux |
| Fleuves de lumière | Rivières violettes lumineuses, à traverser à gué |
| Monde des dos-forêts | Colosses paisibles de 50 m qui portent leur forêt |
| Jungle-cathédrale | Canopée géante, arbres aux lanternes, rivière turquoise |
| Roches suspendues | Îles qui flottent, lianes pendantes |
| Ronces géantes, Rivages de nacre, Forêt blanche, Braises bleues… | Voir le fichier de données |

## Varier sans perdre la cohérence
- **Même base, autres branches** : une espèce végétale garde son nom, sa taille et son port, mais ses rameaux, son
  feuillage et ses teintes changent d'un monde à l'autre. Les bêtes changent de robe.
- **Provinces** : un même monde compte plusieurs régions (environ 5 km) aux teintes et à la flore différentes.
- **Rivières** : elles creusent leur lit. On y marche plus lentement, mais l'eau emporte l'odeur et les traces.
  Rien n'y pousse, rien n'y est bâti.
- Depuis l'orbite, le globe montre les couleurs que le sol aura. Le nom de la signature s'affiche dans l'exploration.

## Vérifier
- `tests/spee-identity.test.mjs` : unicité dans un système, déterminisme, greffes, provinces, rivières, repères, tortues-mondes.
- `SPEE_QA_OWN=fleuves:fleuve,cristal:dedans-geode node scripts/qa-spee-exo-hunt.mjs mondes` : une vue par signature.
- Captures : `production/qa/evidence/spee-mondes-20261222/`.

## Limites
- Les rivières ne coulent pas vers un point bas : ce sont des rubans creusés, sans source ni embouchure.
- Une grotte de cristal est un dôme posé sur le sol, pas un réseau souterrain.
- Quinze signatures sur vingt-quatre ont été regardées dans le navigateur ; les autres sont couvertes par les tests.
- Aucune mesure sur une vraie carte graphique.
