# SPEE V12 — Construction et colonies AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer annexes bases/colonies, #448, #467, #473 et #474; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Plans officiels verrouillés; extensions originales identifiées. Préserver 2D/3D/PIT/RTS.

### BUILD12-01 — Placement modulaire
**Action :** Sockets, grille optionnelle, aperçu et validation de collision.

**Acceptation :** Refus sans consommation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-02 — Structure
**Action :** Graphe de supports et charges fictives bornées.

**Acceptation :** Retrait d'un support déclenche état cohérent. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-03 — Terrain deformation
**Action :** Deltas de terrain versionnés, limites et raccords de tuiles.

**Acceptation :** Revisite et rollback sans couture. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-04 — Fondations
**Action :** Adaptation pente et sol, règles par biome.

**Acceptation :** Pas de bâtiment flottant involontaire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-05 — Réseau énergétique
**Action :** Graphe producteurs, stockage et consommateurs.

**Acceptation :** Bilan énergétique et panne locale. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-06 — Réseau logistique
**Action :** Ports, conteneurs et transferts atomiques.

**Acceptation :** Aucune duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-07 — Production automatisée
**Action :** Recettes fictives, files et capacité.

**Acceptation :** Arrêt si ressources insuffisantes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-08 — Data layers
**Action :** Séparer état construit, décor et quête.

**Acceptation :** Reprise sans écraser lieux officiels. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-09 — Building HLOD
**Action :** Clusters par quartier et matériau.

**Acceptation :** Mesures draw calls et silhouette. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-10 — Interior streaming
**Action :** Portails, pièces et préchargement.

**Acceptation :** Transition sans disparition visible. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-11 — Navigation dynamique
**Action :** Navmesh tuilée et invalidation locale.

**Acceptation :** PNJ contournent travaux. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-12 — Mobilier interactif
**Action :** Sockets, animation et propriété.

**Acceptation :** Objet unique après déplacement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-13 — Simulation colonie
**Action :** Horaires, besoins et stocks agrégés.

**Acceptation :** Revisite sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-14 — Territoires
**Action :** Droits de construction, limites et accès.

**Acceptation :** Refus explicite en zone protégée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-15 — Destruction et réparation
**Action :** États structurels persistants et fragments bornés.

**Acceptation :** Réparation et reprise cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-16 — Plans partageables
**Action :** Schéma versionné et validation des dépendances.

**Acceptation :** Import sans transfert implicite de propriété. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-17 — Profilage
**Action :** Scènes base, cité et siège, CPU/GPU/mémoire.

**Acceptation :** Rapport avant/après et fallback. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### BUILD12-18 — Migration
**Action :** Conversion des bases historiques et sauvegarde atomique.

**Acceptation :** Rollback testé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
BaseId, parcelle, droits, structure, sockets, réseau énergétique, conteneurs et occupants persistants; transactions atomiques et journal idempotent. Tranches : terrain→fondation→atelier→production→stockage; colonie→catastrophe→réparation→revisite; domaine→hangar→voyage→retour. Aucun test runtime effectué.
