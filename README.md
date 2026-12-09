# Yautja — sauvegarde des fichiers locaux du 9 décembre 2026

Cette branche conserve les versions locales et les sources de production récupérées avant nettoyage. Elle ne constitue pas une version jouable ni une validation des fonctionnalités.

- `worktrees/` : fichiers locaux modifiés ou nouveaux, regroupés par copie de travail ; `state.json` indique le commit de départ et les états de l’index.
- `sources/` : sources graphiques, documents, classeurs, scripts et preuves de production hors dépôt.
- `manifest/files.json` : chemin original, taille, SHA-256 et empreinte Git de chaque fichier.
- `manifest/excluded.json` : fichiers sensibles ou techniques laissés sur place.
- `reports/` : inventaire et bilan du nettoyage.

Les gros fichiers sont stockés en morceaux de 6 Mo maximum, décrits dans le manifeste. Le script `restore_recovery.py` les reconstitue et vérifie leur SHA-256. Les autres fichiers se consultent directement dans cette branche.

Pour retrouver une copie de travail, utiliser son commit de départ puis recopier les fichiers de son dossier `worktrees/`. Les suppressions locales sont consignées comme état, sans supprimer les fichiers du jeu sur `main`. Les variantes conservées dans `index/` correspondent à une version indexée différente du fichier de travail.

Lorsqu'un fichier change entre deux passages, la première version reste en place et les suivantes sont conservées sous son chemin `.versions/`. Le manifeste donne leur chemin logique commun et chaque `state.json` indique la version observée pendant ce passage. Les dépôts dont les objets Git sont incomplets restent signalés comme non éligibles au nettoyage.
