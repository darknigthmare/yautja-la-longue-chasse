# SPEE V12 — Audit historique NMS 1.x–4.x

Source : https://www.nomanssky.com/release-log/ consultée le 24/12/2026. Résumés de familles et quelques patches fonctionnels, pas notes intégrales. Les adaptations sont des propositions originales. Toutes les lignes sont NON AUDITÉES côté code; le lancement 1.0 nécessite une source distincte. Les reprises saisonnières sont à indexer dans le registre des expéditions, non comptées ici.

| Version/famille | Mécanique résumée | Adaptation et contrôle SPEE |
|---|---|---|
| 4.70 Adrift | Univers alternatif solitaire | Campagne isolée, absence de trafic |
| 4.6 Orbital | Assemblage naval, stations, guildes | Pièces récupérées et interventions de flotte |
| 4.5 Omega | Expéditions, cargos pirates | Acquisition et transfert de récompenses |
| 4.4 Echoes | Société robotique, rites, combat naval | Synthétiques originaux, objectifs de sous-systèmes |
| 4.30 Singularity | Construction robotique | Compagnon synthétique et enquête |
| 4.25 Mac | Metal et compatibilité | Matrice navigateurs et GPU, pas port natif imposé |
| 4.2 Interceptor | Mondes corrompus et récupération | Anomalies et acquisition de coques |
| 4.1 Fractal | Catalogue, gyroscope, VR | Codex, accessibilité et VR optionnelle |
| 4.0 Waypoint | Modes et inventaire | Profils de difficulté et migration |
| 3.94 Endurance | Bases navales et passerelles | Clan Ship habitable et flotte |
| 3.90 Leviathan | Boucle temporelle | Expédition isolée et mémoire |
| 3.85 Outlaws | Escadrilles et systèmes hors-la-loi | Bad Blood, recrutement et trafic |
| 3.8 Sentinel | Compagnons robotiques | Drones et IA de combat fictif |
| 3.70 Emergence | Chasse de vers géants | Colosses et enquête |
| 3.64 Cartographers | Réparation sur une planète | Départ bloqué et réparation solvable |
| 3.6 Frontiers | Colonies administrables | Gouvernance et construction |
| 3.5 Prisms | Reflets, éclairage, fourrure | Rendu et matériaux |
| 3.40 Beachhead | Expédition et récompense de flotte | Récompense originale, pas import Mass Effect |
| 3.3 Expeditions | Mode à jalons | Campagnes isolées et récompenses |
| 3.2 Companions | Adoption et génétique | Compagnons et œufs originaux |
| 3.10 Next Generation | Densité et performance | Budgets matériels |
| 3.05 Halloween | Épaves et décoration | Événements et récupération |
| 3.0 Origins | Diversité des mondes | PCG et climat |
| 2.6 Desolation | Épaves procédurales | Exploration intérieure |
| 2.5 Crossplay | Jeu multiplateforme | Compatibilité réseau |
| 2.4 Exo Mech | Marcheur pilotable | Power Loader et mechas originaux |
| 2.3 Living Ship | Vaisseaux biologiques | Coques organiques originales |
| 2.24 ByteBeat | Création audio | Séquenceur original optionnel |
| 2.2 Synthesis | Améliorations générales | Notes détaillées à lire |
| 2.15 Beyond | Missions périodiques et bases mises en avant | Rotation et partage |
| 2.12 Beyond | Recherche communautaire | Objectifs collectifs |
| 2.0 Beyond | VR, réseau, arbres technologiques | Coopération et progression |
| 1.75 Visions | Archéologie et diversité | Fossiles et récupération |
| 1.7 Abyss | Exploration aquatique | Abysses et faune |
| 1.63 NEXT | Nouveau véhicule | Catalogue et pilotage |
| 1.60 NEXT | Morphologie et comportements | Customisation et IA |
| 1.5 NEXT | Multijoueur et flottes | Construction et coopération |
| 1.38 Atlas Rises | Sauvegarde | Migration et reprise |
| 1.3 Atlas Rises | Portails, économie, missions | Navigation et contrats |
| 1.2 Path Finder | Véhicules, partage, mort permanente | Modes isolés et garage |
| 1.1 Foundation | Construction | Bases persistantes |
| 1.0 lancement | Référence initiale à documenter séparément | Boucle exploration, collecte, voyage |

## Contrôle technique parallèle
Prioriser sauvegarde 1.38/4.0, réseau 1.5/2.0/2.5, autorité des flottes et colonies 3.6/3.94/4.6, missions et récompenses 3.3/4.5. Pour chaque ligne relever SHA, chemin, symbole, test, PR et fiche existante. Les PR #455/#462/#466/#473/#474/#480/#484 sont pistes, pas preuves de conformité. Vérifier particulièrement séquenceur audio, portails, marcheurs, modes isolés, gyroscope/VR et interventions de flotte. Ne pas imposer de port natif ni importer les licences croisées. Ne pas additionner ces lignes aux 1448 fiches.
