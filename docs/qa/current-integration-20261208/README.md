# Inventaire courant admis après génération indépendante

`runtime-inputs.json` est la copie exacte du candidat produit par `scripts/snapshot-runtime-v113.mjs` sur le commit `0ebb5c5723720ccd52d500d888c87d929b1e1cf2`, arbre `f0a3225867c9bf5d18f1ad957a2c9abd42c7bac4`. Cette source intègre les 23 têtes de PR, dont Badlands #293.

Le [run officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48199613239) a généré et reproduit exactement le candidat, puis contrôlé les sources. Son [artifact](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48199613239/artifacts/16236205657) a été téléchargé : digest API, taille et CRC du ZIP ont été vérifiés indépendamment.

| Contrôle | Résultat |
| --- | --- |
| Inventaire | 5 879 fichiers ; 2 422 648 463 octets d’entrées |
| JSON admis | 1 147 437 octets |
| SHA-256 du JSON | `a8fe7bce2e4db984e13f29ca98fb1f8f7099444ef9ccb7bbdeb720c04afd64b4` |
| Comparaison au candidat e106 | 14 ajouts, 10 variations, aucune suppression ; 5 855 entrées identiques |
| Anciennes ressources public/art-source | 2 648 entrées inchangées ; 782 pins officiels uniques préservés |
| Nouvelle ressource native inventoriée | PNG `amber-cave.png`, exact et accompagné de sa provenance |
| Contrôle séparé des sources | 5 979 fichiers ; `PASS_CURRENT_SOURCE_INPUTS`, reproduit depuis les objets Git |

Les 24 ajouts et variations ont été comparés aux octets Git du commit de génération lors des deux lectures. Le périmètre comprend tous les fichiers de l’application et les entrées natives/recettes explicitement déclarées ; il ne représente pas tout le dépôt. Les autres images Badlands restent contrôlées par leur registre et leurs recettes spécifiques, sans certification artistique déduite de cet inventaire.

Les sept pièces de la première admission sont conservées **octet pour octet** dans [history/e106](history/e106/README.md). Les anciens reçus et pins V111/V112/V113 ne sont pas réécrits. Le reçu courant du générateur garde `CANDIDATE_GENERATED_NOT_ADMITTED`, et le rapport de revue garde `VERIFIED_CANDIDATE_AWAITING_INDEPENDENT_ADMISSION` : ces pièces décrivent les étapes antérieures. La décision ultérieure est dans [admission.json](admission.json).

Seul ce dossier, exclu de son propre inventaire, est modifié après la génération. Les contrôles ordinaires de PR doivent toujours exiger `snapshot-runtime-v113.mjs --check` contre le reçu courant. L’admission ne qualifie ni le gameplay, ni le navigateur, ni la compilation, ni la fidélité artistique ; les contrôles complets portent séparément sur la tête publiée.
