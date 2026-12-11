# Sauvegarde exacte Yautja — lot02

Cette branche d’archives conserve intégralement `YAUTJA_CUSTOMISATION_LOT02_20261204.zip` sous forme de 14 blocs binaires ordonnés d’au plus 8 Mio. Elle constitue une sauvegarde et ne représente pas une intégration dans le jeu.

## Identité de l’original

- Taille : **115366998 octets**.
- SHA-256 : `10d579f58b6ca747bc938167cd398867e4359356d031c4f86f372baf3f13990e`.
- Blob Git du ZIP reconstitué : `dbb38b237008846c055bc3197352f1c009c94835`.
- Membres : **75**, total décompressé : **137802694 octets**.

## État de vérification

**Publication complète et relecture indépendante réussies.** Le commit `6569c0c40aed4cc42102a942bd07f3d1afe1dfac` a été téléchargé dans un dépôt Git temporaire neuf, sans magasin partagé ni objets locaux réutilisés. Les **14 blocs** ont été comparés octet par octet au ZIP source actuel : taille, SHA-256 et empreintes Git correspondent. Les **75 membres** ont ensuite été vérifiés par taille, SHA-256 et CRC32.

- Vérification terminée : `2026-12-11T14:00:13.627856+00:00`.
- Taille exacte du ZIP : **115366998 octets**.
- SHA-256 du ZIP reconstitué : `10d579f58b6ca747bc938167cd398867e4359356d031c4f86f372baf3f13990e`.
- Preuve publique complète : [REMOTE-VERIFICATION.json](REMOTE-VERIFICATION.json).

`MANIFEST.json` indique désormais `complete: true` et `remote_verified: true`. Les documents `LOCAL-VERIFICATION.json`, la validation historique et le plan sous `provenance/` conservent leurs états de préparation d'origine. Le retrait des copies sources est suivi séparément, après vérification de leur identité actuelle.

## Vérifier ou restaurer

Après téléchargement complet de cette branche, depuis son dossier :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT02_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde écrit le ZIP original uniquement si chaque bloc, la taille finale, le SHA-256 final et l’identité Git correspondent au manifeste. Le dossier de sortie doit déjà exister. Aucun fichier existant n’est écrasé. Le script ne décompresse ni n’exécute aucun membre de l’archive.

La suppression d’une copie source exige une relecture indépendante de la sauvegarde publiée et une nouvelle comparaison avec l’original ciblé.
