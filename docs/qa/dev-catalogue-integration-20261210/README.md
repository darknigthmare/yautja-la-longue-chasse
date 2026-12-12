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

## Actualisation sur la composition 5fe6d69a

Le candidat consulté est maintenant 5fe6d69a41bb23c28dec86ac16438a0f2cd3d913. Les têtes et statuts des dix PR suivies ont été relus le 10 décembre à 19 h 16 UTC ; ils sont inchangés depuis le relevé précédent. Les continuations parallèles restent séparées.

Le catalogue passe à **31 accès et treize jalons**. Les trois lots réellement présents sont signalés sans numéro de PR inventé :

- Appliques forgées visibles dans la demeure : parcours de campagne, avec les conditions réelles de foyer et de fabrication.
- Ajournement et reprise du même procès : parcours de campagne dans le dossier de justice. Le déplacement des témoins, l’escorte et les audiences en lieu réel restent hors de ce lot.
- Deux références exactes V263 : accès à la personnalisation existante et à son Catalogue des pièces, sans donner d’arme ni modifier les images.

Les liens documentaires pointent vers cette composition, qui contient les trois nouveaux guides. Les autres fiches conservent leurs jalons effectivement composés, sans absorber les nouvelles têtes des PR parallèles.

Une première passe sur 5fe6d69a avant cette actualisation a réussi **9/9 tests catalogue** et le **lint des trois modules**, exit 0. Les sorties et empreintes sont dans outputs/qa-bible-continuation-20261210/dev-catalogue-{tests,lint}.*. Le guide Link de Next installé a désormais été lu dans node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md.

La nouvelle passe après actualisation et la recette navigateur restent à exécuter. Les résultats précédents ne sont pas attribués aux nouveaux octets.

### Résultats de l’actualisation

- **9/9 tests catalogue**, aucun échec, ignoré ou annulé : dev-catalogue-tests-final.json.
- **Lint standard réussi** sur les trois modules, le test et le script navigateur. Après les dernières gardes et le cadrage du script, son lint a été répété avec succès.
- **11 contrôles Chromium réussis** : 31 accès, treize jalons, liens, trois lots composés, retours Ahab par F8 et Lieux, filtres et focus, recherche et catalogue complet à 390 × 844. La vue bureau utilise 1440 × 1000.
- **Zéro erreur HTTP ou JavaScript, zéro ressource manquante et zéro écriture persistante** pendant la passe finale. Les trois PNG et le rapport final restent dans outputs/qa-bible-continuation-20261210/dev-catalogue-browser/.
- Les empreintes des sources exécutées décrivent les octets du lot au-dessus de la base 5fe6d69a ; le SHA de base seul ne prétend pas contenir ces modifications.

La première passe navigateur est conservée dans dev-catalogue-browser-initial : ses onze contrôles fonctionnels passaient, mais le même PNG Ahab absent du checkout sparse a produit deux requêtes 404. L’élargissement de la garde à toutes les réponses HTTP a ensuite détecté deux requêtes pour la main City absente ; cet échec reste dans dev-catalogue-browser-http-missing-city. La passe finale a réussi avec les deux blobs originaux matérialisés dans un overlay QA, sans modifier de fichier public. Leur provenance reste dans dev-public-assets.json :

| Fichier à inclure explicitement dans le checkout CI | Blob Git |
| --- | --- |
| public/game/customisation/parts/v215/ahab-equipment-study-native.png | 095d9d544c483a4eaaf851df08a14fb02947d459 |
| public/assets/produced-customisation/city-hand-open-lot08-r2.png | 81d252ac56a2cc5a72a0efa475780ee984169a98 |

Le script utilise normalement le dossier public du dépôt ; aucun chemin propre au sandbox n’est codé dans la source. Il refuse toute réponse HTTP en erreur et cadre les captures des nouveaux lots sur leur première carte.

La relecture visuelle reste partielle : une prévisualisation mobile intermédiaire a été inspectée, puis les cadrages finaux ont été produits et les assertions ont passé. Les nouvelles captures finales ne sont pas déclarées relues. Le banc de composants ne qualifie ni le routage ou CSS de production Next, ni tous les contenus des trois lots, ni leur fidélité artistique.

### Publication et preuves

Les six sources de ce lot sont publiées par les outils GitHub natifs depuis leur contenu rédigé. La vérification de leurs empreintes par rapport au checkout testé reste distincte de la reproduction CI. Les sorties du sandbox ne sont pas transférées pour publier le code. Les preuves CI et ses artifacts doivent être reproduits nativement sur la composition publiée ; les contrôles exécutés dans le sandbox ne leur sont pas réattribués.
