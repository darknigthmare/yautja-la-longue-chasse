# Contrôles de continuation — 7 décembre 2026

Ces reçus concernent **V0.4.0 candidate.7**, avec 150 PNG indexés. Les contrôles et captures du 5 et 6 décembre restent dans leurs dossiers historiques.

## Résultats

| Contrôle | Résultat et preuve |
|---|---|
| Build du dossier autonome |150 WebP sans perte, taille native ; `build-final.log` et `v0.4.0/ASSET_BUILD.json` |
| Suite moteur et packaging | **112/112 réussis**, aucun échec ni test ignoré ; `node-tests-final.tap` et `.json` |
| Parcours navigateur | **9 contrôles réussis, 13 captures** ; `browser-scenes-01/scene-continuation-report.json` |
| Visibilité du duel Predator | Reprise ciblée, **2 contrôles réussis, 2 captures** ; `browser-duel-visible-01/scene-continuation-report.json` |
| Préparation du lecteur | **158 fichiers**, dont 150 WebP ; `prepared-runtime.json` et `.log` |
| Revue des images | `visual-review.json`, `character-alpha-review.jpg`, `scene-contact-review.jpg` |

Les deux rapports navigateur portent le SHA-256 HTML **`3b27449df378ac3ba32424af0ae0b00930c790fc5e7b17d356d7c0eaafbbb6d8`**. Ils conservent les empreintes des sources avant/après, toutes stables, les états en lecture seule et une copie du script réellement exécuté. Aucune exception navigateur ni requête d’image en échec n’a été observée.

La première capture P12 plaçait le joueur et Dutch au même x, ce qui masquait la garde. Le contrôle ciblé a tiré depuis x700 et pris deux vues distinctes avant/après retrait du masque. Il n’a pas modifié le moteur. La version courante du script reproduit ces positions séparées.

## Reproduire

Depuis la racine du dépôt, après installation des dépendances verrouillées et d’un Chromium utilisable :

```sh
node dlc/predator-1987/v0.4.0/scripts/build.mjs
node --test --test-reporter=tap --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
node dlc/predator-1987/qa/continuation-20261207/verify-scene-continuation.mjs /tmp/predator-scenes-new
node dlc/predator-1987/qa/continuation-20261207/verify-scene-continuation.mjs /tmp/predator-duel-new duel
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
python3 dlc/predator-1987/tools/build-continuation-coverage-20261207.py
```

Les scripts refusent d’écraser un reçu navigateur existant. `PREDATOR_CHROMIUM_PATH` permet de choisir le binaire disponible.

## Environnement et portée

Exécution locale : Node 24.22.3, `sharp` 0.35.5, `playwright-core` 1.62.1 et Chromium 158.0.8127.0 fourni par `@sparticuz/chromium` 158.0.0. Le téléchargement Chromium habituel a répondu 403 dans cet environnement ; le paquet npm officiel a permis le contrôle local. Les dépendances du projet et le lockfile n’ont pas été modifiés. Le workflow GitHub doit vérifier le commit publié avec les versions verrouillées du dépôt ; ce reçu local ne se substitue pas à son résultat.

Deux premiers essais sont conservés sous `node-tests-setup-incomplete.*` et `node-tests-setup-manifest-missing.*`. La copie partielle du dépôt omettait les adaptateurs du lecteur puis leur catalogue source. Ces fichiers existants ont été récupérés ; l’import du lecteur et la suite complète ont ensuite réussi. Aucun correctif du moteur n’était nécessaire pour ces erreurs de préparation.

Le navigateur a utilisé les commandes réelles, les menus du jeu et l’API de pause du lecteur. Il ne modifie aucun état interne de progression. Cette revue couvre les scènes modifiées ; elle ne constitue pas un parcours intégral des campagnes, un essai sur appareil mobile physique ou une validation artistique humaine 1:1. Les nouvelles poses restent statiques et les manques sont détaillés dans le rapport de couverture.
