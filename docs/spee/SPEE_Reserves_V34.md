# SPEE V3.4 — Réserves existantes

Statut : spécification, pas implémentation. Révisions consultées : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
Source : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/systems/planetaryDestinationsV1.ts
Le commentaire distingue 44 identités historiques, 40 profils de reconnaissance et des reconstructions ; ne pas additionner ces ensembles. Tous sont originaux du projet. Les catégories natives campaign-hunt, survey-expedition, orbital-only sont impératives.

## Missions natives
| bodyId | missionId | Adaptation proposée |
|---|---|---|
| planet-oseris-iv | jungle-vey | Canopée, parcours vertical |
| planet-nivalis-k | ice-cryostalker | Glace, visibilité, traces |
| planet-cinder-12 | volcano-bad-blood | Basalte, chaleur, abris |
| planet-naraka-delta | swamp-hydra | Eau, racines, marées |
| planet-serekh-9 | desert-sandmaw | Dunes, relief, traces |
| planet-pelagos-m | ocean-leviathan | Surface et plongée |
| planet-mycora-v | fungal-hivemind | Spores, réseaux fongiques |
| planet-acheron-sigma | ruins-ancient-guardian | Ruines, volumes et accès |

## Reconnaissance : exemples effectivement lus
| ID | Région | Repère | Routes basse / haute |
|---|---|---|---|
| planet-oseris-ii | Steppes des Grandes Fougères | Gué des fougères géantes | Berge des fougères / Crête de la migration |
| planet-nivalis-c | Moraine des Mousses Carmin | Station météo de la toundra | Dépression saline / Crête de la moraine |
| planet-ferrum-6 | Carrière de la Limaille | Broyeur hors service | Fond du ravin ferrique / Rampe de la carrière |
| planet-naraka-theta | Mangrove des Chants Bas | Arche de la forêt noire | Chenal des chants / Chaussée des racines |
| planet-serekh-prime | Mesas des Herbes Minérales | Mesa des pistes croisées | Plaine des herbes / Épaulement des mesas |
| planet-thalassa-8 | Falaises des Courants Longs | Fissure des courants | Estran des coquilles / Corniche du courant |
| planet-mycora-nox | Ravin de l’Arbre Creux | Souche aux mycéliums lumineux | Fond du ravin noir / Pont des racines tressées |
| planet-acheron-tau | Cour des Strates Muettes | Mur des trois occupations | Cour basse / Voie des terrasses |

Importer les huit champs surface (terrain, region, landing, landmark, evidence, ecology, lowRoute, highRoute) sans écraser les valeurs. Les indices ne révèlent pas la position cachée des proies. Une reconnaissance ne crée ni boss ni récompense de chasse par défaut. Les habitants civils ne deviennent pas des cibles. Les géantes gazeuses, stations et anomalies ne reçoivent pas arbitrairement de terrain solide. Respecter accessReason et missionId nullable.

## Architecture proposée
Adaptateur en lecture seule du registre natif ; index par bodyId, contrôle des références systemId et missionId ; manifest de génération versionné, hash des sources et seed stable. Les paramètres physiques inconnus restent inconnus jusqu'à validation. Les zones de mission utilisent les identifiants natifs et des ancres locales ENU ; le terrain global ne remplace pas la carte de mission. Les routes haute et basse sont vérifiées avec chaque morphologie autorisée. Les assets 2D existants restent utilisables dans leur mode ; produire des meshes 3D seulement après inventaire et références. Les données Base sont liées par identifiant explicite et provenance, pas par similitude de nom. La réserve de Predators reste une destination licenciée distincte des mondes originaux.

## Boucle jouable
Contrat existant → briefing et prérequis natifs → sélection du mode de déploiement autorisé → streaming du site → atterrissage → indices → objectif natif → extraction → transaction idempotente → retour au clan. Une interruption conserve le dernier état validé ; aucun second crédit après reprise. Le mode reconnaissance enregistre uniquement les observations autorisées. Les compagnons, montures, équipements et pertes suivent les règles natives ; ne pas créer un inventaire concurrent.

## Critères d'acceptation (à exécuter)
- RSV-01 : inventaire exhaustif et comparaison des IDs aux deux dépôts et Excel.
- RSV-02 : aucun ID historique supprimé ou dupliqué.
- RSV-03 : les huit missions gardent leur association native.
- RSV-04 : chaque profil de reconnaissance conserve ses huit champs.
- RSV-05 : accès orbital-only sans atterrissage arbitraire.
- RSV-06 : deux routes praticables si le profil les prévoit, collisions testées.
- RSV-07 : indices accessibles sans omniscience.
- RSV-08 : distinction canon/original et provenance des assets.
- RSV-09 : déploiement et extraction sans perte de progression.
- RSV-10 : sauvegarde/reprise sans récompense dupliquée.
- RSV-11 : météo, faune et relief déterministes pour même version et seed.
- RSV-12 : budgets streaming et FPS mesurés sur desktop et profil réduit.
- RSV-13 : comparaison visuelle multi-vues et régression 2D.

Prototype proposé après The Isles : Oseris-IV (mission), Oseris-II (reconnaissance), puis Nivalis-K et Pelagos-M pour éprouver les milieux extrêmes. Aucun test runtime exécuté. Les profils restants, les fichiers de missions, les assets, le catalogue Base détaillé et Excel restent à inspecter. Aucun nouveau boss n'est déclaré existant sur la seule base d'un ID.
