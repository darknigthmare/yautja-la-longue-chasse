# Validation finale de l’arsenal des variantes

Les trois contrôles demandés réussissent sur le catalogue réagrégé après intégration de LOT14.

- Générateur officiel `python3 scripts/build-produced-arsenal-manifest.py --check` : réussi.
- Suites `tests/produced-arsenal-pipeline.test.mjs` et `tests/produced-arsenal.test.mjs` : **19 tests réussis, aucun échec ni test ignoré**.
- Catalogue vérifié : **91 entrées, 110 images natives**, dont **49 armes de variantes**.
- Couverture : **101 visuels liés, 9 assets auxiliaires** ; les **110 PNG** sont vérifiés.
- Provenance de production : **6 fichiers de revue, 12 images de génération retenues** vérifiés.

Les tests de reconstruction vérifient la reproduction exacte du catalogue, la conservation de chaque entrée et asset historiques et le refus d’effacer les variantes lorsque leurs sources manquent. Les tests de catalogue vérifient aussi les associations aux familles fonctionnelles, les droits de déblocage, les points de tir natifs et la conservation de l’inventaire lors de l’équipement.

Aucun correctif supplémentaire n’a été nécessaire lors de ce passage. Aucune suite runtime supplémentaire n’a été exécutée par cette recette. Ces contrôles valident l’intégrité technique ; ils ne constituent pas une certification humaine de fidélité artistique.

`report.json` contient les commandes, codes de sortie, durées, résultats et empreintes des fichiers vérifiés. Les sorties complètes figurent dans `generator-check.log` et `catalogue-tests.log`.
