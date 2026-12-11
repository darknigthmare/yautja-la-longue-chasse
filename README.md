# Homeworld 233 — archive originale

Cette branche isolée préserve les octets du ZIP `YAUTJA_HOMEWORLD_233_SPRITES_20261103.zip`. Elle n’exécute aucun fichier du ZIP et ne modifie pas le jeu.

## État

Sauvegarde complète et relecture distante terminée. `complete=true` et `remote_verified=true`.

Les 505 609 499 octets ont été relus depuis GitHub dans un dépôt bare neuf, sans objets partagés, puis comparés octet par octet au ZIP source. Les 61 blocs et le ZIP entier ont passé les contrôles de taille, SHA-256 et empreinte Git ; les 438 membres ont passé les contrôles de taille, SHA-256 et CRC32.

Commit dont le contenu a été relu : `b30706dd40aca1f6109bdd31f95e9ee540e36fea`. La preuve publique détaillée est dans `REMOTE-VERIFICATION.json`. Elle omet les identifiants privés de la source et les chemins locaux du contrôle. Le commit de preuve ne change aucun bloc binaire de l’archive.

## Contenu

- ZIP original : 505 609 499 octets.
- SHA-256 : `dc840baa151bde7035f6d2fb85db58f8e61a93f9ba12e69cb376764295dfe1ca`.
- Git blob original : `622a47ca59634015ff2207fe81a2bae27bc4b1fd`.
- 61 blocs binaires ordonnés, chacun de 8 MiB au plus.
- 438 membres ZIP, soit 512 557 597 octets décompressés : 290 PNG, 112 JSON, 14 Markdown, 13 scripts Python, 3 HTML, 2 classeurs XLSX, 2 MJS et 2 fichiers sans extension.
- `MANIFEST.json` décrit les blocs et l’archive ; `MEMBERS.json` contient la taille, le SHA-256 et le CRC32 de chacun des 438 membres.
- Le ZIP entier reste inchangé, y compris les documents et chemins de provenance qu’il contenait déjà.
- Le déploiement Git de cette branche est désactivé dans `vercel.json`.

## Vérifier et restaurer

Utiliser Python 3.9 ou ultérieur depuis une copie complète de cette branche. Le script ne télécharge rien, n’extrait aucun membre et n’exécute aucun code du ZIP.

```sh
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_HOMEWORLD_233_SPRITES_20261103.zip
```

Le répertoire de destination doit exister. Une destination déjà présente n’est jamais écrasée. Chaque bloc et le ZIP reconstruit sont contrôlés par taille, SHA-256 et empreinte Git avant publication atomique du fichier de sortie.
