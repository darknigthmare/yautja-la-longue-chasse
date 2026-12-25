# SPEE V12 — Mondes souterrains AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer V241, #444, #451, #464, #467 et annexes PCG, fluides et intérieurs; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les zones officielles documentées sont verrouillées; extrapolations ORIGINAL ou INTERPRÉTATION. Préserver 2D/3D/PIT/RTS.

### CAVE12-01 — Terrain volumétrique
**Action :** Comparer SDF, voxels et maillages streamés selon moteur.

**Acceptation :** Cavernes sans couture ni collision manquante. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-02 — Dual contouring
**Action :** Évaluer extraction de surface et conservation des arêtes.

**Acceptation :** Mesurer coût et qualité. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-03 — Génération de tunnels
**Action :** Graphe connecté avec contraintes de pente et largeur.

**Acceptation :** Toutes sorties obligatoires accessibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-04 — Streaming vertical
**Action :** Cellules 3D, préchargement et annulation.

**Acceptation :** Descente rapide sans traversée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-05 — Portal culling
**Action :** Visibilité par salles et ouvertures.

**Acceptation :** Aucun objet visible supprimé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-06 — HLOD souterrain
**Action :** Clusters de roches et structures.

**Acceptation :** Mesurer draw calls et silhouette. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-07 — GI hybride
**Action :** Probes, éclairage indirect et fallback baked.

**Acceptation :** Lisibilité dans obscurité. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-08 — Volumétrie
**Action :** Poussière, brouillard et faisceaux.

**Acceptation :** Budget GPU et mouvements réduits. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-09 — Acoustique
**Action :** Portails, réverbération et occlusion.

**Acceptation :** Écoute humaine et perception IA indépendante. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-10 — Navmesh 3D
**Action :** Liens escalade, nage et surfaces adaptées aux espèces.

**Acceptation :** Parcours sans blocage. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-11 — Grammaire architecturale
**Action :** Plans originaux contraints, zones officielles verrouillées.

**Acceptation :** Aucune substitution du canon. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-12 — Donjons procéduraux
**Action :** Graphe objectifs, clés fictives et sorties.

**Acceptation :** Validation de solvabilité avant génération. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-13 — Pièges fictifs
**Action :** Machine à états, télégraphie et désactivation de jeu.

**Acceptation :** Réinitialisation et reprise cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-14 — Structures mobiles
**Action :** Salles et portes animées avec repères locaux.

**Acceptation :** Occupants conservés pendant mouvement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-15 — Destruction locale
**Action :** Deltas de terrain et structures bornés.

**Acceptation :** Persistance et rollback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-16 — Hydrologie souterraine
**Action :** Volumes inondés et raccord aux liquides de surface.

**Acceptation :** Transitions nage/marche. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-17 — Archéologie
**Action :** Catalogue fragments, provenance et transactions.

**Acceptation :** Reconstitution sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CAVE12-18 — Profilage
**Action :** Scènes pyramide, ruche, grotte et effondrement.

**Acceptation :** Mesures CPU/GPU, mémoire et p95/p99. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
SiteId, cellule 3D, compartiment, accès, état structurel, objets et occupants persistants. Tranches : surface→grotte→artefact→extraction; pyramide→rite→salle mobile→retour; ruche→exploration→retrait; inondation→route alternative→revisite. Tester solvabilité, sauvegarde, reprise et GPU réel. Aucun test runtime effectué.
