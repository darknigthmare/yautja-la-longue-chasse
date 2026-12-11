# Archive originale — 100 humains / 200 images

Cette branche d’archive conserve exactement le fichier `Yautja_100_Humains_200_Images.zip`. Le ZIP n’a été ni régénéré, ni recompressé, ni modifié. Sa version interne documentée est 2.0 ; son nom d’origine est conservé.

## État de vérification

Sauvegarde complète et relecture distante terminée. `complete=true` et `remote_verified=true`.

Les 419 604 043 octets des 51 blocs ont été relus par le connecteur GitHub officiel, au commit immuable `3ff6621e963efe7791d99ba48769aaaa6d420c8d`, puis comparés intégralement au ZIP source par leur encodage base64 canonique. Les plages, longueurs et empreintes Git retournées ont été contrôlées. Toutes les empreintes des blocs et du ZIP source ont ensuite été recalculées ; les 452 membres ont passé les contrôles de taille, SHA-256, empreinte Git et CRC32.

La preuve publique détaillée figure dans `REMOTE-VERIFICATION.json`. Le premier fetch Git, trop lent, a expiré ; il ne constitue pas un clone complet et ne sert pas de preuve complète. La preuve finale repose sur les 51 relectures API intégrales. Le commit de preuve ne change aucun bloc binaire de l’archive.

## Contenu

Le ZIP comporte **452 membres** : 200 PNG, 247 JSON, un CSV, deux Markdown, une galerie HTML et un TXT. Les images représentent 100 combattants humains adultes explicitement fictifs : une vue en pied et un portrait par personnage. Les autres fichiers comprennent les fiches de jeu, les prompts de génération, les catalogues, les révisions d’illustrations et les notes de conception. Les chemins de provenance éventuellement présents dans ces documents font partie de l’original.

| Contrôle | Valeur |
|---|---|
| Taille originale | 419 604 043 octets |
| SHA-256 | `a8362381e9862810742621e01a725ee23dba1e0f88c8df6b04318e579636f4ba` |
| Empreinte Git du ZIP original | `9b2bd6953c6cd519188df835fde278aa13f2809c` |
| Blocs | 51, au plus 8 Mio chacun |
| Membres ZIP | 452 |
| Taille décompressée totale | 421 071 400 octets |

`MANIFEST.json` décrit chaque bloc et l’original. `MEMBERS.json` contient la taille, le SHA-256, l’empreinte Git et le CRC32 de chacun des 452 membres. Les blocs sont les tranches consécutives du ZIP inchangé.

## Restaurer l’original

Après avoir récupéré cette branche avec tous ses blocs :

```bash
python3 restore_archives.py --check-only
python3 restore_archives.py --output /chemin/existant/Yautja_100_Humains_200_Images.zip
```

Le script contrôle chaque bloc, puis la taille, le SHA-256 et l’empreinte Git du ZIP entier. Le dossier de sortie doit déjà exister. Aucun fichier existant n’est écrasé ; aucun membre du ZIP n’est extrait ou exécuté. `--check-only` effectue les contrôles sans créer de seconde copie du ZIP.

## Branche dédiée

L’arbre de cette branche ne contient que cette archive et ses preuves. Il ne modifie pas la branche principale du jeu. `vercel.json` désactive les déploiements Git de cette branche. Les métadonnées publiques de vérification n’exposent aucun identifiant privé de source ni chemin local de contrôle.
