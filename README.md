# Sauvegarde exacte Yautja — lot07

Cette branche conserve intégralement `YAUTJA_CUSTOMISATION_LOT07_20261204.zip` sous forme de 36 blocs binaires ordonnés d’au plus 8 Mio. Il s’agit d’une sauvegarde des sources.

## Identité du ZIP original

- Taille : **294257702 octets**.
- SHA-256 : `fa12248bf8d36baf07c056ee1d64f3f77908a98bfbc67b88a833d65977d032eb`.
- Blob Git du ZIP reconstitué : `6747fb0f84aac52bdc03e513c35b1e66789d37b7`.
- Membres : **382**, total décompressé : **358312560 octets**.

## Vérification distante terminée

Le commit [`edb77bbcc16a45304a306af794463f7533463e71`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/edb77bbcc16a45304a306af794463f7533463e71) a été téléchargé dans un dépôt Git neuf, indépendant, sans magasin partagé. Les 36 blocs ont été comparés octet par octet au ZIP source actuel ; les 382 membres ont ensuite été contrôlés par taille, SHA-256 et CRC32. La taille et les empreintes globales correspondent exactement. La branche pointait sur le commit attendu avant et après cette relecture.

La preuve détaillée figure dans [REMOTE_READBACK.json](REMOTE_READBACK.json). Le manifeste actuel porte `complete: true` et `remote_verified: true`. Le plan conservé sous `provenance/` et `LOCAL-VERIFICATION.json` gardent leurs statuts historiques de préparation.

## Vérifier et restaurer

Après téléchargement complet de cette branche :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT07_20261204.zip
```

Le script refuse d’écraser un fichier existant et ne décompresse ni n’exécute les membres. La vérification publique porte sur le contenu sauvegardé ; le suivi du retrait des copies sources est conservé séparément.
