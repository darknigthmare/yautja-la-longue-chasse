# Sauvegarde exacte Yautja — lot04

Cette branche conserve intégralement `YAUTJA_CUSTOMISATION_LOT04_20261204.zip` sous forme de 23 blocs binaires ordonnés d’au plus 8 Mio. Il s’agit d’une sauvegarde des originaux.

## Identité

- Taille : 190384306 octets.
- SHA-256 : `de1d5a9569507b6ecc99a8f521ab3560b8f3aa9f66a0d1dd336d63cbb2d85cce`.
- Blob Git du ZIP reconstitué : `08c363e2c4c598376d80012033a6c0e3cdd22a16`.
- Membres : 165.
- Taille décompressée : 229059606 octets.

## Vérification et restauration

Le manifeste décrit l’état de publication et de relecture. Les documents historiques sous `provenance/` sont conservés sans modification et ne représentent pas l’état actuel de la sauvegarde.

Après téléchargement de tous les fichiers de cette branche :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT04_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde reconstruit l’original seulement si chaque bloc, sa taille, son SHA-256, l’empreinte Git et l’identité complète du ZIP sont exacts. Aucun fichier existant n’est écrasé. Le script ne décompresse et n’exécute aucun contenu de l’archive.

Le retrait des copies sources nécessite une relecture distante complète et la comparaison de leurs octets avec la sauvegarde publiée.

## Publication vérifiée

La sauvegarde a été intégralement relue depuis GitHub le 2026-12-11T14:00:31.692845+00:00. Les **190384306 octets**, les **23 blocs** et les **165 membres du ZIP** ont été vérifiés. La comparaison de chaque octet avec l’original, des SHA-256, des empreintes Git et des CRC a réussi.

Commit des données relues : `0e00e8b01553ba070e2f087ec35edb616bd32eca`. La [preuve complète](REMOTE-VERIFICATION.json) décrit les contrôles. `MANIFEST.json` indique désormais `complete: true` et `remote_verified: true`. Le retrait des copies sources est géré séparément et n’est pas attesté par cette branche.
