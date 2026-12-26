# SPEE 19 · Liaisons

[Télécharger le jeu, la carte mondiale, la bible et le classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-19-hors-ligne.zip)

![Sortie sur la dorsale](SPEE-Coque.png)

## Lancement

Extrais **toute** l’archive. Conserve les répertoires **Donnees** et **Medias** à côté de **SPEE.html**. Ouvre cette page dans un navigateur récent compatible WebGL 2, Web Crypto et IndexedDB. Si le navigateur restreint les fichiers locaux, lance le serveur suivant dans le dossier décompressé et ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de version, exporte **Expédition complète** dans la pause générale. Importe le fichier dans une copie et vérifie ta partie avant de reprendre.

Le jeu fonctionne hors connexion. Les fonds et les textures planétaires embarqués sont lus à la demande. Avec une connexion active, le zoom et l’approche terrestre activent par défaut les images Sentinel-2 cloudless 2016 d’EOX et la voirie OpenStreetMap via OpenFreeMap. Ces services reçoivent les numéros des tuiles consultées et l’adresse réseau. Les deux préférences sont indépendantes. Pour une session entièrement locale, coupe le réseau avant le lancement ou désactive ces sources avant de choisir un lieu.

## Sortir sur le vaisseau-mère

1. En vol libre hors saut, choisis **Passerelle à pied**. Confie les réserves à l’intendance dans les quartiers. Règle la gravité aux machines.
2. Prépare un renfort puis mets le masque et décompresse le sas. Pose le joint dans le caisson et choisis **Sortir sur la coque**.
3. Avance onze mètres vers l’optique et arrête-toi. Presse **E**, reste stable trois secondes. La longe mesure 19 m. Tu as 150 secondes d’air.
4. Presse **B** pour libérer les semelles, **Espace** ou **C** pour changer de hauteur et **H** pour stabiliser. Le bouclier se trouve trois mètres au-dessus du pont.
5. Après la propulsion, **R** te ramène au caisson. Repressurise le sas. Reviens à la passerelle et presse **E** devant la table pour reprendre le pilotage.

## Le premier quart

1. Rejoins le hangar. Dans **Plan du bord**, choisis **Quartiers**. La marche guidée cesse au premier mouvement manuel.
2. Prends le premier quart avec **E**. Forge la bague et fixe-la sur le verrou dans la soute.
3. Rejoins le cercle du retour. Présente la bague et attends le témoin. Confirme la gravure.
4. Rouvre le cercle après une reprise pour revoir la trace. La relecture ne verse aucun mérite supplémentaire.

![Optique alignée](SPEE-Relais.png)

## En vol

- Dans une mission par capsule, utilise **V** pour la vue du siège, **Espace** pour freiner et **C** pour plonger. Le freinage final reste assisté.
- Depuis le vaisseau-mère, ouvre les routes avec **Y** et vise **C0DE-2A7B-104F**. Amarre avec **E**. Entre avec **I**. Le comptoir permet de ravitailler le clan ou de commercer.
- Sur Terre, les relevés PLY actifs, la voirie et le terrain conditionnent les approches. La couverture dépend des données disponibles. La Terre reste protégée des excavations.
- Hors Terre, deux fronts de galerie qui se font face peuvent se rejoindre. Les régions et les chantiers utilisent des archives de taille bornée.

## Portes et passages

Le masque signale les portes praticables dans les 60 m. Les étages et les véhicules sont simulés. Les ponts utilisent les hauteurs disponibles. La Terre reste indestructible. Le rendu indirect des objets éloignés propose un repli WebGL. Les performances sur carte graphique physique restent à mesurer.

![Scène de contrôle en ville](SPEE-Terre.png)

Sur Mars et Europe, vise la paroi entre les arceaux et presse **O** pour relier deux galeries compatibles. Essaie **I** sur une exoplanète. Observe les déplacements d’animaux après un effondrement.

![Passage entre deux galeries sur Mars](SPEE-Galerie.png)

## Documents

- **SPEE-Bible.html** contient le chapitre 19, une coupe interactive, les quatre fiches de terrain de cette version.
- **SPEE-Carte.html** est un atlas d’étude autonome.
- **SPEE-19-suivi.xlsx** contient 36 feuilles avec 23 nouveaux contrôles manuels et les trois coordonnées du pont dorsal.
- **SPEE-Guide.txt** contient les raccourcis et le parcours de la version 19. Les deux extraits GeoJSON servent aux importations locales.
- **SHA256SUMS.txt** donne les empreintes des fichiers. Les dossiers Donnees et Medias sont des fragments du jeu.

[Sources du jeu et tests](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-19-liaisons)
