# SPEE V12 — Cinématiques temps réel AAA

Norme obligatoire SPEE_NORME_FIDELITE_AAA_V120.md. Auditer les cinématiques, campagnes, PR #435–438, #455, #457, #458, #464, #473 et #484 avant modification. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Respecter droits et continuités; aucun dialogue ou détail inventé présenté comme officiel.

## Séquenceur

### CINE12-1-01 — Timeline
**Action :** Pistes caméra, animation, audio, lumière et événements; horloge indépendante du FPS.

**Acceptation :** Relecture déterministe et synchronisation. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-1-02 — Caméra dynamique
**Action :** Spline, cadrage, profondeur de champ et collisions; retour au contrôle joueur.

**Acceptation :** Pas de saut de position ni traversée de décor. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-1-03 — Transitions
**Action :** Précharger destination et transférer état de scène atomiquement.

**Acceptation :** Interruption à chaque étape sans perte. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-1-04 — Cutscenes in-engine
**Action :** Utiliser modèles et équipement réellement présents, sans substitution générique.

**Acceptation :** Même personnage avant et après. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-1-05 — Skip et reprise
**Action :** Évaluer événements obligatoires une seule fois même si séquence ignorée.

**Acceptation :** Récompenses et progression identiques. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-1-06 — Branching cinematics
**Action :** Séquences conditionnelles selon choix et état du monde.

**Acceptation :** Branches testées et sauvegardées. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## Animation et son

### CINE12-2-01 — Facial animation
**Action :** Rig mandibules, regard, expressions et phonèmes selon espèce.

**Acceptation :** Comparaison aux références. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-2-02 — IK interactions
**Action :** Aligner mains, sièges, portes et équipements.

**Acceptation :** Tester morphologies compatibles. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-2-03 — Motion warping
**Action :** Adapter animation aux points d'interaction sans déformer le personnage.

**Acceptation :** Contact et trajectoire cohérents. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-2-04 — Audio cinématique
**Action :** Spatialisation, transitions de mixage et sous-titres.

**Acceptation :** Écoute humaine et synchronisation. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-2-05 — Éclairage cinématique
**Action :** Profils temporaires réversibles, GI et ombres compatibles moteur.

**Acceptation :** Retour à météo et éclairage normaux. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## Robustesse

### CINE12-3-01 — Streaming prédictif
**Action :** Prioriser assets de la prochaine séquence, annuler requêtes obsolètes.

**Acceptation :** Mesures chargement et mémoire. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-3-02 — Narrative state machine
**Action :** États, préconditions, choix et événements idempotents.

**Acceptation :** Tests de reprise et branches. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-3-03 — Accessibilité
**Action :** Skip, pause, mouvements réduits, sous-titres et contrôle volume.

**Acceptation :** Aucune information essentielle perdue. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### CINE12-3-04 — Profilage
**Action :** Mesurer frame time, mémoire et stutters pendant séquences.

**Acceptation :** Rapport GPU réel et fallback. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## Coordination
Séparer séquence visuelle et mutation de campagne; les événements obligatoires sont idempotents, même après skip ou interruption. Préserver 2D/3D/PIT/RTS. Tester briefing→embarquement→FTL→atmosphère→chasse→extraction→débriefing, avec reprise à chaque transition. Les campagnes sont des pistes à détailler scène par scène, non des reconstitutions certifiées. Aucun test runtime effectué.
