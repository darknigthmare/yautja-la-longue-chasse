# SPEE 17 · Sillage

[Télécharger le jeu, la carte mondiale, la bible et le classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-17-hors-ligne.zip)

![Forge du bord](SPEE-Forge.png)

## Lancement

Extrais **toute** l’archive. Conserve les répertoires **Donnees** et **Medias** à côté de **SPEE.html**. Ouvre cette page dans un navigateur récent compatible WebGL 2, Web Crypto et IndexedDB. Si le navigateur restreint les fichiers locaux, lance le serveur suivant dans le dossier décompressé et ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de version, exporte **Expédition complète** dans la pause générale. Importe le fichier dans une copie et vérifie ta partie avant de reprendre.

Le jeu fonctionne hors connexion. Les fonds et les textures planétaires embarqués sont lus à la demande. Avec une connexion active, le zoom et l’approche terrestre activent par défaut les images Sentinel-2 cloudless 2016 d’EOX et la voirie OpenStreetMap via OpenFreeMap. Ces services reçoivent les numéros des tuiles consultées et l’adresse réseau. Les deux préférences sont indépendantes. Pour une session entièrement locale, coupe le réseau avant le lancement ou désactive ces sources avant de choisir un lieu.

## Le premier quart

1. Rejoins le hangar. Dans **Plan du bord**, choisis **Quartiers**. La marche guidée cesse au premier mouvement manuel.
2. Prends le premier quart avec **E**. Forge la bague et fixe-la sur le verrou dans la soute.
3. Rejoins le cercle du retour. Présente la bague et attends le témoin. Confirme la gravure.
4. Rouvre le cercle après une reprise pour revoir la trace. La relecture ne verse aucun mérite supplémentaire.

![Le cercle du retour](SPEE-Cercle.png)

## En vol

- Dans une mission par capsule, utilise **V** pour la vue du siège, **Espace** pour freiner et **C** pour plonger. Le freinage final reste assisté.
- Depuis le vaisseau-mère, ouvre les routes avec **Y** et vise **C0DE-2A7B-104F**. Amarre avec **E**. Entre avec **I**. Le comptoir permet de ravitailler le clan ou de commercer.
- Sur Terre, les relevés PLY actifs, la voirie et le terrain conditionnent les approches. La couverture dépend des données disponibles. La Terre reste protégée des excavations.
- Hors Terre, deux fronts de galerie qui se font face peuvent se rejoindre. Les régions et les chantiers utilisent des archives de taille bornée.

## Documents

- **SPEE-Bible.html** contient le chapitre 17, une coupe interactive, 96 fiches et les références.
- **SPEE-Carte.html** est un atlas d’étude autonome.
- **SPEE-17-suivi.xlsx** contient 32 feuilles avec 19 nouveaux contrôles manuels et les 39 cotations du registre.
- **SPEE-Guide.txt** contient les raccourcis et les guides précédents. Les deux extraits GeoJSON servent aux importations locales.
- **SHA256SUMS.txt** donne les empreintes des fichiers. Les dossiers Donnees et Medias sont des fragments du jeu.

[Sources du jeu et tests](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-17-sillage)
