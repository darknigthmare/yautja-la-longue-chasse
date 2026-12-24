# SPEE V12 — Végétation et canopée AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #442, #444, #469, #471, #476 et #480 ainsi que les annexes PCG, climat et faune. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. SpeedTree/Nanite sont références qualitatives, pas dépendances acquises. Séparer canon, interprétation et ORIGINAL.

### FLORATECH12-01 — Génération botanique
**Action :** Grammaires de branches et paramètres par espèce, seeds versionnées.

**Acceptation :** Même arbre après revisite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-02 — Pipeline SpeedTree-like
**Action :** Maillages, atlas, impostors et variations; vérifier licences.

**Acceptation :** Silhouette stable entre LOD. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-03 — GPU instancing
**Action :** Regrouper instances par matériau et LOD.

**Acceptation :** Mesurer draw calls et mémoire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-04 — Géométrie haute densité
**Action :** Clusters et simplification adaptative, sans supposer Nanite natif.

**Acceptation :** Comparer qualité et coût GPU. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-05 — Culling
**Action :** Frustum, occlusion et distance par cellule.

**Acceptation :** Aucune disparition d'arbre interactif proche. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-06 — Streaming
**Action :** Préchargement selon vitesse et hauteur.

**Acceptation :** Collisions disponibles avant déplacement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-07 — Vent
**Action :** Champ partagé et déformation par branche.

**Acceptation :** Synchronisation avec météo. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-08 — Physique des branches
**Action :** Contraintes locales et flexion bornée.

**Acceptation :** Support du personnage sans instabilité. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-09 — Canopy graph
**Action :** Nœuds et liens sur branches accessibles, réutiliser #480.

**Acceptation :** Routes valides après destruction. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-10 — Climbing IK
**Action :** Contacts mains/pieds et transitions par morphologie.

**Acceptation :** Pas de glissement excessif. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-11 — Végétation interactive
**Action :** Réaction locale au passage et retour progressif.

**Acceptation :** Coût borné en forêt dense. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-12 — Croissance
**Action :** États agrégés par saison et ressources.

**Acceptation :** Reprise déterministe. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-13 — Destruction
**Action :** Deltas par instance et fragments temporaires.

**Acceptation :** Arbre détruit reste absent après revisite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-14 — Matériaux
**Action :** PBR, transmission foliaire, humidité et neige.

**Acceptation :** Cohérence avec climat. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-15 — Écologie
**Action :** Ressources, pollinisation abstraite et habitat.

**Acceptation :** Population et végétation liées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-16 — Navigation IA
**Action :** Liens sol/canopée et obstacles dynamiques.

**Acceptation :** Créatures adaptées uniquement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-17 — Accessibilité
**Action :** Réduire densité visuelle sans modifier détection logique.

**Acceptation :** Alertes lisibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### FLORATECH12-18 — Profilage
**Action :** Forêt dense, tempête et poursuite en hauteur.

**Acceptation :** CPU/GPU p95/p99, mémoire et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
PlantSpeciesId, PlantInstanceId, cellule, seed, croissance, état, graphe de branches et deltas persistants. Tranches : surface→escalade→canopée→chasse→descente; tempête→branche endommagée→route alternative→revisite; collecte→serre→stockage. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
