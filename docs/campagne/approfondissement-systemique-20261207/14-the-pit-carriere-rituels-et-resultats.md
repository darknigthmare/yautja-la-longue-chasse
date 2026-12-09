# SYS-14 — THE PIT — carrière, rivalités et lendemain des combats

**Approfondissement R4 — 8 décembre 2026 :** [chapitre détaillé](SYS14-CARRIERE-RIVALITES-RETOUR-R4-20261208.md) et [raccords carrière/rangs/époques](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md). Quatre parcours originaux en six phases, douze tâches et douze recettes de vérification complètent cette fiche. Les audits distinguent code inspecté, rapports de branches non fusionnées et conception à produire.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Opération transversale R7 — 8 décembre 2026 :** [parcours détaillé](INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md) développant des duels lisibles, une rivalité située, une responsabilité recevable et une relève qui conserve les identités. Huit moments jouables, trois approches, quatre issues et six tâches d’intégration appliquent les contrats des cycles ; ils restent à produire et ne remplacent aucun résultat natif ni mission historique. [Lot commun](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md).

> **Périmètre et priorité.** THE PIT doit exister comme lieu et carrière : inscription, préparation, spectacle, match, conséquences, récupération, progression et mémoire, sans forcer une mort définitive de campagne après un round perdu.

**Sources et points de raccord à vérifier lors de l'implémentation :** [BIBLE_THE_PIT.md](../../../docs/the-pit/BIBLE_THE_PIT.md) · [pitCombat.ts](../../../app/game/systems/pitCombat.ts) · [pitSave.ts](../../../app/game/systems/pitSave.ts) · [pitReplay.ts](../../../app/game/systems/pitReplay.ts). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. entry : entrée physique, contrôle d'accès, inscription, défi d'un rival, invitation ou tournoi
2. matchmaking : sélection d'opposant, rang, catégorie, lieu, équipe/tag si mode compatible et conditions particulières
3. training : préparation des movesets, calibration gabarit/arme, compagnons spectateurs et répétition
4. presentation : arrivée dans l'arène, introduction propre à la faction, tenue, posture, public et rituels
5. fight : rounds, phases, terrain/pièges, ressource, temps, attaques terrestres/aériennes, coups spéciaux, contre et fatalités réservées
6. intermission : soin autorisé, changement tactique/équipement entre matchs selon règlement, rivalité et réactions du public
7. verdict : victoire, défaite, forfait, disqualification, KO spécial, épreuve collective, finish d'équipe
8. exit : sortie physique, retour au vestiaire et restitution de l'équipement/rapport
9. career : rang, rivalité, défis, classements, récompenses, distinctions, blessures de carrière régies par mode
10. epilogue : rencontres hors arène, commentaires PNJ, missions de rival et invitations futures

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Respecter le moteur commun 60 ticks/s et les contrats de sauvegarde/replay déjà documentés ; ne pas réécrire les anciennes recettes de combat lors d'un nouvel ajout.
- Les 201 identités déclarées ne signifient pas 201 movesets complets ; conserver le statut de chaque variant/source.
- Différencier roster original de base et packs DLC sous franchises, avec héros de campagne et avatar joueur importé au bon gabarit.
- Les introductions, taunts, coups, air/crouch/grapples, outro, defeat, sélection/désélection doivent avoir leurs vrais assets et conditions.
- Les arènes ont hazards, limites et géométrie propre ; pas d'animation de décor déclarée si seul un concept existe.
- Matchs par équipes, tag-assist/switch, supers duo, finish d'équipe et bonus stages ont une règle d'accès et un mode vérifié distinct.
- Le règlement distingue duel de rite, tournoi sportif Yautja, chasse simulée, combat sans retenue et exhibition narrative.
- Les combattants en silhouette ne deviennent visibles que lorsqu'ils sont connus/débloqués, mais restent des identités non jouables si assets/movesets absents.
- Les succès de THE PIT ne délivrent pas automatiquement le rang rituel de campagne ; les deux dossiers sont liés par événements appropriés.
- Une défaite dans THE PIT ne doit pas tuer le compagnon de campagne sans règle explicite du mode et preuve d'issue.
- Fatalité, autodestruction, restriction et projection respectent lore, charge, cible, timing et règles de plateforme.

## Résolutions, incidents et échecs

- **Issue :** Victoire au tournoi : trophée, rang compétitif, dialogue, récompense et classement inscrits après verdict et remise.
- **Issue :** Forfait ou disqualification : défaite administrative et conséquences sans scène de meurtre fictif.
- **Issue :** Rival battu : possibilité d'épisode de carrière, défi revanche, changement de respect.
- **Issue :** Victoire tag : distinction du duo, attribution correcte des assistances et récompense unique.
- **Issue :** Défaite jouée : récupération au vestiaire et entretien, blessures régies par politique de mode.
- **Issue :** Boss vaincu : ending spécial ou cinématique, sans débloquer automatiquement tout le roster.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- fighterInstanceId, sourceRosterId, mode, stageId, bracketId, matchSeed, rulesetVersion.
- roundResults, rivalScores, history, injuryPolicy, unlockedSlots, rewardReceipts, championshipRank.
- animationProof, rosterAvailability, storyChronicleFlags, sidecarVersion, replayRecipeVersion.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Sprites UHD isolés par frame/pose, gabarit rig, vraie perspective, collisions/hitboxes et effets d'arme dédiés.
- Stages à parallaxe, interactions lisibles, effet de foule, cinématique de champion et sorties vestiaire.
- HUD de jeu plein écran moderne/diegétique, moveset en pause, séquences score sans imiter une page web.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur s'inscrit à une série de six combats. Il peut réparer son gauntlet entre deux matchs si le règlement l'autorise, se disputer avec un rival, gagner une distinction et quitter physiquement l'arène. Le rival propose ensuite une chasse hors The PIT.

## Recettes de vérification / définition de fini

- [ ] **SYS-14-QA-01 :** Un combat de tournoi joué puis relancé ne donne pas deux fois les mêmes récompenses.
- [ ] **SYS-14-QA-02 :** Un DLC non installé laisse silhouette et cadenas sans crash ni avatar générique réputé fidèle.
- [ ] **SYS-14-QA-03 :** Un replay enregistré avant une modification de moveset conserve ses recettes et la même issue.
- [ ] **SYS-14-QA-04 :** L'avatar joueur respecte les emplacements et proportions de l'équipement modulaire, en J1 comme J2 si pris en charge.
- [ ] **SYS-14-QA-05 :** Une sortie d'arène ramène le bon combattant dans le bon lieu, avec état de campagne inchangé si le match est non létal.
- [ ] **SYS-14-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-14-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
