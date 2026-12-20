# SPEE V3.3 — Terre historique et DLC : migration de l'existant

Date : 17 décembre 2026. Statut : conception et audit ciblé, aucun changement runtime.

## Sources effectivement consultées
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; catalog/location.md, 213 références annoncées. https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/location.md
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189 ; README.md et package.json. https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/package.json
- Scripts présents : film-plates:build, film-plates:audit, film-plates:normalize, film-plates:contact-sheets, film-plates:references, dlc:build-manifest, dlc:split-wave-01, dlc:validate, dlc:prepare. Leur présence ne prouve ni la complétude ni la réussite de leur exécution.
- Bilan PR350 précédemment consulté : 67/68 missions raccordées au relevé du 3 décembre, périmètre campagne et non inventaire DLC. Classeur 47 feuilles identifié mais non inspecté.

## Registre de correspondance
| ID natif Base | Destination | Couche | Travail proposé |
|---|---|---|---|
| yautja-film-jungle-1987 | Jungle Predator | Terre, 1987 | Reconstituer relief, végétation, camp fictif et scènes à partir des références |
| yautja-film-los-angeles-1997 | Los Angeles | Terre, 1997 | Architecture et mobilier d'époque, intérieurs fictifs raccordés |
| yautja-film-great-plains-prey | Grandes Plaines | Terre, 1719 | Paysages historiques, habitats et faune contextualisés |
| yautja-film-bouvetoya | Bouvetøya | Terre, 2004 | Séparer géographie réelle et installations fictives |
| yautja-film-pyramid-avp | Pyramide | Instance narrative AVP | Géométrie, salles et transformations documentées |
| yautja-film-gunnison | Gunnison | Terre, continuité AVPR | Ville fictionnalisée, décors attestés |
| yautja-film-sewers-avpr | Égouts | Instance AVPR | Réseau fictif et continuité avec les scènes |
| yautja-film-game-preserve-planet | Réserve | Planète extraterrestre | Ne pas placer sur Terre |
| yautja-film-kok-arena | Arène | Instance narrative KOK | Séparer les épisodes historiques et l'arène |
| yautja-film-yautja-prime | Monde natal | Planète extraterrestre | Raccorder V3.1 corrigée |

Badlands/Genna, The Predator, autres lieux de Killer of Killers et préquelle Jim Hopper : inventaire détaillé à rapprocher du manifeste DLC, sans conclure à leur absence. Les dates historiques sont des clés narratives, non des coordonnées. Les jeux AVP 2010 (BG-386, Freya's Prospect, sarcophage du Lord) et Concrete Jungle (Neonopolis, New Way City) possèdent aussi des IDs Base ; traiter leurs continuités séparément.

## Architecture historique
WorldKey = profile + continuity + body + epoch + instance. Une époque sélectionne un manifeste immuable (sources, seed, generatorVersion, assetPackHash). Les couches géographiques sont distinctes des couches de récit, de population et de modifications. Les dates exactes inconnues restent nulles ; aucun voyage temporel canonique n'est présumé. Accès par menu DLC ou mémoire fictive explicitement originale. Les sauvegardes ne propagent pas automatiquement les modifications entre époques. Un transfert d'inventaire exige une politique explicite et une transaction idempotente.

## Pipeline existant d'abord
1. Lire package.json, manifestes générés, sources des scripts, Bible et Excel. Capturer les SHA et les résultats des scripts sur branche isolée.
2. Pour chaque entrée DLC, recenser ID, scène, dépendances, asset 2D, référence visuelle, licence, statut runtime et preuve de test. Ne pas compter les variantes de couleur comme nouveaux lieux.
3. Lier chaque lieu à l'ID Base ou créer une proposition d'alias à valider. Garder les IDs de sauvegarde existants.
4. Classer chaque géométrie : attestée, reconstruite par inférence, originale, inconnue. Les plans hors champ ne sont jamais certifiés 1:1.
5. Réutiliser film plates et contact sheets comme références, pas comme modèles 3D. Ne pas importer de ressources sans droits.
6. Générer les couches terrain, bâtiments, intérieurs, population, accessoires et ambiance. Interdire les anachronismes par listes d'assets compatibles avec epoch.
7. Convertir les missions via adaptateurs, sans changer récompenses ni règles historiques par défaut. Les lieux réels servent à l'exploration ; les scènes de combat sont fictionnalisées.
8. Tester l'aller-retour DLC, la sauvegarde, le changement de caméra, les collisions et la fidélité des plans visibles. Documenter les écarts.

## Lots et critères d'acceptation
| ID | Travail | Acceptation |
|---|---|---|
| DLC3-01 | Inventaire natif | Manifeste et Excel rapprochés, SHA consignés |
| DLC3-02 | Identités | Aucun doublon, alias explicites |
| DLC3-03 | Époques | Aucun mélange involontaire d'assets |
| DLC3-04 | Géographie | Provenance et droits documentés |
| DLC3-05 | Références | Plusieurs angles lorsque disponibles |
| DLC3-06 | Terrain | Continuité relief et collisions |
| DLC3-07 | Intérieurs | Raccord extérieur/intérieur vérifié |
| DLC3-08 | Population | Tables par époque et continuité |
| DLC3-09 | Missions | IDs et récompenses préservés |
| DLC3-10 | Sauvegarde | Rechargement sans duplication |
| DLC3-11 | Pipeline | Scripts natifs exécutés et résultats archivés |
| DLC3-12 | Validation | Captures comparatives et écarts documentés |

## Prototype recommandé
Predator 1987 : un secteur de jungle fictive, un point d'arrivée, un parcours d'exploration, une mission native adaptée et une extraction. Ne pas bloquer le prototype The Isles G07 : ce DLC est une extension après validation du socle. Le choix du premier DLC est une proposition.

## Limites
Pas de test runtime, pas de modification GitHub, pas de modèle produit. Les 213 références concernent tout le catalogue location, pas seulement les films. Les scripts sont identifiés, leurs manifestes et le classeur restent à inspecter. Aucun statut de DLC complet n'est attribué sans preuve. Prochaine passe V3.4 : réserves de chasse existantes et leurs identifiants.
