# Sauvegarde exacte Yautja — lot06

Cette branche conserve intégralement `YAUTJA_CUSTOMISATION_LOT06_20261204.zip` sous forme de 33 blocs binaires ordonnés d’au plus 8 Mio. Il s’agit d’une sauvegarde des sources.

- Taille : **276219307 octets**.
- SHA-256 : `f67b0f50e993b4df1034771f5e5eaa253ab1851d12df42459a8a2dde720ded3a`.
- Blob Git du ZIP reconstitué : `a1af0e279ad39b271917b89be6d1097e936c3c0e`.
- Membres : **314**.

## État de vérification

La préparation locale a relu tous les membres et tous les blocs, contrôlant taille, SHA-256, identité Git et CRC. La publication et la relecture indépendante sur GitHub restent à effectuer. Le plan sous `provenance/` conserve ses statuts historiques du 10 décembre.

## Vérifier et restaurer

Après téléchargement complet de la branche :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT06_20261204.zip
```

Le script refuse d’écraser un fichier existant et ne décompresse ni n’exécute les membres. Les originaux ne sont retirés qu’après relecture indépendante et comparaison exacte.
