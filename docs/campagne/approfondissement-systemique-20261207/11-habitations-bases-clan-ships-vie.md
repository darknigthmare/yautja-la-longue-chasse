# SYS-11 — Habitations, bases et Clan Ships — lieux vivants et vulnérables

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R3 du 8 décembre :** [lieux, services, personnel et incidents](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md), [six profils fonctionnels de service](SYS11-SERVICES-R3-20261208.json) et [12 recettes non exécutées](SYS11-SCENARIOS-R3-20261208.json). Les profils réemploient des espaces identifiés et ne créent pas six pièces ; vaisseau personnel et Clan Ship conservent leurs plans et propriétaires distincts. [Raccords communs R3](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md).

> **Périmètre et priorité.** Les bases, maisons et navires ne sont pas des menus de décoration mais des lieux avec habitants, capacités, services, circulation, maintenance, ressources et risque d'attaque.

**Sources et points de raccord à vérifier lors de l'implémentation :** [clanShipInterior.ts](../../../app/game/systems/clanShipInterior.ts) · [clanShipOperations.ts](../../../app/game/systems/clanShipOperations.ts) · [clan-ship-operations-residence-qa-20261108.md](../../../docs/clan-ship-operations-residence-qa-20261108.md) · [HOMEWORLD-CODEX-V64.md](../../../docs/HOMEWORLD-CODEX-V64.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. claim : obtenir une habitation, un droit de construction, un hangar ou une coque de clan par rang/quête/héritage
2. survey : choisir parcelle/volume, chemins, accessibilité, infrastructures et enjeux géographiques
3. build : chantier, plans, matériaux, ouvriers et sécurité ; transformations visibles dans le monde
4. assign : affecter PNJ, compagnon, gardes, montures, ateliers et quartiers à des places réelles
5. operate : habitation, repos, soins, forge, stockage, communication, cartes, trophées, départ en mission
6. upgrade : augmenter capacité, blindage, ateliers, hangar, laboratoire, tours, chambres et corridors
7. incident : visite, conflit, intrusion, vol, panne, incendie, siège, dépressurisation, infestation
8. defend : alarme, fermeture cloison, sortie des gardes, évacuation des civils, lutte contre les dégâts
9. repair : transport des matériaux, ouvriers, temps, remise en service et réouverture des trajets
10. relocate / succession : déménagement, transfert de propriétés, héritage, retraite, abandon ou destruction

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Conserver le plan du vaisseau V21 : salles fonctionnelles, puits, sas et parcours physique, ne pas déplacer les services derrière des boutons.
- Les quartiers d'un compagnon exigent recrutement et affectation ; pas de cabine d'un héros encore inconnu ; la capacité de Clan Ship ne recrute personne.
- Les volumes accessibles, portes, étages et collision correspondent aux visuels ; une entrée ouvrable doit mener à un lieu traversable.
- La maison du joueur, le navire personnel et le Clan Ship ont des propriétaires, règles d'accès, coffres et infrastructures différents.
- Véhicules et montures sont stockés dans hangars/écuries compatibles, visibles, avec cargaison et occupants assignés.
- Règles de personnel : présence, faction, métier, quart, maladie/blessure, salaire/service si pertinent et repos ; pas de PNJ holographique gratuit.
- Les dégâts de base entraînent des fonctions limitées : armurerie inaccessible, atelier ralenti, dépôt détruit, défense coupée.
- Un trophée accroché n'est pas consommé par l'exposition ; son identité et sa provenance restent traçables.
- Les habitants réagissent aux ordres de guerre, mauvais ravitaillement, incidents et décès ; les services ne restent pas parfaitement opérationnels sans personnel.
- Un Clan Ship opérationnel supporte carte holographique, missions, délégations, hangar, sas, ponts et quartiers sans remplacer le vaisseau personnel.

## Résolutions, incidents et échecs

- **Issue :** Construction achevée : pièces et services débloqués après chantier visible et reçu de dépense.
- **Issue :** Base endommagée : fonctions dégradées, missions de réparation et schéma intérieur mis à jour.
- **Issue :** Attaque repoussée : survivants, dégâts, honneur, stocks perdus et réaction du clan.
- **Issue :** Défense échouée : évacuation, capture/occupation, récupération de survivants et contre-attaque.
- **Issue :** Transfert d'occupant : une seule chambre active ; son ancienne chambre peut rester réservée mais vide.
- **Issue :** Navire capturé/abandonné : statut de propriété et hangar transférés sans conserver deux instances occupées.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- siteId, ownerClan, propertyRights, plotGeometry, structureModules, roomLayoutVersion, entryExitIds.
- staffAssignments, residences, defenseRoster, storedItems, trophies, cargoCapacity, vehicleHangarSlots.
- buildingDamage, siegeState, incidentQueue, repairJobs, accessControl, serviceAvailability, inheritancePlan.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Intérieurs 2.5D multi-niveaux cohérents : entrées, portes, niveaux, habillage d'atelier, quartiers, hangars et silhouettes de PNJ.
- Habitants avec cycles de marche, stationnement, activité, interaction, évacuation, blessure et retour de mission.
- SFX moteurs/coque/forge/système d'alarme, VFX incendie/dépressurisation/panne, HUD diegétique de commandes.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Une attaque frappe les hangars du Clan Ship pendant que le joueur chasse. Au retour, le navire est endommagé, certains compagnons sont hospitalisés, deux montures évacuées et un atelier fermé. Le joueur doit sécuriser le bord et lancer des réparations physiques.

## Recettes de vérification / définition de fini

- [ ] **SYS-11-QA-01 :** Un PNJ affecté à la salle des commandes ne se dédouble pas dans une garnison distante.
- [ ] **SYS-11-QA-02 :** Un dépôt détruit retire effectivement des ressources disponibles aux ateliers.
- [ ] **SYS-11-QA-03 :** Un escalier/ascenseur relie exactement les étages indiqués, sans porte qui téléporte à travers le bâtiment.
- [ ] **SYS-11-QA-04 :** Après rechargement, tous les dégâts et travaux inachevés sont encore présents.
- [ ] **SYS-11-QA-05 :** Une chambre n'apparaît pas avant le recrutement de son occupant, conformément à l'annexe compagnons.
- [ ] **SYS-11-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-11-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
