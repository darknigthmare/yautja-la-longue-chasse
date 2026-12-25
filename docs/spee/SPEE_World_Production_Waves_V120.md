# SPEE V16 — Mondes et systèmes stellaires
36 profils procéduraux candidats; 80 libellés d'origine distincts extraits des deux registres par égalité exacte NFC, pas des planètes confirmées. Origines partagées 54, uniquement faune 0. Résoudre Base et catalogue stellaire avant attribution WorldId/SystemId; ne pas créer un monde par libellé automatiquement.

## Terrestre
forêt tempérée, jungle, steppe, désert, toundra, haute montagne.

## Extrême
volcanique, glaciaire, haute gravité, faible gravité, atmosphère corrosive, orage permanent.

## Aquatique
océan global, archipels, abysses, océan sous glace, marais, récifs.

## Atmosphérique
géante gazeuse, géante glacée, nuages habitables fictifs, anneaux, lune atmosphérique, lune sans air.

## Artificiel
habitat annulaire, station-monde, monde industriel, monde terraformé, réserve artificielle, monde ruche.

## Anomalies
monde errant, ruines orbitales, champ de débris, anomalie gravitationnelle fictive, monde bioluminescent, système binaire.

## Pilotes
001 forêt tempérée, 007 volcanique, 013 océan global, 019 géante gazeuse, 025 habitat annulaire, 031 monde errant. 30 extensions. Préserver réserves existantes et canon 1:1.
## Technique
SystemId, WorldId, OrbitId, BiomeId, SiteId, CellId, generatorVersion, seed; repère local/origine flottante, quadtree ou cube-sphere selon audit, terrain LOD sans fissures, streaming anticipé, culling conservateur, textures, atmosphère et météo, hydrologie, population agrégée, journal de découverte et modifications persistantes. Tests proposés : déterminisme, continuité orbite/sol, frontières cellules, absence de surface gazeuse, compatibilité habitats, sauvegarde et budgets. Aucun test/runtime/merge/deploy.
