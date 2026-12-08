# R5 — Voyager, transporter et retrouver le même monde

**8 décembre 2026 · Cinquième passe parallèle de la bible · CONÇU, non implémenté par cette passe.**

Parent documentaire : **a4abe6f8e983165910d9eb31dac3daa72a7742df**. Les sources de jeu de cette branche restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Les [carrières, rites et époques R4](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md) sont publiés dans la PR #288 ; les trois premières passes ont été fusionnées par la PR #286. Les révisions voisines ci-dessous sont des observations datées, sans fusion ni reprise de leurs résultats de tests.

Ce lot approfondit la continuité d'un déplacement : **qui part, dans quel moyen de transport, avec quels biens, par quel passage, et qui est réellement reçu à l'arrivée**. La carte, l'animation et le manifeste expriment ces faits ; ils ne les remplacent pas. Une monture restée sur le terrain, une coque immobilisée et un passager arrivé au clan peuvent avoir trois localisations différentes.

## 1. Livrables et lecture

| Système | Chapitre approfondi | Catalogue de conception | Recettes à exécuter |
| --- | --- | --- | --- |
| SYS-02 | [Voyages, manifestes et secours](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) | [Quatre parcours de voyage](SYS02-VOYAGES-R5-20261208.json) | [Douze recettes](SYS02-SCENARIOS-R5-20261208.json) |
| SYS-10 | [Montures, véhicules et récupération](SYS10-MONTURES-VEHICULES-RECUPERATION-R5-20261208.md) | [Quatre profils fonctionnels](SYS10-PROFILS-R5-20261208.json) | [Douze recettes](SYS10-SCENARIOS-R5-20261208.json) |
| SYS-18 | [Transitions, cinématiques et continuité](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) | [Quatre protocoles de passage](SYS18-PROTOCOLES-R5-20261208.json) | [Douze recettes](SYS18-SCENARIOS-R5-20261208.json) |
| Raccords | Présent chapitre | Identités, capacité, géométrie, temps et réception | [Six recettes communes](SCENARIOS-INTERSYSTEMES-R5-20261208.json) |

Chaque chapitre comporte quatre parcours originaux en six phases et douze travaux de production. Les catalogues sont déclaratifs ; ils n'ajoutent ni import runtime, ni nouvelle espèce canonique, ni modèle de véhicule réputé fidèle. Les profils décrivent des contrats fonctionnels et leurs limites.

Le [suivi R5](SUIVI-PRODUCTION-PARALLELE-R5-20261208.csv) ajoute **36 travaux**. Le [cumul R1–R5](SUIVI-PRODUCTION-PARALLELE-CUMUL-R5-20261208.csv) conserve les 144 précédents : **180 travaux pour quinze chapitres approfondis**, **60 parcours/situations originaux** et **210 recettes non exécutées**. La situation commune de la section 8 sert au raccord ; elle n'ajoute pas une mission à ce compte.

Le [triage des 19 fiches](COUVERTURE-19-SYSTEMES-R5-20261208.csv) distingue conception approfondie, livraison ciblée et travaux voisins. Une ligne approfondie ne certifie pas son gameplay ni l'ensemble de ses ressources.

## 2. Contrats observés et limites concrètes

| Socle inspecté | Ce qu'il établit | Ce que R5 ne peut pas en déduire |
| --- | --- | --- |
| [Routes spatiales V159](../../../app/game/systems/spaceRoutesV159.ts) | Routes en étapes, position, incident, arrivée et manifeste natif minimal | Un manifeste complet de passagers/fret ou une consommation générale de carburant pour toutes les coques. |
| [Énergie d'insertion](../../../app/game/systems/shipInsertionEnergy.ts) | Ressource auxiliaire de son propre contrat | Un carburant universel interchangeable avec distance, endurance ou marques de clan. |
| [Amarrage clan](../../../app/game/systems/clanShipDocking.ts) | Approche, amarrage, embarquement et verrou de coque selon les phases natives | La présence du joueur dans une salle n'amène pas sa coque distante et n'accorde pas les services par un simple changement de DTO. |
| [Registre de mobilité](../../../app/game/systems/mobility/ledger.ts) | Droits d'obtention et état dans les parcours admis | La récupération de l'aire d'essai ne prouve pas un remorquage territorial depuis n'importe quelle planète. |
| [Montures V153](../../../app/game/systems/mobility/mountsV153.ts) et [chevauchée V156](../../../app/game/systems/mobility/mountRidingV156.ts) | Recrutement, BOND, fatigue, blessures, peur et pratiques situées | Toute entrée de catalogue ne devient pas une monture recrutée, praticable ou transportable. |
| [Monture de chasse locale](../../../app/game/systems/homeworldHuntMountV1.ts) et [HuntCanvas](../../../app/game/HuntCanvas.tsx) | Comportement monté et retour local au poste | Le champ local de monture n'établit pas une position persistante générale ; la reprise actuelle à pied reste une limite explicite. |
| [Passages Homeworld](../../../app/game/systems/homeworldTransitionsV110.ts) | Contrôles de corps et de charge, ancres et essais d'arrivée natifs | La connexité d'un graphe ne prouve pas le passage de tout engin ou de toute monture chargée. |
| [GameClient](../../../app/game/GameClient.tsx) et reprise de chasse | Propriétaires et callers spécifiques | Le contrat renforcé de gel sur refus d'écriture d'une branche ne s'applique pas automatiquement à tous les callbacks historiques. |

Deux identifiants de Clan Ship coexistent dans des domaines distincts : **avp-clan-mothership** pour l'amarrage et **avp-predator-mothership** dans la résidence. Un raccord nécessite une correspondance déclarée et vérifiée ; remplacer les chaînes dans les sauvegardes ne prouve pas l'identité ni la présence.

| Chantier voisin | Révision observée | Frontière conservée |
| --- | --- | --- |
| [Secours #278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) | a094faba08196d32e43c84cd92fbf63af888926f | [F2 et accueil E](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a094faba08196d32e43c84cd92fbf63af888926f/docs/campagne/approfondissement-systemique-20261207/SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) restent exclusifs pour le même joueur. La visite F2 conserve sa rotation préparée et sa salle, sans revendiquer des coordonnées intérieures exactes. |
| [Abordage #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | 1b3e33bdbf5eb41005ea03489dae8cef4325253b | L'[archive V14](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1b3e33bdbf5eb41005ea03489dae8cef4325253b/docs/ship-boarding-v14-validation-20261208.md) couvre déjà combat, décision et retour natifs avec configuration engagée. R5 ne crée pas une seconde archive d'abordage. |
| [Sellerie et écosystème #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4 | La [sellerie V19](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/sellerie-montures-v19.md) consomme les matériaux admis et agit sur les exercices V153 prévus. Elle ne soigne pas l'animal et ne lui confère pas un nouveau transport spatial. |
| [Éclaireurs et laisse #287](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) | 98c4ded4426766ce5d55783409084cbf946b7b24 | Drone, animal ailé éclaireur, chien et monture ont des identités et fonctions distinctes. Un appareil ou animal apte à reconnaître une zone n'est pas pour autant apte à porter un cavalier. |

F2 apporte une limite importante pour les futurs transports : ses **180 marques supplémentaires**, distinctes de la mobilisation, financent le retour prévu. Une recharge unique de **2D + 2** unités appartient au cotre et à cette rotation. Le retour reste terminable à solde nul ; les trois spécialistes ne sont libérés qu'à la clôture réelle. Ces nombres sont des règles originales de ce contrat, pas une tarification ou un carburant canonique général.

## 3. Un manifeste contient des faits vérifiés

| Élément | Information nécessaire | Confusion à empêcher |
| --- | --- | --- |
| Personne | Identité, propriétaire d'état, présence, aptitude, accord, siège ou portage | Être affecté à l'équipe ne signifie pas être embarqué. |
| Monture | Individu recruté, état, cavalier compatible, garde, gabarit et installation recevable | Une selle possédée ou une image de catalogue ne crée pas l'animal à bord. |
| Véhicule | Instance, droit d'usage, état, conducteur, emplacement, moyens d'arrimage | Le permis ou la possession ne prouvent pas la livraison au garage. |
| Coque | Instance acquise, position et route, état, droits de pilotage et accès | La coque ne suit pas le joueur pris en charge par un autre transport. |
| Fret | Originaux/lots, quantité, unité, propriétaire, contenant et réservation | Le contenu d'une soute distante ne devient pas un inventaire de cabine. |
| Service | Personnel présent, moyens engagés, destination et condition de clôture | La première arrivée ne libère pas un équipage encore responsable du retour. |

L'acceptation d'un plan réserve seulement ce que le contrat permet. Le chargement exige ensuite l'arrivée réelle du corps ou du bien au point d'embarquement et la confirmation de son contenant. L'arrivée du transport est distincte du débarquement, lui-même distinct de la réception par un service.

Le manifeste peut être partiel : joueur reçu mais coque au signal, un blessé évacué mais matériel laissé au sol, une caisse refusée pour son gabarit ou un animal maintenu dans une installation compatible. Chaque élément conserve son issue et sa localisation. Un débrief ne transforme pas ces différences en succès collectif complet.

## 4. Le parcours doit convenir au corps chargé

Le [guide Level Design épinglé par le projet](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) conduit ici à demander des métriques de mouvement et de gabarit avant de qualifier les nouvelles géométries. La largeur, la hauteur, le rayon de virage, l'accélération, le freinage et le débattement utile dépendent du contrôleur et de la charge effectivement transportée. Les exemples d'un autre moteur ne fournissent pas ces mesures.

La route vérifie le passage entier : approche, ouverture, rampe, virage, stationnement et sortie. Un volume de soute suffisant ne garantit pas qu'un véhicule franchisse sa porte. Une piste accessible à pied ne devient pas une voie de remorquage parce que ses deux extrémités sont reliées sur la carte.

Les catégories de terrain, niveaux de charge et conditions d'accès sont annoncés. Une voie trop étroite peut imposer démontage autorisé, déchargement, détour ou autre moyen de transport ; elle ne réduit pas le sprite pour faire passer l'acteur. Les gestes de descente et de remontée conservent leurs objets et appuis réels.

Les passages à sens unique et les voies exposées doivent présenter leur risque avant engagement. Une issue de secours dépend des moyens réellement disponibles. Un graphe connecté qui exige un outil situé derrière le verrou ou un carburant déjà consommé reste insuffisant.

Les valeurs non mesurées demeurent signalées comme telles. Elles empêchent d'annoncer un nouveau parcours qualifié, sans retirer rétroactivement les routes historiques jouables. Les statistiques proposées ne sont ni des performances mesurées ni des valeurs officielles de la franchise.

## 5. Coûts, fatigue, dégâts et récupération

Le vivant et la machine ne partagent pas artificiellement tous leurs besoins. Une monture conserve fatigue, peur, blessure, aptitude et confiance selon son moteur ; un engin conserve énergie, usure et réparations selon le sien. Un coût monétaire ne restaure aucune de ces valeurs sans l'opération prévue.

Un déplacement indique ce qu'il consomme, quand cette consommation est engagée et ce qui reste nécessaire au retour. Pour les contrats qui prépaient une rotation, une nouvelle baisse du solde ne supprime pas le retour acheté. Une modification de mission exige un nouveau contrat recevable, pas une seconde facturation du même service.

Le choix d'abandonner du fret ou de laisser un véhicule immobilisé conserve les pièces intactes, matériaux consommés, état endommagé et droits de récupération. Un marqueur représente cette situation ; il ne rend pas les objets disponibles dans tous les garages. Un remorquage exige véhicule tracteur, attache, route et réception compatibles.

Le rappel d'un animal est une action soumise à perception, état et chemin possible. Il ne le téléporte pas depuis un autre monde. Un animal perdu, capturé, blessé ou mort conserve l'état confirmé selon sa politique ; l'absence seule ne décide pas du décès. Les besoins de soin restent liés à une installation et un intervenant compatibles.

La [récupération SYS-07](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md), les [filières SYS-09](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) et les [services SYS-11](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) fournissent les raccords nécessaires. Une visite F2 en consultation n'active pas ces services par sa seule présentation visuelle.

## 6. Passer de scène sans changer d'histoire

Le passage proposé conserve un propriétaire, une origine, une destination, une identité de monde et un point de reprise. Chaque domaine précise ce qu'il sauve réellement : salle, ancre, position ou snapshot complet. Une reprise de salle existante n'est pas présentée comme une conservation exacte de tous les mouvements intérieurs.

La transition relit les conditions encore susceptibles de changer avant un nouvel effet. Quand un effet est déjà durable et seule sa confirmation manque, elle le rapproche ; elle ne redemande pas un accord pour refaire le déplacement. Une ancienne réponse de chargement ne peut pas réactiver une scène quittée ou une configuration remplacée.

Le joueur doit pouvoir comprendre ce qui attend : passage non encore engagé, enregistrement refusé, chargement incomplet ou arrivée confirmée. L'échec d'une ressource graphique ne donne ni soin, ni victoire, ni déplacement supplémentaire. Un retour à un point de reprise utilise le point réellement attesté, sans inventer une arrivée sûre, un ravitaillement ou des ennemis neufs.

L'archive V14 du voisin #270 possède son propre engagement avant le premier pas de simulation et son gel sur refus du writer. Les callbacks historiques des autres scènes doivent être audités un par un ; la présence d'une fonction de sauvegarde ne garantit pas qu'elle acquitte effectivement l'écriture. Les nouveaux raccords ne promettent pas une atomicité globale entre stockages distincts.

Pour un transfert entre propriétaires, garder la méthode R1 : réserve à la source, transfert confirmé, effet et reçu dans une même écriture à destination, acquittement puis clôture. Un échec après réception laisse le bien ou l'acteur indisponible à la source. Un retour est une nouvelle opération physique, jamais l'annulation fictive d'une réception acquise.

## 7. Présentation, commandes et temps

Une cinématique montre la variante correspondant aux faits : état de la coque, personnes présentes, fret réellement embarqué, dégâts et issue. Un vaisseau intact n'explose pas parce que la même séquence sert à une fuite sabotée. Revoir une scène ne crée aucun nouvel événement matériel.

Sauter une présentation déjà réglée conserve son résultat, mais ne franchit pas à la place du joueur un sas encore ouvert à son action, une remise, un débarquement ou un consentement temporel. Les [préavis R4](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) restent attachés aux commandes qui changent réellement l'époque.

Pause, perte de focus, changement de contrôleur et reprise doivent traiter les commandes maintenues et leurs horloges. Les ticks de combat, étapes de route, temps d'exercice et jalons de campagne restent distincts. Un délai de téléchargement, un menu ouvert ou le temps civil hors application n'usent pas un moteur et ne terminent pas un soin.

L'animation de chargement ne fournit pas le pilote automatique d'un trajet non exécuté. Les modes PIT, Warp, guerre et campagne gardent leurs règles de corps, de récompenses et de retour. Une représentation d'époque ou un profil importé ne devient pas un passager contemporain.

## 8. Situation de raccord : la traversée et le chargement incomplet

**Support original commun ; pas une nouvelle mission historique livrée.**

1. **Préparer le groupe.** Le joueur organise le retour depuis un terrain avec une monture, un équipier affaibli et deux lots de matériel. Les personnes, la garde des biens, la capacité et la route recevable sont vérifiées séparément.
2. **Atteindre le bon passage.** Le trajet piéton le plus court ne convient pas à l'ensemble chargé. Le joueur choisit un détour praticable ou un déchargement autorisé ; aucun rétrécissement d'acteur ne remplace la manœuvre.
3. **Réagir à l'incident.** Un moyen de transport est immobilisé. Les coûts déjà engagés restent acquis ; un service de récupération peut être préparé seulement avec des moyens compatibles. Le secours joueur F2 existant n'est pas transformé en transport de monture ou de fret.
4. **Charger ce qui part.** Le passage disponible reçoit le blessé et un lot réellement amené au seuil. L'autre lot et l'engin immobilisé gardent leur emplacement et leurs droits de récupération. Le joueur voit le chargement partiel avant confirmation.
5. **Transférer et reprendre.** La scène suivante n'active que les éléments reçus. Une interruption après réception reprend cette phase sans recréer le chargement au départ ; une ancienne réponse de chargement est ignorée.
6. **Recevoir puis revenir si nécessaire.** L'arrivée confirme les personnes et biens présents. Les soins, le stationnement, le déchargement et l'éventuel retour préparé suivent leurs opérations propres. Le rapport conserve ce qui reste à récupérer.

Les issues partielles comprennent le retour de l'équipe avec matériel laissé, la monture confiée à une garde compatible, la réparation sur place ou le remorquage différé. Leur état demeure visible ; elles ne sont pas rebaptisées « tout récupéré » pour fermer le trajet.

## 9. Premières tranches de production

| Chantier | Boucle proposée | Vérification nécessaire |
| --- | --- | --- |
| SYS-02 | Un trajet avec manifeste de personnes/biens, arrivée puis réception partielle | Coque, joueur et fret distincts ; coûts du contrat respectés ; aucun embarquement depuis une simple affectation. |
| SYS-10 | Un individu ou engin, une route compatible, un stationnement et une récupération | Droits et état persistants ; charge et gabarit mesurés ; aucune duplication au garage ou à la reprise. |
| SYS-18 | Un passage entre deux scènes, chargement différé et reprise après refus | Même monde et mêmes acteurs ; réponse obsolète ignorée ; présentation séparée de l'effet durable. |

Ces boucles peuvent être produites ensemble en conservant les révisions d'intégration et les contrats natifs. Les animations de montée, arrimage, rampe, descente, remorquage, sas et retour nécessitent leurs ressources et métriques propres. Les points de contact du cavalier, pivots, profondeur, collisions et silhouettes doivent être qualifiés séparément ; aucune ressource fidèle 1:1 n'est certifiée par un tableau.

La [vérification R5](VERIFICATION-PARALLELE-R5-20261208.md) porte sur les documents, graphes, unités déclarées, références et suivis. Les [empreintes R4 à leur livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a4abe6f8e983165910d9eb31dac3daa72a7742df/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R4-20261208.json) restent historiques, avant les nouveaux liens R5 des index. Aucun test de gameplay, build, parcours navigateur ou asset nouveau n'est livré par cette passe.
