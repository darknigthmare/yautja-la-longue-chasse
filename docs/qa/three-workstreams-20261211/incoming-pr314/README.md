# Admission courante — Réserve V9

L'inventaire courant est le JSON officiel exact de **7 166 entrées**, couvrant **2 872 348 898 octets logiques**. Son fichier mesure **1 391 312 octets**, avec SHA-256 `0a245632fc475cf9041159fcc271c99aabc48e9da2e1d1aece98d238ac30cd57` et blob Git `0ab0597ae974f16a50b118127c1ceb5d672a4157`.

La source est le commit publié [`b1b95cb70b925251f4edcd374646c47f3459d24c`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/b1b95cb70b925251f4edcd374646c47f3459d24c), arbre `fc26bb1f4bf7d6ce7a01237b5dec82a4365343d3`, dans la PR 314. Le commit d'admission ajoute seulement des documents et preuves exclus de cet inventaire.

## Production officielle et revue

Le [job officiel 149925348970](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48768225846/job/149925348970) a exécuté le générateur V113 sur cette source, reproduit le candidat à l'octet près et vérifié les sources courantes. Les trois contrôles sont réussis. Son dernier contrôle a constaté que l'inventaire commité était encore celui de V8 : cet échec de comparaison est conservé dans le journal ; il n'est pas présenté comme une réussite globale du job.

Le candidat a ensuite été relu indépendamment, puis admis séparément :

| Comparaison à l'admission V8 | Résultat |
| --- | ---: |
| Nouvelles entrées | 63 |
| Entrées modifiées | 17 |
| Retraits | 0 |
| Entrées et objets Git inchangés | 7 086 |
| Blobs ajoutés/modifiés relus et hachés | 80, soit 12 953 633 octets |
| Déclarations de source couvertes | 3 496 |
| Chemins de la fermeture des imports | 3 688 |
| Imports relatifs contrôlés | 823 |
| Sources et ressources de la recette navigateur couvertes | 973 + 156 |

Les objets historiques, les empreintes des modèles natifs, la baseline, les générateurs et les contrôles conservent leurs identités. La revue relit tous les blobs du delta et compare chaque ligne et objet inchangés à V8 ; elle ne prétend pas une nouvelle lecture locale intégrale des 2,86 Go historiques. Le programme officiel distant a, lui, matérialisé et haché le périmètre complet.

## Pièces conservées

- [Décision d'admission](admission.json), distincte de la production du candidat.
- [Reçu brut du générateur](runtime-generator-receipt.json), conservant `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`.
- [Revue indépendante](independent-review-v9.json) et [revue racine](root-review-v9.json).
- [Fermeture des imports](source-closure-review-v9.json), [chemins](source-import-closure-paths-v9.json), [liaisons](source-import-closure-edges-v9.json) et [détails de revue](review-v9/).
- [Journal du générateur](runtime-generator.log), [reproduction](runtime-reproduction.log), [sources courantes](current-source-check-b1b95cb7.log) et [journal complet du job](official-job-149925348970.log.gz).
- [Matérialisation du candidat](materialization-b1b95cb7.json) et [matérialisation du catalogue](catalogue-runtime-materialization-b1b95cb7.json).
- [Artefact GitHub original](official-artifact-b1b95cb7.zip), [métadonnées d'artefact](github-artifact-b1b95cb7.json), [contrôle ZIP](zip-digest-review-b1b95cb7.json) et [étapes du job](github-jobs-b1b95cb7.json) et [revue de provenance CI](official-job-review-v9.json).
- [Résultats locaux V9 : 119 tests, 23 contrôles et 13 captures](../reserve-continuation-v9-20261211/README.md).

L'artefact provient du run **48768225846**, tentative **1**, artefact **16516050282**. Son ZIP mesure **1 365 767 octets**, SHA-256 `af946aff34a6a032c530e6ef2db046cefbc2f98cb7ff3d2e16c7328a54443e6e`. Ses onze membres sont conservés sans transformation. Aucun lien temporaire de téléchargement n'est nécessaire pour lire les preuves enregistrées.

## Préservation de V8

Les **37 fichiers** auparavant à la racine de ce dossier sont archivés à l'octet près dans [history/d51d165e-before-reserve-v9](history/d51d165e-before-reserve-v9/). Le [manifeste d'archive](previous-admission-v9-archive.json) lie chaque chemin d'origine à sa copie, sa taille, son SHA-256 et son blob Git. Les historiques plus anciens et les rapports V8 ne sont pas réécrits.

Les anciens reçus restant à la racine gardent leur portée et leur source historiques. Les références de cette nouvelle admission sont celles de la liste ci-dessus et de `admission.json`.

## État au moment de l'admission

La comparaison officielle au nouvel inventaire doit encore être confirmée sur la tête qui publiera cette admission. Le contrôle TypeScript global de la source `b1b95cb7` a déjà réussi dans le [job 149925349553](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48768226010/job/149925349553). Les résultats des autres workflows et de Vercel restent des qualifications séparées. Cette admission ne déclare ni fusion, ni déploiement, ni validation artistique humaine.
