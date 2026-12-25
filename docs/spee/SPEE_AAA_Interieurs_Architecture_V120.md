# SPEE V12 — Architecture et intérieurs AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #435, #457, #466, #473, #474 et catalogues Yautja_Base/Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les zones non documentées restent ORIGINAL ou INTERPRÉTATION; aucune extrapolation certifiée 1:1.

### INTAAA12-01 — Graphe spatial
**Action :** Pièces, portes, portails et volumes connectés; conserver repères locaux et globaux.

**Acceptation :** Traverser un sas sans téléportation incohérente. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-02 — Architecture modulaire
**Action :** Sockets, dimensions et règles de compatibilité; plans officiels verrouillés.

**Acceptation :** Assembler une extension originale sans altérer le plan source. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-03 — Portal culling
**Action :** Visibilité par pièces et portails, combinée au frustum et à l'occlusion.

**Acceptation :** Aucune disparition visible lors de l'ouverture d'une porte. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-04 — Interior streaming
**Action :** Précharger pièces adjacentes et destination selon trajectoire.

**Acceptation :** Mesurer latence et mémoire pendant traversée. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-05 — HLOD intérieur
**Action :** Clusters par compartiment, préserver silhouette et éléments distinctifs.

**Acceptation :** Comparer draw calls et captures. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-06 — GI hybride
**Action :** Probes, éclairage indirect dynamique et fallback baked.

**Acceptation :** Comparer éclairage portes ouvertes/fermées. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-07 — Ombres et éclairage de secours
**Action :** Sources locales, états électriques et profils de qualité.

**Acceptation :** Coupure et restauration cohérentes. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-08 — Pression fictive
**Action :** Graphe de compartiments, états étanche/ouvert/endommagé et échanges bornés.

**Acceptation :** Sas et fuite simulés sans divergence après reprise. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-09 — Atmosphère intérieure
**Action :** Brouillard, particules, température et alarmes selon état.

**Acceptation :** Effets accessibles et cohérents. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-10 — Destruction locale
**Action :** États de panneaux et portes, fragments bornés, collisions mises à jour.

**Acceptation :** Sauvegarde et réparation restaurent état attendu. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-11 — Réseau électrique fictif
**Action :** Dépendances entre modules, énergie et interrupteurs.

**Acceptation :** Panne locale sans effacer inventaire. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-12 — Props interactifs
**Action :** Contrats interaction, animation, socket et propriété.

**Acceptation :** Objet manipulé reste unique. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-13 — Navigation équipage
**Action :** Navmesh par pièce, liens portes et échelles.

**Acceptation :** PNJ reroutés lors fermeture. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-14 — Horaires équipage
**Action :** Activités et affectations persistantes, simulation distante.

**Acceptation :** Même équipage après voyage. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-15 — Audio par compartiment
**Action :** Portails acoustiques, réverbération, occlusion et alarmes.

**Acceptation :** Écoute humaine portes ouvertes/fermées. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-16 — Transitions cockpit
**Action :** Référentiels mobiles et sièges, transfert atomique.

**Acceptation :** Même coque et passagers en vol. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-17 — Échelle et collisions
**Action :** Unités communes, enveloppe extérieure et volumes intérieurs vérifiés.

**Acceptation :** Aucun intérieur impossible présenté comme exact. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

### INTAAA12-18 — Profilage
**Action :** Scènes hangar, pont, salle trophées, épave et abordage.

**Acceptation :** Mesures GPU/CPU, mémoire et p95 avant/après. Documenter fichiers réels, source, droits, dépendances, coûts, fallback et rollback.

## Coordination
Graphe commun coque→compartiment→porte→objet→occupant; IDs stables, référentiels locaux, états persistants, transactions idempotentes. Tranches : hangar→cockpit→vol→retour; avarie→alarme→réparation; épave→exploration→extraction; équipage→activité→voyage→reprise. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
