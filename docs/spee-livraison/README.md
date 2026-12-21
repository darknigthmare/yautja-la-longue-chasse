# SPEE · De la Terre aux 29 autres mondes solides

Cette version expérimentale ajoute **SPEE · Terre 3D** au menu de jeu. La branche de préparation V13 range cette entrée dans **Modes de jeu**. La version antérieure du menu la présente directement. La campagne conserve sa propre progression. Le [Hunter Speeder](../hunter-speeder.md) reste disponible dans les Marais Luminescents.

## Livraison 15 · Horizons

La [bible SPEE 15](bible-spee-15.md) donne les commandes par situation, les limites de la simulation et les étapes à vérifier dans le [classeur de suivi](SPEE-15-suivi.xlsx).

- **La Terre est protégée.** Les anciens creux restent visibles. Explore les [cinq couloirs de migration](ecosystemes.md) ou ouvre la pause pour choisir le [relief et les photos aériennes](terre-uhd.md).
- Sur les [29 autres mondes solides du système solaire](extraction-solaire.md), à pied, **N** creuse une fosse et **J** ouvre ou prolonge une galerie. Au front de taille, **N** ou **J** retire les gravats.
- Sur les [mondes interstellaires](galeries.md), à pied, **B** ouvre une galerie, **G** fore ou déblaye. Ouvre **Faune** pour observer les [effets du forage sur la vie locale](biospheres.md).
- La qualité du rendu ajuste le [volume des nuages et la houle](atmosphere.md). Pour une machine peu puissante, commence par **Économie**.

```sh
python3 scripts/build-spee-15-tracker.py
node scripts/build-spee-offline.mjs out/spee
node --experimental-strip-types scripts/qa-spee-planet-world.mjs out/spee/SPEE-Carte.html
SPEE_QA_GALLERIES=1 node scripts/qa-spee-mondes.mjs out/spee/SPEE.html
```

## Historique de la livraison 14 · Les pistes de Féraar

Dans le [chapitre 14](bible-spee-14.md), suis le parcours de l’Okavango au relais de Féraar. Le [classeur](SPEE-14-suivi.xlsx) conserve le suivi historique et détaille les étapes des nouveaux contrats.

- Sur Terre, le [registre](crues-contrats.md) donne accès aux enquêtes, aux trois épreuves d’honneur et aux traversées à crue. La commande de forage terrestre de cette version est retirée depuis la livraison 15.
- Dans l’espace, **Y** ouvre les [routes](univers.md). Saisis `C0DE-2A7B-104F`, ouvre la fiche et engage le transit. **E** amarre, **I** entre dans la [station](stations.md).
- Après avoir quitté le quai, vise une planète solide. **J** engage le saut, **N** l’approche et **E** la pose puis la sortie. Sur ces [mondes extérieurs](exoplanetes.md), **G** fore le sol.
- Le survol exploite [quatre grilles supplémentaires](autres-reliefs.md). En pause terrestre, **Affichage et performances** donne accès aux [compteurs de visibilité](visibilite.md).

```sh
python3 scripts/build-spee-14-tracker.py
node scripts/build-spee-offline.mjs out/spee
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-enquete.mjs out/spee/SPEE.html
node scripts/qa-spee-mondes.mjs out/spee/SPEE.html
node --experimental-strip-types scripts/qa-spee-visibility.mjs
node scripts/qa-spee-gpu.mjs
SPEE_TEST_WEBGPU=1 node scripts/qa-spee-gpu.mjs
```

## Livraison 13 · De l’Okavango à Nivalis

Le [chapitre 13](bible-spee-13.md) et le [classeur de suivi](SPEE-13-suivi.xlsx) séparent les actions jouables des références aux contrats de campagne.

- **Y** ouvre le Registre depuis l’atlas ou le vol terrestre. Depuis le vaisseau-mère en orbite terrestre, ouvre **Y → Registre Terre** pour viser l’un des 20 sites sans translation automatique.
- **Y → Nivalis** lance une [traversée interstellaire](vol-interstellaire.md). Pilote en suivant les [indices de mouvement](parallaxe-spatiale.md), amarre-toi avec **E** et accepte un contrat. **K** revient dans le système solaire.
- [Survole la Lune ou Mars](survol-lune-mars.md) sur les [grilles NASA](altimetrie-lune-mars.md). Pour rejoindre le hangar, active le [couloir manuel](amarrage-manuel.md) avec **U** à proximité du sas.
- Sur Terre, **U** ouvre le plan des [bases modulaires](bases-terrestres.md). Depuis la pause générale, **Expédition complète** exporte ensemble la mission, le matériel, les bases et le Registre.

Pour reconstruire les données terrestres et le suivi depuis un dépôt complet, utilise Python avec openpyxl et les dépendances Node installées. La fiche d’altimétrie précise les deux produits PDS requis pour reconstruire les grilles.

```sh
python3 scripts/import-spee-earth.py
python3 scripts/build-spee-tracker.py
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-frontiers.mjs out/spee/SPEE.html
node scripts/qa-spee-bay.mjs out/spee/SPEE.html
node scripts/qa-spee-portable.mjs out/spee/SPEE.html
```

## Livraison 12 · Du hangar à l’hypersaut

Le [chapitre 12 de la bible](bible-spee-12.md) décrit le pilotage libre des deux appareils. La sélection d’un point terrestre ordinaire sert de repère. Pour une descente entièrement guidée, active le guidage dans le panneau d’insertion ou demande une approche depuis la carte en cours de vol.

- Pour l’[hypersaut](voyage-heliocentrique.md), ouvre Vaisseau-mère et presse **J** vers la Lune. **B** active l’impulsion dirigée, **X** interrompt ou freine et **K** change de repère. **V** alterne [les deux vues](vol-heliocentrique.md).
- En navette, maintiens **C** pour descendre et **Espace** pour remonter. À 120 km, [le vol terrestre](vol-planete.md) et le vol orbital transmettent la position et le vecteur vitesse.
- Pour la [prospection orbitale](prospection-spatiale.md), ralentis près de la Terre puis utilise **L** et **G**. **U** ouvre l’[atelier](equipement-terrain.md) sur Terre ou au hangar.

Ces scénarios de contrôle se jouent dans Chromium avec les commandes visibles du jeu autonome.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-navigation.mjs out/spee/SPEE.html
node scripts/qa-spee-manual.mjs out/spee/SPEE.html
node scripts/qa-spee-space-survey-ui.mjs out/spee/SPEE.html
```

## Historique de la livraison 11 · Deux vaisseaux, une Terre

Le [chapitre 11 de la bible](bible-spee-11.md) décrit le vol continu depuis la [passerelle](vaisseau-mere.md), le choix d’un point terrestre et la récupération dans le sas.

1. **Vaisseau-mère** donne la main à la passerelle. **E** stabilise le vaisseau et rejoint le hangar. Sans mission, la navette sort en vol libre. Une sélection explicite conserve le parcours guidé de la livraison 10.
2. **P** ouvre la Terre depuis l’espace. Vise au clic ou par GPS, puis choisis **Mettre le cap** ou **Descendre ici**. L’[atlas](globe-detail.md) propose des images Sentinel-2 et les [tuiles OpenFreeMap](tuiles-osm.md) sur activation explicite.
3. En navette, **H** appelle le guidage d’amarrage. À pied, **H** appelle le [treuil](vol-planete.md). **Vers l’espace** rejoint le vol spatial après la mise à bord.

Pour contrôler l’aller-retour depuis le fichier autonome avec Chromium, utilise les commandes suivantes.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-space.mjs out/spee/SPEE.html
node scripts/qa-spee-globe-detail.mjs
```

## Livraison 10 · Du hangar à la surface

Le [chapitre 10 de la bible](bible-spee-10.md) suit une sortie au départ du vaisseau de clan.

1. Choisis la destination et l’insertion sur l’atlas. Rejoins le hangar. Avance au centre de la rampe et presse **E** pour t’asseoir.
2. Lis le nom du site dans le [cockpit](cockpit.md). **E** lance la sortie. La caméra suit les moteurs pendant les 7,5 s de dégagement du sas. **X** rappelle la navette au berceau.
3. La descente s’enchaîne sur le site sélectionné. Une nouvelle partie commence à ×1. **F** accélère la traversée. En vaisseau, **V** rend la vue du pilote dès le vol libre. **E** amorce la pose et **E** ouvre ensuite la rampe.
4. Dans **Terre entière**, importe des [fichiers HGT ou Terrarium](dem-planete.md), observe les [loups et les jeunes](ecologie-planete.md), puis appelle la navette avec **H** à pied. Le [pilote](coque-planete.md) s’attache au [treuil](vol-planete.md) si les conditions le permettent.

Pour reproduire les deux parcours dans Chromium, construis le fichier autonome comme indiqué en fin de page.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-launch.mjs out/spee/SPEE.html
node scripts/qa-spee-recall.mjs out/spee/SPEE.html
```

## Livraison 9 · Terre vivante

Le [chapitre 9 de la bible](bible-spee-9.md) relie quatre parcours à l’échelle de la Terre.

1. **Approche urbaine.** Depuis **Terre entière**, utilise **P** pour rejoindre New York ou Singapour. La [ville](ville-planete.md) accueille les [tuiles OSM locales](tuiles-osm.md). À bord, ouvre **Échap** pour sélectionner les routes, les bâtiments et les [dalles HGT](dem-planete.md). Mapzen et OpenFreeMap sont facultatifs et coupés par défaut.
2. **Pistage.** **Finnmark** vise le passage prévu de huit rennes à l’heure de jeu. Observe les [cinq espèces terrestres](faune-planete.md) et compare les traces avec leur auteur. Les [réactions et les migrations](ecologie-planete.md) suivent le temps simulé.
3. **Masque.** En vue rapprochée, **L** lance la lecture du [brassard](coque-planete.md). **K** ouvre le [carnet](carnet-planete.md). Les scans, photos et relevés des 24 dernières entrées persistent dans le navigateur.
4. **Opération.** Depuis Monaco, **O** engage la [descente continue](vol-planete.md). Après la sortie, **O** rejoint le poste. Une fois arrêté, **O** valide le relevé et déclenche la remontée à 408 km. **X** interrompt. Les procédures du hangar restent disponibles depuis l’atlas.

Le relief de base couvre la planète. La résolution des détails dépend des sources disponibles. Les sept repères urbains embarqués sont des extraits. **SPEE-Carte.html** ajoute au relevé des eaux un trajet interactif de 28,19 km dans le Finnmark.

### Essais hors connexion

Construire d’abord le fichier autonome comme indiqué en fin de page. Les scénarios Chromium utilisent les commandes du joueur. Le dernier requiert la [tuile de test de Berlin](https://github.com/mapbox/vector-tile-js/blob/main/test/fixtures/14-8801-5371.vector.pbf) fournie séparément. La hauteur de 987 m de ce scénario est une donnée synthétique.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-operation.mjs out/spee/SPEE.html
node scripts/qa-spee-planet-chart.mjs
node scripts/qa-spee-planet-dem.mjs
node --experimental-strip-types scripts/qa-spee-planet-world.mjs out/spee/SPEE-Carte.html
node scripts/qa-spee-atlas.mjs out/spee/SPEE-Carte.html
node scripts/qa-spee-tiles.mjs out/spee/SPEE.html /chemin/14-8801-5371.vector.pbf
```

## Livraison 8 · Les eaux intérieures

Le [chapitre 8 de la bible](bible-spee-8.md) suit une reconnaissance au Léman, depuis le survol jusqu’à la mission locale. L’échelle des distances reste 1:1 sur tout le globe. Les [côtes](cote-planete.md), les [lacs](lacs-planete.md) et les [tracés fluviaux](fleuves-planete.md) couvrent le monde avec la précision de la cartographie Natural Earth. Le niveau d’eau et la présence d’eau sont deux informations distinctes. Les largeurs fluviales sont simulées.

1. Dans **Terre entière**, ouvre **P**. Sélectionne **Léman**, **Seine** ou **Titicaca**. Lance le guidage puis **N**. L’eau sous la coque interdit la pose. Tu peux aussi saisir des coordonnées ou choisir un point quelconque.
2. Rouvre **P** et choisis **Trouver une rive**. Le [plan de vol](geodesie-planete.md) montre la proposition sur une carte locale interactive. Contrôle les appuis, puis lance le guidage pour rejoindre le point. **E** pose la coque et fait sortir le pilote.
3. **R** ramène à la coque. **E** rembarque. Choisis **Préparer une mission ici** pour passer à l’atlas sur un point admissible. Le [terrain local](surface-planete.md) de type `~8` tient compte des berges jusque dans les tests de marche, de pose et d’extraction. Le signet du vol libre dispose d’une [migration depuis SPEE 7](vol-planete.md).

Les grilles régionales intégrées concernent la Riviera et Vaduz. Le [préparateur HGT](dem-planete.md) permet d’ajouter des données avec leur attribution avant la compilation. L’[atlas interactif autonome](surface-planete.md) complète le jeu. Les deux fichiers HTML fonctionnent séparément.

Pour vérifier l’insertion complète depuis le Léman dans la compilation autonome, utilise Chromium avec WebGL 2.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=work/qa-hydro node scripts/qa-spee-hydro.mjs out/spee/SPEE.html
```

## Livraison 7 · Terre entière

Le [chapitre 7 de la bible](bible-spee-7.md) explique le voyage continu, la reconnaissance au masque et les limites des sources. Le mode **Terre entière** est accessible depuis l’atlas terrestre et depuis une orbite terrestre active. Il possède un signet local indépendant des missions.

1. Appuie sur **P**, choisis une destination sur la [carte WGS84](geodesie-planete.md), puis lance le guidage. **F** règle l’allure. Le [vol libre](vol-planete.md) permet aussi de se déplacer avec ZQSD ou WASD, Espace et C. Les flèches ou le glissement changent le regard.
2. **J** avance au prochain midi éclairé. **N** descend jusqu’à 12 m maximum et **E** pose la coque puis fait sortir le pilote. **V** change la vue. **M**, **T** et **G** commandent le masque, la thermique et le camouflage. **I** ouvre la photo puis **E** exporte une image PNG. **Échap** revient au vol ou ouvre la pause.
3. **R** retrace le chemin vers [la coque](coque-planete.md). **E** permet de remonter à bord. **H** vise 408 km puis 20 000 km au second ordre après stabilisation. **X** interrompt la manœuvre.
4. **Préparer une mission ici** transfère le point terrestre à l’atlas. Le [sol mondial](surface-planete.md) est repris par ces missions hors données régionales. La bande d’insertion et les obstacles sont préparés au chargement du secteur. Les anciens points GPS gardent leur générateur. Le signet du vol libre ne fait pas partie des exports de mission.

La [grille de relief](relief-planete.md), les [couronnes de terrain](sol-planete.md) et le [rendu](rendu-planete.md) couvrent le globe entier avec une précision variable. Les matériaux et les détails locaux sont simulés. Le jeu ne contient pas une copie de toutes les rues et de tous les bâtiments du monde.

Pour contrôler l’itinéraire Monaco–Sahara hors connexion dans une compilation autonome, utilise une installation de Chromium avec WebGL 2.

```sh
node scripts/build-spee-offline.mjs out/spee
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-planet.mjs out/spee/SPEE.html
```

## Livraison 6 · Sous le viaduc

Le [nouveau chapitre de la bible](bible-spee-6.md) décrit le franchissement, les règles de rappel et le retour sur Verdant.

1. Sur Terre, choisis **Missions régionales → Larvotto · Sous le viaduc** ou ouvre **Échap → Sous le viaduc** avant le départ. Ce site utilise le vaisseau. Dans le hangar, avance au siège, puis confirme avec **E** au siège, dans le cockpit et en orbite. **F** accélère la descente. En vol libre, **E** lance le posé et **E** te fait descendre par la rampe.
2. Sur le [plan des deux niveaux](viaduc-plan.md), rejoins le numéro 1. **R** suit le tracé et **F** accélère la marche guidée. À moins de 2,5 m de la balise, **E** valide. Continue au nord et descends par l’est pour faire de même sous le tablier. Le [pont en 3D](viaduc-3d.md) reprend un [axe routier réel](viaduc-osm.md). Les [hauteurs et accès](viaduc-physique.md) sont simulés.
3. En contrebas, **H** sonde le dégagement du [treuil](treuil.md). Suis le repère vert ou utilise **R** pour rejoindre la sortie balisée. **H** rappelle le vaisseau sur une verticale libre. **X** interrompt son approche avant l’accrochage. Confirme l’amarrage en orbite et dépose le rapport avec **E** à la borne du hangar.
4. Sur Verdant, **N** active les pistes croisées à pied. **Échap → Verdant · Mémoire du troupeau** donne le bilan des vingt individus. Deux d’entre eux produisent les empreintes lisibles. Le [troupeau](troupeau.md) mémorise les rencontres entre les sorties.

Dans **Échap → Affichage et performances**, suis le chargement des [façades de la Riviera](facades-progressives.md). Les missions des versions précédentes restent sélectionnables.

## Livraison 5 · Trois escales, deux pistes

Le [nouveau chapitre de la bible](bible-spee-5.md) décrit les deux missions, les repères visuels et les étapes de qualification. Les [approches en vaisseau, la capsule et le treuil](approches.md) ont reçu de nouvelles animations. Le poste de pilotage indique la marge au-dessus des obstacles.

- **Riviera.** Dans la liste terrestre, sélectionne **Riviera · Trois escales**. Pars en vaisseau et rejoins le port Hercule. Descends, vise la balise en vue directe à moins de 23 m et appuie sur **E**. La [carte régionale](riviera.md) couvre environ 6,36 × 5,33 km, mer comprise. Elle recoupe Monaco, Cap-d’Ail et Roquebrune. Son [rendu](riviera-3d.md) conserve le même repère pendant toute la mission.
- **Continuer en vol.** Retourne à la rampe et presse **E** pour remonter, puis **E** pour rejoindre la prochaine escale libre. Utilise **F** pour accélérer le guidage à ×8. En vol, **N** change de destination, **R** active le guidage. Le [plan de vol](carte-riviera.md) permet aussi de toucher la destination. À l’issue du troisième relevé, regagne l’orbite et dépose ton rapport. Pour rentrer plus tôt, utilise **X** à bord au sol.
- **Continuer à pied.** Après un relevé, **N** lance la [marche guidée](traversee.md). **F** accélère la marche à ×24. Le déplacement manuel rend la main, **R** relance le guidage et **X** abandonne le parcours. La coque reste sur son aire. Rejoins un emplacement dégagé à destination et utilise **H** pour la rappeler.
- **Verdant.** Active [Pistes croisées](faune.md) avec **N** à pied avant toute analyse. Utilise **E** pour examiner une marque dans un rayon de 7 m. Compare les hypothèses dans **Échap → Lectures de terrain**. Coupe le pisteur avec **P** et confirme un individu réellement visible avec **E** à moins de 23 m. La borne distingue le contact visuel de l’identification par les traces. Le parcours classique reste disponible avec **P** seul.
- **Journal.** Le meilleur résultat des trois escales est compté sur une seule expédition, séparément des sept quartiers historiques. Les deux animaux de Verdant peuvent être observés puis identifiés au fil de plusieurs sorties. Les compteurs de sites restent inchangés.

## Livraison 4 · Du pont d’envol à la piste

Le [complément à la bible](bible-spee-terrain.md) regroupe le scénario de Verdant, les variantes d’insertion, les règles de progression et les dix jalons de production.

- **Préparer le vol.** Dans le [globe 3D](globe-immersif.md), clique sur le bandeau des [conditions locales](meteo.md) pour comparer six heures de départ. Le zoom atteint 5 km au-dessus de l’ellipsoïde. Les quartiers disponibles apparaissent en vue rapprochée. Les [façades urbaines](ville-3d.md) et les [ambiances](ambiances.md) intègrent les changements de lumière.
- **Piloter.** Prends place dans le [cockpit](cockpit.md). Utilise V en vol libre pour retrouver les instruments de bord. En atmosphère, les rafales infléchissent le pilotage manuel. Au repos et en guidage, l’appareil compense la dérive.
- **Pister.** Dans un secteur terrestre naturel, active le [pisteur](pistage.md) avec P ou Retour sur la manette. Regarde le sol et appuie sur E à moins de 7 m de chaque trace. Termine par une observation distincte. Un rapport de piste complète demande les trois indices, l’observation et le dépôt au hangar.
- **Photographier.** À pied, dans le hangar ou en vol libre, appuie sur I ou utilise l’appareil photo. La simulation s’arrête pendant le cadrage. Fais glisser la vue, essaie la grille, alterne les vues avec V et enregistre le PNG avec E. I ou Échap reprend la partie. Les crédits cartographiques nécessaires sont conservés dans le fichier. Pour photographier la faune sans marque de piste, désactive le pisteur avant de cadrer.
- **Suivre ses découvertes.** Échap affiche les mondes, les sites du catalogue, les quartiers et le bilan des collectes. Depuis la carte avant le départ, ouvre **Prochaines expéditions** pour choisir un objectif. **Affichage et performances** donne accès aux profils Adaptatif, Économie et Haute définition, ainsi qu’au compteur de cadence. Le réglage de qualité se conserve dans le navigateur.

## Première mission sur la Lune

**Système solaire** → **Lune** → **Préparer une mission**. Sélectionne Tsiolkovski et le vaisseau. Dans le hangar, marche jusqu’au siège et appuie sur **E**. Confirme le départ, puis le transfert et la descente avec **E** à chaque étape. **F** accélère. Une fois au sol, **R** guide vers chaque dépôt et **E** collecte. Rapporte les trois échantillons au hangar. Le bouton **Son** active les [ambiances et signaux de combinaison](audio.md).

Le [guide du transit](transit.md) décrit les déroutements, la réserve de survie et le retour. Les [61 repères](mondes.md) et les coordonnées libres donnent accès aux [globes](atlas-des-mondes.md), aux [vols locaux](vol-hors-terre.md) et aux [surfaces géologiques](surfaces-geologiques.md).

## Première mission à Monaco

Le nouveau départ est réglé sur **Monaco · Port Hercule** au 20 mars 2026 à 13 h UTC. Une partie sauvegardée garde sa destination. Les coordonnées mondiales et les déplacements locaux sont en mètres à l’échelle réelle. La précision des détails dépend des sources disponibles.

1. Ouvre **Système solaire**. Glisse et zoome ou choisis un astre. Une fiche permet d’inspecter les paramètres, les lunes et le trajet théorique depuis un autre astre. Dans **Terre**, inspecte la station, le vaisseau de clan et le relais. Ce sont des modèles orbitaux de simulation.
2. Choisis l’heure UTC, mets le temps à l’arrêt ou fais avancer les éphémérides. **Appliquer à la mission terrestre** change la date préparée et l’éclairage. **Retour à la Terre** garde l’heure de mission précédente.
3. Sur Terre, choisis **Capsule** puis rejoins le hangar. Avance au centre de la rampe et presse **E** au siège, puis **E** dans le cockpit. Après le dégagement du sas, le freinage démarre automatiquement.
4. À 15 600 m au-dessus de l’aire, presse **E** pour larguer la capsule. Après le freinage et l’ouverture, avance vers le losange ambre de la carte. Regarde la balise à moins de 23 m et presse **E** pour le relevé.
5. Fais demi-tour avec **B**. Retourne au sas et presse **H** pour embarquer. Le vaisseau revient au-dessus du point de récupération. Le treuil remonte la capsule. Une sauvegarde en cours de treuillage conserve la position et la progression.
6. En orbite, presse **E** pour l’amarrage. Avance vers la borne du hangar et dépose le rapport avec **E**. Une extraction sans relevé donne une entrée de retrait distincte.

En **harnais**, le saut a lieu à 3 600 m. Le freinage terminal est automatique. Appelle le vaisseau avec **H** sur une zone dégagée ou retourne à la balise de départ. Le **vaisseau** permet le vol manuel, la pose et le retour par la rampe. Un rappel à distance est possible en s’éloignant de l’appareil au sol. **X** interrompt une approche avant l’accrochage. En chute, **X** programme ou annule la récupération directe à la pose.

## Parcours en vaisseau sur Verdant

1. Choisis Verdant sur le globe et rejoins le hangar. Avance au centre de la rampe jusqu’au siège. Utilise **E** pour t’asseoir, puis **E** pour quitter le Clan Ship.
2. Suis la navette par la caméra arrière. Après le sas, la descente s’engage automatiquement. **F** accélère le trajet. À 42 m, le pilotage passe en vol libre. L’aire centrale est praticable. **E** amorce la pose et **X** permet de l’annuler.
3. Sors avec **E** et éloigne-toi de la rampe en suivant la flèche. Saute par-dessus le tronc ou contourne-le. À moins de 23 m, regarde l’animal et utilise **E** lorsque « Observer la faune » apparaît. Le terrain et les obstacles peuvent couper la ligne de vue.
4. Fais demi-tour avec **B**. Retourne à la rampe, remonte, décolle et confirme l’amarrage en orbite. Descends la rampe du hangar et dépose le rapport entre les deux consoles. Tu peux aussi rentrer sans observation. Le journal distingue ces deux issues.
5. Pour choisir un autre lieu, utilise l’un des 29 repères terrestres, clique sur le globe ou entre une latitude et une longitude décimales dans **GPS**. Confirme le point terrestre avant le départ. Une position océanique libre ne déclenche pas d’atterrissage.

| Action | Clavier et souris | Manette standard |
|---|---|---|
| Déplacement et regard | ZQSD ou WASD, glisser ou flèches | Sticks gauche et droit |
| Courir et faire demi-tour | Maj et B | Clic gauche et clic droit des sticks |
| Interagir et annuler | E et X | A et B |
| Sauter et changer de vue | Espace et V | X et Y |
| Monter et descendre | Espace et C | RT et LT |
| Camouflage, thermique, masque | G, T, M | LB, RB, croix haut |
| Guidage et accélération du temps | R et F | Croix droite et bas |
| Rappel du vaisseau ou récupération de la capsule | H | Croix gauche |
| Pisteur | P | Retour |
| Mode photo | I | Icône à l’écran |
| Pause | Échap | Start |

Sur écran tactile, utilise les commandes contextuelles et glisse sur le décor pour orienter le regard. Le globe accepte le pincement. La caméra bascule automatiquement en vue subjective si elle risque de traverser une paroi.

## Échelle et contenu

- Les calculs de [géodésie](../../app/game/spee/geo.ts) reposent sur l’ellipsoïde WGS84. Le demi-grand axe mesure 6 378 137 m. Les calculs géocentriques ECEF et les repères locaux ENU utilisent des mètres. La caméra stratégique est indépendante de l’orbite de départ de 408 km. Voir les [trajectoires et hypothèses de vol](vol.md).
- Les [cartes NASA et le ciel](spee-planet-data.md) sont embarqués. Le [littoral](littoral.md) utilise Natural Earth à 1:50 millions. Le masque à 1:110 millions reste disponible pour la lecture des anciennes positions. Il simplifie le littoral et omet de petites îles. Les repères régionaux sont approximatifs. L’ancrage atlantique de Verdant, 9° S et 20° O, est fictif et provisoire.
- Le mode réutilise la [source de Verdant libre](../../app/game/data/islesVerdantWorldV1.json), son [générateur V1](../../app/game/isles/islesWorldGenV1.ts), la graine 20261128 et les cases de 2 m. Le centre du secteur correspond au premier marqueur de départ. Le modèle à 4 m échantillonne le sol, l’eau et les ruines. Le peuplement 3D, l’obstacle et le poste d’observation sont adaptés à cette reconnaissance. L’archipel et la chasse inversée restent indépendants.
- Les [sept secteurs OSM](osm.md) couvrent Monaco, Cap-d’Ail, Roquebrune, New York, Singapour, Vaduz et Baltimore. Ils rassemblent 6 724 empreintes bâties et 2 817 tronçons de voirie. Les extraits historiques datent de 2015, 2016 ou 2019. Les valeurs absentes sont estimées. Sur le plan, **×1** alterne trois niveaux de zoom. Le cercle ambre signale l’aire de pose, avec le décalage éventuel par rapport au point visé. Les 67 bateaux, le mobilier portuaire, les textures et les éclairages sont fictifs. L’aire de pose peut être décalée vers un terrain dégagé autour des coordonnées demandées. Hors OSM, une zone jouable de 700 × 700 m mêle éléments générés et données disponibles. La végétation et les espèces ne constituent pas un inventaire réel.
- **+ OSM** installe un quartier supplémentaire depuis un XML OpenStreetMap ou un JSON SPEE. On peut joindre une tuile SRTM brute. Le [relief](elevation.md) utilise SRTM3 sur une partie de la Côte d’Azur, Copernicus GLO-30 à Vaduz et ETOPO1 à 1° pour les vues mondiales lointaines. Les autres quartiers importés restent plats sans données locales. La carte ne charge pas en continu les rues de la planète. Aucune image Google Maps ou Street View n’est récupérée.
- Le [système solaire](systeme-solaire.md) et son [rendu 3D](systeme-solaire-3d.md) regroupent 35 astres. La carte permet une inspection et des calculs de trajet. La Terre et 29 autres mondes proposent des missions au sol. Le Soleil, les géantes, les stations et les anneaux restent en observation. La propulsion interplanétaire est fictive. Les satellites n’ont pas tous une éphéméride de précision et les positions des engins habités sont fictives.
- Les modèles de la scène ont été construits pour cette expérience. Elle ne contient pas encore tous les appareils, les personnages, les équipements, les combats, les récompenses ni la simulation de population de la bible. Le catalogue partagé Yautja_Base n’est pas activé. Voir l’[audit de la préparation V11](audit.md).

## Sauvegarde et reprise

Le navigateur doit prendre en charge WebGL 2, IndexedDB et Web Crypto. Utiliser HTTPS ou localhost pour la version servie. La base locale `yautja.spee` sépare les révisions SPEE de la campagne et de The Isles. Une partie principale est ouverte par défaut. Les copies se chargent en pause. L’export JSON et l’import après prévisualisation permettent de changer de navigateur. Chaque import confirmé crée une copie. Une sauvegarde antérieure ne peut être restaurée que dans une copie. La somme SHA-256 détecte les altérations accidentelles. Une copie portable n’est pas un justificatif de récompense.

Les quartiers ajoutés restent dans une base locale séparée, `yautja.spee.maps`. Ils sont identifiés par une empreinte de la géométrie filtrée et du relief. Pour transférer une partie, installer d’abord les mêmes fichiers avec les mêmes noms. Un fichier de sauvegarde ne contient pas les cartes. Une carte illisible est isolée des parties qui ne l’utilisent pas.

Le catalogue de sauvegardes local-v6 accepte les parties v1, v2, v3, v4 et v5 après vérification de leur intégrité. La prévisualisation conserve les fichiers originaux. Les importations reçoivent un emplacement distinct.

Le jeu enregistre les transitions, la pause et l’avancement toutes les cinq secondes de jeu actif. La dernière période non enregistrée peut être perdue en cas d’arrêt brutal. Aucune progression n’est simulée pendant la fermeture. Le journal garde les 512 dernières combinaisons distinctes de site et d’issue. Le drapeau de compilation `NEXT_PUBLIC_SPEE=0` masque l’entrée sans supprimer la base de données.

## Vérification et version autonome

Après installation des dépendances verrouillées avec Node 24, les commandes suivantes exécutent les tests de géodésie, de vol, de terrain, de stockage, de cycle de vie, du Speeder et du retour de région. Adapter le chemin de Chromium à la machine.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test --test-isolation=none tests/spee-*.test.mjs tests/hunter-speeder.test.mjs tests/homeworld-region-return-v68.test.mjs
node scripts/build-spee-offline.mjs
```

Le second script génère `out/spee/SPEE.html` avec les cartes, le catalogue stellaire et les licences. Ce fichier contient le mode SPEE seul. Son stockage dépend de l’origine et du profil du navigateur. Sur un navigateur qui refuse les fichiers locaux, le servir via localhost. Les copies se transfèrent par export et import.

Pour vérifier l’entrée depuis le menu d’un serveur local déjà lancé, exécuter la commande ci-dessous. Le script crée des profils de test jetables. Il utilise un écran tactile émulé puis le clavier sur ordinateur, recharge la partie sur le terrain et vérifie le rapport et le retour au menu.

```sh
SPEE_QA_URL=http://localhost:3000 SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=out/spee-qa node scripts/qa-spee.mjs
```


Pour rejouer le test du fichier autonome avec Chromium en mode hors connexion, utiliser la commande suivante. Elle couvre la vue solaire, la capsule à Monaco, le relevé, la fermeture du navigateur simulée par un rechargement pendant le treuillage et le rapport final.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=out/spee-qa node scripts/qa-spee-solar.mjs out/spee/SPEE.html
```

Avec `SPEE_QA_HARNESS=1`, le même test choisit Roquebrune, applique l’heure nocturne de 22 h UTC, saute en harnais et demande la récupération automatique au contact du sol.


Le contrôle de Verdant passe par le choix du créneau météo, le carnet, le cockpit en vol libre et la photographie. La partie est rechargée après la première analyse. Le [contrôle d’endurance](endurance.md) exerce les transitions du menu sur la branche V11.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=out/spee-qa node scripts/qa-spee-trail.mjs out/spee/SPEE.html
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-endurance.mjs
```

Les deux autres parcours hors connexion vérifient les trois poses régionales avec une reprise en vol et la conservation des lectures de Verdant. Les tests utilisent les mêmes commandes que le joueur.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=out/riviera node scripts/qa-spee-riviera.mjs out/spee/SPEE.html
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=out/verdant node scripts/qa-spee-living.mjs out/spee/SPEE.html
```
