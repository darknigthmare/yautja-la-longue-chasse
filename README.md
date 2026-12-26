# SPEE 18 · Traversées

[Télécharger le jeu, la carte mondiale, la bible et le classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-18-hors-ligne.zip)

![Salle des machines](SPEE-Machines.png)

## Lancement

Extrais **toute** l’archive. Conserve les répertoires **Donnees** et **Medias** à côté de **SPEE.html**. Ouvre cette page dans un navigateur récent compatible WebGL 2, Web Crypto et IndexedDB. Si le navigateur restreint les fichiers locaux, lance le serveur suivant dans le dossier décompressé et ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de version, exporte **Expédition complète** dans la pause générale. Importe le fichier dans une copie et vérifie ta partie avant de reprendre.

Le jeu fonctionne hors connexion. Les fonds et les textures planétaires embarqués sont lus à la demande. Avec une connexion active, le zoom et l’approche terrestre activent par défaut les images Sentinel-2 cloudless 2016 d’EOX et la voirie OpenStreetMap via OpenFreeMap. Ces services reçoivent les numéros des tuiles consultées et l’adresse réseau. Les deux préférences sont indépendantes. Pour une session entièrement locale, coupe le réseau avant le lancement ou désactive ces sources avant de choisir un lieu.

## La relève

1. Prends le vaisseau-mère. En dérive ou lors d’un saut déjà engagé, choisis **Passerelle à pied**.
2. Rejoins les **Machines** et confie une plaque au mécanicien. Après 14 secondes de jeu, prends le chemin du sas.
3. Décompresse, installe le joint dans le caisson puis reviens dans le sas pour repressuriser. Change tes armes à l’armurerie et consulte les archives.
4. Choisis **Passerelle** puis presse **E** devant la table pour reprendre le pilotage.

## Le premier quart

1. Rejoins le hangar. Dans **Plan du bord**, choisis **Quartiers**. La marche guidée cesse au premier mouvement manuel.
2. Prends le premier quart avec **E**. Forge la bague et fixe-la sur le verrou dans la soute.
3. Rejoins le cercle du retour. Présente la bague et attends le témoin. Confirme la gravure.
4. Rouvre le cercle après une reprise pour revoir la trace. La relecture ne verse aucun mérite supplémentaire.

![Armurerie du bord](SPEE-Armurerie.png)

## En vol

- Dans une mission par capsule, utilise **V** pour la vue du siège, **Espace** pour freiner et **C** pour plonger. Le freinage final reste assisté.
- Depuis le vaisseau-mère, ouvre les routes avec **Y** et vise **C0DE-2A7B-104F**. Amarre avec **E**. Entre avec **I**. Le comptoir permet de ravitailler le clan ou de commercer.
- Sur Terre, les relevés PLY actifs, la voirie et le terrain conditionnent les approches. La couverture dépend des données disponibles. La Terre reste protégée des excavations.
- Hors Terre, deux fronts de galerie qui se font face peuvent se rejoindre. Les régions et les chantiers utilisent des archives de taille bornée.

## Ponts et galeries

Les ponts et les chemins jusqu’aux toits dépendent des données présentes. Les hauteurs des ponts sont estimées. Sur Mars et Europe, vise une paroi de galerie reliée pour percer une branche latérale avec **J**. Sur les exoplanètes, utilise **B**. Le journal conserve les traces écologiques de 128 régions.

![Une branche sur Mars](SPEE-Galerie.png)

## Documents

- **SPEE-Bible.html** contient le chapitre 18, une coupe interactive, 101 fiches et les références.
- **SPEE-Carte.html** est un atlas d’étude autonome.
- **SPEE-18-suivi.xlsx** contient 34 feuilles avec 19 nouveaux contrôles manuels et les 13 repères du bord.
- **SPEE-Guide.txt** contient les raccourcis et les guides précédents. Les deux extraits GeoJSON servent aux importations locales.
- **SHA256SUMS.txt** donne les empreintes des fichiers. Les dossiers Donnees et Medias sont des fragments du jeu.

[Sources du jeu et tests](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-18-traversees)
