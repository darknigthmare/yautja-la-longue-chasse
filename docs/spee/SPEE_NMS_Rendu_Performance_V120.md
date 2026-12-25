# SPEE V12 — Rendu, animation, audio, performance et accessibilité

Références fonctionnelles : Prisms, Next Generation, Fractal, Worlds I/II, Waypoint; https://www.nomanssky.com/release-log/. Réutiliser #450, #455, #467, #471 et #478–484 après audit. Les fiches sont des exigences proposées, pas des absences confirmées. Ne pas imposer de nouveau moteur. Fidélité 1:1 uniquement avec références attestées, droits et limites documentés.

## Rendu

### ART12-REN-01 — PBR
**Production :** Matériaux métal, peau, os, tissus et surfaces organiques; profils par référence.

**Acceptation :** Comparaison sous éclairages neutre et en jeu. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-02 — Atmosphère
**Production :** Diffusion, horizon et couches selon astre.

**Acceptation :** Transition continue sol-orbite. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-03 — Nuages
**Production :** Volume ou approximation selon qualité.

**Acceptation :** Ombres et météo cohérentes. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-04 — Océans
**Production :** Reflets, vagues, écume et caustiques.

**Acceptation :** Surface et plongée sans rupture. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-05 — Éclairage
**Production :** Soleils, intérieurs, lampes et bioluminescence.

**Acceptation :** Exposition stable et lisibilité. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-06 — Ombres
**Production :** Cascades ou équivalent adapté au moteur.

**Acceptation :** Pas de scintillement excessif. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-07 — Végétation
**Production :** Instanciation, vent et interaction.

**Acceptation :** Densité et collisions cohérentes. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-08 — Ciel
**Production :** Étoiles, lunes, anneaux et nébuleuses.

**Acceptation :** Positions compatibles carte locale. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-09 — Post-traitement
**Production :** Tonemapping, bloom et exposition réglables.

**Acceptation :** Pas de perte de lisibilité. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-REN-10 — Camouflage
**Production :** Distorsion optique et profils de panne.

**Acceptation :** Effet distinct de la logique de détection. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

## Animation et modèles

### ART12-ANI-01 — Morphologies
**Production :** Rig par gabarit et sockets compatibles.

**Acceptation :** Pas de déformation majeure. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-02 — Locomotion
**Production :** Marche, course, saut, escalade, nage et vol.

**Acceptation :** Transitions et contact sol. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-03 — Visages
**Production :** Mandibules, expressions et masque.

**Acceptation :** Références multi-angle. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-04 — Dreads
**Production :** Simulation ou animation selon LOD.

**Acceptation :** Collisions et stabilité. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-05 — Équipements
**Production :** Armes, bracelet, medicomp et prothèses.

**Acceptation :** Synchronisation avec action. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-06 — Vaisseaux
**Production :** Ailes, trains, portes et propulseurs.

**Acceptation :** État visuel conforme au gameplay. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-07 — Faune
**Production :** Locomotion, repos, attaque et fuite.

**Acceptation :** Comportement et échelle cohérents. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-08 — Interactions
**Production :** Sas, cockpit, forge, trophées et montures.

**Acceptation :** Alignement et interruption. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-ANI-09 — LOD animation
**Production :** Fréquence et simplification selon distance.

**Acceptation :** Pas de disparition d'état. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

## VFX et audio

### ART12-FX-01 — Plasma
**Production :** Projectiles, impacts et chaleur stylisés selon source.

**Acceptation :** Synchronisation avec hit logique. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-02 — FTL
**Production :** Transition, distorsion et audio par coque.

**Acceptation :** Option mouvements réduits. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-03 — Avaries
**Production :** Étincelles, fumée et alarmes.

**Acceptation :** Correspondance pièce endommagée. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-04 — Météo
**Production :** Pluie, poussière, foudre et tempêtes.

**Acceptation :** Effets bornés et lisibles. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-05 — Visions
**Production :** Thermique et profils biomask attestés.

**Acceptation :** Détection indépendante du rendu. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-06 — Sang et trophées
**Production :** Effets fictifs par espèce et options de visibilité.

**Acceptation :** État et animation cohérents. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-07 — Audio spatial
**Production :** Atténuation, occlusion et intérieur/extérieur.

**Acceptation :** Écoute humaine et transitions. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-08 — Ambiances
**Production :** Biomes, vaisseaux, faune et stations.

**Acceptation :** Boucles sans coupures audibles. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-09 — Interface sonore
**Production :** Glyphes, alertes et mimicry.

**Acceptation :** Volume indépendant et sous-titres. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-FX-10 — Mixage
**Production :** Bus musique, voix, effets et ambiance.

**Acceptation :** Limiteur et réglages persistants. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

## Performances

### ART12-PERF-01 — Baseline
**Production :** Mesurer matériel, navigateur, résolution et scène.

**Acceptation :** Rapport reproductible. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-02 — Streaming
**Production :** Tuiles, ressources et préchargement borné.

**Acceptation :** Pas de blocage durable en transition. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-03 — LOD
**Production :** Géométrie, textures et impostors.

**Acceptation :** Silhouette et identité préservées. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-04 — Culling
**Production :** Frustum, occlusion et distance selon moteur.

**Acceptation :** Entités hors écran persistantes. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-05 — Instanciation
**Production :** Faune, végétation et débris compatibles.

**Acceptation :** Réduction mesurée des appels de rendu. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-06 — Mémoire
**Production :** Budgets CPU/GPU, cache et libération.

**Acceptation :** Session longue sans croissance incontrôlée. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-07 — Simulation
**Production :** Fréquence adaptative et résumés hors écran.

**Acceptation :** Résultats déterministes. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-08 — Qualité
**Production :** Profils bas/moyen/haut et résolution dynamique si supportée.

**Acceptation :** Comparaison FPS/p95 et rendu. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-09 — Chargement
**Production :** Mesurer démarrage, FTL et atterrissage.

**Acceptation :** Progression et annulation sûres. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-PERF-10 — Compatibilité
**Production :** Matrice navigateur, GPU, mobile et desktop.

**Acceptation :** Dégradation explicite sans promesse de port natif. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

## Accessibilité et modes

### ART12-UX-01 — Commandes
**Production :** Remappage clavier/manette/tactile si supporté.

**Acceptation :** Conflits et focus testés. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-02 — HUD
**Production :** Échelle, contraste et densité réglables.

**Acceptation :** Lisibilité mobile et desktop. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-03 — Mouvements réduits
**Production :** Désactiver secousses, flash et distorsions excessives.

**Acceptation :** Options persistantes. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-04 — Audio accessible
**Production :** Sous-titres, alertes visuelles et volumes.

**Acceptation :** Informations non exclusivement sonores. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-05 — Mode photo
**Production :** Caméra libre bornée, pause et export local si supporté.

**Acceptation :** Aucune mutation campagne. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-06 — VR
**Production :** Prototype optionnel après stabilité solo, confort et locomotion.

**Acceptation :** Test matériel réel, pas de promesse sans support. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-07 — Gyroscope
**Production :** Contrôle optionnel sur appareils compatibles.

**Acceptation :** Calibration et désactivation. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-08 — Codex
**Production :** Découvertes, filtres, sources et favoris.

**Acceptation :** Recherche et persistance. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

### ART12-UX-09 — Difficulté
**Production :** Profils personnalisables et règles explicites.

**Acceptation :** Migration et sauvegarde isolée. Tester régression historique et reprise si applicable; conserver captures, mesures et source.

## Protocole QA
Relever SHA, branche, navigateur, GPU, CPU, RAM, résolution, qualité et seed. Scènes : hangar, vol orbital, entrée atmosphérique, jungle dense, ville, océan, duel, meute, catastrophe. Mesurer FPS médian, p95 temps de frame, mémoire, appels de rendu, chargement et stabilité en session longue; fixer budgets après baseline réelle, pas de chiffres inventés. Comparer captures multi-angle aux sources; écoute humaine sur casque et haut-parleurs; vérifier accessibilité, pause et reprise. Aucun test runtime effectué dans cet avenant. VR et ports natifs restent conditionnels.
