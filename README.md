# Yautja — original YAUTJA_CUSTOMISATION_SPRITES_20261204.zip

Sauvegarde exacte du ZIP d’origine, dont la publication publique a été approuvée le 10 décembre 2026.

Cette branche d’archives est indépendante du jeu et ne doit pas être fusionnée dans `main`.
La sauvegarde conserve toutes les variantes et tous les documents de l’original ; elle ne vaut ni intégration ni validation artistique.

- Octets du ZIP : 53992491
- SHA-256 : `bddf3421483349b33038664fac773a58063240691ecb499b5161e75141f63066`
- Membres : 32
- Blocs : 7, chacun d’au plus 8 Mio

## Restaurer

Télécharger cette branche, puis exécuter :

```bash
python3 restore_archives.py --destination ./archives-restaurees
```

Le script reconstitue le ZIP dans l’ordre du manifeste et vérifie chaque bloc, l’empreinte du ZIP final et tous ses CRC. Il refuse de remplacer un fichier existant.
Le fichier `lot01-validation-public.json` énumère les membres avec leurs tailles et empreintes.

## Vérification

Le ZIP original et tous ses membres ont été vérifiés avant publication. La relecture distante indépendante sera enregistrée dans `REMOTE-READBACK.json` ; tant que le manifeste ne porte pas `remote_verified: true`, cette relecture n’est pas déclarée terminée.
Aucune suppression des fichiers du compte n’est effectuée par ce dépôt ou par le script de restauration.
