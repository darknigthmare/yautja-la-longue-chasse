# SPEE V12 — Audit statique aquatique et archéologique 04
Main e20fdbfb740b69dffa328ccc69da496baacad08c. Six fichiers inspectés dont trois partiellement. Aucun test exécuté.
## planetOcean.ts — 446d59f24d5a3e29f1515390710171b43473a7d9
Quatre modes analytiques de houle, longueurs 34/17/8,6/4,1 m, amplitudes .173/.090/.044/.021 m (somme .328 m), dispersion gravitaire, phase ECEF conservée au recentrage, filtrage selon empreinte pixel, reflets ciel/nuages et fallback directionnel, écume/déferlement et atténuation spectrale selon profondeur. Ce n'est pas une FFT ni une simulation volumique SPH. Tester continuité de phase, concordance surface/collision et coût GPU.
## planetWater.ts — 8a75bbba7268832f864d9e1b20b0aa4a60bb2d3f
Extrait : polygones de lacs CRS84, anneaux et trous, antimeridien, arbre spatial plat, distance signée WGS84, portée 2000 m, estimation du niveau par médiane de 33 échantillons du rivage. Distinguer niveau estimé et mesuré. Tester îles, pôles, antimeridien et révision DEM; aucune preuve de bathymétrie réelle exhaustive.
## FloodView.ts — 00d110baab55ce2d3c2aeb41021332c284e2e623
Ruban de crue suivant channel/fieldDepth, 11 rangées, 96 particules vapeur, refuge et signal lumineux, échantillonnage terrain à changement site/révision. Ce rendu n'est pas un solveur hydrodynamique. Lire earthFlood pour règles. Tester crue et excavation, concordance visuel/profondeur, refuge.
## earthCuts.ts — d68c84b83df74255e592d3f25f428caf1a0cf2fe
48 excavations maximum, rayon 4 m, profondeur 1,6 m, index latitude/ECEF, enveloppe inférieure des cuvettes, révision, withCuts restaure contexte après validation. Heightfield local, pas preuve de grottes volumétriques. Tester superposition, limites, sauvegarde et collision.
## exoRuins.ts — 3c98c80faf779a9e8ccea07439f8d3aeef954774
Extrait : génération déterministe par monde/cellule cubique, trois types circle/sanctuary/gate, quatre stèles, cache seuil 4096, relief naturel et exclusion constructions; plan partagé rendu/collision. Bâtisseurs volontairement inconnus, ne pas les attribuer aux Ingénieurs ou Yautja sans source. Tester stabilité seed, couture, terrain modifié et provenance.
## exoRuinSession.ts — 3376c0891f109b976f70c5d2b89a273b6e22065a
Extrait : registre localStorage indépendant, lecture/déchiffrement progressif, fermeture à distance 5,5 m, trois sites affichés au plus, seuil altitude 2500, portée de base 900 m. Lecture interdite sous terre dans target. Pas de gain honneur. persist valide registre mais ne compare pas version attendue : risque de perte de progression concurrente, non reproduit. Tester deux onglets et reprise.
## Lots proposés
WATER-A01 continuité houle et collision; WATER-A02 lacs et bathymétrie; WATER-A03 crues et refuge; CAVE-A01 rechercher galeries dans exoTerrain/exoSurface et distinguer heightfield/volumique; RUIN-A01 concurrence registre et persistance; RUIN-A02 provenance des architectures et rapprochement Relics/Aquarius. Flottabilité, FFT, SPH, caustiques, plongée, ruches et fossiles assemblables restent à rechercher ailleurs avant verdict global. Préserver 2D/3D/PIT/RTS. Total 1448 inchangé; aucune fusion.
