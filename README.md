# SPEE 16 · De quai en quai

[Télécharger le jeu, la carte mondiale, la bible et le classeur de suivi](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-16-hors-ligne.zip) · [Code source et tests](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-16-continuite)

![Passage en orbite au-dessus de Féraar](SPEE-Orbite.png)

## Lancement

Extrais **toute** l’archive. Conserve les répertoires **Donnees** et **Medias** à côté de **SPEE.html**. Ouvre cette page dans un navigateur récent compatible WebGL 2, Web Crypto et IndexedDB. Si le navigateur restreint les fichiers locaux, lance le serveur suivant dans le dossier décompressé et ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de version, exporte **Expédition complète** dans la pause générale. Importe le fichier dans une copie et vérifie ta partie avant de reprendre.

Le jeu fonctionne hors connexion. Les fonds et les textures planétaires embarqués sont lus à la demande. Avec une connexion active, le zoom et l’approche terrestre activent par défaut les images Sentinel-2 cloudless 2016 d’EOX et la voirie OpenStreetMap via OpenFreeMap. Ces services reçoivent les numéros des tuiles consultées et l’adresse réseau. Les deux préférences sont indépendantes. Pour une session entièrement locale, coupe le réseau avant le lancement ou désactive ces sources avant de choisir un lieu.

## Une livraison à essayer

1. Choisis **Vaisseau-mère**, ouvre les routes avec **Y** et entre l’adresse `C0DE-2A7B-104F`. Ouvre la fiche et engage le transit.
2. À l’arrivée, **E** amarre le vaisseau et **I** ouvre la station. Rejoins le fret puis interagis avec **E**. Charge la caisse scellée et note le nom du quai.
3. Ferme le comptoir avec **X**. **H** guide vers le sas. **E** ramène à bord et **E** quitte le quai. Dans **Y**, clique sur **Fret** puis confirme la route indiquée.
4. Amarre-toi à la destination et livre au fret. En vol libre interstellaire avec 75 % de charge ou moins, échange le bon contre 25 points.

![Une caisse scellée au départ du relais](SPEE-Fret.png)

## Explorer

- **SPEE-Bible.html** présente le chapitre 16, les commandes, les limites des données et 91 fiches.
- **SPEE-Carte.html** est un atlas d’étude autonome. La vue 3D du jeu gère les photos et rues distantes.
- **SPEE-16-suivi.xlsx** contient les 13 trajets du registre et une recette manuelle à remplir.
- **SPEE-Guide.txt** contient les raccourcis des chapitres précédents. Les deux extraits GeoJSON servent aux importations locales.
- **SHA256SUMS.txt** permet de vérifier les fichiers avec `sha256sum -c SHA256SUMS.txt`.

La Terre est protégée du forage. Sur les mondes solides compatibles, ouvre une galerie avant d’utiliser le forage dirigé. Les reliefs mesurés sont complétés par des détails procéduraux. Les maillages PLY importés sont visuels.

![Chantier sous la glace d’Europe](SPEE-Galerie.png)

Données terrestres embarquées NASA, NOAA et Natural Earth. [EOxCloudless](https://cloudless.eox.at) par EOX IT Services GmbH, données Copernicus Sentinel modifiées de 2016, CC BY 4.0. [OpenFreeMap](https://openfreemap.org/), © OpenMapTiles, [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0. Voir les crédits du jeu pour les autres sources.
