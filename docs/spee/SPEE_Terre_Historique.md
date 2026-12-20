# SPEE V0.10 — Terre historique et DLC

Statut : conception uniquement, 17 décembre 2026. Aucun runtime modifié.

## Contrat temporel
La Terre possède une identité stable et des couches par continuité, époque et campagne. La date de publication d'une œuvre n'est jamais sa date diégétique. Les lieux fictifs ne reçoivent pas de coordonnées exactes inventées. Un scénario historique n'implique pas de voyage temporel canonique. Les campagnes restent isolées par défaut; les simulations mémorielles ne transfèrent pas automatiquement leurs gains.

## Inventaire initial
| Œuvre | Époque | Zone | Travail |
|---|---|---|---|
| Killer of Killers | Viking, Japon féodal, Seconde Guerre mondiale | Régions à confirmer par scène | Trois profils historiques distincts; costumes, transports et architecture |
| Prey | 1719 | Grandes Plaines | Paysages, campements, faune, cultures documentées; pas de routes modernes |
| Predator | 1987 | Jungle de la mission de Dutch | Localisation diégétique à confirmer, distincte du tournage |
| Predator 2 | 1997 | Los Angeles | Skyline, rues, métro et décors fictifs de l'œuvre |
| AVP | 2004 | Bouvetøya et pyramide fictive | Terrain insulaire, glace, architecture intérieure documentée |
| AVP-R | Suite d'AVP | Gunnison | Ville fictivisée et décors du film, sans données opérationnelles sensibles |
| The Predator | Époque contemporaine | Lieux à vérifier | Variantes de campagne |
| PHG | Continuité du jeu | Cartes Airstrip, Backwater, Derailed, Excavation, Headquarters, Overgrowth | Instances originales, pas de géolocalisation arbitraire |
| Concrete Jungle | 1930 / 2030 | New Way City / Neonopolis, correspondances à vérifier | Deux profils urbains distincts |
| Badlands | Futur à vérifier | Mondes non terrestres | Réutiliser moteur planétaire, ne pas forcer une localisation terrestre |
| Alien / AVP | Futur selon œuvre | Terre et colonies | Continuités séparées |

## Données et fidélité
Sources candidates : cartes historiques publiques, archives municipales, photographies datées, plans historiques, modèles de relief, archives de films et jeux. Vérifier licence et date avant ingestion. OpenStreetMap contemporain sert de base uniquement quand pertinent. Les routes et bâtiments modernes doivent être retirés ou remplacés pour les époques anciennes. Les frontières et toponymes historiques sont datés; les zones inconnues sont reconstruites et étiquetées comme telles. Les intérieurs privés et habitants sont fictifs. Respecter les cultures représentées et éviter les stéréotypes.

## Pipeline
1. Résoudre ID Yautja Base et continuité, puis identifier scènes et références multiples.
2. Créer un manifeste source avec date, licence, précision et statut de vérification.
3. Charger le relief commun, puis appliquer les différences historiques versionnées.
4. Générer architecture, végétation, vêtements, véhicules, accessoires et ambiances propres à l'époque.
5. Ajouter les lieux narratifs documentés et leurs variantes originales clairement marquées.
6. Générer navigation, collisions et LOD; valider les raccords entre tuiles.
7. Charger les missions et populations fictives adaptées; sauvegarder les modifications séparément.

## Contrat de données proposé
`EraProfile { eraId, continuityId, startYear, endYear, sourceManifestId, terrainRevision, buildingSetId, vehicleSetId, npcSetId, missionSetId, verificationStatus }`.
Clé de région : `(planetId, continuityId, eraId, tileId, generatorVersion)`; conserver une table de migration. La date inconnue reste null, pas une année arbitraire. Les caches des différentes époques ne doivent pas se contaminer.

## Lots et critères
| ID | Travail | Acceptation |
|---|---|---|
| HIST-01 | Audit des lieux et œuvres | IDs existants réutilisés, ambiguïtés listées |
| HIST-02 | Registre des époques | Date diégétique séparée de publication |
| HIST-03 | Sources historiques | Licence et date par couche |
| HIST-04 | Terrain et deltas | Aucun élément moderne non autorisé dans le scénario ancien |
| HIST-05 | Architecture | Comparaison multi-angle avec références |
| HIST-06 | PNJ et équipements | Cohérence culturelle et temporelle |
| HIST-07 | Véhicules | Variantes et animations adaptées |
| HIST-08 | Missions DLC | Entrée et sortie sans perte de progression autorisée |
| HIST-09 | Sauvegardes | Isolation des époques et reprise après interruption |
| HIST-10 | Streaming | Aucun mélange de tuiles entre époques |
| HIST-11 | QA visuelle | Captures ingame 16:9, comparaison des scènes, écarts consignés |
| HIST-12 | Excel et bible | Statuts distincts documenté/implémenté/testé |

## Recette verticale
Prototype proposé : une zone fictivisée des Grandes Plaines 1719 et une variante contemporaine du même relief. Vérifier absence d'asphalte et d'équipements modernes en 1719, continuité géographique, changement d'époque explicite, restauration des deux sauvegardes et mesures de streaming. Puis ajouter une zone urbaine Predator 2 et le rite AVP. Aucun résultat de test n'est revendiqué à ce stade.

## Sources internes consultées
- https://github.com/darknigthmare/Yautja_Base/blob/main/catalog/location.md (titres de fiches consultés, assertions détaillées encore à vérifier).
- https://github.com/darknigthmare/Yautja_Base/commit/32018b8d4240b2ec550cffc3c40d43a3d111c01f
- https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d9d23e0ecc69d9c695de9da8afa4c85cd1298189

## Suite
V0.11 : navigation maritime, plongée, pression, reliefs sous-marins, véhicules et continuité surface/fonds marins.
