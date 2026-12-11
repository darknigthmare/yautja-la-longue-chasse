# Sauvegarde exacte Yautja — lot03

Cette branche d’archives conserve intégralement `YAUTJA_CUSTOMISATION_LOT03_20261204.zip` sous forme de 18 blocs binaires ordonnés d’au plus 8 Mio. Elle constitue une sauvegarde et ne représente pas une intégration dans le jeu.

## Identité de l’original

- Taille : **144107910 octets**.
- SHA-256 : `6f3633e7892476c881f62364a11968e2d05ff86c9e3b0a3540c3533736906e9d`.
- Blob Git du ZIP reconstitué : `52d127c290ad28fce61489d24d17578a4dd00cb2`.
- Membres : **117**, total décompressé : **172950286 octets**.

## État de vérification

**Publication complète et relecture indépendante réussies.** Le commit `974174488eb102e431768f5ce7041c4e7321eeb1` a été téléchargé dans un dépôt Git temporaire neuf, sans magasin partagé ni objets locaux réutilisés. Les **18 blocs** ont été comparés octet par octet au ZIP source actuel : taille, SHA-256 et empreintes Git correspondent. Les **117 membres** ont ensuite été vérifiés par taille, SHA-256 et CRC32.

- Vérification terminée : `2026-12-11T14:01:17.749007+00:00`.
- Taille exacte du ZIP : **144107910 octets**.
- SHA-256 du ZIP reconstitué : `6f3633e7892476c881f62364a11968e2d05ff86c9e3b0a3540c3533736906e9d`.
- Preuve publique complète : [REMOTE-VERIFICATION.json](REMOTE-VERIFICATION.json).

`MANIFEST.json` indique désormais `complete: true` et `remote_verified: true`. Les documents `LOCAL-VERIFICATION.json`, la validation historique et le plan sous `provenance/` conservent leurs états de préparation d'origine. Le retrait des copies sources est suivi séparément, après vérification de leur identité actuelle.

## Vérifier ou restaurer

Après téléchargement complet de cette branche, depuis son dossier :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT03_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde écrit le ZIP original uniquement si chaque bloc, la taille finale, le SHA-256 final et l’identité Git correspondent au manifeste. Le dossier de sortie doit déjà exister. Aucun fichier existant n’est écrasé. Le script ne décompresse ni n’exécute aucun membre de l’archive.

La suppression d’une copie source exige une relecture indépendante de la sauvegarde publiée et une nouvelle comparaison avec l’original ciblé.
