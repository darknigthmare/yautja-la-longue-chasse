# SPEE V12 — Économie et transactions AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer inventaires, artisanat, soute, missions #464, avaries #466 et guerre #474; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les recettes et économies non attestées sont ORIGINAL, exclusivement fictives.

### ECON12-01 — Graphe économique
**Action :** Relier sites producteurs, consommateurs, stocks et routes par IDs persistants.

**Acceptation :** Conservation des ressources hors sources et puits déclarés. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-02 — Offre et demande
**Action :** Prix bornés selon stocks, demande et transport; hystérésis.

**Acceptation :** Pas de boucle d'arbitrage infinie. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-03 — Horloge économique
**Action :** Ticks agrégés hors écran et reprise déterministe.

**Acceptation :** Même résultat à seed et durée identiques. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-04 — Inventaire physique
**Action :** Séparer catalogue, instance, conteneur et emplacement.

**Acceptation :** Aucun objet dans deux conteneurs. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-05 — Transactions atomiques
**Action :** Valider propriété, capacité et coût avant mutation.

**Acceptation :** Échec sans débit partiel. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-06 — Idempotence
**Action :** Clé d'opération et journal de récompenses.

**Acceptation :** Rejeu réseau sans duplication. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-07 — Recettes modulaires
**Action :** Graphe de dépendances, alternatives compatibles et provenance.

**Acceptation :** Détection cycles et ingrédients absents. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-08 — Ressources procédurales
**Action :** Distribution selon géologie et biome, seed versionnée.

**Acceptation :** Revisite stable et épuisement persistant. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-09 — Logistique
**Action :** Manifestes, délais, risques et capacité des routes.

**Acceptation :** Convoi perdu ou livré une seule fois. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-10 — Quêtes procédurales
**Action :** Graphe de préconditions, objectifs et résolution; contraintes de lore.

**Acceptation :** Aucune mission impossible ou cible déjà détruite. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-11 — Événements économiques
**Action :** Crises, guerres et catastrophes modifient stocks localement.

**Acceptation :** Propagation bornée et journalisée. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-12 — Concurrence
**Action :** Révisions optimistes ou autorité serveur selon architecture.

**Acceptation :** Deux achats simultanés ne vendent pas le même objet. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-13 — Migration
**Action :** Schéma versionné et conversion explicite des anciens inventaires.

**Acceptation :** Sauvegarde historique intacte. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-14 — Observabilité
**Action :** Journal sources/puits, prix et anomalies; sans secrets.

**Acceptation :** Rapport reproductible. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-15 — Profilage
**Action :** Simulation par lots, index spatiaux et workers si utiles.

**Acceptation :** Mesures CPU, mémoire et latence avant/après. Documenter source, droits, fichiers, coûts, fallback et rollback.

### ECON12-16 — Accessibilité
**Action :** UI lisible, filtres, comparaison et confirmation des échanges.

**Acceptation :** Clavier/manette/tactile selon support. Documenter source, droits, fichiers, coûts, fallback et rollback.

## Coordination
Catalogue immuable, instances et conteneurs persistants, journal transactionnel idempotent, stocks non négatifs et sources/puits explicites. Tranches : extraction→transport→forge→équipement; contrat→chasse→preuve→bilan; convoi→crise→secours→livraison. Tester concurrence, annulation, reprise et régression 2D/3D/PIT/RTS. Aucun test runtime effectué.
