# SPEE V12 — Climat et catastrophes AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #467, #469, #471 et #484 ainsi que les annexes fluides, faune, survie et colonies. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Séparer données mesurées, canon attesté, interprétation et ORIGINAL.

### CLIM12-01 — Horloge climatique
**Action :** Temps partagé, saisons et fronts déterministes par cellule.

**Acceptation :** Reprise identique à seed et temps égaux. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-02 — Nuages volumétriques
**Action :** Raymarching adaptatif ou couches 2D selon GPU.

**Acceptation :** Mesurer coût et continuité orbite-sol. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-03 — Précipitations
**Action :** Émetteurs locaux, vent et occlusion par abri.

**Acceptation :** Pas de pluie sous toit fermé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-04 — Wetness
**Action :** Masques d'humidité PBR et séchage selon exposition.

**Acceptation :** Transitions cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-05 — Neige
**Action :** Accumulation par tuiles, fonte et traces bornées.

**Acceptation :** Persistance locale et budget mémoire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-06 — Vent
**Action :** Champ vectoriel partagé végétation, particules et véhicules.

**Acceptation :** Réactions synchronisées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-07 — Orages
**Action :** Événements lumineux et acoustiques synchronisés.

**Acceptation :** Option réduction flash. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-08 — Cyclones
**Action :** Trajectoire fictive, volumes de vent et alertes.

**Acceptation :** Refuges accessibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-09 — Tornades
**Action :** Réutiliser #471 et corriger visibilité végétation.

**Acceptation :** Tests caméra et navigation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-10 — Volcanisme
**Action :** Événements, champs thermiques et fluides locaux approximés.

**Acceptation :** Routes alternatives et coût borné. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-11 — Inondations
**Action :** Volumes d'eau et graphe hydrologique partagé.

**Acceptation :** Navigation et bâtiments réagissent. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-12 — Météores
**Action :** Réutiliser #469 et journal d'impacts.

**Acceptation :** Pas de double événement après reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-13 — Érosion
**Action :** Deltas de terrain bornés et versionnés.

**Acceptation :** Raccords et rollback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-14 — Exposition
**Action :** Partager climat avec physiologie et équipements.

**Acceptation :** Pas de divergence entre HUD et simulation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-15 — Réaction faune
**Action :** Refuges, migration et états de groupe.

**Acceptation :** Tester chiens, montures et migrations #471. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-16 — Simulation distante
**Action :** Agrégation climatique et journal des conséquences.

**Acceptation :** Revisite cohérente. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-17 — Prévisions
**Action :** Incertitude explicite, capteurs et alertes.

**Acceptation :** Même événement dans cockpit et carte. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### CLIM12-18 — Profilage
**Action :** Scènes mousson, neige, cyclone et éruption.

**Acceptation :** CPU/GPU p95/p99, mémoire et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
ClimateCellId, horloge, front, intensité, événement et conséquences persistantes. Tranches : orbite→prévision→atterrissage→tempête→refuge; migration→catastrophe→revisite; colonie→dégâts→secours→reconstruction. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
