# Méridiens · SPEE 21

[Télécharger le jeu hors ligne](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-21-hors-ligne.zip) · [Lire le chapitre 21](../spee/SPEE_Meridiens_21.md) · [Consulter les crédits et les résolutions](../spee/SPEE_Terre_Sources_21.md) · [Ouvrir le classeur de suivi](SPEE-21-suivi.xlsx)

## Lancement

Extraire le ZIP entier. Garder les dossiers `Donnees` et `Medias` à côté de `SPEE.html`. Ouvrir `SPEE.html` dans un navigateur récent doté de WebGL 2, IndexedDB, Web Crypto et DecompressionStream. Si les fichiers locaux sont restreints, lancer la commande suivante dans le dossier décompressé et ouvrir [le jeu local](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la sauvegarde à un profil et une adresse. Exporter son expédition avant de changer de version. Les systèmes en réserve des grandes expéditions voyagent dans le fichier `.spee`. Garder le fichier entier.

Les neuf points de départ sont facultatifs. Dans la pause, choisir **Importer un fichier**, un fichier JSON du dossier `Departs`, puis **Créer et charger la copie**. Les trois premiers exercices vérifient également la reprise des sauvegardes du chapitre précédent.

| Départ | Premier contrôle en jeu |
|---|---|
| 01 · Bâbord | Dégager le secouriste et vérifier la mise en remorque. |
| 02 · Tribord | Effectuer le même contrôle sur le rail opposé. |
| 03 · Faucon | Ouvrir le bracelet avec 7, sélectionner la machine avec 6 et suivre sa reconnaissance. |
| 04 · Speeder | Ouvrir la formation au quai. Charger le capteur avant de monter. |
| 05 · Capitale | Entrer dans la forge, rejoindre un artisan puis retrouver la rue. |
| 06 · Relais | Consulter la halte et repérer les sites de la région sur le plan. |
| 07 · Infirmerie | Examiner les deux blessures et les choix de traitement. |
| 08 · Vivarium | Vérifier les pensionnaires et l’œuf, puis entrer dans la lice. |
| 09 · Appel | Rejoindre le transport en détresse et freiner avant l’amarrage. |

## Compilation et vérification

Utiliser la version de Node du projet, les dépendances verrouillées et un dossier de sortie neuf. Le constructeur lit les données compilées du dépôt. Les services de détail connectés restent facultatifs.

```sh
node scripts/build-spee-offline.mjs out/spee --stream
node --experimental-strip-types scripts/qa-spee-planet-world.mjs out/spee/SPEE-Carte.html
node --experimental-strip-types scripts/spee-planet-profile.mjs > out/spee/profils.html
node scripts/build-spee-21-starts.mjs out/spee/Departs
node scripts/qa-spee-starts-21.mjs out/spee/SPEE.html
node scripts/pack-spee-pages.mjs out/spee out/spee-portable
```

La dernière commande écrit les deux pages compressées et les fragments du dossier `Donnees`. Recopier les dossiers `Medias` et `Departs` depuis la compilation normale. Le carnet illustré, les captures et les cartes d’exemple sont fournis dans la [branche de diffusion](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-21-hors-ligne).

Pour contrôler un paquet **complet** après extraction, passer son dossier à `node scripts/qa-spee-delivery-21.mjs`. Définir `SPEE_QA_CHROMIUM_PATH` si Chromium est installé hors de Playwright. La variable facultative `SPEE_QA_CAPTURE` donne le dossier des captures. Les essais utilisent un profil temporaire et bloquent les requêtes externes.

Le classeur se régénère avec `python3 scripts/build-spee-21-tracker.py` et openpyxl. Le script vérifie les empreintes des 3 642 fragments géographiques, les références du [parcours de 54 essais](parcours-21.json) et les feuilles antérieures avant l’écriture. Les cases vierges sont destinées aux essais sur machine de jeu.

## Points de contrôle de la première diffusion

Le [paquet du 29 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/591547751d85aebfbb7a65df32ba347c86408873) contient 3 801 fichiers. Ils ont été comparés un à un après téléchargement du ZIP. `SHA256SUMS.txt` permet de répéter la vérification avec `sha256sum -c SHA256SUMS.txt`. Les scripts de démarrage et le navigateur ont contrôlé les neuf copies. Les dix coupes distinguent les terres sèches et les eaux, y compris les niveaux négatifs. Le navigateur a vérifié la mer Morte à −422 m, la Caspienne à −28 m et le sol sec de la vallée de la Mort à −85,3 m.

Les captures proviennent du jeu exécuté dans Chromium. Le rendu logiciel permet de contrôler les interactions et le placement de l’interface. Les performances sur carte graphique physique, la couverture locale des fournisseurs et la fidélité des intérieurs générés nécessitent des contrôles distincts.
