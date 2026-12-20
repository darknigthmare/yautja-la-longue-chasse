# SPEE V5.3 — Conversion des cartes 2D/2.5D vers la 3D
Statut : conception, aucun convertisseur exécuté. Sources : jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189 ; Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f.

## Sources natives et autorité
`app/game/data/islesArchipelagoV1.json` version interne 3 : plans propriétaire 2022–2023, contours relevés à la main, sizeKm [12,12.3], échelle ×4 annoncée. Vérifier la transformation effective dans le moteur avant de multiplier les coordonnées ; étendue nominale 48 × 49,2 km, non certifiée par mesure runtime. `islesLivingWorldV1.json` : reliefs, populations, routes, météo ; `islesSouterrainsV2.json` : profondeurs, accès, liens vers lieux en tuiles. Conserver IDs, orientations, biomes et graphes. Ne pas traiter les pixels d'une vue latérale comme coordonnées géographiques. Le plan du propriétaire prime sur une extrapolation décorative, les sources contradictoires sont signalées.

## Exemples réellement relus
| Zone | Position source | Stamp | Orientation |
|---|---|---|---|
| 1N.2 Le mur | 2.46,6.175 | quarantine-wall | 90 |
| 1N.3 Site de l’incident | 0.962,5.886 | argos-camp | non déclarée |
| 1S.2 La Route 9 | 2.285,10.199 | motel | 90 |
| 2.2 Montagne et lac | 5.4,2.1 | fire-tower | non déclarée |
| 2.4 Petite ville de Maple Hollow | 5.3,4.25 | town | non déclarée |
| 3.2 Sulfur Springs et la géothermie | 7.321,8.92 | geothermal | non déclarée |
| 3.4 Observatoire du volcan | 6.905,8.618 | observatory | 216 |
| 3.3 Le Vieux Port | 7.132,8.036 | harbor | 180 |

## Contrat proposé
```ts
interface MapConversionRecord {
  sourceId: string; sourceCommit: string; sourcePath: string;
  representation: 'topdown'|'side'|'isometric'|'tilemap';
  transformId: string; worldKey: string; generatorVersion: string;
  anchors: {id:string; sourceXY:[number,number]; localENU:[number,number,number]; yawDeg?:number}[];
  portals: {id:string; targetId:string; floorId:string}[];
  evidence: 'measured'|'authored'|'inferred'|'unknown';
  status: 'indexed'|'blocked'|'generated'|'connected'|'tested'|'fidelity-reviewed';
}
```
Transform versionné, axe source et origine explicités, coordonnées ENU en mètres, altitude selon datum. Pour une carte top-down, transformation affine calibrée par trois points non colinéaires ; vérifier résidus sur points indépendants. Pour une vue latérale, conserver axe horizontal et hauteur si calibrés, reconstruire profondeur à partir de plans ou références ; profondeur inconnue = hypothèse documentée. Ne pas convertir une orientation source en yaw sans tester convention et signe. IDs stables pour objets, portails et missions ; identités de rendu distinctes.

## Pipeline
1. Inventorier cartes, tuiles, collisions, objets, missions, scripts, sources et droits ; hacher les entrées.
2. Extraire contours et graphes, détecter auto-intersections, doublons et coordonnées hors limites ; ne jamais corriger silencieusement.
3. Calibrer axes, échelle, origine, orientation et altitude. Créer couche locale indépendante du futur ancrage terrestre.
4. Générer terrain à partir de contours, sommets et contraintes hydrographiques ; préserver routes et pentes praticables. Pas de simple extrusion uniforme.
5. Instancier bâtiments par stamp et orientation ; utiliser GLB existant si compatible ; sinon proxy clairement marqué puis asset dédié. Sprite en billboard uniquement si style ou LOD distant le justifie.
6. Générer volumes d'intérieur et sous-sol séparés, accès alignés, ponts et tunnels à niveaux distincts ; collisions et navmesh par étage.
7. Adapter déclencheurs, objectifs, interactions, faune, PNJ, météo et extraction au même état de campagne. Ne pas copier les récompenses.
8. Exporter tuiles, manifestes, collisions et provenance ; publier atomiquement après contrôle ; conserver version 2D et rollback.

## Prototype et ordre
P0 : zone Verdant et un accès de grotte natif `verdant-caves` ; vérifier IDs et géométrie du registre avant production. Démontrer approche aérienne, atterrissage, marche, chasse de reconnaissance, accès et retour. P1 : Calder (routes, bâtiments, métro), Shallows (littoral), Ember (relief et tunnels de lave). P2 : reste des Isles, monde natal (10 régions), huit réserves et DLC. P3 : conversion des théâtres RTS en représentations 3D distinctes, sans transfert des archives. Une carte latérale ne définit pas la profondeur d'une ville entière : compléter seulement avec références ou créations originales déclarées.

## Critères d'acceptation ouverts
| ID | Vérification |
|---|---|
| MAP3D-01 | Manifestes source/commit/hash et licences présents |
| MAP3D-02 | Tous les IDs natifs du périmètre conservés sans collision |
| MAP3D-03 | Transformation aller-retour testée, erreur numérique locale cible ≤1 cm, distincte de l'exactitude du plan |
| MAP3D-04 | Échelle ×4 appliquée exactement une fois selon code natif |
| MAP3D-05 | Contours sans trous ni auto-intersections non documentés |
| MAP3D-06 | Sommets et zones alignés sur contraintes natives |
| MAP3D-07 | Orientation des stamps vérifiée par repères |
| MAP3D-08 | Routes, ponts et tunnels connectés sans fusion d'étages |
| MAP3D-09 | Portails souterrains aller-retour et collisions valides |
| MAP3D-10 | Missions et récompenses identiques, transaction idempotente |
| MAP3D-11 | Changement 2D/3D conserve état, inventaire et position logique |
| MAP3D-12 | Aucun proxy présenté comme asset final 1:1 |
| MAP3D-13 | Captures top-down, latérale, TPS et aérienne comparées aux références |
| MAP3D-14 | Streaming et frame times mesurés sur PC/mobile |
| MAP3D-15 | Retour à la version native et sauvegardes testés |

## Suivi et blocages
Aucun code, maillage ou test runtime produit. Excel natif non lu directement ; ajouter les IDs MAP3D au suivi lors de l'audit G00. Ancrage terrestre, convention d'axes, transformation effective, géométrie détaillée et droits restent à vérifier. Les choix de pipeline sont proposés, non imposés. Prochaine V5.4 : personnages et équipements modulaires, Jungle Hunter étalon, rigs et pivots par morphologie.
