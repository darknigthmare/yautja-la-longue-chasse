# SYS-13 — IA, écosystèmes et mémoire des adversaires

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R2 du 8 décembre :** [perception, groupes, populations et mémoire écologique](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md), [six profils fonctionnels rattachés à des références existantes](SYS13-PROFILS-R2-20261208.json) et [12 recettes non exécutées](SYS13-SCENARIOS-R2-20261208.json). Les profils ne sont pas six nouvelles espèces et ne sont pas importés par le runtime. Les raccords avec les quêtes, routes et alertes figurent dans le [lot commun R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md).

> **Périmètre et priorité.** La faune, les humains et les Yautja rivaux doivent avoir des objectifs, des moyens et une mémoire locale ; chaque interaction change leurs choix au lieu de déclencher une simple boucle spawn/attaque.

**Sources et points de raccord à vérifier lors de l'implémentation :** [huntSystems.ts](../../../app/game/systems/huntSystems.ts) · [ecologyV8.ts](../../../app/game/ecologyV8.ts) · [clanWarEnemyProfilesV126.ts](../../../app/game/systems/clanWarEnemyProfilesV126.ts) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. ambient : routine habitat, itinéraires et besoins à une heure donnée
2. perceive : vision, odorat, chaleur, vibration, bruit, ondes/détecteur, portée et obstruction propres à l'espèce
3. assess : classifier stimulus, danger, source connue, faim, ordre de chef et sécurité de groupe
4. react : surveiller, approcher, appeler, avertir, fuir, menacer, poursuivre, tendre une embuscade ou combattre
5. coordinate : transmettre signal, recevoir renforts, partager traces et agir selon hiérarchie/faction
6. recover : chercher refuge, soigner, se nourrir, défendre jeunes, rétablir patrouille ou réorganiser la meute
7. remember : stocker dernier contact et identité probable, dégâts observés, itinéraire sûr ou secteur dangereux
8. adapt : changer stratégie de défense, route, équipement de détection ou horaire selon expériences plausibles
9. decay : oubli partiel de suspicion, migration naturelle, renouvellement de troupeaux et réorganisation
10. persist : enregistrer événements remarquables et état agrégé hors zone, restaurer à la reprise

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Une espèce possède perception, locomotion, niche écologique, rythme circadien, comportement social, reproduction/territoire si approprié et ressources alimentaires.
- L'IA n'accède pas à la position exacte d'un Yautja camouflé par magie ; elle s'appuie sur traces/sources crédibles et un niveau d'incertitude.
- Les humains coordonnent radio, équipes, couvert, munitions, peur et doctrine ; les Yautja disposent de coutumes, équipement et expérience propres.
- Les prédateurs peuvent chasser des proies indépendamment du joueur, avec ressources limitées et états de population suivis à coût contrôlé.
- Une meute protège son territoire ou ses petits, mais ne poursuit pas indéfiniment hors de son écologie.
- La recherche a une propagation locale déterministe, puis un réseau d'alertes avec temps de transmission, appareil et contre-mesures.
- Les blessures modifient comportement, vitesse, propension à fuir et taux de réussite ; la cible ne retrouve pas tout à chaque chargement.
- Le camouflage et la météo modifient détection de façon continue selon les capteurs plutôt que de rendre systématiquement invisible.
- L'IA hors champ est simulée par pas agrégés ; toute réapparition respecte population, blessures, position plausible et timeline.
- Un PNJ social conserve connaissances réelles des actions du joueur et ne livre pas dialogue de familiarité non acquise.

## Résolutions, incidents et échecs

- **Issue :** Proie blessée échappée : migration, changement de tanière, nouvelles traces de blessure et comportement plus prudent.
- **Issue :** Base ennemie attaquée : patrouilles renforcées et détecteurs adaptés, puis retour graduel au calme si aucune nouvelle preuve.
- **Issue :** Chaîne alimentaire perturbée : déplacement temporaire de troupeaux ou hausse d'activité de prédateurs.
- **Issue :** Chef abattu : panique, regroupement sous second ou fragmentation selon culture/espèce.
- **Issue :** Signal d'alarme neutralisé : une troupe distante ignore l'incident jusqu'à une découverte crédible.
- **Issue :** Fausse piste suivie : perte de temps ennemie et occasion de fuite, sans intelligence artificielle omnisciente.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- actorSpeciesId, groupId, territoryId, populationCount, migrationRoute, hunger, weatherInteraction.
- perceptionProfile, suspicionLevel, lastKnownTargetPosition, certainty, observationExpiry, alertPropagation.
- woundMemory, factionKnowledge, leaderId, patrolPlan, ecologicalResources, spawnSeedVersion.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Cycles animation de repos, inspection, chasse, troupeau, intimidation, fuite, attaque, soin et migration.
- VFX de signal, traces fraîches/anciennes, camouflages perturbés, perception visuelle et respiration selon biomes.
- SFX de communication et vocalisations différenciées, indices de recherche sans HUD qui révèle omniscience.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Une escouade humaine trouve un cadavre près d'une station. L'alerte reste locale tant que sa radio ne fonctionne pas. Après deux rencontres, l'ennemi place des capteurs thermiques sur la route habituelle du chasseur ; le joueur peut les contourner, les désactiver ou changer de terrain.

## Recettes de vérification / définition de fini

- [ ] **SYS-13-QA-01 :** L'ennemi perd la localisation exacte après rupture de perception et ne continue pas à viser à travers les murs.
- [ ] **SYS-13-QA-02 :** Un prédateur déplacé hors d'une zone conserve son identité et n'est pas réinstancié au même nid.
- [ ] **SYS-13-QA-03 :** L'alerte se propage seulement si radios/vocaux/liaisons fonctionnent.
- [ ] **SYS-13-QA-04 :** Une espèce nocturne change de routine à la tombée de la nuit.
- [ ] **SYS-13-QA-05 :** Un monde rechargé conserve chef abattu, troupeaux déplacés et patrouilles modifiées.
- [ ] **SYS-13-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-13-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
