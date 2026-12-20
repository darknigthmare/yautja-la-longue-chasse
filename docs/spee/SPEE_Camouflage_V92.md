# SPEE V9.2 — Camouflage optique avancé

Statut : conception, aucun test runtime ni modification GitHub. Cohabitation obligatoire.

## Sources natives
- Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- Jeu : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- `app/game/hunterSpriteMotion.ts` : phases startup/active/recovery, horloge cloak-phase, progression calculée depuis les ticks restants. Ne pas modifier les timings PIT ni substituer une animation de camouflage à une attaque active.
- Références à contrôler : Predator 1987, Predator 2, Prey, AVP 2010, PHG. Ne pas présumer que toutes les générations réagissent identiquement à l'eau ou aux attaques.

## Contrat proposé
CloakDefinition : id, referenceLinks, compatibleMorphologies, energyCost, activationDuration, recoveryDuration, spectralTransmission, disturbanceRules, representationIds. CloakInstance : equipmentInstanceId, phase, phaseElapsed, energy, integrity, disturbanceUntil, revision. Unités SI et secondes ; paramètres numériques à mesurer, pas de valeurs canon inventées. Les transitions sont déterministes sur le temps actif. Les événements d'impact ont un ID unique ; une recharge ne répare pas automatiquement un dommage. Sauvegarde SPEE indépendante, pas de transfert de récompenses.

## Rendu
Passage opaque puis capture de scène sans le porteur, masque de profondeur et normales, réfraction limitée aux pixels de la silhouette, composition transparente triée, traitement des accessoires avec le même groupe de camouflage. Éviter la lecture/écriture simultanée de la cible GPU, les halos aux bords d'écran et la disparition des collisions. FPS : bras et arme adaptés, TPS : corps complet. Ombres, reflets, eau, particules et occlusion à vérifier par profil. Mode faible : approximation sans capture coûteuse. Aucun shader 3D imposé aux sprites historiques. LOD visuel indépendant de la simulation.

## Détection
Séparer perception optique, thermique, acoustique, traces et capacités propres aux espèces. Bruit, vitesse, pluie, végétation, impacts, immersion et énergie alimentent les règles du profil ; aucune invisibilité universelle. Les traces restent persistantes. Les PNJ ne reçoivent pas la position exacte sans indice valide. Une perturbation visuelle ne révèle pas automatiquement à tous les observateurs. Les seuils de détection sont du gameplay original à calibrer.

## Production
P0 Jungle Hunter : activation, déplacement, impact, arrêt, recharge, sauvegarde, retour au moteur historique. P1 City Hunter et Feral : profils séparés, eau et météo. P2 autres variantes documentées et technologies originales explicitement étiquetées. Références multi-angles, comparaison en mouvement, mêmes conditions de lumière et caméra. Pas de certification 1:1 automatique.

## Critères ouverts
- CLO92-01 — Phases déterministes et transitions interrompables : ouvert.
- CLO92-02 — Énergie bornée et absence de recharge dupliquée : ouvert.
- CLO92-03 — Persistance de l’intégrité et de la phase : ouvert.
- CLO92-04 — Réfraction limitée à la silhouette et profondeur correcte : ouvert.
- CLO92-05 — Accessoires et dreadlocks intégrés : ouvert.
- CLO92-06 — FPS et TPS cohérents : ouvert.
- CLO92-07 — Pluie et immersion selon profil documenté : ouvert.
- CLO92-08 — Impacts et interférences localisés : ouvert.
- CLO92-09 — Détection optique distincte de thermique : ouvert.
- CLO92-10 — Sons et traces indépendants : ouvert.
- CLO92-11 — LOD sans changement de logique : ouvert.
- CLO92-12 — Mode faible et récupération GPU : ouvert.
- CLO92-13 — Aucune régression PIT ni moteur historique : ouvert.
- CLO92-14 — Tests de sauvegarde et alternance des moteurs : ouvert.
- CLO92-15 — Validation visuelle multi-références et provenance : ouvert.

## Blocages
Excel natif non lu directement ; inventaire physique, profils canon détaillés, shaders et mesures GPU non vérifiés. Aucun rendu ingame SPEE disponible.
