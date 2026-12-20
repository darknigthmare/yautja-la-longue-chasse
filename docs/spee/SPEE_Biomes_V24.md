# SPEE V2.4 — Biomes avancés
17 décembre 2026. Spécification candidate, non implémentée.

## Autorité et provenance
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189, derniers commits retournés. Réutiliser BiomeId et les profils de planetaryDestinationsV1.ts après audit. Ne pas confondre biome, climat, occupation du sol et infestation. Les références filmiques de Yautja Prime et Genna sont des contraintes locales, pas une preuve de climat global. The Isles reste une couche fictive indépendante. Excel non inspecté dans cette passe.

## Génération hiérarchique
1. Construire relief, drainage et climat moyen à résolution globale ; utiliser données terrestres licenciées quand disponibles.
2. Calculer par cellule température moyenne et amplitude saisonnière, précipitations, humidité du sol, altitude, pente, salinité, substrat et exposition. Séparer météo instantanée et climat.
3. Évaluer les scores de compatibilité des biomes ; éliminer les profils incompatibles avec pression, liquide, gravité et substrat. Normaliser les poids restants ; si aucun profil valide, utiliser surface stérile explicite.
4. Appliquer contraintes narratives localisées et écotones continus ; conserver une couche d'occupation humaine ou extraterrestre indépendante.
5. Générer instances par cellules spatiales stables, indépendantes du LOD et de l'ordre de chargement. Échantillonner le bruit en coordonnées planétaires communes. Utiliser voisinage halo pour éviter les coutures et doublons.
6. Générer navigation, collisions, prises Predkour, audio, ressources et habitats. Les ressources et organismes sont des entités persistantes, non des effets du rendu.
7. Appliquer deltas de saison, incendie, repousse, occupation et modifications du joueur. Conserver les IDs lors des transitions de LOD.

## Catalogue candidat
| Famille | Sous-types | Gameplay |
|---|---|---|
| Forêt | tropicale, tempérée, boréale, sèche, mangrove | canopée, prises, abris |
| Aride | dunes, roche, sel, steppe | exposition, relief, poussière |
| Froid | toundra, glacier, banquise | neige, glace, traces |
| Humide | marais, tourbière, delta | eau peu profonde, végétation |
| Montagne | alpin, karst, canyon | verticalité, grottes |
| Aquatique | récif, kelp, pélagique, abyssal | profondeur, flottabilité |
| Volcanique | basalte, cendres, lave | chaleur, surfaces instables |
| Alien original | fongique, cristallin, bioluminescent, organique | propriétés propres au profil |
| Occupation | urbain, industriel, ruines, ruche | couche superposée, non climat |

## Contrats candidats
```ts
type Provenance = 'measured' | 'documented' | 'inferred' | 'original';
interface BiomeProfile { id: string; sourceIds: readonly string[]; provenance: Provenance; temperatureK: readonly [number,number]; moisture01: readonly [number,number]; substrateIds: readonly string[]; vegetationGuildIds: readonly string[]; habitatIds: readonly string[]; }
interface BiomeSample { weights: Readonly<Record<string,number>>; climateCellId: string; landCoverId: string; generatorVersion: string; }
interface HabitatInstance { id: string; speciesId: string; cellId: string; seed: string; }
```
Valider bornes finies, poids non négatifs et somme égale à 1 à epsilon près ; conserver l'unité SI. Les plages thermiques ne suffisent pas à déterminer la viabilité d'une espèce : appliquer composition atmosphérique et besoins spécifiques.

## Écosystèmes et gameplay
Groupes fonctionnels producteurs, herbivores, prédateurs, décomposeurs ; budgets de ressources par cellule et saison. Simulation agrégée hors écran, agents nommés persistants ; ne jamais créer une population à chaque entrée de tuile. Les plantes exotiques ne doivent pas être des arbres terrestres recolorés : définir anatomie, croissance, silhouette et animation. Les prises Predkour sont des sockets validés par gabarit et collision, indépendants du maillage visuel. Les espèces canoniques restent liées à leur continuité ; les migrations interplanétaires exigent un événement explicite. Les missions de chasse utilisent des lieux et populations fictifs.

## Prototype et validation
Prototype : côte fictive The Isles avec forêt, mangrove et relief rocheux ; transition vers un biome original fongique sur Mycora-V après audit du registre. Vérifier transitions, même graine avec ordre de chargement inversé, continuité entre faces, absence de doublons, conservation des individus nommés, navigation Jungle Hunter et Super Predator, météo et saisons cohérentes. Cibles candidates : poids normalisés à 1e-6, zéro doublon d'ID, zéro couture visible lors du parcours de référence. Mesurer CPU/GPU, mémoire et temps de génération sur profils réels ; aucun résultat mesuré ici.

## Lots
| ID | Livraison / acceptation |
|---|---|
| BIO-01 | Audit des IDs, sources et assets ; table de correspondance sans écrasement |
| BIO-02 | Climat global ; échantillonnage stable |
| BIO-03 | Sols et hydrologie ; drainage cohérent |
| BIO-04 | Classification ; poids normalisés |
| BIO-05 | Écotones ; coutures contrôlées |
| BIO-06 | Végétation ; instances sans doublons |
| BIO-07 | Faune ; habitats et populations persistants |
| BIO-08 | Biomes aliens ; provenance explicite |
| BIO-09 | Predkour et navigation ; tests par morphologie |
| BIO-10 | Saisons et perturbations ; deltas reproductibles |
| BIO-11 | LOD et streaming ; mesures réelles |
| BIO-12 | The Isles et Mycora-V ; parcours de validation |
| BIO-13 | QA visuelle multi-références et captures ingame |

Références candidates : PHG pour jungle et Predkour, Badlands pour Genna et monde natal, Avatar Frontiers of Pandora pour rendu bioluminescent, Subnautica pour lisibilité sous-marine. Aucune certification 1:1 ni licence d'asset établie ici. Prochaine passe V2.5 routes et transports.
