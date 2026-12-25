# SPEE V12 — PNJ et simulation sociale AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #448, #471, #473, #474, #476 et annexes économie, colonies, faune et UI. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Séparer canon attesté, interprétation et ORIGINAL; ne pas assimiler espèces sapientes à la faune.

### NPCTECH12-01 — Identité persistante
**Action :** UUID, variante, faction, domicile, métier et état versionné.

**Acceptation :** Même PNJ après voyage et reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-02 — Utility AI
**Action :** Scores de besoins et priorités bornés avec hystérésis.

**Acceptation :** Pas d'oscillation permanente entre tâches. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-03 — Horaires
**Action :** Agenda local selon jour, métier et événements.

**Acceptation :** Présence cohérente au travail et domicile. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-04 — Simulation distante
**Action :** Agrégation par foyer et quartier, réconciliation des individus suivis.

**Acceptation :** Aucune duplication au chargement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-05 — Relations
**Action :** Graphe social orienté avec historique et limites.

**Acceptation :** Relations réciproques uniquement si justifiées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-06 — Dialogue
**Action :** Graphe conditionnel, localisation et préconditions.

**Acceptation :** Aucune révélation avant déblocage. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-07 — Mémoire
**Action :** Événements significatifs et oubli borné.

**Acceptation :** Réaction cohérente après revisite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-08 — Réputation
**Action :** Séparer honneur, rang, faction et statut juridique.

**Acceptation :** Pas de propagation globale arbitraire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-09 — Navigation urbaine
**Action :** Navmesh tuilée, portails et évitement local.

**Acceptation :** Accès aux postes et refuges. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-10 — Crowd LOD
**Action :** Agents proches, groupes distants et impostors.

**Acceptation :** Effectifs conservés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-11 — Génération urbaine
**Action :** Graphe rues/parcelles, zonage et grammaire par civilisation.

**Acceptation :** Plans officiels verrouillés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-12 — Services
**Action :** Réserver postes, sièges et ressources par transaction.

**Acceptation :** Pas de double occupation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-13 — Économie locale
**Action :** Stocks, emplois et besoins liés au moteur économique.

**Acceptation :** Sources et puits explicites. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-14 — Familles et lignées
**Action :** Relations fictives et succession versionnée.

**Acceptation :** Identité et héritage sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-15 — Événements sociaux
**Action :** Alertes, rassemblements et évacuations.

**Acceptation :** Réaction aux catastrophes #471. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-16 — Accessibilité
**Action :** Sous-titres, historique dialogue et signaux alternatifs.

**Acceptation :** Parcours sans audio. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-17 — Validation narrative
**Action :** Contrôler références, continuités et dialogues originaux.

**Acceptation :** Aucun canon inventé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NPCTECH12-18 — Profilage
**Action :** Quartier, marché et évacuation à paliers 100/500/1000 agents.

**Acceptation :** CPU/GPU p95/p99 et mémoire mesurés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
NpcId, variante, faction, foyer, métier, agenda, relations, mémoire et révision; autorité unique et agrégation distante. Tranches : village→marchand→contrat→voyage→revisite; rite→mentor→preuve→rang; catastrophe→évacuation→reconstruction; diplomatie→accord→conséquences. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
