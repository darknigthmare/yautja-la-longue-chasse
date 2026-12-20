# SPEE V9.8 — Pièges et technologies de chasse

Statut : conception, aucun code modifié. Dépôts contrôlés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189.

## Sources et inventaire
[Catalogue weapon](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/weapon.md) : Lance-filet, Netgun AvP2, EMP Mine PHG, Proximity Mines Evolution, Laser Traps Evolution, Proximity Mines AVP 2010, Trip Mine Requiem PSP, Laser mines AVP Requiem. Ne pas fusionner les variantes ni transférer leurs statistiques. PHG Bear Trap, Audio Decoy, Motion Detector et drone Falconer : références candidates à recouper. Stase, balises et capteurs originaux : extensions à distinguer du canon. Inventaire physique et Excel non vérifiés.

## Contrats proposés
DeviceDefinition : stableId, sourceRefs, continuity, representationIds, allowedSurfaces, abstractEffectProfile, animationRefs, audioRefs. DeviceInstance : instanceId, ownerId, definitionId, worldKey, anchorId, pose, state, remainingEnergy, revision. DeviceEvent : eventId, instanceId, simulationTick, outcome. Effets exclusivement simulés dans le jeu, sans spécifications de fabrication réelle.

Cycle : inventaire → aperçu de placement → validation du support → déploiement animé → actif → événement → récupération ou épuisement. Placement refusé sans collision chargée. Écriture atomique de l'inventaire et de l'instance ; événement idempotent. Aucun effet hors ligne par défaut. Simulation distante agrégée, reprise déterministe ; pas de doublon au changement de caméra ou de LOD. Dispositif de diversion : son spatial et réaction IA selon perception, pas de téléportation de PNJ. Capture : état réversible selon profil, honneur évalué séparément. Drone : identité et batterie propres, retour ou perte persistante. Stase : accès et consentement narratif selon scénario, pas de récompense automatique.

## Production
P0 : diversion sonore et capteur de reconnaissance à Verdant, réutiliser les sons natifs après audit. P1 : dispositifs PHG et capture ; P2 : variantes AVP et drones ; P3 : extensions originales. Modèles GLB candidats, pivots, états déployé/rangé, VFX/SFX, collision et animations indépendants. Références multi-angles et séquences de jeu ; aucune fidélité 1:1 déclarée sans revue. Préserver sprites, sauvegardes et règles du moteur historique.

## Critères ouverts
- TRP98-01 — Identités stables et provenance : ouvert.
- TRP98-02 — Variantes non fusionnées : ouvert.
- TRP98-03 — Inventaire physique contrôlé : ouvert.
- TRP98-04 — Placement sur support valide : ouvert.
- TRP98-05 — Animation synchronisée : ouvert.
- TRP98-06 — Inventaire transactionnel : ouvert.
- TRP98-07 — Événement unique : ouvert.
- TRP98-08 — Persistance au rechargement : ouvert.
- TRP98-09 — Transition FPS/TPS sans duplication : ouvert.
- TRP98-10 — Streaming sans perte : ouvert.
- TRP98-11 — Perception IA cohérente : ouvert.
- TRP98-12 — Honneur indépendant : ouvert.
- TRP98-13 — Récupération et épuisement : ouvert.
- TRP98-14 — Fidélité visuelle et audio revue : ouvert.
- TRP98-15 — Non-régression historique : ouvert.

Suite : V9.9 honneur et alignement.
