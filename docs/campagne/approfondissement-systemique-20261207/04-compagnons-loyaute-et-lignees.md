# SYS-04 — Compagnons, acolytes, loyauté et lignées

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R6 — 8 décembre 2026 :** [Compagnons, loyauté, captivité et relève](SYS04-COMPAGNONS-LOYAUTE-CAPTIVITE-RELEVE-R6-20261208.md). Quatre parcours originaux et douze travaux développent accord et présence réelle, contrats de loyauté existants, soins, absence et captivité, retour et représentant distinct. Les [recettes SYS-04](SYS04-SCENARIOS-R6-20261208.json) et les [raccords communs](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md) restent à exécuter. Cette extension documentaire conserve les livraisons natives et branches voisines à leurs révisions épinglées ; elle ne les déclare pas nouvellement implémentées.

> **Périmètre et priorité.** Un compagnon n'est pas un bonus statique ; c'est un individu persistant avec son emploi du temps, ses obligations, ses relations et une existence dans la chronologie.

**Sources et points de raccord à vérifier lors de l'implémentation :** [COMPAGNONS_ET_ALLIES_PREMIUM.md](../../../docs/campagne/COMPAGNONS_ET_ALLIES_PREMIUM.md) · [CATALOGUE_COMPAGNONS.md](../../../docs/campagne/CATALOGUE_COMPAGNONS.md) · [WARP_UNIVERSE.md](../../../docs/campagne/WARP_UNIVERSE.md) · [clanShipOperations.ts](../../../app/game/systems/clanShipOperations.ts). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. rumor : apprendre l'existence d'un allié possible dans une période compatible avec sa continuité
2. encounter : rencontre, épreuve, aide, duel ou contrat ; aucune adhésion automatique après dialogue
3. recruit : consentement, rite ou accord, place disponible, droits d'accès, lien au clan, rôle défini
4. assignment : affectation à un navire, résidence ou mission ; identité physique unique entre modes
5. field : support concret au combat, chasse, pilotage, éclairage, soins, portage, sabotage ou conversation contextuelle
6. bond : développement de la loyauté par actions et missions à épisodes, désaccords, rivalités et histoires personnelles
7. crisis : blessure, capture, isolement, traumatisme, choix de camp, départ ou trahison selon personnalité
8. resolution : sauvetage, réconciliation, reconnaissance, transfert, héritage ou disparition liée à la timeline
9. afterlife : archives, trophées, quête de vengeance d'un parent/disciple et succession sans résurrection arbitraire

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Distinguer recrutement, affectation, rôle, disponibilité et apparition dans une scène ; un personnage n'est jamais dupliqué par un changement de mode.
- Chaque compagnon possède 2–5 épisodes de loyauté reliés à des étapes de progression, des lieux, des rencontres et une résolution non interchangeable.
- La loyauté est multidimensionnelle : confiance, respect, dette, intérêt de clan, désaccord ; éviter une jauge de cadeaux sans contenu.
- Chaque rôle dispose de statistiques, défauts, traits, équipement et pouvoirs traçables ; limites imposées par l'espèce et l'âge.
- La disponibilité dépend d'un intervalle de timeline ; un événement canonique peut retirer un compagnon du recrutement même si son affection est élevée.
- Un héros filmé n'est jamais remplacé par son avatar de chronique Warp ; les versions alternatives restent des modes séparés.
- La quête d'un héritier est une identité distincte et ne récupère pas automatiquement les statistiques, souvenirs ou contrat du disparu.
- Les missions de loyauté comportent au moins une scène d'avant, plusieurs étapes terrain et une discussion/conséquence après.
- L'IA compagnon répond aux ordres de couvrir, soigner, défendre, tenir la position, revenir ou évacuer selon ses aptitudes et son code.

## Résolutions, incidents et échecs

- **Issue :** Loyauté renforcée : compétences / conversation / mission d'équipe débloquées à la bonne étape.
- **Issue :** Conflit non résolu : départ temporaire, refus d'ordre, duel ou mission personnelle suspendue.
- **Issue :** Blessure et capture : compagnon indisponible, mission de secours datée et risque de perte de matériel.
- **Issue :** Mort avérée : memorial, fin de présence et possibilité de nouveau personnage de lignée, sans clonage.
- **Issue :** Recrutement refusé : relation/rencontre persistante, autre voie plus tard si fiction le permet.
- **Issue :** Fin de disponibilité canonique : transition narrative, une explication in-world et fermeture du recrutement.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- companionId, continuityEra, recruitmentWindow, recruited, assignmentId, homeSlot, shipSlot, location.
- stats, archetype, loadoutPartIds, fatigue, woundFlags, relations, loyaltyArcFlags, vows.
- lastSeen, captureSite, rescueDeadline, finalFate, successorHookId, uniqueNpcInstance.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Portraits et gabarits modulaires avec visages Yautja non humanisés, équipement d'origine, teintes et prothèses.
- Animations de dialogue, marche, blessures, portage, conduite et comportements passifs propres à l'individu.
- Cabines, interactions de compagnie, liens d'équipage, scènes de loyauté, musique de confrontation et variations SFX.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Un héros connu est recrutable au début de la période spatiale puis rappelé par son clan ; le joueur perd sa disponibilité sans qu'il soit tué prématurément. Après son destin établi, un disciple de sa tribu demande une mission de vengeance avec une identité et un équipement autonomes.

## Recettes de vérification / définition de fini

- [ ] **SYS-04-QA-01 :** Recruter un héros puis avancer au-delà de son départ canonique ne fait pas réapparaître son instance.
- [ ] **SYS-04-QA-02 :** Deux joueurs locaux/instances ne dupliquent pas le même compagnon au Clan Ship et en mission.
- [ ] **SYS-04-QA-03 :** Échec de loyauté, repli et reprise à partir d'une sauvegarde conservent chaque relation et événement.
- [ ] **SYS-04-QA-04 :** Un compagnon blessé ne joue pas son animation de combat intacte et n'est pas affecté sur deux missions simultanées.
- [ ] **SYS-04-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-04-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
