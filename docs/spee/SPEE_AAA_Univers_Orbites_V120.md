# SPEE V12 — Univers persistant et mécanique orbitale AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #432, #435, #455, #462, #466, #469, #471 et #484; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Séparer astronomie mesurée, compression gameplay, canon attesté et ORIGINAL. Ne pas remplacer le moteur existant.

### ORB12-01 — Repères hiérarchiques
**Action :** Galaxie, système, astre, cellule et coque; coordonnées haute précision.

**Acceptation :** Aller-retour sans dérive. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-02 — Floating origin
**Action :** Recentrer rendu et physique sans modifier coordonnées persistantes.

**Acceptation :** Tester orbite et surface. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-03 — Éphémérides
**Action :** Orbite analytique ou approximation documentée; temps de campagne partagé.

**Acceptation :** Position reproductible après reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-04 — Rotation des astres
**Action :** Jour/nuit, inclinaison et repères locaux.

**Acceptation :** Même site après rotation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-05 — Gravité
**Action :** Champs simplifiés par astre et transitions bornées.

**Acceptation :** Locomotion et vol cohérents. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-06 — Atmosphère
**Action :** Diffusion Rayleigh/Mie et profils par composition fictive.

**Acceptation :** Continuité horizon-sol-orbite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-07 — Entrée atmosphérique
**Action :** Préchargement terrain, contrôle et effets de chaleur fictifs.

**Acceptation :** Interruption et reprise sans perte. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-08 — Atterrissage libre
**Action :** Validation pente, obstacles, accès et coque.

**Acceptation :** Position et appareil conservés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-09 — Trafic spatial
**Action :** Routes, intérêt spatial et simulation agrégée.

**Acceptation :** Même contact après revisite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-10 — FTL
**Action :** Réutiliser #455, états départ/transit/arrivée et annulation.

**Acceptation :** Pas de double consommation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-11 — Astéroïdes
**Action :** Clusters, instancing, collisions ciblées et ressources persistantes.

**Acceptation :** Épuisement conservé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-12 — Anneaux
**Action :** Distribution procédurale et LOD multi-échelle.

**Acceptation :** Transition proche/distante stable. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-13 — Étoiles
**Action :** HDR, exposition et spectres visuels.

**Acceptation :** Lisibilité et cohérence lumineuse. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-14 — Nébuleuses
**Action :** Volumes ou approximations selon budget.

**Acceptation :** Mesures GPU et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-15 — Anomalies gravitationnelles
**Action :** Effets fictifs bornés et règles explicites.

**Acceptation :** Navigation et sortie possibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-16 — Streaming interstellaire
**Action :** Seeds versionnées, cache et préchargement prédictif.

**Acceptation :** Pas de croissance mémoire continue. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-17 — Carte universelle
**Action :** Index spatial, recherche et routes par ID.

**Acceptation :** Destination identique au vol. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-18 — Persistance universelle
**Action :** Journal d'événements et simulation distante déterministe.

**Acceptation :** Revisite sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### ORB12-19 — Profilage
**Action :** Scènes FTL, anneaux, orbite, atmosphère et atterrissage.

**Acceptation :** Rapport CPU/GPU p95/p99 et mémoire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
IDs stables système/astre/site/contact, coordonnées hiérarchiques, temps de campagne, journal idempotent et simulation agrégée. Tranches : Clan Ship→FTL→orbite→surface→retour; signal→épave→récupération; convoi→avarie→secours; revisite après simulation distante. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
