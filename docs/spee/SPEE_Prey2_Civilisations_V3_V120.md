# SPEE — Civilisations V3 : mondes natals et flottes
24 espèces originales candidates supplémentaires, total 60 avec V1/V2. Inspirations de méthode Mass Effect, Star Wars, Prey 2; aucun crossover. Noms provisoires, vérifier Base et cohérence biologique.

| Espèce | Anatomie | Habitat natal proposé | Architecture | Institutions possibles | Technologie |
|---|---|---|---|---|---|
| Auralith | Colonies flottantes à sacs porteurs | Géante gazeuse, couche tempérée | Plateformes flottantes et capsules pressurisées | Collectifs migratoires | Aérostats et météo |
| Khevran | Bipède à carapace souple | Lunes à marées extrêmes | Ports mobiles et ancrages | Fédérations insulaires | Amortissement tidal |
| Myrkesh | Organisme mycélien mobile | Forêts humides | Habitats symbiotiques | Communautés individuelles et réseaux | Biocomposites |
| Tessari | Corps annulaire à six manipulateurs | Astéroïdes à faible gravité | Modules rotatifs | Guildes orbitales | Assemblage en microgravité |
| Vhaluun | Céphalopode intelligent | Océan profond | Dômes à pression équilibrée | Cités abyssales | Robotique sous-marine |
| Drevari | Bipède à plaques thermiques | Déserts volcaniques | Refuges isolés | Cités itinérantes | Géothermie |
| Orrakel | Organisme à enveloppe silicatée | Monde sec riche en silice | Ateliers à température contrôlée | Coopératives | Verres techniques |
| Nethyra | Symbiose de deux organismes autonomes | Forêts marécageuses | Logements doubles | Contrats de coexistence | Capteurs biologiques |
| Kaalith | Quadrupède à bras dorsaux | Plaines venteuses | Hangars bas et rampes | Communautés pastorales | Véhicules tout-terrain |
| Syrvani | Bipède à membranes sensorielles | Lune glacée | Habitats enterrés | Municipalités scientifiques | Imagerie thermique |
| Ekrath | Corps vermiforme à appendices segmentés | Cavernes chaudes | Galeries modulaires | Associations de galeries | Géophysique |
| Phaedri | Organisme flottant en milieu liquide | Mers peu profondes | Canaux et capsules mobiles | Cités lagunaires | Hydrodynamique |
| Ruvakai | Bipède à deux paires d'yeux indépendantes | Jungle crépusculaire | Tours végétalisées | Diasporas mixtes | Optique panoramique |
| Zelthari | Synthétique à essaim de modules | Stations artificielles | Docks distribués | Collectifs ou citoyens individuels | Assemblage reconfigurable |
| Ammor | Corps massif à six pattes | Super-Terre rocheuse | Structures basses | Communes territoriales | Génie civil |
| Ivrashi | Bipède à doigts palmés et crête dorsale | Archipels froids | Ports thermiques | Ligues maritimes | Propulsion marine |
| Torghel | Organisme à coquille articulée | Déserts salins | Habitats anti-corrosion | Réseaux caravaniers | Chimie des sels |
| Saeluun | Corps translucide à appendices fins | Cavernes bioluminescentes | Éclairage filtré | Institutions artistiques | Photonique organique |
| Vyrnox | Bipède biomécanique volontairement augmenté | Colonies industrielles | Ateliers et cliniques | Associations de maintenance | Prothèses interopérables |
| Hessari | Corps plat à ailes de sustentation | Atmosphère dense | Tours et pistes aériennes | Communautés de navigation | Aérodynamique |
| Qelmar | Organisme radial à huit bras courts | Récifs extraterrestres | Habitats en anneaux | Conseils portuaires | Culture marine |
| Urdethi | Bipède à fourrure isolante et mains larges | Toundras | Habitats compacts chauffés | Communes agricoles | Stockage thermique |
| Xavren | Nomades à exosquelette respiratoire | Monde natal perdu, histoire à définir | Flottes-habitats | Assemblées de vaisseaux | Recyclage fermé |
| Lumaari | Organisme ancien à croissance lente | Monde forestier stable | Architecture évolutive | Institutions d'archives | Conservation longue durée |

## Mondes et flottes
HomeworldId distinct de SpeciesId; plusieurs espèces par monde, diasporas, colonies et populations mixtes. Définir pression, gravité, température, composition atmosphérique, hydrologie, ressources, biosphère, histoire et limites d'habitabilité. Flottes civiles, scientifiques, commerciales, secours, diplomatiques et défense; coque, propulsion, sas, cockpit, sièges, équipage, fret, maintenance et évacuation adaptés au rig. Technologies échangeables, pas de monopole biologique. Auralith : habitat atmosphérique flottant, aucune survie dans le vide présumée. Xavren : nomadisme culturel, non caractère biologique. Vyrnox : augmentation volontaire, pas race canon. Lumaari : ancienneté à définir, pas supériorité intrinsèque.
## Prototype et technique
Prioriser un habitat amphibie Vhaluun et un module orbital Tessari après les rigs V2. Simuler flottabilité, pression, sas, navigation multi-gabarit, streaming cellules, HLOD, culling, audio par portail, LOD anatomique, simulation hors écran. Réutiliser OCEAN-002, SPACE-001, FLEET-001, SHIPYARD-001, CITY-010, LIFE-005. Tests proposés : atmosphère incompatible, sas, siège, évacuation, cargo, retour après éviction, habitat mixte, migration, provenance, charge CPU/GPU. Pas de test exécuté. 202 tickets indexés et 12 CITY candidats inchangés. Aucun modèle, runtime, merge ou deploy.
