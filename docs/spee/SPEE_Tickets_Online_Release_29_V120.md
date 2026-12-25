# SPEE V12 — Tickets réseau, cross-save et publication 29
Suite phases 23–28. 27 tickets proposés, non exécutés. SERVER/SYNC/CROSSSAVE/COMMUNITY/SECURITY sous ONLINE, RELEASE sous QA. P2 réseau sauf contrôles intégrité et autorité P0 avant activation; RELEASE transversal. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Fichiers repères à vérifier.

| Ticket | Dépendance principale | Fichiers ou référence | Travail | Acceptation |
|---|---|---|---|---|
| ONLINE-001 | QA-002 | campaignCoopNetV223.ts | Valider WebRTC existant | Deux navigateurs, NAT, fermeture, reconnexion; résultats SHA |
| ONLINE-002 | ONLINE-001 | campaignCoopLobby.ts, campaignCoopLobbyBrowser.ts | Salon SPEE 1–3 | Identité et invitation; solo indépendant |
| ONLINE-003 | ONLINE-002 | Expedition.ts | Prototype exploration commune | Même cellule, arrivée/départ, aucune écriture campagne implicite |
| ONLINE-004 | ONLINE-003 | exoHunt.ts | Combat coopératif | Validation contacts, latence, reprise |
| SERVER-001 | ONLINE-001 | clanWarMultiplayerV126.ts | Contrat autorité | Identité authentifiée, ownership, tick, révision, refus commandes invalides |
| SERVER-002 | SERVER-001 | clanWarMultiplayerPracticeV127.ts | Banc déterministe serveur | Comparer résultats local/serveur; campagne isolée |
| SERVER-003 | SERVER-001 | transport à sélectionner | Prototype serveur autoritaire | Mesures latence, charge, coût; aucun fournisseur imposé |
| SERVER-004 | SERVER-003 | FLEET-004 | Guerres interclans | Autorité résultats et reçus uniques |
| SYNC-001 | SERVER-003 | starCatalog.ts, frontier.ts | Réplication par cellule | IDs stables, snapshots versionnés, intérêt spatial |
| SYNC-002 | SYNC-001 | planetFlight.ts, pilotTransition.ts | Interpolation et réconciliation | Latence simulée, perte paquets, transition repères |
| SYNC-003 | SYNC-001 | exoBestiary.ts, ExoLife.ts | Network LOD | 32/128/512 entités, bande passante mesurée |
| SYNC-004 | SYNC-002 | PERSIST-003 | Reconnexion et reprise | Snapshot + journal, aucune duplication |
| CROSSSAVE-001 | PERSIST-005 | storage.ts, campaignSlots.ts | Manifest portable | Export/import copie, versions et propriétaire |
| CROSSSAVE-002 | CROSSSAVE-001 | archiveTransaction.ts | Conflits multi-appareils | Révisions divergentes, choix explicite, aucun écrasement silencieux |
| CROSSSAVE-003 | CROSSSAVE-002 | service cloud à sélectionner | Synchronisation facultative | Offline-first, reprise et suppression contrôlée |
| COMMUNITY-001 | EXPEDITION-002 | SERVER-001 | Grandes chasses collectives | Objectifs versionnés, UTC, alternative solo |
| COMMUNITY-002 | COMMUNITY-001 | BUILD-003 | Bases communautaires | Droits, quotas, conflits et rollback |
| COMMUNITY-003 | COMMUNITY-001 | Base; FACTION-004 | Événements de clans | Provenance, récompenses uniques, archive |
| SECURITY-001 | SERVER-001 | campaignCoopNetV223.ts | Validation réseau | Limites messages, séquences, replay, confidentialité SDP |
| SECURITY-002 | PERSIST-003 | campaignCoopRewards.ts | Récompenses idempotentes | Crash, rejeu, inventaire plein, propriétaire |
| SECURITY-003 | SERVER-003 | clanWarMultiplayerV126.ts | Autorisation et anti-triche | Refus commandes non autorisées; journal audit |
| SECURITY-004 | CROSSSAVE-003 | service à sélectionner | Protection données | Minimisation, contrôle accès, export/suppression; aucun secret client |
| RELEASE-001 | CORE-001 | PR #475–484 | Vérifier ancestry et CI | Diff incrémental, head exact, aucune fusion automatique |
| RELEASE-002 | QA-002 | tests/ | Validation non-régression | Résultats réels campagne/SPEE/PIT/RTS |
| RELEASE-003 | PERF-002 | QA-003 | Recette AAA | GPU réel, écoute, mobile, longues sessions |
| RELEASE-004 | RELEASE-002 | norme fidélité AAA; Base | Certification contenu | Revue humaine, provenance et droits |
| RELEASE-005 | RELEASE-003 | RELEASE-004 | Plan publication et restauration | Build vérifié, sauvegardes, rollback; publication sur autorisation explicite |

## Contrat commun
Lire audit 19,20, consolidation 21, matrice 22 et norme fidélité AAA. WebRTC salon existant n'est pas preuve simulation partagée; V127 local n'est pas serveur. Autorité serveur avant toute récompense partagée, aucune confiance arbitraire au client. Solo offline préservé; aucun fournisseur imposé. Tests SHA, latence/charge réelles, rollback sur copie, feature flags, aucune fusion/déploiement sans autorisation. Contenus communautaires ID Base, source, droits, originaux distincts. Total 202 tickets cumulés avec recouvrements; 1448 fiches et 135 fichiers inspectés inchangés. Les quinze lots maîtres ont désormais des tickets. Prochaine étape : index machine-readable, validation des dépendances et dédoublonnage des phases 23–29 avant exécution.
