# SPEE V12 — Moteur audio spatial AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #450, #455, #457, #459, #463, #466, #471 et #473; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Fidélité sonore 1:1 conditionnée aux références et droits; ne pas extraire ni redistribuer de ressources non autorisées. Les sons originaux restent identifiés.

### AUD12-01 — Architecture audio
**Action :** Auditer moteur natif, graphe de bus et horloge audio; séparer événements gameplay et rendu.

**Acceptation :** Un événement ne joue pas deux fois après reprise. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-02 — Spatialisation HRTF
**Action :** Position, orientation et atténuation selon support; fallback stéréo.

**Acceptation :** Tests casque et haut-parleurs. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-03 — Occlusion acoustique
**Action :** Raycasts bornés ou graphe de portails, filtrage selon matériau.

**Acceptation :** Porte ouverte/fermée audible. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-04 — Propagation acoustique
**Action :** Approximation diffraction et réflexion, sans prétendre au ray tracing natif.

**Acceptation :** Comparer coût et écoute. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-05 — Réverbération
**Action :** Zones et convolution si compatible, transitions progressives.

**Acceptation :** Pas de rupture audible. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-06 — Audio streaming
**Action :** Chargement asynchrone, cache et préchargement selon scène.

**Acceptation :** Mesurer latence et mémoire. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-07 — Audio LOD
**Action :** Priorités, virtualisation des voix et limites de polyphonie.

**Acceptation :** Alertes essentielles préservées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-08 — Mixage dynamique
**Action :** Bus voix, musique, effets, ambiance et interface; ducking et limiteur.

**Acceptation :** Pas de saturation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-09 — Audio procédural
**Action :** Variations originales bornées par paramètres de surface et météo.

**Acceptation :** Ne pas modifier sons officiels de référence. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-10 — Musique adaptative
**Action :** Transitions par état narratif, pistes autorisées ou originales.

**Acceptation :** Synchronisation et absence de coupure. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-11 — Vocalisations
**Action :** État, espèce, variante et contexte; éviter répétitions.

**Acceptation :** Identité sonore distincte. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-12 — Mimicry
**Action :** Enregistrements de jeu autorisés, métadonnées et lecture contextualisée.

**Acceptation :** Pas de capture micro sans consentement. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-13 — Perception IA
**Action :** Événements acoustiques logiques séparés du volume utilisateur.

**Acceptation :** Couper audio ne change pas détection. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-14 — Milieux
**Action :** Filtrage sous-marin, atmosphère et vide selon convention explicite.

**Acceptation :** Transitions cohérentes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-15 — Accessibilité
**Action :** Sous-titres directionnels, alertes visuelles et volumes séparés.

**Acceptation :** Parcours sans audio. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-16 — Qualité source
**Action :** Masters sans perte si autorisés, encodages adaptés au web et métadonnées.

**Acceptation :** Comparer qualité et poids. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-17 — Robustesse
**Action :** Autoplay, suspension onglet, changement périphérique et reprise.

**Acceptation :** Pas de boucle orpheline. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### AUD12-18 — Profilage
**Action :** Voix actives, CPU, mémoire, latence et underruns.

**Acceptation :** Rapport reproductible et écoute humaine. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
Catalogue sonore immuable par variante, événements gameplay idempotents, bus et priorités partagés. Tester jungle→grotte→vaisseau→orbite→surface, biomask→chasse→mimicry, bataille et reprise onglet. Mesurer CPU, mémoire, latence et voix actives; écoute humaine obligatoire. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
