# SYS-03 — Exploration planétaire — expédition et évacuation

**Approfondissement R1 — 8 décembre 2026 :** [expéditions multi-niveaux, routes, camps et dangers persistants](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), avec audit des modules réels, quatre parcours originaux et [12 recettes non exécutées](SYS03-SCENARIOS-R1-20261208.json). Voir les [contrats du lot parallèle](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md). Ce complément reste à implémenter.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Opération transversale R7 — 8 décembre 2026 :** [parcours détaillé](INT01-EXPEDITION-GROTTE-PISTE-SECOURS-R7-20261208.md) développant une annexe originale des Grottes Thermiques sur trois niveaux, avec pistes, voies alternatives, secours et retour chargé. Huit moments jouables, trois approches, quatre issues et six tâches d’intégration appliquent les contrats des cycles ; ils restent à produire et ne remplacent aucun résultat natif ni mission historique. [Lot commun](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md).

> **Périmètre et priorité.** Une planète est un territoire à explorer par routes et profondeurs réelles ; la découverte n'a de valeur que si son accès, son risque et son retour sont joués.

**Sources et points de raccord à vérifier lors de l'implémentation :** [ExplorationMap.tsx](../../../app/game/ExplorationMap.tsx) · [ExpansionExplorationMap.tsx](../../../app/game/ExpansionExplorationMap.tsx) · [HOMEWORLD-CODEX-V64.md](../../../docs/HOMEWORLD-CODEX-V64.md) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. survey : sonder surface, relief, atmosphère, signes vitaux, balises et dangers ; incertitude sur les données
2. loadout : respirateur si nécessaire, protections, cartes, explosifs d'exploration, cordages, consommables, monture et équipe
3. landing : reconnaissance du lieu, poser le navire et définir la sortie ainsi que les itinéraires d'extraction
4. outbound : marche, escalade, cavernes instanciées, ponts, ravins, torrents, déserts, couches de jungle, altitudes et embuscades
5. discovery : scanner, récolter, marquer/photographier/étudier, accéder à un PNJ, ruine, zone de chasse ou camp ennemi
6. camp : installation temporaire sûre ou non, soins, séchage de matériel, nourriture, sauvegarde sous condition et guet
7. crisis : tempête, glissement, crue, prédateur, perte de compagnon, chemin obstrué, équipement cassé
8. extract : revenir au point d'amarrage ou rejoindre une navette / balise secondaire justifiée
9. return : débarquement, remise des découvertes, reconstitution de carte et conséquences écologiques

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Échelle d'un adulte de référence, pieds au sol et cohérence de la projection 2.5D ; cartes régionales vastes sans miniaturiser personnages ou bâtiments.
- Routes classées à pied, véhicule large, monture, espace ouvert ; chaque accès a une largeur et un dénivelé réels.
- Les grottes, ruines et stations instanciées conservent leur entrée exact, la direction du retour et l'historique des accès entre étages.
- L'Elite endgame existe comme secteur distinct aux accès et dangers explicites, sans supprimer les régions normales.
- Une carte peut montrer la géographie sans révéler les créatures/ressources encore inconnues.
- La météo change réellement visibilité, déplacement, écoulement, feu, bruit, vol et état des routes.
- Balises et raccourcis ne doivent pas annuler le risque du trajet initial ; ils exigent découverte, activation et limites de sécurité.
- Compagnons et montures respectent le même système de chemins que le joueur ; sinon proposer un stationnement ou trajet alternatif.

## Résolutions, incidents et échecs

- **Issue :** Exploration achevée et extraction : découverte transférée au codex, réputation/clan selon valeur de l'information.
- **Issue :** Site trouvé mais non visité : balise sur carte seulement, pas accès à l'inventaire du donjon.
- **Issue :** Expédition coupée par tempête : camp improvisé, abri ou retrait par autre route.
- **Issue :** Terrain bloqué : passage creusé/corde/contournement, événement local conservé jusqu'à réparation naturelle.
- **Issue :** Mort/perte d'un éclaireur : mission de secours si survivant, preuve et tombe si mort, sans réapparition automatique.
- **Issue :** Ressource rare prélevée : état local de depletion/régénération, impact sur troupeaux et prédateurs selon l'écosystème.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- planetSeedAndGeneratorVersion, mapCellsDiscovered, regionGraph, entranceWorldCoord, undergroundInstanceState.
- routeObstacles, hazardTimers, campInventory, beaconActivation, discoveredResources, environmentTime.
- partyLocationAndCondition, vehicleParking, activeExtraction, recoveryObjective.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Parallaxes de grande échelle, entrées de grottes, contre-pentes, hautes montagnes, rivières, embâcles et transitions lisibles.
- VFX météo articulés à la physique : pluie sur armures, lave lumineuse, vapeur, sable, feuillage, variation du brouillard.
- Cartes à niveaux avec légendes par type de voie ; repères de traversée et échelle visuelle constante.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur atteint un ravin par la route des montures, traverse une grotte à trois niveaux, trouve un nid et subit une crue. Le chemin de retour devient dangereux ; il peut ouvrir une sortie haute ou attendre l'accalmie dans un camp préalablement préparé.

## Recettes de vérification / définition de fini

- [ ] **SYS-03-QA-01 :** Entrée d'une grotte → deux ponts → retour exact sur la carte, sans duplication de groupe ni saut spatial.
- [ ] **SYS-03-QA-02 :** Chaque région dispose d'au moins deux types d'événements et de chemins de retrait distincts selon les dangers.
- [ ] **SYS-03-QA-03 :** Une zone d'endgame non accessible ne bloque pas une quête de rang inférieur.
- [ ] **SYS-03-QA-04 :** En rechargement, point de chute d'un pont, camp, véhicule garé, matériaux prélevés et voie de secours sont identiques.
- [ ] **SYS-03-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-03-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
