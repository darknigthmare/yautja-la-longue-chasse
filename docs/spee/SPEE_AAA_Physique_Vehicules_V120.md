# SPEE V12 — Physique des véhicules AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer annexes véhicules/logistique, #437, #445, #455–457, #466 et #484; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Modèles officiels par variante, extensions ORIGINAL distinctes; aucune migration moteur imposée.

### VEHP12-01 — Contrôleur commun
**Action :** Séparer entrée, propulsion, collision et état persistant; réutiliser contrôleurs natifs.

**Acceptation :** Même véhicule entre scènes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-02 — Suspension
**Action :** Raycasts ou roues physiques selon coût, amortissement et contact terrain.

**Acceptation :** Pentes et obstacles sans instabilité. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-03 — Adhérence
**Action :** Courbes de traction par surface, météo et charge.

**Acceptation :** Réactions distinctes boue/neige/roche. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-04 — Hover physics
**Action :** Maintien hauteur par échantillons de terrain et amortissement.

**Acceptation :** Speeder franchit relief sans traverser obstacles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-05 — Flight dynamics
**Action :** Modes atmosphère/orbite et assistance pilotage explicite.

**Acceptation :** Transitions sans perte de contrôle. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-06 — Buoyancy
**Action :** Flottabilité multipoint couplée aux vagues FFT ou équivalent.

**Acceptation :** Tangage et roulis cohérents. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-07 — Submersibles
**Action :** Propulsion et profondeur fictive, transitions surface/plongée.

**Acceptation :** Retour au même appareil. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-08 — Cargo physics
**Action :** Masse et centre de gravité bornés, attaches et manifeste.

**Acceptation :** Charge conservée après transport. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-09 — Remorquage
**Action :** Contraintes physiques simplifiées et détachement sûr.

**Acceptation :** Aucune duplication de véhicule. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-10 — Cockpit
**Action :** Instruments alimentés par état réel, caméra et sièges.

**Acceptation :** Même état FPS/TPS. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-11 — Damage graph
**Action :** Sous-systèmes, effets fonctionnels et réparation atomique.

**Acceptation :** Réutiliser #466. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-12 — Modules
**Action :** Sockets, compatibilité, masse et énergie.

**Acceptation :** Preset officiel immuable. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-13 — Vehicle AI
**Action :** Routes, évitement et arrêt sûr.

**Acceptation :** Convoi persistant. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-14 — Streaming
**Action :** Préchargement selon vitesse, collision et terrain anticipés.

**Acceptation :** Pas de chute dans cellule non chargée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-15 — LOD
**Action :** Géométrie, roues, animation et simulation distante.

**Acceptation :** Identité préservée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-16 — Audio et VFX
**Action :** Moteur, terrain, sillage et avaries selon source.

**Acceptation :** Synchronisation et écoute humaine. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-17 — Réseau
**Action :** Autorité et interpolation si supporté.

**Acceptation :** Reconnexion sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### VEHP12-18 — Profilage
**Action :** Scènes terrain, eau, vol et convoi; CPU/GPU et p95.

**Acceptation :** Rapport avant/après et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
VehicleId, propriétaire, coque, modules, énergie, avaries, occupants, manifeste et coordonnées persistants. Tranches : hangar→speeder→chasse→retour; skiff→plongée→récupération; dropship→débarquement→extraction; convoi→panne→remorquage→réparation. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
