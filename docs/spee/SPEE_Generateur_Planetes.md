# SPEE V0.7 — Générateur planétaire universel
17 décembre 2026 — spécification, non implémentée.

## Contrat et provenance
Réutiliser les IDs du registre galactique app/game/galaxyRegistry.ts et les correspondances Yautja Base. Les orbites normalisées du registre sont des coordonnées de carte, pas des distances physiques. Ajouter un profil physique séparé, sans modifier les sauvegardes. Une planète canonique possède des contraintes sourcées par œuvre ; les zones inconnues sont des extensions originales explicitement signalées. Les 30 théâtres stratégiques restent indépendants tant qu'une correspondance narrative n'est pas établie.

## Pipeline déterministe
1. Résoudre bodyId, continuityId, worldSeed, generatorVersion et contraintes documentaires.
2. Générer la sphère par cube-sphere à six faces et quadtree ; échantillonner le bruit en coordonnées 3D communes pour supprimer les coutures. Fixer les règles de voisinage entre faces.
3. Créer plaques, altitude, bassins versants, océans, fleuves et côtes. Les cours d'eau doivent suivre les gradients et rejoindre un bassin ou une mer. Préparer les données globales à basse résolution avant les détails locaux.
4. Calculer climat à partir de latitude, altitude, inclinaison, rotation, humidité et circulation simplifiée. Distinguer température, pression, composition atmosphérique et visibilité.
5. Distribuer biomes et écotones, végétation, faune, ressources et sites fictifs. Respecter les chaînes alimentaires et les contraintes de déplacement.
6. Générer routes, établissements, ruines et intérieurs modulaires selon le niveau technologique. Appliquer les contraintes de lieux documentés avant les éléments libres.
7. Produire tuiles terrain, collision, navigation, instances, eau, matériaux et audio à la demande. Les détails locaux ne doivent pas changer les grandes formes.
8. Superposer les modifications persistantes du joueur. Conserver les versions de génération utilisées par les sauvegardes.

## Profils physiques
Champs proposés : rayon en mètres, masse en kg ou gravité de référence en m/s², durée de rotation, inclinaison axiale, pression de surface en Pa, composition atmosphérique, température de référence, niveau des mers, types de liquides, albédo, type de surface, source et niveau de confiance. Calculer g=GM/r² si masse connue ; refuser les valeurs contradictoires. Pour une géante gazeuse, interdire l'atterrissage sur une surface inexistante ; autoriser uniquement des altitudes ou plateformes adaptées. Pour un monde artificiel, utiliser un modèle géométrique dédié. Les valeurs inventées sont des paramètres de jeu, non des faits de lore.

## Familles de biomes
Jungle, désert, glace, océan, volcan, marécage, savane, montagne, toundra, tempéré, cristallin, fongique, bioluminescent, radioactif, acide, métallique, organique, infesté Xeno, monde-ruche, industriel, temple, mort, géante gazeuse, artificiel. Les derniers profils peuvent être des couches de civilisation ou de structure plutôt que des biomes exclusifs. Composer par règles de compatibilité : pas de forêt respirant une atmosphère incompatible sans adaptation explicitée ; pas de lac liquide sans conditions plausibles ou justification fictionnelle.

## Contrat de tuile et persistance
Clé : bodyId / continuityId / generatorVersion / face / level / x / y. Graine locale dérivée par hash stable de la clé et de worldSeed, jamais par ordre de chargement. Identités d'objets dérivées d'un emplacement stable et d'un type. Stocker les modifications dans un journal de deltas versionné, pas le monde entier. Un changement de version exige migration explicite ou maintien de l'ancien générateur. Les lieux narratifs ont des IDs indépendants de la tuile. Un même emplacement doit rester cohérent entre orbite, surface et stratégie ; les modes isolés conservent leurs propres règles économiques et archives.

## Gameplay
Scanner orbital pour sélectionner les biomes, dangers fictifs et contrats ; approche manuelle ou automatique ; vérification de la compatibilité du vaisseau et de l'équipement ; descente et exploration ; retour et extraction. Les mondes sans contrat peuvent être visitables uniquement si leur terrain et leurs règles sont effectivement disponibles. Les statuts cartographié, exploré et jouable restent distincts. Prévoir des zones d'atterrissage générées et contrôlées par collision, sans faire apparaître un vaisseau dans le sol.

## Production et validation
| ID | Lot | Critère d'acceptation |
|---|---|---|
| PLAN-01 | Inventaire et provenance | IDs existants préservés, ambiguïtés listées |
| PLAN-02 | Profils physiques | unités et contraintes validées |
| PLAN-03 | Cube-sphere | coutures et pôles sans fissure |
| PLAN-04 | Relief et hydrologie | bassins cohérents, altitude stable |
| PLAN-05 | Climat | variation latitudinale et saisonnière |
| PLAN-06 | Biomes | écotones et compatibilités contrôlés |
| PLAN-07 | Faune et végétation | distribution déterministe |
| PLAN-08 | Civilisations | lieux et architecture cohérents |
| PLAN-09 | Contraintes lore | sources et extensions séparées |
| PLAN-10 | Streaming | tuiles prioritaires, annulation et cache |
| PLAN-11 | Persistance | retour au même lieu après redémarrage |
| PLAN-12 | Intégration | carte, chasse et stratégie sans duplication |
| PLAN-13 | QA | benchmark PC/mobile, captures et régressions |

P0 : PLAN-01 à 03. P1 : PLAN-04 à 06 et 10. P2 : PLAN-07 à 09 et 11. P3 : PLAN-12/13. Tous à développer. Tester au minimum monde terrestre, lune sans atmosphère, océanique, volcanique, géante gazeuse et monde canonique à contraintes partielles. Vérifier ordre de chargement inversé, franchissement des six faces, perte réseau, sauvegarde ancienne et retour depuis l'orbite. Objectifs FPS de V0.3 à mesurer, pas à déclarer acquis.

## Références et limites
Références internes : docs/clan-war-planets-v96.md, docs/planet-coastline-references-v97.md, app/game/galaxyRegistry.ts, docs/INTEGRATION.md de Yautja Base. Références visuelles à examiner : No Man's Sky, Elite Dangerous, Subnautica, Avatar Frontiers of Pandora ; aucune capture SPEE ni asset certifié. Aucun code modifié. Les paramètres et familles ci-dessus sont des choix de conception proposés.
