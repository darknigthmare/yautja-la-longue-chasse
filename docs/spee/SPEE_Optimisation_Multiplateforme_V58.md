# SPEE V5.8 — Optimisation multiplateforme
18 décembre 2026 — spécification non implémentée. Base 32018b8d, jeu d9d23e0e. [package.json natif](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/package.json) : build vinext, desktop Vite, production V94, lint, typecheck. Prébuild web prépare DLC, manifeste audio et données décor V19. Ne pas contourner ces étapes. Aucun benchmark exécuté.

## Profils expérimentaux
| Budget initial | Mobile | PC standard | PC élevé |
|---|---:|---:|---:|
| FPS cible | 30 | 60 | 60 |
| Temps image ms | 33,33 | 16,67 | 16,67 |
| Cache textures MiB | 128 | 384 | 768 |
| Cache géométrie MiB | 64 | 192 | 384 |
| Draw calls cible | 150 | 400 | 700 |
| Agents individuels proches | 36 | 72 | 144 |
| Résolution interne | 0,65–1 | 0,75–1 | 0,85–1 |
Ces budgets sont des hypothèses, non des mesures ni une garantie de mémoire totale. Respecter les limites détectées, notamment Safari iOS et les GPU intégrés. WebGL2 candidat de base, WebGPU facultatif. Ne pas déduire la VRAM disponible d'une API navigateur non fiable.

## Rendu et streaming
LOD selon erreur projetée en pixels, hystérésis et transitions; conserver silhouette et matériaux caractéristiques au premier plan. Frustum culling, occlusion prudente, instanciation des objets compatibles, imposteurs distants, atlas KTX2, GLB compressé après validation. Les collisions, IA et identités ne dépendent pas de la visibilité. Séparer cache CPU/GPU, libérer textures et buffers explicitement. Priorité aux colliders, puis terrain visible, puis détails. À 28000 km/h et 15 s, corridor théorique 116,67 km; précharger les niveaux grossiers, pas toute la zone à pleine résolution. Annuler les requêtes obsolètes; backpressure sur décodage et upload GPU. Worker pour génération et décodage; transferts de buffers sans copies inutiles. Garder un parent terrain jusqu'à disponibilité des enfants et colliders. Freiner ou maintenir une attente sûre si la trajectoire dépasse les données prêtes.

## Simulation
Pas fixe candidat 60 Hz, interpolation rendu. IA proche 5–10 Hz, groupes intermédiaires 1–2 Hz, événements distants agrégés. Promotion/démotion conserve ID, état, inventaire et horloge; pas de respawn causé par le culling. Garder les missions et combats critiques actifs. Limiter rattrapage par image sans perdre événements; pause explicite si onglet suspendu. Éviter progression hors connexion par défaut. Ne pas changer les règles PIT/RTS selon le profil graphique.

## Adaptation et instrumentation
Mesurer p50/p95/p99 frame time, images longues, CPU simulation, GPU si disponible, draw calls, triangles, octets estimés, latence tuiles, backlog workers, collisions manquantes et sauvegardes. Fenêtre glissante 5 s candidate; baisse graduelle après 3 fenêtres hors budget, hausse après 12 stables, cooldown 15 s. D'abord ombres, effets, résolution et LOD distant; jamais collisions ou identité. HUD de diagnostic /dev, export JSON avec commit, navigateur, GPU si autorisé, profil, scène, seed et version. Perte contexte GPU: suspendre commandes, sauvegarder état sûr, reconstruire ressources, reprendre sans doublon. Aucun chargement de modèle distant non autorisé.

## Protocole reproductible
Exécuter build web et desktop, lint, typecheck et tests natifs avant/après. Parcours P0: clan ship → orbite → Verdant → bâtiment → chasse → retour orbite; trois répétitions à froid et à chaud, 10 min chacune, puis 30 min de stress. P1 Calder dense, Shallows, météo, transition et interruption réseau. Tester PC AMD RX 6800 XT si disponible, GPU intégré, Android et iOS réels; ne pas assimiler émulation à mesure physique. Comparer captures identiques et logs. Cibles p95 16,67/33,33 ms à confirmer, p99 et pauses documentés. Vérifier absence de croissance mémoire monotone après cycles; mesurer temps de démarrage et taille téléchargée. Aucun résultat présumé.

## Critères ouverts
- PERF-01 — Build web natif sans régression
- PERF-02 — Build desktop natif sans régression
- PERF-03 — Profil mobile réel
- PERF-04 — Profil PC réel
- PERF-05 — LOD sans perte identité
- PERF-06 — Culling sans disparition logique
- PERF-07 — Streaming sans traversée terrain absent
- PERF-08 — Cache borné et libération GPU
- PERF-09 — IA distante déterministe
- PERF-10 — Adaptation sans oscillation
- PERF-11 — Perte contexte et reprise
- PERF-12 — Réseau lent et annulation
- PERF-13 — Persistance et absence de doublons
- PERF-14 — Captures comparables 1:1
- PERF-15 — Rapport reproductible p95/p99 et mémoire

Excel et inventaire exhaustif ouverts. Prochaine passe V5.9 : validation visuelle et tests automatisés.
