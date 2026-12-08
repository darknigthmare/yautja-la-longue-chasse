# SYS-17 — Furtivité — suspicion, recherche et poursuite

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R2 du 8 décembre :** [messages, recherches, renforts finis et conséquences](SYS17-ALERTES-RECHERCHE-R2-20261208.md), [quatre réseaux de conception](SYS17-RESEAUX-R2-20261208.json) et [12 recettes non exécutées](SYS17-SCENARIOS-R2-20261208.json). Le réseau général reste à implémenter ; les radios locales et exercices existants conservent leurs comportements attestés. Les raccords avec la perception, les quêtes et les forces figurent dans le [lot commun R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md).

> **Périmètre et priorité.** La furtivité est une chaîne d'informations ennemies, pas un interrupteur invisible/visible : la nature de la preuve et sa diffusion changent le niveau d'alerte et les conséquences de mission.

**Sources et points de raccord à vérifier lors de l'implémentation :** [clan-war-stealth-reconciliation-local.md](../../../docs/clan-war-stealth-reconciliation-local.md) · [shipBoardingV1.ts](../../../app/game/systems/shipBoardingV1.ts) · [MISSIONS_TEMPS_REEL_20261206.md](../../../docs/campagne/MISSIONS_TEMPS_REEL_20261206.md) · [huntSystems.ts](../../../app/game/systems/huntSystems.ts). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. calm : routines et angles de vue normaux, réseau d'alerte intact ou localement coupé
2. interest : son, silhouette, vibration, chaleur, mouvement de porte ou changement de routine
3. suspicion : inspection et recherche orientée vers la dernière preuve, pas vers la position actuelle secrète
4. alertLocal : confirmation près du témoin avec transmission non encore effective
5. alertShared : relais, alarmes, communications, capteurs, réorganisation et renforts
6. hunt : fouille de zone, caméras, pièges, couverture tactique et poursuite vers la dernière position fiable
7. breakContact : camouflage, contre-mesure, obstruction, diversion, élimination de capteur ou sortie de zone
8. standDown : suspicion en décroissance, gardes renforcés sur objectifs critiques mais pas de retour instantané
9. identified : le clan/biomask/équipement du Yautja a été reconnu par preuve crédible
10. aftermath : réputation, indices enregistrés, niveau de préparation du lieu pour prochaine visite

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Chaque observateur a cône de vision, seuil de détection, sensibilité chaleur/son/mouvement, mémoire et radio ; météo et obstacles modifient ces profils.
- Séparer suspicion numérique, preuve détectée, niveau d'alerte du groupe et identification réelle du coupable.
- L'alarme de couloir ne transmet pas automatiquement à toute une planète ; propager via réseaux et temps de réaction.
- Le camouflage Yautja varie selon sa génération/technologie, l'environnement, l'eau, les dommages, la durée et les émissions d'arme.
- Une neutralisation silencieuse peut produire un cadavre découvert plus tard ; la disparition d'une patrouille se remarque après ronde manquée.
- L'ennemi peut verrouiller sas, couper ascenseur, déployer détecteurs ou protéger son capitaine sans devenir omniscient.
- Les caméras et senseurs peuvent être sabotés, détournés, leurres ou détruits, créant une piste distincte de l'absence de signal.
- Une séquence commence furtive et devient combat ouvert au même endroit ; ne réinitialiser ni PNJ ni objectives ni zone.
- La réussite « non identifié » dépend de preuves réellement détruites ou absentes, pas du nombre de coups furtifs.
- Le biomask du joueur distingue vision tactique et preuve de détection adverse ; ne pas afficher la position secrète de tous les ennemis.

## Résolutions, incidents et échecs

- **Issue :** Infiltration parfaite : équipement souvent intact, pistes faibles, pas de vengeance sur un clan identifié.
- **Issue :** Infiltration découverte partiellement : sécurités durcies mais adversaire peut ignorer l'identité du Yautja.
- **Issue :** Alerte totale : renforts, verrouillage des sas, forte résistance, poursuite à l'extraction.
- **Issue :** Système de communication coupé : alerte limitée à la zone malgré combat local.
- **Issue :** Cadavre trouvé après départ : investigation différée et réputation affectée si l'identité est prouvée.
- **Issue :** Fausse alerte : retour progressif aux rondes, traces retenues dans mémoire locale de sécurité.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- alertCellId, observerId, lastEvidence, confidence, lastKnownCoordinates, lastSeenTimestamp.
- sensorNetworkState, alarmState, identifiedFactionId, radioLinkStatus, searchPatrolPlan.
- stealthRatingByMission, witnessIds, delayedDiscovery, factionSecurityHeat, escapePursuitFlags.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Camouflage multi-technologies avec apparition, extinction, panne, entrée/sortie d'eau et distorsions par orientation.
- Lumières d'état, alarmes, projecteurs, recherches animées, drones et VFX de signal radio local.
- UI discrète : indicateur de suspicion, zone recherchée, dernier contact, risque de détection, sans interface cyber-humaine hors lore.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur entre dans un navire via sas de maintenance. Un garde entend un choc et fouille, sans détecter le chasseur. Plus loin, une caméra capte sa silhouette mais sa liaison a été coupée ; lorsque l'équipage découvre une autre preuve, l'alerte s'intensifie sans connaissance exacte de son identité.

## Recettes de vérification / définition de fini

- [ ] **SYS-17-QA-01 :** L'IA ne vise pas le joueur à travers une paroi après rupture de contact.
- [ ] **SYS-17-QA-02 :** Couper le réseau radio avant une attaque maintient l'alarme locale, même si d'autres gardes entendent les tirs.
- [ ] **SYS-17-QA-03 :** Passer en assaut frontal n'efface pas les caméras détruites ni les patrouilles déjà neutralisées.
- [ ] **SYS-17-QA-04 :** Un garde identifiant un clan puis étant tué sans transmission ne déclenche pas l'identification globale.
- [ ] **SYS-17-QA-05 :** Recharger avant découverte retardée ne fait pas disparaître les preuves posées dans le niveau.
- [ ] **SYS-17-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-17-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
