# Homeworld 231 V2 — archive originale

Cette branche isolée préserve les octets du ZIP `Yautja_Homeworld_231_Sprites_V2.zip`. Elle n’exécute aucun fichier du ZIP et ne modifie pas le jeu.

## État

Sauvegarde complète et relecture distante terminée. `complete=true` et `remote_verified=true`.

Les 443 533 342 octets ont été relus depuis GitHub dans un dépôt bare neuf, sans objets partagés, puis comparés octet par octet au ZIP source. Les 53 blocs et le ZIP entier ont passé les contrôles de taille, SHA-256 et empreinte Git ; les 257 membres ont passé les contrôles de taille, SHA-256 et CRC32.

Commit dont le contenu a été relu : `acd4f5bcc34164e8ae83e721b193edff9100b9dd`. La preuve publique détaillée est dans `REMOTE-VERIFICATION.json`. Elle omet les identifiants privés de la source et les chemins locaux du contrôle. Le commit de preuve ne change aucun bloc binaire de l’archive.

## Contenu

- ZIP original : 443 533 342 octets.
- SHA-256 : `ea86271c726ff90b85fe4d9eb4df0c6b209bb5a3d291a88db8b0655f4e37a13d`.
- Git blob original : `317d704aca7a3822abcf665c4aa1b712ead39012`.
- 53 blocs binaires ordonnés, chacun de 8 MiB au plus.
- 257 membres ZIP, soit 449 430 583 octets décompressés : 236 PNG, 14 JSON, 3 Markdown, 2 CSV, 1 HTML et 1 MJS. Le nom du pack désigne les 231 sprites ; les 5 PNG complémentaires sont également préservés.
- `MANIFEST.json` décrit les blocs et l’archive ; `MEMBERS.json` contient la taille, le SHA-256, l’empreinte Git et le CRC32 de chacun des 257 membres.
- Le ZIP entier reste inchangé, y compris les documents et chemins de provenance qu’il contenait déjà.
- Le déploiement Git de cette branche est désactivé dans `vercel.json`.

## Vérifier et restaurer

Utiliser Python 3.9 ou ultérieur depuis une copie complète de cette branche. Le script ne télécharge rien, n’extrait aucun membre et n’exécute aucun code du ZIP.

```sh
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/Yautja_Homeworld_231_Sprites_V2.zip
```

Le répertoire de destination doit exister. Une destination déjà présente n’est jamais écrasée. Chaque bloc et le ZIP reconstruit sont contrôlés par taille, SHA-256 et empreinte Git avant publication atomique du fichier de sortie.
