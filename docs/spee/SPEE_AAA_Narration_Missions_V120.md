# SPEE V12 — Narration et missions AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #449, #464, #469, #473, #474 et annexes campagnes, grandes chasses, économie et PNJ. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Séparer canon, interprétation et ORIGINAL; ne pas créer un second moteur de quêtes.

### NARR12-01 — Directeur narratif
**Action :** Sélection par contexte, rang et disponibilité; priorité aux arcs écrits.

**Acceptation :** Aucune interruption d'une mission critique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-02 — Graphe de quêtes
**Action :** Préconditions, objectifs, branches et sorties explicites.

**Acceptation :** Détection cycles bloquants et objectifs impossibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-03 — Réservation de cibles
**Action :** Réserver les instances nécessaires ou fournir résolution alternative.

**Acceptation :** Deux contrats incompatibles ne partagent pas une cible unique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-04 — Événements dynamiques
**Action :** Déclencheurs spatiaux et temporels, cooldown et budget.

**Acceptation :** Pas de répétition immédiate. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-05 — Mémoire PNJ
**Action :** Événements significatifs et relations persistantes.

**Acceptation :** Reconnaissance après voyage. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-06 — Rivaux persistants
**Action :** Identité, historique, blessures et évolution bornée.

**Acceptation :** Pas de résurrection arbitraire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-07 — Enquête
**Action :** Graphe indices et hypothèses, provenance et alternatives.

**Acceptation :** Au moins un parcours valide. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-08 — Biomask mémoire
**Action :** Enregistrements fictifs liés à événement et variante.

**Acceptation :** Lecture sans mutation du passé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-09 — Dialogue conditionnel
**Action :** Branches selon connaissance, faction et état.

**Acceptation :** Aucune révélation prématurée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-10 — Cinématiques
**Action :** Séquenceur réutilisé, checkpoints et interruption sûre.

**Acceptation :** Skip et lecture produisent même état final. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-11 — Expéditions
**Action :** Étapes versionnées, objectifs et reprise.

**Acceptation :** Récompense unique par étape. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-12 — Choix et conséquences
**Action :** Journal causal et effets locaux bornés.

**Acceptation :** Revisite cohérente. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-13 — Récompenses
**Action :** Transaction atomique et clé idempotente.

**Acceptation :** Rejeu sans duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-14 — Échec et reprise
**Action :** Résolutions alternatives et abandon explicite.

**Acceptation :** Pas de sauvegarde bloquée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-15 — Localisation
**Action :** Clés texte, sous-titres et variantes grammaticales.

**Acceptation :** Pas de chaînes manquantes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-16 — Validation lore
**Action :** Source par scène/page/ID Base et statut ORIGINAL.

**Acceptation :** Aucune extrapolation présentée comme canon. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-17 — Tests génératifs
**Action :** Seeds fixes, parcours automatiques et invariants.

**Acceptation :** Rapport de solvabilité reproductible. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### NARR12-18 — Observabilité
**Action :** Journal de décisions du directeur et métriques de répétition.

**Acceptation :** Diagnostic sans données personnelles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
QuestId, instance, version, objectifs, réservations, indices, décisions et journal de récompenses persistants. Tranches : biomask→indice→enquête→résolution; rival→rencontre→retrait→revisite; expédition→checkpoint→extraction; campagne→cinématique→skip→bilan. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.

## Suite de consolidation
Auditer le journal officiel des mises à jour No Man's Sky par version et date, sans présumer exhaustivité des annexes; mapper chaque capacité vers code, PR, fiche existante ou écart vérifié. Dédupliquer avant chiffrage.
