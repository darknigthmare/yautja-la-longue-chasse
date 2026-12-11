# Catalogue et identités — Planètes vivantes V1

Cet export conserve le registre orbital et les définitions de reconnaissance V1. La progression régionale courante est détaillée dans [Régions et camps V2](REGIONS_ET_CAMPS_V2.md). Les preuves natives V1 restent rattachées à leurs empreintes enregistrées.

Export du 10 décembre 2026 depuis le registre réellement assemblé et ses sources de destinations, d’orbites et de visuels. Les nombres ci-dessous sont calculés par le générateur ; la validation d’intégrité du catalogue ne signale aucune erreur.

## Périmètre calculé

| Mesure | Nombre |
|---|---:|
| Corps | 92 |
| Systèmes | 18 |
| Secteurs | 7 |
| Planètes | 48 |
| Lunes | 20 |
| Stations | 13 |
| Ceintures | 5 |
| Géantes gazeuses | 4 |
| Anomalies | 2 |
| Chasses historiques | 8 |
| Destinations de reconnaissance | 40 |
| Approches de reconnaissance | 80 |
| Familles de terrain | 12 |
| Autres corps sans parcours de reconnaissance | 44 |
| Portraits sur atlas originaux | 26 |
| Portraits historiques conservés | 44 |
| Symboles schématiques | 22 |

Les **40 destinations de reconnaissance** proposent chacune une approche basse et une approche haute du même terrain : préparation d’un abri, relevés, retour puis embarquement. Elles sont distinctes des **8 chasses historiques** ; aucun nouveau contrat de chasse, trophée ou gain de campagne ne résulte automatiquement d’un relevé.

« Consultation orbitale » décrit ici l’absence de parcours de reconnaissance de surface. Les ports et services historiques du reste du jeu gardent leurs propres règles. Les 22 nouveaux objets sans portrait dédié utilisent un symbole de leur type ; le portrait d’un autre monde ne leur est pas attribué.

## Provenance et limites

- Les 44 identités historiques, leurs noms, biomes et ponts de missions sont préservés.
- Les 40 profils de reconnaissance reprennent les données récupérées avant interruption, dont 16 mondes déjà cartographiés et 24 nouveaux.
- Les géométries des nouveaux systèmes et les descriptions des objets orbitaux annexes sont une reconstruction explicite, pas une récupération intégrale des anciens 92 enregistrements.
- Tous ces noms et profils sont des créations du projet ; aucune origine canonique de franchise n’est revendiquée.

## Couverture native enregistrée

Les tests de domaine construisent et valident les 80 approches. Le rapport natif enregistre 80/80 voies complètes, 40/40 mondes parcourus sur leurs deux voies et 12/12 familles de terrain. Ces parcours comprennent les déplacements, les relevés, la persistance/reprise et l’extraction physique. Le rapport est marqué réussi et signale 0 échec(s). Ces chiffres sont recalculés depuis les résultats détaillés de [native-scene-validation-v1.json](native-scene-validation-v1.json), puis confrontés aux identités du catalogue.

Au moins une empreinte de moteur ou de test diffère du fichier courant. La couverture ci-dessus reste la preuve du code enregistré dans le rapport ; elle ne recertifie pas les modifications ultérieures. Les empreintes enregistrées et courantes figurent dans le JSON du catalogue.

- Conditions de départ fixes ; les cycles météorologiques ne sont pas explorés exhaustivement.
- Ce rapport natif ne teste pas le stockage du navigateur ni l’interface GameClient.
- Aucun appareil physique n’est couvert par ce rapport.
- La calibration artistique manuelle à l’échelle 1:1 reste distincte.
- Le pilotage visuel natif des dreadlocks redémarre à la reprise.

## Identités complètes

Les 92 lignes correspondent à 92 identifiants uniques. Un tiret signifie qu’aucun profil de reconnaissance ou parent satellite ne s’applique à ce corps. Le JSON joint contient aussi les repères, relevés, écologies, routes, coordonnées et paramètres orbitaux complets.

| ID | Nom | Type | Système | Secteur | Rôle | Parent | Terrain | Site de reconnaissance | Visuel |
|---|---|---|---|---|---|---|---|---|---|
| planet-oseris-iv | Oseris-IV | Planète | Système Oseris | Couronne d’Oseris | Chasse historique | — | — | — | /game/planets/v10/planet-oseris-iv.webp |
| planet-oseris-ii | Oseris-II | Planète | Système Oseris | Couronne d’Oseris | Reconnaissance locale | — | savanna | Steppes des Grandes Fougères | /game/planets/v10/planet-oseris-ii.webp |
| moon-khepri | Lune Khepri | Lune | Système Oseris | Couronne d’Oseris | Consultation orbitale | planet-oseris-iv | — | — | /game/celestial/v10/moon-khepri.webp |
| belt-saal | Ceinture Saal | Ceinture | Système Oseris | Couronne d’Oseris | Consultation orbitale | — | — | — | /game/celestial/v10/belt-saal.webp |
| planet-oseris-vi | Oseris-VI | Planète | Système Oseris | Couronne d’Oseris | Reconnaissance locale | — | canopy | Mesas des Brumes | planetary-new-worlds-a-v1 · cellule 0,0,443,443 |
| moon-saal-ridge | Lune des Crêtes de Saal | Lune | Système Oseris | Couronne d’Oseris | Consultation orbitale | planet-oseris-vi | — | — | Symbole moon · aucun portrait dédié |
| planet-nivalis-k | Nivalis-K | Planète | Système Nivalis | Couronne d’Oseris | Chasse historique | — | — | — | /game/planets/v10/planet-nivalis-k.webp |
| planet-nivalis-c | Nivalis-C | Planète | Système Nivalis | Couronne d’Oseris | Reconnaissance locale | — | ice-shelf | Moraine des Mousses Carmin | /game/planets/v10/planet-nivalis-c.webp |
| giant-boreal | Géante Boréal | Géante gazeuse | Système Nivalis | Couronne d’Oseris | Consultation orbitale | — | — | — | /game/celestial/v10/giant-boreal.webp |
| moon-kite | Lune Kite | Lune | Système Nivalis | Couronne d’Oseris | Consultation orbitale | giant-boreal | — | — | /game/celestial/v10/moon-kite.webp |
| planet-nivalis-r | Nivalis-R | Planète | Système Nivalis | Couronne d’Oseris | Reconnaissance locale | — | ice-shelf | Plateau des Souffles | planetary-new-worlds-a-v1 · cellule 443,0,444,443 |
| station-boreal-outpost | Vigie Boréal | Station | Système Nivalis | Couronne d’Oseris | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| planet-cinder-12 | Cinder-12 | Planète | Système Cinder | Couronne d’Oseris | Chasse historique | — | — | — | /game/planets/v10/planet-cinder-12.webp |
| planet-ferrum-6 | Ferrum-6 | Planète | Système Cinder | Couronne d’Oseris | Reconnaissance locale | — | basalt | Carrière de la Limaille | /game/planets/v10/planet-ferrum-6.webp |
| moon-pyre | Lune Pyre | Lune | Système Cinder | Couronne d’Oseris | Consultation orbitale | planet-cinder-12 | — | — | /game/celestial/v10/moon-pyre.webp |
| belt-forge-ring | Anneau Forge | Ceinture | Système Cinder | Couronne d’Oseris | Consultation orbitale | — | — | — | /game/celestial/v10/belt-forge-ring.webp |
| planet-cinder-ashen | Cendre-Quatre | Planète | Système Cinder | Couronne d’Oseris | Reconnaissance locale | — | basalt | Plaine des Tubes Froids | planetary-new-worlds-a-v1 · cellule 887,0,443,443 |
| moon-ferrum-shard | Éclat de Ferrum | Lune | Système Cinder | Couronne d’Oseris | Consultation orbitale | planet-ferrum-6 | — | — | Symbole moon · aucun portrait dédié |
| planet-naraka-delta | Naraka-Delta | Planète | Système Naraka | Faille de Naraka | Chasse historique | — | — | — | /game/planets/v10/planet-naraka-delta.webp |
| planet-naraka-theta | Naraka-Theta | Planète | Système Naraka | Faille de Naraka | Reconnaissance locale | — | marsh | Mangrove des Chants Bas | /game/planets/v10/planet-naraka-theta.webp |
| moon-blackwater | Lune Blackwater | Lune | Système Naraka | Faille de Naraka | Consultation orbitale | planet-naraka-delta | — | — | /game/celestial/v10/moon-blackwater.webp |
| belt-ghar-wreck-reef | Récif d’épaves Ghar | Ceinture | Système Naraka | Faille de Naraka | Consultation orbitale | — | — | — | /game/celestial/v10/belt-ghar-wreck-reef.webp |
| planet-naraka-rho | Naraka-Rho | Planète | Système Naraka | Faille de Naraka | Reconnaissance locale | — | marsh | Îlots des Racines Dérivantes | planetary-new-worlds-a-v1 · cellule 1330,0,444,443 |
| planet-serekh-9 | Serekh-9 | Planète | Système Serekh | Faille de Naraka | Chasse historique | — | — | — | /game/planets/v10/planet-serekh-9.webp |
| planet-serekh-prime | Serekh-Prime | Planète | Système Serekh | Faille de Naraka | Reconnaissance locale | — | savanna | Mesas des Herbes Minérales | /game/planets/v10/planet-serekh-prime.webp |
| moon-ossuary | Lune Ossuaire | Lune | Système Serekh | Faille de Naraka | Consultation orbitale | planet-serekh-9 | — | — | /game/celestial/v10/moon-ossuary.webp |
| station-pilgrim-relay | Relais du Pèlerin | Station | Système Serekh | Faille de Naraka | Consultation orbitale | — | — | — | /game/celestial/v10/station-pilgrim-relay.webp |
| planet-serekh-kyre | Kyre | Planète | Système Serekh | Faille de Naraka | Reconnaissance locale | — | dunes | Méandre des Caravanes | planetary-new-worlds-a-v1 · cellule 0,443,443,444 |
| moon-serekh-dusk | Lune du Crépuscule | Lune | Système Serekh | Faille de Naraka | Consultation orbitale | planet-serekh-prime | — | — | Symbole moon · aucun portrait dédié |
| planet-pelagos-m | Pelagos-M | Planète | Système Pelagos | Amas de Pelagos | Chasse historique | — | — | — | /game/planets/v10/planet-pelagos-m.webp |
| planet-thalassa-8 | Thalassa-8 | Planète | Système Pelagos | Amas de Pelagos | Reconnaissance locale | — | tidal | Falaises des Courants Longs | /game/planets/v10/planet-thalassa-8.webp |
| giant-tempest | Géante Tempest | Géante gazeuse | Système Pelagos | Amas de Pelagos | Consultation orbitale | — | — | — | /game/celestial/v10/giant-tempest.webp |
| station-watcher-platform | Plateforme Watcher | Station | Système Pelagos | Amas de Pelagos | Consultation orbitale | — | — | — | /game/celestial/v10/station-watcher-platform.webp |
| planet-pelagos-n | Pelagos-N | Planète | Système Pelagos | Amas de Pelagos | Reconnaissance locale | — | tidal | Terrasses de la Marée Froide | planetary-new-worlds-a-v1 · cellule 443,443,444,444 |
| moon-thalassa-shell | Coquille de Thalassa | Lune | Système Pelagos | Amas de Pelagos | Consultation orbitale | planet-thalassa-8 | — | — | Symbole moon · aucun portrait dédié |
| planet-mycora-v | Mycora-V | Planète | Système Mycora | Amas de Pelagos | Chasse historique | — | — | — | /game/planets/v10/planet-mycora-v.webp |
| planet-mycora-nox | Mycora-Nox | Planète | Système Mycora | Amas de Pelagos | Reconnaissance locale | — | fungal | Ravin de l’Arbre Creux | /game/planets/v10/planet-mycora-nox.webp |
| moon-quarantine | Lune Quarantaine | Lune | Système Mycora | Amas de Pelagos | Consultation orbitale | planet-mycora-nox | — | — | /game/celestial/v10/moon-quarantine.webp |
| anomaly-spore-drift | Dérive des Spores | Anomalie | Système Mycora | Amas de Pelagos | Consultation orbitale | — | — | — | /game/celestial/v10/anomaly-spore-drift.webp |
| planet-mycora-delta | Mycora-Delta | Planète | Système Mycora | Amas de Pelagos | Reconnaissance locale | — | fungal | Dalles des Spores Errantes | planetary-new-worlds-a-v1 · cellule 887,443,443,444 |
| planet-acheron-sigma | Acheron-Sigma | Planète | Système Acheron | Marches d’Acheron | Chasse historique | — | — | — | /game/planets/v10/planet-acheron-sigma.webp |
| planet-acheron-tau | Acheron-Tau | Planète | Système Acheron | Marches d’Acheron | Reconnaissance locale | — | ruins | Cour des Strates Muettes | /game/planets/v10/planet-acheron-tau.webp |
| station-acheron-orbital-city | Cité orbitale Acheron | Station | Système Acheron | Marches d’Acheron | Consultation orbitale | — | — | — | /game/celestial/v10/station-acheron-orbital-city.webp |
| moon-obsidian | Lune Obsidienne | Lune | Système Acheron | Marches d’Acheron | Consultation orbitale | planet-acheron-sigma | — | — | /game/celestial/v10/moon-obsidian.webp |
| planet-acheron-eta | Acheron-Êta | Planète | Système Acheron | Marches d’Acheron | Reconnaissance locale | — | ruins | Arches de l’Aqueduc Muet | planetary-new-worlds-a-v1 · cellule 1330,443,444,444 |
| planet-kaail-prime | Kaail-Prime | Planète | Système Kaail | Marches d’Acheron | Reconnaissance locale | — | savanna | Gué des Arbres Parasols | /game/planets/v10/planet-kaail-prime.webp |
| planet-kaail-rook | Kaail-Rook | Planète | Système Kaail | Marches d’Acheron | Reconnaissance locale | — | industrial | Périmètre des Forteresses Mobiles | /game/planets/v10/planet-kaail-rook.webp |
| station-herd-sanctuary | Sanctuaire de Harde | Station | Système Kaail | Marches d’Acheron | Consultation orbitale | — | — | — | /game/celestial/v10/station-herd-sanctuary.webp |
| planet-kaail-mora | Kaail-Mora | Planète | Système Kaail | Marches d’Acheron | Reconnaissance locale | — | savanna | Gorge des Traversées | planetary-new-worlds-b-v1 · cellule 0,0,443,443 |
| moon-kaail-watch | Lune de la Veille | Lune | Système Kaail | Marches d’Acheron | Consultation orbitale | planet-kaail-prime | — | — | Symbole moon · aucun portrait dédié |
| planet-vardos-iii | Vardos-III | Planète | Système Vardos | Marches d’Acheron | Reconnaissance locale | — | industrial | Quais de Service de Vardos | /game/planets/v10/planet-vardos-iii.webp |
| planet-carcer-7 | Carcer-7 | Planète | Système Vardos | Marches d’Acheron | Reconnaissance locale | — | dunes | Canyon Extérieur de Carcer | /game/planets/v10/planet-carcer-7.webp |
| station-vardos-shipyard | Chantier Vardos | Station | Système Vardos | Marches d’Acheron | Consultation orbitale | — | — | — | /game/celestial/v10/station-vardos-shipyard.webp |
| planet-vardos-vii | Vardos-VII | Planète | Système Vardos | Marches d’Acheron | Reconnaissance locale | — | industrial | Digues de l’Usine Basse | planetary-new-worlds-b-v1 · cellule 443,0,444,443 |
| moon-vardos-foundation | Fondation de Vardos | Lune | Système Vardos | Marches d’Acheron | Consultation orbitale | planet-vardos-iii | — | — | Symbole moon · aucun portrait dédié |
| planet-umbra-terminus | Umbra-Terminus | Planète | Système Umbra | Voile de Tempest | Reconnaissance locale | — | fungal | Frontière des Feuilles de Cuivre | /game/planets/v10/planet-umbra-terminus.webp |
| planet-noctis-4 | Noctis-4 | Planète | Système Umbra | Voile de Tempest | Reconnaissance locale | — | ice-shelf | Banquise des Lueurs Basses | /game/planets/v10/planet-noctis-4.webp |
| station-pulsar-beacon | Balise du Pulsar | Station | Système Umbra | Voile de Tempest | Consultation orbitale | — | — | — | /game/celestial/v10/station-pulsar-beacon.webp |
| planet-umbra-vesper | Umbra-Vesper | Planète | Système Umbra | Voile de Tempest | Reconnaissance locale | — | fungal | Replis de la Pénombre | planetary-new-worlds-b-v1 · cellule 887,0,443,443 |
| moon-umbra-occulter | Occulteur d’Umbra | Lune | Système Umbra | Voile de Tempest | Consultation orbitale | planet-umbra-terminus | — | — | Symbole moon · aucun portrait dédié |
| planet-aeris | Aeris | Planète | Système Tempest | Voile de Tempest | Reconnaissance locale | — | storm | Arches des Nids Migrateurs | /game/planets/v10/planet-aeris.webp |
| planet-fulmen | Fulmen | Planète | Système Tempest | Voile de Tempest | Reconnaissance locale | — | storm | Plateau des Marques de Foudre | /game/planets/v10/planet-fulmen.webp |
| giant-core | Cœur de Géante | Géante gazeuse | Système Tempest | Voile de Tempest | Consultation orbitale | — | — | — | /game/celestial/v10/giant-core.webp |
| planet-tempest-ravel | Ravel | Planète | Système Tempest | Voile de Tempest | Reconnaissance locale | — | storm | Aiguilles des Fulgurites | planetary-new-worlds-b-v1 · cellule 1330,0,444,443 |
| planet-eryndor-v | Eryndor-V | Planète | Système Eryndor | Lisières d’Eryndor | Reconnaissance locale | — | karst | Dolines de la Cloche Muette | planetary-bodies-cleanup-v2 · cellule 0,0,443,443 |
| planet-eryndor-ii | Eryndor-II | Planète | Système Eryndor | Lisières d’Eryndor | Reconnaissance locale | — | marsh | Bassins des Roseaux Blancs | planetary-new-worlds-b-v1 · cellule 0,443,443,444 |
| moon-eryndor-cairn | Cairn d’Eryndor | Lune | Système Eryndor | Lisières d’Eryndor | Consultation orbitale | planet-eryndor-v | — | — | Symbole moon · aucun portrait dédié |
| station-eryndor-wayhouse | Relais d’Eryndor | Station | Système Eryndor | Lisières d’Eryndor | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| belt-eryndor-ruin-field | Champ des Strates d’Eryndor | Ceinture | Système Eryndor | Lisières d’Eryndor | Consultation orbitale | — | — | — | Symbole asteroid-belt · aucun portrait dédié |
| planet-sequoia-ix | Sequoia-IX | Planète | Système Sequoia | Lisières d’Eryndor | Reconnaissance locale | — | canopy | Ravin de la Scierie Muette | planetary-bodies-cleanup-v2 · cellule 443,0,444,443 |
| planet-sequoia-vi | Sequoia-VI | Planète | Système Sequoia | Lisières d’Eryndor | Reconnaissance locale | — | storm | Tables des Nids Abrités | planetary-new-worlds-b-v1 · cellule 443,443,444,444 |
| moon-sequoia-bark | Écorce de Sequoia | Lune | Système Sequoia | Lisières d’Eryndor | Consultation orbitale | planet-sequoia-ix | — | — | Symbole moon · aucun portrait dédié |
| station-sequoia-canopy | Relais de la Canopée | Station | Système Sequoia | Lisières d’Eryndor | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| planet-khar-sul | Khar-Sul | Planète | Système Khar-Sul | Lisières d’Eryndor | Reconnaissance locale | — | karst | Vallée des Ancrages | planetary-bodies-cleanup-v2 · cellule 887,0,443,443 |
| planet-khar-sul-vesh | Vesh | Planète | Système Khar-Sul | Lisières d’Eryndor | Reconnaissance locale | — | dunes | Plateaux du Sel Pâle | planetary-new-worlds-b-v1 · cellule 887,443,443,444 |
| moon-khar-sul-echo | Écho de Khar-Sul | Lune | Système Khar-Sul | Lisières d’Eryndor | Consultation orbitale | planet-khar-sul | — | — | Symbole moon · aucun portrait dédié |
| station-khar-sul-foundry | Relais des Ancrages | Station | Système Khar-Sul | Lisières d’Eryndor | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| belt-khar-sul-glass | Ceinture de Verre de Khar-Sul | Ceinture | Système Khar-Sul | Lisières d’Eryndor | Consultation orbitale | — | — | — | Symbole asteroid-belt · aucun portrait dédié |
| planet-aruun-prime | Aruun-Prime | Planète | Système Aruun | Horizon d’Aruun | Reconnaissance locale | — | tidal | Lagunes des Deux Passages | planetary-bodies-cleanup-v2 · cellule 1330,0,444,443 |
| planet-aruun-sere | Aruun-Sère | Planète | Système Aruun | Horizon d’Aruun | Reconnaissance locale | — | savanna | Cuvettes de la Pluie Rare | planetary-new-worlds-b-v1 · cellule 1330,443,444,444 |
| giant-aruun-nacre | Géante Nacre | Géante gazeuse | Système Aruun | Horizon d’Aruun | Consultation orbitale | — | — | — | planetary-bodies-cleanup-v2 · cellule 1330,443,444,444 |
| moon-aruun-vel | Lune Vel | Lune | Système Aruun | Horizon d’Aruun | Consultation orbitale | giant-aruun-nacre | — | — | planetary-bodies-cleanup-v2 · cellule 887,443,443,444 |
| station-aruun-tidewatch | Vigie des Marées | Station | Système Aruun | Horizon d’Aruun | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| planet-velsith-iv | Velsith-IV | Planète | Système Velsith | Horizon d’Aruun | Reconnaissance locale | — | fungal | Terrasses de la Vapeur Basse | planetary-new-worlds-c-v1 · cellule 0,0,627,627 |
| planet-velsith-rim | Velsith-Rim | Planète | Système Velsith | Horizon d’Aruun | Reconnaissance locale | — | basalt | Rift des Ponts Froids | planetary-new-worlds-c-v1 · cellule 627,0,627,627 |
| moon-velsith-lacuna | Lacune de Velsith | Lune | Système Velsith | Horizon d’Aruun | Consultation orbitale | planet-velsith-iv | — | — | Symbole moon · aucun portrait dédié |
| station-velsith-lens | Relais de la Lentille | Station | Système Velsith | Horizon d’Aruun | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| planet-thren-ii | Thren-II | Planète | Système Thren | Horizon d’Aruun | Reconnaissance locale | — | savanna | Mares des Dalles Noires | planetary-new-worlds-c-v1 · cellule 0,627,627,627 |
| planet-thren-vaal | Thren-Vaal | Planète | Système Thren | Horizon d’Aruun | Reconnaissance locale | — | ruins | Terrasses des Usages Perdus | planetary-new-worlds-c-v1 · cellule 627,627,627,627 |
| moon-thren-palisade | Palissade de Thren | Lune | Système Thren | Horizon d’Aruun | Consultation orbitale | planet-thren-ii | — | — | Symbole moon · aucun portrait dédié |
| station-thren-repeater | Relais de Thren | Station | Système Thren | Horizon d’Aruun | Consultation orbitale | — | — | — | Symbole station · aucun portrait dédié |
| anomaly-thren-resonance | Résonance de Thren | Anomalie | Système Thren | Horizon d’Aruun | Consultation orbitale | — | — | — | Symbole anomaly · aucun portrait dédié |

## Répartition par terrain

| Terrain | Destinations | Approches |
|---|---:|---:|
| basalt | 3 | 6 |
| canopy | 2 | 4 |
| dunes | 3 | 6 |
| fungal | 5 | 10 |
| ice-shelf | 3 | 6 |
| industrial | 3 | 6 |
| karst | 2 | 4 |
| marsh | 3 | 6 |
| ruins | 3 | 6 |
| savanna | 6 | 12 |
| storm | 4 | 8 |
| tidal | 3 | 6 |

## Reproduction

Depuis la racine du dépôt :

```sh
node docs/campagne/planetes-vivantes-20261210/export-catalogue-v1.mjs
```

Le générateur refuse un registre incohérent avant de produire le Markdown et [catalogue-planetaire-v1.json](catalogue-planetaire-v1.json). Les empreintes SHA-256 des six modules du catalogue et du rapport natif sont enregistrées dans le JSON, avec la comparaison des sources du moteur et du test. Le générateur ne lance aucun test et ne modifie pas les preuves.
