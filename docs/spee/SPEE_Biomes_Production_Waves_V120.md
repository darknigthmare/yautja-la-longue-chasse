# SPEE V23 — Biomes, terrains et sites
100 candidats : 70 profils environnementaux, 10 réserves, 20 sites. Hors index 202; dédupliquer profils mondes, flore, découvertes, construction et réserves historiques. Aucun biome runtime confirmé par rédaction.

## Forêts
Jungle primaire, Forêt tempérée, Canopée géante, Forêt bioluminescente, Mangrove extraterrestre, Forêt pétrifiée, Forêt de champignons, Forêt brumeuse, Bois de haute altitude, Forêt riveraine.

## Plaines et déserts
Steppe migratoire, Prairie haute, Savane rocheuse, Dunes mobiles, Désert salin, Désert cristallin, Oasis, Badlands érodés, Plateau aride, Bassin de poussière.

## Reliefs
Canyon profond, Arches naturelles, Massif montagneux, Falaises verticales, Plateau suspendu fictif, Vallée glaciaire, Cirque rocheux, Éboulis, Terrasses naturelles, Gorge fluviale.

## Froid et volcanisme
Toundra, Calotte glaciaire, Banquise, Glacier fracturé, Grotte de glace, Champ de lave, Caldeira, Plaine de cendres, Champ de geysers, Vallée géothermale.

## Hydrologie
Rivière sinueuse, Delta, Marais, Lac profond, Cascade, Littoral rocheux, Plage, Archipel, Lagune, Estuaire.

## Océans
Récif extraterrestre, Forêt de kelp, Plateau continental, Talus océanique, Plaine abyssale, Fosse profonde, Cheminées hydrothermales, Océan sous glace, Caverne marine, Mont sous-marin.

## Cavernes
Galerie ramifiée, Grotte cristalline, Caverne fongique, Réseau karstique, Tunnel volcanique, Puits vertical, Rivière souterraine, Salle monumentale, Labyrinthe de fractures, Cavité à plusieurs niveaux.

## Réserves de chasse
Réserve arboricole, Réserve de colosses, Réserve amphibie, Réserve glaciaire, Réserve désertique, Réserve nocturne, Réserve de canyon, Réserve de migration, Réserve cavernicole, Réserve insulaire.

## Sites naturels et archéologiques
Site fossilifère, Ruines enfouies, Observatoire naturel, Cratère ancien, Géode monumentale, Source thermale, Arbre ancestral, Pont rocheux, Site de nidification, Sanctuaire ancien.

## Sites construits
Campement de chasse, Avant-poste scientifique, Colonie abandonnée, Station de pompage, Mine planétaire, Pyramide rituelle originale, Épave terrestre, Refuge de montagne, Plateforme atmosphérique, Port amphibie.

## Pilotes
001 Jungle primaire, 011 Steppe migratoire, 021 Canyon profond, 031 Toundra, 041 Rivière sinueuse, 051 Récif extraterrestre, 061 Galerie ramifiée, 071 Réserve arboricole, 081 Site fossilifère, 091 Campement de chasse. 90 extensions.
## Technique
WorldId/BiomeId/SiteId/CellId/CaveGraphId/PortalId, seed/version, repère local, terrain quadtree ou cube-sphere selon audit, raccord LOD sans fissures, masques de biome et transitions, hydrologie, cavités ramifiées, navigation multi-gabarit, ancrages Predkour, HLOD, instancing, frustum/occlusion conservatrice, streaming anticipé et budgets. Modifications persistantes séparées du terrain de base. Tests proposés : déterminisme, frontières cellules, accès/sortie, raccord eau/sol, ancrages, éviction/reprise, sauvegardes anciennes, CPU/GPU/mémoire. Aucun test/runtime/merge/deploy.
