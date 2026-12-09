# Inventaire courant admis après génération indépendante

`runtime-inputs.json` est la copie exacte du candidat produit par `scripts/snapshot-runtime-v113.mjs` sur `8b177415d661cca53073d1ec717e96ab036472a1`, arbre `88802f9f1b0a13a20df2a06a625c62ae0acd2d7d`. Cette source conserve les 23 têtes de PR et inclut le correctif du budget de compilation Next.

Le [run officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48203031102) a généré et reproduit exactement le candidat, puis contrôlé les sources. L’[artifact](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48203031102/artifacts/16235404157) a été téléchargé : digest API, taille et CRC du ZIP ont été vérifiés indépendamment.

| Contrôle | Résultat |
| --- | --- |
| Inventaire | 5879 fichiers ; 2422652137 octets d’entrées |
| JSON admis | 1147437 octets |
| SHA-256 du JSON | `6cd82b739ac64f02a5c0028cf62679c1ab3ee60e257d4a2423b7599d6e95b99f` |
| Comparaison au candidat 0ebb | Deux variations, aucun ajout ni retrait ; 5877 entrées identiques |
| Variations inventoriées | `scripts/build-production-v94.mjs` et `vercel.json`, comparés directement aux octets Git |
| Ressources natives | Les 2649 entrées public/art-source précédentes sont identiques ; anciens pins conservés |
| Contrôle séparé des sources | 5979 fichiers ; `PASS_CURRENT_SOURCE_INPUTS`, reproduit depuis les objets Git |

Les tests du pipeline sont également identifiés par le contrôle séparé des sources et le commit Git. Le périmètre V113 comprend tous les fichiers de l’application et les entrées natives/recettes explicitement déclarées ; il ne couvre pas l’intégralité du dépôt. Les images Badlands et les qualifications artistiques conservent leurs preuves et limites propres.

Les sept pièces de l’admission 0ebb sont archivées **octet pour octet** dans [history/0ebb](history/0ebb/README.md). Les sept pièces déjà archivées dans [history/e106](history/e106/README.md) restent identiques. Les anciens reçus et pins V111/V112/V113 ne sont pas réécrits.

Le reçu du générateur garde son statut original `CANDIDATE_GENERATED_NOT_ADMITTED`, et le rapport de revue garde `VERIFIED_CANDIDATE_AWAITING_INDEPENDENT_ADMISSION`. La décision ultérieure se trouve dans [admission.json](admission.json).

Seul ce dossier, exclu de son propre inventaire, est modifié après génération. Les contrôles ordinaires de PR doivent toujours exiger `snapshot-runtime-v113.mjs --check` contre le reçu courant. Cette admission ne qualifie ni le gameplay, ni le navigateur, ni la compilation complète, ni la fidélité artistique : ces résultats doivent être lus séparément sur la tête publiée.
