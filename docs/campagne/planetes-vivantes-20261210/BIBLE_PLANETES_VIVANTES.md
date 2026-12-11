# Planètes vivantes — bible de conception et contrats du jeu

**Décisions du 10 décembre 2026.** Ce chapitre développe la demande du propriétaire : enrichir les destinations de la carte, faire évoluer lentement leurs positions pendant le jeu, donner des conséquences lisibles à ces mouvements et approfondir les mondes jusqu'à leur exploration, leur retour et leurs ressources visuelles. Les mécanismes décrits constituent la cible du chantier. Leur état effectif figure dans le [suivi d'implémentation](SUIVI_IMPLEMENTATION.md) ; une règle écrite ne vaut pas une fonction raccordée ni une recette jouée.

Les nouveaux noms, écosystèmes, structures orbitales, équipements de terrain et situations ci-dessous sont **des créations de La Longue Chasse**. Les corps de la franchise conservent leur œuvre, leur version, leur époque et leurs références propres. Une ressemblance avec un décor filmique ne transforme pas un monde procédural en adaptation fidèle de ce décor.

## Qualification V4 acquise — base du service médical

Le source correctif **[`d1224cc4a2b20de44df9972c663fe23a199b0552`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d1224cc4a2b20de44df9972c663fe23a199b0552)** est publié et qualifié sur son propre checkout. Son parent `d0029e98` conserve ses échecs historiques ; la base recharge `26786298` n'est pas le source de cette validation V4.

| Contrôle sur d122 | Résultat acquis le 11 décembre 2026 |
| --- | --- |
| Régressions planétaires | **513 tests dans 28 suites**, tous réussis ; 513 cas JUnit concordants |
| Navigateur faune V3 | **56 contrôles**, 10 captures |
| Navigateur cargo régional | **106 contrôles**, 9 captures |
| Navigateur recharge Wolf | **111 contrôles**, 7 captures |
| Navigateur rencontres V4 | **110 contrôles**, **4 cas et 19 PNG** |
| TypeScript global et vraie production Next | **PASS**, avec smoke HTTP, dans le job raccords indiqué ci-dessous |

Le [run planétaire 48798758118, job 150030802477](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798758118/job/150030802477) a entièrement réussi. Le [job raccords 150030799432 du run 48798757627](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798757627/job/150030799432) a réussi le typage de toute l'application, la construction Next de production, le smoke HTTP et ses parcours GameClient propres. Ces parcours ne transforment pas le banc V4 isolé en exploration exhaustive des menus ou de la campagne.

La V4 ne signale aucune erreur JavaScript, console, ressource manquante ou crash ; ses quatre cas partagent 889 empreintes sources stables. Les **cinq vues d'observation montrent les acteurs**. Les **cinq vues de blessure sont masquées par la pause** : la santé réelle et la frame de blessure sont établies par les contrôles natifs et `drawImage`, pas par ces cinq PNG. Les quatre carnets mobiles et la vue du dépôt sont lisibles. Le cargo historique conserve **un 404 console générique sans URL**, non attribué ; aucun « zéro console » global n'est revendiqué.

Les **240 compositions de voie** contrôlées par le domaine ne constituent pas 240 parcours V4 joués. Les préparations de campagne et les placements géométriques du banc restent déclarés ; ses retours sont des abandons, tandis que les extractions physiques sont testées séparément par le moteur natif. Aucune approbation artistique humaine ni fidélité **1:1** n'est attribuée.

L'[admission documentaire séparée](../../qa/current-integration-20261208/README.md), parent de ces notes, conserve le candidat exact `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` et les preuves CI. Le contrôle officiel `--check` a ensuite réussi sur la tête documentaire `52666602`, dans le [run raccords 48811746162](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811746162), avec les runs [capsules 48811745771](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811745771) et [intérieur 48811747458](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811747458) également réussis. Ces succès qualifient cette base antérieure, pas automatiquement le nouveau service médical. La [PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) reste **en brouillon, sans fusion ni déploiement**.

Les sections de conception ci-dessous conservent les décisions du 10 décembre et leurs ambitions. Leur présence dans la bible ne vaut pas livraison : le §9.3 et le [suivi](SUIVI_IMPLEMENTATION.md) relient la V4 effectivement qualifiée à ses limites. Les essais locaux du 11 décembre et d002 restent des étapes historiques ; leurs attentes de CI ne décrivent plus l'état courant de d122.

## 1. Expérience attendue

La carte donne l'impression d'un espace habité et en mouvement. Le chasseur se souvient d'une destination par ses reliefs, ses proies, ses habitants et ses accès. Après plusieurs sorties, il retrouve le même monde, mais son orientation orbitale, certaines conditions d'approche et les conséquences de ses actes peuvent avoir évolué.

La cadence reste lente : le joueur voit un déplacement progressif, puis constate une différence après un long trajet ou plusieurs sessions. Les corps ne tournent pas comme des aiguilles de montre. La carte informe des positions et conditions présentes ; elle ne force pas à attendre une durée réelle pour continuer la campagne. Une pause, une absence ou la fermeture du navigateur ne coûte ni compagnon, ni inventaire, ni accès indispensable.

Une planète doit répondre à cinq questions : où peut-on arriver ; qu'y a-t-il à faire ; comment le terrain change-t-il l'approche ; que faut-il rapporter ; que retrouve-t-on lors d'une seconde visite ? Une fiche orbitale peut répondre seulement aux deux premières tant que sa surface n'est pas produite. Son interface doit alors annoncer la portée exacte de la destination.

## 2. Une géographie et des identités communes

### 2.1 Niveaux d'échelle

| Échelle | Contenu et rôle | Identité conservée |
| --- | --- | --- |
| Galaxie et secteur | Orientation, familles de routes, zones connues, autres secteurs | Secteur et continuité |
| Système | Étoile de repère, corps orbitaux, stations et couloirs | Système et époque |
| Astre | Planète, lune, géante gazeuse, ceinture ou anomalie | Corps permanent, type, parent éventuel |
| Région | Biomes, relief, implantations et sites d'insertion | Corps, région et version géographique |
| Scène locale | Terrain à l'échelle du chasseur, accès, acteurs et interactions | Région, scène, entrée et tentative |
| Profondeur | Grotte, ruine, installation ou intérieur | Instance, niveau et passages appariés |

La latitude et la longitude d'une région appartiennent à son corps. Elles ne changent pas parce que la planète avance sur sa trajectoire. Les villes, sites de chasse et balises ne sont pas attachés à des coordonnées d'écran. Une icône orbitale déplacée ne génère ni nouveau monde, ni nouvelle découverte, ni seconde récompense.

Les huit chasses historiques restent liées à leurs identités : Oseris-IV, Nivalis-K, Cinder-12, Naraka-Delta, Serekh-9, Pelagos-M, Mycora-V et Acheron-Sigma. Mycora-Nox reste distinct de Mycora-V ; Nivalis-C de Nivalis-K ; la Caldeira du monde natal de Cinder-12 ; le Désert de Verre de Serekh-9. Les anciens `PLAN01` à `PLAN24` de l'Atlas ne sont pas réattribués par ressemblance de nom ou de biome.

### 2.2 Comptage sans doublons

Le nombre d'astres de la carte, le nombre de contrats, le nombre de scènes, les fronts stratégiques et les directions artistiques restent cinq nombres distincts. Une planète peut accueillir plusieurs activités ; plusieurs activités n'en font pas plusieurs planètes. Une recoloration, une autre lumière, un état endommagé ou une saison constituent une variante ou un état du même sujet.

Les trente fronts de guerre disposent de leur propre registre. Un raccord à la carte galactique doit préciser le front et le corps concernés. Une correspondance explicitement enregistrée permet deux vues du même lieu ; un nom proche ne permet pas de fusionner automatiquement les sauvegardes. Une planète procédurale conserve graine, paramètres et version du générateur ensemble. Modifier sa géographie produit une nouvelle recette, sans remplacer silencieusement une partie engagée.

### 2.3 Fonctions proposées pour les destinations

Chaque corps possède une fonction principale et, si nécessaire, des activités secondaires. Les étiquettes exposées au joueur expriment des possibilités réelles : **chasse**, **reconnaissance**, **région explorable**, **front de guerre**, **station et services**, **réserve**, **site de campagne**, **relevé orbital seulement**.

Un monde à peine cartographié peut offrir une observation orbitale et une piste future. Une géante gazeuse peut proposer une station ou une lune ; elle n'obtient pas une surface rocheuse fictive pour remplir une liste. Une ceinture se parcourt selon les règles de navigation et d'abordage, avec des objets identifiés. Une anomalie conserve un périmètre et un signal incertain ; un aspect mystérieux ne prouve ni origine Engineer ni passage Warp.

## 3. Densifier la carte avec des destinations utiles

La carte enrichie complète les systèmes existants avant de disperser le contenu dans des dizaines de secteurs vides. Les nouveaux systèmes doivent avoir un rôle de navigation ou de campagne et une densité lisible. Le catalogue courant, ses nombres calculés et ses correspondances figurent dans [le registre des destinations](CATALOGUE_ET_IDENTITES.md).

La variété recherchée couvre les mondes sauvages, les colonies humaines, les territoires de clans, les ports, les zones abandonnées et les espaces à observer. Les mondes de chasse ne sont pas tous habités par des Yautja indigènes. Un portrait de visiteur n'établit pas une population locale. Les implantations humaines indiquent qui les a construites et à quelle époque ; la présence d'une station ne prouve pas qu'elle vende tout l'équipement du jeu.

| Famille | Rôle jouable recherché | Condition de cohérence |
| --- | --- | --- |
| Monde sauvage tempéré | Pistes, migration et approches verticales | Faune et nourriture compatibles avec le territoire |
| Désert minéral | Abri, relief lisible, chaleur et sous-sol | Eau et implantation justifiées ; danger annoncé |
| Monde glaciaire | Visibilité, glace, refuges et profondeur | Passage praticable et retour possible |
| Océan ou archipel | Traversées, littoral et sites immergés | Transport ou capacité réelle pour franchir l'eau |
| Monde fongique | Observation, contamination localisée et signaux | Spores limitées par leurs propres règles ; aucune omniscience |
| Monde volcanique | Routes refroidies, évents et réserves matérielles | Chaleur jouable et sorties sûres ; pas d'immunité implicite |
| Colonie ou cité | Infiltration, activités civiles, réseaux d'alerte | Non-combattants, époque, propriétaires et conséquences préservés |
| Territoire de clan | Accès, relations, chasse et service local | Droit situé ; aucun rang ou commandement donné par l'arrivée |
| Lune sans atmosphère | Observation et installation fermée | Équipement et intérieur adaptés avant visite au sol |
| Station | Amarrage, service, passage et abordage | Navire compatible et transfert réel de personnes et biens |
| Ceinture ou épaves | Relevé, interception et récupération | Objets distincts, route et extraction explicites |
| Corps extrême ou inconnu | Relevé, repère de navigation, investigation | Statut observé ; accès au sol seulement après production |

La proximité d'un monde peut justifier une station d'appui, une lune exploitée ou un relais. Elle n'autorise pas à dupliquer la même cité sur chaque corps. La fiche de conception indique ce que le lieu apporte au jeu et ce qui le distingue de son voisin : géométrie, écologie, occupation, ressource ou règle d'approche. Deux palettes seules ne satisfont pas ce contrôle.

## 4. Le temps : action, orbite et chronologie

### 4.1 Trois usages du temps

| Temps | Fonction | Ce qui ne doit pas lui être confié |
| --- | --- | --- |
| Temps local d'action | Physique, IA, attaques, météo locale active, interactions | Vieillissement général sur la seule durée d'une image |
| Temps orbital de campagne | Positions lentes et conditions dérivées persistantes | Rattrapage de l'absence réelle de l'utilisateur |
| Chronologie narrative | Année confirmée, ellipses, âge, disponibilité des personnages | Un tour accéléré de planète qui change l'année canonique |

L'horloge orbitale appartient à la campagne, pas à l'ouverture du panneau de carte. Revenir au vaisseau ou fermer la carte ne remet pas les phases à zéro. Les écrans actifs autorisés partagent cette horloge. Les menus qui suspendent la partie, l'onglet masqué, une récupération d'erreur et une scène arrêtée cessent de la faire avancer.

Les intervalles proviennent d'une mesure monotone de simulation. Une longue interruption entre deux images est traitée comme une suspension, avec une borne explicite ; elle n'est pas rattrapée en une seule mise à jour. La reprise conserve les secondes actives déjà acceptées. L'heure du système d'exploitation sert à dater un reçu humain si nécessaire, pas à déplacer les planètes après une nuit hors application.

Les paramètres numériques du moteur — unité, bornes et périodes — constituent la source d'autorité de l'implémentation et sont repris dans le suivi. L'objectif de cadence est un déplacement faible sur quelques minutes et perceptible sur une longue partie. Les valeurs sont des choix du jeu, sans prétention de reproduire les éphémérides officielles d'un système de la franchise.

### 4.2 Ellipses et attentes choisies

Une ellipse de campagne suit le système chronologique existant et ses préavis. Elle peut déplacer les phases orbitales selon une règle déterministe propre au monde, mais ne vieillira pas une deuxième fois les personnages. Le changement d'époque passe par son événement confirmé ; aucune durée cachée n'est déduite d'un écran laissé ouvert.

Une attente volontaire affiche sa durée de jeu et ses effets connus. Elle doit être annulable avant engagement et bornée. Aucun départ indispensable n'impose d'attendre des heures réelles. En présence d'une fenêtre favorable, une autre route, un autre point d'arrivée ou un coût annoncé permet de poursuivre. Une mise en pause ou une fermeture du navigateur ne déclenche pas la perte d'une fenêtre critique.

### 4.3 Sauvegarde et migration

Les anciennes sauvegardes sans horloge reçoivent l'origine de phase prévue, sans simulation rétroactive. Les valeurs invalides sont normalisées ou signalées sans détruire la progression récupérable. La version d'horloge et la version de configuration orbitale permettent de conserver le sens d'une phase après évolution du catalogue.

Une récompense, une découverte ou un départ garde son reçu et son propriétaire. Une sauvegarde qui échoue ne doit pas afficher un retour définitivement réglé. La charge orbitale doit rester légère : conserver l'horloge et les décisions persistantes, puis recalculer les positions ; ne pas écrire toutes les coordonnées à chaque image.

## 5. Mouvements orbitaux et lecture de la carte

### 5.1 Trajectoires hiérarchiques

Chaque corps mobile référence un centre : l'étoile du système, une planète ou un point de référence explicitement décrit. Une lune suit la position actuelle de son parent, puis sa trajectoire relative. Une station en orbite suit son corps ; un relais indépendant suit sa définition propre. Les ceintures sont des volumes ou bandes de navigation ; leur représentation ne les fait pas traverser arbitrairement une planète.

La trajectoire conserve une phase initiale, une période de jeu, un sens et, lorsque le moteur l'utilise, une ellipse et une inclinaison de présentation. Le modèle donne une position déterministe pour un même corps et un même instant. Il doit empêcher les parents absents, les cycles parent-enfant et les paramètres non finis.

Les systèmes ne tournent pas tous d'un même angle. Les distances, périodes et phases varient. Un corps proche ne doit pas partager automatiquement la période d'une lune ou d'un monde lointain. La projection reste une carte de navigation : les tailles des icônes et les distances affichées ne constituent pas une simulation gravitationnelle complète.

### 5.2 Sélection, étiquettes et accessibilité

Une sélection reste attachée à l'identifiant du corps. Le panneau ne se ferme pas lorsque celui-ci bouge. Le zoom, les infobulles, le focus clavier et les marqueurs de mission conservent la même cible. Le lecteur d'écran ne doit pas annoncer chaque fraction de déplacement ; les informations textuelles se mettent à jour à une cadence maîtrisée.

Les trajectoires visibles servent à comprendre le mouvement. Leur contraste laisse les cibles lisibles ; les corps proches conservent des zones de sélection utilisables. Une option de réduction des mouvements peut simplifier le rendu tout en gardant la position logique nécessaire à la navigation. Réduire une animation ne doit pas effacer un danger ni déplacer différemment la cible sélectionnée.

### 5.3 Arrivée et rendez-vous spatial

Une route vise un corps et un point d'arrivée relatif, pas une ancienne coordonnée d'écran. L'autopilote recalcule une interception bornée ou actualise le point d'approche. Le joueur voit le déplacement du rendez-vous, la distance restante et les conditions du moment. Le modèle doit éviter la poursuite infinie d'une cible dont la vitesse cartographique dépasserait artificiellement celle du navire.

À l'arrivée, l'ancrage vérifie proximité, corps, action et compatibilité du navire. Être dans le même système ne vaut pas atterrissage. Le passage en surface conserve l'identité de la planète, le site choisi, l'équipe et le manifeste. Au retour, le vaisseau est retrouvé au point d'extraction local ou par le protocole spatial réellement utilisé ; il ne reste pas à l'ancienne position absolue de l'orbite.

Les routes existantes, coûts de guerre et inventaires ne sont pas recalculés implicitement parce qu'un astre a changé de position. Si une distance modifie un coût ou une durée, le joueur reçoit cette estimation avant le départ et le départ conserve les paramètres confirmés. Un changement de carte ne débite rien.

## 6. Ce que les mouvements influencent

| Conséquence | Règle de jeu retenue | Limite de portée |
| --- | --- | --- |
| Distance de navigation | Cible actuelle et route actualisée | Coûts seulement si raccordés au système de voyage |
| Présentation du ciel | Direction et phase cohérentes avec le corps parent | Icône orbitale et ciel local ont des projections distinctes |
| Éclairement | Phase locale dérivée du temps et du site | Un modèle d'éclairement n'est pas une température scientifique |
| Saisons | Profil déclaré du monde, inclinaison et cycle de jeu | Pas de saisons tempérées imposées à tous les mondes |
| Marées | Profil local explicite pour les sites concernés | Une lune visible ne suffit pas à créer une marée calculée partout |
| Relais et communications | Fenêtre favorable ou qualité signalée si le scénario l'exploite | Pas de coupure globale automatique des quêtes |
| Météo | Évolution déterministe bornée propre au biome | L'orbite seule ne permet pas de déduire une météo réaliste |
| Écologie | Routines et présence conditionnelles selon faits et temps accepté | Pas de simulation exhaustive hors champ ni extinction punitive |
| Activités de factions | Événements déjà définis et reçus confirmés | Aucune conquête ou condamnation automatique par le calendrier |

Le soleil, la saison et la météo sont des informations liées, mais différentes. Une région peut être sombre sans être froide, ou chaude en altitude par choix original documenté. Une éclipse éventuelle est une situation spécifique avec préavis, durée de jeu et issue de repli ; ce chapitre n'en affirme aucune déjà présente dans tous les systèmes.

## 7. Du globe au terrain parcouru

Une région accessible référence un site d'insertion, un graphe local et des sorties. Les mêmes identifiants relient la fiche orbitale, le carnet, le terrain, les objectifs et le retour. Le biome, les repères majeurs et la présence de mer ou de relief doivent être cohérents entre ces vues. L'export cartographique ne devient pas directement une collision à l'échelle d'un adulte.

La géométrie jouable utilise les contrôleurs existants : dimensions des corps, portée réelle du saut, rampes, surfaces et largeur du matériel porté. Une montagne sur le globe peut déterminer la famille de terrain ; ses pixels ne sont pas agrandis en murs infranchissables sans mise en forme locale. Le générateur valide arrivée, objectif, détour et sortie avant d'ouvrir la scène.

### 7.1 Sites d'insertion

Une planète qui propose plusieurs insertions explique leur intérêt. L'arrivée basse peut raccourcir la route mais exposer le groupe ; une corniche demande une approche plus longue ; un ancien relais peut offrir un abri si sa découverte et son état le permettent. Changer de site conserve les mêmes acteurs et le même monde. Cela ne remet pas les caches à neuf.

Les capacités de pose, l'encombrement et la disponibilité du vaisseau appartiennent aux systèmes de mobilité. Un désert ouvert n'autorise pas n'importe quelle coque à atterrir. Le point de sortie principal est annoncé avant le départ, puis réévalué en cas de crise. Une balise secondaire doit avoir été découverte ou justifiée par une intervention réelle.

### 7.2 Variété des parcours

Les types de parcours peuvent combiner une vallée ouverte, des plateaux, une canopée, un ravin, un littoral, des ruines ou un intérieur. Leur forme change les décisions : observer depuis une hauteur, couper une route, contourner un territoire, prendre un gué ou attendre une accalmie. Une salle de plus n'est utile que si elle offre une information, un choix ou une conséquence.

Les grottes du monde natal conservent leur base existante à deux niveaux et leur retour exact. Les approfondissements à trois niveaux développent des complexes identifiés, avec sorties appariées, scénario propre et différences écologiques. La navigation tient compte de l'étage ; une corde au niveau supérieur n'est pas utilisable depuis le dessous d'un plafond.

Les montures, véhicules, compagnons et charges suivent les mêmes contraintes de passage que le joueur. Un seuil trop étroit propose stationnement ou autre voie. L'animal ou le véhicule reste localisé avec son état et son inventaire ; aucune arrivée en profondeur ne crée un remplacement gratuit.

### 7.3 Première déclinaison régionale raccordée — V2

Les quarante mondes de reconnaissance disposent maintenant de **trois régions chacun**, avec une voie basse et une voie haute par région. La première conserve le nom et la connaissance du relevé historique ; la deuxième change les dimensions et les hauteurs des appuis ; la troisième utilise un intérieur couvert adapté au terrain. Ce sont **120 régions paramétrées dans douze familles**, avec **240 compositions de voie**, dont 80 intérieures. Le [catalogue régional](REGIONS_ET_CAMPS_V2.md) donne les noms et les limites ; le JSON conserve les géométries effectives.

Une extraction réussie de la première région ouvre la deuxième ; une extraction réussie de la deuxième ouvre la troisième. Observer puis abandonner conserve la connaissance acquise, sans ouvrir la région suivante. Les trois régions sont des sorties distinctes. Les intérieurs de ce lot possèdent un plafond solide, des appuis, des relevés, une cache et un seuil d’entrée/retour apparié ; l’insertion et la navette restent dehors. Ils ne sont pas des réseaux à trois étages reliés en continu, et ne reprennent pas les grottes particulières du monde natal.

Chaque nouvelle sortie fige sa région, sa voie, sa pose, son état de camp et de cache, son temps orbital et ses conditions locales. L’installation d’un camp pendant la sortie ne reconstruit donc pas le terrain sous le personnage ni ne modifie le point de reprise. Les anciennes sorties V1 actives conservent leur ancien constructeur et leur ancien checkpoint jusqu’au retour confirmé. Leur journal peut ensuite migrer vers les trois régions, en préservant ses reçus et observations, sans attribuer rétroactivement de matériel.

## 8. Milieux, météo et dangers locaux

Les effets sont centralisés et bornés. Le même phénomène ne retire pas deux fois des points de vie par le canal de météo et le canal du terrain. Les avertissements précèdent l'effet : mouvement du feuillage, son d'une crue, poussière, brume, vapeur ou changement d'onde dans l'eau. Un obstacle critique possède un refuge, un détour ou une procédure de retrait effectivement atteignable.

| Milieu | Décision intéressante | Effet à produire et preuve attendue |
| --- | --- | --- |
| Pluie | Choisir le moment de suivre une piste | Certaines traces vieillissent ; bruit couvert limité à sa zone |
| Sable ou neige portés par le vent | Rejoindre un repère ou un abri | Visibilité et lecture du sol réduites sans masquer les commandes |
| Crue et marée | Prendre la voie haute, attendre ou revenir | Passage bas réellement fermé ; état conservé à la reprise |
| Lave et vapeur | Lire le cycle, protéger le trajet chargé | Surface dangereuse et accalmie cohérentes avec les VFX |
| Spores ou pollution | Passer protégé ou contourner | Exposition liée à une zone, un équipement et une durée autorisée |
| Glace fragile | Observer et répartir la charge | Support modifié par événement connu, jamais hasard instantané fatal |
| Gravité différente | Adapter bond, chute et portage | Valeurs locales plafonnées, animation et collision revérifiées |
| Atmosphère incompatible | Préparer une réserve et un retour | Équipement réellement possédé, autonomie annoncée, secours situé |

La progression existante garde ses accès. Une nouvelle règle environnementale ne condamne pas une sauvegarde commencée avec un équipement désormais insuffisant. La migration fournit un point de reprise compatible ou conserve la règle historique jusqu'au retour. Un respirateur aquatique ne devient pas une immunité à l'acide ; une résistance thermique n'efface pas toute source de chaleur.

## 9. Identité écologique et culturelle

### 9.1 Principes de développement

Chaque monde développé possède une fiche d'identité : relief dominant et secondaire, lumière, sons, végétation, proies, prédateurs, implantation, ressources et risque singulier. Les créatures utilisent des indices locaux : traces, bruit, odeur ou perception propre à leur espèce. Un biomask, un drone ou une carte ne révèle pas automatiquement toute la population.

Une migration est une évolution d'individus ou de groupes identifiés selon une règle ; elle n'est pas une duplication de faune à chaque entrée. Les effets du prélèvement concernent la zone et la population réellement touchées. La reprise ne respawn pas un boss unique, un compagnon mort ou un captif déjà transféré. Les formes non uniques peuvent revenir selon un modèle déclaré de régénération, avec une limite de contenu adaptée au jeu.

Les communautés yautja ont des usages locaux et des motivations individuelles. Arriver dans un village ne donne pas une allégeance, un rang, une monture ou un service gratuit. Un guide réagit à ce qu'il a pu constater : une caisse ramenée, un passage reconnu, une blessure vue ou un engagement tenu. Un territoire pauvre, isolé ou hostile ne rend pas ses habitants Bad Blood. Un décor Engineer reste une attribution à documenter, jamais la conclusion automatique d'une architecture imposante.

La présence humaine conserve les non-combattants et les systèmes de discrétion existants. Une exploitation, un port et une cité demandent une population et des fonctions différentes. L'époque du joueur gouverne leur technologie et leurs personnages connus. Les Chroniques et les Réécritures Warp gardent leurs propres règles d'instance.

### 9.2 Premier raccord de faune régionale — V3

La V3 met en œuvre un premier groupe de rencontres dans les **40 mondes de reconnaissance et leurs 120 régions**. Il réutilise exactement deux espèces existantes : le **Charognard interplanétaire** (`common--interplanetary-scavenger`) et la **Tique à spores voyageuse** (`common--spore-tick`). Leur origine de voyageurs ou parasites de cargaison est déjà inscrite au catalogue V8. Leur présence régionale relève des implantations et cargaisons de la campagne ; aucune espèce endémique n’est transplantée sans explication.

Chaque région reçoit un individu stable, identifié par son propre ID. Les **240 voies partagent donc 120 individus**, le même sur les approches basse et haute d’une région. Ce nombre ne désigne ni 120 espèces, ni 120 modèles graphiques. Les deux feuilles originales comportent chacune six poses ; leur réemploi ne crée aucun nouvel asset et une palette différente ne compte pas comme une nouvelle espèce.

L’animal possède un véritable corps du moteur natif, une patrouille bornée, une perception, une santé et une attaque de contact. Il s’active après la halte en surface ou le passage du seuil intérieur. Le chasseur peut le contourner, l’observer à vue ou l’affronter. Ces actions restent facultatives pour relever le site et rejoindre l’extraction ; ni le scan ni la mise à mort ne remplacent les conditions de retour.

L’observation vivante exige un animal actif et vivant, un chasseur vivant, une portée effective et une ligne de vue dans la géométrie du terrain. Le scan moderne consomme son énergie et respecte sa récupération. Un obstacle, un écart de hauteur excessif ou un cadavre empêche ce relevé. La simple présence d’un dessin ou d’un marqueur n’attribue aucune connaissance. Le carnet conserve l’espèce et le premier instant de l’observation confirmée.

La suspension reprend le corps natif ; un retour confirmé transmet au journal l’observation et le rapport de santé. Une nouvelle visite retrouve le même animal blessé ou mort, y compris par l’autre voie. Une sortie abandonnée peut donc enrichir le carnet sans compter comme extraction réussie. La faune de reconnaissance ne verse pas automatiquement de trophée, rite, monnaie ou honneur provenant des anciennes chasses. Les anciennes sorties V1 et V2 gardent leur contrat jusqu’à leur clôture.

Le premier raccord ne simule pas encore les migrations de groupes, la reproduction, les horaires d’une population, une chaîne alimentaire ou les comportements narratifs complets de chaque espèce. Les villages, services, guides et cultures décrits au §9.1 restent des développements distincts. La [fiche Faune régionale V3](FAUNE_REGIONALE_V3.md) conserve la provenance, le détail des poses, les limites de qualification et les preuves du domaine, du moteur et du navigateur ; le [suivi](SUIVI_IMPLEMENTATION.md) distingue ces résultats locaux de la CI et du build des sources antérieures.

### 9.3 Suite additive de rencontres régionales — V4

La préparation locale V4 du 11 décembre partait de l'admission recharge
`2678629878aa8983c9c9f3e447a47a278a08c7bf`. Le source correctif publié et qualifié
est désormais `d1224cc4a2b20de44df9972c663fe23a199b0552`. Il conserve l'animal V3 de chaque région et ajoute jusqu'à deux contacts sur des
sites explicitement hostiles, soit **un à trois acteurs de rencontre par scène**.
Dix contacts répartis sur huit sites de quatre mondes portent le total à 130
identités. Les quatre profils communs existants sont le Patrouilleur colonial
itinérant, le Synthétique de sécurité corporatif, le Drone xénomorphe errant et
l'Éclaireur Bad Blood nomade. Les habitants neutres et les régions de Vardos III/VII
ne reçoivent aucune de ces incursions supplémentaires.

Le premier contact reste l'individu `<regionId>-fauna`, avec son espèce, sa blessure,
son observation et sa première date conservées. Les autres contacts possèdent des
identités stables et ordonnées, communes aux deux voies. Une sortie V1/V2/V3 déjà active
termine sous son contrat ; sa migration intervient après clôture. Le dernier reçu
V3 historique reste conservé, sans réécriture rétroactive. Le dépôt, le cargo et la recharge gardent leurs règles.

Les ressources sont les planches communes déjà présentes dans le jeu. Cette suite
ne déplace pas une espèce endémique et ne produit pas de nouveaux PNG. La
[fiche Rencontres régionales V4](RENCONTRES_REGIONALES_V4.md) distingue les contrats,
les 513 tests des 28 suites CI et les 110 contrôles des quatre cas navigateur V4.
Les 92 tests unitaires locaux du gel initial restent un historique du 11 décembre,
sans addition au total CI. Les 240 compositions vérifiées par le domaine ne
constituent pas 240 explorations physiques V4 jouées ; le navigateur et la
persistance native gardent leurs preuves et préparations propres. Les cinq
observations visibles ne valent pas une approbation artistique 1:1 ; les cinq
captures de blessure masquées par Pause sont documentées comme telles.

## 10. Expédition, camp et extraction

Le cycle commun suit les phases suivantes : **relevé → préparation → insertion → progression → découverte ou chasse → retrait → transfert → retour**. Un camp et une crise modifient une phase active ; ils ne l'effacent pas. Chaque étape conserve le propriétaire de l'expédition et les participants présents.

| Phase | Action et information du joueur | État persistant |
| --- | --- | --- |
| Relevé | Examiner les informations connues et leur ancienneté | Corps, région, source et niveau de connaissance |
| Préparation | Choisir arrivée, équipement, groupe et sortie | Manifeste proposé ; aucun objet créé par le choix |
| Insertion | Atteindre la destination avec un transport compatible | Arrivée confirmée et site réel |
| Progression | Parcourir, observer, combattre ou éviter | Visites, traces, blessures, consommables et obstacles |
| Halte | Installer du matériel possédé ou utiliser un abri existant | Camp, dépôts et participants localisés |
| Retrait | Rejoindre une sortie avec la charge conservée | Trajet et objectif acquis distincts |
| Transfert | Embarquer réellement personnes et biens | Conteneur source puis réception confirmée |
| Retour | Remettre les découvertes et preuves | Reçu unique, conséquences et nouvelles pistes |

Un camp de terrain n'est pas une maison acquise. Il ne fait pas apparaître forge, soigneur ou personnel. Le guet exige un acteur présent ; un solitaire ne dort pas et ne surveille pas simultanément. La récupération suit les soins existants et ne répare pas une blessure grave par une simple animation de repos.

Les dépôts sont des conteneurs localisés. Abandonner une charge peut sauver une sortie, mais cette charge reste sur place avec son état. Une mission de récupération ultérieure peut la viser si le monde et la continuité l'autorisent. Les trophées conservent leur auteur, leur qualité, leur type de prélèvement et leur transport ; l'observation d'une proie n'attribue aucune prise.

La sauvegarde de suspension reste disponible selon les contrats actuels. Le camp offre un choix tactique, sans devenir une punition pour le joueur qui doit fermer l'application.

### 10.1 Camps et caches raccordés dans les reconnaissances V2

Le premier usage du camp concerne la reconnaissance : chaque région possède **une cache de matériel**, partagée entre ses deux voies et créditée une seule fois après interaction sur place puis extraction physique. Chaque cache rapportée fournit un kit utilisable sur ce même monde. Trois caches et trois camps au maximum sont possibles par monde ; ni changement de voie, ni nouvelle visite, ni reload ne renouvelle ce stock.

Le joueur réserve un kit dans le dossier avant le départ. La réserve devient une installation lorsque le maintien dans l’abri a réellement accompli ses **huit secondes** et que le checkpoint ou le retour est confirmé. Une réservation inutilisée est libérée lors de la clôture. Une installation réalisée reste en place après un abandon ou un échec ultérieur. Le bilan conserve toujours l’égalité : **kits disponibles + réservés + camps établis = caches rapportées**.

Lors d’une revisite, un camp établi propose une arrivée plus proche de l’abri : position locale 720 au lieu de 160, soit 560 unités de traversée gagnées. La vérification de l’abri prend deux secondes au lieu de quatre. La navette de retour garde son emplacement et exige toujours son embarquement. Les campements réutilisent l’abri et la caisse du lot de sprites existant ; l’état établi est une composition du même matériel, sans comptage d’un nouveau modèle.

Ces kits appartiennent uniquement au registre de reconnaissance. Ils ne versent pas de monnaie, ne soignent pas et ne rechargent pas les armes. Les dépôts libres d’objets, réparations, transferts de trophées, services de PNJ et logistique de compagnons décrits plus haut constituent les extensions suivantes. Le banc natif vérifie les 240 voies, y compris installations, reprise d’un maintien partiel et vraie revisite depuis un camp ; les limites de cette preuve figurent dans le rapport V2.

### 10.2 Dépôt régional de doses scellées — premier raccord

Le camp établi reçoit désormais un dépôt de **six doses au total**, commun aux voies basse et haute de sa région. Il accepte les deux consommables déjà gérés par la mallette de terrain : doses de traçage et doses de dissolvant de Wolf. Ce nombre et cette organisation sont des règles originales de la campagne. Chaque dose appartient à un seul emplacement : mallette du vaisseau, chargement de la sortie ou dépôt régional.

Dans le dossier de départ, le joueur choisit combien de doses réellement possédées emporter. Le départ débite la mallette et scelle le chargement dans la même sauvegarde confirmée que la reconnaissance. L’ouverture du dossier, un changement de voie, un kit réservé ou une revisite ne créent aucune dose. Une ancienne sortie déjà active conserve son contrat jusqu’à son retour ; elle ne reçoit pas de chargement rétroactif.

Sur le terrain, le chasseur doit rejoindre l’abri d’un camp établi, accomplir sa vérification et rester vivant sur son appui. L’accès exige la proximité réelle et un passage dégagé. Depuis la pause, **Ouvrir le dépôt du camp** confirme d’abord cette position puis présente le stock local et le chargement porté. Déposer ou retirer une dose conserve les quantités totales et la capacité disponible. Le retrait réserve aussi la place nécessaire dans la mallette pour le futur retour. Les deux voies retrouvent exactement le même dépôt ; les autres régions gardent leur propre stock.

Les doses Wolf restent scellées pendant le transport. Le service de recharge décrit au §10.3 ouvre explicitement une dose déjà déposée pour alimenter l’outil porté. Le dépôt scellé ne rétablit ni santé ni énergie ; la réserve de Medicomp du §10.4 suit son transfert propre. Une extraction réussie par la navette rend les doses Wolf encore portées à la mallette, une seule fois. Un abandon hors navette ou une défaite perd ce seul chargement ; les doses déjà déposées restent dans leur région. La récupération ultérieure du chargement perdu n’est pas encore raccordée.

Une suspension ou un rechargement conserve le manifeste et les dépôts. Si la confirmation d’un transfert échoue, le panneau garde exactement cette opération, affiche les derniers compteurs confirmés et propose son réessai. Les autres manipulations et la fermeture restent bloquées. Un changement d’onglet ne remplace pas cette opération par un checkpoint concurrent. Après confirmation, fermer le dépôt revient à la pause ; le joueur choisit quand reprendre.

La [fiche des dépôts régionaux](DEPOTS_REGIONAUX_V1.md) décrit les limites, la sauvegarde additive et les preuves. Les objets libres, les trophées, le matériel de compagnons, les réparations et les services de PNJ restent des contrats distincts à développer.

### 10.3 Ouvrir une dose au camp pour recharger son outil

Le chasseur peut rendre une charge à sa seringue de traçage ou à son dissolvant de Wolf en consommant une dose correspondante du dépôt régional. L’outil doit être réellement équipé, débloqué, sous sa capacité et disponible. L’accès physique du dépôt reste requis ; une manipulation, un soin ou une récupération d’arme en cours doit se terminer avant le service.

Le dépôt perd une dose dans la même sauvegarde où le checkpoint natif gagne une charge. La mallette centrale et le cargo scellé restent leurs propres stocks. Un outil plein, un stock vide ou une sauvegarde refusée n’annonce aucune recharge réussie. Le réessai conserve exactement la commande, y compris lorsque l’écriture a réussi mais que sa confirmation a échoué.

Après confirmation, la scène reçoit une seule reprise native en pause. Un checkpoint ordinaire ne reconstruit pas la scène. Les positions, la santé, le temps, les objectifs et la faune restent ceux du point enregistré. Ce service constitue une règle originale de logistique de la campagne ; aucune nouvelle pose de recharge, coutume universelle ou scène canonique 1:1 n’est revendiquée. Le contrat complet est dans [Recharge au camp V1](RECHARGE_AU_CAMP_V1.md).

### 10.4 Laisser une charge de Medicomp pour une autre visite

La réserve médicale reçoit une charge prise dans le Medicomp réellement porté.
Le chasseur peut la reprendre quand son équipement a une place disponible. Le
dépôt partage ses **six places totales** entre les deux consommables Wolf et les
charges médicales. Un dépôt initialement vide ne reçoit aucune dotation gratuite
lors de sa migration ; chaque nouvelle charge stockée débite le personnage.

Le même accès physique au camp est requis. Un soin en cours ou interrompu, une
manipulation, un prélèvement, une récupération d’arme ou un embarquement bloque
le service. Déposer sa dernière charge reste possible : le panneau montre le
coût sur la réserve d’urgence portée. Le choix n’entraîne aucune pénalité
d’honneur inventée.

La sauvegarde confirme ensemble les deux côtés du transfert. Dépôt et reprise
fournissent chacun une seule restauration du checkpoint natif en pause. Un
checkpoint ordinaire peut consommer des charges, mais ne peut pas augmenter ce
nombre sans le retrait confirmé du dépôt. Les pannes et réessais conservent le
même candidat, sans crédit ni débit répété.

Le joueur utilise ensuite sa commande Medicomp pour se soigner. Préparation,
application, douleur, sons et interruption restent ceux du moteur. Aucun
transfert n’écrit directement la santé ni ne protège le chasseur.

La réserve reste partagée entre les voies, et conservée après un repli. **La
dotation native en charges est toujours renouvelée à chaque nouvelle sortie
selon l’armure et la difficulté.** Le joueur peut donc préparer un camp sur
plusieurs départs ; cette tranche ne prétend pas simuler un stock médical fini
à bord. La [fiche médicale](RESERVE_MEDICALE_V1.md) documente cette limite,
la lecture stricte des versions 1 et 2 du dépôt et les points d’intégration.

## 11. Revenir dans le même monde

La revisite relit les événements depuis le dernier passage confirmé. Elle peut modifier une piste, une patrouille, un état de route ou une activité locale, avec des paramètres bornés et une origine connue. Une fermeture d'application n'est pas un événement de monde.

| Fait du premier passage | Suite cohérente | Suite interdite |
| --- | --- | --- |
| Un relais a été réparé | Son service est disponible tant qu'aucun événement ne le retire | Nouvelle récompense de réparation à chaque reload |
| Une cache a été prélevée | Conteneur vide ou renouvellement déclaré après un événement | Recréation immédiate du contenu au changement de scène |
| Une route a cédé | Détour, réparation ou évolution prévue | Pont intact parce que la carte a été rouverte |
| Une proie unique a été vaincue | Traces, carcasse selon état, réaction et mémoire | Nouvelle instance du même individu sans explication de continuité |
| Une faction a reçu une information | Réaction selon transmission et délai autorisés | Connaissance universelle du joueur dans tous les postes |
| Un captif a été embarqué | Présence dans le transport puis destination confirmée | Double vivant au site et dans la réserve |
| Un site a seulement été observé | Position et observation conservées | Récompense, inventaire intérieur ou propriété déjà accordés |

L'objectif est de donner une raison de revenir : piste non résolue, autre voie, nouvel interlocuteur, condition environnementale intéressante ou conséquence d'un acte. Les changements doivent rester lisibles dans le carnet : « passage observé avant la crue ; état actuel inconnu » est plus exact qu'une certitude sans nouvelle observation.

## 12. Clans, économie, guerre et réserve

La même planète peut héberger un terrain de chasse et un front, mais leurs états ne sont pas mélangés sans transaction explicite. Une victoire stratégique peut préparer un droit de passage ou une réaction locale ; elle ne crée pas automatiquement un village construit, un stock livré ou une base possédée. L'occupation, les services et le ravitaillement gardent leurs propriétaires existants.

Les prix, stocks et services changent seulement par les règles économiques raccordées. Le mouvement des planètes peut enrichir l'estimation d'un trajet ; il ne transforme pas chaque minute de jeu en taxation. Les factions utilisent les messages reçus et les routes disponibles. Un poste isolé n'apprend pas une faute commise ailleurs sans témoin ou transmission.

Une réserve personnelle conserve les individus acquis, capturés ou affectés selon son contrat. Le choix d'une planète et de son biome ne recrute aucune créature. Les personnages uniques, morts obligatoires de quête et captifs incompatibles restent soumis à leurs exceptions. Une mission réalisée dans la réserve ne remplace pas un rite de campagne ou la preuve de victoire d'un boss historique.

## 13. Présentation et information du joueur

La fiche d'un astre affiche son nom, son type, sa fonction, sa connaissance actuelle, ses accès et ses conditions. Les éléments utiles au départ précèdent les détails de conception. Les identifiants de versions, le statut d'un test et les noms de modules restent dans les outils de production, pas dans le déroulé normal du joueur.

Les informations peuvent être **rapportées**, **repérées**, **observées** ou **parcourues**. Cette graduation s'applique séparément à la géographie et aux habitants. Une observation ancienne conserve sa date de jeu et sa source. Un scanner ne promet ni sécurité absolue ni identité certaine à travers les obstacles.

La carte locale montre les sorties et les moyens de passage effectivement connus. Le carnet relie objectif, preuve et retour. Si une activité est indisponible, la raison est concrète : arrivée non reconnue, transport inadapté, rang requis, site non produit ou incident de sauvegarde. Aucun bouton ne prétend lancer un contenu absent.

## 14. Production des images, animations et sons

Le [cahier des sprites](ART_ET_SPRITES.md) décrit les familles d'assets, leur emploi et leur preuve. Les images orbitales, les décors de sol, les éléments interactifs et les animations sont produits séparément selon leurs usages. Un globe illustré n'est pas un terrain ; une planche de six sujets n'est pas une animation à six images ; un paysage aplati ne fournit pas ses couches de parallaxe.

Chaque ressource possède un identifiant stable, une provenance, un chemin, un cadrage, un pivot, une échelle d'emploi et son état de revue. Les mêmes mondes conservent leur identité entre carte et sol. La palette peut évoluer avec la lumière sans changer leur nom ou leur inventaire de formes. Les créations originales sont nommées comme telles ; la fidélité 1:1 à une œuvre reste une revue ciblée sur la référence exacte.

Les sons soutiennent le choix : vent dans l'abri, crue en approche, glace sous charge, évent actif, relais reçu, verrouillage du rendez-vous et confirmation du retour. Les sons du monde, les instruments du chasseur et la musique restent trois couches distinctes. Les effets visuels et sonores suivent l'état réellement actif et se suspendent correctement.

## 15. Parcours de référence

### PV-A — Reconnaître un monde et retrouver son orbite

Le joueur relève un corps depuis le système, le sélectionne et commence une approche. La cible avance lentement ; le rendez-vous reste lié à son ID. Le joueur suspend, ferme puis reprend sa campagne. Les positions reprennent au même temps accepté. L'observation précédente reste rattachée au corps, sans seconde découverte ni récompense. L'arrivée confirme la portée réelle de l'activité disponible.

### PV-B — Oseris, lisière et hauteurs

L'expédition conserve la chasse historique et ajoute un choix d'approche contextualisé : lisière exposée ou hauteur plus longue. Les deux voies rejoignent les secteurs existants par des seuils définis. Une pluie locale peut altérer la fraîcheur d'une piste, jamais déplacer gratuitement la proie. Le retour transporte les seules prises et observations réellement acquises. La deuxième visite conserve la connaissance des accès.

### PV-C — Pelagos, passage côtier

Un site côtier possède une voie basse et une voie haute. La condition de marée est annoncée, puis le passage bas se ferme selon la règle locale raccordée. Le joueur atteint l'abri, contourne ou attend une durée de jeu bornée. Aucun vaisseau, compagnon ou coffre ne traverse l'eau sans le moyen prévu. L'extraction reste accessible avec le matériel autorisé au départ.

### PV-D — Nivalis, refuge et galerie

Le groupe atteint un refuge avant une zone de faible visibilité. La monture attend au seuil. La galerie conserve son étage, ses obstacles, les réserves laissées et la direction du retour après reprise. Une découverte profonde ouvre une piste ; elle ne crédite pas le Cryostalker. L'approfondissement à trois niveaux ne remplace pas le parcours historique sans raccord explicite.

### PV-E — Monde nouveau, première reconnaissance

La carte affiche un corps original avec signal et risque documentés. Une reconnaissance disponible possède une arrivée, des relevés locaux et une sortie. Les données ramenées mettent à jour le carnet une seule fois. Si seule l'étude orbitale est intégrée, l'interface et le suivi l'annoncent ; aucune chasse fictive n'est déclenchée pour masquer la profondeur manquante.

### PV-F — Front et territoire partagé

Le même corps possède un front explicitement relié. Le joueur retrouve ses territoires et leur progression. Une conséquence de guerre peut proposer une expédition locale, mais celle-ci vérifie son propre groupe et sa propre sortie. La carte ne copie pas les revenus stratégiques dans l'inventaire personnel. Le changement de monde conserve l'horloge, l'identité du front et les informations acquises.

## 16. Critères d'achèvement

Le chantier est achevé pour une fonction lorsque son contrat, ses données, son affichage, sa persistance et son comportement ont les preuves adaptées. La [liste des recettes](RECETTES.md) distingue les contrôles de domaine, les parcours navigateur et les revues artistiques. Les fonctions conçues mais absentes restent ouvertes dans le suivi ; une génération d'image ou une compilation ne les ferme pas.

Les nouvelles destinations doivent être navigables sans casser les anciennes. Les mouvements doivent être lents, déterministes, persistants et suspendables. Les scènes locales doivent conserver entrée, acteurs, charge et sortie. Les images doivent être réellement consommées par leur scène et contrôlées à l'échelle d'emploi. Les effets sur la chasse doivent être joués dans leur périmètre précis avant d'être annoncés comme généralisés à toutes les planètes.

## Sources et raccords

- [Registre galactique](../../../app/game/galaxyRegistry.ts), [navigation](../../../app/game/galaxyNavigation.ts), [raccord de campagne](../../../app/game/GameClient.tsx).
- [Secteurs des huit chasses](../../../app/game/worldScreens.ts), [carte de chasse](../../../app/game/ExplorationMap.tsx), [branches locales](../../../app/game/systems/expansionExplorationRegions.ts).
- [Terrain du monde natal](../../../app/game/systems/homeworldTerrainV231.ts), [instances](../../../app/game/systems/homeworldInstancesV241.ts), [zones Elite](../../../app/game/systems/homeworldEliteZonesV242.ts).
- [Générateur de planètes](../../../app/game/PlanetGeneratorV103.tsx), [formes paramétriques](../../../app/game/systems/clanWarShapeAtlasV115.ts), [limites cartographiques](../../planet-generator-v154/README.md).
- [SYS-03 expéditions](../approfondissement-systemique-20261207/03-exploration-planetaire-expedition.md), [approfondissement des profondeurs et retours](../approfondissement-systemique-20261207/SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), [règles transversales](../approfondissement-systemique-20261207/REGLES_TRANSVERSALES.md).
- [Planètes et communautés](../planetes-tribus/PLANETES.md), [culture yautja](../culture-yautja/README.md), [relecture des créations](../culture-yautja/RELECTURE_DES_CREATIONS.md).

Les références externes épinglées du [guide du projet](../../GAMEDEV_AGENT_GUIDE.md) restent des références méthodologiques pour la génération reproductible et le raccord à un moteur personnalisé. Elles étaient indisponibles pendant la reprise initiale documentée des 10–11 décembre et n’avaient pas été relues. Le travail réalisé s’appuie sur les consignes locales accessibles et sur les preuves du chantier ; ces références externes n’attestent aucun fait de lore ni résultat de ce chantier.
