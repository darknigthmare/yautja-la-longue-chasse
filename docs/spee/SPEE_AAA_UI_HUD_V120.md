# SPEE V12 — Interfaces AAA et HUD

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #455, #459, #463, #466, #473, #475 et #484; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les interfaces attestées sont reproduites par variante; les extensions modernes restent ORIGINAL et ne remplacent pas les HUD officiels.

### UIAAA12-01 — Architecture UI
**Action :** Réutiliser framework existant, séparer état campagne et présentation.

**Acceptation :** Navigation sans mutation implicite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-02 — Design tokens
**Action :** Typographie, couleurs, espacements et états par faction.

**Acceptation :** Contraste et cohérence. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-03 — Diegetic UI
**Action :** Interfaces intégrées au biomask et aux objets 3D.

**Acceptation :** Alternative lisible hors diégèse. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-04 — Hologrammes
**Action :** Projection 3D, transparence et profondeur avec fallback 2D.

**Acceptation :** Lisibilité et coût GPU mesurés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-05 — HUD adaptatif
**Action :** Priorité selon vol, chasse, combat et exploration.

**Acceptation :** Aucune alerte critique masquée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-06 — Data-driven UI
**Action :** Sélecteurs et données normalisées par ID.

**Acceptation :** Même inventaire dans toutes vues. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-07 — Virtualisation
**Action :** Listes longues, pagination et recherche indexée.

**Acceptation :** Mesurer latence sur catalogue Base réel. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-08 — Télémétrie
**Action :** État des modules et capteurs, fréquence bornée.

**Acceptation :** Diagnostic fidèle à la simulation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-09 — Prévisualisation 3D
**Action :** Caméra orbitale, éclairage neutre et chargement progressif.

**Acceptation :** Même modèle que gameplay. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-10 — Carte multi-échelle
**Action :** Index spatial et clustering des marqueurs.

**Acceptation :** Destination stable entre carte et vol. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-11 — Responsive
**Action :** Zones sûres, tailles tactiles et densité adaptative.

**Acceptation :** Tests mobile et desktop. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-12 — Manette
**Action :** Navigation focus, remappage et glyphes selon périphérique.

**Acceptation :** Aucun piège de focus. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-13 — Accessibilité
**Action :** Contraste, texte redimensionnable, alternatives aux couleurs et sons.

**Acceptation :** Parcours clavier complet. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-14 — Localisation
**Action :** Clés traduisibles, glyphes fictifs distincts et fallback.

**Acceptation :** Pas de texte tronqué. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-15 — Performance UI
**Action :** Batching, invalidation ciblée et profilage.

**Acceptation :** Mesures CPU/GPU et mémoire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-16 — Résilience
**Action :** États chargement, erreur, hors ligne et reprise.

**Acceptation :** Aucune perte de transaction. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-17 — Tests visuels
**Action :** Captures par résolution, thème et mode.

**Acceptation :** Régression détectée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UIAAA12-18 — Sécurité
**Action :** Validation des actions et données non fiables, aucun secret client.

**Acceptation :** Refus sans mutation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
Une source d'état par domaine, composants UI sans mutation implicite, actions validées et journalisées. Parcours : menu→hangar→carte→vol→HUD→chasse→trophée→codex; personnalisation→prévisualisation→sauvegarde; diagnostic→réparation. Tester clavier, manette et tactile si supportés, contraste et mouvements réduits. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
