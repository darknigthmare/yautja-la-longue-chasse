# SPEE V12 — Tickets missions, narration et expéditions 26
Suite phases 23–25. 30 tickets proposés, non exécutés. STORY/EXPEDITION/RITUAL/FACTION/DISCOVERY/EVENT sous QUEST pour suivi, avec dépendances transversales. P1 sauf intégrité P0 héritée et communautaire P2. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Les références Base et PR sont à vérifier avant implémentation.

| Ticket | Dépendance principale | Fichiers ou référence | Travail | Acceptation |
|---|---|---|---|---|
| QUEST-001 | PERSIST-004 | exoMissions.ts, exoMissionSession.ts | Machine d'états et RunId | Reprise à chaque étape, abandon sans crédit |
| QUEST-002 | QUEST-001 | exoMissions.ts | Cibles individuelles | Refuser substitution par autre individu de même niche |
| QUEST-003 | PERSIST-003 | exoCityRules.ts, galaxyRoutes.ts | Contrats et reçus | Rejeu après éviction sans double récompense |
| QUEST-004 | QUEST-001 | MissionHud.tsx | Journal et objectifs | Objectif accessible, reprise et indication refus |
| QUEST-005 | QUEST-003 | Base; exoMissions.json | Contrats chasse/secours/récupération | Source ou original explicite |
| STORY-001 | QUEST-001 | save.ts; biomaskCampaignV2 à localiser | Mémoire biomask et flashbacks | Identité souvenir, lecture unique, reprise |
| STORY-002 | STORY-001 | PR #465; campagne | Branches Bad Blood | Comparer trois fins déclarées avant ajout |
| STORY-003 | QUEST-001 | PR #472; campagne | Campagnes ruches | Comparer contrats et reine; préserver campagne |
| STORY-004 | STORY-001 | Base; catalogues campagnes | Adaptations films/comics/jeux | Continuité, scènes et droits; pas mélange silencieux |
| EXPEDITION-001 | QUEST-001 | SPEE_Audit_NMS_Expeditions_V120.md | Registre 23 familles | ID/version/alias Redux et sources à vérifier |
| EXPEDITION-002 | EXPEDITION-001 | SPEE_AAA_Contrat_Expeditions_V120.md | Run isolé et checkpoints | Reprise, expiration, archive et solo |
| EXPEDITION-003 | PERSIST-005 | EXPEDITION-002 | Manifest transfert récompenses | Prévisualisation, capacité, reçu unique |
| EXPEDITION-004 | EXPEDITION-002 | Annexes expéditions 01–23 | 161 étapes proposées | Validation par famille, aucun doublon de récompense |
| EXPEDITION-005 | NET-A03 | EXPEDITION-002 | Objectifs communautaires | Autorité serveur et alternative solo; dépendance NET-A03 issue audit 19 |
| RITUAL-001 | COMBAT-002 | PR #477,#479; exoHunt.ts | Rites et trophées | Comparer gestes, corde, soin; aucune duplication |
| RITUAL-002 | RITUAL-001 | exoBestiary.ts | Code honneur et protections | Cas proie digne/non digne, refus et journal |
| RITUAL-003 | QUEST-001 | Base; pyramides AVP | Initiation et rangs | Source par rite, variantes originales distinctes |
| RITUAL-004 | RITUAL-001 | residenceForgeV1.ts; TrophyHud.tsx | Exposition et mémoire | Propriétaire, provenance, objet unique |
| FACTION-001 | PERSIST-004 | warSiege.ts, clanDeck.ts | Identité clans et territoires | Droits et frontières persistants |
| FACTION-002 | FACTION-001 | exoCityRules.ts | Réputation et diplomatie | Transitions explicites, aucun crédit arbitraire |
| FACTION-003 | FACTION-001 | Base; PR #465 | Bad Blood, Enforcers et clans | Source et continuité, rôles originaux séparés |
| FACTION-004 | FACTION-002 | clanWarMultiplayerV126.ts | Guerres et alliances | Isolation campagne, autorité avant récompenses |
| DISCOVERY-001 | PERSIST-006 | planetJournal.ts, galaxyRoutes.ts | Atlas durable | Photos bornées distinctes des découvertes |
| DISCOVERY-002 | CAVE-003 | exoRuins.ts, exoRuinSession.ts | Archéologie et inscriptions | Lecture unique, identité site, provenance |
| DISCOVERY-003 | INDUSTRY-002 | spaceFinds.ts | Artefacts et épaves | Collecte idempotente et inventaire plein |
| DISCOVERY-004 | DISCOVERY-002 | Base; annexes Relics/Aquarius | Fossiles et collections | Source, espèce, lieu et variante originale |
| EVENT-001 | CLIMATE-003 | exoEvents.ts, exoEventSession.ts | Événements déterministes | Retour après expiration et éviction |
| EVENT-002 | QUEST-003 | galaxyRoutes.ts, starTraffic.ts | Rencontres galactiques | Seed stable, priorité et annulation |
| EVENT-003 | FACTION-004 | warSiege.ts | Crises et secours | Résultat unique, conséquences persistantes |
| EVENT-004 | EXPEDITION-005 | Annexes NMS; Base | Événements saisonniers | UTC, archive, solo et provenance |

## Contrat commun
Lire audits 06,07,09,10,19,20 et annexes expéditions. Ne pas confondre 23 familles documentaires et nombre officiel vérifié; 161 étapes proposées, alias Redux sans double crédit. Chaque mission a RunId, version, objectifs, conditions, cible, reçu, abandon et reprise; événements UTC distincts du temps simulation. Références officielles par ID Base, scène/page, continuité et droits; originaux distincts. Préserver solo et modes 2D/3D/PIT/RTS. Tests ciblés, SHA, rollback sur copie, feature flag, aucune fusion/déploiement. Total 104 tickets cumulés avec recouvrements; 1448 fiches et 135 fichiers inspectés inchangés.
