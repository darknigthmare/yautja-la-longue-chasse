# SPEE — Prey 2 : civilisations urbaines, anatomies et cultures
Suite Vie_Urbaine et Vertical_Slice. Direction originale inspirée Prey 2, pas crossover. Références officielles à vérifier dans Yautja_Base/Alien_Base; aucune certification canon.
## Population officielle à rapprocher
Yautja (clans et individus), humains (civils/USCM/corporations), synthétiques (modèles et statuts distincts), Ingénieurs (présence rare selon continuité), Artucrians (orthographe/attestations à vérifier), River Ghost (faune/espèce, intelligence et statut urbain non présumés), Xénomorphes (menace biologique, pas citoyens ordinaires). Autres espèces uniquement après preuve. Ne pas inventer culture officielle pour espèce peu documentée.
## 12 civilisations originales candidates (noms provisoires, vérifier Base)
| Nom | Anatomie | Habitat et architecture | Activités proposées |
|---|---|---|---|
| Velkarii | bipède élancé, quatre yeux | tours aérées, lumière diffuse | navigation, commerce |
| Dromek | massif, peau minérale | halls renforcés, larges portes | industrie, artisanat |
| Nyrathi | amphibie, branchies | bassins, sas humides | transport aquatique |
| Oskari | petit quadrupède préhensile | rampes basses, comptoirs adaptés | maintenance, logistique |
| Threxal | insectoïde six membres | modules hexagonaux | construction, ingénierie |
| Aevori | membrane de vol | terrasses, accès verticaux | messagerie, cartographie |
| Mhoruun | tentaculaire, milieu humide | chambres pressurisées | recherche, arts |
| Kessari | reptilien bipède | cours thermorégulées | métiers variés, commerce |
| Ulveth | nocturne, grands yeux | éclairage tamisé | archives, artisanat |
| Silek | synthétique original | stations recharge, ateliers | services, recherche |
| Brannok | trapu, quatre bras | ateliers ergonomiques | forge, cuisine |
| Ilyss | corps souple semi-transparent | habitats filtrés | médecine, agriculture |
Aucun métier imposé biologiquement; chaque individu peut exercer d'autres métiers compatibles. Pas de hiérarchie morale par espèce.
## Contrat données
SpeciesDefinitionId, CultureId, LanguageId, BodyRigId, ClothingFitId, HabitatProfileId, TechnologyId, ResidentId. Anatomie séparée de culture/faction/profession. Besoins respiration, gravité, humidité, température, taille et locomotion; accessibilité des portes, sièges, transports. Tenues par rig et rôle, matériaux et ancrages; pas de simple recolor certifié. Langues fictives originales, sous-titres et traduction biomask, pas de prétention à une langue officielle non attestée. PNJ individuels avec choix et agenda.
## Technique AAA
Rig par famille, IK multi-membres, animation retargeting compatible, locomotion sol/rampe/vol/nage, collision et navmesh par gabarit, crowd instancing/LOD, simulation agrégée par habitat, streaming vêtements et matériaux, audio vocal par espèce et contexte. Mesures CPU/GPU, fallback WebGL2; aucune technologie propriétaire native revendiquée.
## Prototype
Khar'Vess : humains, Yautja, deux espèces originales Velkarii et Dromek, une zone humide Nyrathi en extension. Un commerçant, un résident, un informateur, un rival; métiers non exclusifs. Tester portes, sièges, dialogues, transport, tenue, persistance, changement de quartier. Les autres espèces restent concept.
## 12 recettes
S01 ID stable; S02 distinction culture/espèce; S03 rig et collision; S04 vêtement compatible; S05 habitat et accès; S06 transport multi-gabarit; S07 sous-titres; S08 audio provenance; S09 agenda après éviction; S10 foule 32/128/512 mesurée; S11 droits et réputation individuels; S12 revue Base et non-régression. Aucun test exécuté.
## Rattachement
CITY-004/010/011, LIFE-005, ANATOMY-002, CUSTOM-001, UI-004, AUDIO-002. Pas de nouveaux tickets indexés; 202 inchangés, 12 candidats CITY. Aucun changement runtime, merge ou deploy.
