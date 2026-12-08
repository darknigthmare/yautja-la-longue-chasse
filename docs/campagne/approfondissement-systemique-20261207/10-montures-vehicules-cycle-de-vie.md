# SYS-10 — Montures et véhicules — acquisition, transport et pertes

**Approfondissement R5 — 8 décembre 2026 :** [montures, véhicules et récupération](SYS10-MONTURES-VEHICULES-RECUPERATION-R5-20261208.md) développe acquisition, aptitude, gabarit chargé, stationnement, incidents et retour réel. Quatre parcours originaux, [profils fonctionnels](SYS10-PROFILS-R5-20261208.json), [douze recettes non exécutées](SYS10-SCENARIOS-R5-20261208.json) et douze tâches ; [raccord commun SYS-02/SYS-10/SYS-18](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md). La reprise montée, le remorquage territorial et les capacités générales restent des exigences à produire selon les limites auditées.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** Chaque monture et machine est un objet ou individu persistant dont le cycle complet va de l'obtention à la retraite, en passant par le dressage, le transport et les dangers du terrain.

**Sources et points de raccord à vérifier lors de l'implémentation :** [README.md](../../../docs/campagne/mobilite/README.md) · [INDEX.md](../../../docs/campagne/mobilite/INDEX.md) · [CHENIL_SPECIALITES_V147.md](../../../docs/campagne/CHENIL_SPECIALITES_V147.md) · [clanShipDocking.ts](../../../app/game/systems/clanShipDocking.ts). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. discover : repérer espèce, individu, machine, rôle et provenance par biome ou fournisseur
2. obtain : capturer/approcher/dompter selon espèce ; acheter, construire, gagner, emprunter, hériter, voler selon règles
3. bond / certification : établir confiance BOND, entraînement, restrictions de rang, permis d'accès ou conduite
4. saddle : préparation, équipement, harnais, monture, attache, carburant, énergie, charge, cavalier compatible
5. travel : navigation sur les routes correspondantes, accélération/freinage, sauts, franchissement, pente et risques
6. action : poursuite, combat monté, franchissement d'obstacles, embarquement et transport de blessés
7. parking : écurie, garage, station de planète ou hangar du Clan Ship ; localisation conservée
8. incident : peur, chute, maladie, attaque, dégâts coque, panne, manque d'énergie, capture ou disparition
9. retrieve : suivi par balise, appel, réparation terrain, remorquage, mission de sauvetage
10. retire : transfert de propriétaire, reproduction/dressage si approprié, démantèlement, mort naturelle ou mise au repos

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Distinguer monture vivante, drone, engin terrestre, appareil volant, navette et vaisseau : stats communes mais besoins/fonctions spécifiques.
- Fiche exhaustive : id instance, origine, espèce/modèle, classe, niveau, rang requis, rareté, loyauté/BOND, santé/durabilité, vitesse, accélération, charge, hauteur/largeur, endurance/énergie, signature, terrain accessible, armes, sièges, coût d'entretien, capacité de cargo.
- Routes : pied, monture seule, véhicule large, terrain traversable sans piste, voie aérienne si permise ; refus visible avec itinéraire de contournement.
- Un cavalier modulaire épouse la selle et le centre de masse de la monture : contacts mains/pieds et pivots mesurés par gabarit.
- Combats montés, changement de direction, vol, saut, chute et charge ont des anims synchronisées ; pas de corps Yautja rigide collé au dos.
- Une monture vivante a faim, peur, fatigue, blessures, tempérament, attraction/répulsion et mémoire de dressage ; un véhicule a entretien, carburant, dommages et pilotage.
- Le transport spatial doit vérifier dimensions, sièges, arrimage, modules de soute et biosécurité ; gros véhicule = cargo adapté.
- Un engin garé sur une planète n'apparaît pas miraculeusement sur le monde natal ; il a une mission de rapatriement.
- La possession du véhicule et le droit d'utiliser l'engin sont distincts en cas de prêt, clan, mission ou capture.

## Résolutions, incidents et échecs

- **Issue :** Monture effrayée : elle peut s'échapper, rester localisable puis revenir avec dressage ou poursuite.
- **Issue :** Véhicule immobilisé : panne réparable sur place, remorquage ou abandon de pièces avec marqueur d'épave.
- **Issue :** Blessure en course : chute animée, dégâts aux occupants et changement de stratégie.
- **Issue :** Vol/prise : propriétaire et marqueurs de possession mis à jour, réputation affectée si nécessaire.
- **Issue :** Animal mort : archive, monture non sélectionnable et éventuelle filiation selon lore/spécificité d'espèce.
- **Issue :** Véhicule livré au garage : restauration seulement après transport et entretien effectués.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- mountVehicleInstanceId, modelSpeciesId, acquisitionMethod, tier, ownerRights, rankReq, rarity.
- positionPlanetRegion, parkingSpot, cargoManifest, saddleRigId, riderIds, fuel, energy, health, condition.
- bond, temperament, training, hunger, morale, casualtyFlags, rescueBeacon, recoveryTaskId.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Monture et cavaliers à bonne échelle, animations par pose individuelle, perspective vraie, attaches, bride, selle et équipement séparé.
- Véhicules : vues entières et sous-ensembles (roues, propulseurs, portes, rampes), fumée, freinage, dérapage, incendie, tonneau si applicable.
- UI de garage/écurie : origine, niveau, stats, compatibilités de soute et localisation physique.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Après une chasse, le Yautja perd son destrier dans une tempête. La bête s'est cachée près d'un affleurement. Le joueur peut la retrouver par traces, l'apaiser et la soigner avant de l'embarquer dans un hangar compatible ; partir sans elle conserve sa position sur la planète.

## Recettes de vérification / définition de fini

- [ ] **SYS-10-QA-01 :** Changer de planète sans embarquer la monture laisse celle-ci au lieu exact où elle est garée.
- [ ] **SYS-10-QA-02 :** Une monture d'un gabarit trop petit refuse le cavalier grand sans artifice de réduction de sprite.
- [ ] **SYS-10-QA-03 :** Enregistrer pendant l'embarquement n'entraîne jamais la duplication de l'engin dans hangar et champ.
- [ ] **SYS-10-QA-04 :** Une monture blessée ne retrouve pas instantanément ses statistiques après changement de scène.
- [ ] **SYS-10-QA-05 :** Un véhicule volumineux emprunte une vraie route large ; les routes piétonnes l'arrêtent.
- [ ] **SYS-10-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-10-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
