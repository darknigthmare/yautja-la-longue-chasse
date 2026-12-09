# Archives de PREY — La Chasse de 1719

Les six ZIP conservent les livraisons originales du prototype. Chaque version peut être extraite dans son propre dossier pour consulter ou comparer les campagnes, les ressources, les rapports et les outils de l'époque.

| Version | Fichiers dans le ZIP | Taille du ZIP en octets | Archive |
| --- | ---: | ---: | --- |
| 0.1.0 | 17 | 1 401 162 | [V0.1.0](Yautja_PREY_1719_DLC_v0.1.0.zip) |
| 0.2.0 | 38 | 967 714 | [V0.2.0](Yautja_PREY_1719_DLC_v0.2.0.zip) |
| 0.3.0 | 38 | 99 640 | [V0.3.0](Yautja_PREY_1719_DLC_v0.3.0.zip) |
| 0.4.0 | 46 | 123 518 | [V0.4.0](Yautja_PREY_1719_DLC_v0.4.0.zip) |
| 0.5.0 | 53 | 146 480 | [V0.5.0](Yautja_PREY_1719_DLC_v0.5.0.zip) |
| 0.6.0 | 57 | 158 419 | [V0.6.0](Yautja_PREY_1719_DLC_v0.6.0.zip) |

Les V0.1.0 et V0.2.0 comprennent respectivement cinq et huit captures PNG du prototype. La [version V0.6.0 décompressée](../v0.6.0/) et son [outil de reconstruction](../tools/rebuild.py) permettent aussi de consulter les sources directement dans Git.

## Vérifier les téléchargements

Depuis ce dossier, vérifier les empreintes des six ZIP. La seconde commande contrôle également un téléchargement individuel avec la bibliothèque standard de Python.

```sh
sha256sum -c SHA256SUMS.txt
python3 -m zipfile -t Yautja_PREY_1719_DLC_v0.6.0.zip
```

Lors de l'import, le contrôle CRC a réussi pour les 249 fichiers. Les 227 entrées des manifestes SHA-256 internes des versions V0.2.0 à V0.6.0 ont été vérifiées. Les 32 pièces indépendantes accessibles ont chacune une copie identique, octet pour octet, dans le ZIP de leur version. Toutes les pièces nommées dans la conversation ont un fichier correspondant dans ces archives, y compris les copies de `README.md` numérotées au téléchargement. Pour les anciens envois devenus indisponibles individuellement, seul le rapprochement par nom et par version a pu être effectué.
