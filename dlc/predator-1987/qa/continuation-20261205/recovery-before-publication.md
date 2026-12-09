# Predator (1987) — audit de récupération et publication

Comparaison du matériel récupéré avec le commit distant `e488b7180516f8c43673b51ef116a5f8dcdbc998` de `feat/latest-dlc-archive-integration-20261204` (PR 256), le 5 décembre 2026.

## Résultat

- **55/55 PNG v0.4.0 absents de leur chemin DLC dans le commit distant.**
- Parmi ces PNG, **1 image identique existe déjà ailleurs** dans l’arbre distant : `jungle-hunter.png`, sous `art-source/v93/pit/jungle-hunter/004-jungle-hunter-masked-idle-r2-v93.png` et `public/game/sprites/v93/pit/jungle-hunter/004-jungle-hunter-masked-idle-r2-v93.png`.
- **187 fichiers du dossier v0.4.0 absents** : 55 PNG, 55 WebP, 55 métadonnées art-source, 9 fichiers src, 3 scripts, 2 tests, 4 documents et 4 fichiers à la racine du dossier.
- **40 autres fichiers récupérés absents**, principalement preuves QA, rapports, outils et captures.
- **41 fichiers récupérés déjà publiés à l’identique**, principalement les archives, le moteur v0.3.0 et son import.
- **2 fichiers présents mais différents** : `dlc/predator-1987/README.md` et `app/game/data/archiveDlcCatalogue.json`.

## Historique Git

Le commit local `5d4994ee` **n’est pas ancêtre** du commit distant. La base commune est `f3b6b73ba2401e52292886b47b7d22753f33598e`. Le contenu local ne doit pas être décrit comme déjà publié.

Le catalogue distant sélectionne encore `0.3.0` et `dlc/predator-1987/v0.3.0`. Le catalogue récupéré sélectionne `0.4.0-candidate.1` et `dlc/predator-1987/v0.4.0`.

## Réutilisation des blobs déjà transférés

Les reçus `github-png-blob-receipts.json` et `github-runtime-blob-receipts.json` contiennent respectivement **55 et 55 objets**. Les **110 SHA Git** correspondent exactement aux octets des fichiers récupérés. Quatre requêtes HEAD représentatives auprès de GitHub ont confirmé la disponibilité des objets suivants :

- `dlc/predator-1987/v0.4.0/assets/huey-bell212.png` : HTTP 200.
- `dlc/predator-1987/v0.4.0/assets/jungle-hunter.png` : HTTP 200.
- `dlc/predator-1987/v0.4.0/assets/canvas-truck.png` : HTTP 200.
- `dlc/predator-1987/v0.4.0/runtime-assets/huey-bell212.webp` : HTTP 200.

Le fichier `recovered-binary-tree-elements.json` fournit les 110 entrées `{path, mode, type, sha}` pour créer un arbre Git en réutilisant ces transferts. Les SHA des fichiers modifiés depuis la récupération doivent être recalculés.

La présence d’un blob sur GitHub ne signifie pas qu’un commit de branche le référence. Les 110 reçus évitent de retransmettre les octets inchangés, mais il faut encore créer l’arbre, le commit et mettre à jour la référence cible. Les 106 autres objets n’ont pas été revérifiés individuellement par une nouvelle requête distante ; leurs reçus et leur correspondance SHA locale sont disponibles.

## Méthode et limites

Lecture des arbres Git, comparaison des SHA de blobs et des octets locaux ; aucun changement au dépôt, à l’index Git ou aux références distantes. Le matériel initial est figé par comparaison au checkout récupéré antérieur ; la copie de travail courante est en développement en parallèle. Aucun script de publication conservé n’a été trouvé hors dépôt dans l’ancien dossier scratch. Les reçus sont compatibles avec une publication par l’API Git Data (`create_blob`, puis `create_tree`/`create_commit`/mise à jour de référence).
