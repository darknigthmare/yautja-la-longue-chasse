# Sauvegarde exacte Yautja — lot05

Cette branche conserve intégralement `YAUTJA_CUSTOMISATION_LOT05_20261204.zip` sous forme de 29 blocs binaires ordonnés d’au plus 8 Mio. Il s’agit d’une sauvegarde des originaux.

## Identité

- Taille : 240142919 octets.
- SHA-256 : `db59ab2001fa21c36e1c33aa231853a41fabe43ae09545a071efcd2df3d6b0f1`.
- Blob Git du ZIP reconstitué : `d2088b0a08447e116985be5b8022def6ce22010a`.
- Membres : 236.
- Taille décompressée : 289709462 octets.

## Vérification et restauration

Le manifeste décrit l’état de publication et de relecture. Les documents historiques sous `provenance/` sont conservés sans modification et ne représentent pas l’état actuel de la sauvegarde.

Après téléchargement de tous les fichiers de cette branche :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT05_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde reconstruit l’original seulement si chaque bloc, sa taille, son SHA-256, l’empreinte Git et l’identité complète du ZIP sont exacts. Aucun fichier existant n’est écrasé. Le script ne décompresse et n’exécute aucun contenu de l’archive.

Le retrait des copies sources nécessite une relecture distante complète et la comparaison de leurs octets avec la sauvegarde publiée.

## Publication vérifiée

La sauvegarde a été intégralement relue depuis GitHub le 2026-12-11T14:02:36.190263+00:00. Les **240142919 octets**, les **29 blocs** et les **236 membres du ZIP** ont été vérifiés. La comparaison de chaque octet avec l’original, des SHA-256, des empreintes Git et des CRC a réussi.

Commit des données relues : `fb1f4cca06975fdbc42380200b63717a77c6d9ed`. La [preuve complète](REMOTE-VERIFICATION.json) décrit les contrôles. `MANIFEST.json` indique désormais `complete: true` et `remote_verified: true`. Le retrait des copies sources est géré séparément et n’est pas attesté par cette branche.
