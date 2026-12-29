# SPEE 21 · Méridiens

[Télécharger le jeu, les neuf départs, la carte, la bible et le classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-21-hors-ligne.zip)

![Au guidon du Hunter Speeder dans les marais](SPEE-Speeder.png)

## Premier départ

1. Extrais **tout** le ZIP dans un même dossier. Laisse **Medias** et **Donnees** à côté de **SPEE.html**.
2. Ouvre **SPEE.html** dans un navigateur récent doté de WebGL 2, IndexedDB, Web Crypto et DecompressionStream.
3. Depuis la pause, sélectionne **Importer un fichier**. Choisis l’un des [neuf départs facultatifs](Departs/Lire-avant-de-jouer.txt), puis **Créer et charger la copie**. Tu peux aussi partir avec ta propre expédition.

Si ton navigateur limite les fichiers locaux, lance la commande suivante dans le dossier décompressé puis ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe chaque partie à une adresse et à un profil. Avant de changer de version, d’adresse ou d’ordinateur, exporte ton expédition depuis la pause. Pour les grandes parties, conserve le fichier **.spee** entier. Importe la copie et contrôle tes réserves avant de supprimer l’ancienne partie.

## Trois points d’entrée

| Départ | À faire |
|---|---|
| 04 · Speeder | Lis les consignes, charge le capteur avant de monter, teste le freinage et passe les deux gués. V alterne le guidon et la vue arrière. |
| 05 · Capitale | Franchis le seuil avec E et cherche un artisan. Sors et consulte le plan avec P. |
| 09 · Appel | Pilote jusqu’au transport et freine vers 180 m. Quand la vitesse et la distance le permettent, M engage l’amarrage. Explore le pont. |

![Au-dessus de la Seine, volumes urbains estimés hors connexion](SPEE-Terre.png)

## De l’orbite au sol

Depuis l’atlas, entre dans le vol planétaire et ouvre la carte avec **P**. Sélectionne un lieu ou indique des coordonnées. Les données détaillées se chargent autour de ta position. Les villes hors ligne sont estimées à partir des mesures de densité et de hauteur du bâti. Les bâtiments, les intérieurs, les véhicules et les habitants comportent des parties générées. La Terre reste protégée.

La carte embarquée et le jeu fonctionnent hors connexion. Quand le réseau est actif, l’approche et le zoom peuvent demander des tuiles de relief, des images et des plans aux services de carte. Il s’agit notamment de Sentinel-2 cloudless d’EOX, OpenAerialMap, des services nationaux d’orthophotographie, du relief Terrarium, d’OpenStreetMap via OpenFreeMap et d’Overture. Les serveurs concernés reçoivent l’adresse réseau et les requêtes correspondant aux zones consultées. Pour rester entièrement hors ligne, coupe le réseau avant le lancement.

## Dans le dossier

- **SPEE-Bible.html** présente le chapitre 21, les commandes, les sources et 18 captures du jeu. Explore les dix coupes de terrain puis vérifie la position du poser dans le simulateur.
- **SPEE-Carte.html** permet de sonder le relief mondial localement.
- **SPEE-21-suivi.xlsx** contient 45 feuilles dont cinq parcours de vérification et le relevé des données géographiques.
- **SHA256SUMS.txt** permet de contrôler les fichiers après extraction. Sur un système équipé de sha256sum, exécute `sha256sum -c SHA256SUMS.txt` dans le dossier.
- Les plans **Larvotto.geojson** et **Riviera.geojson** sont des exemples d’import local.

[Code source et documentation](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-21-meridiens) · [Données terrestres, résolutions et crédits](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/codex/spee-21-meridiens/docs/spee/SPEE_Terre_Sources_21.md)
