# Sauvegarde exacte Yautja — lot06

Cette branche conserve intégralement `YAUTJA_CUSTOMISATION_LOT06_20261204.zip` sous forme de 33 blocs binaires ordonnés d’au plus 8 Mio. Il s’agit d’une sauvegarde des sources.

## Identité du ZIP original

- Taille : **276219307 octets**.
- SHA-256 : `f67b0f50e993b4df1034771f5e5eaa253ab1851d12df42459a8a2dde720ded3a`.
- Blob Git du ZIP reconstitué : `a1af0e279ad39b271917b89be6d1097e936c3c0e`.
- Membres : **314**, total décompressé : **334945977 octets**.

## Vérification distante terminée

Le commit [`410e2366bce8d5b1eff9da66288b3d291c524519`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/410e2366bce8d5b1eff9da66288b3d291c524519) a été téléchargé dans un dépôt Git neuf, indépendant, sans magasin partagé. Les 33 blocs ont été comparés octet par octet au ZIP source actuel ; les 314 membres ont ensuite été contrôlés par taille, SHA-256 et CRC32. La taille et les empreintes globales correspondent exactement. La branche pointait sur le commit attendu avant et après cette relecture.

La preuve détaillée figure dans [REMOTE_READBACK.json](REMOTE_READBACK.json). Le manifeste actuel porte `complete: true` et `remote_verified: true`. Le plan conservé sous `provenance/` et `LOCAL-VERIFICATION.json` gardent leurs statuts historiques de préparation.

## Vérifier et restaurer

Après téléchargement complet de cette branche :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT06_20261204.zip
```

Le script refuse d’écraser un fichier existant et ne décompresse ni n’exécute les membres. La vérification publique porte sur le contenu sauvegardé ; le suivi du retrait des copies sources est conservé séparément.
