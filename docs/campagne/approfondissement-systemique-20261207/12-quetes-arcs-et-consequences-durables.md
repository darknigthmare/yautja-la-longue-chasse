# SYS-12 — Quêtes — arcs longs, embranchements et retours

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R2 du 8 décembre :** [arcs, issues partielles, remises et conséquences différées](SYS12-ARCS-CONSEQUENCES-R2-20261208.md), [quatre arcs originaux en 24 étapes](SYS12-ARCS-R2-20261208.json) et [12 recettes non exécutées](SYS12-SCENARIOS-R2-20261208.json). Ce complément distingue les fondations observées de la production future ; il ne remplace ni les 68 missions ni le programme des 40 quêtes biomask. Ses raccords avec l'écologie et les alertes figurent dans le [lot commun R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md).

> **Périmètre et priorité.** Une quête doit être un parcours narratif et mécanique complet, avec contexte, préparation, évènements, réactions, conclusion physique et conséquences différées ; les marqueurs ne remplacent pas le gameplay.

**Sources et points de raccord à vérifier lors de l'implémentation :** [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [QUETES_VIVANTES_20261109.md](../../../docs/campagne/QUETES_VIVANTES_20261109.md) · [QUETES_RETOURS_ET_ACCORDS_20261109.md](../../../docs/campagne/QUETES_RETOURS_ET_ACCORDS_20261109.md) · [MISSIONS_TEMPS_REEL_20261206.md](../../../docs/campagne/MISSIONS_TEMPS_REEL_20261206.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. offer : accroche PNJ/codex/rumeur/biomask, époque/rang/planète, enjeux et droit d'accès
2. brief : choix de dialogue et priorité, équipiers disponibles, point de départ, objectif principal et objectifs optionnels
3. travel : rejoindre le lieu physique et en subir les dangers du système associé
4. investigate/track : rechercher indices, proies, ressources ou ennemi sans transformer tout en quête de détective
5. execute : combat, chasse, aide, négociation adaptée, sabotage, récupération, escorte, duel, rituel ou infiltration
6. twist : renfort ennemi, choix de compagnon, cible qui fuit, révélation, crise environnementale
7. resolve : issue enregistrée selon objectif et actions réellement réalisées ; réussite partielle possible
8. extract : revenir au lieu de restitution, au sas, camp ou point de rencontre ; transport des prises
9. report : remise des preuves, dialogue/rite, accord ou jugement ; pas de succès sans retour requis
10. epilogue : conséquences immédiates et différées, réactions de PNJ, nouveaux contrats et accès

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Chaque quête a identifiant stable, arcs/étapes, prérequis, horodatage de disponibilité et condition d'achèvement définis par preuves.
- Les 68 fiches historiques de campagne conservent leurs identités et ordre narratif ; aucune mission inventée ne s'y substitue silencieusement.
- Les 40 quêtes biomask prévues distinguent lecture d'instants, identification de la menace, chasse/vengeance/honneur, retour et mémoire ; le cadavre n'est pas une récompense.
- Les quêtes de chaque région ont chaîne longue (préparation → terrain → cible → retour → épilogue) et étapes variées ; éviter 20 déclinaisons de « parler à X ».
- Choix de route/approche affecte patrouilles, preuves, alliés et ressources ; narration ne doit pas attribuer une issue incompatible avec actions réalisées.
- Les dialogues combinent personnalité, rang, clan, époque, historique des actions et état des compagnons ; éviter de faire réagir un PNJ mort.
- Les objectifs d'escorte/chargement exigent de transporter physiquement personnes ou objets ; fin immédiate par clic interdite.
- Une mission peut être acceptée puis abandonnée ; les événements qu'elle a déclenchés restent conservés selon leur nature.
- Les actions d'une mission ne délivrent pas automatiquement le rang ou le droit d'une autre ; chaque rite reste transaction distincte.
- Récompenses idempotentes, accessoires et cartes débloqués par conditions concrètes ; les tâches répétables doivent se déclarer explicitement comme telles.

## Résolutions, incidents et échecs

- **Issue :** Réussite complète : prix, honneur et suites validés après remise des preuves au bon destinataire.
- **Issue :** Réussite partielle : contact sauvé mais cargaison perdue, échec de prime sans annuler le récit de sauvetage.
- **Issue :** Échec : cible décédée, convois détruits, alliés blessés, information perdue ou route fermée ; le monde continue.
- **Issue :** Abandon : retours de donneur d'ordre, coût de réputation et possibilités de reprise selon l'époque.
- **Issue :** Victoire trop tardive : NPC déjà parti, un descendant intervient plus tard, sans changer l'histoire canonique.
- **Issue :** Objectif résolu autrement : l'IA et le journal reconnaissent une preuve alternative réelle, sans déclencher le script d'une scène non jouée.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- questInstanceId, sourceArcId, version, epochGate, stageIds, objectiveEvidence, visitedStages.
- decisions, characterReactions, targetFate, transportedEntities, rewardReceipts, assignedParty.
- afterEffects, worldFlags, availableFollowUps, delayedTriggers, dialogueConditions, logbookHistory.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Chaque quête a liste de personnages et variantes, décors, props interactifs, portraits, expressions, équipements propres et biomasks lisibles.
- VFX de preuve/mémoire, transition de scènes, entrée/sortie, transport d'objets, blessures et résultats distincts.
- Musique adaptative et vocalisations Yautja propres au rang et contexte, sous-titres et indications d'objectifs facultatives.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur lit les dernières images d'un biomask abandonné : son propriétaire a été abattu par un Bad Blood. Il recherche une piste, rencontre un ancien compagnon du défunt, chasse l'adversaire et ramène la preuve. L'assemblée juge l'acte ; un clan rival peut réagir plus tard.

## Recettes de vérification / définition de fini

- [ ] **SYS-12-QA-01 :** Un PNJ mort dans une étape précédente ne donne pas en personne le compte rendu final.
- [ ] **SYS-12-QA-02 :** La sauvegarde en milieu de mission et la reprise conservent exactement l'étape et les preuves.
- [ ] **SYS-12-QA-03 :** Une mission conclue par échec ne crédite pas le succès, même si le joueur arrive au point de débrief.
- [ ] **SYS-12-QA-04 :** Les quêtes secondaires peuvent déclencher un effet différé sans réexécuter la récompense initiale.
- [ ] **SYS-12-QA-05 :** Une mémoire biomask identifiée ne garantit pas la capture du coupable ni la récupération du trophée.
- [ ] **SYS-12-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-12-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
