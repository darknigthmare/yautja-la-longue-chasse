# Yautja — sauvegarde des fichiers locaux du 10 décembre 2026

Cette branche conserve les travaux Yautja locaux qui manquaient dans le dépôt au moment de l'inventaire. Elle constitue une sauvegarde datée ; les changements en cours ne sont pas déclarés intégrés ou validés en jeu.

## Contenu

| Archive | Contenu |
| --- | --- |
| `Yautja_Travaux_Locaux_20261210.zip` | 107 fichiers de travaux en cours, séparés par copie de travail et branche : biomasks sans équipement, Réserve, personnages modulaires, parcours de vie et autres chantiers présents. Le manifeste associe chaque fichier à sa branche, son chemin et son empreinte. |
| `Yautja_Fichiers_Locaux_Hors_Depots_20261210.zip` | 141 fichiers absents de `main`, parmi 145 fichiers locaux inventoriés : classeur d'audit, archives, références, scripts de recherche et ressources de transport. Les quatre images déjà identiques à `main` sont référencées dans le manifeste interne avec leur chemin Git. |
| `Yautja_Variantes_Archives_20261210.zip` | 71 variantes de fichiers sauvegardés dont les octets diffèrent des homonymes dans `main`. Les originaux sont conservés sans écrasement des versions du jeu. |

Les archives conservent les copies stables de l'inventaire. Les autres conversations peuvent continuer à modifier leurs copies de travail après cet instant. Les dossiers de travail d'origine ont été préservés.

`MANIFEST.json` fournit les tailles, SHA-256 et empreintes de blobs Git. Chaque ZIP contient également un manifeste détaillé. Les métadonnées de transfert et les caches reproductibles ne sont pas des livrables et restent exclus.

## Vérification et récupération

1. Télécharger les trois ZIP, `MANIFEST.json` et `verify_backups.py` depuis cette branche.
2. Exécuter `python3 verify_backups.py` dans le dossier contenant ces fichiers. Le contrôle vérifie les empreintes des ZIP, leur CRC et les chemins des entrées.
3. Extraire les ZIP dans un **nouveau dossier vide** pour examiner les fichiers. Sélectionner la copie de travail et la branche indiquées dans le manifeste avant toute reprise dans un projet.
4. Les quatre ressources déjà présentes sur GitHub se retrouvent aux chemins `already_on_main` du manifeste, au commit `c8345f74a01ef491f1145fd20d71f72c0cf04766`.

Ne pas fusionner cette branche de sauvegarde dans `main` : son arborescence est volontairement limitée aux archives et preuves de conservation. L'amélioration de la page développeur est livrée séparément dans une branche de code.

## Nettoyage

Les sources du jeu et les travaux en cours ont été conservés. Trois installations de dépendances ont été comparées fichier par fichier, puis remplacées par des liens vers la même installation vérifiée. Le reçu de nettoyage précise les volumes mesurés et les contrôles de résolution des dépendances.

Le manifeste `proofs/saved-files-restore-manifest.json` répertorie 465 fichiers supplémentaires déjà conservés exactement dans le commit source. Les 71 variantes du troisième ZIP complètent la sauvegarde des 536 fichiers comparés, soit 639 142 258 octets. Les autres archives sauvegardées ne sont pas incluses dans ce nettoyage.

Les fichiers ChatGPT ne deviennent candidats au nettoyage qu'après comparaison de leurs octets avec un blob accessible dans GitHub. Les variantes différentes, les transferts non confirmés et les fichiers protégés restent conservés.
