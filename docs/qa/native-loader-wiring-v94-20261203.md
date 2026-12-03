# Câblage du chargeur Homeworld V94 — 3 décembre 2026

Le run ciblé `47087855501`, job `144190978040`, sur la source C2 `d241fdea80dbc7bc92bf90fadd15693235d4221a` produit 93 réussites et un échec parmi 94 tests. L’unique test en échec est `tests/audit-wiring-v94.test.mjs:20`.

Le test est identique à main `843c3e21` (blob `6d852b4bd6e0bf365cde2ba50b589a9c5fa42b38`). Ses deux expressions attendent encore `resources(youth,additionalSources)`. Le hook intégré depuis la branche 241 transmet désormais `trainingKey` à cette sélection, dans le préchargement natif et dans le hook React. La première assertion échoue avant que la seconde soit évaluée.

Les deux assertions sont actualisées pour **exiger** `resources(youth,additionalSources,trainingKey)`. La délégation aux deux vérificateurs partagés reste obligatoire. Aucune assertion d’annulation, d’état initial bloqué, de stabilité des métadonnées ou de protection des DLC n’est supprimée. Aucun code produit, pin, image ou règle artistique n’est modifié.

Les imports Earth, le chargement esbuild du test socket et la matérialisation des 1 393 images sont traités séparément dans `1f4828a7e544b14e94f78187d16b313a7f2bd171` et ne corrigent pas cette assertion ancienne. Aucun échec de ces trois familles n’apparaît dans cette recette ciblée.

Les deux nouvelles expressions ont été confrontées au vrai texte du hook C2 et refusent également une version sans transmission de `trainingKey`. La recette Node complète doit être relancée par CI ; aucune exécution locale ni réussite après correction n’est revendiquée. Le HOLD des cinq études Ahab demeure inchangé.
