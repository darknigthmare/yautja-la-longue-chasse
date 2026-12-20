# SPEE V4.0 — Dossier de lancement
17 décembre 2026. Spécification, non implémentée. Ce document prévaut sur les propositions antérieures contradictoires; les annexes restent historiques.

## Sources et autorité
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189, PR 350.
- Vérifier les deux HEAD avant chaque lot, puis épingler les commits et hashes des données utilisées. Lire les différences, ne pas écraser les travaux concurrents.
- Lire le bilan et le classeur production/progression-20261214/PROGRESSION.xlsx (47 feuilles signalées), la Bible native, les manifestes et l'ébauche Terre à retrouver. Le classeur n'a pas été inspecté directement. Ne pas assimiler 112/213 lignes raccordées à la finition du jeu.
- Base est autorité documentaire; le jeu reste autorité des statistiques, sauvegardes et règles locales. Export snapshot-v1 versionné, pas de dépendance réseau obligatoire au runtime.

## Contrat de contenu
The Isles : registre islesArchipelagoV1.json, 14 régions principales, 102 zones nommées, 17 liaisons, 33 lignes de transport dans islesLivingWorldV1.json, 10 météos. Emprise nominale 48 × 49,2 km à vérifier dans le moteur; seed 20261128. Ne pas inventer une seconde carte. Position sur Terre à valider.
Yautja Prime : dix IDs de régions natives (ash-marches, glass-desert, pillar-jungle, luminous-marshes, storm-chain, leviathan-coast, thermal-caves, cold-crown, first-city-ruins, forbidden-reserve), 200 quêtes dont les retours choix 2 sont rapportés testés. Ne pas remplacer par le croquis V3.1.
Réserves : huit associations planète-mission natives et 40 profils de reconnaissance; ne pas additionner les ensembles. Respecter les accès et ne pas inventer de boss sur les mondes de reconnaissance.
DLC : conserver IDs, époques et continuités; distinguer lieu narratif, tournage et extension. Terre WGS84, données géographiques licenciées, intérieurs synthétiques signalés, missions sensibles fictives.
Espèces : River Ghost, Arcturiens, Amengi, Ingénieurs, humains, Yautja, Xénomorphes, Drukathi, Rhynth, Kalisk et autres espèces attestées ou mentionnées. Audit par œuvre, preuve primaire, alias, continuité, taxonomie, statut de chaque assertion. Pas de civilisation, apparence ou hostilité inventée présentée comme canon. Crossover optionnel isolé. Les 56 fiches espèces et 162 armes sont documentaires, non un inventaire de modèles 3D.
Compagnons : conserver les 11 IDs V56, dont dix originaux; un pose par entrée et zéro clip déclaré dans ce registre, pas une preuve d'absence ailleurs.

## Gates de réalisation
| Gate | Dépendance | Livrable | Preuve obligatoire |
|---|---|---|---|
| G00 | aucune | Audit des deux dépôts, Excel, licences, baseline | rapport chemins/hash, tests natifs et captures |
| G01 | G00 | Adaptateurs et feature flag | désactivation restaure le jeu natif; contrats et migrations testés |
| G02 | G01 | Globe WGS84 | coordonnées aller-retour, pôles et antimeridien |
| G03 | G02 | Terrain et streaming | tuiles, collisions, cache borné, annulation |
| G04 | G03 | Vol orbital et atmosphérique | transition continue, autopilote, télémétrie |
| G05 | G04 | Atterrissage et sortie | position sûre, vaisseau persistant, reprise erreur |
| G06 | G05 | Jungle Hunter modulaire | équipement, masque, FPS/TPS, morphologies |
| G07 | G06 | Tranche The Isles | une zone native, une mission, extraction |
| G08 | G07 | Sauvegarde et non-régression | retour orbital, reprise, récompense unique |
| G09 | G08 | World Studio minimal | export déterministe et validation |
| G10 | G08 | Extensions | autres régions, réserves, DLC, espèces |

## Tranche verticale
Départ hall du clan; sélectionner un vaisseau réellement possédé; entrer au hangar; choisir Terre sur carte; pilotage manuel ou automatique; approche et rentrée; précharger une zone native The Isles validée; atterrir; sortir; marcher, pister et accomplir une mission native adaptée; retourner au même vaisseau; décoller; revenir en orbite; sauvegarder et recharger. Ne pas créditer deux fois la mission. En cas d'échec de chargement, conserver la scène source et permettre la reprise. Le joueur peut choisir le parcours rapide natif. Aucun transfert de récompenses PIT/RTS sans règle explicite.

## Architecture et budgets
Autorité campagne unique, adaptateurs de rendu et transactions idempotentes. ECEF double précision, repère ENU local, origine flottante; physique à pas fixe candidat 60 Hz. Terrain cube-sphère, LOD, workers, cache borné. Préchargement théorique 116,67 km à 28 000 km/h pendant 15 s, ajuster selon vitesse, freinage et budget mémoire. Cibles 60 FPS desktop et 30 FPS profil réduit, non mesurées; définir machine, résolution, p95 frame time, mémoire, débit et durée avant comparaison. Ne pas promettre zéro chargement; mesurer les ruptures et conserver les fallbacks. Choix renderer/physique après spike comparatif, pas de dépendance imposée avant preuve.

## Validation et production
Exécuter les scripts natifs identifiés (sprites:qa, ships:audit, hunter-kit:audit, trophies:audit, film-plates:audit, biome-decor:v19:audit, ship-interior:v22:audit, audio:manifest, dlc:validate) après lecture de leurs effets; isoler les générateurs qui écrivent. Comparer les résultats avant/après. Inventorier par ID, vue, morphologie, format, hash, licence, référence, état runtime. Réutiliser d'abord, adapter ensuite, produire seulement les manquants. Sprites indépendants par perspective; modèles 3D dédiés; pas d'étirement. Valider dimensions, pivots, rig, animations, VFX/SFX, collisions, LOD et captures multi-angle. Un asset généré n'est pas certifié 1:1 par défaut.

## Rapport obligatoire par lot
Commit source et cible; fichiers lus/modifiés; décisions et alternatives; IDs réutilisés; manquants et blocages; commandes et résultats réels; captures ingame si disponibles; mesures; migration/rollback; mise à jour Bible et Excel; prochain lot. Aucun résultat de test inventé. Ne pas fusionner automatiquement une PR concurrente.

## Risques ouverts
Classeur non inspecté; ébauche Terre Base non localisée; position de The Isles; licences de données et assets; renderer et physique; schémas de sauvegarde; inventaire 3D réel; preuves primaires des espèces rares; tests runtime non exécutés. G00 doit traiter ces points ou documenter une dérogation explicite. Aucun code ni asset produit dans les quatre cycles documentaires.
