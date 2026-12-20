# SPEE V1.3 — Générateur urbain universel

Statut : spécification candidate, non implémentée. Dépôts consultés le 17 décembre 2026 : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Excel et inventaire runtime à vérifier.

## 1. Contrat de provenance
Chaque bâtiment, route et quartier reçoit un ID stable, un WorldKey (planète, époque, continuité), une provenance, une version de source et un niveau de confiance. Séparer empreinte observée, hauteur mesurée, hauteur estimée et façade inventée. Ne pas confondre précision géographique et fidélité visuelle. Les licences OSM, IGN, cadastre, Overture et Copernicus doivent être vérifiées par jeu de données ; conserver attribution et obligations de redistribution. Ne pas extraire Google sans autorisation. Pas de données personnelles ni de plans privés ; missions hostiles dans des espaces fictifs.

## 2. Pipeline
1. Import hors ligne de vecteurs et relief, validation CRS, géométrie et licence.
2. Projection locale ENU depuis le référentiel planétaire ; unités en mètres, altitude avec datum explicite.
3. Nettoyage des polygones, trous, multipolygones, intersections, ponts et tunnels ; journal des corrections.
4. Graphe routier orienté, niveaux de chaussée, trottoirs et connexions piétonnes ; ne pas relier automatiquement les croisements dénivelés.
5. Empreintes bâties et hauteur : mesure prioritaire, étages documentés ensuite, estimation typologique en dernier. Ne pas écraser les mesures avec la génération.
6. Extrusion, toiture, façade modulaire, ouvertures et matériaux selon climat, époque et typologie.
7. Collisions simplifiées, surfaces navigables et points d'interaction fictifs ; accès intérieur selon disponibilité.
8. Compilation en tuiles, HLOD, textures compressées, index spatial et manifeste de provenance.
9. Chargement prédictif, journal des modifications et validation des raccords.

## 3. Profils architecturaux
Méditerranéen (enduits, tuiles, rues étroites), haussmannien (alignements et cours), nord-européen (brique et toits pentus), nord-américain (grille, maisons et tours), japonais (densité et parcelles étroites), tropical (ombrage et ventilation), industriel (halles et entrepôts), rural (fermes et villages). Profils non exclusifs ; sélectionner par quartier et époque, éviter les stéréotypes. Les monuments documentés disposent d'un modèle dédié seulement si références et droits suffisants. Les villes extraterrestres utilisent les mêmes contrats mais des grammaires propres à leur civilisation : clan Yautja, colonie humaine, ruines d'Ingénieurs, architecture organique fictive. Ne pas présenter les extrapolations comme canon.

## 4. Contrats TypeScript candidats
```ts
type Confidence = 'measured' | 'documented' | 'estimated' | 'fictional';
interface UrbanFeature { id: string; worldKey: string; sourceId: string; sourceRevision: string; confidence: Confidence; }
interface Building extends UrbanFeature { footprint: readonly (readonly [number, number][])[]; heightM: number; heightConfidence: Confidence; baseElevationM: number; styleId: string; interiorId?: string; }
interface RoadEdge extends UrbanFeature { from: string; to: string; level: number; widthM: number; modes: readonly string[]; }
interface UrbanTile { key: string; generatorVersion: string; sourceHash: string; featureIds: readonly string[]; bounds: readonly [number,number,number,number]; }
```
Les coordonnées de footprint sont locales ENU ; le manifeste de tuile porte l'origine et le datum. Les IDs source ne sont jamais des IDs de sauvegarde sans namespace. Déduplication spatiale et documentaire avec table de correspondance ; pas de fusion destructive. Graine dérivée de worldKey + featureId + version, jamais de l'ordre de chargement.

## 5. Gameplay et navigation
Circulation, piétons fictifs, météo, mobilier, toitures et surfaces praticables. Les capacités de saut et d'escalade utilisent le gabarit du personnage et les collisions, pas une simple étiquette de bâtiment. Les toits non accessibles sont signalés. Les intérieurs visitables seront des espaces conçus ou procéduraux explicitement fictifs, sans reconstruction de plans privés. Égouts et tunnels de mission sont des couches fictives séparées. Les zones de chasse hostiles ne reproduisent pas les dispositifs de sécurité de lieux réels. Préserver les règles d'honneur, le mode 2D et les missions existantes.

## 6. Streaming et performances
LOD distant : silhouette et masse urbaine ; moyen : blocs et toitures ; proche : façades, mobilier, collisions ; intérieur : chargement local à la demande. Utiliser erreur projetée à l'écran et hystérésis, pas seulement la distance. Tuiles voisines partagent les sommets de bord et identifiants de routes ; génération worker annulable, budget GPU par frame, cache LRU avec verrouillage des tuiles actives. En absence de données, afficher un terrain sûr et une représentation grossière ; empêcher l'entrée dans une collision non prête. Mesurer p95 frame time, mémoire, latence de tuile et trous de navigation sur profils mobile/PC.

## 7. Prototype et critères
Prototype : quartier côtier public de référence pour la géographie, quartier fictif adjacent pour gameplay, puis ville extraterrestre. Trois échelles : vue orbitale, survol, marche. Captures 16:9 au même emplacement et même orientation ; comparer empreintes, hauteurs documentées, horizon, ombres et taille du Yautja. Objectifs candidats : aucune fissure visible aux raccords, aucun ID dupliqué, aucune collision traversable par erreur, mêmes empreintes après rechargement, conservation des modifications et aucun blocage du mode 2D. Les seuils métriques dépendent de la résolution source et doivent être déclarés avant les tests.

## 8. Lots
| ID | Travail | Acceptation |
|---|---|---|
| CITY-01 | Audit sources et licences | Manifeste versionné, attribution et droits |
| CITY-02 | Import et CRS | Points de contrôle et datum validés |
| CITY-03 | Graphe routier | Ponts/tunnels et connexions corrects |
| CITY-04 | Empreintes | Polygones valides, provenance par objet |
| CITY-05 | Hauteurs | Mesures préservées, estimations signalées |
| CITY-06 | Façades/toits | Styles cohérents, dimensions métriques |
| CITY-07 | Mobilier et végétation | Placement sans chevauchement critique |
| CITY-08 | Navigation | Collisions et gabarits testés |
| CITY-09 | Population | Agents fictifs, budgets et persistance |
| CITY-10 | HLOD/streaming | Raccords stables et mesures p95 |
| CITY-11 | Époques et extraterrestre | Variantes isolées par WorldKey |
| CITY-12 | QA et intégration | Captures, sauvegarde, non-régression |

## 9. Instructions Astra
Actualiser les deux dépôts, retrouver Excel et Bible, inventorier les systèmes urbains déjà présents avant création. Implémenter CITY-01 à 05 sur un petit échantillon autorisé, puis CITY-06 à 12. Ne pas annoncer une ville entière fidèle 1:1 à partir d'empreintes seules. Conserver les preuves, les écarts et les décisions. Aucun code ni benchmark réalisé dans cette passe documentaire.
