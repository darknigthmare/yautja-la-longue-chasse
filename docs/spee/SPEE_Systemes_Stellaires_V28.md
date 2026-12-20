# SPEE V2.8 — Systèmes stellaires

Statut : spécification, non implémentée. Dépôts consultés le 17/12/2026 : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement de commit retourné depuis V2.7.

## Identité et intégration
Réutiliser galaxyRegistry.ts et planetaryOrbitV1.ts après audit. Les coordonnées normalisées de la carte actuelle ne constituent pas des distances physiques. Maintenir une projection cartographique distincte des coordonnées de simulation. Ne pas renommer les IDs existants ni déduire une masse ou une orbite canonique à partir du dessin. Importer le snapshot Base épinglé par commit et SHA ; provenance par propriété : attestée, estimée, originale, inconnue. Préserver les continuités et les sauvegardes. Le système solaire réel utilise des données astronomiques autorisées, avec époque et unités explicites ; The Isles reste une couche fictive terrestre.

## Contrats candidats
```ts
type Orbit = { parentId: string; semiMajorAxisM: number; eccentricity: number; inclinationRad: number; ascendingNodeRad: number; periapsisRad: number; meanAnomalyRad: number; epochGameS: number };
type CelestialBody = { id: string; systemId: string; kind: 'star'|'planet'|'moon'|'asteroid'|'comet'|'station'|'anomaly'; massKg?: number; radiusM?: number; orbit?: Orbit; sourceIds: string[]; generatorVersion: string };
```
Valider unités SI, valeurs finies, masses positives, absence de cycles parentaux, références résolues. Les objets non liés ou anomalies utilisent un contrat de trajectoire séparé. Les systèmes binaires utilisent un barycentre explicite ; pas de double comptage de masse. Les paramètres physiques manquants restent inconnus jusqu'à attribution d'une valeur de simulation étiquetée originale.

## Génération
1. Fixer seed, version et contraintes du catalogue. 2. Générer étoiles et luminosité. 3. Déterminer régions orbitales candidates. 4. Générer planètes, lunes, anneaux et petits corps. 5. Contrôler intersections et stabilité approximative ; rejeter les configurations invalides. 6. Déduire flux stellaire, température indicative et contraintes atmosphériques ; ne pas assimiler zone habitable à présence de vie. 7. Placer stations et points d'intérêt selon factions et économie. 8. Émettre un manifeste immuable, puis appliquer les deltas persistants.

## Simulation
Orbites képlériennes analytiques pour la majorité des corps, résolution numérique de l'anomalie excentrique avec limite d'itérations ; validation des orbites elliptiques e dans [0,1). Les trajectoires ouvertes sont un module ultérieur. Période T=2π sqrt(a³/μ), μ=G(M+m). Pour les binaires, approximation hiérarchique validée ou modèle spécifique ; aucune garantie de stabilité à long terme sans analyse dédiée. Rotation et inclinaison axiale indépendantes ; éclipses via géométrie des occultations. Temps de jeu monotone, pas de progression hors ligne par défaut. Ne pas intégrer toutes les orbites image par image : évaluer à l'époque demandée. Utiliser coordonnées double précision, repères locaux et origine flottante. Les distances physiques restent distinctes des distances compressées de gameplay ; tout saut de repère conserve identité, orientation et vitesse relative.

## Exploration et rendu
Carte galactique → système → orbite → approche → atmosphère → surface. Voyage rapide optionnel, transaction idempotente et destination vérifiée. Étoiles : disque apparent et exposition HDR ; ne pas afficher une étoile comme une surface accessible. Géantes gazeuses : couches atmosphériques, aucune surface solide inventée. Anneaux : impostor distant, particules locales bornées, collisions seulement dans zones actives. Astéroïdes : génération stable par cellule, ressources et épaves persistantes par ID. Nébuleuses : volumes à faible résolution et intégration progressive. Stations : repère orbital mobile, amarrage, transfert atomique vers intérieur. Les anomalies fictives sont séparées de la simulation astronomique standard.

## Gameplay
Contrats de reconnaissance, exploration d'épaves, rendez-vous de clan, découverte de lunes, transport et exploration de réserves. Les événements rares utilisent un registre d'unicité. Les factions, ressources et missions référencent les IDs du catalogue, jamais les noms affichés. Aucun événement procédural ne réécrit un événement canonique. Les découvertes et changements de propriété persistent, même lorsque le système est déchargé.

## Budgets et tests
Candidats : 1 système détaillé actif, 2 systèmes voisins en préchargement de métadonnées, objets lointains analytiques, instanciation des astéroïdes, cache borné par profil. Mesurer CPU/GPU, mémoire et latence avant de fixer les seuils. Tests :
- STL-01 audit des registres et Excel ; preuve des chemins et versions.
- STL-02 import stable ; aucun doublon ni ID orphelin.
- STL-03 unités et époque ; conversion aller-retour contrôlée.
- STL-04 orbites ; période terrestre approximative et fermeture orbitale.
- STL-05 barycentres ; conservation de la position relative.
- STL-06 génération ; même seed/version = même manifeste.
- STL-07 validation ; rejet des cycles et paramètres non finis.
- STL-08 éclairage ; cohérence rotation, saisons et éclipses.
- STL-09 anneaux et astéroïdes ; absence de duplication au streaming.
- STL-10 stations ; transfert sans perte d'inventaire.
- STL-11 persistance ; découverte conservée après rechargement.
- STL-12 performance ; mesurer le parcours carte-orbite-surface.
- STL-13 fidélité ; références multiples, provenance et captures ingame.

## Prototype prioritaire
Soleil, Terre, Lune et station fictive de test ; Terre et Lune à échelle physique, carte lisible indépendamment. Démontrer orbite, approche, transfert et retour avec une seule sauvegarde. Puis système binaire original et planète de réserve existante. Références visuelles candidates : Elite Dangerous, SpaceEngine, No Man's Sky, Mass Effect ; références Predator/AVP prioritaires pour les appareils et lieux attestés. Aucune capture SPEE ni asset nouveau produit. Audit Excel, licences et paramètres du catalogue restent ouverts. Prochaine passe V2.9 : éditeur de mondes et outils développeurs.
