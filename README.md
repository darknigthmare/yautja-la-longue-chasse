# Sauvegarde exacte Yautja — lot07

Cette branche d’archives conserve intégralement `YAUTJA_CUSTOMISATION_LOT07_20261204.zip` sous forme de 36 blocs binaires ordonnés d’au plus 8 Mio. Elle constitue une sauvegarde et ne représente pas une intégration dans le jeu.

## Identité de l’original

- Taille : **294257702 octets**.
- SHA-256 : `fa12248bf8d36baf07c056ee1d64f3f77908a98bfbc67b88a833d65977d032eb`.
- Blob Git du ZIP reconstitué : `6747fb0f84aac52bdc03e513c35b1e66789d37b7`.
- Membres : **382**, total décompressé : **358312560 octets**.

## État de vérification

La préparation locale a relu tous les membres du ZIP, vérifié leurs tailles, SHA-256 et CRC, puis contrôlé chaque bloc contre le plan du 10 décembre 2026. `LOCAL-VERIFICATION.json` décrit ces contrôles. À cet instant, la publication et la relecture indépendante depuis GitHub restent à effectuer : `remote_verified` est donc `false` et `complete` est `false`. Aucune suppression de l’original n’est effectuée par cette préparation.

Le document de validation historique et le plan complet sous `provenance/` sont conservés sans modification. Leurs anciens statuts de publication concernent la préparation du 10 décembre ; l’état de cette reprise figure dans `MANIFEST.json`.

## Vérifier ou restaurer

Après téléchargement complet de cette branche, depuis son dossier :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT07_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde écrit le ZIP original uniquement si chaque bloc, la taille finale, le SHA-256 final et l’identité Git correspondent au manifeste. Le dossier de sortie doit déjà exister. Aucun fichier existant n’est écrasé. Le script ne décompresse ni n’exécute aucun membre de l’archive.

La suppression d’une copie source exige une relecture indépendante de la sauvegarde publiée et une nouvelle comparaison avec l’original ciblé.
