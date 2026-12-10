# Yautja : The Long Hunt — Atlas des mondes de chasse

Version documentaire 1.0 — 16 septembre 2026. Conception pour le mode Expédition en 2D de profil avec parallaxe.

## Portée de cette livraison

Ce dossier définit les mondes, leur identité, leurs parcours et leurs besoins de production. Il comprend quatorze propositions principales correspondant aux libellés uniques de la liste, plus une quinzième fiche facultative pour le second lien « Forest ». Les deux pages Forest ont des identifiants OneNote différents ; leur contenu n'a pas pu être consulté, car la connexion SharePoint est indisponible. Leur titre ne permet pas de connaître leur référence visuelle exacte. La forêt du terminateur Umbra-Terminus est donc une interprétation proposée pour ce second lien, pas une lecture de la page.

Hypothèse de travail : une planète par identité de biome, chacune contenant plusieurs milieux voisins cohérents. Cette structure permet de réemployer les destinations déjà présentes dans la galaxie. « Forêt Europe » et « Forêt US » désignent ici des inspirations botaniques et paysagères ; Eryndor-V et Sequoia-IX sont des mondes originaux, pas des reconstitutions géographiques de la Terre. Si ces libellés désignent au contraire des chasses sur Terre, leurs parcours peuvent devenir deux régions de la même planète sans dupliquer toute une planète terrestre.

La base consultée est le dépôt V35, branche main au commit abd0fda5b4540bf315e7a72303d69fdcabb5f297 du 13 septembre 2026. Les registres centraux contiennent 24 destinations planétaires et huit contrats de chasse reliés à des terrains. Une destination cartographiée ne prouve pas qu'elle possède une mission. L'audit source est joint. La version du site publié et son comportement en partie n'ont pas été vérifiés pendant cette conception.

Les descriptions, graphes, boss additionnels, dialogues implicites, outils locaux et objectifs ci-dessous sont des propositions. Les identités issues du dépôt sont signalées. Tous les nouveaux noms et scénarios appartiennent à la fiction de notre jeu ; ils ne constituent pas des affirmations sur le canon Predator/Alien. Xeno Prime conserve le nom demandé précédemment, sans être présentée comme une origine canonique de l'espèce. Les personnages connus de la franchise ne sont pas distribués comme compagnons automatiques.

Le JSON a un schéma éditorial indépendant. Il n'est pas directement chargeable par le jeu. Les cartes montrent des relations de secteurs et des intentions d'altitude, pas des géométries de collision terminées. Aucun sprite, fichier audio ou niveau jouable n'est livré par cet atlas.

## Format d'une planète complète

Chaque fiche définit huit grandes sous-régions avec repères, rencontres, secrets, passages et accès souterrains ou intérieurs. Les quatre sous-niveaux nommés par fiche détaillent des lieux à inclure dans le découpage de ces régions ; il ne faut pas les compter automatiquement comme quatre grandes régions supplémentaires. Le nombre identique de rubriques sert à comparer les dossiers, et n'impose pas huit rectangles identiques dans le moteur.

La cible de production initiale est généralement de 40 à 60 salles ou segments construits à la main par planète principale, pouvant varier selon son rythme. Ce volume est un objectif de découpage, pas un nombre de salles actuellement dessinées. Réserver davantage d'espace à une canopée, une vallée ou un quartier lorsque la navigation l'exige. Une scène longue peut comporter plusieurs cadrages ; un petit intérieur peut tenir dans un seul écran.

Pour chaque sous-région, produire les six fonctions suivantes lorsqu'elles ont un intérêt réel : arrivée et lecture du repère ; bifurcation permettant un choix ; observation d'un comportement de proie ; situation utilisant l'outil local ; branche de récompense ; raccord au secteur suivant ou raccourci. Les distribuer librement dans les salles. Ne pas les enchaîner dans le même ordre sur tous les mondes.

Les durées restent à mesurer. Une ambition de 2 à 4 heures pour une première expédition approfondie et de 5 à 8 heures pour l'exploration complète d'une planète majeure peut servir à dimensionner le projet, mais elle ne découle ni de la largeur du terrain ni du nombre de collectibles. Ces valeurs sont des hypothèses à éprouver après une session de jeu sans connaissance des solutions. Ne pas multiplier ces fourchettes pour annoncer une durée totale garantie.

## Règles de level design

La planète doit expliquer ses supports et ses circulations. Une branche jouable rejoint un tronc de taille compatible avec sa portée ; une plateforme de ville repose sur une structure ; une grotte descend réellement sous le terrain ; l'eau possède un bassin et une évacuation. Chaque construction a une fonction : extraction, logement, transport, observation, énergie ou rituel. Les bâtiments ont une emprise compatible avec leurs intérieurs.

Définir H comme la hauteur réelle de la collision du chasseur debout dans le build de référence. Calibrer les portes, prises et appuis à partir de H et des enveloppes mesurées de saut, grimpe et réception. Une ouverture principale vise au moins 1,25 H de hauteur utile ; un couloir de combat doit laisser place au déplacement et à l'allonge de l'arme. Ces ratios sont des points de départ, à ajuster à l'animation et au gameplay. Ne pas convertir les 8 400 unités des anciennes chasses en kilomètres.

Un passage obligatoire doit rester sous l'enveloppe de saut validée avec une marge d'environ 15 %, à ajuster aux tests. La variation de fréquence d'affichage et les commandes manette ne doivent pas exiger une précision différente. Les passages experts peuvent exploiter davantage de l'enveloppe, mais leurs enjeux et sorties restent visibles. Une chute ne révèle pas un danger fatal après que le joueur ne peut plus réagir.

Chaque monde possède plusieurs cycles et au moins deux approches de son objectif majeur. Le chemin haut donne une information ou une position différente du chemin bas. Les routes discrètes échangent temps, visibilité, bruit ou consommation ; elles ne reconduisent pas systématiquement le joueur au même combat obligatoire. Les raccourcis sont ouverts depuis leur côté éloigné et leur état est sauvegardé.

Les coordonnées des cartes sont abstraites. Une arête représente un passage bidirectionnel planifié. Son mécanisme, son lieu de déverrouillage et son retour sont explicités. Les mécanismes de secteur sont acquis ou activés dans une zone accessible avant leur propre barrière. L'implémentation devra distinguer un outil possédé d'un pont activé, d'un courant calmé et d'une porte ouverte : une seule variable « secteur visité » ne suffit pas à les rendre équivalents.

Pour chaque entrée d'intérieur, enregistrer le secteur, la porte ou brèche visible, son orientation, l'identifiant de destination et un point de réapparition sûr. La sortie restaure le côté correct de la porte. Précharger le voisin le long de chaque connexion accessible et décharger les salles éloignées, en conservant leurs états. Le voyage rapide s'ouvre après découverte et ne remplace pas la première traversée.

Le graybox est accepté lorsque l'on peut partir du point d'insertion, obtenir les outils nécessaires, rejoindre l'objectif par les approches promises et rentrer après son combat. Rejouer la même chaîne avec météo défavorable, raccourcis ouverts, boss vaincu, compagnon incompatible avec un passage et sauvegarde rechargée. Une ressource perdue ne doit pas enfermer le joueur dans une zone ; une sortie de repli demeure possible sans annuler gratuitement le risque de la mission.

## Parallaxe et direction artistique

Chaque monde utilise six couches, dont le contenu est défini dans sa fiche. Les coefficients ci-dessous représentent la fraction du déplacement caméra appliquée à la couche : 0 reste presque fixe, 1 suit le monde de jeu. Les valeurs sont des réglages initiaux à ajuster au cadrage.

| Couche | Coefficient initial | Contenu et responsabilité |
| --- | --- | --- |
| L0 | 0,02 | Ciel, astres, voûte très lointaine ; pas de collision. |
| L1 | 0,10 | Relief ou skyline lointain ; silhouettes identifiables. |
| L2 | 0,25 | Masses de forêt, falaises, quartiers ou récifs intermédiaires. |
| L3 | 0,50 | Fond proche de la salle ; ouvertures et repères de profondeur. |
| L4 | 1,00 | Terrain, personnages, objets interactifs et supports ; dessin et collision restent alignés. |
| L5 | 1,15 | Avant-plan ponctuel ; effacement local lorsqu'il masque le joueur, une sortie ou un télégraphe. |

Toutes les couches conservent une origine de monde stable. On ne redémarre pas une montagne ou une tour à chaque salle. Lorsqu'un bâtiment visible au fond devient visitable, un passage explicite amène à son plan ; une simple translation de parallaxe ne le transforme pas silencieusement en plateforme. La parallaxe verticale doit être limitée dans les cavernes et les intérieurs étroits pour préserver leur volume.

Le joueur, les proies et les prises restent lisibles sur les trois conditions d'éclairage les plus contraignantes de chaque planète. Les silhouettes, contrastes de valeur et animations signalent les dangers ; la couleur seule ne suffit pas. La pluie, la neige, les spores et les néons sont limités en densité devant le gameplay. Les éclairs brefs et la pulsation Xeno disposent de réglages de réduction. Une hallucination peut brouiller un renseignement, jamais déplacer la vraie collision d'un appui.

## Contrat des assets

Chaque famille d'assets de la fiche est un lot à produire ; elle n'est pas un fichier déjà dessiné. Constituer pour chaque lot : ID stable, propriétaire du biome, rôle, dimensions de référence, densité de pixels, pivot ou ancrages, collision séparée, variantes, états, événements d'animation, couche de rendu, droits de provenance, chemin de chargement et statut de validation.

Un kit de terrain couvre centre, bord gauche/droit, angle intérieur/extérieur, pente, raccord de profondeur, plafond, embranchement et sortie. Les grosses racines, arches et bâtiments sont des volumes propres lorsqu'un assemblage répétitif détruirait leur silhouette. Un kit partagé peut fournir le code d'une porte ; il ne doit pas imposer le même décor à toutes les planètes. Contrôler les raccords à l'échelle du joueur, sur longues séquences et pendant le mouvement de caméra.

Les animations environnementales couvrent apparition ou déploiement, attente, avertissement, activation, état actif, interruption, récupération, état détruit et persistance quand ces états existent. Un geyser a un avertissement avant l'émission ; une membrane de ruche montre l'état de son passage ; un rail indique le sens de son trafic. Les FX ne déclenchent pas les dégâts : ils suivent un événement de simulation unique.

Conserver la révision Expédition 1.1 du 14 septembre 2026 : anatomie entière du Yautja dans chaque frame ; masque, dreadlocks, canon, gantelets, lames, armures, armes et autres éléments personnalisables en couches séparées. Chaque composant suit les poses, ses occultations et ses animations propres. Les asymétries sont contrôlées à gauche et à droite. Les nouvelles actions des biomes sont raccordées au catalogue existant avant de créer des doublons : grimpe, balancement, équilibre, sable, nage, interaction, prélèvement, soin et transport.

Les prompts visuels des fiches servent à fixer une scène de référence. Produire ensuite les couches et assets isolés selon des gabarits communs. Une image complète ne donne ni un tileset raccordable ni des collisions justes. Conserver une scène de contrôle par biome montrant terrain, personnage à l'échelle, prise, passage, obstacle et profondeur.

## Chasse, écologie et rencontres

Chaque créature possède un territoire, une ressource et un moyen de perception. Les proies circulent vers l'eau, leur nid ou les zones de nourrissage ; les prédateurs suivent leurs pistes. Les humains utilisent routes, relais et abris. Les synthétiques et drones ont une mission et des limites de réseau. Le système s'appuie sur des populations limitées par salle et une simulation simplifiée à distance ; il ne simule pas une planète entière.

Les indices doivent permettre une décision : sens d'une piste, surface foulée, passage récent, activité d'une meute, panne du réseau, transfert d'hôtes. Scanner précise une information disponible dans le monde. La perception suit la géométrie et les obstacles ; une alerte est transmise par un canal identifié et peut être interceptée ou interrompue.

Les boss historiques sont conservés avec leur mission : Commandante Vey sur Oseris-IV, Cryostalker Alpha sur Nivalis-K, Le Bad Blood sur Cinder-12, Matriarche Sandmaw sur Serekh-9 et Léviathan abyssal sur Pelagos-M. Les rencontres inédites des fiches s'ajoutent à leur continuité. Ne pas remplacer l'insigne de Vey ou le masque du Bad Blood par un crâne générique. Chaque prélèvement correspond à ce qui est montré et transportable.

Sur Xeno Prime, les hôtes, les galeries d'approvisionnement et les ressources expliquent la concentration de la ruche. La résine colonise un relief, des cavités et des installations ; la planète n'est pas un tas uniforme de chair. Drone, guerrier ou reine ne doivent pas recevoir des variantes biologiques supplémentaires sans conception et attribution. Les castes inventées sont explicitement marquées comme originales. L'acide est un danger local de blessure, de projection ou d'accumulation signalée ; il ne transforme pas automatiquement toutes les mers de la planète en acide.

## Honneur, civils, compagnons et vaisseau

L'honneur suit les règles du clan choisies pour le jeu et expliquées au joueur. Un civil non combattant de Vardos n'est pas une proie par défaut. Une personne armée n'est pas automatiquement coupable ou une cible valable : le contrat, son comportement et les règles de la mission définissent le choix. Les conséquences des tirs accidentels, sabotages et dégâts indirects doivent être attribuables et journalisées.

La sécurité locale réagit aux crimes et intrusions qu'elle peut détecter. Les Enforcers yautja poursuivent un joueur Bad Blood selon le système global prévu. Ils apparaissent par des points d'arrivée et des itinéraires valides, avec signes annonciateurs et possibilités de fuite ou de reddition adaptées à la mission. Une poursuite ne surgit pas à l'intérieur d'un sas fermé sans accès. Elle n'empêche pas une interaction de sortie indispensable pendant son animation.

Les quêtes peuvent débloquer un compagnon original, mais son recrutement demande un choix distinct. Son compartiment, ses objets et sa présence à bord exigent à la fois recrutement et affectation active. Les héros connus restent des alliés rares à débloquer séparément. Une mission obligatoire demeure réalisable en solo ; les compagnons ont des règles pour l'eau profonde, les conduits, la chaleur et les prises trop étroites. Ils attendent dans un lieu sûr lorsque leur navigation n'est pas disponible.

Le vaisseau personnel conserve préparation, équipement, soins, trophées et départs. Homeworld conserve ville, interactions sociales, forge et ses biomes propres. Les nouvelles planètes enrichissent la carte et les contrats ; elles ne déplacent pas automatiquement les fonctions de ces deux hubs. Les montures et véhicules sont disponibles seulement après obtention, avec lieux d'appel et de stationnement compatibles ; ils ne traversent pas toutes les salles étroites.

## Audio et feedback

Organiser les sons par monde puis par rôle : ambiance, piste, combat, boss, extraction, interactions et faune. Un manifeste référence les fichiers réellement disponibles. Un fichier témoin indique un besoin de production et n'est jamais traité comme un son lisible. À la construction du manifeste, rechercher les extensions compatibles et choisir une priorité explicite ; ne pas compter sur l'énumération arbitraire de fichiers depuis le navigateur.

Si une ressource manque, garder la partie fonctionnelle et silencieuse pour cet événement. Lorsqu'un vrai fichier est présent, le lecteur l'utilise et applique le volume de sa catégorie. Une musique absente ne déclenche ni erreur bloquante ni répétition de requêtes à chaque frame. La lecture respecte le geste initial requis par le navigateur et conserve pause, reprise et changement de salle.

Composer des thèmes originaux avec des stems exploration, piste, tension, combat et extraction. Conserver une pulsation et des raccords compatibles entre stems. Les avertissements nécessaires au gameplay disposent aussi d'un signal visible. Les traces sonores de proies viennent d'une position identifiable et ne révèlent pas automatiquement les ennemis à travers toute la carte.

## Persistance et production

Conserver les identifiants existants des cinq mondes repris dans cet atlas parmi les huit chasses existantes, ainsi que ceux des destinations cartographiées choisies. Préserver également les trois autres contrats : swamp-hydra, fungal-hivemind et ruins-ancient-guardian, avec leurs prérequis, capacités, récompenses et liens de campagne. Ajouter les nouvelles identités et types de biome sans transformer les sauvegardes actuelles. Les nouveaux contrats d'extension possèdent leurs propres IDs. Le joueur peut retrouver ses missions terminées, trophées, monnaie et équipements.

Enregistrer séparément : sous-régions découvertes, sorties connues, mécanismes, outils, raccourcis, objectifs, récompenses réclamées, états de boss, compagnons recrutés/affectés et points d'extraction. Les événements de récompense sont idempotents : recharger ne les accorde pas deux fois. Une sauvegarde dans un intérieur rouvre celui-ci si son état est valide, sinon reprend à son entrée sûre en conservant la progression.

Prévoir trois passes de livraison : géographie traversable et objectifs complets ; rencontres et états persistants ; art, son et finition. Une première planète étalon sert à calibrer le pipeline, puis chaque autre monde reçoit sa propre géographie. Cela organise la production sans réduire la portée finale du dossier à un prototype.

Pour le web, charger les assets des secteurs utiles ; mesurer mémoire des textures décodées et temps de frame sur les appareils réellement ciblés. Un objectif de 60 images/s représente environ 16,7 ms par image et reste une cible à mesurer. Définir une qualité réduite des effets et arrière-plans qui préserve les collisions, les proies et les informations de gameplay. Aucun budget de mémoire fiable ne peut être annoncé sans les assets et le matériel de référence.

## Recette transversale avant de déclarer une planète terminée

1. Terminer le contrat principal depuis une sauvegarde vierge sans commande de débogage ; récupérer le trophée et l'observer à bord après extraction.
2. Parcourir chaque connexion dans les deux sens autorisés ; vérifier repères, cadrage, orientation des portes et points de réapparition.
3. Vérifier les outils dans un ordre défavorable et les raccourcis avant/après sauvegarde ; aucune barrière ne demande sa propre récompense.
4. Provoquer météo, marée, panne ou événement majeur dans chaque secteur concerné ; une route de repli cohérente demeure praticable.
5. Tester les sens des ennemis : dissimulation, obstacle, bruit, perte de contact, alerte relayée, retour à l'activité et mort du relais.
6. Tester chaque boss avec les armes de départ autorisées et ses contre-mesures de terrain ; aucun dégât nécessaire ne dépend d'une animation purement visuelle.
7. Vérifier civils, honneur, sécurité locale et Enforcers ; chaque conséquence importante est expliquée au débriefing.
8. Vérifier clavier/manette, pause, changement de focus, reprise, fréquence variable, mobilité réduite de caméra et effets atténués.
9. Tester fichiers audio présents/absents et textures de qualité réduite ; les indices essentiels restent compréhensibles.
10. Effectuer une capture réelle en jeu de chaque sous-région et de chaque phase de boss. Les images de direction artistique ne servent pas de preuve de réalisation.

Les résultats automatiques joints à cet atlas concernent uniquement la cohérence des données et des graphes éditoriaux. Ils ne remplacent aucune de ces recettes dans le jeu.


---

# Correspondance avec ta liste

Les noms existants sont repris. Les nouvelles identités et extensions sont des créations du jeu. La variante Umbra-Terminus répond au deuxième libellé Forest sous une hypothèse explicitement signalée.

| Demande | Monde retenu | État de départ |
| --- | --- | --- |
| Forest | Mycora-Nox — Forêt des heures bleues | destination cartographiée à construire |
| Desert | Serekh-9 — Les Mers de verre | base existante à étendre |
| Desert arid | Ferrum-6 — Les Failles de rouille | destination cartographiée à construire |
| Tundra | Nivalis-C — Les terres du dégel | destination cartographiée à construire |
| Glace | Nivalis-K — La faim sous la banquise | base existante à étendre |
| Savane | Kaail-Prime — Les Grandes Traversées | destination cartographiée à construire |
| Forest europe | Eryndor-V — Les bois du cerf de pierre | nouvelle conception |
| Forest tropical | Oseris-IV — Les pluies hautes | base existante à étendre |
| Forest US | Sequoia-IX — Les géants du ravin rouge | nouvelle conception |
| Forest (deuxième lien — interprétation proposée) | Umbra-Terminus | destination cartographiée à construire |
| Mountain | Khar-Sul — Les marches du ciel | nouvelle conception |
| Lava | Cinder-12 — La Couronne de braise | base existante à étendre |
| Ocean | Pelagos-M — Les Archipels engloutis | base existante à étendre |
| Xeno Biome | Xeno Prime — La Couronne engloutie | nouvelle conception |
| City biome — mégacité cyberpunk | Vardos-III — La Ville des mille strates | destination cartographiée à construire |

Les quinze fiches regroupent 120 sous-régions de conception, 60 descriptions de sous-niveaux, 45 rencontres majeures, 45 activités secondaires et 120 familles de production. Ces nombres comptent des éléments de dossier, pas du contenu réalisé dans le jeu.

Les schémas sont abstraits : les positions indiquent la structure des accès, pas une carte à l’échelle ou un niveau prêt à charger.


---

# Mycora-Nox — Forêt des heures bleues — Forest

**Statut :** destination cartographiée à construire. Forêt crépusculaire cartographiée, sans mission : arbres parasités communiquant par éclairs bioluminescents, prédateurs symbiotiques, réseau sensible aux sondes, hallucinations sporales. Identité distincte de Mycora-V.

Une forêt alien parasitée transmet des signaux lumineux entre ses arbres. Les prédateurs symbiotiques lisent ce réseau, obligeant le chasseur à comprendre ce que ses propres déplacements révèlent.

## Géographie et manière de chasser

Une vallée encaissée reçoit peu de soleil direct ; les falaises prolongent son crépuscule. Des parasites lumineux vivent dans les nervures des arbres, dont les racines conduisent les eaux vers une faille drainante. La forêt reste structurée par de grands végétaux ligneux, tandis que Mycora-V conserve son identité fongique dominante. Aucune résine de ruche ni infrastructure xénomorphe ne remplace cette écologie.

Toucher les feuillages ou activer une sonde déclenche une propagation lumineuse que certains prédateurs suivent. Observer les délais permet de remonter une piste ou fabriquer une diversion. Les spores produisent des échos visuels périphériques annoncés ; filtre, courant d’air et recul réduisent l’exposition sans jamais dissimuler collisions, ennemis réels ou télégraphes.

**Palette de référence :** #142634 — ombres bleues ; #347F8C — réseau cyan ; #5F7184 — écorce vitreuse ; #D5BC89 — signaux anciens.

## Les huit sous-régions

### A — Racines du débarquement

**Milieu :** entrée. La terrasse rocheuse du débarquement domine les racines. Un chemin descend vers le bassin ; les racines épaisses remontent au belvédère. Le premier feuillage parasité montre comment un contact transmet une alerte entre deux arbres.

**Repère :** Une arche de troncs.

**Rencontre :** Des brouteurs transmettent l’alerte.

**Secret :** Une racine protège un repère.

### B — Bassin des reflets

**Milieu :** vallée humide. Des berges entourent une eau peu profonde. On traverse sur racines basses ou pierres ; le déversoir rejoint la faille. Les reflets troublent le pistage sans masquer les corps ; une rive haute permet d’observer.

**Repère :** Un arbre blanc traverse l’eau.

**Rencontre :** Un nageur approche.

**Secret :** Une berge conserve une trace.

### C — Belvédère des lamelles

**Milieu :** camp abandonné. Le camp occupe un balcon minéral accessible depuis A par des prises ordinaires. Une rampe redescend dans le tronc creux. Le coffre des crampons reste au sol, devant une paroi d’écorce lisse.

**Repère :** Trois voiles vibrent.

**Rencontre :** Le capteur répond aux éclairs.

**Secret :** Un journal distingue les empreintes.

### D — Ponts de couronne

**Milieu :** canopée. Les houppiers se rejoignent par branches et troncs inclinés. Plusieurs niveaux permettent embuscade et contournement ; les branches basses rattrapent les chutes. Le vent annonce les supports mobiles et certaines fourches ventilées dissipent les spores.

**Repère :** La couronne encadre la lune.

**Rencontre :** Des guetteurs suivent les relais.

**Secret :** Une branche rejoint un poste.

### E — Tronc cathédral

**Milieu :** intérieur végétal. L’arbre évidé possède un sol racinaire et des consoles cicatrisées. Les ouvertures relient bassin, belvédère et corniches. Des bouffées sporales traversent les chambres latérales, tandis que l’axe central conserve ventilation, visibilité et sortie.

**Repère :** Les nervures illuminent le vide.

**Rencontre :** Une bête défend sa chambre.

**Secret :** Une balise attend réparation.

### F — Faille des eaux noires

**Milieu :** caverne drainante. Le déversoir alimente un cours souterrain bordé de banquettes. Des racines traversent les fissures et fournissent des prises verticales. Une galerie haute garde un passage sec ; les crues préservent les deux issues.

**Repère :** Une racine traverse la roche.

**Rencontre :** Une onde annonce les nageurs.

**Secret :** La décrue expose un fossile.

### G — Corniches d’ambre

**Milieu :** lisière rocheuse. La falaise étagée relie tronc, faille et canopée. Des arbres tombés appuyés sur roche créent les traversées. Les plaques de résine ralentissent ; les alcôves ventilées permettent d’observer avant la sente supérieure vers l’objectif.

**Repère :** Des coulées ambrées barrent le bleu.

**Rencontre :** Un symbiote inspecte les alertes.

**Secret :** Une alcôve contient des composants.

### H — Couronne du veilleur

**Milieu :** objectif. Trois plateformes naturelles se relient par branches larges. Les approches rocheuse et haute débouchent séparément ; les branches basses rattrapent les chutes et remontent au tronc. L’extraction attend sur une épaule minérale accessible.

**Repère :** Un anneau pulse au sommet.

**Rencontre :** Le veilleur suit les relais.

**Secret :** Son repos révèle le rythme.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Sentier entre racines. | libre | Toujours praticable. |
| A ↔ C | Rampe rocheuse. | libre | Toujours praticable. |
| B ↔ E | Racine traversant le bassin. | libre | Toujours praticable. |
| C ↔ E | Fente et escalier racinaire. | libre | Toujours praticable. |
| C ↔ D | Écorce vitreuse. | crampons à lamelles — secteur C | Toujours praticable. |
| D ↔ G | Branches ancrées sur falaise. | libre | Toujours praticable. |
| E ↔ G | Corniche du tronc. | libre | Toujours praticable. |
| B ↔ F | Déversoir avec banquette sèche. | libre | Toujours praticable. |
| F ↔ G | Racine vitrifiée verticale. | crampons à lamelles — secteur C | Toujours praticable. |
| G ↔ H | Sente rocheuse. | libre | Toujours praticable. |
| D ↔ H | Fourche supérieure lisse. | crampons à lamelles — secteur C | Toujours praticable. |
| E ↔ F | Galerie sèche racinaire. | libre | Toujours praticable. |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Poche du repère | A : entre contreforts. | Lire une piste contradictoire. | Racine du sentier. |
| Chambre sporale | E : fissure basse. | Mesurer les émissions. | Balcon ventilé. |
| Siphon sec | F : banquette haute. | Observer les nageurs. | Même banquette. |
| Observatoire creux | G : porte fossilisée. | Réparer le relais. | Corniche de G. |


## Écologie et adversaires

- Lumivère : brouteur ; déclenche le réseau en fuyant ; contourner son groupe.
- Veilleur à membranes : carnivore symbiotique ; suit les alertes ; détourner un relais.
- Sillonneur d’eau noire : piscivore ; suit les remous ; employer une berge ou un leurre.
- Bélier d’écorce : herbivore territorial ; charge les vibrations ; esquiver derrière un contrefort.


## Dangers et réponses

- Spores : organes gonflés et poussière visible ; rejoindre l’air ventilé ou filtrer.
- Branches mobiles : craquements et flexion ; attendre après la rafale.
- Crue : repères d’eau et grondement ; gagner la galerie sèche permanente.


## Quête principale — Mémoire des branches

1. Observer en A une alerte transmise sans animal.
2. Récupérer les crampons C et comparer les réponses B.
3. Réparer la balise E puis isoler le signal par D ou G.
4. Affronter le veilleur H et extraire les relevés.

**Conséquence :** Une nouvelle mission documente la symbiose et ouvre des contrats de manipulation du réseau.

## Chasses et activités secondaires

- Éclats trompeurs : détourner trois relais ; leurre directionnel.
- Repère sans nom : retrouver deux marques ; camp restauré.
- Air clair : relever trois courants ; refuges ventilés cartographiés.


## Rencontres majeures

### Le Bélier de verre — mini-boss

Dans E, un grattement annonce la charge. Il attaque d’abord les contreforts, puis les contours du tronc ; esquiver derrière les consoles et frapper après son choc. Les émissions sporales restent sur les côtés.

**Récompense :** Plaque décorative et raccourci intérieur.

### Le Sillonneur aveugle — mini-boss

Dans F, une onde précède le surgissement. Il mord une berge, puis produit des remous leurres ; comparer onde et ombre réelle, attirer sa morsure contre un seuil rocheux, changer de banquette pendant sa récupération.

**Récompense :** Composants et relevé aquatique.

### Le Veilleur des heures bleues — boss

En H, ses membranes s’ouvrent avant le bond. Il suit d’abord les alertes récentes, puis coupe certains relais et change de perchoir. Déclencher un faux signal, esquiver son atterrissage et contrer ; les trois embranchements offrent une fuite.

**Récompense :** Trophée original et archive symbiotique.

## Progression et seconde visite

**Outil local :** Crampons à lamelles pour écorce vitreuse. — obtention prévue en C.

- Gravir C–D.
- Remonter F–G.
- Franchir D–H.


**Revisite :** Des contrats permettent d’observer d’autres rythmes du réseau.

**États persistants :** Crampons, camp et balise persistent ; spores, crues et lumière ne ferment aucun retour.

## Décor et parallaxe

- L0 : ciel bleu presque fixe et lune.
- L1 : falaises froides, défilement très lent.
- L2 : couronnes distantes, éclairs propagés.
- L3 : troncs et relais hors parcours.
- L4 : branches porteuses et silhouettes nettes.
- L5 : feuilles latérales, transparence pendant les combats.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | Roche, écorce, berges. | Sève par nappes. | P0 |
| volumes/supports | Contreforts, branches, tronc creux. | Flexion annoncée. | P0 |
| fond | Falaises, couronnes. | Éclairs en réseau. | P0 |
| avant-plan | Feuilles latérales. | Balancement, effacement. | P0 |
| interactions | Balise, camp, relais, prises. | Réparation et réponse. | P0 |
| faune | Quatre espèces complètes. | Repos, piste, fuite, attaques. | P0 |
| boss | Trois silhouettes propres. | Phases et récupérations. | P0 |
| FX | Spores, eau, réseau lumineux. | Propagation et dissipation. | P0 |


## Ambiance sonore

**Ambiances :** Gouttes, bois tendu et résonances symbiotiques originales.

**Musique :** Stems exploration, piste, combat et extraction ; percussions boisées espacées.

**Réactivité :** Densité liée aux relais actifs ; repères visuels et fonctionnement sans fichiers audio.

## Prompt de direction visuelle

Décor panoramique original pour un jeu de chasse en 2D de profil, forêt alien au crépuscule. Montrer un immense tronc ligneux creux, des racines rejoignant une rive et trois niveaux de branches soutenus par une anatomie végétale crédible. Des parasites lumineux logés dans les nervures transmettent éclairs cyan entre les arbres ; quelques poches sporales restent visibles en périphérie. des falaises encaissent la vallée et expliquent son ombre permanente. Séparer ciel, relief, couronnes distantes, troncs proches, terrain praticable et feuillages en couches de parallaxe. Garder les contours des passages nets, les zones de combat dégagées. Éviter les structures de ruche. Fournir une référence visuelle sans personnage, interface ni collisions incorporées.

## Critères de validation propres au monde

- Les éclairs suivent un ordre lisible.
- Les hallucinations préservent collisions et télégraphes.
- F–B et F–E restent ouverts pendant les crues.
- Deux approches de H persistantes.
- La forêt reste distincte de Mycora-V.



---

# Serekh-9 — Les Mers de verre — Desert

**Statut :** base existante à étendre. Serekh-9 et desert-sandmaw existent : « Le chant sous les dunes », boss Matriarche Sandmaw, désert de verre. Secteurs et combats additionnels proposés.

Des dunes mobiles traversent les cicatrices vitrifiées d’anciens impacts. Le Yautja suit Sandmaw entre sable et cavités résonnantes, en distinguant vibrations et leurres.

## Géographie et manière de chasser

Les bassins sableux occupent les dépressions entre plateaux basaltiques et cratères de verre. Des saumures souterraines alimentent quelques croûtes salines ; aucune rivière permanente ne traverse les dunes. Le vent transporte le sable sur des passages rocheux durables. Serekh privilégie déplacement du sol et reflets thermiques, tandis que Ferrum repose sur canyons secs, poussière métallique et carrières fixes.

Le sable conserve brièvement empreintes et vibrations, puis le vent les efface. Les bancs de verre réfléchissent les signatures thermiques : le joueur confirme une piste avec vision normale, traces et écoute. Marcher sur les crêtes rocheuses réduit les vibrations transmises ; des percuteurs environnementaux détournent une proie sans annuler sa vigilance.

**Palette de référence :** #D8A45A — sable chaud ; #28484F — verre pétrole ; #C7ECE3 — arêtes translucides ; #463B50 — ombres violettes.

## Les huit sous-régions

### A — Dalle d'arrivée

**Milieu :** débarquement basaltique. Une langue basaltique protège l'arrivée. Le parcours descend par des terrasses solidaires jusqu'aux dunes ; une corniche latérale rejoint les ateliers enfouis. Des fissures annoncent les plaques fragiles, contournables par le socle rocheux.

**Repère :** Une aiguille fendue domine le départ.

**Rencontre :** Des Vitriles occupent les fissures.

**Secret :** Une balise repose sous la dalle.

### B — Mer des sillons

**Milieu :** dunes et affleurements. Des dunes séparent des îlots rocheux reliés par des cols sableux. Le joueur traverse les crêtes puis descend dans leurs creux pour suivre les traces. L'accès supérieur emprunte de véritables parois vitrifiées.

**Repère :** Trois arcs fixent les repères.

**Rencontre :** Les Raies chassent derrière les crêtes.

**Secret :** Une empreinte fossilisée révèle un détour.

### C — Couronne vitrifiée

**Milieu :** crête suspendue sur massif. Des terrasses épaisses entourent le sommet d'un cratère. Les traversées alternent vires et montées sur des faces continues ; les portions transparentes révèlent le vide. Chaque chute évitable aboutit à un palier identifiable.

**Repère :** Une arche double cadre le bassin.

**Rencontre :** Le Prisme utilise les reflets.

**Secret :** Une alcôve conserve un motif cosmétique.

### D — Tranchée des jalonneurs

**Milieu :** camp technique abandonné. L'itinéraire descend entre talus étayés et épaves d'équipements. Des rampes conduisent aux ateliers sans franchissement spécial. Le camp fournit les ancrages céramiques ; une paroi d'entraînement débouche directement sur le chemin de retour.

**Repère :** Des mâts dépassent des dunes.

**Rencontre :** Les Pilleurs défendent les réserves.

**Secret :** Un journal situe un observatoire enterré.

### E — Fours ensevelis

**Milieu :** ruines industrielles basses. Conduites et fours refroidis soutiennent l'itinéraire inférieur. On traverse les halls puis remonte par des passerelles murales. Le sable tombe de trémies visibles ; leurs leviers libèrent des raccourcis sans jamais condamner les entrées.

**Repère :** Une cheminée couchée relie les toitures.

**Rencontre :** Un Lézard guette dans les échangeurs.

**Secret :** Un atelier conserve une finition cosmétique.

### F — Bassin des résonances

**Milieu :** cavité sous le cratère. Une nappe saline reflète les voûtes d'une cavité ouverte. Des bancs rocheux portent le chemin horizontal ; des cheminées continues rejoignent les étages supérieurs. Les vibrations attirent les fouisseurs, mais les marches restent stables.

**Repère :** Des colonnes vibrent avant les émergences.

**Rencontre :** Le Fouisseur bloque une réserve.

**Secret :** Une niche conserve une piste rare.

### G — Éperon du mirage

**Milieu :** promontoire oriental. Un éperon observe le bassin de Sandmaw. Le sentier extérieur offre de longues traversées ; les fractures permettent des changements de hauteur protégés. Les mirages gênent l'identification lointaine, jamais les bords et attaques proches.

**Repère :** Une dalle noire surplombe le bassin.

**Rencontre :** Les Raies remontent les courants.

**Secret :** Un observatoire distingue trois signatures.

### H — La Gorge de Sandmaw

**Milieu :** arène de chasse majeure. Le bassin possède deux entrées rocheuses à hauteurs différentes. Les gradins appartiennent au cratère, avec escaliers naturels et refuges latéraux. Sandmaw déplace le sable entre ces supports sans supprimer les deux parcours d'évacuation.

**Repère :** Un croissant vitrifié surplombe l’arène.

**Rencontre :** La Matriarche attend la chasse existante.

**Secret :** Une corniche conserve une archive.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | rampe basaltique | libre | socle permanent |
| A ↔ E | corniche des fours | libre | rampe maçonnée |
| B ↔ D | col entre dunes | libre | jalons rocheux |
| D ↔ E | galerie technique | libre | porte manuelle |
| B ↔ C | paroi de verre | ancrages céramiques — secteur D | prises posées persistantes |
| D ↔ F | descente du drain | libre | marches latérales |
| E ↔ F | conduit dessablé | libre | coursive permanente |
| C ↔ G | rebord du cratère | libre | vire continue |
| F ↔ G | cheminée vitrifiée | ancrages céramiques — secteur D | ancrages conservés |
| G ↔ H | gradins supérieurs | libre | fracture protégée |
| F ↔ H | faille basse vitreuse | ancrages céramiques — secteur D | corniche hors sable |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Observatoire enseveli | trappe sous les mâts D | comprendre le vent | galerie de D |
| Réserve des verriers | maintenance en E | composants rares | balcon inférieur de E |
| Poche de saumure | fissure descendante F | piste et ressource | rive rocheuse de F |
| Dessous de la couronne | alcôve C | observer Sandmaw | vire de C |


## Écologie et adversaires

- Vitrile : détritivore des fissures ; essaims autour des carcasses ; contourner leurs éclats.
- Lézard facetté : prédateur thermorégulé ; embuscade sur verre chaud ; surveiller son ombre.
- Raie des dunes : planeur insectivore territorial ; piqués circulaires ; utiliser les arches.
- Pilleur d'ombre : omnivore nocturne ; défend nourriture et terriers ; préserver une issue.


## Dangers et réponses

- Plaques coupantes : craquelure brillante avant rupture ; longer leurs bordures épaisses.
- Enlisement : sable bouillonnant avant affaissement ; rejoindre les îlots basaltiques.
- Vent abrasif : poussière puis rafale ; avancer entre abris ; sorties et attaques restent lisibles.


## Quête principale — Le chant sous les dunes — extension

1. Reconnaître en B la trace parmi les sillons éoliens.
2. Récupérer les ancrages en D et réactiver trois jalons.
3. Comparer résonances de F et silhouettes de G.
4. Rejoindre H par le haut ou la faille basse pour la chasse existante enrichie.

**Conséquence :** Récompense existante conservée ; archive supplémentaire proposée pour la reconnaissance complète.

## Chasses et activités secondaires

- La balise inversée : suivre les jalons d'un disparu ; archive.
- Les fours muets : arrêter les trémies ; réserve durablement accessible.
- Traque silencieuse : atteindre G sans réveiller de fouisseur ; décoration.


## Rencontres majeures

### Prisme errant — mini-boss

Proposition : trois reflets précèdent sa charge ; observer l'ombre. Puis il fracture deux cloisons, ouvrant des angles de tir ; les piliers permanents protègent le joueur.

**Récompense :** lentille d'observation facultative

### Fouisseur des fours — mini-boss

Proposition : les trémies vibrent avant son émergence. Puis il traverse les conduits ; déclencher un percuteur, esquiver sur les coursives et frapper son flanc exposé.

**Récompense :** réserve de composants

### Matriarche Sandmaw — La mâchoire sous le verre — boss

Conserver ses phases existantes « Écoute profonde », « Canyon vitrifié », « Tempête de silice ». Enrichissement proposé : sillons télégraphiés, percuteurs détournant les charges, corniches protégeant des balayages ; frapper le flanc après émergence.

**Récompense :** récompense existante conservée

## Progression et seconde visite

**Outil local :** Ancrages céramiques du grappin — obtention prévue en D.

- monter de B vers C
- remonter de F vers G
- traverser la faille F–H


**Revisite :** Corniches nouvelles pour pistes et cosmétiques facultatifs.

**États persistants :** Ancrages persistants ; aucune sortie fermée par le vent.

## Décor et parallaxe

- L0 : ciel blanc, lune pâle presque fixes.
- L1 : basalte lointain, défilement lent.
- L2 : couronnes vitrifiées raccordées visuellement.
- L3 : dunes et arches sans collision.
- L4 : sable, parois et prises lisibles.
- L5 : éclats et poussière aux bordures.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | dunes, basalte, croûtes salines | sable déplacé | P0 |
| volumes/supports | arches, gradins, cheminées | fractures télégraphiées | P0 |
| fond | cratères, mers de verre | reflets lents | P0 |
| avant-plan | éclats, draperies sableuses | rafales masquées | P1 |
| interactions | ancrages, jalons, percuteurs | pose, activation, retour | P0 |
| faune | quatre familles originales | repos, piste, attaque, fuite | P0 |
| boss | deux nouveaux adversaires ; Sandmaw conservé | télégraphes et transitions proposées | P0 |
| FX | sillons, vibrations, éclats | signaux distincts des dégâts | P0 |


## Ambiance sonore

**Ambiances :** Vent granuleux, verre tendu, saumure ; samples originaux.

**Musique :** Stems exploration, piste, combat et extraction : percussions sèches et cordes graves.

**Réactivité :** La vibration annonce la proie ; équivalent visuel présent ; fichiers absents acceptés.

## Prompt de direction visuelle

Décor original pour Yautja The Long Hunt, scène 2D de profil détaillée, longue traversée du désert de Serekh-9. Montrer une dalle basaltique descendant vers trois dunes distinctes, puis une paroi de verre épaisse aux prises visibles. Chaque corniche appartient à un massif continu. Au fond, un cratère vitrifié bleu pétrole tranche avec le sable ocre ; des cicatrices translucides captent une lumière blanche. Ajouter des jalons partiellement ensablés et une galerie réellement raccordée au terrain. Prévoir six couches séparables, un horizon stable et des silhouettes lisibles. Garder libres les zones de combat et les sorties. Aucun personnage ni interface ; référence de décor uniquement, collisions et découpage à construire séparément.

## Critères de validation propres au monde

- Conserver desert-sandmaw, ses phases et récompenses.
- Atteindre D sans posséder ses ancrages.
- Maintenir les deux entrées de H praticables.
- Préserver supports et télégraphes pendant le vent.
- Distinguer visuellement les reflets des cibles.



---

# Ferrum-6 — Les Failles de rouille — Desert arid

**Statut :** destination cartographiée à construire. Ferrum-6 est cartographiée comme désert ferrique, sans mission associée identifiée. Cette expédition reste à construire.

Un monde hyperaride expose ses strates métalliques au fond de canyons. Le chasseur poursuit un prédateur vibratoire parmi des installations minières brouillant sa piste.

## Géographie et manière de chasser

Ferrum possède des plateaux d'hématite, des ravins de schiste et des fonds de lacs salés presque entièrement secs. Les rares écoulements souterrains déposent des croûtes blanches ; la vie se concentre autour des suintements. L'érosion a produit des vires, talus et cheminées, pas un océan de dunes. L'ancienne mine suit les couches minérales et fournit une géographie industrielle crédible.

Le sol transmet les impacts aux prédateurs spécialisés. Le joueur observe les poudres qui vibrent, avance sur les bandes de schiste tendre et utilise les machines pour produire des leurres. Certaines parois ferriques perturbent temporairement le ciblage électronique : contours, visée manuelle et signaux mécaniques restent exploitables.

**Palette de référence :** #9E4B32 — oxyde rouge ; #333B43 — roche métallique ; #DCD5C5 — sel ancien ; #C28B43 — poussière cuivrée.

## Les huit sous-régions

### A — Terrasse des sondes

**Milieu :** débarquement sur plateau. Une terrasse accueille la navette près de forages abandonnés. La traversée rejoint le dépôt par une piste ; une rampe descend dans le ravin. Les talus permettent de changer de hauteur en observant les passages inférieurs.

**Repère :** Une tour inclinée domine l’arrivée.

**Rencontre :** Les Broutefers raclent les lichens.

**Secret :** Un forage conserve un relevé minéral.

### B — Dépôt des mâchoires

**Milieu :** atelier de maintenance. Des hangars s'appuient contre le plateau. On les traverse au sol ou par les coursives des charpentes ; l'atelier fournit le treuil. Un pont sectionné offre un raccourci réparable, tandis qu'une descente naturelle reste accessible.

**Repère :** Un étau domine le quai.

**Rencontre :** Les automates déplacent des caisses.

**Secret :** Un casier contient une finition cosmétique.

### C — Balcon des strates

**Milieu :** corniche minérale. Une corniche suit une couche sombre au-dessus du lac sec. Les renfoncements fournissent des abris ; des décrochements rocheux permettent de changer de hauteur. L'escalier de mine descend vers le sel sans demander le treuil.

**Repère :** Une strate noire guide le trajet.

**Rencontre :** Les Rase-falaises nichent sous les avancées.

**Secret :** Une faille révèle la proie.

### D — Ravin du marteau

**Milieu :** lit torrentiel fossilisé. Le ravin serpente entre blocs et pompes silencieuses. Les rochers forment des paliers permettant de remonter ses côtés. Un puits industriel rejoint le plateau supérieur ; au sol, la route contourne les croûtes fragiles.

**Repère :** Un pilon marque le ravin.

**Rencontre :** Les Fouisseurs surveillent les suintements.

**Secret :** Un abri conserve le plan industriel.

### E — Lac sans eau

**Milieu :** bassin salin encaissé. Le bassin se traverse par des bourrelets minéraux et anciennes digues. Les berges remontent vers la corniche ; des fissures descendent sous le sel. La surface annonce ses affaissements, et les digues assurent un passage permanent.

**Repère :** Une barge repose sur le sel.

**Rencontre :** Le Mordant circule sous la croûte.

**Secret :** Une chambre révèle une source intermittente.

### F — Galerie des poulies

**Milieu :** mine et convoyeurs. La mine suit une couche ferrique visible depuis l'extérieur. Les convoyeurs arrêtés portent la traversée ; les passerelles rejoignent ateliers superposés et monte-charge. Les machines actives restent séparées des voies de retour, toujours sécurisées.

**Repère :** Une poulie traverse trois étages.

**Rencontre :** V-6 protège le chantier.

**Secret :** Une trappe révèle le registre logistique.

### G — Crête des aiguilles

**Milieu :** plateau érodé supérieur. Des piliers appartiennent à une crête dont la base reste visible. Le chemin circule entre ressauts et fractures permettant montées et descentes. La vue ouvre sur la carrière ; les parois ferriques produisent des perturbations localisées.

**Repère :** Une aiguille siffle avant les rafales.

**Rencontre :** Les Rase-falaises défendent leurs aires.

**Secret :** Un observatoire révèle les cycles mécaniques.

### H — Carrière du cœur noir

**Milieu :** fosse de chasse majeure. Des banquettes d'extraction entourent la fosse noire. L'entrée supérieure rejoint les gradins, l'inférieure le monte-charge. Des rampes continues relient les deux ; les blocs détachables donnent des couvertures limitées sans jamais fermer le pourtour.

**Repère :** Un godet géant marque la fosse.

**Rencontre :** Le Brise-Crête suit les vibrations.

**Secret :** Une niche conserve la première prospection.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | piste du plateau | libre | piste permanente |
| A ↔ D | rampe naturelle | libre | talus stable |
| B ↔ D | escalier du dépôt | libre | volées fixes |
| B ↔ C | pont sectionné | treuil à mâchoires — secteur B | pont fixé |
| C ↔ E | escalier de mine | libre | paliers rocheux |
| D ↔ E | lit fossilisé | libre | digue permanente |
| E ↔ F | entrée de galerie | libre | coursive sèche |
| D ↔ G | puits à contrepoids | treuil à mâchoires — secteur B | échelle déployée persistante |
| C ↔ G | ressauts de la crête | libre | fracture abritée |
| G ↔ H | rampe de carrière | libre | gradins périphériques |
| F ↔ H | monte-charge | treuil à mâchoires — secteur B | commande manuelle permanente |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Forage témoin | bouche étayée en A | comprendre les strates | terrasse de A |
| Abri sous le pilon | porte latérale en D | repérer les leurres mécaniques | sentier de D |
| Poche saline | fissure bordée de sel en E | ressource rare et observation | berge stable de E |
| Silo de tri | trappe du convoyeur en F | contrat de récupération | atelier bas de F |


## Écologie et adversaires

- Broutefer : herbivore des lichens ferriques ; fuite collective ; dégager son corridor.
- Fouisseur salin : racines des suintements ; défend le terrier ; contourner ses vibrations.
- Rase-falaise : planeur charognard ; harcèle près du nid ; utiliser les surplombs.
- Brise-Crête : prédateur aux plaques minérales ; suit les pas ; préférer le schiste tendre.


## Dangers et réponses

- Croûte creuse : craquements et poussière affaissée ; emprunter digues et bancs rocheux.
- Éboulis : graviers puis fissure visible ; rejoindre les renfoncements maçonnés.
- Interférence ferrique : réticule instable près d'une paroi signalée ; viser manuellement ou changer d'angle.


## Quête principale — La proie qui écoute le fer

1. Récupérer le treuil et distinguer empreintes et convoyage.
2. Observer en E la proie depuis une digue.
3. Désynchroniser les machines de D et F pour isoler sa signature.
4. Approcher H par crête ou monte-charge ; chasser entre les banquettes.

**Conséquence :** Obtenir le trophée ; retrouver ensuite une carrière silencieuse.

## Chasses et activités secondaires

- La dernière source : dégager une vanne en E ; observatoire animalier.
- Charge perdue : retrouver une caisse au silo F ; composants.
- Pieds légers : franchir D–E sans alarme animale ; gravure.


## Rencontres majeures

### Mordant de sel — mini-boss

Une ligne de fissures annonce la ruée souterraine. Puis il ouvre deux trous persistants ; attirer l'émergence près d'une digue, esquiver latéralement et frapper son flanc mou.

**Récompense :** accès à la poche saline

### Contremaître V-6 — mini-boss

Le gyrophare annonce le bras de démolition. Puis le châssis circule sur ses rails ; ouvrir une dérivation, utiliser les piliers et atteindre ses verrous arrière.

**Récompense :** atelier et ressources de réparation

### Brise-Crête — boss

Ses plaques vibrent avant chaque charge. Puis il arrache des blocs ; les angles des banquettes deviennent des refuges. Enfin il suit les impacts du pilon : provoquer une charge latérale expose son ventre.

**Récompense :** trophée majeur et archive écologique

## Progression et seconde visite

**Outil local :** Treuil à mâchoires — obtention prévue en B.

- rapprocher le pont B–C
- ouvrir le puits D–G
- réparer le monte-charge F–H


**Revisite :** Les réparations raccourcissent les contrats ; le long itinéraire rocheux reste ouvert.

**États persistants :** Pont, échelle et monte-charge persistent ; commande manuelle en cas de panne.

## Décor et parallaxe

- L0 : ciel sec presque immobile.
- L1 : plateaux ferriques, défilement lent.
- L2 : canyons aux strates continues.
- L3 : digues, rails et excavations lointaines.
- L4 : vires, machines et fissures lisibles.
- L5 : gravats marginaux, poussière translucide.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | schiste, hématite, sel fissuré | micro-éboulements | P0 |
| volumes/supports | banquettes, digues, charpentes | ruptures limitées | P0 |
| fond | strates, plateaux, carrière | poussière distante | P0 |
| avant-plan | rails, câbles, gravats | oscillation légère | P1 |
| interactions | treuil, pont, pilon, monte-charge | traction et verrouillage | P0 |
| faune | quatre familles originales | écoute, alerte, poursuite, fuite | P0 |
| boss | Mordant, V-6, Brise-Crête | phases et exposition des faiblesses | P0 |
| FX | vibrations, sel, perturbations | alertes localisées | P0 |


## Ambiance sonore

**Ambiances :** Pierre, fer, vent ; samples originaux.

**Musique :** Stems exploration, piste, combat, extraction : métal espacé et basses.

**Réactivité :** Machines rythmiques et vibrations visibles ; fichiers absents acceptés.

## Prompt de direction visuelle

Créer Ferrum-6 pour un jeu 2D de profil détaillé. Montrer une carrière hyperaride dans un canyon ferrique, avec oxyde rouge, schiste noir et sel blanc. Concevoir une piste horizontale, des banquettes reliées par des rampes, un puits à contrepoids et une galerie dans la paroi. Implanter les machines selon leur usage : convoyeur suivant la couche exploitée, rails fixés, charpentes supportées. Les formations rocheuses portent toutes les corniches. Lumière dure cuivrée, ombres nettes et sorties visibles. Séparer six couches de profondeur, sans personnages ni interface. Éviter les dunes omniprésentes et les plateformes flottantes. Cette image sert de référence artistique ; collisions, raccords et passages devront être construits séparément, avec précision.

## Critères de validation propres au monde

- Distinguer Ferrum de Serekh par strates et ouvrages.
- Récupérer le treuil sans franchir ses verrous.
- Approcher H depuis G et F.
- Télégraphier visuellement chaque attaque fondée sur les vibrations.
- Préserver tout retour réparé pendant les pannes.



---

# Nivalis-C — Les terres du dégel — Tundra

**Statut :** destination cartographiée à construire. Toundra saline déjà cartographiée ; aucune mission associée identifiée.

Des mousses rouges recouvrent un pergélisol creusé de mares saumâtres. Le chasseur suit une mégafaune migratrice entre terrains portants et vallons transformés par le dégel.

## Géographie et manière de chasser

Les eaux de fonte descendent des moraines vers une cuvette saline fermée. Une couverture végétale basse remplace les arbres ; les buttes sèches dominent des marais saisonniers. Le sous-sol gelé reste invisible sous les racines, sauf dans les ravines effondrées. Cette toundra conserve des sols vivants et des ruisseaux ouverts, contrairement aux glaces permanentes de Nivalis-K.

Lire la portance du terrain : mousses soulevées, bulles et affaissements annoncent les passages fragiles. Le déplacement prudent et les crêtes pierreuses permettent de progresser dès l'arrivée. Une bobine d'amarrage ouvre ensuite des traversées directes ; les ancrages permanents reposent sur le rocher, jamais sur une motte susceptible de dégeler.

**Palette de référence :** #505B59 — pierre humide ; #873C46 — mousse pourpre ; #B6C7B5 — sel pâle ; #4C7176 — eau saumâtre.

## Les huit sous-régions

### A — Terrasse des dépôts blancs

**Milieu :** débarquement. Une terrasse rocheuse accueille la balise au-dessus du sel. Des gradins descendent vers le marais ; un contournement monte aux moraines. Les flaques s'étendent sous le parcours sans couper les deux sorties surélevées.

**Repère :** Une roche fendue encadre la balise.

**Rencontre :** Des Cerfs de saumure traversent au loin.

**Secret :** Une niche contient un relevé de migration.

### B — Marais des coussins rouges

**Milieu :** zone humide. Des îlots de mousse séparent les chenaux du marais. Le joueur circule entre pierres affleurantes, souches fossiles et talus. Les raccourcis mous s'enfoncent progressivement ; les berges fermes restent praticables au niveau maximal des eaux.

**Repère :** Trois souches minéralisées marquent le gué.

**Rencontre :** Un Porte-mousse défend sa zone de pâture.

**Secret :** Une cuvette révèle un ancien pendentif.

### C — Dos des moraines

**Milieu :** crête sèche. Les moraines dessinent des collines séparées par des couloirs venteux. Les dalles inclinées assurent les montées ; les vallons contournent les animaux. Les hauteurs offrent une liaison sèche entre débarquement, refuge et plateau.

**Repère :** Une dent rocheuse projette une ombre double.

**Rencontre :** Le Brise-sel occupe un passage étroit.

**Secret :** Une cache repose sous un cairn renversé.

### D — Refuge des jalons

**Milieu :** abri et équipement. L'abri de chasse s'appuie contre le rocher. Son toit accessible relie les terrasses ; sa porte basse rejoint les chemins du marais. Une bobine reste réparable. Les jalons signalent les routes sûres pendant les intempéries.

**Repère :** Un mât incliné dépasse la mousse.

**Rencontre :** Des Gratte-sel fouillent les réserves abandonnées.

**Secret :** Un tiroir contient le carnet du baliseur.

### E — Ravines du pergélisol

**Milieu :** profondeur érodée. Des parois gelées encadrent les eaux de fonte. Le parcours descend sur des terrasses puis remonte sur des arêtes rocheuses. Des poches boueuses cèdent sous les vibrations ; une galerie latérale contourne les effondrements.

**Repère :** Une coupe de sol expose des racines anciennes.

**Rencontre :** Le Faucheur des drains surgit des chenaux.

**Secret :** Une alcôve contient une empreinte fossilisée.

### F — Plateau des herbes courtes

**Milieu :** observation supérieure. Le plateau de laîches domine les marais. Ses escarpements procurent des postes accessibles par des rampes. Une piste contourne une dépression ; une traversée rocheuse reste visible lorsque le vent masque les traces dans l'herbe.

**Repère :** Un cercle de pierres domine les pâtures.

**Rencontre :** Les Cerfs de saumure flairent le vent.

**Secret :** Une ligne de cairns révèle une chasse ancienne.

### G — Bassin des eaux sourdes

**Milieu :** convergence hydrologique. Les ruisseaux convergent dans un bassin à banquettes minérales. La rive extérieure reste portante ; les îles changent avec le dégel. Des marches remontent vers les pâtures, et les empreintes ressortent dans le sel humide.

**Repère :** Une résurgence trouble dessine un anneau clair.

**Rencontre :** Le troupeau abandonne soudain la rive intérieure.

**Secret :** Une fissure sèche abrite une offrande de chasse.

### H — Couronne des pâtures anciennes

**Milieu :** territoire du boss. Trois terrasses reliées par des rampes entourent les mares qui ralentissent les charges. Les flancs secs servent aux esquives. Deux accès opposés rejoignent plateau et bassin, permettant une retraite sans fermeture artificielle du territoire.

**Repère :** Des bois brisés couvrent un tertre central.

**Rencontre :** Le Vieux Porte-mousse contrôle les pâtures.

**Secret :** Un abri supérieur conserve un trophée oublié.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | talus et gué rocheux | libre | berge haute permanente |
| A ↔ C | rampe de moraine | libre | même pente sèche |
| B ↔ D | jalons sur substrat | libre | route balisée permanente |
| C ↔ D | escalier naturel | libre | corniches stables |
| C ↔ F | épaule rocheuse | libre | descente abritée |
| D ↔ E | versant en gradins | libre | galerie rocheuse latérale |
| D ↔ F | piste du baliseur | libre | piste permanente |
| B ↔ E | rive extérieure | libre | chemin au-dessus des crues |
| E ↔ G | câble sur ravine | bobine d'amarrage — secteur D | câble fixé au rocher |
| F ↔ G | contournement du bassin | libre | banquette minérale |
| G ↔ H | rampe des troupeaux | libre | rampe extérieure sèche |
| F ↔ H | franchissement supérieur | bobine d'amarrage — secteur D | ligne permanente réversible |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Dessous du refuge | trappe en D | réparer la bobine | porte basse de D |
| Drain fossile | paroi sèche en E | contourner les affaissements | berge de E |
| Abri du baliseur | faille en C | archive des migrations | pente de C |
| Source captive | fente en G | observer la salinité | banquette de G |


## Écologie et adversaires

- Cerf de saumure : brouteur des rives, fuite collective ; approcher sous le vent.
- Porte-mousse : herbivore territorial, charge défensive ; conserver une issue latérale.
- Gratte-sel : petit fouisseur, déstabilise les berges ; repérer ses déblais.
- Faucheur des drains : prédateur amphibie, embuscades ; observer les remous avant traversée.


## Dangers et réponses

- Sol fragile : mousse oscillante puis craquement ; rejoindre une dalle avant rupture.
- Saumure abrasive : dépôts blancs visibles ; traversées brèves, entretien au refuge.
- Vent froid : herbes couchées et souffle croissant ; suivre les creux abrités.


## Quête principale — La piste qui s'enfonce

1. En A puis B, différencier empreintes animales et affaissements.
2. Rejoindre D et remettre la bobine en service.
3. Recouper les traces du plateau F avec les dépôts du bassin G.
4. Affronter le Vieux Porte-mousse en H puis rejoindre la balise A.

**Conséquence :** Territoire cartographié et routes d'amarrage conservées.

## Chasses et activités secondaires

- Jalons disparus : retrouver trois repères ; afficher les itinéraires portants.
- Eau prisonnière : désobstruer la source G ; ouvrir une rive secondaire.
- Migration interrompue : dégager un passage sans tuer le troupeau ; prestige de maîtrise.


## Rencontres majeures

### Brise-sel — mini-boss

Grattement avant charge ; première phase frontale, seconde balayages. Utiliser les rochers pour exposer son flanc, sans détruire le passage.

**Récompense :** Plaque de corne ornementale.

### Faucheur des drains — mini-boss

Bulles avant surgissement ; attaques aquatiques puis poursuite terrestre. Rejoindre les terrasses sèches, punir son arrêt après bond.

**Récompense :** Lecture améliorée des remous.

### Vieux Porte-mousse — boss

Souffle et tête abaissée annoncent les charges. Il défend le tertre, poursuit ensuite sur les terrasses, puis protège son flanc blessé. L'attirer dans les mares ralentit ses rotations ; les rampes gardent les esquives accessibles.

**Récompense :** Trophée unique et contrat de surveillance des pâtures.

## Progression et seconde visite

**Outil local :** bobine d'amarrage — obtention prévue en D.

- relier E à G
- ouvrir F à H
- installer un poste d'observation sur ancrage en B


**Revisite :** Le dégel renouvelle traces et pâtures ; routes sèches permanentes.

**États persistants :** Câbles, jalons réparés et contrats restent enregistrés.

## Décor et parallaxe

- L0 : ciel froid, nuages lents.
- L1 : collines arrondies et horizon salin.
- L2 : nappes de mares reflétant les nuages.
- L3 : moraines, troupeaux lointains, jalons.
- L4 : mousses, dalles, eau et supports lisibles.
- L5 : herbes basses mobiles, silhouettes dégagées.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | tourbe, sel, gravier | affaissement annoncé | P0 |
| volumes/supports | moraines, rampes, rochers | aucune | P0 |
| fond | mares et horizons | reflets lents | P0 |
| avant-plan | laîches et mousses | vent directionnel | P1 |
| interactions | jalons, bobine, câbles | installation et tension | P0 |
| faune | quatre familles écologiques | pâture, alerte, déplacement | P0 |
| boss | trois rencontres distinctes | télégraphes, attaques, récupération | P0 |
| FX | boue, sel, souffle | impacts et rafales | P1 |


## Ambiance sonore

**Ambiances :** Vent ras, eau sourde et craquements originaux.

**Musique :** Stems exploration, piste, combat, extraction ; percussions sèches et souffles graves.

**Réactivité :** Indices visuels conservés sans fichiers audio.

## Prompt de direction visuelle

Décor original toundra saline extraterrestre en vue latérale orthographique. Montrer une grande moraine portant un refuge de chasse discret, un marais inférieur de mousse rouge sombre et une terrasse rocheuse continue qui remonte au plateau. Construire chaque surface praticable avec une épaisseur visible, une pente plausible et des appuis ancrés dans le terrain. Ajouter flaques saumâtres, racines dans les coupes du pergélisol, jalons inclinés et herbes courtes battues par le vent. Horizon ouvert, ciel pâle, lumière rasante. Distinguer six plans séparables ; garder les appuis du plan de jeu contrastés. Aucun personnage, aucun HUD, aucune plateforme flottante. Prévoir le décor indépendamment des collisions, des créatures, des cordages interactifs et des effets météo.

## Critères de validation propres au monde

- A reste accessible au dégel maximal.
- Les deux accès de H fonctionnent.
- La bobine se récupère sans elle-même.
- Chaque sol fragile annonce sa rupture.
- La toundra demeure visuellement distincte de Nivalis-K.



---

# Nivalis-K — La faim sous la banquise — Glace

**Statut :** base existante à étendre. Mission existante « Chaleur sous la glace » : traces froides, quatre Cryorunners à disperser, Cryostalker Alpha à attirer hors des tunnels et charges contre des piliers. Faune bioélectrique imitant thermiquement la glace.

La chasse existante au Cryostalker Alpha s'étend au fjord et au glacier. Les vibrations du chasseur révèlent sa position sous la banquise.

## Géographie et manière de chasser

Le glacier continental descend jusqu'au fjord et produit une banquise fracturée. La roche affleure en îlots et en crêtes ; les passages essentiels suivent ces appuis ou des masses de glace stables. Les écoulements restent confinés à quelques fissures. Aucun vaste tapis végétal ni marais saisonnier : Nivalis-K repose sur la glace permanente et la mer prise.

Croiser traces, vibrations et impulsions bioélectriques pour suivre une proie au mimétisme thermique. Marcher sur la roche réduit les vibrations ; frapper une paroi crée un leurre local. Les indices essentiels restent visibles, même sans fichiers audio.

**Palette de référence :** #A7D6E8 — glace éclairée ; #254B70 — crevasse ; #E7F1EC — neige tassée ; #343F4A — roche nue.

## Les huit sous-régions

### A — Éperon d'arrivée

**Milieu :** débarquement. La balise repose sur un éperon rocheux. Une pente neigeuse descend à la banquise ; une corniche monte vers l'abri. Les repères ancrés dans la pierre et l'éclairage sobre restent visibles lorsque la neige s'intensifie.

**Repère :** Une arche rocheuse protège l'extraction.

**Rencontre :** Des traces froides partent vers les fissures.

**Secret :** Une cavité contient un ancien marqueur.

### B — Banquise des fractures lentes

**Milieu :** étendue basse. Des plaques échouées contre des îlots composent la traversée. Les crêtes de compression offrent des dénivelés ; les brèches facultatives imposent des détours. Les appuis principaux restent stables, tandis que les morceaux périphériques dérivent lentement.

**Repère :** Une crête de glace fend l'horizon.

**Rencontre :** Des Cryorunners utilisent les sillons gelés.

**Secret :** Un équipement perdu affleure sous une plaque.

### C — Abri de l'ancre bleue

**Milieu :** refuge et équipement. L'abri contient le kit d'ancrage contre une paroi rocheuse. Son entrée surplombe la banquise ; une sortie latérale descend à la crevasse. Le toit accessible permet de lire les traces, protégé des rafales dominantes.

**Repère :** Un treuil gelé surmonte la porte.

**Rencontre :** Une piste bioélectrique longe la paroi.

**Secret :** Une réserve contient une pièce de masque.

### D — Crevasse à lumière profonde

**Milieu :** descente glaciaire. Des banquettes descendent au socle rocheux. Rampes et ressauts suivent des fractures clairement visibles. Une galerie rejoint le fjord ; une remontée latérale mène à la salle des échos, sans chute irréversible imposée au joueur.

**Repère :** Un rayon bleu atteint le fond minéral.

**Rencontre :** Le Foreur d'écaille creuse une alcôve.

**Secret :** Une poche contient des données de chasse.

### E — Salle des échos blancs

**Milieu :** carrefour intérieur. Entre glace et rocher, d'épaisses colonnes divisent les lignes de vue. Des gradins relient les sorties haute et basse. Les surfaces résonnantes attirent les Cryorunners ; reflets et effets restent contenus pour conserver les impacts lisibles.

**Repère :** Une colonne striée produit des pulsations lumineuses.

**Rencontre :** Les Cryorunners répondent aux leurres vibratoires.

**Secret :** Une alcôve sèche conserve une inscription.

### F — Mur du fjord immobile

**Milieu :** falaise maritime. Des replats rocheux interrompent les pans de glace au-dessus du fjord. Chaque montée rejoint une surface réelle. Retraits abrités et galerie parallèle permettent de contourner les passages exposés lorsque les rafales rendent les sauts risqués.

**Repère :** Un pic rocheux traverse la paroi blanche.

**Rencontre :** Le Veilleur de givre longe les falaises.

**Secret :** Un nid abandonné contient un matériau rare.

### G — Dos du glacier

**Milieu :** plateau supérieur. Le plateau alterne affleurements rocheux et sillons. Les arêtes permettent les montées ; les tranchées offrent une traversée abritée. Les traces convergent vers la cuvette ; les ancrages permanents garantissent la descente sur les deux versants.

**Repère :** Une aiguille noire perce le plateau.

**Rencontre :** Le Veilleur de givre défend son perchoir.

**Secret :** Un relevé oublié indique un abri facultatif.

### H — Cuvette des piliers froids

**Milieu :** territoire du boss. Le cirque accueille l'extension proposée du combat existant. Les piliers destructibles sont distincts des supports permanents. Les tunnels de proie ouvrent sur l'arène ; deux accès conservent rampes et ancrages durant toutes les phases.

**Repère :** Des piliers bleus entourent une dalle sombre.

**Rencontre :** Le Cryostalker Alpha sort de ses tunnels.

**Secret :** Une corniche abrite une archive facultative.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | rampe sur îlot | libre | support rocheux permanent |
| A ↔ C | corniche protégée | libre | même corniche |
| B ↔ D | fissure en gradins | libre | rampe latérale |
| C ↔ D | pente équipée | libre | replats stables |
| C ↔ E | galerie rocheuse | libre | galerie permanente |
| D ↔ E | montée intérieure | libre | gradins continus |
| D ↔ F | galerie de rive | libre | sortie hors marée |
| E ↔ F | balcon du fjord | libre | retraits abrités |
| E ↔ G | paroi intérieure | ancre à expansion — secteur C | ligne d'ancrage conservée |
| F ↔ G | traversée des failles | ancre à expansion — secteur C | corde réversible |
| F ↔ H | ascension extérieure | ancre à expansion — secteur C | descente équipée |
| G ↔ H | col rocheux | libre | rampe abritée |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Soute gelée | porte basse de C | récupérer le kit | intérieur de C |
| Poche du foreur | faille en D | mini-boss facultatif | socle de D |
| Conduit de résonance | fente en E | poser un leurre | autre alcôve de E |
| Abri du nunatak | rocher en G | récupération et archive | tranchée de G |


## Écologie et adversaires

- Cryorunner : proie existante, déplacements sous glace ; disperser par leurres visibles.
- Cryostalker Alpha : boss existant, mimétisme thermique ; croiser traces et impulsions.
- Foreur d'écaille : crustacé original, fouisseur des fissures ; attendre son émergence.
- Veilleur de givre : planeur original des falaises ; profiter des perchoirs abrités.


## Dangers et réponses

- Fractures : lignes blanchies et craquements ; gagner un îlot rocheux.
- Rafales : neige orientée avant poussée ; emprunter les retraits et galeries.
- Froid : indicateur progressif ; pauses aux abris sans consommable obligatoire pour revenir.


## Quête principale — Chaleur sous la glace — extension proposée

1. Suivre les traces depuis A ; récupérer l'ancre en C.
2. Disperser les quatre Cryorunners existants entre B et E.
3. Recouper les impulsions en G ; attirer l'Alpha hors des tunnels H.
4. Retourner ses charges contre les piliers, puis regagner A.

**Conséquence :** Contrat existant conservé ; nouvelles géographie et variantes de parcours proposées.

## Chasses et activités secondaires

- Ligne brisée : restaurer les ancrages F ; raccourci permanent.
- Sous le silence : relever trois impulsions ; archive de comportement.
- Nid au vent : récupérer une balise sans tuer le planeur ; prestige.


## Rencontres majeures

### Foreur d'écaille — mini-boss

Poussière bleue avant forage ; jaillissements puis balayages de carapace. Attendre sur le rocher, frapper la jointure après émergence.

**Récompense :** Trophée de carapace.

### Veilleur de givre — mini-boss

Cri et ailes fixes avant piqué ; attaques aériennes puis perchoirs rapprochés. Utiliser les renfoncements et punir l'atterrissage.

**Récompense :** Ornement de chasse.

### Cryostalker Alpha — boss

Extension proposée : impulsion avant charge ; sorties des tunnels, charges détournées contre les piliers, puis doubles feintes. La dalle centrale permet la lecture du corps ; les couloirs extérieurs donnent des esquives sans plafond effondré bloquant le retour.

**Récompense :** Récompense existante conservée ; ajout proposé d'une archive de traque.

## Progression et seconde visite

**Outil local :** ancre à expansion — obtention prévue en C.

- escalader E–G
- franchir les failles F–G
- équiper l'ascension F–H


**Revisite :** Traces et patrouilles changent, les accès équipés restent praticables.

**États persistants :** Ancrages sauvegardés ; contrat existant préservé.

## Décor et parallaxe

- L0 : ciel polaire, nuages étirés.
- L1 : glacier continental et pics noirs.
- L2 : fjord gelé, fissures distantes.
- L3 : séracs et falaises stratifiées.
- L4 : glace mate, roche et appuis contrastés.
- L5 : congères périphériques, neige sans occultation.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | banquise, neige, glace bleue | fractures progressives | P0 |
| volumes/supports | séracs, corniches, piliers | rupture contrôlée | P0 |
| fond | fjord et glacier | dérive périphérique | P0 |
| avant-plan | congères et stalactites | neige rasante | P1 |
| interactions | ancre, treuil, leurres | pose et tension | P0 |
| faune | faune existante, ajouts originaux | traces, mouvement, alerte | P0 |
| boss | Alpha conservé, deux ajouts | feinte, charge, récupération | P0 |
| FX | bioélectricité, neige, éclats | impulsions lisibles | P1 |


## Ambiance sonore

**Ambiances :** Glace tendue, souffle et grondements sous-marins originaux.

**Musique :** Stems exploration, piste, combat, extraction ; textures froides et pulsations graves.

**Réactivité :** Vibrations également visibles ; lecture maintenue sans fichiers audio.

## Prompt de direction visuelle

Nivalis-K, vue latérale orthographique. Composer une falaise de fjord gelé, son socle rocheux inférieur, une galerie traversante et un plateau glaciaire accessible par corniches épaisses. À droite, suggérer un cirque supérieur avec piliers de glace distincts des supports permanents. Lumière polaire diffuse, glace bleu profond, neige mate, roche presque noire ; différencier clairement plans jouables et parois de fond. Montrer fissures, couches comprimées, abris dans les renfoncements et ancrages discrets. La banquise lointaine peut présenter des plaques mobiles, mais les passages principaux reposent sur des volumes stables. Prévoir six couches séparables, sans personnage ni interface. Décor artistique indépendant des collisions, des piliers destructibles, des créatures, des cordes et des effets bioélectriques.

## Critères de validation propres au monde

- Le contrat garde ses quatre Cryorunners et son Alpha.
- C est accessible sans ancre.
- F–H et G–H rejoignent réellement l'arène.
- Les piliers détruits ne bloquent aucun retour.
- Sans son, traces et charges restent compréhensibles.



---

# Kaail-Prime — Les Grandes Traversées — Savane

**Statut :** destination cartographiée à construire. Kaail-Prime est cartographiée comme savane cyclopéenne, sans mission associée identifiée. Ces lieux, migrations et chasses restent à construire.

Des migrations traversent une savane d’herbes hautes, d’arbres massifs et de plateaux. Le Yautja suit un prédateur utilisant les troupeaux comme couverture pour ses embuscades.

## Géographie et manière de chasser

Les plaines herbeuses occupent un bassin drainé par un fleuve saisonnier. Des plateaux basaltiques interrompent les migrations ; racines profondes et galeries animales abritent une vie souterraine. Les arbres géants se regroupent autour des réserves d'eau, plutôt que de former une forêt continue. Gués, cols et terrasses expliquent les passages de faune et la verticalité des itinéraires du chasseur.

Les troupeaux déplacent couvertures, pistes et opportunités d'approche. Le joueur observe direction du vent, guetteurs et points de passage pour anticiper leurs mouvements. Des refuges rocheux et chemins de rive permettent toujours de contourner une migration ; la progression ne dépend jamais d'attendre un horaire précis.

**Palette de référence :** #C0A05D — herbes sèches ; #64724B — feuillage coriace ; #614538 — terre et écorce ; #9BC1C2 — horizon humide.

## Les huit sous-régions

### A — Terrasse des arrivants

**Milieu :** débarquement de lisière. La navette arrive sur une terrasse basaltique. Le sentier longe le relief puis descend dans les herbes. Des rochers permettent d'apprendre observation et escalade avant de traverser la grande migration.

**Repère :** Un arbre penche vers le bassin.

**Rencontre :** Les premiers Mornes pâturent au loin.

**Secret :** Une alcôve conserve des marques anciennes.

### B — Mer fauve

**Milieu :** plaine d'herbes hautes. Les coulées relient les bosquets. Le joueur avance au sol ou gagne les branches par les troncs inclinés. Les rochers interrompent les charges et permettent l'observation sans bloquer la migration.

**Repère :** Trois termitières jalonnent la plaine.

**Rencontre :** Les Mornes traversent les coulées.

**Secret :** Une piste rejoint un observatoire racinaire.

### C — Arbre des veilleurs

**Milieu :** arbre géant et camp perché. Un arbre jouxte une falaise. Racines, tronc incliné et branches soutiennent la montée vers le camp. Le harnais s'y récupère sans verrou préalable ; une rampe fournit une seconde descente.

**Repère :** La plateforme enserre le tronc.

**Rencontre :** Les Guetteciels pillent les réserves.

**Secret :** Une chambre conserve une archive clanique.

### D — Gué des migrations

**Milieu :** rive et bancs rocheux. Le fleuve sépare bancs rocheux et talus. Les seuils permettent la traversée ; les berges offrent des contournements. Les hardes passent successivement ; une corniche reste praticable pendant les crues.

**Repère :** Un arbre tombé indique l’amont.

**Rencontre :** La Matriarche protège sa harde.

**Secret :** Une berge abrite une réserve minérale.

### E — Racines du plateau

**Milieu :** piedmont et terriers. Le piedmont réunit racines et terriers. Le sentier longe l'escarpement ; des rampes rejoignent l'arbre et les hauteurs. Les galeries offrent des passages courts, raccordés au relief par leurs sorties.

**Repère :** Une racine traverse une arche.

**Rencontre :** Les Terrassiers défendent leurs entrées.

**Secret :** Une niche contient un motif cosmétique.

### F — Gorges des terrassiers

**Milieu :** galeries et vallée encaissée. Les galeries débouchent dans une gorge éclairée. Le fond permet la traversée ; les berges étagées remontent vers la cuvette finale. Les excavations peuvent céder, mais le socle demeure permanent.

**Repère :** Les racines descendent du plateau.

**Rencontre :** Les Terrassiers fuient le prédateur.

**Secret :** Un tunnel rejoint une cache d’éclaireur.

### G — Échine du ciel

**Milieu :** crête et arbres sommitaux. La crête porte des arbres enracinés. Le terrain alterne avec des lignes tendues entre supports. Cette traversée domine les migrations ; des fractures permettent de redescendre vers la cuvette finale.

**Repère :** Un arbre fourchu domine la crête.

**Rencontre :** Serre-Plateau défend son promontoire.

**Secret :** Un observatoire révèle le détour de Nhal-Kor.

### H — Cuvette des derniers cris

**Milieu :** arène herbeuse entre plateaux. La cuvette mêle herbes, chenaux et affleurements. Deux approches descendent du sommet ou remontent la gorge. Des rampes relient les refuges ; les herbes révèlent l'approche du prédateur avant surgissement.

**Repère :** Des rochers encerclent la chasse.

**Rencontre :** Nhal-Kor suit la dernière harde.

**Secret :** Une corniche conserve une archive écologique.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | sentier basaltique | libre | terrasse |
| B ↔ C | racines et tronc incliné | libre | branches continues |
| B ↔ D | coulée animale latérale | libre | refuges |
| D ↔ E | berge ascendante | libre | corniche hors crue |
| E ↔ C | rampe du piedmont | libre | socle continu |
| C ↔ G | branches reliées | harnais de tension — secteur C | ligne persistante |
| E ↔ G | ressauts de la crête | libre | fracture abritée |
| D ↔ F | rive de la gorge | libre | banquette haute |
| E ↔ F | galerie des racines | libre | rampe compactée |
| F ↔ H | berges rocheuses ascendantes | libre | chenal latéral sec |
| G ↔ H | descente du promontoire | libre | ressauts protégés |
| E ↔ H | ravin arboré | harnais de tension — secteur C | câble permanent |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Chambre d'écorce | ouverture du tronc C | archive et observation | branche basse C |
| Abri du gué | surplomb de rive D | quête de Khelar | corniche D |
| Terrier des racines | bouche étayée E | ressource et piste | piedmont E |
| Cache de la gorge | fissure latérale F | équipement perdu | berge haute F |


## Écologie et adversaires

- Morne : herbivore migrateur ; protège les jeunes, fuit groupé ; observer depuis les rochers.
- Guetteciel : charognard volant ; cercle au-dessus des carcasses ; contourner ses perchoirs.
- Terrassier : fouisseur mangeur de racines ; fragilise les sols ; suivre les bandes compactes.
- Nhal-Kor : prédateur des herbivores ; suit les hardes ; recouper traces et herbes couchées.


## Dangers et réponses

- Charge de harde : poussière et guetteurs orientés ; laisser la coulée libre et gagner les refuges.
- Crue brève : montée visible, débris et grondement ; emprunter la corniche de rive permanente.
- Herbes coupantes : feuilles rigides aux bords clairs ; ralentir ou contourner, sans masquer les attaques.


## Quête principale — Le chasseur des grandes traversées

1. Identifier en B la harde suivie par Nhal-Kor.
2. Récupérer le harnais puis comparer deux observatoires.
3. Retrouver en F la piste contournant le gué.
4. Entrer en H par gorge ou promontoire ; isoler le prédateur des herbivores.

**Conséquence :** Obtenir le trophée et documenter une route migratoire.

## Chasses et activités secondaires

- L'éclaireur : secourir Khelar en D, réussir sa traque ; recrutement optionnel, présence à bord après affectation active uniquement.
- Les guetteurs : observer trois passages depuis les hauteurs ; archive.
- La cache piétinée : retrouver l'équipement en F sans disperser la harde ; décoration.


## Rencontres majeures

### Matriarche orageuse — mini-boss

Des frappes de pattes annoncent la charge. Puis elle bloque le gué ; ouvrir les passages latéraux, la contourner entre les blocs et libérer la harde évite toute mise à mort imposée.

**Récompense :** gué apaisé et reconnaissance de Khelar

### Serre-Plateau — mini-boss

L’ombre annonce le piqué. Puis l’animal combat au sol entre ses vols ; utiliser les troncs contre ses trajectoires et frapper après l’atterrissage.

**Récompense :** trophée facultatif et observatoire

### Nhal-Kor — boss

Les herbes annoncent ses bonds. Puis il contourne les refuges et projette des troncs ; changer de rocher. Enfin il chasse dans les chenaux : exploiter les rampes et frapper après les ruées.

**Récompense :** trophée majeur et piste de retour rare

## Progression et seconde visite

**Outil local :** Harnais de tension — obtention prévue en C.

- relier les arbres C–G
- franchir le ravin E–H
- atteindre la niche facultative surélevée de E


**Revisite :** Des migrations différentes renouvellent les observations dans les mêmes lieux.

**États persistants :** Lignes persistantes ; refuges, chemins et corniches restent ouverts malgré migrations et crues.

## Décor et parallaxe

- L0 : ciel immense, nuages presque fixes.
- L1 : plateaux du bassin versant.
- L2 : migrations suivant les vallées lointaines.
- L3 : bosquets et berges opposées.
- L4 : herbes lisibles et troncs porteurs.
- L5 : touffes marginales jamais opaques.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | terre compacte, herbes, gués | herbes couchées et passage de harde | P0 |
| volumes/supports | troncs, branches, racines, plateaux | flexion limitée des branches | P0 |
| fond | bassin, bosquets, migrations lointaines | groupes directionnels | P0 |
| avant-plan | touffes et feuilles marginales | vent cohérent | P1 |
| interactions | harnais, lignes, observatoires | pose, tension, observation | P0 |
| faune | Mornes, Guetteciels, Terrassiers | marche, pâture, panique, traversée | P0 |
| boss | Matriarche, Serre-Plateau, Nhal-Kor | télégraphes, phases et replis | P0 |
| FX | poussière, éclaboussures, traces | directions et persistance temporaire | P0 |


## Ambiance sonore

**Ambiances :** Herbes, eau, hardes ; samples originaux.

**Musique :** Stems exploration, piste, combat, extraction : tambours, souffle, cordes graves.

**Réactivité :** Pas et appels signalent la migration ; indices visuels équivalents, audio facultatif.

## Prompt de direction visuelle

Concevoir Kaail-Prime, savane cyclopéenne pour un jeu 2D de profil détaillé. Présenter une traversée entre herbes dorées, gué pierreux et plateau basaltique. Un arbre gigantesque offre des branches reliées au tronc, des racines porteuses et une montée cohérente depuis le sol. Montrer plusieurs chemins : coulée animale basse, refuge rocheux médian et traversée haute tendue entre deux supports solides. Au loin, des troupeaux dessinent une migration dans la vallée. Les herbes s'écartent autour des trajets sans cacher les pieds des personnages. Lumière chaude, ciel immense et feuillage vert olive. Six couches séparables, aucun personnage ni interface. Référence artistique de décor ; collisions et transitions seront réalisées séparément, avec retours préservés.

## Critères de validation propres au monde

- Relier chaque branche praticable à un support visible.
- Atteindre C avant d'obtenir le harnais.
- Préserver un contournement de chaque coulée animale.
- Accéder à H depuis G et F hors migrations.
- N'afficher Khelar à bord qu'après recrutement et affectation.



---

# Eryndor-V — Les bois du cerf de pierre — Forest europe

**Statut :** nouvelle conception. Nouvelle destination proposée, sans intégration revendiquée.

Une forêt tempérée couvre vallons calcaires, résurgences et murs pris dans les racines. Une proie disparaît dans le karst : comprendre le trajet de l’eau permet de retrouver sa piste.

## Géographie et manière de chasser

Les versants humides portent des feuillus, les plateaux secs des taillis ; l’altitude reste modeste. Une rivière se perd sous une barre calcaire puis ressort en aval, reliant surface et grottes. Feuilles mortes, pluies fraîches et pierres moussues distinguent ce monde des conifères géants et des jungles. Les ruines appartiennent à une occupation inventée pour notre jeu.

Le pistage alterne sol mouillé et roche qui efface les empreintes. Observer les feuilles retournées, écouter les galeries et relever les résurgences permet d’anticiper les sorties de la proie. Une sonde vibrographique localise les cavités proches ; elle ne révèle ni tous les ennemis ni le plan entier du réseau souterrain.

**Palette de référence :** #6F7D48 — feuillage ; #8B5D39 — humus ; #A7ACA0 — calcaire ; #35434A — ombres.

## Les huit sous-régions

### A — Lisière du vieux chemin

**Milieu :** entrée. Une clairière donne sur un chemin encaissé bordé de talus. Des pierres montent vers un observatoire ; la route rejoint la rivière. Les traces distinguent piste terrestre et roche lavée.

**Repère :** Un mur traverse les racines.

**Rencontre :** Des brouteurs dérangent les feuilles.

**Secret :** Un talus cache une borne.

### B — Gué des hêtres

**Milieu :** rivière. Le gué et un arbre tombé relient les rives. L’amont grimpe au plateau ; l’aval rejoint le gouffre. Les branches basses permettent de suivre la proie sans brouiller ses empreintes.

**Repère :** Une roue brisée touche l’eau.

**Rencontre :** Un fouisseur traverse avant la pluie.

**Secret :** Une souche conserve une carte.

### C — Plateau des murs verts

**Milieu :** ruines. Les murs anciens épousent un plateau calcaire. On circule entre cours, racines et toitures effondrées soutenues par les façades ; les escarpements ouvrent des vues vers la source. Les broussailles bruissantes signalent aux animaux les déplacements rapides.

**Repère :** Une tour dépasse les houppiers.

**Rencontre :** Un rôdeur occupe les murs.

**Secret :** Une citerne contient un relevé.

### D — Gouffre du géomètre

**Milieu :** station. Une station abandonnée borde une doline accessible par une pente depuis le gué. La sonde attend dans un coffre au sol ; des marches naturelles descendent vers la perte. Un rebord circulaire assure la sortie après chaque observation.

**Repère :** Un mât pointe le gouffre.

**Rencontre :** Un territorial défend les provisions.

**Secret :** Une niche conserve un journal.

### E — Perte des feuilles

**Milieu :** souterrain amont. La rivière disparaît entre de grandes dalles ; une banquette suit le cours sans plongée obligatoire. Racines et cheminées basses autorisent des détours verticaux. Les amas de feuilles indiquent le sens du courant et annoncent les surverses.

**Repère :** Un tourbillon tourne sous l’arche.

**Rencontre :** Des nageurs occupent les remous.

**Secret :** Une poche conserve des empreintes.

### F — Résurgence claire

**Milieu :** source. L’eau ressort au pied d’une falaise en gradins. Un sentier rejoint les ruines par le haut ; une rive rocheuse longe la source vers la tanière. Les embruns signalent les prises humides, et deux terrasses permettent d’observer.

**Repère :** Une cascade jaillit du calcaire.

**Rencontre :** La proie traverse les bassins.

**Secret :** Le dépôt minéral indique sa route.

### G — Nef des racines

**Milieu :** caverne. Deux banquettes se relient par un pilier incliné. Les racines descendent d’arbres visibles en surface, conservant une continuité spatiale. Les fissures repérables à la sonde rejoignent résurgence et tanière ; la route arrière demeure ouverte pendant les combats.

**Repère :** Un pilier traverse les racines.

**Rencontre :** Un carnivore garde sa réserve.

**Secret :** Une galerie montre les fondations de C.

### H — Amphithéâtre du cerf

**Milieu :** objectif. Une doline ouverte mêle pelouses, anneau rocheux et entrée de tanière. La surface arrive par la résurgence ; la voie basse monte depuis la nef. Les blocs arrêtent les charges, et un chemin périphérique rejoint les deux accès.

**Repère :** Les bois ont poli les pierres.

**Rencontre :** Le cerf surveille les issues.

**Secret :** Une corniche révèle sa migration.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Chemin creux. | libre | Toujours praticable. |
| B ↔ C | Talus racinaire. | libre | Toujours praticable. |
| B ↔ D | Sentier du géomètre. | libre | Toujours praticable. |
| D ↔ E | Rampe de la doline. | libre | Toujours praticable. |
| C ↔ F | Sente sur falaise. | libre | Toujours praticable. |
| F ↔ H | Rive puis prairie. | libre | Toujours praticable. |
| E ↔ G | Fissure karstique. | sonde vibrographique — secteur D | Toujours praticable. |
| G ↔ H | Cheminée de tanière. | libre | Toujours praticable. |
| G ↔ F | Faille de la source. | sonde vibrographique — secteur D | Toujours praticable. |
| C ↔ D | Mur écroulé. | libre | Toujours praticable. |
| E ↔ B | Banquette remontante. | libre | Toujours praticable. |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Citerne de la tour | C : escalier conservé. | Comprendre l’ancien stockage d’eau. | Cour arrière de C. |
| Abri du géomètre | D : porte sous le mât. | Restaurer le poste. | Terrasse de D. |
| Poche des feuilles | E : ouverture haute. | Trouver un indice récent. | Banquette aval de E. |
| Galerie du pilier | G : fente rocheuse. | Observer les fondations de C. | Balcon opposé de G, sans accès à C. |


## Écologie et adversaires

- Fouisseur roux : omnivore ; retourne les feuilles ; distinguer ses tas des grandes empreintes.
- Rôdeur des murets : carnivore ; bondit depuis les pierres ; suivre ses frottements.
- Nageur marbré : piscivore ; surgit des bassins ; contourner les remous clairs.
- Cerf lithique : herbivore ; migre par le karst ; repérer bois polis et broutage.


## Dangers et réponses

- Prises mouillées : reflet net ; ralentir ou contourner.
- Surverse : feuilles accumulées ; gagner la banquette haute.
- Talus fragile : terre effritée ; utiliser les racines stables.


## Quête principale — Là où la rivière disparaît

1. Suivre en B des traces arrêtées sur le calcaire.
2. Prendre la sonde D et relier perte E et résurgence F.
3. Distinguer dans G les marques du cerf et du carnivore.
4. Atteindre H par surface ou karst pour conclure la chasse.

**Conséquence :** Le karst ouvre une seconde boucle permanente d’expédition.

## Chasses et activités secondaires

- Borne couchée : relever trois repères ; carte des raccourcis.
- Eau claire : dégager la source sans assécher les bassins ; ressource restaurée.
- Mémoire du géomètre : réunir trois relevés ; archive.


## Rencontres majeures

### Le Rôdeur du mur creux — mini-boss

En C, poussière et grattement annoncent le saut. Il bondit entre les murs, puis contourne par une brèche. Tenir la cour, esquiver son passage et contrer après réception ; les plateformes restent visibles.

**Récompense :** Composants et passage mural.

### Le Gardien des racines — mini-boss

En G, une vibration annonce le surgissement. Il charge au sol puis gagne les piliers ; suivre l’ombre, utiliser les alcôves et punir sa descente. Les racines basses permettent de changer de banquette.

**Récompense :** Matériaux et relevé de tanière.

### Le Grand Cerf lithique — boss

En H, il racle la pierre avant la charge. Il défend la prairie puis contourne les blocs par la tanière. Lire les traces, conserver un angle de fuite et provoquer un arrêt contre les pierres ; ses bois se dégagent lentement.

**Récompense :** Trophée et contrat de migration.

## Progression et seconde visite

**Outil local :** Sonde vibrographique de proximité. — obtention prévue en D.

- Lire E–G.
- Identifier G–F.
- Révéler les poches sèches.


**Revisite :** La migration renouvelle pistes et observations.

**États persistants :** Carte et poste persistent ; aucune saison ne bloque les passages révélés.

## Décor et parallaxe

- L0 : ciel pâle, nuages lents.
- L1 : collines calcaires distantes.
- L2 : masses variées de feuillus.
- L3 : murs et talus hors chemin.
- L4 : terrain, prises et pistes nettes.
- L5 : rameaux, dégagement des combats.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | Humus, calcaire, rivière. | Feuilles au courant. | P0 |
| volumes/supports | Murets, talus, racines. | Effritement annoncé. | P0 |
| fond | Collines, forêt, tour. | Nuages et pluie. | P0 |
| avant-plan | Rameaux, fougères. | Vent et contact. | P0 |
| interactions | Sonde, borne, relevés. | Scan et réparation. | P0 |
| faune | Quatre espèces originales. | Repas, piste, fuite, attaques. | P0 |
| boss | Cerf et deux prédateurs. | Charges et récupérations. | P0 |
| FX | Embruns, feuilles, poussière. | Débit et résonance. | P0 |


## Ambiance sonore

**Ambiances :** Feuilles, ruisseaux et résonances calcaires originales.

**Musique :** Stems exploration, piste, combat, extraction ; cordes graves espacées.

**Réactivité :** Sonde associée à un signal visuel ; fichiers audio facultatifs.

## Prompt de direction visuelle

Créer une référence de décor pour un jeu de chasse en 2D de profil, forêt tempérée inspirée des paysages européens sans reproduire de lieu réel. Une rivière longe des hêtres et disparaît sous une barre de calcaire. Sur le plateau, un vieux mur et une tour tronquée sont partiellement absorbés par les racines. Montrer un gué praticable, un chemin creux, un talus grimpable et une banquette sèche qui entre dans la roche. Composer la profondeur par collines lointaines, masses de feuillus, arbres proches et rameaux latéraux séparables. Palette de verts moussus, bruns de feuilles et gris minéraux, lumière après pluie. Garder la circulation lisible, sans plateformes flottantes ni jungle tropicale. Prévoir des couches graphiques distinctes des collisions ; aucun personnage, texte ou interface.

## Critères de validation propres au monde

- La rivière conserve son sens entre B, E et F.
- La sonde D précède ses deux barrières.
- H possède deux approches distinctes.
- Chaque mur porteur possède une fondation visible.
- Les quatre espèces restent pistables sans audio.



---

# Oseris-IV — Les pluies hautes — Forest tropical

**Statut :** base existante à étendre. Mission de 12 salles, cible 48. Préserver « Sang dans la canopée », Commandante Vey (« La proie qui voit l’invisible »), son unité, transpondeur et INSIGNE. Rencontres proposées : ajouts facultatifs.

L’extension développe une jungle équatoriale dont rivières, canopées et grottes appartiennent au même bassin versant. Une migration perturbée par les pluies ouvre une seconde profondeur de chasse autour du parcours existant.

## Géographie et manière de chasser

Des montagnes interceptent l’humidité et alimentent une rivière permanente. Celle-ci descend en cascades, traverse une plaine forestière puis rejoint un marais drainé. Les grands arbres possèdent contreforts, lianes et houppiers reliés ; le karst abrite des galeries au-dessus des crues. Les secteurs prolongent Oseris-IV après vérification des raccords aux salles existantes, sans déplacer leur géographie ou leurs objectifs déjà établis.

Les averses effacent les empreintes au sol, mais feuilles renversées et boue sur les troncs révèlent les passages récents. La chasse alterne observation depuis la canopée et poursuite sous couvert. Une poignée exploite les lianes porteuses identifiées ; la pluie modifie l’approche sans couper les retours ni imposer un équipement extérieur.

**Palette de référence :** #183F36 — ombre ; #477D4A — feuillage ; #96AF64 — lumière ; #916C4B — boue ; #92B9B0 — eau.

## Les huit sous-régions

### A — Seuil des pluies

**Milieu :** raccord. L’accès existant débouche sur une terrasse à vérifier en graybox. Les contreforts offrent couvert et observation ; la piste descend vers la rivière. Le raccord conserve direction, altitude et une aire sûre pour lire les indices.

**Repère :** Une cascade annonce le bassin supérieur.

**Rencontre :** Des animaux rejoignent les berges.

**Secret :** Une souche cache un relevé.

### B — Rivière des contreforts

**Milieu :** cours médian. L’eau serpente entre racines et bancs rocheux. On suit la rive, les branches basses ou un pont naturel ancré. Les feuilles emportées annoncent la crue ; un talus reste praticable lorsque l’eau monte.

**Repère :** Trois contreforts encadrent l’eau.

**Rencontre :** Un piscivore surveille le gué.

**Secret :** Une rive haute garde les traces.

### C — Terrasse du grimpeur

**Milieu :** halte. La terrasse se rejoint par rampe depuis A. Un poste contient la poignée ; un tronc redescend vers la rivière. Les lianes d’essai passent au-dessus d’un sol sûr, sous un auvent qui protège les outils.

**Repère :** L’auvent protège les outils.

**Rencontre :** Des brouteurs observent le poste.

**Secret :** Une encoche marque l’ancienne route.

### D — Canopée des ponts vivants

**Milieu :** étage supérieur. Les houppiers se relient par branches et lianes inspectables. Les troncs joignent les hauteurs ; les replats offrent des visées dégagées. Les ouvertures montrent la rivière ; une liane tendue annonce les passages animaux.

**Repère :** Une fourche domine les cascades.

**Rencontre :** Un guetteur patrouille les branches.

**Secret :** Un perchoir conserve une marque.

### E — Marais des racines arquées

**Milieu :** zone inondable. La rivière rejoint une cuvette drainée. Racines arquées et buttes composent un chemin surélevé ; le bord rocheux permet le contournement. Une ouverture sèche rejoint les grottes lorsque la crue recouvre la rive basse.

**Repère :** Une racine enjambe les roseaux.

**Rencontre :** Des opportunistes suivent les blessés.

**Secret :** Une butte conserve un indice.

### F — Grottes de la chute

**Milieu :** souterrain. Des banquettes contournent les vasques derrière la cascade. Des cheminées remontent au sanctuaire ; une galerie sèche rejoint le bassin supérieur. Le grondement masque certains sons, compensés par des remous visibles et des silhouettes lisibles.

**Repère :** L’eau découpe l’entrée.

**Rencontre :** Un territorial garde une vasque.

**Secret :** Une fissure éclaire les empreintes.

### G — Bassin des hauteurs

**Milieu :** amont. Le bassin s’étale entre falaises et arbres. Corniches et branches contournent les vasques ; la chute descend vers F puis B. Canopée et galerie arrivent sur deux rives, avec des replats pour observer les proies.

**Repère :** Un arbre traverse le départ de chute.

**Rencontre :** La proie vient boire.

**Secret :** Un replat domine trois routes.

### H — Sanctuaire des fourches

**Milieu :** objectif additionnel. La halte occupe une terrasse sous les géants. Sol ferme, plateformes naturelles et abris racinaires structurent l’arène ; les approches débouchent séparément. Les boucles assurent le retour durant les fortes pluies, après chaque combat.

**Repère :** Des marques entourent un tronc vivant.

**Rencontre :** Un dominant défend la migration.

**Secret :** Une archive explique cette halte.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Piste basse. | libre | Toujours praticable. |
| A ↔ C | Rampe racinaire. | libre | Toujours praticable. |
| B ↔ C | Tronc tombé. | libre | Toujours praticable. |
| C ↔ D | Lianes d’apprentissage. | poignée de progression — secteur C | Toujours praticable. |
| D ↔ G | Branches continues. | libre | Toujours praticable. |
| B ↔ E | Rive haute. | libre | Toujours praticable. |
| E ↔ F | Ouverture sèche. | libre | Toujours praticable. |
| B ↔ F | Corniche de la chute. | libre | Toujours praticable. |
| F ↔ G | Galerie montante. | libre | Toujours praticable. |
| G ↔ H | Contour rocheux. | libre | Toujours praticable. |
| F ↔ H | Cheminée de lianes. | poignée de progression — secteur C | Toujours praticable. |
| D ↔ H | Route des fourches. | poignée de progression — secteur C | Toujours praticable. |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Abri du relevé | A : entre contreforts. | Introduire la migration. | Terrasse de raccord. |
| Poste de la fourche | D : branche latérale. | Observer avant le combat. | Fourche principale. |
| Chambre des remous | F : galerie latérale. | Écarter une fausse piste. | Banquette haute. |
| Terrasse des pistes | G : corniche. | Comparer trois trajets animaux. | Rive opposée de G. |


## Écologie et adversaires

- Brouteur à crête : herbivore original ; monte avant pluie ; suivre ses déplacements.
- Guetteur des lianes : carnivore ; balance une liane avant bond ; surveiller sa tension.
- Mordeur de vasque : piscivore ; bulle avant attaque ; quitter la rive basse.
- Porte-ramure : omnivore original ; ouvre des routes ; relever ses frottements.


## Dangers et réponses

- Averse : ciel et feuilles l’annoncent ; lire les pistes hautes.
- Crue : débris et repères montent ; suivre les rives persistantes.
- Liane faible : fibres rompues visibles ; utiliser les attaches marquées.


## Quête principale — Contrat additionnel — Routes des pluies

1. Raccorder jungle-vey à A en préservant Vey.
2. Prendre la poignée C ; relever B, D et E.
3. Comparer F et G pour expliquer l’obstruction migratoire.
4. Conclure la rencontre facultative H ; rejoindre le parcours existant.

**Conséquence :** Une boucle enrichit Oseris ; Vey conserve son INSIGNE.

## Chasses et activités secondaires

- Avant la pluie : suivre trois brouteurs ; relevé.
- Attaches sûres : inspecter D et H ; repères.
- Poste noyé : récupérer l’archive ; restaurer C.


## Rencontres majeures

### Guetteur des lianes — mini-boss

En D, une liane se tend avant son saut. Il attaque d’une fourche puis alterne deux perchoirs. Tenir une branche large, éviter sa réception et contrer ; aucune liane de progression ne disparaît.

**Récompense :** Composants et archive de canopée.

### Mordeur de vasque — mini-boss

En F, bulles et remous annoncent la morsure. Il défend une rive puis change de bassin par un canal visible. Contourner sur la banquette sèche et frapper après son surgissement.

**Récompense :** Matériaux et relevé aquatique.

### Porte-ramure des pluies — boss

En H, le frottement des bois annonce la charge. Il occupe le sol puis pousse des branches signalées pour modifier l’approche. Utiliser les abris racinaires et plateformes intactes ; contrer lorsqu’il dégage sa ramure.

**Récompense :** Trophée original et contrat migratoire.

## Progression et seconde visite

**Outil local :** Poignée de progression sur lianes porteuses. — obtention prévue en C.

- Monter C–D.
- Gravir F–H.
- Franchir D–H.


**Revisite :** Contrats météo sur trajets hauts et traces lavées.

**États persistants :** Outil, postes et raccords persistent ; migration et récompenses respectent les sauvegardes de jungle-vey.

## Décor et parallaxe

- L0 : ciel humide, trouées.
- L1 : montagnes du bassin.
- L2 : houppiers, cascades lointaines.
- L3 : arbres et lianes secondaires.
- L4 : terrain, prises, télégraphes.
- L5 : feuilles ruisselantes, dégagées devant le joueur.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | Berges, boue, roches, vasques. | Débit par niveaux. | P0 |
| volumes/supports | Contreforts, branches, lianes. | Tension et balancement. | P0 |
| fond | Bassin, jungle, cascades. | Pluie distante. | P0 |
| avant-plan | Feuilles latérales. | Contact et ruissellement. | P0 |
| interactions | Poignée, postes, repères. | Prise et inspection. | P0 |
| faune | Quatre espèces additionnelles. | Migration, repos, fuite, attaques. | P0 |
| boss | Trois rencontres additionnelles. | Phases et récupérations. | P0 |
| FX | Pluie, traces, eau. | Effacement progressif. | P0 |


## Ambiance sonore

**Ambiances :** Pluie par couvert, rivière et faune originales.

**Musique :** Stems exploration, piste, combat, extraction raccordés aux transitions existantes.

**Réactivité :** Texture adaptée aux averses ; indices visuels et fonctionnement sans fichiers audio.

## Prompt de direction visuelle

Référence visuelle pour étendre une jungle équatoriale en 2D de profil, avec un bassin versant compréhensible. Au premier niveau, une rivière traverse les contreforts géants ; derrière elle, une cascade cache une grotte bordée par une banquette sèche. Au-dessus, montrer deux étages de branches reliées aux troncs et des lianes attachées à leurs supports. Une terrasse rocheuse sert de destination visible entre les arbres. La pluie enrichit feuilles, eau et atmosphère sans brouiller les silhouettes praticables. Séparer montagnes, canopées troncs proches, terrain et feuillages latéraux pour la parallaxe. Palette naturelle, contrastes réservés au parcours. Aucun personnage ni interface ; fournir un décor de référence, les collisions et raccords seront construits séparément.

## Critères de validation propres au monde

- Les 12 salles et Vey passent les tests de régression.
- La cible de 48 salles ne signifie pas contenu livré.
- Les raccords respectent altitude et direction existantes.
- Les crues préservent B–F, E–F et les sorties de H.
- Les ajouts possèdent des identifiants et récompenses distincts.



---

# Sequoia-IX — Les géants du ravin rouge — Forest US

**Statut :** nouvelle conception. Nouvelle destination : conifères géants, ravins et scierie.

Des conifères colossaux dominent une exploitation forestière arrêtée au bord de profonds ravins. La chasse traverse sol, troncs et cimes en rétablissant des câbles dont le bruit attire une faune territoriale.

## Géographie et manière de chasser

Les vents océaniques humides frappent une chaîne côtière et nourrissent les géants forestiers. Une rivière creuse des ravins reliés à des terrasses alluviales ; la scierie occupe leur convergence. Les troncs massifs et les câbles industriels donnent l’échelle verticale. Le brouillard reste sous les itinéraires de combat, sans cacher les supports proches. Les bâtiments relèvent d’une exploitation originale du jeu.

Chaque traversée oppose discrétion et remise en marche d’un réseau forestier bruyant. Le bloqueur local permet de franchir et freiner sur les câbles inspectés ; les lignes dégradées restent interdites. Un treuil attire les rôdeurs vers sa source sonore et devient une diversion, tandis que des parcours pédestres garantissent les retours.

**Palette de référence :** #394F4C — conifères ; #914E38 — écorce rouge ; #819392 — brume ; #B19D72 — acier ancien.

## Les huit sous-régions

### A — Aire du convoi

**Milieu :** entrée. L’aire de chargement occupe une terrasse. Une piste remonte à la scierie et un sentier longe le ravin ; les camions servent de couvertures. Un tronc permet d’observer avant d’approcher les berges exposées.

**Repère :** Une remorque porte une grume géante.

**Rencontre :** Des charognards fouillent les bâches.

**Secret :** Une caisse explique l’arrêt du chantier.

### B — Scierie des deux rives

**Milieu :** complexe industriel. La scierie s’étage autour d’un plancher et d’une passerelle. Les machines ouvrent des couloirs ; la rivière borde le bâtiment. L’atelier du bloqueur reste accessible par une rampe, sans franchissement de câble obligatoire.

**Repère :** Une scie dépasse un mur éventré.

**Rencontre :** Un prédateur patrouille entre les stocks.

**Secret :** Le bureau conserve le registre du convoi.

### C — Ravin rouge

**Milieu :** vallée. L’eau suit deux banquettes sous les falaises rouges. Des grumes coincées forment des ponts appuyés sur rochers ; les pentes remontent vers scierie et arbre creux. Les chutes débouchent sur une berge parcourable.

**Repère :** Une souche bouche partiellement le ciel.

**Rencontre :** Des pêcheurs surveillent les berges.

**Secret :** Une alcôve révèle une migration.

### D — Géant foudroyé

**Milieu :** ascension. Le conifère creux conserve ses embranchements cicatrisés. L’intérieur grimpe par consoles puis débouche sur les câbles ; un sentier rejoint le pied. Les ouvertures montrent le ravin et les appuis fragiles annoncent leur faiblesse.

**Repère :** La cime fendue reste visible depuis A.

**Rencontre :** Un territorial frappe la paroi.

**Secret :** Une niche noircie conserve une marque de chasse.

### E — Couronne des haubans

**Milieu :** station de câbles. Les plateformes se fixent à trois troncs. Les câbles joignent des ancrages inspectables ; les branches épaisses offrent refuge pendant les rafales. On redescend par le tronc central lorsqu’un animal occupe une ligne.

**Repère :** Une poulie encadre la vallée.

**Rencontre :** Un guetteur répond au treuil.

**Secret :** Un poste enregistre les appels animaux.

### F — Abri des grumiers

**Milieu :** refuge. Le refuge occupe une terrasse entre ravin et sommet. Escaliers, talus et tronc incliné relient les hangars ; la route permet l’approche pédestre. Le treuil attire les prédateurs mais son activation reste facultative.

**Repère :** Une antenne dépasse la tôle.

**Rencontre :** Un animal contourne les hangars.

**Secret :** Un tunnel rejoint une réserve.

### G — Passage des souches

**Milieu :** haut versant. Les souches et rochers rejoignent le dernier géant. L’abattage explique les espacements ; racines et chemin de débardage offrent deux hauteurs. Le couvert réduit rend l’approche audible, avec des rochers pour interrompre la poursuite.

**Repère :** Des souches encerclent un survivant.

**Rencontre :** La proie franchit les tronçons abattus.

**Secret :** Une terrasse observe son territoire.

### H — Le Dernier Géant

**Milieu :** objectif. La cime porte des branches épaisses et un poste. Les accès arrivent par câble et ascension extérieure. Une branche basse reçoit les chutes ; la descente rejoint le versant, même lorsque le vent perturbe les lignes.

**Repère :** Le tronc dépasse toutes les cimes.

**Rencontre :** Le dominant défend ses perchoirs.

**Secret :** Des griffures expliquent le convoi disparu.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Piste de chargement. | libre | Toujours praticable. |
| A ↔ C | Sentier de rivière. | libre | Toujours praticable. |
| B ↔ C | Rampe latérale. | libre | Toujours praticable. |
| B ↔ D | Chemin du chantier. | libre | Toujours praticable. |
| C ↔ D | Faille sèche. | libre | Toujours praticable. |
| D ↔ E | Câble inspecté. | bloqueur de câble — secteur B | Toujours praticable. |
| D ↔ F | Sente extérieure. | libre | Toujours praticable. |
| E ↔ F | Tronc et escalier. | libre | Toujours praticable. |
| F ↔ G | Chemin de débardage. | libre | Toujours praticable. |
| E ↔ H | Ligne sommitale. | bloqueur de câble — secteur B | Toujours praticable. |
| G ↔ H | Ascension racinaire. | libre | Toujours praticable. |
| E ↔ G | Ligne du versant. | bloqueur de câble — secteur B | Toujours praticable. |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Bureau des cadences | B : escalier. | Lire le trajet disparu. | Passerelle de B. |
| Chambre foudroyée | D : fissure noircie. | Observer une cache territoriale. | Ouverture basse de D. |
| Culée de rivière | C : porte dans une pile. | Récupérer un frein. | Banquette aval de C. |
| Réserve des grumiers | F : trappe du hangar. | Contourner une embuscade. | Talus extérieur de F. |


## Écologie et adversaires

- Gratte-bâche : charognard ; fouille les stocks ; attirer par un leurre.
- Pêcheur grimpeur : piscivore ; surgit des racines ; surveiller les remous.
- Marteau du tronc : territorial arboricole ; signale par percussion ; observer avant l’ascension.
- Ravageur des cimes : carnivore ; alterne perchoirs et ravins ; exposer sa réception.


## Dangers et réponses

- Câble dégradé : torons rompus ; prendre la voie pédestre.
- Rafale : aiguilles et haubans tendus ; attendre dans une fourche.
- Grumes instables : cales qui claquent ; quitter la ligne annoncée.


## Quête principale — Le convoi qui n’est jamais descendu

1. Reconstituer en A le parcours des véhicules.
2. Prendre le bloqueur B et examiner les marques D.
3. Réactiver les postes E et F pour comparer les appels.
4. Approcher H par les cimes ou le versant et chasser le ravageur.

**Conséquence :** Les postes balisent un réseau vertical permanent ; la scierie devient une halte restaurable.

## Chasses et activités secondaires

- Frein de secours : réparer la culée C ; freinage renforcé.
- Mémoire des géants : relever trois arbres ; archive écologique.
- Poulie silencieuse : régler le treuil F ; diversion réglable.


## Rencontres majeures

### Le Broyeur des stocks — mini-boss

En B, un cri annonce la charge. Il traverse les rangées, puis pousse les piles marquées avant de contourner. Gagner la passerelle, lire les cales qui sautent et frapper après son effort ; la rampe reste ouverte.

**Récompense :** Composants et accès au bureau.

### Le Marteau du géant creux — mini-boss

Dans D, trois coups annoncent le saut. Il alterne deux niches, puis martèle une console signalée. Traverser par les consoles saines et contrer sa réception sur la plateforme centrale ; les marches principales restent intactes.

**Récompense :** Réglage du capteur vibratoire.

### Le Ravageur du Dernier Géant — boss

En H, ses épaules se tassent avant un bond. Il exploite les branches horizontales, puis deux perchoirs visibles. Déclencher le treuil pour déplacer son attention, esquiver et punir l’atterrissage ; une chute conduit à la branche basse de récupération.

**Récompense :** Trophée et contrat de chasse verticale.

## Progression et seconde visite

**Outil local :** Bloqueur de câble adapté au harnais. — obtention prévue en B.

- Franchir D–E.
- Traverser E–H.
- Boucler E–G.


**Revisite :** Des contrats exploitent discrétion et diversions des treuils.

**États persistants :** Postes et câbles inspectés persistent ; les rafales conservent les retours terrestres.

## Décor et parallaxe

- L0 : ciel maritime, éclaircies.
- L1 : chaîne côtière.
- L2 : conifères et brume.
- L3 : troncs et câbles.
- L4 : supports, machines, personnages.
- L5 : aiguilles, transparence en combat.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | Roche rouge, humus, rivière. | Éclaboussures. | P0 |
| volumes/supports | Troncs, grumes, passerelles. | Flexion et roulage. | P0 |
| fond | Forêt géante, chaîne côtière. | Brume basse. | P0 |
| avant-plan | Aiguilles, haubans. | Rafales. | P0 |
| interactions | Treuils, freins, ancrages. | Inspection et activation. | P0 |
| faune | Quatre espèces locales. | Écoute, escalade, fuite, attaques. | P0 |
| boss | Trois silhouettes distinctes. | Charges et récupérations. | P0 |
| FX | Sciure, poussière, câbles. | Tension et rupture annoncées. | P0 |


## Ambiance sonore

**Ambiances :** Conifères, rivière, métal et bois originaux.

**Musique :** Stems exploration, piste, combat, extraction ; pulsation ample.

**Réactivité :** Treuils et percussions possèdent des équivalents visuels ; fichiers audio facultatifs.

## Prompt de direction visuelle

Illustration de direction artistique pour une expédition en 2D de profil dans une forêt de conifères géants inspirée de la côte pacifique américaine, transposée sur un monde original. Composer un ravin de roche rouge, une rivière basse, une scierie abandonnée et un arbre creux dont l’ascension reste visible. Les plateformes industrielles sont boulonnées à des supports crédibles et chaque câble rejoint deux ancrages distincts. Montrer la cime du dernier géant au loin pour donner une destination à la progression. Le brouillard occupe le fond du ravin ; les branches praticables gardent des contours nets. Préparer six couches séparables avec variation d’échelle et de contraste. Conserver une lumière froide, du bois rouge et des traces d’activité ancienne. Aucun personnage, interface, collision ou plateforme flottante.

## Critères de validation propres au monde

- Chaque câble rejoint deux ancrages.
- Le bloqueur est accessible sans câble obligatoire.
- F–G–H reste praticable pendant les rafales.
- Les chutes ont une récupération parcourable.
- L’intérieur de D concorde avec l’extérieur.



---

# Umbra-Terminus — Forest (deuxième lien — interprétation proposée)

**Statut :** destination cartographiée à construire. Destination cartographiée sans mission dédiée : jungle crépusculaire, bande habitable mobile entre désert brûlé et calotte nocturne, prédateurs thermiques et contrastes extrêmes.

Variante facultative pour le deuxième lien Forest, interprétation proposée sans accès à la page. Cette création originale étend Umbra-Terminus en forêt du terminateur mobile, où la chasse aux silhouettes traverse refuges racinaires, front brûlant et nuit glacée.

## Géographie et manière de chasser

Des arbres à écorce isolante survivent au passage du front lumineux. Leurs racines suivent un réseau géothermique : condensats, ravines et cavités restent accessibles quand les surfaces chauffent ou gèlent. La bande favorable se déplace ; le joueur traverse ses changements sans attendre une fenêtre obligatoire. Des éclipses brèves assombrissent le ciel. Les champignons occupent seulement quelques poches humides, sans communication lumineuse ni spores hallucinatoires.

Les prédateurs repèrent chaleur et vibrations. Le joueur lit leurs silhouettes, suit les traces et profite du vent pour couvrir ses déplacements. Eau froide et écrans rocheux retardent une détection sans supprimer fatigue ni bruit ; la vision thermique reste brouillée par le sol chaud. Les indices sonores possèdent aussi une traduction visuelle optionnelle.

**Palette de référence :** #152425 — feuillage nocturne ; #826443 — écorce cuivrée ; #DD9A58 — front lumineux ; #9EB8C0 — condensation froide.

## Les huit sous-régions

### A — Éperon des abris

**Milieu :** arrivée. La navette rejoint une terrasse basaltique protégée. Le chemin descend vers les racines ou monte sur une rampe naturelle ; chaque embranchement révèle un abri permanent. Le vent annonce l'exposition au front chaud.

**Repère :** Une arche encadre la frontière lumineuse.

**Rencontre :** Une harde regagne son refuge.

**Secret :** Un relevé repose sous l’arche.

### B — Tronc du halage

**Milieu :** outil. Un arbre creux protège une installation abandonnée. Son escalier conduit aux branches ; une fissure révèle les racines inférieures. Réparer ici l'agrafe de halage ouvre plusieurs traversées mécaniques, indépendantes des variations de lumière.

**Repère :** Un contrepoids pend dans le tronc.

**Rencontre :** Des grimpeurs défendent leurs réserves.

**Secret :** Une gravure attend derrière le contrepoids.

### C — Passerelle des cimes

**Milieu :** canopée. Deux branches jointives portent la traversée. Des lianes ancrées permettent de changer de hauteur ; le bois fragile craque avant de céder vers un palier récupérable. Les silhouettes restent lisibles dans les trouées.

**Repère :** Une branche blanche traverse la lune.

**Rencontre :** Un voilier décrit deux cercles menaçants.

**Secret :** Un nid domine le chemin inférieur.

### D — Corniche du jour

**Milieu :** lisière. La forêt s'interrompt contre une corniche chauffée. Des contreforts proposent une traversée couverte ; des racines rejoignent le dessous du belvédère. Les bourrasques chaudes imposent des arrêts derrière les écrans minéraux régulièrement espacés.

**Repère :** Les troncs calcinés marquent la lisière.

**Rencontre :** Le Gardien des braises bloque la corniche.

**Secret :** Une cavité contient un outil ancien.

### E — Ravin des condensats

**Milieu :** gorge. Les condensats alimentent des cascades étagées. Des corniches suivent le ravin ; des racines permettent de remonter entre bassins. Les surfaces gelées glissent davantage, mais les prises sèches sous surplomb assurent toujours le passage.

**Repère :** Une cascade partage une souche gigantesque.

**Rencontre :** Des guetteurs surveillent les bassins.

**Secret :** Une alcôve conserve des traces anciennes.

### F — Galeries de l'écorce froide

**Milieu :** profondeur. Des racines fossilisées bordent un conduit géothermique. Le trajet serpente entre colonnes ; des rampes ramènent vers la gorge. Les soupapes sifflantes annoncent les jets brûlants. Des renfoncements permettent d'observer la faune en sécurité.

**Repère :** Une racine traverse la cheminée fumante.

**Rencontre :** Le Casseur de racines garde son passage.

**Secret :** Un boyau rejoint un observatoire.

### G — Poches des veilleuses

**Milieu :** clairières. Quelques champignons pâles occupent les ouvertures humides entre racines. Leurs lueurs signalent les marches, sans transformer toute la forêt en décor fluorescent. Des talus relient les poches ; une cheminée remonte vers le tronc.

**Repère :** Un puits éclaire les marches rocheuses.

**Rencontre :** Des fouisseurs fuient les vibrations.

**Secret :** Une piste animale révèle le raccourci.

### H — Cirque des deux ombres

**Milieu :** objectif. Un arbre renversé franchit un cirque rocheux. Sol, passerelle racinaire et terrasses constituent des voies reliées par de vraies pentes. L'ombre mobile modifie les positions favorables ; les abris minéraux restent toujours accessibles.

**Repère :** Deux ombres croisent le tronc central.

**Rencontre :** Le Pisteur inspecte ses marques territoriales.

**Secret :** Une terrasse révèle le trajet migratoire.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Rampe protégée | libre | Rampe permanente. |
| A ↔ G | Faille racinaire | libre | Talus permanent. |
| B ↔ C | Escalier intérieur | libre | Marches fixes. |
| C ↔ D | Branches maîtresses | libre | Palier de récupération. |
| D ↔ E | Contreforts | libre | Corniches couvertes. |
| E ↔ F | Rampes sèches | libre | Prises sèches. |
| F ↔ G | Conduit géothermique | libre | Refuges entre jets. |
| G ↔ H | Talus migratoire | libre | Pente stable. |
| H ↔ E | Épaulement minéral | libre | Sentier couvert. |
| C ↔ H | Traverse suspendue | agrafe de halage — secteur B | Corde bidirectionnelle permanente. |
| B ↔ G | Cheminée | agrafe de halage — secteur B | Échelons persistants. |
| D ↔ H | Palan | agrafe de halage — secteur B | Nacelle rappelable. |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Cache du contrepoids | Panneau en B | Gravure et mécanisme | B, même chambre |
| Nid de cime | Fourche en C | Observer les attaques | C, branche inférieure |
| Alcôve des traces | Cascade en E | Comparer les migrations | E, bassin supérieur |
| Poste racinaire | Boyau en F | Observer le boss | F, rampe voisine |


## Écologie et adversaires

- Voilier-corne : prédateur arboricole ; tourne avant de piquer ; esquiver sous les branches.
- Guetteur de condensat : amphibien ; suit la chaleur ; contourner derrière les roches.
- Fouisseur voilegris : herbivore racinaire ; fuit les vibrations ; avancer lentement pour pister.
- Grimpeur d’écorce : omnivore territorial ; frappe avant de bondir ; contourner ses réserves.


## Dangers et réponses

- Front chaud : feuilles recroquevillées, souffle orangé ; rejoindre les contreforts.
- Gel nocturne : givre progressif ; utiliser les prises sèches.
- Éclipse : couronne lunaire visible ; silhouettes et repères fixes préservent la navigation.


## Quête principale — La piste qui traverse la nuit

1. Réparer en B le halage et relever les abris.
2. Observer depuis D le front et une piste fraîche.
3. Comparer les traces humides en E et frottements en G.
4. Affronter le Pisteur en H puis rallier A.

**Conséquence :** Couloir documenté et contrat récurrent débloqué ; les migrations continuent.

## Chasses et activités secondaires

- Marques silencieuses : relever trois empreintes sans disperser les fouisseurs ; améliore la lecture des pistes.
- Palan oublié : rétablir D–H ; ouvre le raccourci permanent.
- Deux passages : comparer les traces en E ; débloque un contrat nocturne.


## Rencontres majeures

### Gardien des braises — mini-boss

Dos rougissant avant charge ; première phase autour des contreforts, puis balayages courts près des abris. Attirer la charge contre la pierre ouvre une riposte.

**Récompense :** Trophée, relevé climatique.

### Casseur de racines — mini-boss

Griffes martelant le sol avant percussion ; combat au sol puis poursuite sur les rampes. Les soupapes annoncées créent une interruption brève, jamais une mise à mort automatique.

**Récompense :** Trophée, repérage géothermique.

### Pisteur du front — boss

Crête dressée avant bond ; approche thermique, poursuite acoustique puis alternance des deux. Changer de terrasse par les pentes, exploiter les écrans rocheux et punir les réceptions. L'éclipse conserve les télégraphes visibles.

**Récompense :** Trophée, contrats migratoires.

## Progression et seconde visite

**Outil local :** Agrafe de halage mécanique, corde récupérable — obtention prévue en B.

- Fixer C–H.
- Déployer B–G.
- Réparer le palan D–H.


**Revisite :** Chercher de nouvelles pistes après déplacement du front.

**États persistants :** Raccourcis et relevés persistants ; A–G et passages couverts restent praticables.

## Décor et parallaxe

- L0 : lunes, éclipse et frontière lumineuse lente.
- L1 : désert brûlé et relief glacé.
- L2 : troncs cuivrés et brume dérivante.
- L3 : branches, cascades et racines éloignées.
- L4 : supports porteurs, prises et abris.
- L5 : feuilles transparentes près des combattants.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| Terrain | Basalte, écorce, givre | Givre progressif | P0 |
| Supports | Branches, racines, rampes | Lianes fléchissantes | P0 |
| Fonds | Front lumineux, lunes, reliefs | Éclipse, front | P0 |
| Avant-plan | Feuilles, rideaux racinaires | Vent, effacement | P1 |
| Interactions | Agrafe, palan, contrepoids | Pose, traction, rappel | P0 |
| Faune | Quatre espèces | Repos, locomotion, alerte, combat, fuite | P0 |
| Boss | Trois silhouettes | Télégraphes, phases, réception, défaite | P0 |
| FX | Condensation, vapeur, traces | Cycles lisibles | P0 |


## Ambiance sonore

**Ambiances :** Vent, eau, craquements et cris originaux.

**Musique :** Stems originaux exploration, piste, combat, extraction ; percussions espacées, cordes graves.

**Réactivité :** Front sonore évolutif ; indices visuels équivalents et fonctionnement sans fichiers audio.

## Prompt de direction visuelle

Décor de jeu 2D de profil détaillé pour Umbra-Terminus, forêt originale bordant une frontière mobile entre jour brûlant et nuit glacée. Composer un cirque basaltique traversé par un arbre renversé soutenu sur ses deux rives. Montrer une voie au sol, une traversée racinaire et deux terrasses reliées par des pentes crédibles. Écorces cuivrées, feuilles bleu noir, condensation argentée, lumière orange limitée à la lisière. Au loin, désert et lune éclipsée. Confiner les champignons à une alcôve humide. Garder zones jouables contrastées et abris reconnaissables. Séparer ciel, reliefs, végétation intermédiaire, fond proche, supports et avant-plan ; personnages et collisions créés séparément. Image de direction artistique, sans HUD ni texte, jamais carte automatiquement exploitable.

## Critères de validation propres au monde

- Parcourir A–B–C–D–E–F–G–A et G–H–E–F–G en graybox.
- Atteindre H depuis E et G sans halage.
- Tester les raccourcis bidirectionnels après acquisition en B.
- Achever chasse et retour sous chaque éclairage, sans audio.
- Maintenir prises, silhouettes et attaques lisibles.



---

# Khar-Sul — Les marches du ciel — Mountain

**Statut :** nouvelle conception. Destination proposée, sans contenu déclaré implémenté.

Vallées encaissées, dalles verticales et karst entourent un observatoire abandonné. L'ascension devient une traque guidée par les courants d'air.

## Géographie et manière de chasser

Calcaire sombre et schiste rouille séparent un versant humide d'un plateau sec. Les torrents traversent le karst et ressortent plus bas. Buissons, talus et falaises dominent ; la neige reste lointaine. Ce monde privilégie roche nue, altitude et circulation de l'eau, avec une identité distincte des glaciers et des terrains volcaniques.

Choisir entre voies exposées rapides et passages abrités. Poussières, fanions et ailes des planeurs annoncent les rafales. La poulie autobloquante restaure les traversées câblées ; la météo modifie le rythme des trajets sans supprimer les liaisons intérieures de retour.

**Palette de référence :** #655A50 — calcaire sombre ; #A16442 — schiste rouille ; #9BB4B7 — ciel d'altitude ; #5D6B46 — végétation basse.

## Les huit sous-régions

### A — Vallée d'approche

**Milieu :** débarquement. L'extraction occupe une terrasse au-dessus du torrent. Un sentier monte vers le refuge ; une descente rejoint les gorges. Entre les versants, l'observatoire donne une échelle verticale et un objectif visible au-delà des reliefs intermédiaires.

**Repère :** L'observatoire apparaît entre deux éperons.

**Rencontre :** Des Bouquetins de schiste traversent les talus.

**Secret :** Un cairn contient un relevé.

### B — Gorges du torrent enfoui

**Milieu :** fond de vallée. Le torrent disparaît sous terre entre de hautes parois. Les berges surélevées assurent la progression horizontale ; les strates inclinées donnent des montées naturelles. Les raccourcis proches de l'eau restent facultatifs pendant les crues saisonnières.

**Repère :** L'eau plonge dans une bouche minérale.

**Rencontre :** Des Fouisseurs de pente occupent les éboulis.

**Secret :** Une dalle gravée apparaît derrière une cascade.

### C — Refuge des Trois Câbles

**Milieu :** abri et équipement. Le refuge s'adosse à la paroi sous un surplomb. L'atelier contient une poulie réparable ; le balcon domine les vallées. Deux chemins terrestres rejoignent l'entrée, et un câble restaurable ouvre une troisième voie vers les hauteurs.

**Repère :** Trois lignes convergent vers une tour basse.

**Rencontre :** Un Planeur des failles passe sous le balcon.

**Secret :** Une cache contient le journal du guetteur.

### D — Éperons du passage

**Milieu :** carrefour rocheux. Des arêtes reliées par des cols séparent les versants. Les chemins suivent les strates ; des niches protègent des bourrasques. Un pierrier instable offre une voie rapide, contournable par une corniche reliant vallée, refuge et hauteurs.

**Repère :** Un bloc forme une arche.

**Rencontre :** Le Bélier des dalles défend son col.

**Secret :** Une alcôve porte une marque de défi.

### E — Puits de la nappe

**Milieu :** réseau karstique. La rivière traverse une cavité à étages. Une galerie rejoint les gorges ; des rampes de diaclase remontent aux dalles. La cage restaurable mène au balcon oriental, tandis que ces voies sèches garantissent le retour.

**Repère :** Une colonne relie plusieurs niveaux de cavité.

**Rencontre :** Le Fouisseur des nappes secoue les graviers.

**Secret :** Une poche sèche conserve une lentille auxiliaire.

### F — Forêt des dalles levées

**Milieu :** relief supérieur. Des lames rocheuses émergent du plateau. Leurs sommets sont accessibles par les pentes ; une faille descend au karst. Les courants déplacent la poussière, mais les couloirs entre dalles abritent la progression vers les ascensions.

**Repère :** Une dalle percée cadre la coupole sommitale.

**Rencontre :** Les Planeurs des failles suivent les couloirs d'air.

**Secret :** Un rebord cache un fragment de carte.

### G — Balcon du Grand Vent

**Milieu :** versant exposé. Une corniche traverse le versant sec. Les niches alternent avec les avancées ; les câbles relient des appuis massifs. Un passage sous surplomb rejoint les dalles, permettant de contourner la route exposée pendant les rafales.

**Repère :** Une arche porte des fanions de chasse.

**Rencontre :** Le Gardien des courants surveille la corniche.

**Secret :** Un perchoir contient un trophée abandonné.

### H — Observatoire du Cairn

**Milieu :** sommet et objectif. L'observatoire occupe un large replat relié aux deux versants. Sa coupole et son anneau extérieur forment une arène continue. Les galeries inférieures offrent un abri ; les ancrages restent accessibles durant et après la chasse.

**Repère :** Une lentille brisée reflète le ciel.

**Rencontre :** Le Couronne-roc a installé son territoire autour des instruments.

**Secret :** Un logement dissimule un relevé astronomique.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | berge en terrasses | libre | route au-dessus des crues |
| A ↔ C | sentier du refuge | libre | sentier abrité |
| B ↔ D | strates inclinées | libre | corniche de contournement |
| C ↔ D | col de liaison | libre | niches successives |
| B ↔ E | galerie de rive haute | libre | galerie hors crue |
| E ↔ F | rampes de diaclase | libre | remontée intérieure sèche |
| C ↔ F | ligne du refuge | poulie autobloquante — secteur C | ligne permanente réversible |
| D ↔ F | épaule des dalles | libre | couloir abrité |
| E ↔ G | cage de charge | poulie autobloquante — secteur C | commande aux deux paliers |
| F ↔ G | traverse sous surplomb | libre | traverse protégée |
| F ↔ H | ligne sommitale ouest | poulie autobloquante — secteur C | ligne protégée par la crête |
| G ↔ H | ligne sommitale est | poulie autobloquante — secteur C | niches et ligne permanente |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Atelier du guetteur | porte intérieure C | restaurer la poulie | balcon de C |
| Galerie des eaux hautes | berge de B | route abritée vers le karst | terrasse de E |
| Faille du courrier | fente au pied des dalles F | remontée abritée et archive | banquette sèche E |
| Dessous de la coupole | escalier en H | aligner les instruments | anneau extérieur de H |


## Écologie et adversaires

- Bouquetin de schiste : brouteur de corniches, fuite ascendante ; éviter de barrer sa retraite.
- Fouisseur de pente : insectivore, remue les éboulis ; suivre les surfaces compactes.
- Planeur des failles : chasseur aérien, suit les ascendances ; observer poussières et perchoirs.
- Couronne-roc : prédateur territorial, escalade les dalles ; garder des issues latérales.


## Dangers et réponses

- Rafales : fanions tendus avant poussée ; abris fréquents, aucun saut obligatoire exposé.
- Chute de pierres : poussière et petits éclats ; quitter le cône signalé.
- Crue : niveau et grondement progressifs ; berges hautes et galeries sèches.


## Quête principale — Rallumer l'œil des cimes

1. Depuis A, rejoindre le refuge C.
2. Restaurer la poulie ; relever les marques du guetteur en E et F.
3. Atteindre H et réaligner les instruments sous la coupole.
4. Vaincre le Couronne-roc ; redescendre par l'autre versant vers A.

**Conséquence :** Observatoire fonctionnel, pistes révélées et voies restaurées persistantes.

## Chasses et activités secondaires

- Le courrier absent : retrouver le journal en F ; archive du refuge.
- Lentille de rechange : récupérer la pièce en E ; observation facultative améliorée.
- Col partagé : dégager la migration des bouquetins ; prestige et raccourci terrestre.


## Rencontres majeures

### Bélier des dalles — mini-boss

Sabots frappés avant charge ; poussées puis ruades latérales. Contourner l'arche rocheuse, frapper après le freinage.

**Récompense :** Trophée de corne.

### Gardien des courants — mini-boss

Battement suspendu avant piqué ; harcèlement puis attaques depuis deux perchoirs. Se protéger sous les surplombs et punir les atterrissages.

**Récompense :** Ornement de planeur.

### Couronne-roc — boss

Griffes raclant la pierre avant bond ; poursuite au sol, escalade de la coupole, puis attaques alternées. Les galeries cassent sa ligne de vue ; l'anneau continu permet d'éviter les bonds. Aucun effondrement ne détruit les sorties.

**Récompense :** Trophée unique et accès complet aux relevés de l'observatoire.

## Progression et seconde visite

**Outil local :** poulie autobloquante — obtention prévue en C.

- rétablir C–F
- réparer la cage E–G
- équiper les ascensions F–H et G–H


**Revisite :** De nouvelles pistes utilisent les versants déjà reliés.

**États persistants :** Câbles, cage et alignement des instruments conservés.

## Décor et parallaxe

- L0 : ciel d'altitude, nuages fragmentés.
- L1 : chaînes lointaines et cols.
- L2 : vallées et torrents minuscules.
- L3 : éperons, arches, strates continues.
- L4 : corniches épaisses et équipement lisible.
- L5 : buissons et poussière aux marges.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| terrain | calcaire, schiste, alluvions | éboulis annoncés | P0 |
| volumes/supports | arches, dalles, corniches | aucune | P0 |
| fond | chaînes et vallées | nuages d'altitude | P0 |
| avant-plan | buissons, fanions | orientation du vent | P1 |
| interactions | poulie, cage, observatoire | tension et alignement | P0 |
| faune | quatre familles montagnardes | grimpe, vol, alerte | P0 |
| boss | trois silhouettes distinctes | télégraphes, bonds, récupération | P0 |
| FX | poussière, gravier, eau | rafales et impacts | P1 |


## Ambiance sonore

**Ambiances :** Vent de col, eau lointaine et roche originaux.

**Musique :** Stems exploration, piste, combat, extraction ; percussions espacées et cordes tendues.

**Réactivité :** Fanions et signaux visuels maintenus sans fichiers audio.

## Prompt de direction visuelle

Décor de montagne extraterrestre en vue latérale orthographique. Composer une vallée profonde avec torrent, des couches de calcaire sombre inclinées, un refuge maçonné dans une paroi et un observatoire bas sur le sommet. Relier visuellement les altitudes par de véritables pentes, corniches et arches épaisses. Montrer une entrée karstique au fond et une cage de charge intégrée au rocher, sans architecture flottante. Palette schiste rouille, gris chaud, ciel pâle ; végétation basse limitée aux replats humides. Fanions au vent, vallées lointaines pour l'échelle. Organiser six plans séparables et préserver une silhouette claire des supports jouables. Aucun personnage ni HUD. Produire le décor séparément des collisions, des câbles, des instruments mobiles et des effets de poussière.

## Critères de validation propres au monde

- Les vallées se relient au karst par des entrées physiques.
- La poulie se récupère avant ses passages.
- H possède deux ascensions et une descente abritée.
- Toute rafale laisse un itinéraire praticable.
- L'identité reste rocheuse, distincte des glaciers et volcans.



---

# Cinder-12 — La Couronne de braise — Lava

**Statut :** base existante à étendre. Contrat et terrain volcaniques reliés. Conserver Le dernier rite : trois chasseurs disparus, balises volées, Le Bad Blood — Paria aux trophées volés — puis purge, trois consoles en 45 secondes.

Un volcan habité par une ancienne infrastructure de forge forme une montagne de basalte, de tubes refroidis et de cratères actifs. La traque du Bad Blood remonte physiquement jusqu'à sa forteresse sommitale.

## Géographie et manière de chasser

L'archipel repose sur un point chaud : coulées anciennes à l'ouest, fissures actives à l'est, vents dominants vers la mer. Les secteurs praticables suivent les terrains refroidis ; la lave reste concentrée dans quelques chenaux. Des nappes profondes alimentent les fumerolles. La végétation clairsemée et les colonies souterraines vivent de zones humides éloignées des flux brûlants, sans créatures arbitrairement immunisées.

Lire les cycles thermiques pour choisir entre corniches exposées et tubes protégés. La vision thermique sature près des évents, mais les silhouettes restent lisibles en vision normale. Des pinces refroidies autorisent certains appuis chauds pendant une fenêtre limitée ; ombre, roche froide et dérivations mécaniques permettent de préparer le passage.

**Palette de référence :** #252630 basalte ; #653F36 scories ; #F56727 lave ; #B7AAA0 cendre.

## Les huit sous-régions

### A — Grève des coulées mortes

**Milieu :** débarquement. La navette se pose sur une dalle ancienne. Des coulées superposées forment marches, abris et promontoires. Le chemin longe un quai puis remonte les fractures naturelles, sous les retombées de cendre du volcan.

**Repère :** Une arche basaltique encadre la navette.

**Rencontre :** Des charognards disputent une carcasse refroidie.

**Secret :** Une balise repose sous le quai.

### B — Talus des trois chasseurs

**Milieu :** pistage. Un cône d’éboulis relie le littoral aux ateliers. Les blocs stabilisés constituent les supports ; les pierres mobiles vibrent. Plusieurs ravines permettent contourner les tirs, gagner une corniche ou descendre vers les galeries.

**Repère :** Trois marques de clan sont gravées.

**Rencontre :** Un guetteur surveille les traces volées.

**Secret :** Une cache restitue un journal de chasse.

### C — Fonderie froide

**Milieu :** atelier et refuge. La forge conserve ponts roulants, mezzanines et escaliers industriels. Un circuit d’eau refroidit la salle centrale. Le joueur traverse les cuves vides, remonte les passerelles et remet l’outillage en service avant les conduits.

**Repère :** Un marteau suspendu traverse trois étages.

**Rencontre :** Le Gardien de forge verrouille l'atelier.

**Secret :** Une matrice raconte l'ancien exploitant.

### D — Tubes du dessous

**Milieu :** réseau souterrain. Des tunnels vidés de leur lave suivent la pente ancienne. Leurs banquettes restent froides, contrairement aux fissures rougeoyantes. Des puits desservent plusieurs niveaux ; chaque descente possède un retour latéral par rampe ou escalade.

**Repère :** Une cascade de racines minérales pend.

**Rencontre :** Des fouisseurs fuient une montée gazeuse.

**Secret :** Une poche sèche cache un trophée.

### E — Cheminée des souffles

**Milieu :** ascension. Une cheminée éventrée expose les étages du volcan. Le parcours alterne vires extérieures et rebords internes reliés par fissures. Les jets annoncent leur pression ; des alcôves stables permettent attendre et préparer l’ascension suivante.

**Repère :** Une colonne de vapeur fend le ciel.

**Rencontre :** Le Porte-scories défend une niche humide.

**Secret :** Une vire rejoint un poste d'observation.

### F — Anneau du cratère

**Milieu :** corniche sommitale. La lèvre du cratère décrit un passage courbe, réparti sur plusieurs écrans connectés. Des murets sécurisent certaines portions. Les branches descendent vers les pompes ou montent au bastion ; le vent est annoncé visuellement.

**Repère :** Le bastion domine une mer de nuages.

**Rencontre :** Une patrouille garde les balises dérobées.

**Secret :** Un cairn désigne une ancienne extraction.

### G — Pompes de la caldeira

**Milieu :** infrastructure active. Des ponts techniques franchissent des chenaux de lave, ancrés dans les parois. Des escaliers desservent vannes et pompes. Le joueur détourne les dégagements thermiques pour atteindre une cage d’accès ; chaque support possède une assise.

**Repère :** Trois conduites convergent sous la forteresse.

**Rencontre :** Des dispositifs du Paria protègent les vannes.

**Secret :** Un coffret contient les coordonnées des victimes.

### H — Bastion du Paria

**Milieu :** objectif et extraction. Le sommet fortifié comprend cour et atelier de trophées. Balcons, contreforts et salles traversantes autorisent deux approches. Les consoles de purge sont visibles depuis la cour ; un monte-charge mécanique redescend directement vers la fonderie.

**Repère :** Les trophées volés couronnent la porte.

**Rencontre :** Le Bad Blood attend son jugement.

**Secret :** Une pièce conserve les identités des disparus.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Coulée en gradins | libre | Même pente |
| A ↔ C | Rampe du quai | libre | Rampe abritée |
| B ↔ C | Passerelle des ateliers | libre | Passerelle stable |
| B ↔ D | Ravine puis tube froid | libre | Banquette en pente |
| C ↔ D | Puits de refroidissement | pinces refroidies — secteur C | Appuis froids alternés |
| D ↔ E | Fissure chaude balisée | pinces refroidies — secteur C | Reposoirs protégés |
| B ↔ E | Sentier des contreforts | libre | Sentier permanent |
| E ↔ F | Escalier de lave solidifiée | libre | Alcôves abritées |
| F ↔ G | Échelle des pompes | pinces refroidies — secteur C | Échelle avec reposoirs |
| F ↔ H | Porte des trophées | libre | Contrefort sécurisé |
| G ↔ H | Galerie technique | libre | Escalier intérieur |
| H ↔ C | Monte-charge à contrepoids | déverrouillage supérieur — secteur H | Commande aux deux paliers |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Réserve des moules | Trappe de C | Outillage ancien | Mezzanine de C |
| Poche des condensats | Fissure de D | Refroidissement et observation | Banquette supérieure de D |
| Galerie des vannes | Porte basse de G | Neutraliser les jets | Escalier de G |
| Salle des identités | Porte de H | Preuves du contrat | Cour de H |


## Écologie et adversaires

- Lèche-sel : insectivore des condensats, fuit les pas ; marcher lentement.
- Porte-scories : fouisseur des poches fraîches, charge ; utiliser les piliers.
- Planeur cendré : charognard des falaises, pique ; observer son ombre.
- Limpide des tubes : détritivore cavernicole, révèle l'eau ; éviter ses colonies.


## Dangers et réponses

- Jet brûlant : grondement puis vapeur ; rejoindre une alcôve.
- Scorie projetée : trajectoire et impact marqués ; changer de terrasse.
- Gaz : dépôts et alarme du masque ; ventiler ou contourner.


## Quête principale — Le dernier rite — extension de parcours

1. Relever les traces des trois chasseurs en B.
2. Restaurer les pinces en C puis retrouver les balises en F.
3. Identifier la purge depuis G et préparer les accès aux consoles.
4. Juger le Paria en H puis arrêter les trois consoles dans la fenêtre historique de 45 secondes.

**Conséquence :** Trophées restitués ; jugement inscrit au clan.

## Chasses et activités secondaires

- Eaux captives : rétablir le circuit de C ; refuge rafraîchi.
- Ceux qui ont forgé : trouver les matrices ; archive débloquée.
- Mandat sur la cendre : coopération Enforcer si honorable ; interception annoncée si Bad Blood.


## Rencontres majeures

### Gardien de forge — mini-boss

Construction originale : bras levé avant frappe ; casser ses prises au sol, puis rejoindre la mezzanine pendant son balayage. Son alimentation exposée permet la neutralisation.

**Récompense :** Atelier accessible

### Porte-scories dominant — mini-boss

Grattement avant charge ; provoquer l'impact sur les piliers, puis contourner ses retours courts. Sa retraite vers une poche froide révèle le flanc vulnérable.

**Récompense :** Passage sûr en E

### Le Bad Blood — Paria aux trophées volés — boss

Conserver l'identité existante. Extension proposée : visée laser avant tir, duel sur contreforts, puis repli dans l'atelier. Couper les lignes de vue ; la purge finale conserve ses trois consoles chronométrées.

**Récompense :** Masque historique et jugement

## Progression et seconde visite

**Outil local :** Pinces refroidies à réserve rechargeable — obtention prévue en C.

- Puits C–D
- Fissure D–E
- Échelle F–G


**Revisite :** Détours thermiques et archives supplémentaires.

**États persistants :** Vannes, preuves et monte-charge mémorisés ; météo sans fermeture du retour.

## Décor et parallaxe

- L0 ciel cendré, panache distant lent.
- L1 volcans voisins fixes, fumées indépendantes.
- L2 contreforts et coulées anciennes.
- L3 tuyaux ancrés, corniches et vapeur localisée.
- L4 roche praticable, machines, lave dangereuse distincte.
- L5 scories latérales transparentes devant le joueur.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| Terrain | Basalte, talus, tubes | Fissures lumineuses | P0 |
| Supports | Corniches, ponts, monte-charge | Montée et arrêt | P0 |
| Fond | Caldeira, volcans, fonderie | Panaches | P0 |
| Avant-plan | Cendres, conduites proches | Chute et fondu | P1 |
| Interactions | Consoles, vannes, pinces | Activation lisible | P0 |
| Faune | Quatre familles originales | Repos, fuite, attaque | P0 |
| Boss | Paria, gardien, Porte-scories | Télégraphes et transitions | P0 |
| FX | Vapeur, lave, impacts | Préavis puis émission | P0 |


## Ambiance sonore

**Ambiances :** Vent, roche travaillante, machines ; samples originaux.

**Musique :** Stems exploration, piste, combat, extraction, percussions métalliques.

**Réactivité :** Pression audible avant jet ; fonctionnement maintenu si fichiers absents.

## Prompt de direction visuelle

Créer un décor de jeu 2D de profil détaillé pour Cinder-12 : une fonderie intégrée au flanc volcanique. À gauche, une rampe de basalte relie une entrée naturelle au plancher industriel. Au centre, une cuve vide et un marteau suspendu structurent deux hauteurs accessibles. À droite, une cheminée ouvre sur le cratère lointain. Montrer ancrages, escaliers, conduites et appuis utilisables. Conserver une silhouette claire du parcours, des surfaces mates sombres et une lave orange limitée aux canaux dangereux. Séparer ciel, montagnes, architecture arrière, décor principal et avant-plan. Aucun personnage ni texte ; éclairage dramatique, surfaces praticables lisibles. Prévoir les variantes refroidie et active des machines. Cette référence accompagne un plan de collisions construit séparément.

## Critères de validation propres au monde

- Purge historique réalisable avec parcours chronométré testé.
- Chaque flux possède un télégraphe visible.
- Deux approches du bastion fonctionnent.
- Pinces épuisées : repos sûr toujours atteignable.
- Retour H–C–A garanti après toute météo.



---

# Pelagos-M — Les Archipels engloutis — Ocean

**Statut :** base existante à étendre. Contrat Sous l’œil de la tempête relié : arches, sonar, deux harpons, Léviathan abyssal. Profondeurs nouvelles ; plongée complète non vérifiée.

Un monde océanique révèle récifs, stations noyées et fosses sous des archipels volcaniques. La chasse historique reste côtière ; une expédition supplémentaire explore les profondeurs après acquisition locale du matériel adapté.

## Géographie et manière de chasser

Des îles basaltiques émergent d'un plateau peu profond, interrompu par une fosse tectonique. Les récifs occupent les eaux lumineuses ; forêts d'algues et détritivores suivent les apports côtiers. Les installations humaines exploitent les courants et l'eau douce récupérée. La houle affecte les arches extérieures, tandis que les profondeurs imposent courant, obscurité et pression ; elles ne deviennent jamais une simple forêt bleue.

Préparer une boucle de plongée entre refuges pressurisés, lire les courants puis choisir propulsion ou progression sur supports. Le sonar dévoile les volumes mais peut attirer des chasseurs. L'équipement acquis localement gère oxygène et pression par bandes autorisées ; réserves, stations et secours assurent une issue compréhensible en cas d'erreur.

**Palette de référence :** #102B3C fosse ; #1E727C récif ; #78C6B9 eau claire ; #D8C7A5 îles.

## Les huit sous-régions

### A — Arches émergées

**Milieu :** débarquement. Des arches relient l’atterrissage aux pontons. Les étages reposent sur rochers, escaliers et passerelles. La houle traverse les ouvertures basses ; le parcours supérieur permet quitter l’île après chaque tempête et rejoindre la station.

**Repère :** Une arche porte une balise rituelle.

**Rencontre :** Des oiseaux marins suivent les bancs.

**Secret :** Une gravure apparaît à marée basse.

### B — Lagon des marches

**Milieu :** littoral. Les récifs dessinent des terrasses reliées aux quais ; le trajet historique reste hors immersion complète. Les passages sous arche desservent des poches sèches. Les creux profonds sont signalés avant acquisition du matériel.

**Repère :** Une épave partage le lagon.

**Rencontre :** Des prédateurs attendent sous les pontons.

**Secret :** Une soute sèche conserve un harpon.

### C — Station du plateau

**Milieu :** atelier et sas. La station sur pilotis assemble atelier, citerne et sas. Les passerelles rejoignent les îles ; un puits descend vers l’installation immergée. Le joueur répare son équipement et apprend les procédures avant toute plongée.

**Repère :** Une turbine lente traverse le bâtiment.

**Rencontre :** Un automate nécessite une réparation ciblée.

**Secret :** Les archives révèlent un refuge oublié.

### D — Falaises des embruns

**Milieu :** côte verticale. Un sentier traverse les falaises entre escaliers et terrasses. Les ascenseurs possèdent des échelles de secours. Le trajet historique rejoint l’arène côtière du Léviathan, avec arches, bonds annoncés et vagues esquivables depuis les hauteurs.

**Repère :** Un phare pointe vers la fosse.

**Rencontre :** Le Léviathan attaque les arches côtières.

**Secret :** Un abri dissimule le second harpon.

### E — Forêt des grandes algues

**Milieu :** plongée intermédiaire. Les algues couvrent un plateau découpé de ravines. Le nageur traverse les trouées puis utilise reliefs et ancrages pour changer de profondeur. Des refuges interrompent les trajets ; les frondes annoncent les courants.

**Repère :** Une bouée engloutie pulse entre les tiges.

**Rencontre :** Des bancs fuient une silhouette rapide.

**Secret :** Une anfractuosité abrite une réserve scellée.

### F — Laboratoire immergé

**Milieu :** intérieur mixte. Les coursives alternent sections noyées et salles sèches reliées par escaliers. L’ascenseur H–F débouche au palier sec. Les sas vers l’eau restent physiquement verrouillés sans module ; leurs commandes de secours permettent toujours sortir.

**Repère :** Un observatoire éclaté domine le plateau.

**Rencontre :** Le Custode de coque occupe une coursive.

**Secret :** Un journal identifie les migrations du Léviathan.

### G — Fosse des chants

**Milieu :** objectif immergé. La fosse forme des replats au-dessus des abysses interdits. L’expédition rejoint une balise scientifique par les terrasses ou la galerie d’observation. Deux sas restent accessibles ; les courants ne suppriment jamais ces sorties.

**Repère :** Des arches englouties vibrent au sonar.

**Rencontre :** Des gardiens bioluminescents croisent les relevés scientifiques.

**Secret :** Une loge rocheuse garde un ancien rite.

### H — Dôme des remontées

**Milieu :** refuge et extraction. Le dôme relie deux parois à une galerie sèche vers la falaise. Un monte-charge pressurisé dessert le laboratoire. Les sas comportent repères, réserves et amarres ; la chambre centrale reste sûre pendant les alertes météo.

**Repère :** Un dôme blanc tranche sur l'eau sombre.

**Rencontre :** Des survivants attendent une voie stable.

**Secret :** Un balcon intérieur conserve des outils rares.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Arches et pontons | libre | Passage supérieur |
| A ↔ C | Passerelle du plateau | libre | Pont protégé |
| B ↔ C | Galerie hors d'eau | libre | Escalier étanche |
| C ↔ D | Chemin côtier | libre | Échelles de secours |
| B ↔ E | Ravine des algues | module de plongée — secteur C | Refuges intermédiaires |
| E ↔ F | Couloir du récif | module de plongée — secteur C | Amarres permanentes |
| C ↔ F | Puits technique | module de plongée — secteur C | Câble et sas |
| F ↔ G | Galerie d'observation | module de plongée — secteur C | Refuge de sas |
| E ↔ G | Terrasses de fosse | module de plongée — secteur C | Balises et réserves |
| G ↔ H | Sas des remontées | module de plongée — secteur C | Secours pressurisé |
| F ↔ H | Ascenseur pressurisé, palier sec | libre | Commande manuelle |
| D ↔ H | Galerie sèche | libre | Escalier protégé |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Soute de l'épave | Brèche de B | Harpon historique | Pont arrière de B |
| Citerne sèche | Trappe de C | Réserves de secours | Atelier de C |
| Serre noyée | Sas de F | Comprendre l'écologie | Coursive supérieure de F |
| Loge du chant | Faille de G | Archive rituelle | Replat abrité de G |


## Écologie et adversaires

- Voilier-lame : piscivore du lagon, charge rectiligne ; utiliser les arches.
- Gardien bioluminescent : rencontre historique, patrouille ; lire les pulsations.
- Grappier de coque : détritivore fixé, pince ; éviter ses amarres.
- Banc-verre : proies migratrices, fuient les chasseurs ; observer leur direction.


## Dangers et réponses

- Courant : algues couchées et particules ; s'ancrer ou contourner.
- Oxygène bas : alarme graduée ; réserve puis refuge ou remorquage.
- Pression limite : bande de profondeur annoncée ; route latérale, jamais descente obligatoire hors capacité.


## Quête principale — Les routes immergées — chapitre additionnel

1. Préserver le contrat côtier A/B/D et ses harpons, sans plongée obligatoire.
2. Réparer le module en C et préparer les refuges.
3. Explorer E et F puis rejoindre la balise profonde de G.
4. Récupérer ses relevés, secourir les survivants de H et regagner les quais.

**Conséquence :** Contrat côtier préservé ; nouvelles routes documentées.

## Chasses et activités secondaires

- Dernière poche d'air : secourir les survivants ; refuge enrichi.
- Voix du récif : enregistrer trois signatures ; sonar mieux renseigné.
- Chasse surveillée : Enforcers coopératifs si honorable, interception aux quais si Bad Blood ; secours maintenu.


## Rencontres majeures

### Voilier-lame territorial — mini-boss

Depuis les pontons : nageoire levée avant charge, puis retours ascendants ; esquiver derrière les arches. Rencontre facultative, trajet historique toujours ouvert.

**Récompense :** Passage latéral sécurisé

### Custode de coque — mini-boss

Drone original : faisceau avant pince, puis fuite vers un tableau électrique. Isoler son circuit depuis les salles sèches ; éviter ses jets en utilisant les cloisons.

**Récompense :** Laboratoire alimenté

### Léviathan abyssal — Le roi de la fosse sans fond — boss

Rencontre historique côtière en D : conserver Prédateur submergé, Récif brisé et Appel de l’abîme. Proposer chants directionnels avant bonds, harpons sur fenêtres exposées et refuges hauts contre les vagues ; aucun module sous-marin requis.

**Récompense :** Récompense historique conservée

## Progression et seconde visite

**Outil local :** Module de plongée avec réserve et balise de secours — obtention prévue en C.

- Ravine B–E
- Puits C–F
- Approches E/F–G


**Revisite :** Épaves secondaires et migrations différentes.

**États persistants :** Refuges activés mémorisés ; réserve épuisée déclenche un remorquage sûr vers le dernier sas, avec perte de butin non sécurisé.

## Décor et parallaxe

- L0 ciel de tempête ou lumière de surface.
- L1 silhouettes insulaires ou relief abyssal.
- L2 plateau et récifs lointains.
- L3 algues, bâtiments, bancs non hostiles.
- L4 supports, nage, sas et silhouettes contrastées.
- L5 frondes et bulles, transparence contextuelle.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| Terrain | Îles, récifs, fosse | Houle localisée | P0 |
| Supports | Pontons, amarres, sas | Pressurisation | P0 |
| Fond | Plateau, station, abysses | Caustiques sobres | P0 |
| Avant-plan | Algues, particules | Courant lisible | P1 |
| Interactions | Module, réserves, harpons | Recharge et ancrage | P0 |
| Faune | Poissons, gardiens, grappiers | Nage et fuite | P0 |
| Boss | Voilier, Custode, Léviathan | Attaques directionnelles | P0 |
| FX | Sonar, bulles, alarmes | Propagation et préavis | P0 |


## Ambiance sonore

**Ambiances :** Vent, profondeur filtrée, coques ; samples originaux.

**Musique :** Stems exploration, piste, combat, extraction avec pulsations graves.

**Réactivité :** Sonar et oxygène doublés visuellement ; fichiers facultatifs.

## Prompt de direction visuelle

Créer un décor 2D de profil sur Pelagos-M, où une station immergée rencontre une forêt d’algues. À gauche, montrer un sas pressurisé et une salle éclairée contenant une réserve d’air identifiable. Au centre, les fondations s’appuient sur un récif en gradins, avec amarres et couloirs de nage dégagés. À droite, la pente plonge vers une fosse aux reliefs distincts. Séparer lumière de surface, plateau lointain, récifs intermédiaires, station, terrain et algues d’avant-plan. Utiliser bleu pétrole, turquoise et éclairage ambre des refuges. Aucun personnage ni interface. Éviter le brouillard opaque ; réserver du contraste pour les menaces. La composition sert de référence artistique, avec géométrie et collisions établies indépendamment pour un niveau praticable.

## Critères de validation propres au monde

- Chaque trajet dispose d'un refuge avant épuisement normal.
- Secours testé depuis chaque salle immergée.
- Courants et pression n'enferment aucune sauvegarde.
- Contrat et trois phases historiques jouables sans module de plongée.
- Compagnons incapables de plonger attendent dans un refuge sûr.



---

# Xeno Prime — La Couronne engloutie — Xeno Biome

**Statut :** nouvelle conception. Xeno Prime et famille xeno absents des registres inspectés. Développe la demande antérieure de planète infestée ; conception originale, sans prétention de monde natal canonique.

Une infestation étendue a recouvert les paysages minéraux et les vestiges coloniaux de résine. Le Yautja chasse dans une région devenue ruche, au milieu des routes d'hôtes et des défenses d'une reine locale.

## Géographie et manière de chasser

Xeno Prime est un nom d'expédition, sans origine biologique canonique revendiquée. Une ancienne colonie occupe des plateaux karstiques parcourus de rivières ordinaires. La ruche colonise falaises, bâtiments et cavités ; elle ne remplace pas la géologie. Des poches de biosphère subsistent et entretiennent une chaîne alimentaire, tandis que les captures alimentent les zones d'hôtes. L'emprise planétaire reste un contexte narratif régionalisé.

Distinguer architecture porteuse et résine ajoutée, puis couper certains ancrages pour ouvrir des voies. Les vibrations, tirs et blessures attirent les patrouilles proches. Le silence ralentit l'alerte sans rendre invisible ; leurres, hauteurs minérales et issues préparées permettent gérer une chasse où plafond et parois constituent de vrais axes d'attaque.

**Palette de référence :** #11191D résine ; #40565B pierre humide ; #939786 os minéralisé ; #ACBB50 acide signalé.

## Les huit sous-régions

### A — Dalle d'atterrissage

**Milieu :** lisière sécurisable. La navette touche un plateau balayé par le vent. Des barrières dessinent un camp relié à un escalier et à un évent naturel. La résine envahit les bords sans masquer appuis et extraction.

**Repère :** Une antenne ployée surplombe le camp.

**Rencontre :** Une silhouette observe puis se retire.

**Secret :** Un capteur conserve le premier contact.

### B — Forêt pétrifiée

**Milieu :** approche verticale. Des troncs minéralisés soutiennent la résine entre leurs branches. Le joueur circule au sol, sur les bois fossiles et dans les creux latéraux. Les ponts organiques fragiles portent des marques visibles avant traversée.

**Repère :** Un arbre géant enferme une tour.

**Rencontre :** Un guerrier alterne plafond et tronc.

**Secret :** Une cavité abrite des traces de chasse.

### C — Enclos des hôtes

**Milieu :** colonie capturée. La station d’élevage relie enclos, réserves et infirmerie. Les captifs vivants doivent être repérés avant intervention. Toitures et coursives offrent des routes de secours au-dessus des couloirs surveillés et de leurs portes.

**Repère :** Un silo intact dépasse la résine.

**Rencontre :** Un synthétique protège les derniers civils.

**Secret :** Son atelier conserve un outil sectionneur.

### D — Karst des siphons

**Milieu :** souterrain minéral. Une rivière traverse des galeries calcaires. Banquettes, arches et puits aménagent plusieurs hauteurs sans nage obligatoire. Les carcasses acides contaminent quelques passages ; des contournements secs rejoignent les étages inférieurs de la ruche.

**Repère :** Une cascade claire traverse une voûte noire.

**Rencontre :** Le Guerrier du Siphon garde un goulet.

**Secret :** Une rive haute cache une balise intacte.

### E — Aqueduc de résine

**Milieu :** circulation de ruche. L’aqueduc porte une artère organique. Piliers et conduites constituent les supports ; les raccords de résine forment barrières et détours. Des alcôves permettent observer les convois avant de traverser les passerelles ou les intercepter.

**Repère :** Des arches traversent une vallée envahie.

**Rencontre :** Des drones escortent une capture vivante.

**Secret :** Un conduit sec rejoint une loge oubliée.

### F — Mausolée des tours

**Milieu :** cité haute. Les étages coloniaux émergent de la ruche. Intérieurs, escaliers et poutres expliquent les changements de niveau. Les façades exposent aux attaques murales ; les salles minérales offrent des positions défendables avec plusieurs entrées.

**Repère :** Un cadran brisé domine les tours.

**Rencontre :** Un Custode de quarantaine verrouille l'ascension.

**Secret :** Une archive décrit l'expansion de l'infestation.

### G — Chambres d'incubation

**Milieu :** nurserie. Des chambres occupent les anciens réservoirs, avec passerelles au-dessus des œufs. Les membranes ouvrables se distinguent des murs porteurs. Les sorties basses et hautes permettent rompre une poursuite ; les mouvements proches restent toujours lisibles.

**Repère :** Une citerne géante sert de voûte.

**Rencontre :** Des œufs réagissent à l'approche prolongée.

**Secret :** Une conduite mène à un observatoire discret.

### H — Couronne de la reine

**Milieu :** chambre royale. La résine englobe un échangeur. Trois terrasses reposent sur sa structure, reliées par escaliers et contreforts. Deux portes desservent la cour ; une issue latérale reste disponible lorsque la reine modifie son territoire.

**Repère :** La silhouette royale ferme l'axe central.

**Rencontre :** La Reine de la Couronne défend la chambre.

**Secret :** Un poste isolé révèle une voie d'extraction.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Sentier des fossiles | libre | Rocher stable |
| A ↔ D | Évent naturel en pente | libre | Banquette continue |
| B ↔ C | Ancienne route agricole | libre | Toitures basses |
| C ↔ D | Escalier du captage | libre | Escalier minéral |
| C ↔ E | Porte entoilée | sectionneur de résine — secteur C | Ouverture persistante |
| B ↔ F | Tours fossilisées | libre | Escaliers intérieurs |
| F ↔ E | Maintenance de l'aqueduc | libre | Échelle ancrée |
| F ↔ H | Contrefort royal | sectionneur de résine — secteur C | Brèche persistante |
| E ↔ H | Galerie ascendante | sectionneur de résine — secteur C | Escalier dégagé |
| E ↔ G | Conduite de capture | libre | Passerelle technique |
| D ↔ G | Drainage envahi | sectionneur de résine — secteur C | Drainage sec maintenu |
| G ↔ H | Puits des réserves | sectionneur de résine — secteur C | Monte-charge manuel |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Clinique scellée | Porte de C | Évacuer les survivants | Cour de C |
| Rive claire | Arche de D | Refuge temporaire | Banquette de D |
| Archives des tours | Escalier de F | Origine locale du désastre | Balcon de F |
| Observatoire des œufs | Conduite de G | Étudier les réactions | Passerelle de G |


## Écologie et adversaires

- Xénomorphes drones et guerriers : chasseurs de ruche, encerclent ; varier hauteur et sortie.
- Facehuggers : cycle reproducteur, surgissent d'œufs ; distance et observation.
- Brouteur des terrasses : hôte original survivant, fuit ; préserver ses corridors.
- Synthétiques coloniaux : maintiennent les refuges, évaluent les menaces ; désarmer leurs capteurs hostiles.


## Dangers et réponses

- Acide local : sifflement et éclaboussures ; distance, détour, attente lisible.
- Résine fragile : craquements ; tester les ancrages avant traversée.
- Alerte de ruche : appels directionnels ; rompre la vue puis changer d'accès.


## Quête principale — La Couronne engloutie

1. Cartographier les routes de capture entre B et C.
2. Récupérer le sectionneur et ouvrir l'évacuation des survivants.
3. Rejoindre H par les tours ou l'aqueduc après reconnaissance de la nurserie.
4. Affronter la reine locale puis extraire le trophée et les preuves de l'expansion.

**Conséquence :** Une zone est affaiblie ; tuer une reine ne purifie pas magiquement la planète.

## Chasses et activités secondaires

- Derniers hôtes : protéger les brouteurs ; corridor écologique préservé.
- Chasse sans profanation : restituer les trophées perdus ; honneur accru.
- Mandat interrompu : sauver un Enforcer ; dette personnelle, statut Bad Blood conservé.


## Rencontres majeures

### Guerrier du Siphon — mini-boss

Individu original, aucune nouvelle caste : queue levée avant bond ; contourner sur les banquettes, puis exploiter ses attaques murales. Son sang condamne temporairement des appuis annoncés.

**Récompense :** Drainage dégagé

### Custode de quarantaine — mini-boss

Synthétique original : annonce lumineuse avant tir ; couper deux angles depuis les bureaux, puis désactiver ses relais quand il change d'étage. Neutralisation possible sans destruction.

**Récompense :** Archives et passage

### Reine de la Couronne — boss

Reine locale originale : respiration et bras levés annoncent balayages ; utiliser les piliers, gérer l'arrivée visible de défenseurs, puis changer de terrasse lorsque la reine avance. Acide limité aux blessures et impacts.

**Récompense :** Trophée royal local

## Progression et seconde visite

**Outil local :** Sectionneur à câble pour ancrages de résine identifiés — obtention prévue en C.

- Porte C–E
- Contrefort F–H
- Drainage D–G


**Revisite :** Routes d'alerte et concentrations d'hôtes évolutives.

**États persistants :** Brèches critiques maintenues ; repousses uniquement secondaires et jamais sur l'unique sortie.

## Décor et parallaxe

- L0 ciel voilé, étoiles intermittentes.
- L1 massifs rocheux colonisés par nappes.
- L2 silhouettes de tours et réseaux de résine.
- L3 niches et conduites, mouvements secondaires discrets.
- L4 appuis minéraux, résine franchissable, menaces lisibles.
- L5 nervures latérales avec fondu de visibilité.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| Terrain | Karst, fossiles, résine | Écoulements localisés | P0 |
| Supports | Arches, tours, conduites | Ruptures ciblées | P0 |
| Fond | Vallée et cité envahies | Brume lente | P0 |
| Avant-plan | Nervures proches | Fondu contextuel | P1 |
| Interactions | Sectionneur, sas, captifs | Coupe et libération | P0 |
| Faune | Xénomorphes, hôtes, synthétiques | Sol, mur, plafond | P0 |
| Boss | Guerrier, Custode, reine | Télégraphes spécifiques | P0 |
| FX | Acide, alerte, éclats | Impact et dissipation | P0 |


## Ambiance sonore

**Ambiances :** Gouttes, craquements, appels ; samples originaux.

**Musique :** Stems exploration, piste, combat, extraction, tension organique discrète.

**Réactivité :** Alerte augmente par proximité ; indices visuels conservés sans fichiers audio.

## Prompt de direction visuelle

Créer un décor 2D de profil détaillé pour Xeno Prime, région minérale et coloniale envahie. Montrer un aqueduc traversant une gorge calcaire ; sa structure porteuse reste identifiable sous la résine noire nervurée. Prévoir une route sur les arches, une galerie intérieure et une berge basse, reliées par escaliers, conduites et fractures crédibles. Au loin, des tours englouties rejoignent une couronne royale monumentale. L’eau demeure de l’eau ; limiter l’acide à quelques impacts localisés. Séparer ciel, montagnes, cité, architecture proche, terrain et nervures d’avant-plan. Aucun personnage ni interface. Utiliser des reflets froids conservant la lecture du plafond et des voies d’attaque. Référence artistique pour un niveau à construire, sans nouvelle caste canonique inventée.

## Critères de validation propres au monde

- Appuis minéraux distinguables de la résine fragile.
- Attaques au plafond lisibles en déplacement.
- Sang acide ne bloque jamais l'unique sortie.
- Défenseurs plafonnés selon alerte, sans génération infinie aveugle.
- Captifs, hôtes et trophées déclenchent des conséquences distinctes.



---

# Vardos-III — La Ville des mille strates — City biome — mégacité cyberpunk

**Statut :** destination cartographiée à construire. Œcuménopole cartographiée sans contrat. Ville vivante et campagne à construire ; distincte des ruines d’Acheron-Sigma.

Une mégacité superpose canaux, quartiers, rails et tours. La chasse d’un courtier Bad Blood traverse une société vivante ; ses civils sont protégés par l’honneur.

## Géographie et manière de chasser

La ville suit un estuaire endigué : ports en aval, épuration en contrebas, quartiers sur les terrasses et tours sur fondations rocheuses. Les rails desservent logements et industrie ; adductions et réseaux électriques possèdent des parcours visibles. Pluie, déchets et chaleur ont des destinations cohérentes. Ces secteurs représentent un district étendu de cette œcuménopole, sans prétendre rendre chaque immeuble de la planète visitable.

Superposer filature dans les rues et infiltration par les infrastructures. Caméras et foules imposent horaires, angles morts et passages techniques. Le module local ouvre uniquement des accès de maintenance identifiés. Toute action produit des témoins possibles ; tuer un civil ou provoquer une catastrophe influence explicitement honneur et recherche du joueur.

**Palette de référence :** #17252D béton nocturne ; #A3596D néons magenta ; #51A9BA signalétique cyan ; #D8A25B habitat chaud.

## Les huit sous-régions

### A — Port des barges

**Milieu :** arrivée et extraction. Les quais bordent l’estuaire, reliés aux entrepôts par rampes et passerelles. Les grues déplacent le fret sur des axes annoncés. Le joueur rejoint la ville par contrôle ou desserte technique ; l’extraction reste fluviale.

**Repère :** Une grue rouge domine le bassin.

**Rencontre :** Dockers et gardes suivent leurs rotations.

**Secret :** Un manifeste révèle un transfert suspect.

### B — Rues de la basse-ville

**Milieu :** quartier habité. Les rues suivent le canal, avec commerces et logements superposés. Escaliers, balcons et cours composent les traversées verticales. Les civils circulent entre lieux utiles ; boutiques et services expliquent leur présence dans le quartier.

**Repère :** Un marché couvert chevauche le canal.

**Rencontre :** Une patrouille locale enquête sur une disparition.

**Secret :** Une arrière-cour mène à un contact.

### C — Usine des eaux

**Milieu :** services et atelier. Bassins, pompes et canaux traitent l’eau. Passerelles sèches et escaliers relient les niveaux. L’atelier fournit le module d’accès ; détourner une vanne ouvre un passage sans contaminer les quartiers qui vivent dans les étages supérieurs.

**Repère :** Trois bassins reflètent les lumières supérieures.

**Rencontre :** Une technicienne défend son réseau contre sabotage.

**Secret :** Une archive suit les coupures volontaires.

### D — Toits des terrasses

**Milieu :** ville haute populaire. Les immeubles portent jardins, citernes et antennes. Leurs escaliers rejoignent des passerelles. Les sauts restent limités par l’écartement des façades ; entre deux blocs, le joueur emprunte ponts, grues ou intérieurs aux sorties.

**Repère :** Un jardin suspendu domine le marché.

**Rencontre :** Des habitants protègent un passage collectif.

**Secret :** Une antenne reçoit les échanges du courtier.

### E — Nœud ferroviaire aérien

**Milieu :** transport. Les lignes se croisent dans une gare sur piles. Quais, escaliers et couloirs relient les strates. Les rames annoncées rythment les infiltrations ; une desserte permanente autorise le retour même lorsque les trains s’arrêtent.

**Repère :** Une verrière longe les voies suspendues.

**Rencontre :** Un convoi escorté transporte une caisse rituelle.

**Secret :** Un local technique cache une liste d'acheteurs.

### F — Tour des acquisitions

**Milieu :** intérieurs corporatistes. La tour assemble bureaux, entrepôts et salles de transaction. Les ascenseurs desservent des paliers doublés d’escaliers. Les façades praticables possèdent des supports ; couper une alimentation déplace la sécurité sans éteindre toute la ville.

**Repère :** Un atrium contient une collection sous verre.

**Rencontre :** Une unité synthétique contrôle les acquisitions.

**Secret :** Un bureau conserve les contrats de chasse.

### G — Sous-stations du rail

**Milieu :** réseau énergétique. Les sous-stations alimentent les transports par des galeries séparées des conduites d’eau. Rampes et escaliers remontent vers gare et tour. Les transformateurs imposent des distances signalées ; leurs protections isolent uniquement les branches dangereuses.

**Repère :** Un puits lumineux révèle les voies au-dessus.

**Rencontre :** Un marcheur de sécurité protège un relais clandestin.

**Secret :** Une ligne indépendante alimente le repaire.

### H — Arcologie du courtier

**Milieu :** objectif supérieur. L’annexe relie tour et toits. Serre, hangar et salle des trophées structurent l’arène. Les civils disposent d’une évacuation séparée ; les terrasses donnent deux approches, puis une sortie technique pour revenir aux quartiers.

**Repère :** Une serre lumineuse coiffe la ville.

**Rencontre :** Va'keth négocie avec des acheteurs armés.

**Secret :** Un coffre identifie ses fournisseurs clandestins.

## Passages, boucles et retours

Chaque liaison est planifiée dans les deux sens. Une barrière est activée dans le secteur indiqué ; cet événement reste à implémenter.

| Liaison | Passage | Condition / lieu | Retour prévu |
| --- | --- | --- | --- |
| A ↔ B | Rue des docks | libre | Quai piéton |
| A ↔ E | Desserte logistique | libre | Escalier permanent |
| B ↔ C | Escalier des services | libre | Galerie sèche |
| B ↔ D | Cages d'escalier publiques | libre | Terrasses reliées |
| D ↔ E | Passerelle des jardins | libre | Pont fixe |
| E ↔ F | Couloir de livraison | module de maintenance — secteur C | Porte déverrouillée |
| C ↔ G | Galerie technique sèche | libre | Rampe éclairée |
| G ↔ F | Ascenseur technique | module de maintenance — secteur C | Escalier de secours |
| D ↔ H | Accès technique des toits | module de maintenance — secteur C | Passerelle ouverte |
| F ↔ H | Annexe supérieure | libre | Escalier intérieur |
| E ↔ G | Escalier des sous-stations | libre | Paliers abrités |
| C ↔ E | Puits des pompes | module de maintenance — secteur C | Échelle et vanne stable |


## Sous-niveaux accessibles

| Lieu | Entrée physique | Fonction | Sortie / raccord |
| --- | --- | --- | --- |
| Clinique du canal | Porte de B | Victimes et renseignement | Cour arrière de B |
| Atelier des pompes | Coursive de C | Module local | Bassin sec de C |
| Archive douanière | Bureau de A | Trafic des trophées | Quai de A |
| Collection interdite | Vitrine technique de F | Preuves et restitution | Atrium de F |


## Écologie et adversaires

- Civils humains : habitants protégés par l'honneur, fuient ; ouvrir des sorties.
- Police locale : protège les quartiers, intervient selon témoins ; décrocher ou désarmer.
- Synthétiques corporatistes : sécurisent les biens, quadrillent ; exploiter leurs trajets.
- Drones municipaux : maintenance et surveillance, scannent ; contourner leurs faisceaux.


## Dangers et réponses

- Train : annonce, feux et souffle ; attendre derrière la limite.
- Électricité : arc visible et signalisation ; isoler la branche concernée.
- Panique : cris et foule regroupée ; dégager l'évacuation avant combat.


## Quête principale — Le contrat sans visage

1. Relier le manifeste du port aux disparitions de B.
2. Aider l'usine des eaux puis obtenir le module de maintenance.
3. Recueillir dans F les preuves du trafic de trophées.
4. Évacuer H, confronter Va'keth et rejoindre les quais avec les preuves.

**Conséquence :** Courtier neutralisé ; activité urbaine préservée, conséquences sociales persistantes.

## Chasses et activités secondaires

- Eau claire : empêcher le sabotage ; accès communautaires.
- Trophées sans nom : restituer les prises ; honneur et informations.
- Deux juridictions : police urbaine selon délits locaux, Enforcers selon statut Bad Blood galactique ; poursuites distinctes.


## Rencontres majeures

### Marcheur de sous-station — mini-boss

Drone original : pieds lumineux avant charge ; contourner les transformateurs, puis isoler son alimentation auxiliaire lors du déploiement des stabilisateurs. Préserver le circuit des quartiers.

**Récompense :** Relais clandestin coupé

### Conservateur synthétique — mini-boss

Viseur annoncé avant rafale ; traverser bureaux et atrium pour couper ses angles. Seconde phase mobile sur les passerelles ; déclencher les cloisons pour l'immobiliser.

**Récompense :** Collection accessible

### Va'keth, courtier de chasse — boss

Bad Blood original : laser avant tir, leurres différenciables par comportement, puis duel rapproché entre serre et hangar. Fermer ses lignes de tir et intercepter sa fuite ; évacuation civile préalable nécessaire.

**Récompense :** Jugement et preuves

## Progression et seconde visite

**Outil local :** Module d'accès de maintenance à permissions locales — obtention prévue en C.

- Livraisons E–F
- Ascenseur G–F
- Toits D–H


**Revisite :** Contacts, trafic et horaires changent selon les conséquences.

**États persistants :** Accès ouverts et services préservés mémorisés ; police locale et Enforcers suivent des états séparés.

## Décor et parallaxe

- L0 ciel pluvieux et trafic orbital lointain.
- L1 tours et cheminées de l'estuaire.
- L2 rails, ponts et ensembles résidentiels.
- L3 façades, fenêtres et commerces habités.
- L4 rues, intérieurs, appuis et civils lisibles.
- L5 câbles et enseignes transparents devant l'action.


## Lots de production des assets

| Famille | Contenu à produire | Animations / états | Priorité |
| --- | --- | --- | --- |
| Terrain | Quais, rues, coursives | Ruissellement | P0 |
| Supports | Tours, rails, escaliers | Ascenseurs et rames | P0 |
| Fond | Estuaire et skyline | Circulation distante | P0 |
| Avant-plan | Câbles et enseignes | Pluie et fondu | P1 |
| Interactions | Portes, module, services | États accessibles | P0 |
| Faune | Civils, police, synthétiques | Travail, fuite, reddition | P0 |
| Boss | Marcheur, Conservateur, Va'keth | Phases et capture | P0 |
| FX | Scans, pluie, arcs | Alertes directionnelles | P0 |


## Ambiance sonore

**Ambiances :** Transports, pluie, ateliers, conversations originales.

**Musique :** Stems exploration, piste, combat, extraction, électronique industrielle.

**Réactivité :** Sirènes selon juridiction, annonces locales ; fichiers absents tolérés.

## Prompt de direction visuelle

Créer un décor détaillé de jeu 2D de profil pour Vardos-III, mégacité cyberpunk habitée. Montrer un quartier sur canal : marché au rez-de-chaussée, appartements aux étages, citernes sur les toits et gare aérienne sur piles. Relier les parcours par escaliers, passerelles et intérieurs traversants ; chaque support possède une fonction. Expliquer visuellement où passent eau, énergie et habitants. Au loin, une tour corporatiste domine des logements modestes. Utiliser béton bleu sombre, lumières domestiques ambre et néons cyan ou magenta contenus. Séparer skyline, infrastructures, façades arrière, terrain et câbles proches. Aucun personnage ni interface. Préserver de grandes zones lisibles pour la filature et la chasse. Cette direction artistique accompagne un découpage des salles et des collisions construit séparément.

## Critères de validation propres au monde

- Chaque quartier possède services et accès cohérents.
- Deux approches permettent atteindre H sans toucher un civil.
- Ascenseurs arrêtés disposent d'un retour permanent.
- Police locale et Enforcers peuvent réagir indépendamment.
- Coupure locale ne détruit pas implicitement les services vitaux.



---

# Audit borné des planètes et biomes — 16 septembre 2026

**Source inspectée : branche `main`, commit [abd0fda5b4540bf315e7a72303d69fdcabb5f297](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/abd0fda5b4540bf315e7a72303d69fdcabb5f297), daté du 13 septembre 2026 à 00:52:21 UTC.** Message : « feat: deliver V35 modular arenas and expanded hunter animation lab ». Audit en lecture seule du dépôt ; aucune modification, publication ou recette du site live.

L’arbre Git complet (5 878 entrées, `truncated:false`) a été obtenu. Les registres centraux des missions, biomes, planètes et géométries, leurs branchements dans HuntCanvas et plusieurs documents ont été lus. Le moteur de recherche de code GitHub a renvoyé une erreur interne pour cinq recherches ; les conclusions d’absence ci-dessous restent donc bornées aux registres inspectés, pas à toutes les archives ou conversations.

## Résultat utile pour éviter les doublons

Le registre galactique contient **24 entrées de type planète, dont 8 liées à un contrat de campagne**. Une planète cartographiée avec `missionPlanetName:null` est explicitement définie comme inspectable sans contrat complet. `status:surveyed` ne signifie pas qu’un terrain de chasse existe. Sources : [galaxyRegistry.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/galaxyRegistry.ts), [data.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/data.ts), [types.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/types.ts).

| Demande | Correspondance déjà trouvée | État effectivement établi | Recommandation de conception |
|---|---|---|---|
| Forest, premier libellé générique | Oseris-IV (`planet-oseris-iv`) est une jungle ; Mycora-Nox (`planet-mycora-nox`) est une forêt crépusculaire | Oseris possède un contrat/terrain ; Mycora-Nox est seulement cartographiée | Choisir une identité propre à la forêt générique et annoncer l’interprétation, car les liens OneNote ne fournissent pas leur contenu |
| Desert | Serekh-9, `planet-serekh-9`, mission `desert-sandmaw` | Contrat et géométrie de chasse liés, biome `desert`, désert de verre | Développer Serekh-9 au lieu de recréer son nom et son contrat |
| Desert arid | Ferrum-6, `planet-ferrum-6`, désert ferrique ; Carcer-7, `planet-carcer-7`, monde-prison rocheux | Toutes deux `surveyed` et sans mission liée ; Ferrum utilise actuellement la famille technique `volcano` | Ferrum-6 est un candidat cohérent pour une refonte désert rocheux hyperaride ; nouveau terrain à produire |
| Tundra | Nivalis-C, `planet-nivalis-c`, toundra saline | `surveyed`, `missionPlanetName:null`, famille technique `ice` | Reprendre cette planète pour une vraie toundra, distincte de la glace permanente |
| Glace | Nivalis-K, `planet-nivalis-k`, mission `ice-cryostalker` | Contrat et géométrie de chasse liés, biome `ice` | Étendre la planète existante |
| Savane | Oseris-II, `planet-oseris-ii`, savane de fougères ; Serekh-Prime, `planet-serekh-prime`, savane ocre ; Kaail-Prime, `planet-kaail-prime`, savane cyclopéenne | Trois planètes cartographiées, sans mission liée | Choisir une principale (Kaail-Prime donne une identité alien forte) ; éviter trois nouvelles planètes synonymes |
| Forest europe | Aucune correspondance explicitement européenne dans les registres lus | Pas de contrat/biome dédié dans les huit types courants | Nouveau monde/identité possible ; ne pas dire que tout document antérieur a été exclu |
| Forest tropical | Oseris-IV, jungle équatoriale ; Naraka-Theta, `planet-naraka-theta`, mangrove nocturne | Oseris jouable structurellement ; Naraka-Theta cartographiée seulement | Oseris est la correspondance existante la plus directe ; mangrove peut devenir sous-région ou monde distinct |
| Forest US | Aucune correspondance explicitement nord-américaine dans les registres lus | Pas de contrat/biome dédié dans les huit types courants | Nouveau monde inspiré des séquoias/conifères, sans le confondre avec forêt tempérée européenne |
| Forest, deuxième libellé non précisé | Mycora-Nox et Umbra-Terminus (`planet-umbra-terminus`, jungle crépusculaire) sont déjà nommées | Cartographie seulement, famille technique `fungal` | Déclarer une hypothèse artistique pour le doublon ; Mycora-Nox permet de réemployer un nom existant |
| Mountain | Aucun monde de montagne explicitement nommé dans les 24 planètes ; régions Homeworld « Chaîne des Orages » et « Couronne Froide » décrites | Ces deux régions Homeworld sont `not-playable` | Nouveau monde montagneux possible ; les promesses Homeworld ne valent pas planète livrée |
| Lava | Cinder-12, `planet-cinder-12`, mission `volcano-bad-blood` | Contrat et terrain volcanique liés | Étendre Cinder-12 |
| Ocean | Pelagos-M, `planet-pelagos-m`, mission `ocean-leviathan` ; Thalassa-8 (`planet-thalassa-8`) et Aeris (`planet-aeris`) cartographiées | Pelagos possède un contrat/terrain ; les deux autres n’ont pas de mission liée | Étendre Pelagos-M en priorité ; ne pas présenter une exploration sous-marine complète comme vérifiée |
| Xeno Biome | Aucune entrée Xeno Prime, aucun type `xeno` dans les registres de planètes, biomes ou missions inspectés | Le Homeworld décrit une « Réserve Interdite » avec éventuels xénomorphes, mais elle est `not-playable` | Développer le brief Xeno Prime antérieur comme monde distinct ; ne pas confondre xénomorphes et forêt fongique Mycora |
| City biome / mégacité cyberpunk | Vardos-III, `planet-vardos-iii`, « Œcuménopole industrielle » ; Acheron-Sigma est une cité planétaire verticale sous vide | Vardos cartographiée sans mission ; Acheron a une chasse de ruines, pas une mégacité cyberpunk vivante démontrée | Transformer Vardos-III en planète urbaine jouable ; garder Acheron comme monde ruiné distinct |

## Ce qui est réellement relié au jeu

Les huit missions et leurs mondes sont enregistrés ensemble dans [WORLD_BLUEPRINTS_BY_MISSION](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/systems/worldBlueprints.ts). [HuntCanvas.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/HuntCanvas.tsx) construit l’état avec `applyExplorationWorld(worldBlueprintFor(mission.id), exploration)` : les données de géométrie ne sont donc pas uniquement un catalogue décoratif.

| Planète | Mission | Famille de biome |
|---|---|---|
| Oseris-IV | `jungle-vey` | `jungle` |
| Nivalis-K | `ice-cryostalker` | `ice` |
| Cinder-12 | `volcano-bad-blood` | `volcano` |
| Naraka-Delta | `swamp-hydra` | `swamp` |
| Serekh-9 | `desert-sandmaw` | `desert` |
| Pelagos-M | `ocean-leviathan` | `ocean` |
| Mycora-V | `fungal-hivemind` | `fungal` |
| Acheron-Sigma | `ruins-ancient-guardian` | `ruins` |

Les huit mondes ont une largeur de base de **8 400 unités de jeu** (`WORLD_SCREEN_WORLD_WIDTH`) et six segments visuels chacun dans [worldScreens.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/worldScreens.ts). Ne pas convertir cette largeur en kilomètres ou durée sans calibration.

Les cinq dernières missions sont générées par `expansionMission` dans data.ts : objectifs scan ×3, hunt ×6, recover ×2, boss ×1, extract ×1, avec leurs contenus et boss propres. Leur terrain réemploie trois bases via `expansionWorldBase` : marais et fongique depuis jungle ; désert et ruines depuis volcan ; océan depuis glace. Des features propres sont ensuite ajoutées par `buildPlayableWorld`. C’est donc un socle jouable différencié partiellement, pas cinq mondes géographiquement entièrement uniques.

Les six régions facultatives volcan/marais/désert/océan/fongique/ruines ont chacune une branche montée-module-porte-coffre-retour, danger et raccourci persistants, dans [expansionExplorationRegions.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/systems/expansionExplorationRegions.ts). L’[audit V25](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/docs/audit-level-design-v25.md) reconnaît cette répétition structurelle et indique que les huit chasses ne constituent pas encore un monde interconnecté avec plusieurs longues boucles. Les tests et résultats cités par cette note sont historiques ; ils n’ont pas été relancés pendant cet audit.

Oseris a ensuite reçu une extension plus récente : [oserisLevelDesign.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/systems/oserisLevelDesign.ts) contient **12 salles déclarées, 14 connexions, 14 plateformes verticales supplémentaires**, trois lianes et deux plafonds de caverne solides ; bornes verticales y = −800 à 720. La constante de synthèse porte `status:"p0-playable-foundation"`, `productionTargetRooms:48`, `productionTargetSubregions:8`. **48 salles et 8 sous-régions sont une cible, pas un contenu livré par ce fichier.**

## Homeworld : ne pas compter ses promesses comme de nouvelles planètes

[homeworld.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/systems/homeworld.ts) décrit dix régions. Seules `ash-marches` (Marches de Cendre) et `glass-desert` (Désert de Verre) portent `playable-introduction`. Les huit autres sont explicitement `not-playable` : Jungle des Piliers, Marais Luminescents, Chaîne des Orages, Côte des Léviathans, Grottes Thermiques, Couronne Froide, Ruines de la Première Cité, Réserve Interdite.

Le Désert de Verre Homeworld est un niveau séparé de **3 600 × 1 120** avec fouisseur sensible aux vibrations, choix de passage, leurres, décision sur balise et rapport persistant : [glassDesert.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/systems/glassDesert.ts), [note V30](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/docs/glass-desert-v30.md). Son nom thématique recoupe Serekh-9, mais ce n’est pas la même entrée de planète ni la même mission. La note V30 explique les limites de sa recette et ne certifie pas à elle seule l’intégration live.

## Portée et réserves de méthode

- Vérifié : contenu source au commit figé, noms, IDs, types, géométries centrales et branchement principal.
- Non réalisé : navigation du site live, partie complète, test clavier/manette, validation des fichiers OneNote, inspection de toutes les images et de toutes les archives.
- Les libellés OneNote « Forest » sont ambigus ; les noms seuls ne révèlent pas leurs références visuelles.
- Ne pas annoncer que les quinze demandes sont déjà réalisées : plusieurs sont uniquement des destinations galactiques, et certains types spécialisés ne sont pas présents dans les huit familles techniques.
- Pour la production suivante, conserver les IDs existants lorsque la planète correspond ; ajouter les nouvelles familles avec migrations/compatibilité puis concevoir des graphes de sous-zones réellement distincts.

## Complément de continuité : boss et forêts déjà définis

Les noms ci-dessous sont dans [data.ts au commit inspecté](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/data.ts). Ils sont des boss existants du projet. Les nouveaux boss proposés par la conception doivent être identifiés comme ajouts, sans effacer implicitement ces cibles ni changer les IDs.

| Planète / mission | Nom exact du boss | Titre exact | Actions / phases déjà nommées |
|---|---|---|---|
| Oseris-IV / jungle-vey | Commandante Vey | La proie qui voit l'invisible | Rafale disciplinée ; Fusée révélatrice ; Contre rapproché. Phases : Contre-chasse ; Dernier carré ; Guerrière acculée. |
| Nivalis-K / ice-cryostalker | Cryostalker Alpha | La faim sous la banquise | Charge blindée ; Balayage de griffes ; Éruption sous-glaciaire. Phases : Carapace intacte ; Appel de la meute ; Prédateur blessé. |
| Cinder-12 / volcano-bad-blood | Le Bad Blood | Paria aux trophées volés | Smart Disc volé ; Tir plasma ; Combistick du Paria ; Surcharge du sanctuaire. Phases : Chasseur de chasseurs ; Duel du sanctuaire ; Effacement. |
| Serekh-9 / desert-sandmaw | Matriarche Sandmaw | La mâchoire sous le verre | Percée de silice ; Cisaille mandibulaire ; Onde de dune. Phases : Écoute profonde ; Canyon vitrifié ; Tempête de silice. |
| Pelagos-M / ocean-leviathan | Léviathan abyssal | Le roi de la fosse sans fond | Bond de l'abîme ; Faux dorsale ; Détonation sonar. Phases : Prédateur submergé ; Récif brisé ; Appel de l'abîme. |

Mycora-Nox possède une identité déjà définie : « Forêt crépusculaire », arbres parasités communiquant par éclairs bioluminescents, prédateurs symbiotiques non catalogués, réseau lumineux répondant aux sondes, hallucinations sporales.

Umbra-Terminus possède une autre identité : « Jungle crépusculaire », bande habitable mobile entre désert brûlé et calotte plongée dans la nuit, prédateurs thermiques sur la ligne du jour, chasses coordonnées à chaque pulsation, contrastes thermiques extrêmes.

Ces deux mondes ont actuellement la famille technique `fungal`, `status:surveyed` et `missionPlanetName:null`. Source : [galaxyRegistry.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abd0fda5b4540bf315e7a72303d69fdcabb5f297/app/game/galaxyRegistry.ts).



---

# Prompt de production — Planètes et biomes de Yautja : The Long Hunt

Développe les mondes décrits dans le dossier YAUTJA_ATLAS_PLANETES_V1.md et ses données éditoriales YAUTJA_PLANETES_DESIGN_V1.json. Le périmètre couvre quatorze mondes principaux, plus Umbra-Terminus comme interprétation facultative du second libellé Forest. Ne traite pas le JSON comme un WorldBlueprint chargeable : écris un adaptateur ou des données de runtime adaptés aux types réels du dépôt.

## 1. Établir l'état de départ

Lis les instructions du dépôt, identifie la branche et le commit actuels, puis compare aux sources auditées abd0fda5b4540bf315e7a72303d69fdcabb5f297. Conserve toute évolution plus récente. Les fichiers historiques utiles sont app/game/galaxyRegistry.ts, app/game/data.ts, app/game/types.ts, app/game/HuntCanvas.tsx et app/game/systems/worldBlueprints.ts. Oseris a aussi app/game/systems/oserisLevelDesign.ts. Vérifie les chemins actuels au lieu de supposer qu'ils n'ont pas changé.

Le registre ancien a 24 planètes dont huit reliées à un contrat. Oseris-IV, Nivalis-K, Cinder-12, Serekh-9 et Pelagos-M possèdent un socle de mission. Ferrum-6, Nivalis-C, Kaail-Prime, Mycora-Nox, Umbra-Terminus et Vardos-III sont des identités déjà cartographiées. Eryndor-V, Sequoia-IX, Khar-Sul et Xeno Prime sont de nouvelles propositions de cet atlas. N'ajoute pas une deuxième version d'une même planète pour contourner le travail sur son existant.

Fais une matrice entre le dossier, les systèmes actuels et les comportements observés. Marque chaque élément : déjà opérationnel, à étendre, nouveau, ou non confirmé. Les détails des pages OneNote n'ont pas été lus ; ne leur attribue aucun contenu imaginaire.

## 2. Construire la navigation réelle

Pour chaque monde, transforme ses huit secteurs et ses connexions en salles avec bounds, collision, entrées, sorties, danger, repères et points de reprise. Les positions pos des fiches sont topologiques ; elles ne doivent pas être copiées comme coordonnées physiques.

Produis d'abord le découpage complet en graybox : carte macro, enveloppes de saut/grimpe, cours d'eau, relief, échelles des supports et intérieurs. Détaille chaque salle dans un registre avec ID stable, rôle, voisins, dimensions mesurées, difficulté, mécanisme, état persistant et asset de référence. La cible de 40 à 60 salles par planète est à ajuster à la qualité du parcours ; ce n'est pas une obligation de remplissage.

Implémente les passages par de véritables portes, grottes, puits, ponts, canopées, rails, sas ou transitions d'eau. Enregistre les deux points de passage. Conserve des boucles, des approches différentes de l'objectif majeur et un retour après les événements. Ne copie pas le même terrain sous quinze palettes.

Les barrières nommées dans les données doivent dépendre d'événements explicites. unlockAt désigne le secteur d'obtention ou d'activation prévu ; le simple fait de le visiter ne doit pas ouvrir automatiquement tous ses mécanismes. Ajoute les vérifications de dépendance, de retour et de sauvegarde pertinentes.

## 3. Respecter les missions et enrichir les rencontres

Préserve les contrats jungle-vey, ice-cryostalker, volcano-bad-blood, desert-sandmaw et ocean-leviathan, leurs boss et leurs récompenses. Préserve aussi swamp-hydra, fungal-hivemind et ruins-ancient-guardian : cet atlas ne demande pas leur remplacement. Conserve les prérequis, capacités, récompenses et liens de campagne des huit contrats ; l'accès existant de Serekh via le marais et la suite Pelagos–Mycora–Acheron ne doivent pas disparaître. Commandante Vey garde son insigne ; Le Bad Blood garde son masque lorsque ces objets correspondent encore aux données de départ. Utilise des IDs distincts pour les chasses additionnelles proposées.

Pelagos conserve sa chasse côtière. Son réseau sous-marin est une extension de gameplay nécessitant locomotion, respiration, pression, caméra, interactions, combat et secours vérifiés. La disponibilité d'une spritesheet de nage ne prouve pas que ces systèmes existent. Si un système manque, réalise-le et teste-le avant de rendre son passage obligatoire.

Donne à chaque ennemi ses sens, son territoire, ses états et ses réactions aux outils. Fais circuler les informations par des moyens visibles ou interceptables. Chaque scan doit modifier une décision de chasse. Chaque boss applique les télégraphes, fenêtres de riposte et changements de terrain prévus ; les descriptions seules ne constituent pas un comportement.

## 4. Produire les ressources et la parallaxe

Utilise les matrices d'assets et les prompts comme cahier artistique. Crée les éléments séparés, raccordables lorsque requis, avec pivots et collisions indépendantes. Valide une scène de contrôle à l'échelle réelle avant de décliner un kit complet. Les couches de parallaxe conservent leur origine globale et les supports jouables restent exactement attachés au monde.

Respecte le catalogue Expédition V35 révision 1.1 : corps entier, équipements personnalisables indépendants, suivi des poses, occultation, événements synchronisés, asymétries contrôlées. Ajoute les animations manquantes réellement requises ; ne recrée pas les animations existantes sous de nouveaux noms. Les effets d'armes, les hitboxes, les prélèvements et les transferts d'objets se synchronisent à la simulation.

Crée les ambiances et musiques originales. Applique le système audio facultatif par manifeste : témoin = ressource manquante ; fichier compatible = ressource prioritaire ; absence = événement silencieux fonctionnel. Aucune dépendance réseau ni erreur audio ne doit bloquer une mission.

## 5. Raccorder la campagne

Conserve le hub vaisseau et Homeworld. Ajoute les nouveaux contrats dans la navigation existante avec rang, prérequis, briefing, insertion, objectif, progression, extraction et débriefing. Les équipements nécessaires à une route obligatoire sont obtenables localement ou explicitement fournis avant le départ. Évite les dépendances circulaires entre planètes.

Ne place aucun compagnon à bord avant recrutement et affectation active. Les décors de son compartiment suivent le même état. Les héros connus ne sont pas des récompenses automatiques de cette extension. Les véhicules et montures ne deviennent accessibles qu'après obtention et sur des routes adaptées.

Dans Vardos, distingue circulation civile, sécurité locale et Enforcers yautja. Les conséquences d'honneur doivent suivre des événements attribuables. Les tentatives d'arrestation et la fuite doivent fonctionner avec le relief et les sorties, pas seulement avec une fenêtre de texte.

## 6. Valider et livrer

Exécute les contrôles requis par le dépôt, puis les parcours pertinents de la recette commune et de chaque fiche. Vérifie sauvegardes anciennes/nouvelles, reprises dans les intérieurs, récompenses uniques, raccourcis persistants, absence d'assets optionnels, fréquences d'affichage variables et contrôles clavier/manette.

Fourni un rapport distinguant fonctionnalités jouables vérifiées, contenus encore provisoires et contenus restant à faire. Inclus des captures réelles des secteurs construits et les résultats des parcours. Ne présente pas des images générées, des cartes de conception ou un registre comme la preuve d'un niveau fini. Mesure performances et durée de traversée sur un build précis.

Travaille dans une branche isolée. Une livraison peut être divisée en lots cohérents pour maintenir le jeu utilisable, en conservant la portée finale du dossier. Ne publie pas une affirmation « quinze planètes terminées » tant que chacune n'a pas été construite, parcourue et vérifiée. Conserve les modifications et livrables nécessaires à la revue selon l'environnement du projet.
