# SYS-16 — Chronologie vivante — personnages, époques et héritage

**Approfondissement R4 — 8 décembre 2026 :** [chapitre détaillé](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) et [raccords carrière/rangs/époques](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md). Quatre parcours originaux en six phases, douze tâches et douze recettes de vérification complètent cette fiche. Les audits distinguent code inspecté, rapports de branches non fusionnées et conception à produire.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** Le temps de la campagne doit réellement influer sur les personnages, les événements, les vaisseaux et les opportunités, sans réécrire la destinée des œuvres ni mélanger réinterprétation et continuité principale.

**Sources et points de raccord à vérifier lors de l'implémentation :** [WARP_UNIVERSE.md](../../../docs/campagne/WARP_UNIVERSE.md) · [COMPAGNONS_ET_ALLIES_PREMIUM.md](../../../docs/campagne/COMPAGNONS_ET_ALLIES_PREMIUM.md) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [BIBLE_THE_PIT.md](../../../docs/the-pit/BIBLE_THE_PIT.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. initialize : époque de départ et fenêtre historique de la campagne, continuité choisie et règles d'avancement
2. advance : durée des voyages, opérations, repos, soins, construction, guerre et quêtes
3. schedule : plans des PNJ, saisons, événements d'une région, obligations de clan et disponibilité de missions
4. encounter : rencontre de personnage connu uniquement si vivant/présent et non engagé dans l'événement officiel incompatible
5. recruit : mission personnelle et disponibilité dans la fenêtre ; l'avatar chrono d'un mode séparé n'est pas le personnage vivant
6. deadline : départ obligatoire, mission interrompue, rappel de clan, migration ou événement historique à date logique
7. event : décès, changement d'alliance, catastrophe, transfert de commandement, naissance ou disparition selon source
8. legacy : introduction d'héritiers, disciples, membres du même clan ou vengeurs comme nouveaux individus
9. archive : registre d'événements datés et statut canon/original/alternatif de chaque scène
10. transition : nouvelle période, mise à jour des contrats, marchés, factions, lieux et dialogues sans casser les sauvegardes

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Exiger par personnage source, incarnation, continuité, période de vie, fenêtre de rencontre, fenêtre de recrutement, mobilité et destin connu.
- Une fenêtre historique est définie par les événements de la bible ; ne pas inventer une année officielle lorsque les sources sont ambiguës.
- Le joueur ne peut pas empêcher mécaniquement une scène canon déjà fixée dans la timeline principale ; les réécritures hypothétiques sont des modes alternatifs annoncés.
- Quand un personnage est absent lors d'un film, il est temporairement indisponible ; son retrait est expliqué, sans disparition silencieuse de l'inventaire de clan.
- Un personnage mort n'est pas recruté ultérieurement comme lui-même ; l'héritier possède nouvel id, traits, histoire et équipements compatibles.
- Le Warp comporte Expéditions, Chroniques cinéma et Réécritures : règles et récompenses isolées, pas de clonage d'acteurs dans la campagne.
- Vieillissement, convalescence et construction utilisent temps de monde ; le temps de menu/pause/réseau ne doit pas provoquer progression anormale.
- Le code d'honneur et les traditions peuvent évoluer par événements de clan mais ne deviennent pas arbitrairement identiques à un système moral humain.
- Personnages, trophées et technologies ne deviennent accessibles qu'après découverte et si leur période le permet.
- Éviter un « point de non-retour » silencieux : avertir les joueurs lorsqu'une longue mission risque de fermer une opportunité significative, sans spoiler le destin.

## Résolutions, incidents et échecs

- **Issue :** Personnage disponible : rencontre et recrutement selon récit, durée, rang et loyauté.
- **Issue :** Fenêtre close : mission passée à état indisponible, journal conserve la piste et explique le motif connu par le joueur.
- **Issue :** Décès canonique : fin d'instance vivante, hommage, héritier possible et nouveaux objectifs de clan.
- **Issue :** Modification originale du monde : conserve son histoire locale et respecte les événements officiels sans les écraser.
- **Issue :** Chronique alternative : simulation séparée sans import du même PNJ dans le roster.
- **Issue :** Époque avancée : stocks, factions, navires et dialogues mis à jour avec migration des identités persistantes.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- worldEraId, timelineDay, canonContinuityId, eventQueue, eventAppliedReceipts, characterLifeWindows.
- characterFateLedger, recruitmentHistory, clanSuccessors, gearEraUnlocks, eventObservers, factionEvolution.
- alternateSessionId, chronicleMode, branchIsolation, historicalFlags, pendingDeadlines.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Variantes d'âge, de masque, d'armure, de cicatrice, de rang et de prothèse pour les périodes connues.
- Transitions inter-époques en carte galactique, salle d'archives, cérémonie, cutscene et mémoire biomask.
- Codex chronologique qui indique sources, statut et informations découvertes sans divulguer le destin non encore appris.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Au début des aventures spatiales, un Yautja du cinéma est encore disponible. Le joueur accomplit sa mission de loyauté. Lorsqu'il répond à un appel qui mène aux événements de son film, son recrutement devient inaccessible. Des années plus tard, un survivant de sa tribu réclame la vérité et propose une chasse de vengeance.

## Recettes de vérification / définition de fini

- [ ] **SYS-16-QA-01 :** Un héros est recruté seulement pendant sa fenêtre et ne reste pas assignable après un départ historique obligatoire.
- [ ] **SYS-16-QA-02 :** Une mission terminée en mode Warp ne crée pas une seconde copie vivante du héros dans le Clan Ship.
- [ ] **SYS-16-QA-03 :** Avancer la période après capture d'un compagnon n'efface ni son dossier ni son statut de sauvegarde.
- [ ] **SYS-16-QA-04 :** Une action chronologique n'est appliquée qu'une fois, même après import/export de sauvegarde.
- [ ] **SYS-16-QA-05 :** Une source au statut « à confirmer » n'est jamais présentée comme une date canon certaine.
- [ ] **SYS-16-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-16-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
