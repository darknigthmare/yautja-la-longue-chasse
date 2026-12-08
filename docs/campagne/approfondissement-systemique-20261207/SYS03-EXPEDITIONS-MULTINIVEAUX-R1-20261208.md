# SYS-03 R1 — Expéditions planétaires, routes et profondeurs

**8 décembre 2026 — CONÇU ; extension documentaire non implémentée.** Base du code inspecté : `main`, commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. Cette annexe approfondit [SYS-03](03-exploration-planetaire-expedition.md). Ses missions, paramètres et équipements de terrain sont des créations originales de gameplay ; ils ne constituent pas des faits canoniques de la franchise. Les douze [scénarios de recette associés](SYS03-SCENARIOS-R1-20261208.json) sont définis mais **non exécutés**.

## 1. Expérience recherchée et limites du lot

Le chasseur prépare un trajet dont il connaît imparfaitement les obstacles, atteint un territoire par une entrée réelle, observe sa proie, exploite le relief et revient avec ce qu'il a effectivement transporté. Une découverte change sa connaissance du monde ; elle ne lui donne ni la propriété du lieu ni le trophée d'une créature qu'il n'a pas vaincue. La géographie sert la chasse : gagner un point haut pour lire une piste, se glisser sous une strate pour approcher une proie, choisir de poursuivre avant une crue ou de préparer le retour.

R1 développe les liaisons entre surface et profondeur, le choix des routes, les camps temporaires, l'incertitude cartographique et les obstacles environnementaux persistants. L'entrée orbitale, les secours spatiaux et le pilotage restent à [SYS-02](02-voyage-spatial-depart-retour-secours.md). Le recrutement, la propriété, le lien des montures, les blessures et les réparations restent à leurs propriétaires existants. La récupération de carcasses et le remorquage ne sont pas redéfinis ici. Les transferts vers SYS-05, SYS-06 et SYS-13 sont des demandes fondées sur des faits, jamais une occupation, une condamnation ou une migration accordée par la carte.

Cette livraison ne crée aucune carte, animation ou quête jouable. Quatre parcours de référence servent à produire et éprouver les règles ; ils ne remplacent pas le programme de quêtes régionales de la bible.

## 2. Socle vérifié et manque précis à combler

| Source examinée | Contrat présent dans le code | Complément R1 à réaliser |
| --- | --- | --- |
| [homeworldRegionHuntV1.ts](../../../app/game/systems/homeworldRegionHuntV1.ts), `createHomeworldRegionHuntV1` | Niveau déterministe par région et graine ; corniches, crevasses, tunnels, faune régionale, sortie au seuil. `wantsPrimitive` reste une indication ignorée par le générateur. | Graphe de sites avec entrées appariées, camps et état des routes. Un tunnel sous un plafond n'atteste pas encore une grotte instanciée sur trois cartes. |
| [homeworldRegionHuntLedgerV1.ts](../../../app/game/systems/homeworldRegionHuntLedgerV1.ts), `chooseHomeworldRegionTrailR5A` | Réemploi de la graine après une sortie inachevée sans trophée historique ; meilleur résultat conservé. | Version du générateur, empreinte du terrain et modifications d'accès. Ne pas étendre silencieusement le petit registre des résultats à tous les objets du monde. |
| [homeworldRegionConnectionsV72.ts](../../../app/game/systems/homeworldRegionConnectionsV72.ts), `homeworldConnectionThresholdV72`, `homeworldConnectionArrivalV72` | Seuil, arrivée, largeur libre et chemin des accès existants de la cité aux régions. | Une liaison latérale entre régions doit être construite et vérifiée ; deux régions voisines dans un menu n'ont pas automatiquement une route directe. |
| [homeworldRegionsV68.ts](../../../app/game/systems/homeworldRegionsV68.ts), `canEnterHomeworldRegionV68`, `stepHomeworldRegionV68` | Accès, passage/village/intérieur, aller/retour, dangers cycliques et contrôle de transitions. | Préserver ces activités ; les nouvelles expéditions de chasse ne remplacent pas leurs événements de village non armés. |
| [explorationMap.ts](../../../app/game/systems/explorationMap.ts), `discoverWorldScreen`, `explorationMapSnapshot` | Découverte liée à la position réelle ; noms des secteurs non découverts non divulgués. | Séparer rumeur, silhouette topographique, observation et passage réellement parcouru. |
| [huntCustomLevelV1.ts](../../../app/game/systems/huntCustomLevelV1.ts), `validateHuntCustomLevelV1` | Contrat des niveaux hébergés, largeur d'écran 1280, sol à 624, `minY` limité à −1440 ; corps de référence d'insertion 72 × 116 unités. | Instancier les profondeurs séparément ; ne pas dépasser les bornes actuelles ni faire passer ces unités pour des mètres. |
| [worldBlueprints.ts](../../../app/game/systems/worldBlueprints.ts), `WorldPlatform`, `WorldClimbable`, `WorldHazard` | Solides, surfaces, cordes/échelles, dangers typés et cycles en secondes. | Une crue qui ferme réellement une route requiert encore une mutation de géométrie et une recette ; l'étiquette `flash-flood` seule ne la prouve pas. |
| [homeworldHuntMountV1.ts](../../../app/game/systems/homeworldHuntMountV1.ts), `homeworldHuntEligibleMountsV1` | Monture recrutée, licence, BOND, état et zone de monte vérifiés ; descente forcée dans plusieurs situations. | Stationnement persistant aux vrais seuils et vérification du trajet complet de retour, sans nouvel animal de secours gratuit. |
| [clanWarPlanetTraverseV154.ts](../../../app/game/systems/clanWarPlanetTraverseV154.ts), `buildPlanetTraversalGridV154` | Exercice cartographique sur des pixels planétaires pouvant couvrir des kilomètres ; contraintes de pente par unité et eau bloquante. | Cartographie stratégique informative. Elle ne sert pas de collision locale ni de preuve qu'un véhicule peut franchir un petit pont. |
| [activeHuntSave.ts](../../../app/game/systems/activeHuntSave.ts), `checkActiveHuntCompatibility`, `writeActiveHuntSave` ; [save.ts](../../../app/game/save.ts) | Propriétaire de campagne, mission, tentative, version, séquence et reprise bornée. | Adapter la reprise des nouvelles instances à ces propriétaires, puis prouver le raccord au règlement final. |

L'exemple historique [homeworldExpedition.ts](../../../app/game/systems/homeworldExpedition.ts) possède déjà un relais, un raccourci et une preuve d'expédition. Son soin complet au relais appartient à cette séquence particulière : R1 ne le généralise pas en guérison gratuite à chaque camp. Le [dossier R5A](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md) précise lui-même qu'une graine conservée ne sauvegarde pas les blessures de la proie. Cet audit de sources ne vaut pas une recette navigateur.

## 3. Géographie jouable et choix de trajet

Chaque liaison proposée référence une scène d'origine, un seuil, une scène d'arrivée, son seuil associé, le sens autorisé, les modes admis, l'enveloppe libre et les conditions du moment. Le repère d'arrivée conserve une orientation et un support praticable ; cliquer sur un lieu distant ne déclenche pas la transition. Les décors peuvent suggérer d'autres espaces, mais seules les ouvertures inscrites dans le graphe ont un passage.

| Type de passage | Contrôle obligatoire | Décision du joueur |
| --- | --- | --- |
| Sentier à pied | Largeur du corps équipé, hauteur, appui, capacité actuelle de saut/escalade | Passer léger, déposer une charge autorisée ou contourner. |
| Route large | Enveloppe du véhicule, rayon de virage, pente, portance et gabarit du chargement | Approcher en véhicule puis stationner avant le goulet. |
| Voie de monture | Animal réellement disponible, largeur et réaction au danger vérifiées par V153 | Descendre, choisir le passage autorisé ou rebrousser chemin. |
| Terrain ouvert | Sol continu localement, obstacles et danger observables | Tracer sa propre route dans le désert ; aucune obligation de suivre une ligne artificielle. |
| Passage vertical | Liaison entre supports, prises et sorties utilisables dans les deux sens prévus | Poser un dispositif possédé ou gagner une autre corniche. |
| Passage à sens unique | Point de non-retour annoncé, solution de sortie démontrée avec les capacités disponibles | S'engager en connaissance de cause, préparer une corde, ou renoncer. |

Le parcours critique doit rester praticable avec les capacités réellement requises à son entrée. Les raccourcis facultatifs peuvent demander davantage ; ils ne contiennent pas l'unique sortie d'une mission de rang inférieur. Une zone Elite forme une branche lisible du territoire, avec droit d'accès distinct. Une quête ordinaire ne peut pas exiger de traverser cette branche pour rentrer.

Le gabarit de test dérive du corps et des mouvements du moteur. Proposition initiale de confort : un couloir requis garde une marge de 25 % autour de l'enveloppe utile ; un saut requis ne dépasse pas 70 % de la portée mesurée dans les conditions du parcours. Ces ratios sont des hypothèses de level design, pas des capacités yautja officielles. Un blessé, une charge encombrante ou une monture imposent leur propre mesure. Le budget 95 % est réservé à un détour optionnel annoncé et ne constitue jamais une garantie mathématique de réussite.

Une grande région juxtapose plusieurs secteurs et points de repère cohérents. Elle ne grossit pas son emprise en réduisant les personnages. Les plans lointains présentent montagnes, voies et implantations ; le changement de secteur conserve altitude logique, entrée et direction. Les dimensions tactiques ne sont jamais déduites directement de l'exercice V154.

## 4. Connaître un lieu sans tout révéler

Quatre états d'information proposés s'appliquent séparément à la géographie et au contenu : **rapporté**, **aperçu**, **observé**, **parcouru**. Un récit de clan indique un passage possible, pas la présence actuelle d'une proie. Observer un pont confirme sa position ; le parcourir confirme sa praticabilité pour un mode, à une date et dans un état donnés. Une tempête peut rendre cette confirmation ancienne sans effacer le dessin du pont.

Le biomask montre le dernier fait connu, sa provenance et sa fraîcheur : « passage monté reconnu ; état après crue inconnu ». Une signature thermique partiellement visible à travers la végétation reste une observation limitée ; elle ne dévoile ni identité certaine, inventaire ni culpabilité. Une paroi opaque conserve ses règles d'occlusion : la vision thermique ne reçoit pas ici une capacité de voir à travers les murs. Les noms secrets demeurent cachés dans les infobulles, le texte accessible et l'export de carte tant que leur découverte ne les autorise pas.

Un scan exige distance, angle et visibilité propres au dispositif existant. Les durées proposées ne remplacent pas ses coûts énergétiques. Revenir en vision normale conserve les observations acquises ; changer de filtre ne crée pas une nouvelle ressource. SYS-13 peut consommer une observation horodatée, puis décider lui-même de son incidence sur le comportement écologique.

## 5. Cycle d'expédition et transitions

Les noms ci-dessous décrivent des états de conception ; ce ne sont pas des exports TypeScript présents. Une crise qualifie l'état courant sans effacer l'objectif ou l'emplacement.

| Transition | Précondition et action | Effet persistant attendu | Refus ou autre issue |
| --- | --- | --- | --- |
| Relevé → préparation | Source accessible, lieu identifié et autorisation examinée | Itinéraire projeté, dangers connus et inconnus distincts | Destination seulement rapportée : préparation possible, promesse de route interdite. |
| Préparation → départ | Équipement disponible, participants confirmés, sortie plausible, franchissement du vrai seuil | Identité d'expédition et manifeste initial lié aux instances existantes | Ressource déjà engagée ailleurs : départ refusé, aucun débit. |
| Départ → progression | Arrivée locale confirmée par le propriétaire du trajet | Point d'insertion, orientation et groupe exacts | SYS-02 sans arrivée : rester dans son parcours ; aucun atterrissage supposé. |
| Progression → profondeur | Chasseur au seuil, conditions d'accès valides, groupe à portée ou stationnement choisi | Transaction de changement de scène préparée puis confirmée | Mauvais étage ou sortie condamnée : rester côté origine. |
| Progression → camp | Site examiné, appui sec, enveloppes libres, matériel possédé | Camp monté et conteneurs réellement transférés | Ennemi proche ou lit de crue : installation refusée avec cause visible. |
| Camp → progression | Matériel repris ou abandon explicite, acteurs prêts | Inventaire, traces du camp et état du site conservés | Aucun rappel automatique d'un compagnon absent. |
| Progression → objectif acquis | Action de chasse ou observation requise réellement achevée | Preuve locale ; transport et remise restent séparés | Site seulement trouvé : découverte, pas résolution de quête. |
| Progression/camp → repli | Choix du joueur ou danger imposant une réorientation | Objectif restant ouvert, itinéraire de retour actualisé | Une commande de repli ne téléporte aucun acteur. |
| Repli → transfert | Chasseur et charge atteignent le seuil/transport valide | Manifeste transféré une seule fois après acceptation de la destination | Charge au mauvais étage, passager dehors ou écriture refusée : transfert incomplet. |
| Transfert → retour réglé | Arrivée et réception effectives | Journal, découvertes remises et coût réel consignés | Pas de rang ni de trophée accordé sur le seul statut « retour ». |

Le joueur peut raccourcir son objectif sans perdre les observations déjà obtenues. Il peut aussi abandonner volontairement un dépôt pour sauver son retour : le conteneur reste localisé, son contenu n'apparaît pas au hangar. La mort et l'incapacité passent à SYS-07 ; R1 ne propose pas de résurrection au camp.

## 6. Grottes et étages : continuité physique

Une grotte comporte une entrée de surface et des étages identifiés ; chaque passage vertical connaît ses deux extrémités. L'entrée haute d'un aven et son entrée basse sont deux seuils distincts. Avoir visité le niveau inférieur n'ouvre pas automatiquement la porte supérieure. Une même coordonnée horizontale à deux altitudes ne suffit pas pour interagir avec une corde, un camp ou une sortie.

Le chargement suit quatre moments : approche dans la scène d'origine ; réservation de la transition ; réception du groupe à la destination ; confirmation durable. Tant que la réception n'est pas confirmée, les acteurs ne sont pas supprimés de leur propriétaire. Une fermeture pendant ce passage reprend la dernière extrémité confirmée ou termine la réception préparée, sans exposer deux exemplaires du groupe. Les consommateurs de l'événement doivent le dédupliquer.

Le niveau actif conserve les corps, appuis, dangers et interactions. Les niveaux déchargés conservent leurs modifications significatives : pont détruit, vanne déplacée, corde fixée, cache visitée, niveau d'eau et trace reconnue. Ils ne font pas tourner une physique imaginaire image par image. Une évolution hors champ n'est appliquée qu'avec un intervalle logique reconnu et une règle explicite du système propriétaire.

Un effondrement ne peut condamner l'unique sortie sans un refuge ou un repli déjà atteignable dans le scénario. La solution peut être longue ou coûteuse ; elle ne doit pas nécessiter un équipement que le jeu sait introuvable à l'intérieur. Les dégâts de chute et le retour au bord des crevasses V1 gardent leur contrat tant qu'une nouvelle mécanique n'est pas effectivement livrée.

## 7. Camp, halte et consommables

Le camp R1 est une installation temporaire de terrain, distincte d'une maison ou d'une base acquise. Il n'attribue ni terrain, ni service de forge, ni personnel. Sa fonction consiste à préparer une suite : abriter le groupe, examiner une météo, répartir des réserves possédées et maintenir un retour visible. Le joueur choisit une aire déjà atteinte, vérifie le sol et pose son matériel. Le camp doit garder l'accès à sa sortie même lorsque les acteurs occupent leurs places.

Proposition de production : un camp déployé par expédition, jusqu'à deux dépôts de matériel identifiés. La limite n'efface jamais un ancien dépôt ; au plafond, l'action demande récupération ou transfert explicite. Chaque élément posé quitte son conteneur précédent dans la même transaction. Un matériel non consommable replié revient dans l'inventaire ; un consommable utilisé reste dépensé après reload.

Le guet est une activité d'un acteur réellement présent, pas un bonus donné par une case cochée. Un chasseur solitaire ne peut simultanément monter la garde et dormir. L'absence de guetteur signale un risque ; elle ne déclenche pas une embuscade certaine. Une halte peut rendre l'effort courant selon les règles de récupération existantes, mais ne répare pas une fracture, une armure ou un équipement sans soin ou pièce approprié.

Une sauvegarde de suspension reste disponible hors camp selon les contrats actuels : le camp ne doit pas punir la fermeture du navigateur. Il constitue un endroit tactique commode, pas l'unique endroit où conserver sa partie. L'attente volontaire annonce ses conséquences et ne fait avancer que la durée logique acceptée ; aucune fatigue ou perte de compagnon n'est calculée à partir d'une nuit passée hors application.

## 8. Dangers, avertissements et paramètres de départ

Les valeurs sont **originales, proposées et non testées**. Elles devront être centralisées dans les données du chantier après mesure des contrôleurs ; aucun chiffre ci-dessous ne modifie les constantes actuelles.

| Paramètre R1 | Valeur de départ / unité | Borne et usage |
| --- | --- | --- |
| Relevé environnemental ciblé | 4 à 8 s de simulation | Interrompu par déplacement ou danger ; aucun scan gratuit à travers un étage. |
| Installation / repli du camp | 12 / 8 s de simulation | Maintien interrompable ; les objets ne changent de conteneur qu'à la confirmation. |
| Avertissement de crue | Au moins 12 s et temps mesuré jusqu'au refuge + 5 s | Retenir le plus grand ; impossible à garantir = parcours à revoir. |
| Phase d'une crue locale de démonstration | 60 à 120 s de simulation | Durée annoncée comme estimation ; ne pas attendre une heure réelle. |
| Projection de retour | Durée mesurée × 1,3 | Marge informative ; ne garantit ni absence d'ennemi ni météo stable. |
| Dépôts / camp | 2 dépôts, 1 camp déployé | Plafonds de production initiaux, pas limites de culture yautja. |
| Plan de recette initial | 3 niveaux, 12 liaisons au maximum | Contenu de la première scène d'essai ; pas plafond définitif du monde. |
| Révision d'obstacle | Entier monotone par liaison | Pas de retour d'une crue à zéro ou de pont neuf par simple rechargement. |

**Crue :** ruissellement, bruit lointain, débris et trait de niveau précèdent la fermeture du passage bas. Le refuge haut demeure accessible ; une charge lourde peut devoir être laissée dans un dépôt sec. Le départ de la crue ne ramène pas la charge au joueur. **Chaleur/vapeur :** cycles visibles et zones de repos distinctes ; le coût de protection appartient à l'équipement. Le joueur lit l'évent avant de courir, sans connaître une température prétendument canonique. **Tempête de verre/neige :** baisse de visibilité et de lecture des traces ; le relief reste stable tant qu'un événement observé ne le modifie pas. **Effondrement :** signes structurels, choix d'un autre passage, conservation des débris et du détour. Aucun danger ne doit changer une interaction sûre en mort instantanée pendant une pause.

Un danger produit son effet une seule fois par canal prévu. Ne pas cumuler un dommage de `WorldHazard` et une pénalité abstraite de mission pour la même exposition. Le camouflage peut devenir moins utile visuellement sans que cela autorise ce chapitre à réécrire SYS-17. L'action du joueur modifie aussi le risque : fermer une vanne, déplacer un obstacle ou ouvrir un déversoir peut protéger le retour en déplaçant le danger ailleurs ; cette nouvelle zone doit être observable.

## 9. Quatre expéditions originales de référence

Ces noms sont des créations du jeu, rattachées à des régions déjà nommées dans le code. Les durées sont des cibles de parcours à mesurer, pas des temps de jeu constatés. Aucun nouveau rang officiel n'est introduit.

### EXP03-01 — Le goulet des trois pluies

**Région :** `pillar-jungle`. **Format :** 25–35 min visées, solo ou groupe réellement disponible, accès normal de la région. **But :** reconnaître le passage utilisé par un prédateur et rendre une voie de chasse praticable sans détruire le nid voisin.

1. Au seuil, relever des traces de haute eau et choisir voie basse courte ou corniche plus longue ; leur risque diffère.
2. Sur un balcon, observer le déplacement de la proie ; une ancienne trace ne valide pas sa présence actuelle.
3. Installer éventuellement une halte sèche et stationner la monture avant le boyau ; garder leurs IDs et leur position.
4. Traverser trois niveaux reliés par deux passages verticaux ; contourner les jeunes animaux non menaçants, poursuivre l'adulte dangereux si les règles de chasse l'autorisent.
5. À la pluie annoncée, choisir ouverture du déversoir, refuge haut ou repli immédiat ; un combat peut faire perdre du temps mais ne raccourcit pas magiquement la montée des eaux.
6. Reprendre le matériel encore accessible, retrouver la monture et rendre un relevé de route ; le trophée éventuel suit SYS-01 séparément.

**Échec/retrait :** la cible peut fuir ; le joueur garde une découverte partielle et le niveau d'eau constaté. **Conséquence :** passage bas temporairement dangereux, trajet haut reconnu ; ni extermination obligatoire ni prime répétée de scan. **Réplique originale :** « L'eau monte jusqu'aux anciennes griffures. Cette voie ne nous appartiendra pas longtemps. »

### EXP03-02 — La piste du verre froid

**Région :** `glass-desert`. **Format :** 20–30 min visées. **But :** suivre une proie fouisseuse jusqu'à un affleurement sans traiter tout le désert comme un couloir invisible.

1. Depuis un point haut accessible, comparer trois lignes de déplacement sur terrain ouvert : sol stable, dunes meubles, bord de ravin.
2. Approcher en véhicule si réellement disponible ; un seuil rocheux trop étroit oblige à stationner, sans changer l'échelle de la coque.
3. Lire les vibrations et traces, gagner une strate abritée et choisir le moment de l'approche ; l'ennemi ne connaît pas automatiquement le stationnement.
4. Une tempête cache le prochain repère ; suivre les marques déjà observées, attendre à l'abri ou rejoindre le dernier passage sûr.
5. Découvrir une galerie courte qui revient à un affleurement reconnaissable ; sa sortie doit être reliée à la même carte de surface.
6. Revenir au véhicule par une route compatible avec la charge réelle ; remettre les observations à un contact autorisé.

**Échec/retrait :** perte de piste sans perte d'orientation obligatoire ; retour possible par les repères établis. **Conséquence :** route connue pour ce mode et cette météo, jamais brevet de traversée de toutes les dunes. **Réplique originale :** « La trace s'arrête. Le sol, lui, continue de parler. »

### EXP03-03 — Sous les forges de basalte

**Région :** `thermal-caves`. **Format :** 30–40 min visées. **But :** atteindre une galerie où une bête bloque le passage des chasseurs, en conservant les installations et les accords du lieu.

1. Demander l'accès prévu par la région ; un mandat d'exploration ne devient pas un droit de prélèvement illimité.
2. Observer deux cycles de vapeur depuis une alcôve sûre, puis traverser à l'accalmie ; première rencontre didactique sans piège caché.
3. Poser un repère de retour et descendre dans une instance distincte ; le masque thermique doit laisser lisible le terrain chaud.
4. Affronter ou déplacer la bête selon ses comportements réellement implantés ; une simple animation de fuite n'atteste pas son départ de la carte.
5. Ouvrir un détour par une vanne accessible ; annoncer la nouvelle sortie de vapeur avant d'y conduire l'équipe.
6. Remonter, contrôler que le passage reste praticable et présenter le rapport ; toute dégradation observée reste un fait pour SYS-06, pas une culpabilité calculée ici.

**Échec/retrait :** passage laissé fermé, accord d'accès conservé selon ses conditions ; aucune forge reconstruite par reload. **Conséquence :** itinéraire alternatif confirmé ou réparation encore nécessaire. **Réplique originale :** « Cette pierre respire par cycles. Nous passerons entre deux souffles. »

### EXP03-04 — La corniche de la Couronne

**Région :** `cold-crown`. **Format :** 35–45 min visées ; variante Elite facultative après droit explicite. **But :** atteindre un plateau de chasse et revenir avant la fermeture d'une voie exposée.

1. Reconnaître la corniche, le refuge et l'accès Elite fermé ; la mission normale garde sa propre issue.
2. Traverser un pont dont le gabarit exclut les véhicules ; décider de garder une monture au relais autorisé.
3. Gagner une grotte de protection et ouvrir depuis l'intérieur une sortie haute utilisable au retour.
4. Poursuivre la proie sur le plateau normal ; la crête Elite indique sa destination et ses conditions avant tout engagement.
5. À l'annonce de la chute de neige durcie, choisir retour direct rapide ou galerie longue ; transporter une charge peut changer ce calcul.
6. Franchir le seuil de retour et consigner le chemin réellement emprunté ; la fermeture du pont reste un événement local jusqu'à une évolution reconnue.

**Échec/retrait :** objectif de chasse abandonné, relief conservé, retour par refuge ; pas d'Alpha gratuit de consolation. **Conséquence :** nouvelle fenêtre d'accès à préparer, sans bannissement arbitraire de la région. **Réplique originale :** « Le sommet attendra. Une chasse ne vaut rien si personne n'en revient. »

## 10. Présentation et commandes

La visière privilégie trois informations : prochain repère connu, menace locale et retour plausible. Une coupe des niveaux apparaît dans la carte sur demande, avec le niveau courant et les seuils observés. « Inconnu », « reconnu avant crue » et « passage fermé » ont des formes et libellés différents ; la couleur ne porte jamais seule l'information. Les routes piétonnes, montées et larges ont des pictogrammes distincts.

Le carnet de préparation expose les participants réellement présents, les réserves embarquées, les accès vérifiés et les inconnues. Il propose préparer, reprendre ou renoncer ; il n'annonce pas « expédition terminée » lorsque seule la cible a été trouvée. Le journal de fin distingue découverte, observation rapportée, charge laissée, matériel extrait et objectif non résolu.

Clavier, manette et tactile déclenchent les mêmes intentions ; les touches exactes proviennent de [controlBindings.ts](../../../app/game/systems/controlBindings.ts) et du contexte actif. R1 ne réserve pas de nouvelles touches comme si elles existaient déjà. Installer, replier et franchir ont un retour visuel de progression ; relâcher avant le seuil d'engagement interrompt sans consommer. Un simple clic sur la carte ne dépense aucune ressource. En tactile, l'affichage du passage reste séparé de la confirmation pour éviter une descente involontaire. Les repères sonores ont un équivalent visuel ; les flashes météo et vibrations restent ajustables.

## 11. Persistance, incidents techniques et autres systèmes

Les données suivantes sont proposées : identité d'expédition et propriétaire, région et version de terrain, instance/niveau/entrée actifs, manifeste d'acteurs et de conteneurs, observations et leur provenance, camps/dépôts, révisions de route, phase de danger et transaction de franchissement. Elles doivent rejoindre les propriétaires actuels avec un schéma versionné ; aucun second fichier de sauvegarde autonome n'est prescrit.

Les snapshots actifs reprennent `runId`, `sequence`, `ownerSaveCreatedAt` et les contrôles de compatibilité existants. Les bornes d'`activeHuntSave.ts`, notamment les 512 Kio sérialisés, interdisent de sauver toutes les images ou tous les niveaux détaillés dans le snapshot. Garder des références et des modifications bornées ; mesurer le budget réel avant implantation. Un seuil saturé doit bloquer proprement une nouvelle écriture, jamais purger silencieusement un dépôt non récupéré.

Les secondes de danger sont des secondes de simulation locale. Leur conversion vers une durée de campagne doit être validée par le propriétaire chronologique ; `savedAt` ne constitue pas une horloge du monde. Pause, perte de focus et chargement suspendent ces compteurs. Une attente volontaire consomme une seule tranche approuvée ; la réouverture ne consomme pas cette tranche une seconde fois.

Sur échec d'écriture, garder le dernier état confirmé et signaler que la nouvelle opération n'est pas enregistrée. Un retour préparé mais non réglé reste réessayable avec le même identifiant ; aucune récompense n'est annoncée avant confirmation. Deux onglets ne peuvent ni retirer deux fois une cache ni accepter deux copies d'un même groupe. Une archive étrangère ou future est refusée en préservant les données récupérables. Si une mise à jour rend le terrain incompatible, proposer une sortie de récupération explicitée au dernier seuil compatible, sans loot supplémentaire ; ne pas régénérer silencieusement la grotte autour du joueur.

| Système destinataire | Fait transmis proposé | Décision qui reste chez le destinataire |
| --- | --- | --- |
| SYS-01 chasse | Route, tentative, observation et charge réellement extraite | Proie, trophée, résultat et honneur de chasse. |
| SYS-02 voyage | Arrivée/reprise demandée au vrai point d'insertion | Disponibilité du transport, vol, coque et secours. |
| SYS-05 territoires | Passage reconnu ou ouvrage endommagé, avec contexte | Droit d'occupation, ravitaillement et accord de clan. |
| SYS-06 justice | Trace, témoin présent, dommage observé, limites de l'information | Recevabilité, audience et jugement. |
| SYS-07 / SYS-10 | Exposition ou localisation de membre/monture réellement présents | Blessure, état vital, lien, soins et récupération. |
| SYS-12 / SYS-13 / SYS-16 | Étape atteinte, prélèvement confirmé, durée reconnue | Ramification de quête, réaction écologique et chronologie. |

## 12. Production visuelle et sonore à ouvrir

| Lot | Besoin précis | État |
| --- | --- | --- |
| Seuils et profondeurs | Entrée surface/intérieur appariée, premier palier, sortie haute, raccord de lumière et parallaxe par biome | À produire et intégrer ; aucun raccord graphique attesté ici. |
| Installations | Camp plié/déployé, supports, contenant ouvert/fermé, corde et ancrage séparés selon orientation | À produire ; montage sur gabarits et inventaire physique à vérifier. |
| Gestes | Examiner le sol, poser/reprendre un contenant, fixer une corde, ramper au seuil compatible, attendre à couvert | À produire ; une pose de concept ne compte pas comme un cycle fluide. |
| Dangers | Avertissement, montée, écoulement et retrait d'eau ; vapeur ; débris de verre/neige ; obstacle persistant | À produire ; phase visuelle alignée sur la collision et le danger. |
| Biomask | Pictogrammes de route, profondeur, ancienneté, camp et sortie ; variantes de vision lisibles | À intégrer à l'interface existante, sans texture déclarée 1:1. |
| Sons | Eau lointaine/proche, craquement directionnel, vent couvert/exposé, matériel posé, refus et confirmation distincts | À produire ; sous-titres ou indicateurs équivalents, audio optionnel. |

Chaque geste est construit sur les pivots du rig approuvé dans son propre chantier. L'asymétrie des armes, le volume du paquetage et les points d'appui restent cohérents. Les nouvelles ressources gardent le statut candidat jusqu'à intégration, contrôle en mouvement et revue artistique ; aucune limite de frames arbitraire n'est imposée par cette annexe.

## 13. Douze tâches de production et recette

Toutes les lignes sont **à implémenter**. Les identifiants de recette renvoient au JSON ; définir un scénario n'en prouve pas l'exécution.

| ID | Priorité | Travail | Dépendances | Critère d'acceptation | Statut |
| --- | --- | --- | --- | --- | --- |
| SYS03-R1-01 | P0 | Fixer les propriétaires et le schéma des nouvelles instances | R5A, `activeHuntSave`, `save.ts` | Versions, graine, empreinte et propriétaire contrôlés ; ancienne partie sans historique inventé ; SYS03-QA-011. | À implémenter |
| SYS03-R1-02 | P0 | Construire les seuils appariés et le graphe de trois niveaux | SYS03-R1-01 | Aller/retour rend la bonne entrée, altitude et orientation ; mauvais étage refusé ; SYS03-QA-001. | À implémenter |
| SYS03-R1-03 | P0 | Relier la praticabilité aux enveloppes et capacités réelles | SYS03-R1-02, V153 et contrôleurs existants | Route large, route montée et passage piéton donnent des refus explicables ; aucune sortie requise impossible ; SYS03-QA-002. | À implémenter |
| SYS03-R1-04 | P0 | Donner une vraie reprise au transfert inter-instance | SYS03-R1-01, SYS03-R1-02 | Arrêt avant/après réception conserve un seul groupe ; écriture refusée ne donne aucune arrivée ; SYS03-QA-003. | À implémenter |
| SYS03-R1-05 | P1 | Ajouter les degrés de découverte et la fraîcheur des observations | SYS03-R1-02, `explorationMap.ts` | Rapport, aperçu et parcours ne révèlent pas les mêmes détails ; noms secrets absents du texte accessible ; SYS03-QA-004. | À implémenter |
| SYS03-R1-06 | P1 | Installer/replier camp et dépôts avec vrais conteneurs | SYS03-R1-01, SYS03-R1-03, inventaire propriétaire | Aucun objet créé ; interruption, plafond et reload conservent localisation et quantité ; SYS03-QA-005. | À implémenter |
| SYS03-R1-07 | P1 | Produire une crue qui modifie effectivement le passage | SYS03-R1-02, SYS03-R1-03, `WorldHazard` | Avertissement mesuré, refuge praticable et révision d'obstacle persistante ; aucun double dommage ; SYS03-QA-006. | À implémenter |
| SYS03-R1-08 | P1 | Ajouter vapeur/tempête et compteurs suspendables | SYS03-R1-01, SYS03-R1-07 | Pause/focus/reload ne font pas avancer le danger ; attente volontaire réglée une fois ; SYS03-QA-007. | À implémenter |
| SYS03-R1-09 | P1 | Raccorder le retour physique et les rapports partiels | SYS03-R1-04, SYS03-R1-06, SYS-01 et SYS-02 | Repli sans trophée possible ; dépôt abandonné absent du cargo ; rapport non duplicable ; SYS03-QA-008. | À implémenter |
| SYS03-R1-10 | P1 | Préserver les voies ordinaires et les limites Elite | SYS03-R1-02, SYS03-R1-03, accès régionaux existants | Quête normale et repli faisables sans droit Elite ; branche annoncée avant engagement ; SYS03-QA-009. | À implémenter |
| SYS03-R1-11 | P2 | Monter les quatre parcours et leurs ressources modulaires | SYS03-R1-05 à SYS03-R1-10, animation et art existants | EXP03-01 à 04 joués succès/retrait ; touches réelles et alternatives accessibles ; SYS03-QA-010. | À implémenter |
| SYS03-R1-12 | P2 | Qualifier les conséquences et la continuité complète | SYS03-R1-01 à SYS03-R1-11, contrats inter-SYS | Douze recettes exécutées sur SHA ; budgets de sauvegarde mesurés ; consommateurs sans doublon ; SYS03-QA-011 et SYS03-QA-012. | À implémenter |

**Définition de fini de la première tranche :** EXP03-01 joué de l'entrée au rapport, une crue physique, un camp, trois niveaux, deux modes d'accès, repli sans objectif, fermeture/reprise et ancien format. Les trois autres parcours restent des variantes distinctes tant qu'ils ne possèdent pas leurs preuves. Le caractère jouable, les contrôles sur appareils, la performance et la validation artistique doivent être consignés séparément ; cette annexe ne ferme aucun de ces jalons.
