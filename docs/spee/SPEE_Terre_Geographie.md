# SPEE V0.4 — Terre géographique et génération mondiale

Statut : conception, aucun runtime livré. Date : 17 décembre 2026.

## 1. Contrat de fidélité
La Terre utilise WGS84, dimensions métriques et géographie réelle lorsque disponible. Ne jamais confondre précision des coordonnées, résolution du terrain, exactitude des bâtiments et fidélité des textures. Chaque objet porte une provenance : mesuré, dérivé, procédural, fiction ou inconnu. Les intérieurs et habitants sont fictifs. Les installations sensibles sont abstraites et les scénarios hostiles utilisent des sites fictifs. The Isles est une couche fictionnelle versionnée, sans déplacement des côtes réelles. Les coordonnées définitives restent à valider avec la bible existante.

## 2. Sources candidates
| Source | Usage | Condition |
|---|---|---|
| Natural Earth | Globe, côtes, pays | Domaine public annoncé dans la documentation V97 |
| OpenStreetMap | Routes, emprises, occupation | ODbL, attribution et obligations sur bases dérivées à examiner |
| Overture Maps | Bâtiments et réseaux complémentaires | Vérifier licence par thème et version |
| IGN / Géoplateforme | Relief et bâtiments France | Vérifier licence de chaque produit |
| Cadastre ouvert | Parcelles et emprises | Ne pas importer les identités des propriétaires |
| Copernicus DEM | Altimétrie mondiale | Vérifier résolution, licence et couverture |
| Sentinel / Landsat | Occupation des sols | Vérifier droits et traitement des nuages |
| GEBCO | Bathymétrie | Vérifier version, résolution et attribution |
| Google Maps / Earth | Référence éventuelle | Aucun scraping, cache ou redistribution sans autorisation explicite |

Ces sources sont candidates, pas des téléchargements réalisés. Ne pas utiliser les serveurs publics de tuiles OSM comme CDN de jeu. Préparer des extraits autorisés, versionnés et distribués via stockage objet/CDN. Registre de licences obligatoire par couche, version, URL, attribution, restrictions et empreinte.

## 3. Pipeline de données
1. Acquérir un extrait régional et son manifeste de licence.
2. Normaliser CRS, unités, géométries invalides, dates et identifiants.
3. Dédupliquer les emprises par intersection, source prioritaire et historique; ne pas fusionner automatiquement les objets ambigus.
4. Découper en tuiles hiérarchiques; préserver les identifiants traversant les frontières.
5. Générer terrain, maillages simplifiés, textures et graphes de circulation.
6. Générer bâtiments et végétation à partir de règles régionales déterministes.
7. Publier manifeste, tailles, hashes, versions et niveaux de détail.
8. Charger à la demande; conserver une version épinglée pour les sauvegardes.

## 4. Coordonnées et précision
Positions globales ECEF en double précision; latitude/longitude/altitude pour l'interface; repère local ENU pour le moteur physique. Convertir altitude orthométrique et ellipsoïdale explicitement. Floating origin atomique pour caméra, rigid bodies, particules, audio et navigation. Tester pôles, antimeridien, passage entre tuiles, relief négatif et changements de référentiel. Ne pas utiliser Web Mercator comme géométrie physique mondiale.

## 5. Niveaux de détail
| Niveau | Contenu | Critère |
|---|---|---|
| Orbital | Globe ellipsoïdal, nuages, continents | Silhouette stable |
| Continental | DEM simplifié, grandes eaux | Pas de fissures |
| Régional | Relief, routes principales, occupation | Continuité inter-tuiles |
| Local | Emprises, voies, arbres, façades | Alignement terrain |
| Proche | Collisions, mobilier, navigation | Jouable |
| Intérieur | Pièces et interactions fictives | Chargement à la demande |

Quadtree ou cube-sphere selon benchmark. Erreur écran en pixels, hystérésis, morphing de terrain, jupes ou raccords de maillage. Prioriser collision et terrain avant décoration. Une tuile parent reste visible jusqu'à disponibilité de ses enfants. En réseau dégradé, réduire vitesse assistée ou proposer attente explicite plutôt que traverser un sol absent.

## 6. Génération des bâtiments
Entrées : emprise, hauteur si connue, nombre d'étages, catégorie, climat, époque, matériau plausible. Extrusion métrique, toiture selon typologie, façade modulaire avec ouvertures cohérentes, LOD distincts. Hauteurs manquantes estimées et étiquetées. Les portes accessibles ont un intérieur fictif cohérent avec le volume; les autres sont clairement non accessibles. Générer les pièces avec contraintes de circulation, escaliers, éclairage, sorties et collisions. Ne pas reproduire des plans privés. Un bâtiment détruit dans une instance fictionnelle conserve son état via delta, sans modifier la source géographique.

## 7. Réseaux et nature
Routes : graphe distinct du rendu, intersections raccordées, ponts et tunnels à niveaux séparés, voies piétonnes, pistes et chemins. Eau : littoraux, fleuves, lacs, marées simplifiées, océan continu, bathymétrie optionnelle. Végétation : biomes, altitude, climat, densité et saison; instancing et impostors. Faune : catalogue régional et comportement fictif, population statistique hors écran. Météo : climat régional et événements simulés, sans dépendance obligatoire à une API météo réelle.

## 8. Population et sécurité de conception
Population synthétique sans données individuelles réelles. Routines de travail, transport, repos, loisirs et réactions aux événements fictifs. Les lieux réels servent à l'exploration géographique; les missions de chasse humaines utilisent des espaces et personnages fictifs, sans reproduire les dispositifs de sécurité ou vulnérabilités de sites réels. The Isles peut accueillir les scénarios plus complexes selon ses règles propres. Aucun transfert automatique de récompenses entre modes.

## 9. Identité et persistance
Clé proposée : worldId + epochId + layerId + stableFeatureId. Les tuiles ne sont pas l'identité d'un bâtiment. Seed déterministe à partir de l'identité et de generatorVersion. Sauvegarder seulement les deltas : état, objets, découvertes et événements. Migration explicite si une source change; conserver les objets orphelins en archive. Séparer archives libres de guerre des clans et campagne conformément au contrat V96. Ne pas modifier les IDs Yautja Base.

## 10. The Isles et époques
Archipel fictif dans une couche indépendante, coordonnées à retrouver dans le dépôt. Raccordement via adaptateur de mode, préservation des sauvegardes et conditions d'accès existantes. Pour les DLC historiques, utiliser epochId : ne pas présenter OSM contemporain comme carte exacte de 1719 ou 1987. Sources historiques et reconstruction déclarée. Les localisations incertaines du lore restent approximatives ou fictives.

## 11. Prototype et critères
Marseille proposée pour exploration non hostile : littoral, relief, quartiers et routes. Ajouter un terrain rural fictif et un archipel fictif pour gameplay. Tester également une zone à faible couverture de données et une traversée de l'antiméridien. Objectifs provisoires : 60 FPS PC, 30 FPS mobile; mesurer p95 frame time, mémoire, débit, délai collision-ready, erreurs géométriques et taux de cache. Tester hors ligne, perte réseau, téléportation de debug, vol rapide, retour au sol, reprise sauvegarde. Aucun objectif n'est déclaré atteint avant mesure sur matériel identifié.

## 12. Lots de production
- GEO-01 : inventaire sources et licences; manifeste validé.
- GEO-02 : repères ECEF/ENU; tests aller-retour et précision.
- GEO-03 : globe Natural Earth réel; côtes et antimeridien corrects.
- GEO-04 : ingestion régionale reproductible; hashes et provenance.
- GEO-05 : terrain multirésolution; raccords sans trous.
- GEO-06 : routes et hydrographie; continuité topologique.
- GEO-07 : bâtiments procéduraux; dimensions et collisions.
- GEO-08 : intérieurs fictifs; navigation et volumes cohérents.
- GEO-09 : végétation, climat et faune; déterminisme.
- GEO-10 : streaming prédictif et cache; benchmark réseau.
- GEO-11 : couche The Isles; accès et sauvegardes sans régression.
- GEO-12 : époques et DLC; provenance temporelle.
- GEO-13 : deltas persistants et migration de données.
- GEO-14 : QA multi-plateforme, captures ingame et rapport de limites.

## 13. Décisions encore ouvertes
Choix CesiumJS/Three.js ou autre moteur après prototype comparatif; stockage et budget CDN; coordonnées de The Isles; granularité des tuiles; politique d'accès aux intérieurs; résolution par région; sources historiques; budget GPU et mémoire. Ne pas installer un moteur lourd avant audit du runtime React/Canvas existant.
