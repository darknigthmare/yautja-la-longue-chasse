# SPEE 16 · De quai en quai

Une caisse attend au relais. La destination est inscrite sur le bordereau. Regarde les jets pour savoir ce que commandent tes mains, les particules pour comprendre où part la coque. Même si tu coupes les moteurs, elle continue sur sa lancée.

## Lire la poussée

Quitte le hangar sans choisir de destination pour prendre les commandes en espace libre. En vue arrière, pousse vers l’avant et laisse le vaisseau prendre de la vitesse. Relâche la commande, tourne d’un quart de tour et freine. Le défilement change d’axe et les évents latéraux prennent le relais. Recommence avec le vaisseau de clan.

Les points de sortie du skiff et des quatre variantes sélectionnables suivent leurs modèles. Les jets de manœuvre sont distincts des moteurs principaux. Le sens de la traînée dépend du déplacement relatif. Le tunnel de saut s’efface si la trajectoire devient latérale. Voir les [repères par manœuvre](reacteurs.md).

## Préparer une descente

Sur l’atlas terrestre, choisis un point puis garde-le un instant sous le viseur. La couche NASA reste visible. À grande distance, le jeu peut déjà préparer la photo centrale et le secteur de rues de la destination. Si tu changes de cible, les lectures devenues inutiles sont annulées. En approche, les détails remplacent progressivement le fond.

Les deux sources distantes sont actives à la première utilisation. Pour éviter tout échange, passe hors connexion avant d’ouvrir la Terre ou désactive séparément les photos et la voirie. Le navigateur mémorise tes choix lorsqu’il autorise le stockage. Les fournisseurs voient les coordonnées des tuiles demandées et ton adresse réseau. Une coupure laisse disponibles les données embarquées et tes fichiers locaux.

Le profil interactif ci-dessus permet de comparer sept trajets, dont un passage de la ligne de changement de date. La Terre reste protégée du forage.

## Approcher la surface

Le jeu limite le travail simultané de la voirie et de la photo à trois lectures distantes, ou deux en économie et sur certains appareils ou réseaux plus contraints. Dans la vue lointaine, une destination suffit à préparer une tuile de voirie. En dessous de 30 km, le voisinage s’étend à trois tuiles. À partir de 8,5 km, il peut atteindre neuf tuiles autour de l’appareil avec trois autres gardées en réserve. Les coordonnées de vol et la direction du mouvement guident le chargement. Le rendu peut écarter un secteur hors champ sans perdre les données pour un demi-tour.

Les photos distantes disposent d’une fenêtre de seize cases au maximum et d’un cache de trente-deux images. Une nouvelle case apparaît en 300 ms. Une photo moins précise déjà disponible peut couvrir le changement de zoom. Le décodage de la voirie cède régulièrement la main au rendu. Les limites s’appliquent aux requêtes de ces deux couches, sans plafonner toute la mémoire graphique du jeu.

La carte mondiale est géoréférencée. Les routes et volumes suivent les relevés disponibles. Les hauteurs manquantes, les arbres et les forêts peuvent être estimés. Sentinel-2 cloudless date de 2016 et Blue Marble de 2004. Un zoom supplémentaire ne crée aucune observation plus récente. Emporte tes [photographies détaillées](terre-uhd.md), tes relevés de relief et tes [maillages PLY](ciel-et-terrain.md) pour les sites que tu connais. Les maillages PLY ajoutent une couche visuelle sans collision.

## Livrer au relais

1. Une fois amarré, entre dans la [station](stations.md) avec **I**, gagne le fret et ouvre le comptoir avec **E**. Termine ou annule la commande du chariot si elle occupe encore le comptoir.
2. Lis le nom du quai destinataire et la quantité. Charge la caisse scellée. Le fret occupe son propre emplacement. Pour renoncer, rends la caisse au comptoir de départ.
3. Retourne au vaisseau. Dans les routes stellaires, **Y**, choisis le raccourci **Fret** puis confirme le trajet. Le raccourci sélectionne la destination. Il te reste à gérer l’énergie et l’amarrage.
4. Retourne au fret du quai désigné. Dépose la caisse pour inscrire le reçu et obtenir un bon. Les autres stations refusent cette livraison.
5. En vol libre interstellaire avec au plus 75 % de charge, utilise le bon pour récupérer 25 points. Le suivi conserve la livraison même après consommation du bon.

Les treize stations du registre peuvent recevoir ces livraisons. Les relais procéduraux peuvent en expédier. Une seule caisse voyage à la fois et chaque origine ne paie qu’une fois dans le journal courant. Après 128 reçus, les nouvelles offres sont suspendues. Le journal garde les contrats d’observation séparés.

## Retrouver la faune

Observe un groupe sur un monde extérieur. Quitte la zone, poursuis ton vol puis reviens au même endroit. Les animaux, les ressources et les traces du forage évoluent selon le temps simulé. Le pas de proximité est de 125 ms. Les secteurs distants sont traités à intervalles de huit secondes de jeu. Mettre le jeu en pause ou le fermer ne fait pas avancer les troupeaux.

Huit régions proches peuvent accueillir jusqu’à 48 individus chacune. Douze régions supplémentaires sont conservées sous forme compacte. Ces plafonds donnent au plus 960 individus mémorisés, dont 384 dans les régions actives. Une région évincée à la limite du journal ne conserve plus son historique complet. Le registre de la [biosphère](biospheres.md) et les [migrations terrestres](ecosystemes.md) décrivent deux simulations différentes.

## Creuser une branche

Sur Mars ou Europe, éloigne-toi de l’appareil et des installations. Utilise **J** pour ouvrir une galerie, puis **O** sous terre pour orienter le forage. Sur un monde interstellaire compatible, les commandes correspondantes sont **B** puis **I**. Regarde vers le haut ou vers le bas pour changer de palier. Repère le chemin du retour avant de provoquer une chute de pierres.

Le [guide du forage libre](volumes.md) décrit les limites du volume, le déblaiement et les zones protégées. Le système fonctionne par volumes locaux autour des galeries. Les géantes gazeuses ne possèdent pas de sol praticable.

## Avancement de la bible

| Domaine | Vérification possible | Limite actuelle |
| --- | --- | --- |
| Pilotage | Accélérer, dériver, freiner et changer de coque | Intensité visuelle normalisée |
| Terre | Zoom, approche, interruption réseau, refus enregistré | Données historiques et couverture variable |
| Vie | Quitter une région et revenir après plusieurs cycles | Mémoire locale bornée |
| Sous-sol | Ouvrir une branche, sauvegarder, revenir et déblayer | Chantiers locaux hors Terre |
| Quais | Livrer à l’adresse prescrite et consommer un bon unique | Une caisse à la fois |
| Rendu | Traverser pluie et neige, comparer vallée et plateau | Météo simulée, performances à mesurer sur machines physiques |

Le classeur **SPEE-16-suivi.xlsx** garde les feuilles antérieures et propose une recette manuelle du chapitre. Les matrices de production, de chargement et d’économie dans le dossier SPEE restent des objectifs à vérifier. Le compteur de progression du dépôt recense uniquement les écarts déjà listés dans ce registre.

## Prochain chapitre

- Mesurer la fluidité d’une arrivée en ville dense, du premier chargement au demi-tour rapide, sur plusieurs cartes graphiques.
- Étendre les contrats aux ruptures de stock locales et aux besoins des autres stations.
- Raccorder deux galeries voisines et mesurer le coût des sauvegardes après de nombreux chantiers.
- Étendre les échanges entre régions éloignées avec une limite de mémoire mesurée.

### Crédits cartographiques

[EOxCloudless](https://cloudless.eox.at) par EOX IT Services GmbH, données Copernicus Sentinel modifiées de 2016, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [OpenFreeMap](https://openfreemap.org/), © OpenMapTiles, [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0. Les crédits NASA, NOAA et Natural Earth accompagnent les fonds embarqués.
