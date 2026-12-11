# Homeworld V2 - suppléments originaux

Cette branche d'archive isolée conserve les octets intégraux de deux originaux du projet Yautja: The Long Hunt. Le PDF et le ZIP ne sont ni transformés ni recompressés. Leur sauvegarde est distincte du ZIP Homeworld 231 V2 principal.

| Original | Octets | SHA-256 |
| --- | ---: | --- |
| `Yautja_Sprites_V2_Apercu.pdf` | 83604908 | `a265940b182bb037d9d17498f0d488492c404ac4209cb65e6475fec4d9774d71` |
| `Yautja_Nurserie_Squelette_13_Sprites_V2.zip` | 25266368 | `7aa4805d365a20ac53bfd7f09986f9b535c9c3ea2fe04de5b773a10b9ac20577` |

## Contenu

Le PDF est un catalogue illustré de 8 pages. Le ZIP Nurserie contient 23 membres : 13 sprites PNG, une illustration de correction et les fichiers de galerie, de manifeste et d'intégration. Les 23 membres possèdent des empreintes SHA-256, SHA-1, Git et CRC32 dans `MEMBERS.json`.

Les deux originaux sont découpés sans modification en 14 blocs binaires ordonnés d'au plus 8 Mio. `MANIFEST.json` décrit chaque bloc et les empreintes des fichiers complets. Cette branche ne contient aucune configuration de déploiement active.

## État de vérification

Les deux originaux ont été relus intégralement depuis un dépôt réseau neuf, sans objets partagés : **108 871 276 octets et 14 blocs** correspondent aux sources octet pour octet. Les **23 membres du ZIP** ont aussi passé les contrôles de taille, SHA-256, SHA-1, identité Git et CRC32. Le manifeste indique `complete: true` et `remote_verified: true`. `VERIFICATION.json` documente cette relecture du commit de contenu `86671947f3220bb6db05cdb4c6c3c7ba99e883c3`. Les blocs et les originaux restent inchangés lors de l'ajout de cette preuve.

## Vérifier et restaurer

Télécharger la branche complète, puis exécuter avec Python 3 :

```bash
git clone --single-branch --branch archive/gpt-homeworld-v2-supplements-20261211 https://github.com/darknigthmare/yautja-la-longue-chasse.git homeworld-v2-supplements
cd homeworld-v2-supplements
python3 restore_archives.py --verify-only
python3 restore_archives.py --output-dir /chemin/vers/un/dossier/existant
```

La vérification seule ne recrée pas les grands fichiers. La restauration refuse d'écraser un original existant et contrôle les blocs, les fichiers complets et les 23 membres ZIP. Aucun membre n'est extrait ou exécuté. Après restauration, le PDF peut être ouvert normalement et le ZIP peut être extrait dans un dossier choisi par son propriétaire.

La présence des mêmes PNG dans d'autres archives ne remplace pas la conservation des octets de ces deux fichiers originaux.
