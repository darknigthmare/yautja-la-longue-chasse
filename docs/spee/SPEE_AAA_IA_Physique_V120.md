# SPEE V12 — IA, animation et physique AAA

Appliquer SPEE_NORME_FIDELITE_AAA_V120.md. Réutiliser les systèmes et PR existants après audit, consulter Yautja_Base et Alien_Base avec SHA et provenance. Les exigences ne sont pas des absences confirmées. Aucun asset NMS importé; tout ajout non attesté est ORIGINAL.

## IA

### SIM12-AI-01 — Perception multisensorielle
**Action :** Vision, audition, odeur si pertinente, signatures thermiques; occlusion et mémoire séparées du rendu.

**Acceptation :** Tester camouflage, bruit et perte de cible. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-02 — Behavior trees et utility AI
**Action :** Réutiliser contrôleurs natifs; arbitrage faim, danger, mission et loyauté.

**Acceptation :** Rejouer scénario avec seed fixe. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-03 — Navigation
**Action :** Navmesh tuilée, liens escalade/nage/vol et obstacles dynamiques.

**Acceptation :** Traversée de cellules sans blocage. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-04 — Foules
**Action :** Steering, évitement local, groupes et LOD de simulation.

**Acceptation :** Mesurer coût et collisions en ville. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-05 — Simulation distante
**Action :** Agrégation population, événements et horloge déterministe.

**Acceptation :** Revisite sans duplication. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-06 — Directeur de chasse
**Action :** Adapter rencontres à habitat et historique, sans apparition arbitraire.

**Acceptation :** Même seed et règles explicites. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-07 — Tactiques de meute
**Action :** Rôles, communication et rappel.

**Acceptation :** Tester trois chiens et catastrophe. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-AI-08 — PNJ sociaux
**Action :** Horaires, métiers, relations et réactions.

**Acceptation :** Identité stable après voyage. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

## Animation

### SIM12-ANIM-01 — Motion matching
**Action :** Évaluer corpus autorisé et coût, fallback blend trees.

**Acceptation :** Comparaison transitions et latence. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-ANIM-02 — IK
**Action :** Pieds, mains, armes et terrain.

**Acceptation :** Contact sans glissement excessif. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-ANIM-03 — Retargeting
**Action :** Gabarits Yautja distincts, mandibules et sockets.

**Acceptation :** Aucune déformation de silhouette. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-ANIM-04 — Root motion
**Action :** Synchroniser animation et collision.

**Acceptation :** Interruption et reprise cohérentes. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-ANIM-05 — Dreads et tissus
**Action :** Contraintes et LOD physique.

**Acceptation :** Stabilité et absence de traversée majeure. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-ANIM-06 — Animation procédurale
**Action :** Regard, respiration, posture et réactions.

**Acceptation :** Respect des références de variante. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

## Physique

### SIM12-PHYS-01 — Fixed timestep
**Action :** Découpler simulation et rendu.

**Acceptation :** Résultats stables à différents FPS. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-02 — Broadphase et CCD
**Action :** Partition spatiale et collisions rapides ciblées.

**Acceptation :** Pas de traversée des obstacles critiques. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-03 — Ragdoll
**Action :** Contraintes anatomiques et transition contrôlée.

**Acceptation :** Retour ou état final cohérent. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-04 — Destruction locale
**Action :** Fragments bornés, états structurels persistants.

**Acceptation :** Budget et reprise. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-05 — Physique des véhicules
**Action :** Suspension, inertie, flottabilité et charge.

**Acceptation :** Tests terrain et eau. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-06 — Pooling
**Action :** Réutiliser particules et objets temporaires sans recycler IDs persistants.

**Acceptation :** Mémoire stable. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

### SIM12-PHYS-07 — Jobs et workers
**Action :** Déporter calculs compatibles et limiter transferts.

**Acceptation :** Mesure CPU avant/après. Tester refus, interruption, reprise et régression 2D; documenter fichiers réels, dépendances, assets, coûts, preuves et rollback.

## Coordination parallèle
Le lot technique fournit contrats et budgets au lot contenu; le contenu fournit scènes de stress et références de fidélité. Livrer par tranches verticales, pas deux moteurs. Relever baseline et SHA, mesurer GPU/CPU réel, préserver sauvegardes. Aucun test runtime effectué.
