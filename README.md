# Sauvegarde exacte Yautja — lot03

Cette branche d’archives conserve intégralement `YAUTJA_CUSTOMISATION_LOT03_20261204.zip` sous forme de 18 blocs binaires ordonnés d’au plus 8 Mio. Elle constitue une sauvegarde et ne représente pas une intégration dans le jeu.

## Identité de l’original

- Taille : **144107910 octets**.
- SHA-256 : `6f3633e7892476c881f62364a11968e2d05ff86c9e3b0a3540c3533736906e9d`.
- Blob Git du ZIP reconstitué : `52d127c290ad28fce61489d24d17578a4dd00cb2`.
- Membres : **117**, total décompressé : **172950286 octets**.

## État de vérification

La préparation locale a relu tous les membres du ZIP, vérifié leurs tailles, SHA-256 et CRC, puis contrôlé chaque bloc contre le plan du 10 décembre 2026. `LOCAL-VERIFICATION.json` décrit ces contrôles. À cet instant, la publication et la relecture indépendante depuis GitHub restent à effectuer : `remote_verified` est donc `false` et `complete` est `false`. Aucune suppression de l’original n’est effectuée par cette préparation.

Le document de validation historique et le plan complet sous `provenance/` sont conservés sans modification. Leurs anciens statuts de publication concernent la préparation du 10 décembre ; l’état de cette reprise figure dans `MANIFEST.json`.

## Vérifier ou restaurer

Après téléchargement complet de cette branche, depuis son dossier :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/YAUTJA_CUSTOMISATION_LOT03_20261204.zip
```

La première commande relit tous les blocs sans créer de ZIP. La seconde écrit le ZIP original uniquement si chaque bloc, la taille finale, le SHA-256 final et l’identité Git correspondent au manifeste. Le dossier de sortie doit déjà exister. Aucun fichier existant n’est écrasé. Le script ne décompresse ni n’exécute aucun membre de l’archive.

La suppression d’une copie source exige une relecture indépendante de la sauvegarde publiée et une nouvelle comparaison avec l’original ciblé.
