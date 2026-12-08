# SYS-02 R1 — Voyage spatial complet, risques, déroutement, secours et retour

**Date : 8 décembre 2026 — audit du dépôt + spécification de production.**
**Statut du lot : DOCUMENTÉ / CODE RUNTIME NON MODIFIÉ DANS CE LOT.**
À lire avec la [fiche mère SYS-02](02-voyage-spatial-depart-retour-secours.md), les [règles communes](REGLES_TRANSVERSALES.md), [SYS-18](18-transitions-cinematiques-et-continuite.md) et [SYS-19](19-abordage-infiltration-sabotage-extraction.md). Le volet SYS-19 en PR #270 est encore en **brouillon** à la date de cet audit ; ses fonctions non fusionnées ne sont pas disponibles sur main.

## 1. Audit et décision : prolonger, ne pas refaire

| Code existant sur main | Déjà réel dans son périmètre | Ne démontre pas encore |
| --- | --- | --- |
| app/game/GalaxyMapPanel.tsx + galaxyFlight.ts | Carte navigable, déplacement et autopilotage de représentation sur coordonnées de carte, choix de destinations | Navigation 3D/2,5D métrique entre planètes, orbite physique, gravité et carburant de campagne |
| app/game/systems/spaceRoutesV159.ts + SpaceRoutesPanelV159.tsx | 15 liaisons proposées, quatre catégories, itinéraire minimal, étapes, 36 incidents sourcés, 10 bases sources, tirage déterministe, choix enregistrés et historique d'arrivées ; condition de possession depuis V161 et éventuel accord W3-S18 | Panne de propulsion réelle, trajectoire de secours, atterrissage, restauration des passagers/objets, pénalités matérielles des incidents ; les deux options sourcées ont principalement un effet d'étapes |
| app/game/systems/shipFlightV87.ts + ShipFlightDrillV87.tsx | Gestes manuels d'alignement, approche, deux attaches, bague et retour ; mode exercice explicitement sans prime | Décollage et vol de campagne complets ou raccord automatique au carnet de routes V159 |
| app/game/systems/shipCampaignOperationsV87.ts | Contrôleur optionnel strict : preuve de coque, station atteinte, manifeste, voyageurs embarqués, fret arrimé, réservation et retour transactionnels sur un stockage fourni par le véritable propriétaire | Lancement universel prêt à l'emploi : aucune réserve de carburant initiale ni disponibilité de PNJ ne peut être présumée |
| app/game/SpaceTravelBoardingHandoffV1.tsx + ShipBoardingV1.tsx | Passerelle existante entre contact rencontré sur route et abordage/défense en scène | Fusion automatique du résultat de tous les abordages avec tous les trajets ; aucune épave, capture ou réparation à créditer sans preuve |
| app/game/systems/clanShipSpaceEncounter.ts | Opérations tactiques à la table de Clan Ship, équipages par rôle, ordre de retrait | Vol libre physique du même bâtiment ; les unités tactiques sont des règles de combat, non des coordonnées de trajet |
| app/game/systems/clanShipDocking.ts | État d'approche, arrimage et visite du Clan Ship distinct du vaisseau personnel | Droit de décoller avec une coque immobilisée/amarrée, ni transport magique du personnel |

**Conséquence de l'audit :** il existe plusieurs points d'entrée légitimes. Les faire converger autour de l'identité du voyage et d'un seul propriétaire de sauvegarde. Ne pas créer un second registre de routes concurrent de V159. Ne pas confondre mouvement de l'icône (pourcentage d'écran) et distance navigable du monde (unité de gameplay à choisir). Les valeurs d'exercice V87 et les caractéristiques officielles de la franchise ne sont pas interchangeables.

## 2. Contrat narratif et chaîne physique du voyage

| Phase | Déclencheur réellement jouable | Ce qui persiste | Condition pour avancer |
| --- | --- | --- | --- |
| 00 — Contrat | Mission ou lieu atteignable selon droits, classe de coque et période | intention de voyage, but, origine, événement déclencheur | destination connue et itinéraire possible, sans prime |
| 01 — Prévol | Aller sur le pont, examiner coque, équipage, soutes et équipement, confirmer réserves | checklist, sources de preuve, prévision de durée, blessés et cargaison | capacité et pièces vérifiées ; aucun vaisseau juste « débloqué » n'est considéré possédé |
| 02 — Embarquement | Rassembler physiquement le joueur, les alliés, montures admissibles et fret au sas | IDs effectivement embarqués, scellés et orientation du groupe | manifeste et volume réels, droits/consentement |
| 03 — Désamarrage | Déverrouiller, vérifier pressurisation, moteurs, grapins et surveillance du quai | état de sas, quai et coque, autorisation, avaries | attaches libérées, séparation visible, absence d'obstacle |
| 04 — Sortie locale | Poussée/altitude/zone de départ, sortie atmosphérique ou de station | position locale, signatures, température et consommation observée | seuil de sortie authentique, pas « cliquer sur galaxie » |
| 05 — Orbite / reconnaissance | Choisir orbite ou rendez-vous ; scanner menaces, stations, faune, satellites | découvertes, fiabilité des données, contacts | route intersystème engagée avec appareil au manifeste |
| 06 — Transit | Parcourir les segments de V159 ; route, maintenance, équipage et bruit | V159.tripId, legsDone, incident et manifeste, autres états chez leurs propriétaires | progression déterministe par action de monde, non par alt-tab |
| 07 — Incident | Choix textuel sourcé, signal orbital, chasse, contact, panne, collision, abordage ou rendez-vous | preuve de résultat, coûts et dommages selon modules existants ; décision datée | incident résolu par son système propriétaire, pas par le simple affichage d'une option |
| 08 — Détour / réparation | Identifier avarie, décider escale, secours, matériel ou attente | destination de secours, état d'usure, manifeste inchangé, balise | autorisation d'escale ou accès à une boucle de survie |
| 09 — Approche / entrée | Freiner, se présenter au contrôle, s'aligner, atterrir ou s'arrimer | contact d'orbite, état du pad/sas, nouvelles conditions | collision et capacités d'accès respectées |
| 10 — Débarquement | Ouvrir sas, sortir, décharger explicitement | personnes/objets transférés une seule fois vers la scène d'arrivée | ancrage de destination confirmé |
| 11 — Mission / séjour | Chasse, marché, réparation, récupération, diplomatie ou extraction | événements de terrain conservés ; la coque ne rentre pas toute seule | préparation du retour ou renoncement explicite |
| 12 — Retour | Reprendre le vrai transport disponible et ses passagers survivants ; voler ou demander secours | nouveaux frais, nouvelles pertes, destination d'origine ou nouvelle base | arrivée réellement effectuée |
| 13 — Débrief | Rejoindre lieu de remise des prises, dock, atelier ou clan | reçu idempotent : pertes, gains prouvés, chronologie, rang et contrats | aucun gain attribué avant preuve de transfert |
| 14 — Épilogue | Mise à jour locale et différée des factions/contacts | signatures identifiées, rumeurs, héritages, appel au secours, trace d'épave | prochaine mission activable, pas apparition automatique d'un navire acquis |

**Branches jouables à prévoir :** discret/normal/frontal ; navire personnel/Clan Ship/navette embarquée ; départ de planète/quai/station ; interception ignorée/négociée/combat/abordage ; arrivée normale/forcée ; sauvetage/refus d'assistance ; retour/route de repli ; capture/remorquage/épave ; événement historique survenant pendant le trajet. Chaque choix porte son coût et son ancrage de reprise.

## 3. Unité de propriété, de temps et de position

**Propriétaire canonique du voyage intersystème déjà existant :** SaveGame.spaceRoutesV159 (via son intégration réelle), lié à SaveGame.createdAt. Utiliser tripId et manifest.shipId conservés ; ne pas en créer une copie par écran. V87 réserve des opérations distinctes avec leur opérationId : si une intégration les relie à V159, fournir une table de correspondance unique et un reçu de transfert. La PR #270 garde son identité contact/voyage pour les abordages ; en cas de superposition des deux opérations, un seul engagement est actif et les identifiants sont vérifiés dans les deux sens.

**Extensions proposées, non présentes dans le schéma actuel :**
- JourneyContinuityV1 : {schemaVersion, tripId, ownerCreatedAt, shipInstanceId, departureAnchorId, arrivalAnchorId?, currentPhase, lastSafeAnchorId, sceneOwner, revision}.
- CurrentHullCondition : {hullIntegrity, driveModules[], sensors[], cloakModule?, shieldModule?, pressureZones[], maneuverLimit, heatSignature}. Les capacités doivent être dérivées des modules réellement installés, pas de numéros attribués à toutes les coques.
- TravelCrisis : {crisisId, kind, startedAtWorldTick, consequenceEvidenceIds[], driftSectorId?, safeDestinations[], distressBeaconId?, resolvedAtWorldTick?}.
- PhysicalManifest : {travellers: [{actorId, onboardLocation, condition}], cargo: [{instanceId, containerId, mass, secured}], mountsAndVehicles: [{entityId, bayId, clearance}]}. Référence aux objets des registres existants ; **aucun duplicata d'inventaire**.
- RouteImpactReceipt : {receiptId, tripId, sourceEventId, worldTick, shipDeltaIds[], passengerDeltaIds[], freightDeltaIds[], chronologyDeltaId?, committed}. Une transaction d'incident ne peut consommer ni distribuer deux fois la même ressource.

Les champs ci-dessus décrivent des contrats d'intégration, **pas** une migration engagée. Les numéros 0 à 100 éventuellement affichés pour la coque relèvent d'un équilibrage interne et non de données techniques canoniques.

Le temps de monde avance par phases et actions autorisées : étapes traversées, réparation réalisée, repos ou mission, sans utiliser comme horloge le temps depuis le dernier refresh. Les cinématiques accélérables ont une durée de simulation définie indépendamment de leur lecture. Avant une opération de rang provoquant un saut d'époque, évaluer la date logique d'arrivée et prévenir explicitement des compagnons qui deviendraient indisponibles. Un trajet ordinaire dont la durée ferme une mission de loyauté doit prévenir sans dévoiler un destin non découvert. Pas de recrutement de héros disparu à la mauvaise période : héritier/vengeur = **nouvel acteur**.

## 4. Cartographie et échelles

**Trois espaces séparés :**
1. **Carte stratégique galactique :** symboles redimensionnés pour lisibilité ; cercles de zone, routes, secteurs et labels, jamais coques de 20 % du diamètre d'une planète par interprétation physique.
2. **Navigation locale/orbitale :** unité de gameplay par secteur, rayons de collision et distances de sécurité, stations et orbites à échelles jouables. Seuls ces chiffres contrôlent les chocs, armes et poussée.
3. **Intérieurs et sols 2D/2,5D :** géométrie à l'échelle de l'avatar, rampes/ascenseurs/sas réutilisant la même coque logique. Le véhicule stationné garde son emplacement exact.

Un transit stratégique peut comprimer des distances sans supprimer les escales, les contacts, les sorties et les conséquences. Vues de transition : départ intérieur > extérieur > montée > plan stratégique > arrivée proche > sas > sol. Un « skip » vidéo ne saute pas l'action physique obligatoire. L'abordage d'un vaisseau en cours de route reprend la position et l'identité du contact ; impossible d'apparaitre instantanément près de son propre Clan Ship sans preuve.

## 5. Avaries, réparations, panne et survie

| Avarie | Cause vérifiable | Effet jouable attendu | Résolution/sortie |
| --- | --- | --- | --- |
| Propulseur latéral | Salve, débris, surcharge ou défaut vérifié | lacet et accélération asymétrique, manœuvre/docking plus délicats | isoler le module, pilotage limité, atelier ou remorque |
| Propulsion principale | Combat, surchauffe, choc | réduction des étapes accessibles et vitesse de dégagement | secours de clan, réparation, port sûr ou dérive |
| Refroidissement | Sabotage, combat, atmosphère hostile | chaleur croissante, risque incendie et coupure forcée | purger, couper un système, remplacer la pièce |
| Coque/sas | Impact, abordage, dépressurisation | fuite localisée, interdiction d'ouverture non protégée | obturer, isoler le pont, combinaison, autre sas |
| Senseurs | Brouillage, EMP, masque de signature | contacts moins fiables, erreur possible de classification | visée manuelle, sonde, réparation, attendre |
| Camouflage | surcharge thermique/énergétique, maintenance | signature visible, possibilité d'identification par témoin | dissiper chaleur, voler sans cloak, entretien |
| Énergie | consommation > apport | arbitrage moteur/bouclier/armes/senseurs, pas tous à 100 % | délestage, recharge selon source réelle |
| Soute/arrimage | recul brutal, explosion, percussion | cargaison déplacée ou endommagée, sans création d'objet | stabiliser avant transfert, inspection physique |
| Équipage | blessure, décès, fatigue de scénario | compétences/ordres indisponibles, sauvetage contraint | relais avec PNJ réellement à bord, médecine, escale |
| Contamination | proie ou fret biologique non isolé | quarantaine, accès bloqué, éventuelle menace à bord | sas de confinement, débarquement sécurisé, intervention |

**Conception des pannes :** signaux précurseurs lisibles ; le joueur peut diagnostiquer et choisir une stratégie. Une panne ne tue pas instantanément sur un mauvais clic. Une coque immobilisée reçoit un état de dérive, balise et fenêtre d'intervention ; aucun « bouton rentrer à la base » gratuit. En mode survie extrême, un échec est possible après décisions et avertissements. La réparation nécessite une pièce localisée, du temps et un atelier/technicien réellement disponible. L'achat ne transfère aucun composant si cargaison pleine.

## 6. Les cinq voies de secours

1. **Déroutement vers port neutre** : port déjà dans le graphe accessible, conditions d'accueil, contreparties, réputation et délai.
2. **Assistance du Clan Ship** : uniquement si portée/communication/faction, quai disponible et navette réellement affectée ; cela peut exposer le clan.
3. **Interception d'un autre vaisseau** : SOS ou échange sans automaticité ; un secouriste peut exiger une faveur ou tendre un piège selon preuves et IA.
4. **Réparation de terrain / épave** : atterrissage forcé avec zone posable connue, collecte de pièces sur le terrain, retour à la coque puis décollage.
5. **Évacuation de personnes et abandon de coque** : navette d'extraction avec capacité limitée ; le navire reste une épave/épave dérivante repérable, sans transfert du reste de la soute.

**Règle anti-softlock :** toutes les crises donnent des options de décision visibles ; au moins une issue de scénario doit exister selon l'équipement et le terrain préparés. Cette issue peut être une défaite/reprise à un point sûr, pas une téléportation ni une récompense fictive. Tout secours a un coût, une provenance et un enregistrement une fois.

## 7. Monde vivant et réactions

- **Traces de propulsion :** une patrouille ne reconnaît le clan que si elle dispose d'une signature ou de témoins ; camouflage efficace et radios interrompues réduisent la fiabilité, pas l'existence physique des dégâts.
- **Routes de clan :** assistance, péages coutumiers, examens de passage et opportunités de recrutement conditionnelles. Un Yautja n'achète pas une amitié ou un acolyte.
- **Routes humaines :** convois, chercheurs, prisonniers, stations et stations abandonnées selon époque/source ; un signal n'est pas forcément hostile.
- **Routes sauvages :** dangers environnementaux et épaves ; la présence d'un Xénomorphe demande origine et vecteur plausibles, pas génération gratuite dans toute anomalie.
- **Routes interdites :** Bad Blood et Enforcers selon mandats, identité vérifiée et justice, et non simple curseur d'hostilité. Les ennemis peuvent garder rancune et revenir après réparation.
- **Rivalité persistante :** cible échappée du SYS-01 peut être transportée par son véritable vaisseau seulement si l'extraction de la cible et sa route sont prouvées. Le R5A de SYS-01 garde pour l'instant uniquement les terrains de région ; **une migration interplanétaire n'est pas livrée**.
- **Alliance chronologique :** Yautja connus disponibles dans leur période peuvent proposer chasse, assistance et fidélité après leurs missions de loyauté ; avertissement avant mission/rang qui ferme leur fenêtre, puis trace d'un héritier/vengeur distinct.

## 8. Classe, acquisition et identité des bâtiments

Chaque fiche de bâtiment relie **shipModelId** (modèle), **shipInstanceId** (coque unique) et **owner/rightsReceiptId** (preuve). À produire pour les coques réellement répertoriées : classes, dimensions et capacités sourcées ou estimées comme équilibrage. Un même modèle peut exister avec des dommages, équipages, teintes et cargaisons différents.

| Rôle jouable | Caractéristiques à paramétrer sans inventer des valeurs officielles | Acquisition / perte |
| --- | --- | --- |
| Éclaireur/chasseur personnel | agilité, propulsion, détection, cloak, soute légère, 1 sas opérationnel | rite/mission, concession de clan, fabrication ou achat si autorisé ; épave après destruction |
| Transport/chasse collective | capacité voyageurs/montures, médecine, hangar et sécurité | accord de clan, récompense de guerre, commerce justifié ; ne devient pas automatiquement propriété personnelle |
| Clan Ship | rayonnement, logistique, escadrilles, armements, quartiers de PNJ et table holo | mandat, fonction de clan, droit d'embarquement ; absence de titre de propriété gratuit |
| Cargo / navire neutre | masse, cargaison, sas, modules industriels, défenses partielles | commerce, prestation, prise licite confirmée et remise en état |
| Coque capturée | modules endommagés, pilotes manquants, droits contestés, remorquage | prise prouvée selon SYS-19 + justice, personnel et réparation ; sans ces étapes reste inaccessible |
| Épave récupérable | position, pression, rayonnement/contamination, pièces encore présentes | récupération pièce par pièce ; pas de vaisseau complet reçu automatiquement |

**Qualité / rang / stats :** chaque instance à acquérir recevra un rang d'accès, niveau d'usage, 0..100 de condition de ses modules (jeu, pas canon), vecteur de capacité (coque/énergie/accélération/senseurs/cloak/cargo/équipage/défense), masse, signature, entretien, pièces requises et modes d'obtention. Les valeurs devront venir du catalogue déjà existant ou d'un lot d'équilibrage sourcé, jamais de ce document en tant qu'assertion officielle.

## 9. Spécification d'interface et accessibilité

- **Pont de départ :** écran diegétique de prévol : appareil réel, droits, état des modules, manifestes, résolutions d'avaries, risques connus ; choix d'itinéraire et coût explicite.
- **Carte :** niveaux système/secteur/corps, silouettes de vaisseaux visuellement raisonnables, signaux classés et brouillés, route prévue vs réellement traversée, filtre contacts/épaves/chasses. Taille de l'icône décorrélée du collider.
- **Transit :** journal d'étapes, présence des PNJ à bord, jauges des modules présents, alarmes contextualisées, progression de réparation ; suspension cohérente au menu.
- **Crise :** compteur seulement si un danger temporel réel existe ; menace annoncée via HUD, sous-titres, code couleur *et* libellé, jouable sans audio.
- **Arrivée :** choix orbite/pad/sas selon types de corps. Station = arrimer, géante gazeuse = non atterrissable sans véhicule adapté ; ceinture = champs de navigation.
- **Accessibilité :** clavier/manette/tactile, lecture des commandes, focus, réduit mouvement, HUD lisible et sous-titres. Ne pas faire dépendre la réussite de SFX seuls.
- **Cinématiques :** véritables vues par coque, nombre de passagers visible si rendu, avaries et moteur conditionnels ; un cadrage temporaire ou décor CSS non validé n'est jamais enregistré « sprite 1:1 ».

## 10. Cinq scénarios de référence et conséquences

### A. Chasse normale avec retour
Prévol d'un chasseur dont la propriété est confirmée. Embarquement du joueur, de son outil et d'un acolyte consentant. Désamarrage, deux segments (nombre issu de la route réelle), passage de la carte locale à la route, arrivée à une station, débarquement puis chasse. Le trophée dans la soute n'est crédité qu'après extraction et retour. Si l'acolyte est resté au sol, sa présence ne suit pas le navire.

### B. Avarie et détour
Une interception endommage le propulseur et le capteur. Le joueur peut freiner, diagnostiquer, demander une escale neutre et réparer avec pièce payée/gagnée/volée selon contexte. Pendant l'escale, une mission de loyauté peut évoluer. Le voyage repris conserve le même tripId ou inscrit un segment successeur lié et reprend exactement les dégâts restants. Aucune réparation en ouvrant simplement la carte.

### C. Sabotage d'une coque hostile
Le combat de route provoque un abordage (propriétaire SYS-19) ; le chasseur quitte réellement son appareil, entre dans la cible, arme ou annule son sabotage, fuit, regagne son sas et s'éloigne. L'événement de route attend le retour prouvé ; les morceaux de soute restés à bord de la cible ne deviennent pas du butin. Après explosion effective, un champ de débris au bon secteur peut devenir un lieu de récupération, si un système d'épave est intégré.

### D. Secours avec capacité insuffisante
La propulsion cède à portée d'un secours de clan, mais la navette ne possède de places que pour une partie du groupe. Le choix du joueur détermine qui embarque, qui garde l'épave et quel équipement est laissé. Les blessés ne peuvent pas être « téléportés » au Clan Ship. Une mission de récupération et un registre d'équipage resté en arrière sont déclenchés.

### E. Voyage et fermeture d'une époque
Une opération spatiale est disponible alors que deux compagnons connus sont recrutables. Le joueur prépare un rite ou une opération à saut temporel, reçoit avant confirmation un avertissement des compagnons nommément affectés **dans les données effectivement connues**, peut annuler pour faire leurs loyautés ou lancer l'étape. Après le changement, les héros partis vers leur destin sont indisponibles ; le registre de loyauté et leur équipement restent tracés, et leur éventuel héritier n'est pas la même instance.

## 11. Ordre de réalisation avec critères d'acceptation

- **SYS02-R1A — Réconciliation :** tracer pour chaque opération V159, V87, V85, Clan Ship et SYS-19 le propriétaire des états, les ID, les révisions, les champs de la sauvegarde, les effets de fermeture d'onglet. Contrat de mapping documenté, **sans nouvelle save concurrente**.
- **SYS02-R1B — Départ/arrivée physique :** une seule liaison existante et un seul modèle de navire ; tests de sas et de quai, départ, approche, débarquement et retour réels. Ne pas équiper gratuitement un personnage. **Avancement partiel du 8 décembre** : [repli piloté sur la liaison V159](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md) et contrôles de sauvegarde/code, **sans vol orbital ni débarquement physique 1:1**. Le reste de R1B reste ouvert.
- **SYS02-R1C — Avarie/détour :** un cas jouable d'avarie propulsion, un port sûr prouvé, une réparation réellement consommée, reprise du bon itinéraire et contrôle d'absence de doublon. **Avancement partiel du 8 décembre :** [intégrité du vaisseau dérivée du combat, diagnostic, poussée limitée, balise](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md). Ne **pas** marquer une pièce réparée, un port desservi ou une avarie de propulseur isolée comme terminés.
- **SYS02-R1D-M — Maintenance d'urgence :** [kits originaux payés au véritable hangar du Clan Ship](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md), consommés une fois et liés à l'instance acquise, sur route ou au hangar. Cela ne remplace ni les modules d'avarie distincts, ni les sprites de réparation, ni les secours.
- **SYS02-R1D-I — Incidents :** brancher progressivement les 36 incidents V159 avec le système réellement concerné, sans attribuer automatiquement ressources/factions à un clic de texte. Le registre de production [SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv](SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv) conserve les 36 IDs et leurs sources V6, catégories de routes/délais actuels et précise pour chacun une mécanique 2D et deux conséquences **proposées mais non livrées**. Signaler précisément ceux qui ne sont encore que des choix narratifs et durées.
- **SYS02-R1E — Secours / épaves :** [spécification R1E détaillée](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md) : SOS non reçu par défaut, secours physique, extraction à capacité, repérage du reste du groupe, récupération, remorquage et épave visitable à la bonne position, droit de prise séparé. **Avancement partiel : [R1E-A radio jouable](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md), mais aucune véritable extraction ni mission physique de secours réalisée.**
- **SYS02-R1F — Chronologie / IA :** rumeur, signature, poursuite et fermeture de fenêtres de personnages ; avertissement de saut temporel avec présence unique.
- **SYS02-R1G — Art et gameplay :** assets par coque et module (poussée, avaries, sas, cockpit, atterrissage, intérieurs, effet de sortie atmosphérique), contrôles et sons, qualité 1:1 examinée individuellement.
- **SYS02-R1H — Recette :** tests unitaires + tests d'intégration/save + véritables parcours navigateur/contrôles et art, avec SHA et rapports. Ni build seul ni requêtes HTTP ne valent validation du voyage.

**Dépendances :** SYS-08 armes/modules, SYS-09 ressources, SYS-10 transports, SYS-16 chronologie, SYS-18 transitions, SYS-19 abordage ; poursuites inter-régions SYS-01 R5B/R6 encore à produire. Les PR #269 (propriétés/compagnons) et #270 (abordage) ne peuvent pas être assimilées à main tant que non fusionnées.

## 12. Matrice de QA et critères de non-régression

Voir [SYS02-MATRICE-QA-R1-20261208.csv](SYS02-MATRICE-QA-R1-20261208.csv) pour les cas détaillés. À minima :
- reprise de voyage après arrêt à chaque phase et après refus d'écriture ;
- autre save/propriétaire, ancien format, version future, mauvais shipId et mauvais tripId **refusés sans écrasement** ;
- deux validations du même choix/incidents/secours/prime = un reçu et une seule mutation ;
- embarquer 3 personnes dans capacité 2 = refus ; un animal/engin non chargé reste au sol ;
- manque de carburant/ressource = départ impossible, sauf ancien trajet déjà engagé avec son protocole de secours ;
- fermeture du jeu durant la fuite d'abordage puis reprise : pas d'échange de coques, pas d'explosion gratuite ;
- même route, même tirage de V159 sous même contrat ; temps de monde stable après alt-tab ;
- aucune fausse acquisition suite à un incident, ni réparation sans pièce, ni sauvegarde qui guérit ou ressuscite un allié ;
- nom/époque des compagnons validés avant un saut, avertissement avant le point de non-retour ;
- QA navigateur clavier/manette/tactile, performance, VFX/SFX, et validation artistique **distinctes**.

**Définition de fini R1 :** ce document + la matrice QA n'établissent qu'un audit et un plan de production. Le scénario A puis B doivent réellement fonctionner dans le jeu, sur des sauvegardes réelles, avant toute mention de « SYS-02 intégré ». Les scénarios C/D/E et les arts 1:1 demandent des lots supplémentaires.

## 13. État de preuve à la création de ce dossier

| Livrable | État |
| --- | --- |
| Audit des modules ci-dessus, état de main et séparation PR ouvertes | Réalisé par lecture ciblée des sources |
| Contrats, variantes, scénario de détour/secours/retour, matrice QA | Documentés (nouveaux) |
| Code TypeScript ajouté/modifié pour ces contrats | **Non** |
| Nouveau vaisseau/personnage/équipement réellement acquis | **Non** |
| Mise à jour de la sauvegarde SaveGame, UI ou moteur | **Non** |
| Tests automatisés de ce lot | **Non exécutés** (aucun code nouveau) |
| Recette navigateur et manette, certification art 1:1 | **Non exécutées** |
| Intégration de la PR #270 en main | **Non** ; projet distinct en brouillon au moment de la lecture |

Le carnet V159 et les manœuvres V87 existants conservent leurs propres preuves et limites, sans être renommés « voyage complet » par la seule rédaction du présent dossier.
