# SPEE V5.2 — Pipeline géographique terrestre
Statut : spécification, non implémentée. Révisions consultées : Base 32018b8d, jeu d9d23e0e. Source native : docs/planet-coastline-references-v97.md (Natural Earth 110m et 50m, révision ca96624a56bd078437bca8184e78163e5039ad19). Ne pas confondre les études de silhouettes fictives V97 avec un globe terrestre réel.

## Sources candidates et politique de droits
| Couche | Source candidate | Contrôle préalable |
|---|---|---|
| Continents | Natural Earth | Domaine public selon documentation native ; conserver provenance |
| Routes, bâtiments, usages | OpenStreetMap | ODbL, attribution et obligations de partage selon produit dérivé |
| Relief global | Copernicus DEM GLO-30 | Conditions exactes du produit, couverture et datum |
| Relief France | IGN RGE ALTI / LiDAR HD | Licence du lot, millésime et résolution |
| Parcelles France | Cadastre ouvert | Licence du jeu de données ; pas de données nominatives |
| Bâtiments complémentaires | Overture Maps | Licence par thème et source |
| Bathymétrie | GEBCO / EMODnet | Conditions du produit et datum vertical |
| Imagerie | Sentinel-2 | Conditions Copernicus et attribution |

Pas de scraping Google Earth/Maps ni de réutilisation de leurs textures ou maillages sans autorisation explicite. Pas de dépendance aux serveurs publics de tuiles OSM pour le streaming massif. Les licences ci-dessus sont des pistes à vérifier, pas une validation juridique. Intérieurs réels inconnus : génération fictive signalée, aucune donnée privée.

## ETL reproductible
1. Acquisition par lot et zone, source/version/date/licence/hash SHA256, bbox, CRS, datum vertical, résolution, qualité et conditions de redistribution.
2. Stockage brut immuable hors bundle web ; validation schéma, géométries, trous, multipolygones, antéméridien et pôles.
3. Normaliser WGS84 ; reprojeter en ECEF double puis ENU local. Transformer les altitudes orthométriques via modèle géoïde approprié ; ne jamais mélanger altitude ellipsoïdale et niveau marin sans conversion.
4. Fusion par couche et priorité mesurée : relief local avant global, empreinte bâtiment vérifiée avant estimation ; conserver provenance par attribut. Ne pas fusionner automatiquement les objets proches sans preuve d'identité.
5. Générer tuiles cube-sphere/quadtree, bordures partagées, normales, maillage simplifié et erreurs géométriques. Routes et bâtiments en couches vectorielles ; colliders distincts ; ponts et tunnels gardent leur niveau.
6. Générer matériaux, végétation et bâtiments manquants de manière déterministe, avec étiquette estimated/procedural. Ne pas présenter ces détails comme 1:1.
7. Publier manifest versionné et tuiles immuables adressées par hash sur stockage objet/CDN autorisé ; cache local borné, annulation des requêtes, reprise, fallback de résolution.
8. QA visuelle et géométrique, rapport des lacunes, attribution dans UI et export.

## Contrats candidats
```ts
interface GeoSource { id:string; revision:string; license:string; attribution:string; sha256:string; crs:string; verticalDatum:string; resolutionM:number|null; redistribution:'allowed'|'restricted'|'unknown' }
interface GeoTile { worldId:string; epoch:string; face:number; level:number; x:number; y:number; sourceIds:string[]; contentHash:string; geometricErrorM:number; boundsECEF:[number,number,number,number,number,number]; quality:'measured'|'estimated'|'procedural' }
```
Les clés de tuiles ne remplacent pas les IDs de lieux natifs. Le changement de version de données ne déplace pas les objets persistants sans migration explicite.

## LOD et budgets expérimentaux
Globe : 1–10 km ; région : 100–1000 m ; approche : 10–100 m ; sol : 1–10 m ; détail local : sous-métrique seulement si source disponible. Ces intervalles sont des cibles de représentation, pas des résolutions garanties. Priorité par erreur écran, distance, vitesse et collision imminente. À 28000 km/h, 15 s représentent 116,67 km : précharger un corridor grossier puis affiner, pas un disque HD. Limiter requêtes concurrentes initialement à 6 PC / 3 mobile ; mesurer mémoire, débit, latence p95 et temps de décodage. Si collider absent, ralentir ou suspendre approche en sécurité, jamais tomber à travers le terrain.

## The Isles
Importer islesArchipelagoV1 et islesLivingWorldV1 sans modifier IDs, zones, reliefs, routes ni échelle native. Ancrage géographique encore non décidé ; couche fictive séparée, raccord côtier contrôlé, pas de remplacement silencieux d'un territoire réel. Tester Verdant puis Calder puis Shallows. Conserver les 102 zones nommées et les 33 lignes déclarées dans les registres précédemment lus. Les missions historiques utilisent un epoch distinct : aucune donnée contemporaine ne devient automatiquement un décor de 1719 ou 1987.

## Critères GEOETL (tous ouverts)
| ID | Acceptation |
|---|---|
| GEOETL-01 | Manifest complet, droits approuvés avant publication |
| GEOETL-02 | Rebuild identique à données et versions identiques |
| GEOETL-03 | Aller-retour ECEF/ENU erreur numérique cible <= 1 cm, distincte de précision source |
| GEOETL-04 | Antéméridien et pôles sans rupture |
| GEOETL-05 | Bordures de tuiles sans fissure visible ni collision |
| GEOETL-06 | Datum vertical vérifié sur points de contrôle |
| GEOETL-07 | Ponts/tunnels et niveaux distincts |
| GEOETL-08 | Empreintes et hauteurs mesurées distinguées des estimations |
| GEOETL-09 | Attribution accessible hors ligne |
| GEOETL-10 | Aucun téléchargement non autorisé |
| GEOETL-11 | The Isles conserve IDs et géométrie native |
| GEOETL-12 | Changement d'époque sans anachronisme automatique |
| GEOETL-13 | Streaming testé à 28000 km/h, latence et mémoire enregistrées |
| GEOETL-14 | Perte réseau et reprise sans corruption |
| GEOETL-15 | Comparaisons multi-altitudes, captures et écarts documentés |

## Ordre de réalisation
P0 : globe Natural Earth et une tuile test autorisée, ancrage fictif The Isles, terrain/collisions. P1 : routes et bâtiments, hydrologie, caches. P2 : couverture mondiale progressive, bathymétrie et époques historiques. P3 : détails locaux et sources haute résolution selon droits. Aucun téléchargement ni benchmark réalisé durant cette passe ; Excel natif non lu ; emplacement The Isles et ébauche Terre Base restent ouverts.
