# SPEE V12 — Survie et états persistants AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #459, #466, #467, #471 et #479, ainsi que l'annexe survie existante; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Physiologie, blessures et soins exclusivement fictifs de jeu, sans conseil médical réel. Séparer références attestées, équilibrage et ORIGINAL.

### SURVTECH12-01 — Physiologie par espèce
**Action :** Profils de besoins et tolérances fictives, données attestées séparées des paramètres de jeu.

**Acceptation :** Aucune valeur inventée présentée comme canon. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-02 — Exposition environnementale
**Action :** Température, humidité, pression et atmosphère via état partagé avec météo.

**Acceptation :** Transitions abri/extérieur cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-03 — Blessures localisées
**Action :** Graphe anatomique par rig et état de membre, indépendant du shader.

**Acceptation :** Réutiliser #479 et tester reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-04 — Afflictions fictives
**Action :** Machine à états, durée, cumul et règles de résolution.

**Acceptation :** Pas de cumul infini ni état bloqué. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-05 — Soins
**Action :** Transactions atomiques ressources/état, animation interrompable.

**Acceptation :** Pas de consommation double. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-06 — Prothèses modulaires
**Action :** Sockets, rig et compatibilité morphologique.

**Acceptation :** Locomotion et équipement cohérents. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-07 — Cicatrices
**Action :** Decals et couches PBR persistantes, variantes officielles immuables.

**Acceptation :** Même apparence après reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-08 — Usure
**Action :** État par instance, effets bornés et maintenance.

**Acceptation :** Aucune duplication lors réparation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-09 — Énergie
**Action :** Budget partagé équipements et protection environnementale.

**Acceptation :** Consommation déterministe. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-10 — Abri
**Action :** Volumes de protection et conditions locales.

**Acceptation :** Météo et exposition cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-11 — Simulation distante
**Action :** Agrégation des besoins des compagnons et équipages.

**Acceptation :** Pas de décès arbitraire par déchargement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-12 — Difficulté
**Action :** Profils explicites, paramètres versionnés et indépendants du rendu.

**Acceptation :** Migration et réglages persistants. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-13 — Accessibilité
**Action :** Alertes visuelles/sonores, options effets et mouvements réduits.

**Acceptation :** Informations essentielles accessibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-14 — Tests de propriétés
**Action :** Bornes, transitions, transactions et reprise à chaque état.

**Acceptation :** Tests reproductibles avec seed. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-15 — Profilage
**Action :** Mesurer coût par agent, fréquence adaptative et mémoire.

**Acceptation :** Rapport avant/après. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### SURVTECH12-16 — Sauvegarde
**Action :** Journal idempotent et migration des états historiques.

**Acceptation :** Retour version précédente documenté. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
État unique personnage/compagnon, anatomie par variante, exposition et équipement partagés, transactions idempotentes. Tranches : chasse→blessure→medicomp→extraction; catastrophe→abri→secours; prothèse→atelier→locomotion→reprise. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
