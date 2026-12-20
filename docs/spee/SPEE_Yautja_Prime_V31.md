# SPEE V3.1 — Yautja Prime

Statut : spécification, non implémentée. 17 décembre 2026. Commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Audit détaillé des entrées et Excel encore ouvert.

## Principes de fidélité
Références primaires candidates : Predator: Badlands (monde natal et relations de clan), AVP Requiem (séquence du monde natal de Wolf). Références secondaires : jeux Predator et comics, uniquement pour les éléments effectivement attestés dans leur continuité. Pour chaque lieu, conserver œuvre, édition, scène/page, captures autorisées, angles, dimensions mesurées ou estimées, degré de confiance et droits. Ne pas fusionner automatiquement les représentations divergentes. Aucun rayon, climat global ou plan de capitale canonique supposé. Les zones non montrées sont originales. Les images de référence ne sont pas des assets distribuables.

## Régions et progression
Désert rocheux : initiation, chemins de falaise, refuges. Forêt : Predkour, chasse et mentorat. Quartiers populaires : logements, artisans, vie civile. Cités de clans : marchés, diplomatie, ateliers. Montagnes : sanctuaires et épreuves. Volcans : zones de haut rang. Forêts bioluminescentes : faune rare. Souterrains : cavernes et ruines. Territoires Bad Blood : mandats fictifs. Citadelle royale : hub original du projet, non canonique par défaut. Réserves : formation et rites. Ports : hangars et transport. Vérifier chaque zone contre les identifiants déjà présents avant création. Les accès par rang sont des règles de jeu, non des barrières physiques arbitraires ; prévoir avertissement, escorte ou accès alternatif selon quête.

## Architecture et vie quotidienne
Modules : habitation, forge, marchand, clinique/prothèses, chenil, écurie, salle de trophées, salle de conseil, sanctuaire, hangar, archives biomask. Construire extérieur et intérieur dans un même référentiel métrique. Portes et mobilier compatibles avec les familles morphologiques ; vérifier clearance des dreads, armures et grands gabarits. Les architectures originales utilisent une grammaire de matériaux et silhouettes documentée, sans recopier une ville humaine. PNJ : jeunes, mentors, artisans, soigneurs, gardiens, pilotes, anciens, éleveurs, chasseurs, représentants de clans. Horaires, relations, ressources et accès persistent ; ne pas supposer que tous sont chasseurs. Rang, clan et réputation sont indépendants. Les traditions et rites non attestés sont originaux.

## Contrats candidats
HomeworldRegion : id stable, worldId, continuityId, provenance[], geometryRef, biomeId, accessPolicyId, settlementIds[], routeIds[], encounterProfileId, version. Settlement : id, clanId, buildingIds[], services[], populationProfileId, localFrame, sourceStatus. LoreAnchor : sourceId, sceneLocator, referenceIds[], confidence, measuredDimensions, originalExtensions[]. RegionState : worldKey, regionId, revision, factionState, serviceState, persistentDeltas. Réutiliser WorldKey, TileKey et transactions V1.3 ; pas de deuxième sauvegarde du personnage. Séparer contenu canonique, adaptation gameplay et original. Export via World Studio V2.9 avec validation des liens et manifeste épinglé.

## Prototype
Une région rocheuse, un port, une forge, un mentor, un sentier de chasse et un retour au vaisseau. Utiliser un décor proxy clairement identifié avant validation des références. Parcours : approche orbitale, atterrissage, sortie, déplacement, interaction artisan, contrat d'initiation, retour, sauvegarde/rechargement. Comparer FPS/TPS/2D, vérifier même équipement et même inventaire. Tester gabarit Jungle Hunter puis Super Predator. Pas de production massive avant validation de cette tranche verticale.

## Lots et critères
| ID | Travail | Acceptation |
|---|---|---|
| YP-01 | Audit Base/jeu/Excel | inventaire sourcé et identifiants réconciliés |
| YP-02 | Atlas des scènes | références multiples, inconnues explicites |
| YP-03 | Carte régionale | frontières et provenance versionnées |
| YP-04 | Terrain | raccords sans fissure, collisions |
| YP-05 | Architecture | dimensions et intérieurs cohérents |
| YP-06 | Hubs et services | transactions sans duplication |
| YP-07 | Clans et PNJ | états persistants, horaires |
| YP-08 | Rites et rangs | accès et progression vérifiés |
| YP-09 | Faune et flore | profils par biome, sources |
| YP-10 | Transport | parcours continu port-surface |
| YP-11 | Morphologies | deux gabarits testés |
| YP-12 | World Studio | export/import reproductible |
| YP-13 | QA | preuves ingame et non-régression |

## Risques et décisions
Carte globale, échelles et régions originales proposées, pas validées. Aucun asset ni code produit. Licences, Bible du jeu et Excel à vérifier. Pas de certification 1:1 sans comparaison effective. Les budgets et seuils des annexes précédentes restent candidats. Prochaine passe V3.2 : The Isles, atlas régional, points d'entrée et tranche verticale.

## Addendum V3.2 — priorité à l’existant
Consulter [SPEE_Isles_Existant_V32.md](SPEE_Isles_Existant_V32.md). Les registres natifs de The Isles et les dix régions du monde natal priment sur les cartes conceptuelles antérieures. Importer les identifiants et règles, vérifier les échelles, ne pas recréer les contenus déjà présents. Classeur 47 feuilles identifié mais non lu directement.
