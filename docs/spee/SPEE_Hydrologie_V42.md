# SPEE V4.2 — Hydrologie avancée

Statut : spécification, non implémentée. Sources natives vérifiées le 17 décembre 2026 : Base 32018b8d, jeu d9d23e0e, app/game/data/islesSouterrainsV2.json. Complète SPEE_Maritime et GEO V4.1.

## Existant prioritaire

| kind | profondeur m | floodable | maximum m |
|---|---|---:|---:|
| egouts | 4–9 | 1 | 2.5 |
| parking | 3–12 | .7 | 1.8 |
| mine | 15–60 | .5 | 3 |
| galerie | 4–14 | .5 | 2 |
| karst | 6–40 | .9 | 3 |
| bunker | 8–25 | 0 | 0 |
| service | 3–10 | .3 | 1.5 |
| laves | 5–30 | 0 | 0 |

Conserver les identifiants, accès, offsets et neuf liens natifs, dont egouts-downtown, ember-lava-tubes, verdant-caves, redmesa-underground et blackrock-prison. Facteurs météo natifs pluie .4, orage .8, tempête 1 ; seuils wadeMax .6 m, swimMax 1.4 m ; facteurs déplacement .75 et .5. Ne pas déduire une formule exacte sans lire islesSouterrainsV2.ts. Aucun réseau nouveau dans les biomes exclus sans décision explicite.

## Architecture proposée

1. Terre : bathymétrie et altitude référencées à un datum commun ; GEBCO/EMODnet/IGN candidats, vérifier licences et résolution. Ne pas inventer de précision locale.
2. Mondes originaux : bassin versant déterministe à partir du relief GEO, direction d'écoulement, accumulation, dépressions et exutoires. Conserver lacs fermés, karsts et pertes naturelles. Calcul global grossier puis raffinement local avec conditions aux limites communes.
3. Océans : surface sphérique, marées harmoniques paramétrées, houle spectrale visuelle, courant vectoriel et bathymétrie. Marée et houle distinctes. Collisions et rendu échantillonnent la même surface de référence.
4. Rivières : graphe orienté, débit en m³/s, largeur et profondeur dérivées de sections, cascades aux ruptures de pente ; éviter les cours d'eau remontant sans pompe. Nappes : réservoirs et échanges simplifiés, pas simulation moléculaire.
5. Inondations : volume conservé par compartiment, entrées pluie/ruissellement, sorties drainage/évaporation ; en mode compatibilité utiliser la règle native comme autorité et non une deuxième simulation concurrente. Fermeture des chemins selon état validé.
6. Liquides extraterrestres : densité, viscosité, température, opacité, corrosivité, phase, compatibilité matériaux. Eau, saumure, hydrocarbures, lave et liquides fictifs ; propriétés inconnues marquées proposées. Pas de nage dans la lave par défaut.
7. Physique : pression hydrostatique p=p0+rho*g*h en approximation locale ; flottabilité rho*g*volume immergé ; traînée relative au courant. Limites équipement, respiration, étanchéité et profondeur paramétrées sans prétendre au canon.
8. Rendu : réfraction, absorption spectrale, turbidité, caustiques, mousse, particules, transition caméra surface/sous-eau ; audio filtré, bulles, impacts, vibrations ; vision biomask selon capacités attestées et paramètres gameplay.
9. Streaming : tuiles bathymétriques et volumes d'eau indépendants mais versionnés ensemble ; préchargement vertical et horizontal, collisions avant entrée, aucune chute à travers le fond. Simulation locale fine, lointaine agrégée.
10. Persistance : graine, version, temps de jeu, états de vannes, niveaux et mutations ; pas de sauvegarde de chaque vague. Reprise transactionnelle et absence de duplication.

## Contrats candidats (TypeScript)

```ts
type FluidProfile = { id:string; densityKgM3:number; viscosityPaS:number; temperatureK:number; opacity:number; corrosivity:number; provenance:string };
type WaterBody = { id:string; bodyId:string; fluidId:string; datumId:string; kind:'ocean'|'lake'|'river'|'aquifer'|'cave'; geometryRef:string; version:number };
type HydroEdge = { id:string; from:string; to:string; dischargeM3S:number; capacityM3S:number };
type HydroState = { id:string; volumeM3:number; levelM:number; tick:number; revision:number };
```

Valider unités, valeurs finies, références, volumes non négatifs et migrations. Les contrats sont proposés, non présents dans le dépôt.

## Prototype et critères

The Isles : côte Shallows, épave Meridian, mangroves, puis égouts Calder. Pelagos-M ensuite, mission ocean-leviathan inchangée. Aucun boss ajouté sans audit. Tests HYD-01 datum et raccord de tuiles ; 02 déterminisme ; 03 écoulement ; 04 bilan de volume ; 05 marée ; 06 courant et flottabilité ; 07 pression ; 08 transition surface ; 09 compatibilité inondation native ; 10 navigation et extraction ; 11 sauvegarde/reprise ; 12 fluides distincts ; 13 performance (budget à mesurer, cible globale 60/30 FPS) ; 14 captures et non-régression. Tests à exécuter, aucun résultat revendiqué.

## Dépendances et risques

GEO V4.1, terrain sphérique V2.1, atmosphère V2.2, physique V2.3, transports V2.5, persistance, audio V2.7. Risques : datum incohérent, coût GPU, fuite aux frontières, double autorité sur les inondations, licences, absence de modèles submersibles vérifiés. Audit Excel toujours ouvert. Aucun changement GitHub.
