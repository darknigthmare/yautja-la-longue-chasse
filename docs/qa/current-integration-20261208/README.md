# Inventaire courant admis — consolidation de 26 PR, 9 décembre 2026

L’inventaire courant est le fichier brut produit par le générateur officiel sur `1e3f1ed4c25e6006af1d6437fb15a64265ee9ed1`, arbre `70a657e55b6998a7d56b8c379fd4665a9a6a7471`. Son admission repose sur deux revues indépendantes des octets Git et de l’artefact, conservées sans réécriture.

## Production et contrôles

- [Exécution officielle 48288457857](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48288457857), tentative 1 : succès sous Node 22.23.5.
- Artefact `16275877597`, archive brute `official-artifact-1e3f1ed4.zip` : 1 218 667 octets, SHA-256 `2c2491847ce50bf5d64780660ff57d881497a88b733d9094567c8978c27e9cf0`.
- `runtime-inputs.json` : 5 958 entrées, 2 435 314 598 octets inventoriés ; JSON de 1 161 889 octets, SHA-256 `3de888cf962fbdf022e7cabf1b38a133294fb4cd8a8e7f31c52a74bae5da552f`.
- 79 entrées ajoutées, 81 modifiées, aucune retirée, 5 798 identiques. Les 160 entrées nouvelles ou modifiées ont été recalculées depuis les blobs Git exacts par les deux revues.
- Les 2 649 entrées natives historiques, représentant 2 328 091 363 octets, sont inchangées ; 782 épingles natives explicites ont également été vérifiées.
- Empreinte indépendante des sources courantes : 6 097 fichiers, 198 795 653 octets, SHA-256 `961d6a4034f6f4ba97f461e560b281ec45c186660689abd23e8200ff3fdf9fb7`.
- Générateur, reproduction exacte et contrôle des sources : succès. Tests des reçus et du périmètre : 16/16. Régressions croisées de consolidation : 76/76, sans test ignoré.

## Ascendance et conservation

Les 26 têtes publiées gelées sont ancêtres de la source officielle. La publication supplémentaire de la PR 267, `f10d72cb06e7c9e42d7ba8edee81cf3c0d1553f8`, ne contient que 723 preuves de production déjà présentes avec les mêmes blobs, modes et types dans cette source. Son rattachement ajoute une ascendance sans modifier l’arbre candidat ; voir `ancestry-f10d72cb-addendum.json`.

Le candidat préparatoire `140c0a88` n’est pas un ancêtre distant : ses 768 fichiers ajoutés ou modifiés sont conservés, 764 exactement et quatre adaptés lors de la résolution d’intégration. Cette distinction est documentée dans les revues.

Les sept anciens fichiers courants sont archivés octet pour octet dans `history/8b177415/`, depuis les blobs Git d’origine. Les archives `history/0ebb/` et `history/e106/`, ainsi que l’inventaire historique du 3 novembre, sont conservées. Le dossier d’admission est exclu des entrées du générateur pour éviter toute autoréférence.

Le reçu du générateur conserve son statut brut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review` : il décrit l’étape de génération. La décision ultérieure est portée uniquement par `admission.json`.

## Portée exacte

Cette admission couvre le contrat V113 déclaré. Elle ne constitue pas un succès de tous les workflows, du build de production, du déploiement, d’une campagne jouée, ni une validation artistique humaine 1:1. Les vérifications ordinaires de la PR doivent encore passer sur le commit d’admission, notamment `snapshot-runtime-v113.mjs --check`.

Le périmètre V17 contient ses quatre sources applicatives déclarées mais pas ses cinq PNG, sa recette navigateur, sa fixture, ses trois suites dédiées ni son manifeste de provenance. Ces limites sont explicites dans `candidate-review.json` ; un gel complet de V17 nécessiterait de nouvelles déclarations et une nouvelle génération officielle.
