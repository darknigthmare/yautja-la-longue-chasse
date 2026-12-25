# SPEE — Civilisations V2 et société galactique
24 espèces originales supplémentaires, portant le catalogue candidat à 36. Inspirations de méthode : Mass Effect (écologie, diplomatie, contraintes biologiques), Star Wars (diversité morphologique, diasporas, métiers et cultures), Prey 2 (cohabitation urbaine et primes). Aucun crossover ni copie de race/asset. Noms provisoires, collision Base à vérifier.

| Espèce | Anatomie | Monde natal type | Architecture | Institutions possibles | Technologie |
|---|---|---|---|---|---|
| Arkhéon | Bipède à plaques articulées et cou court | Gravité forte, plateaux venteux | Architecture basse, mobilier ancré | Fédération de cités, droit de passage négocié | Amortisseurs inertiels, fret lourd |
| Vaelori | Bipède à crête sensorielle mobile | Archipels tempérés, perception vibratoire | Places acoustiques, cloisons absorbantes | Assemblées locales, traditions orales | Cartographie acoustique |
| Korrathi | Hexapode à deux bras manipulateurs | Forêts de mégaflore, humidité | Passerelles larges, plateformes suspendues | Coopératives et familles choisies | Robotique forestière |
| Eshuun | Corps radial à cinq appendices | Faible gravité, cavernes | Stations circulaires, commandes radiales | Réseaux d'écoles autonomes | Assemblage orbital |
| Tavrek | Bipède digitigrade à queue stabilisatrice | Steppes froides | Rampes, sièges ouverts | Diasporas marchandes et communautés rurales | Isolation thermique |
| Orryss | Organisme colonial en enveloppe mobile | Milieux riches en nutriments | Chambres de régénération | Identité collective ou individuelle selon colonie | Biomatériaux réparables |
| Mekhari | Bipède à quatre yeux latéraux | Déserts lumineux | Auvents, cours ombragées | Cités caravanières, universités | Optique multispectrale |
| Zhaaren | Tripode à bras asymétriques | Terrains rocheux irréguliers | Sols texturés, commandes asymétriques | Communes autonomes | Machines tout-terrain |
| Urethi | Amphibie à nageoires rétractables | Estuaires saumâtres | Canaux et zones sèches | Ports fédérés, traditions de navigation | Désalinisation |
| Phalor | Corps aplati à membres multiples | Pression atmosphérique élevée | Habitat compartimenté, sas | Diaspora de stations | Régulation de pression |
| Khymeri | Bipède à peau photosensible | Crépuscule permanent | Éclairage indirect, textiles opaques | Institutions artistiques et scientifiques | Capteurs photoniques |
| Rhaav | Bipède à mandibules latérales et mains larges | Montagnes sèches | Ateliers à grandes poignées | Clans civiques, guildes ouvertes | Céramiques techniques |
| Ishkori | Petit bipède à bras longs et queue préhensile | Canopées | Mobilier compact, voies suspendues | Communautés urbaines mobiles | Micro-outillage |
| Nemorai | Corps serpentin à quatre bras | Plaines chaudes | Rampes continues, sièges en anneau | Conseils régionaux | Transports articulés |
| Thalvek | Bipède à poche respiratoire dorsale | Atmosphère pauvre en oxygène | Stations à mélanges gazeux | Coopératives d'habitat | Recyclage atmosphérique |
| Elyndra | Bipède à peau iridescente communicative | Forêts lumineuses | Surfaces mates, espaces de signalisation | Cultures visuelles diverses | Interfaces optiques |
| Vorrakai | Quadrupède à torse manipulateur | Savanes de forte gravité | Portes larges, quais bas | Confédérations de territoires | Logistique de terrain |
| Sethuun | Organisme gélatineux dans exosquelette | Océans profonds | Modules pressurisés, docks d'enveloppes | Institutions de recherche et commerce | Exosquelettes modulaires |
| Azhmeri | Bipède à pavillons auditifs rétractables | Grottes et falaises | Salles silencieuses, balises tactiles | Écoles et associations de quartier | Acoustique directionnelle |
| Dhaelor | Synthétique distribué en châssis interchangeables | Stations et habitats artificiels | Docks et réseaux de recharge | Citoyenneté selon juridiction | Maintenance modulaire |
| Qorvani | Bipède à deux paires de mains de tailles différentes | Forêts denses | Ateliers à commandes multiples | Guildes, familles et collectivités | Fabrication de précision |
| Yssarek | Hexapode bas à antennes chimiques | Marais chauds | Ventilation zonée, signalétique chimique | Conseils de bassin | Filtration biologique |
| Othraï | Bipède à squelette léger et crête thermique | Mondes froids à faible gravité | Vestibules chauffés, plateformes | Communautés scientifiques et agricoles | Échangeurs thermiques |
| Veshkali | Corps segmenté à huit membres courts | Réseaux souterrains | Tunnels larges, mobilier modulaire | Collectifs et entreprises indépendantes | Excavation et capteurs géologiques |

## Cohérence
Chaque espèce possède une fiche SpeciesDefinitionId, origine, respiration, gravité, alimentation, locomotion, reproduction (si pertinente), cycle de vie, rig, besoins habitat, vêtements, communication, variantes individuelles. CultureId indépendant de SpeciesId; plusieurs cultures par espèce et cultures mixtes. Métiers, moralité, faction et criminalité ne sont jamais déterminés par biologie. Technologies échangeables, pas monopole racial. Références officielles Alien/Predator à vérifier dans Base, créations originales distinctes. Les inspirations ne sont pas des preuves canon.
## Société et justice
Six organisations originales candidates : Concordat des Ports (juridictions), Ligue des Courtiers (contrats), Union des Transitaires (fret), Cercle des Ateliers (artisanat), Réseau des Ombres (marché clandestin fictif), Vigie Civique (sécurité). Adhésion individuelle multi-espèces. Contrats légaux/contestés/clandestins, preuve biomask distincte de rumeur, droit de refus, capture et remise fictives, détention persistante, réputation locale, recours. Rivaux ont RunId et agenda; résolution hors écran déterministe, notification et compensation selon contrat; aucune duplication de cible ou récompense. Civils protégés selon règles. Aucun système réel de criminalité décrit.
## Technique et prototype
Réutiliser CITY-004/008/010/011 et LIFE-005. Prioriser 2 nouveaux rigs (tripode Zhaaren, serpentin Nemorai) après prototype bipède; portes, sièges, transports, vêtements et navmesh adaptés. Budget crowd par rig et distance, pooling, HLOD, streaming textures, IK, audio contextuel, sous-titres, simulation hors écran. Tests : identité stable, collision, habitat, transport, tenue, dialogue, faction multi-espèces, contrat rival, reçu unique, reprise après éviction, mesures GPU/CPU, provenance. Aucun test exécuté. 202 tickets indexés et 12 CITY candidats inchangés. Aucun merge/deploy.
