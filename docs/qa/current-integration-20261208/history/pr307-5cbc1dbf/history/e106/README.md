# Inventaire courant admis après génération indépendante

`runtime-inputs.json` est la copie exacte du candidat produit par `scripts/snapshot-runtime-v113.mjs` sur le commit `e106bb422d883f0ab75bbb883530bb64a5c26118`, arbre `aec5ad52c589b91d04566cbac88bf27882644629`.

Le [run de génération](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48193117998) a réussi. Son [artifact](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48193117998/artifacts/16232631226) a été téléchargé, son digest comparé à l’API GitHub et son ZIP contrôlé. Le programme officiel a ensuite reproduit exactement le candidat sur cette même source.

| Contrôle | Résultat |
| --- | --- |
| Inventaire | 5 865 fichiers ; 2 420 123 791 octets d’entrées |
| JSON admis | 1 144 945 octets |
| SHA-256 du JSON | `33e6855c70176186a8c40536f4aaa730403803e7ded023fd374f51ec269aba1b` |
| Comparaison au candidat 9c | Six ajouts, huit variations, aucune suppression, 5 851 entrées identiques |
| Ressources `public/` et `art-source/` | 2 648 entrées inchangées ; 782 pins officiels uniques vérifiés |
| Contrôle séparé des sources | 5 974 fichiers ; résultat `PASS_CURRENT_SOURCE_INPUTS` |

Les six ajouts et huit variations ont aussi été comparés directement aux octets Git du commit de génération lors de l’admission. Les reçus historiques, leurs documents de pins et leurs ressources ne sont pas réécrits.

Le reçu du générateur conserve son statut original `CANDIDATE_GENERATED_NOT_ADMITTED`, et le rapport d’examen conserve `VERIFIED_CANDIDATE_AWAITING_INDEPENDENT_ADMISSION`. Ces deux pièces décrivent les étapes précédentes. La décision ultérieure et ses vérifications sont dans [admission.json](admission.json).

Ce dossier est exclu de son propre inventaire. Il constitue le seul ajout après la génération ; aucun fichier source n’est modifié entre le candidat et son admission. Les workflows ordinaires de PR doivent toujours vérifier le reçu par `snapshot-runtime-v113.mjs --check`.

Le périmètre V113 comprend l’application, les ressources natives conservées et les recettes explicitement déclarées. Il ne couvre pas tous les fichiers du dépôt. Le contrôle séparé des sources et le commit immuable complètent l’identification ; leurs périmètres sont détaillés dans [candidate-review.json](candidate-review.json).

Cette admission ne qualifie ni un parcours de jeu, ni le navigateur, ni la compilation, ni la fidélité artistique. Ces vérifications restent distinctes et doivent porter sur la tête de PR qui contient ce reçu.
