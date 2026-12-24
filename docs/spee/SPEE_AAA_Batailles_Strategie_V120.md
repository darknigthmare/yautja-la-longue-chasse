# SPEE V12 — Batailles et stratégie AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #474, #473, #455, #457, #466 et systèmes de factions/économie existants; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Tous les combats et sièges sont des mécaniques fictives. Ne pas importer un second moteur RTS; préserver 2D/3D/PIT.

### WARTECH12-01 — Autorité de simulation
**Action :** Réutiliser moteur RTS #474 et définir contrat commun RTS/TPS.

**Acceptation :** Même bataille et mêmes unités dans les deux vues. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-02 — Simulation hiérarchique
**Action :** Unités proches détaillées, escouades distantes agrégées.

**Acceptation :** Conservation des effectifs et états. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-03 — GPU crowd rendering
**Action :** Instancing, skinning GPU et impostors selon support.

**Acceptation :** Mesurer coût à 100, 500 et 1000 unités, sans garantie. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-04 — Culling
**Action :** Frustum, occlusion, HLOD et animation LOD.

**Acceptation :** Aucune unité supprimée de la simulation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-05 — IA hiérarchique
**Action :** Commandant, escouade et agent avec ordres versionnés.

**Acceptation :** Ordre interrompu ou remplacé sans divergence. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-06 — Navigation collective
**Action :** Flow fields, navmesh tuilée et évitement local.

**Acceptation :** Passage de portes et terrain sans blocage durable. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-07 — Formation
**Action :** Slots, regroupement et séparation.

**Acceptation :** Maintien des effectifs lors des transitions. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-08 — Simulation stratégique
**Action :** Graphe de territoires, ressources et relations.

**Acceptation :** Résolution déterministe hors écran. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-09 — Sièges fictifs
**Action :** États de structures, objectifs et accès dynamiques.

**Acceptation :** Destruction locale persistante. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-10 — Logistique
**Action :** Manifestes, stocks et ravitaillement.

**Acceptation :** Conservation des ressources. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-11 — Combat spatial collectif
**Action :** Intérêt spatial, formations et sous-systèmes de coque.

**Acceptation :** Réutiliser vol et avaries existants. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-12 — Transition RTS/TPS
**Action :** Sélection d'un personnage existant, transfert de caméra et contrôle.

**Acceptation :** Aucune duplication de personnage. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-13 — Réseau
**Action :** Autorité et snapshots/deltas si multijoueur disponible.

**Acceptation :** Reconnexion sans double résultat. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-14 — Événements
**Action :** Journal idempotent des pertes, retraits et objectifs.

**Acceptation :** Rejeu sans double récompense. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-15 — Audio de masse
**Action :** Priorisation des sources, spatialisation et mixage.

**Acceptation :** Alertes audibles et coût borné. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARTECH12-16 — Profilage
**Action :** Scènes de siège, flotte et bataille mixte; CPU/GPU, mémoire et p95/p99.

**Acceptation :** Rapport reproductible et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
BattleId, UnitId, faction, escouade, ordre, état, position et révision; résolution agrégée déterministe, réconciliation sans duplication. Tranches : conseil→déploiement→RTS/TPS→retrait→bilan; flotte→avarie→abordage→extraction; siège→trêve→revisite. Objectif 1000 unités à qualifier par paliers sur GPU réel, pas une capacité acquise. Aucun test runtime effectué.
