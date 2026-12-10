# Catalogue /dev — reprise du candidat du 10 décembre 2026

Base de travail : `d9338db893c5ac937aed83f5053fc651f95e2572`, arbre `528186b7be06cf7076cc1c0b577510f015916e4c`.
Version de référence : `main@47e43fe35612d761af98f25980b3b424db43290c`.
État GitHub relu le 10 décembre à 19 h 03 UTC (20 h 03 Paris).

## Résultat

Le candidat conservait le premier jalon de #320 : 22 accès et sept chantiers. La reprise utilise les trois modules de catalogue de #320 au commit `aea581fc79bb133bfd3d8211d6e12f403f2fb40e`, puis porte le catalogue à **28 accès et dix chantiers**.

Les cinq parcours de campagne restaurés gardent leur accès réel au menu : campagnes Amengi, arsenal articulé, volière/drones, préparation des compagnons et Predator 1987. Un accès supplémentaire ouvre l’atelier existant `/dev/biomask-lifecycle`. Cet atelier utilise l’état de son composant en mémoire ; ses boutons explicites Archiver/Reprendre lisent et écrivent seulement `yautja-biomask-lifecycle-lab-v1` dans localStorage. La fiche décrit cet archivage propre au laboratoire, sans annoncer un essai purement volatil. Aucun service de sauvegarde ou contenu public n’est modifié par ce lot.

Les liens des documents sont épinglés au candidat consulté. Le suivi ajoute les PR Planètes #322 et FPS #323 avec un lien GitHub ; leurs fonctions ne deviennent pas des destinations jouables du candidat. Chaque source distingue le jalon composé de sa suite encore ouverte. #316 et #317 sont déjà ancêtres du candidat ; les autres continuations ont avancé.

## Têtes lues et ascendance

Comparaison GitHub `d9338db8...source`, figée aux SHA ci-dessous. « Devant » compte les commits de la source absents du candidat ; ce relevé d’ascendance ne prouve pas une fusion sans conflit.

| PR | Tête source relue | Dernier ancêtre commun avec le candidat | Devant |
| --- | --- | --- | ---: |
| #312, brouillon | `e181d65f8fd5efa44cdf32b3717c72c3d12a31da` | `e719cf69027e59c325f28a698e73173767bb84b3` | 4 |
| #314, ouverte | `9a01d9cb33b3cbcbe7a8344911737b1e43e4ed0a` | `08ac600fe0c50058381ec134e019a19f912e2fc9` | 2 |
| #315, brouillon | `768d181085e2994785bda3c1940d8f994da8e996` | `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2` | 4 |
| #316, brouillon | `9d8b524bc7e74682ea45710a1e81bbe2c05de7cd` | même SHA, déjà ancêtre | 0 |
| #317, brouillon | `f8e21b0206c604a9e4165e7f98dea7a1080e1186` | même SHA, déjà ancêtre | 0 |
| #318, brouillon | `3b700d2ebb2b1d1cf28dcb46eb9766796a62e46a` | `16084af4470a79508b0f32b3acc2c19b28865965` | 2 |
| #319, ouverte | `8a535b4829800832c3a04e0e927c7f541200b87d` | `338ffbe9115c41ee667c5ebb62f08b7e0ca78757` | 1 |
| #320, brouillon | `aea581fc79bb133bfd3d8211d6e12f403f2fb40e` | `78cd94e850deb8d8873b9b5ec7ca0b04c23ed048` | 1 |
| #322, brouillon | `b07e94055244da175d0cc0c535fdc4709c3bdb55` | `47e43fe35612d761af98f25980b3b424db43290c` | 1 |
| #323, brouillon | `f92ec49e46e37426de50c5a5904c5fb6d568fc7e` | `47e43fe35612d761af98f25980b3b424db43290c` | 1 |

La PR #321 reste au commit `aaee37bd3e6f09b2c62231ce4878bcdbbd142ecb`. La branche `qualification/runtime-candidate-20261209-consolidation-25` porte les trois corrections suivantes jusqu’à `d9338db8`.
Le [run 48589656671](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48589656671) est terminé avec succès (mise à jour 17 h 11 UTC). Son job de génération officielle a réussi ; le job natif equipment est ignoré. Ce succès ne constitue pas l’admission de l’inventaire ni une qualification générale. Ce lot /dev modifie les sources : ses propres contrôles et la génération du prochain inventaire doivent porter sur la nouvelle composition.

## Vérification de ce lot

Les attentes des suites existantes et du script navigateur suivent les 28 accès, dix chantiers, le nouvel accès atelier, les liens épinglés et les recherches Planètes/FPS sans lancement de jeu. Aucun ancien résultat n’est réattribué à ce lot.

Contrôles de source exécutés par le connecteur : les 28 documents du catalogue existent au SHA d9338db8 (lecture de la première ligne et du blob SHA de chacun) ; les dix têtes et statuts sont liés aux métadonnées GitHub lues à 19 h 03 UTC. Les recherches prévues ont été contrôlées sur les données du lot en mémoire. Ce contrôle de données n’exécute pas les composants du jeu.

Commandes préparées :

```bash
node --test --test-concurrency=1 tests/dev-travel-recent-additions-20261210.test.mjs tests/dev-travel-hydration.test.mjs tests/dev-travel-destinations.test.mjs
node node_modules/eslint/bin/eslint.js --max-warnings=0 app/dev/recent-additions.ts app/dev/recent-additions-panel.tsx app/dev/development-workstreams.ts tests/dev-travel-recent-additions-20261210.test.mjs scripts/qa-dev-catalogue-browser-20261210.mjs
CHROMIUM_PATH=/chemin/chromium node scripts/qa-dev-catalogue-browser-20261210.mjs
```

**Non exécutées lors de la préparation par connecteur GitHub** : l’environnement Cloud est encore en démarrage. Aucun succès de test, lint, navigateur ou build n’est annoncé. La recette de #320 (25 tests, neuf contrôles navigateur) reste une preuve historique de ses propres octets.

Consignes lues : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, `package.json` et les sources réelles du catalogue/laboratoire. Le guide Link de Next 16.3.5 a été lu dans son dépôt officiel au tag correspondant ; le guide installé dans node_modules reste à relire lorsque le Cloud sera prêt.
