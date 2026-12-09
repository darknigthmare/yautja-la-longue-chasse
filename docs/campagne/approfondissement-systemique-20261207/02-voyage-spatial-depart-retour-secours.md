# SYS-02 — Voyages spatiaux — départ, transit et retour

**Approfondissement R5 — 8 décembre 2026 :** [voyages, manifestes et secours](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) précise le parcours de chaque personne, coque et bien, la préparation, les arrivées partielles et les retours engagés. Quatre parcours originaux, [catalogue](SYS02-VOYAGES-R5-20261208.json), [douze recettes non exécutées](SYS02-SCENARIOS-R5-20261208.json) et douze tâches ; [raccord commun SYS-02/SYS-10/SYS-18](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md). Les contrats natifs V159 et voisins E/F2 sont distingués des nouvelles boucles à produire.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** Un déplacement spatial est un parcours dans un monde navigable et une opération logistique, non un bouton qui téléporte le joueur d'une planète à l'autre.

**Sources et points de raccord à vérifier lors de l'implémentation :** [GalaxyMapPanel.tsx](../../../app/game/GalaxyMapPanel.tsx) · [clanShipDocking.ts](../../../app/game/systems/clanShipDocking.ts) · [clanShipSpaceEncounter.ts](../../../app/game/systems/clanShipSpaceEncounter.ts) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Complément d'audit et production R1 — 8 décembre 2026

La version opérationnelle des contrats, des lacunes réelles, du parcours avec panne/détour/retour et des interactions avec les systèmes V159, V87, V85, Clan Ship et abordage est détaillée dans [SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md). Les [64 scénarios de QA](SYS02-MATRICE-QA-R1-20261208.csv) demeurent à exécuter. Les [36 incidents de route issus de V6 ont chacun un parcours physique et des conséquences proposées à produire](SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv), avec ID, source et état non terminé. Le [premier lot de code de retour piloté R1B](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md) utilise le carnet V159 sans attribuer une arrivée fictive ; il ne valide pas encore les secours ou l'atterrissage physique. [SYS-02 R1C](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md) enregistre désormais les pourcentages de coque issus d'un combat réel, le diagnostic, la stabilisation provisoire et la balise ; **aucune réparation de modules spécifiques ni sauvetage physique n'est déclaré livré**. Le [lot R1D-M](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md) ajoute des kits originaux achetés au hangar du Clan Ship avec de vraies marques et consommés une fois, sans déclarer les modules ni l'atelier 1:1 terminés. [R1E-A — console SOS radio jouable et conditionnée aux recrues réelles](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md) est le premier lot d'interaction codé ; **ce n'est pas une extraction**. [R1E-B — cotre de secours original, réservation et vol de simulation en segments](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md) est une verticale codée, sans extraction ni coque physique 1:1. [R1E-C1/D1 — commandes tactiques du cotre et sas procédural 2D, sans passagers](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md) complète le prototype. [R1E-C2/D2/E–I — secourir physiquement, remorquer et visiter les épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md) décrit le parcours de 13 phases et 25 QA restant à produire. Ne pas interpréter le carnet V159 de routes et ses 36 incidents comme une preuve d'atterrissage physique, de carburant, d'avaries et de secours entièrement joués.

## Contrat de parcours et machine d'états

1. preflight : vérifier carburant/énergie, atmosphère visée, intégrité, équipage, fret, cargaison dangereuse, rang/autorisation et destination
2. boarding : embarquer physiquement les occupants et véhicules ; verrouiller sas, rattacher cargos et rôles
3. launch : poussée, altitude, atmosphère et navigation locale ; prévenir collisions et zones interdites
4. orbitalInsertion : choix d'orbite et scan, repérage de trafic, dangers et stations accessibles
5. transit : carte galactique recalée à l'échelle du vaisseau, route, temps, événements, consommations et détours
6. encounter : interception, météo spatiale, signal de détresse, patrouille, chasseur rival ou anomalie ; choix combattre, fuir, négocier, aider
7. approach : ralentissement, autorisation/amarrage, sondage de zone ou descente atmosphérique
8. landing : approche pilotée ou assistée, sélection pad, exposition aux défenses, sortie de coque, séquence extérieure
9. return : remontée depuis le point terrestre, autorisation ou fuite, désamarrage et trajet vers un refuge
10. aftermath : réparation, indemnisation, contrôle de cargo, incidents d'équipage, carnet de navigation

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Vitesse, distances, empreintes et collisions déterminées par la classe, masse et propulseurs ; les icônes de carte ne sont pas à taille physique de planète.
- Distinguer propriétés théoriques du navire et état actuel : coque, boucliers, énergie, propulsion, senseurs, camouflage, armements, soutes et sas.
- Compagnon pilote peut aider, mais pas remplacer automatiquement le joueur ni exister physiquement sur deux scènes.
- Un vaisseau marchand, une station et un navire de clan ont des protocoles d'accès et une IA différents.
- Les événements spatiaux respectent une fenêtre temporelle de la timeline et la technologie/le réseau d'une époque.
- Réparation : pièce disponible, atelier/dock, durée, matériaux et personnel ; tous les dommages ne disparaissent pas en changeant d'écran.
- Camouflage et signatures thermiques/électromagnétiques doivent avoir des coûts ; un passage furtif préserve l'ambiguïté d'identité.
- Un trajet interrompu conserve son secteur, le cap, les dommages, le navire cible et les passagers ; aucune double livraison.

## Résolutions, incidents et échecs

- **Issue :** Atterrissage réussi : poser effectivement l'engin et ouvrir un accès au terrain prévu.
- **Issue :** Retour au port : débrief, taxes/frais si pertinentes, cargaison transférée, crochets de quêtes mis à jour.
- **Issue :** Atterrissage forcé : création de site d'épave cohérent, balise et activité de réparation/sauvetage.
- **Issue :** Vaisseau immobilisé : dérive, rationnement, abordage ou dépannage ; pas de soft-lock silencieux.
- **Issue :** Fuite / poursuite : adversaire peut suivre la signature, intercepter près d'un saut ou signaler le clan.
- **Issue :** Perte totale du navire : déclencher sauvegarde de survivants, détresse et mission de récupération si le mode le permet.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- shipInstanceId, hullParts, reactorState, propulsionState, fuelEnergy, weapons, armor, cargoManifest, dockingTarget.
- routeId, destination, waypoint, localOrbit, transitElapsed, eventSeed, shipSignature, pursuitHeat.
- crewAssignments, passengerIds, rescueBeacon, wreckEntityId, ownershipRights, repairsQueue.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Silhouettes externes par classes, vues de dos/face/profil pour entrée-sortie, échelles et cinématiques de descente.
- Passerelles, cockpits, rampes, sas, ponts et sons propres à chaque engin (blindage, moteur, pompe, dépressurisation).
- UI diegétique de cockpit : avaries localisées, plan route, cap, portée de senseurs, identité transpondeur, réserves.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Sur une route vers une réserve, la propulsion est endommagée pendant un affrontement. Le navire détourne son cap vers un port neutre, atterrit en urgence, puis le joueur doit ramener une pièce de réparation avant de reprendre sa chasse.

## Recettes de vérification / définition de fini

- [ ] **SYS-02-QA-01 :** Un voyage rechargé après interception retrouve le bon appareil, sa position, son carburant et ses poursuivants.
- [ ] **SYS-02-QA-02 :** Impossible de débarquer dans l'espace ou de récupérer le fret si le sas n'a pas été sécurisé.
- [ ] **SYS-02-QA-03 :** Le ratio navire/planète reste crédible en vue de carte et lors de la transition, sans réduire la surface navigable.
- [ ] **SYS-02-QA-04 :** Un atterrissage d'urgence dans un biome inaccessible ouvre une boucle de survie/évacuation valide.
- [ ] **SYS-02-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-02-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
