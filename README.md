# SPEE 20 · Horizons

[Télécharger le jeu, la carte mondiale, la bible et le classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-20-hors-ligne.zip)

![Opération de secours à bâbord](SPEE-Coque.png)

## Lancement

Extrais **toute** l’archive. Conserve les répertoires **Donnees** et **Medias** à côté de **SPEE.html**. Ouvre cette page dans un navigateur récent compatible WebGL 2, Web Crypto et IndexedDB. Si le navigateur restreint les fichiers locaux, lance le serveur suivant dans le dossier décompressé et ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de version, exporte **Expédition complète** dans la pause générale. Importe le fichier dans une copie et vérifie ta partie avant de reprendre.

Le jeu fonctionne hors connexion. Les fonds et les textures planétaires embarqués sont lus à la demande. Avec une connexion active, le zoom et l’approche terrestre activent par défaut les images Sentinel-2 cloudless 2016 d’EOX et la voirie OpenStreetMap via OpenFreeMap. Ces services reçoivent les numéros des tuiles consultées et l’adresse réseau. Les deux préférences sont indépendantes. Pour une session entièrement locale, coupe le réseau avant le lancement ou désactive ces sources avant de choisir un lieu.

## Essayer une mission

Le dossier [Departs](Departs) contient trois sauvegardes de démonstration pour le profil local. Ouvre la pause, choisis **Importer un fichier**, sélectionne un des fichiers JSON et clique sur **Créer et charger la copie**. La partie d’origine reste disponible.

| Fichier | Point de départ | Premier geste |
| --- | --- | --- |
| 01-Babord.json | Harnais à 46 m | Presse E et reste immobile trois secondes |
| 02-Tribord.json | Harnais à 63 m | Presse E puis rejoins le canon à 92 m |
| 03-Faucon.json | Chasse à pied sur une exoplanète | Presse 7 puis 6 sur la page Machines |

Les secours commencent après préparation du sas avec un renfort. Ils sont indépendants. Voir [les commandes des trois exercices](Departs/Lire-avant-de-jouer.txt).

## Secours en vol

1. Dans le hangar, prends le vaisseau-mère et passe sur la passerelle à pied en vol libre. Confie les réserves à l’intendance dans les quartiers. Vérifie la gravité aux machines.
2. Prépare un renfort, mets le masque et décompresse le sas. Dans le caisson pose le joint puis choisis **Sortir sur la coque**.
3. Rejoins la voie **G** à bâbord ou **F** à tribord. Avance avec **Z** ou **W**. Le harnais se trouve à 46 ou 63 mètres. Quand le secouriste arrive, arrête-toi, presse **E** et reste immobile trois secondes.
4. Le secouriste ramène le blessé. Contrôle les prises du canon et du propulseur à 92 et 152 mètres. **B** détache les semelles, **H** stabilise et **R** rappelle le chariot.

![Retour vers la trappe](SPEE-Remorquage.png)

## En chasse

Sur une exoplanète à pied, ouvre le bracelet avec **7**. Lance le faucon dans *Machines* avec **6**. Ouvre de nouveau le bracelet puis passe à *Expédition* avec **Tab**. Choisis **8** pour reconnaître, **9** pour escorter ou **0** pour surveiller. Les quatre premières touches déploient la cosse, le gaz, les menottes et le brouilleur.

![Troisième page du bracelet](SPEE-Bracelet.png)

Le menu de pause propose **Mémoire des mondes** dès que des travaux ou des habitats ont été enregistrés. La réserve des systèmes inactifs atteint au maximum 6 Mio et 192 pages. L’export de mission ne comprend pas le registre local des avaries.

## Terre et performances

Le globe entier reste sélectionnable et protégé. Les cinq districts intégrés réunissent 355 plans de jeu possibles, dont 271 irréguliers. Sur place, **M** affiche les portes compatibles. Ces intérieurs sont fictifs. L’anticipation des fichiers photogrammétriques s’applique aux relevés locaux disponibles.

![Traversée dans la scène de contrôle](SPEE-Terre.png)

Le rendu indirect de six familles de surfaces peut se replier sur WebGL. Les mesures sur carte graphique physique restent à effectuer.

## Fichiers

- **SPEE-Bible.html** contient le chapitre 20, la coupe interactive et les cinq fiches de terrain de cette version.
- **SPEE-Carte.html** est un atlas d’étude autonome.
- **SPEE-20-suivi.xlsx** contient 38 feuilles, dont les 27 nouveaux contrôles manuels et les dix commandes de la troisième page.
- **SPEE-Guide.txt** contient les raccourcis et les étapes de cette version. Les deux extraits GeoJSON servent aux importations locales.
- **SHA256SUMS.txt** donne les empreintes des fichiers. Les dossiers Donnees et Medias sont des fragments du jeu.

Données dérivées de [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0. [Accès aux données routières et reproduction](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/codex/spee-20-horizons/docs/spee-livraison/terre-20.md).

[Sources du jeu et tests](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-20-horizons)
