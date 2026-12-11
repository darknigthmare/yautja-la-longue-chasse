# Yautja — Rangs V3, 180 variantes : archive originale

Cette branche conserve intégralement `YAUTJA_RANGS_V3_180_VARIANTES.zip`, sans modifier les octets du ZIP. Elle comprend les 180 PNG des 18 familles de rangs, le catalogue HTML/CSV et tous les documents associés.

- Taille exacte du ZIP : **435693691 octets**.
- SHA-256 : `05560c24f3a8f65d8f6083410bbd5995ebfdd526a409b832918a0aadaa57bd91`.
- Membres ZIP : **206**, total décompressé : **437016235 octets**.
- Découpage de transport : **52 blocs**, chacun de 8 Mio au maximum.

## Restaurer et contrôler

```bash
git clone --depth 1 --single-branch --branch archive/gpt-rangs-v3-180-original-20261211 https://github.com/darknigthmare/yautja-la-longue-chasse.git yautja-rangs-v3-archive
cd yautja-rangs-v3-archive
python3 restore.py
```

Le script recrée le ZIP original, contrôle tous les blocs, les empreintes globales puis les CRC et empreintes de chacun des membres. Il refuse d'écraser un fichier existant. Python 3 et sa bibliothèque standard suffisent.

Pour effectuer les mêmes contrôles sans écrire une seconde copie du ZIP :

```bash
python3 restore.py --verify-only
```

Après restauration, extraire le ZIP puis ouvrir `YAUTJA_RANGS_V3_180_VARIANTES/CATALOGUE.html` pour parcourir les variantes. Le catalogue et les notices d'origine sont conservés sans modification.

## Fichiers de contrôle

`MANIFEST.json` décrit le ZIP et chaque bloc avec sa position, sa taille, ses empreintes SHA-256/SHA-1 et son identité de blob Git. `MEMBERS.json` contient le nom, les tailles, les CRC et les empreintes de chacun des membres, ainsi que les dimensions des PNG. Il permet de rapprocher précisément les images séparées de leur exemplaire archivé. `SHA256SUMS` fournit une liste de contrôle pour les fichiers publics de cette branche.

Cette branche est une sauvegarde indépendante du code courant. Elle ne contient aucun workflow de déploiement ; sa configuration Vercel désactive les déploiements Git.

## Relecture indépendante terminée

La sauvegarde complète a été relue depuis GitHub dans un dépôt neuf. Les 435693691 octets du ZIP, les 52 blocs et les 206 membres, dont 180 PNG, ont été contrôlés intégralement. `MANIFEST.json` indique `complete: true` et `remote_verified: true`. `VERIFICATION.json` conserve les empreintes, la méthode et le commit de données vérifié : `ff564b365c2cea5c5e4d3e26205810f5bac4d087`.
