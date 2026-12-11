# Homeworld 231 V2 — archive originale

Cette branche isolée préserve les octets du ZIP `Yautja_Homeworld_231_Sprites_V2.zip`. Elle n’exécute aucun fichier du ZIP et ne modifie pas le jeu.

## État

Archive publiée ; relecture binaire distante encore à effectuer. `complete` et `remote_verified` restent faux jusqu’à la fin du contrôle.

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
