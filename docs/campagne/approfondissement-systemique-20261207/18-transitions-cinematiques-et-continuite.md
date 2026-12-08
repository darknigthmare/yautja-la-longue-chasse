# SYS-18 — Transitions, cinématiques et continuité physique

**Approfondissement R5 — 8 décembre 2026 :** [transitions, cinématiques et continuité](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) développe passages, propriétaires de sauvegarde, reprise, commandes et séquences conditionnées par l’issue réelle. Quatre parcours originaux, [protocoles](SYS18-PROTOCOLES-R5-20261208.json), [douze recettes non exécutées](SYS18-SCENARIOS-R5-20261208.json) et douze tâches ; [raccord commun SYS-02/SYS-10/SYS-18](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md). Les garanties V14 voisines ne sont pas attribuées automatiquement aux callbacks historiques.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** Chaque système doit joindre physiquement son entrée et sa sortie : extraction, chargement, décollage, déplacement à un autre étage, retour au foyer et véritable épilogue.

**Sources et points de raccord à vérifier lors de l'implémentation :** [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [GameClient.tsx](../../../app/game/GameClient.tsx) · [campaignWorldResumeV70.ts](../../../app/game/systems/campaignWorldResumeV70.ts) · [ship-level-design-v21.md](../../../docs/ship-level-design-v21.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. trigger : action visible du joueur à un lieu précis et préconditions validées
2. pretransition : sécuriser équipage, passagers, fret, statut de véhicule, objectifs et conditions d'alerte
3. handoff : fermer la scène propriétaire, enregistrer état avant chargement et figer les événements non confirmés
4. animation : exécuter séquence de sas, ascenseur, embarquement, sortie de grotte, décollage ou rite à vraie échelle
5. simulation : maintenir l'univers qui continue si une scène se déroule longtemps, mais contrôler le temps de cutscene
6. arrive : restaurer position, orientation, compagnons, équipement, blessure, véhicule et environnement
7. posttransition : ouvrir la scène avec objectifs/IA adaptés, éviter invulnérabilité ou téléportation injustifiée
8. report : remettre les preuves/trophées puis déclencher journal, récompense et contexte social
9. resume : reprendre après alt-tab, interruption, sauvegarde, changement de contrôleur ou retour d'instance

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Chaque transition possède fromSceneId, fromExitId, destinationSceneId, arrivalAnchorId et coordinateTransform lorsque projection change.
- Seuls les points d'entrée physiques connus permettent la sortie : porte, escalier, ascenseur, sas, navette, camp ou chemin lisible.
- Une cinématique d'explosion ne doit pas sauter la fuite si elle est jouable ; un écran de victoire ne remplace pas un embarquement.
- Les véhicules/compagnons ne sont pas téléportés avec le joueur s'ils n'étaient pas à bord.
- Échelle des vaisseaux, taille des personnages et perspectives correctes entre espace 2D et 2.5D ; jamais compresser un acteur pour tenir dans un décor.
- Les animations sont liées à l'état réel du système ; une coque intacte ne joue pas la cinématique de destruction complète.
- Les événements de progression passent par un reçu unique après une transition réussie ; protéger de crash/retour navigateur.
- Choix d'accélérer/skipper la cinématique conserve état résultant identique et n'offre aucune récompense supplémentaire.
- Menus pause et HUD utilisent le style diegétique de la campagne ; le moveset apparaît en pause pour les modes de combat.
- Compatibilité clavier/manette/tactile : interagir, maintenir, annuler, skipper, reprendre et lire sous-titres.
- La scène peut afficher des liens avec des personnages connus uniquement selon leur période et leur présence réelle.

## Résolutions, incidents et échecs

- **Issue :** Transition normale : équipe et cargaison transférées, scène destination initialisée une fois.
- **Issue :** Transition interrompue avant déclenchement : joueur reste au point de départ, aucune prime attribuée.
- **Issue :** Crash après checkpoint : reprise à un ancrage sûr avant/après transfert, sans état hybride.
- **Issue :** Extraction impossible : objectifs adaptés à évacuation secondaire ou échec, pas écran noir.
- **Issue :** Cinématique évitée par option utilisateur : tous les événements identiques à la lecture intégrale.
- **Issue :** Fin ouverte : possibilité de rester explorer/retourner mission si les conditions et le lore le permettent.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- transitionId, currentSceneId, exitId, arrivalAnchor, transferManifest, pendingCinematicId.
- receiptCommitted, cutsceneVariant, sceneSideEffects, groupState, vehiclePosition, worldTime.
- checkpointVersion, resumePhase, assetAvailability, presentationAccessibility.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Transitions dédiées par famille de portes/sas, puits, vaisseau, véhicule, sol de planète, cérémonies, ruines et arènes.
- Animations de mise en place, fumées/vibrations/rotors, communication entre passager et pilote et raccord de cadrage.
- Cadrage cinématique conditionnel, sous-titres, SFX/MUS, variations météo/état de coque/alarme et rythme sans perte d'orientation.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Après une expédition, le chasseur transporte un trophée et un allié blessé jusqu'au sas. La séquence montre réellement leur embarquement ; si la navette est trop petite, le cargo reste au sol et une mission de récupération est ouverte. Le débrief se joue au retour, pas au départ du terrain.

## Recettes de vérification / définition de fini

- [ ] **SYS-18-QA-01 :** Une extraction hors du sas correct échoue lisiblement sans distribuer de butin.
- [ ] **SYS-18-QA-02 :** Relancer une cutscene déjà jouée n'augmente ni le rang, ni les stocks, ni la réputation.
- [ ] **SYS-18-QA-03 :** La reprise après fermeture lors de l'embarquement conserve seulement les objets physiquement chargés.
- [ ] **SYS-18-QA-04 :** La suppression volontaire d'une cinématique n'altère pas l'issue de mission.
- [ ] **SYS-18-QA-05 :** L'ascenseur et la grotte traversent exactement l'étage/région attendu, dans les deux sens.
- [ ] **SYS-18-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-18-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
