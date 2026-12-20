# SPEE V2.1 — Terrain sphérique et streaming
17 décembre 2026 — spécification candidate, non implémentée.

## Référentiel et intégration
Commits retournés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Réutiliser les IDs de galaxyRegistry et planetaryDestinationsV1 ; ne pas convertir les coordonnées normalisées de la carte en mètres. Voir Architecture V12, Terre Géographie, Optimisation Streaming, Persistance et Cahier Technique V20. Audit Excel et ébauche Terre ouvert.

## Géométrie
Cube-sphère à six faces orientées explicitement, quadtree par face. Terre : ellipsoïde WGS84, a=6378137 m, inverse aplatissement 298.257223563 ; latitude géodésique et longitude en radians dans les calculs, altitude ellipsoïdale en mètres. Transformer les altitudes orthométriques via modèle de géoïde documenté ; ne jamais mélanger les deux sans conversion. Pour les autres corps, rayon et aplatissement issus du manifeste ou hypothèses originales déclarées. Positions ECEF en Float64, repère ENU local, rendu relatif caméra en Float32. À chaque rebase, transformer simultanément positions, vitesses, contraintes, caméra et historique temporel ; ne pas modifier la position globale persistante.

## Tuiles et LOD
Clé stable (worldKey, datasetHash, face, level, x, y, layer). Chaque niveau double la résolution linéaire. Grille candidate 33×33 sommets, bord partagé par échantillonnage canonique des directions, table des voisins inter-faces avec rotation. Différence de niveau voisine <=1 ; indices de raccord ou skirts temporaires, morphing géométrique parent-enfant. Ne jamais utiliser un skirt comme collision. Erreur écran en pixels = erreur géométrique en mètres × hauteur viewport / (2 × distance conservatrice × tan(FOV vertical/2)). Hystérésis candidate : subdivision >2 px, fusion <1 px. Horizon culling conservateur avec altitude maximale, frustum culling, priorité aux tuiles visibles et à la trajectoire.

## Données et génération
DEM autorisé, bathymétrie séparée, occupation du sol, imagerie licenciée, vecteurs routiers et empreintes. Manifeste : source, date, licence, résolution, datum, hash, couverture, confiance. Nodata distinct de zéro ; fallback procédural déterministe et marqué, pas de fausse précision. Préserver les reliefs observés ; bruit haute fréquence uniquement dans la marge d'incertitude et sans déplacer les routes ou côtes. The Isles : couche originale versionnée, coordonnées à confirmer, raccord des côtes et du relief. Pas de reproduction d'intérieurs privés. Surfaces de collision indépendantes de la texture ; océan et terrain utilisent un datum commun. Les grottes nécessitent des volumes locaux, pas seulement une heightmap.

## Streaming
États absent → demandé → téléchargé → décodé → CPU-ready → GPU-ready → actif → éviction. Annulation par génération de requête ; résultat obsolète ignoré. Workers pour décodage et mesh ; transfert de buffers ; upload GPU limité par frame. Priorité : collision imminente, parent visible, enfant visible, corridor prédit, préfetch secondaire. Maintenir le parent tant que les enfants nécessaires ne sont pas prêts. LRU pondéré par octets, épingler les collisions et parents actifs. Budgets candidats desktop 256 Mio CPU terrain et 256 Mio GPU terrain, à mesurer séparément des autres assets. À 28000 km/h, 15 s représentent 116,7 km en ligne droite ; corridor élargi selon accélération, latence et incertitude. Si collision indisponible, limiter la vitesse ou maintenir une attente diégétique ; jamais traverser le sol.

## Contrats candidats
```ts
type Face = 0|1|2|3|4|5;
interface TerrainTileKey { worldKey: string; datasetHash: string; face: Face; level: number; x: number; y: number; layer: string }
interface TerrainTileMeta { key: TerrainTileKey; minHeightM: number; maxHeightM: number; geometricErrorM: number; datum: string; contentHash: string; provenanceId: string }
interface HeightSample { heightM: number; uncertaintyM: number|null; source: 'measured'|'estimated'|'procedural'; ready: boolean }
```
Valider bornes x/y, valeurs finies, hash, version et taille avant décodage. Aucun ID existant écrasé. Les deltas de terrain fictifs sont stockés en coordonnées globales avec version du monde, pas dans les meshes éphémères.

## Lots et critères de sortie
| ID | Travail | Acceptation candidate |
|---|---|---|
| TER-01 | Audit des données | manifeste et droits vérifiés, inconnues signalées |
| TER-02 | Coordonnées | aller-retour géodésique/ECEF < 1 cm hors singularités, tests pôles et antimeridien |
| TER-03 | Cube-sphère | couverture sans trous, voisins réciproques |
| TER-04 | LOD | raccords sans fissures visibles, hystérésis stable |
| TER-05 | DEM | nodata et datums testés, erreur source documentée |
| TER-06 | Streaming | annulation, retry borné, parent conservé |
| TER-07 | Collisions | aucune traversée sur parcours de test, rebase stable |
| TER-08 | Océan | raccord côtier sans saut de datum |
| TER-09 | The Isles | couche originale isolée, pas de collision avec données réelles |
| TER-10 | Persistance | deltas retrouvés après éviction et rechargement |
| TER-11 | Performance | p95 frame time, mémoire, latence, files d'attente mesurées |
| TER-12 | Démo | orbite → côte fictive → marche → orbite, vidéo et traces |

## Tests et risques
Tests unitaires de projection, voisins, winding, échantillonnage partagé, quantification et erreurs écran. Tests de propriétés avec graines fixes ; simulation de réseau lent, données corrompues, perte GPU, téléportation et demi-tour. Mesurer les pics de mémoire et le p95/p99 de frame, pas seulement les FPS moyens. Risques : distorsion aux arêtes, fissures, erreurs de datum, coût des données, saturation GPU, collisions tardives. Les seuils sont des hypothèses et non des résultats. Aucune capture SPEE ni code produit. Prochaine passe V2.2 : atmosphère, nuages et météo.
