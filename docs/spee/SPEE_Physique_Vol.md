# SPEE V0.3 — Physique, pilotage et transitions
Statut : conception uniquement, 17 décembre 2026.

## Référentiel dynamique obligatoire
Avant chaque passe, consulter les deux dépôts, relever les SHA de main et des branches pertinentes, examiner les PR et comparer les changements depuis le dernier checkpoint. Ne pas traiter une date de README comme une version runtime. Rechercher aussi The Isles, The Isle, Earth, Terre, planet, galaxy, preserve, ship, atmosphere. Si la recherche indexée échoue, parcourir l'arbre Git et les manifestes. Enregistrer les fichiers lus, leur révision, les impacts, les conflits et les questions ouvertes. Ne pas fusionner automatiquement les travaux parallèles.

### Checkpoint observé
- Yautja_Base : commit récent retourné `32018b8d4240b2ec550cffc3c40d43a3d111c01f` (17 décembre 15:25 UTC), normalisation des composants Sideshow. Les deux commits précédents concernent Alien Girl. Aucun impact direct sur le vol démontré.
- La Longue Chasse : commit récent retourné `d9d23e0ecc69d9c695de9da8afa4c85cd1298189` (16 décembre 10:47 UTC), fusion PR #350 : retour du chasseur, pistes, chenil, The Isles et suivi jouable. Le commit `b21a173addc59f01ab02246bf9c427ac5dde6082` mentionne un instantané runtime V113. Le README V99 n'est donc pas une preuve de version actuelle. Examiner le diff et les contrats de sauvegarde avant raccordement.
- Recherche indexée Earth et The Isles : aucun résultat retourné ; cela ne prouve pas leur absence. Ébauche Terre toujours à localiser. Aucun test runtime exécuté.

## 1. Référentiels et unités
Utiliser mètres, secondes, kilogrammes, radians en interne. Terre : WGS84 pour latitude/longitude/hauteur ellipsoïdale, ECEF double précision pour la position planétaire, ENU local pour physique et rendu. Distinguer altitude ellipsoïdale et altitude au-dessus du terrain. Les autres mondes disposent d'un ellipsoïde ou rayon, d'une gravité, d'une rotation et d'un profil atmosphérique propres. Les coordonnées galactiques restent distinctes des coordonnées planétaires. Origine flottante : déplacer les objets, caméras, particules, audio et colliders dans la même transaction, sans modifier les coordonnées persistantes. Tester pôles, antimeridien et changements de repère.

## 2. Modèle de vol progressif
Espace : accélération selon poussée et masse, inertie, orientation quaternion, assistance de freinage facultative. Gravité centrale g=GM/r² si modèle orbital activé. Pas d'obligation de maîtriser la mécanique orbitale : autopilote et trajectoires assistées accessibles. Atmosphère : densité par profil d'altitude, traînée proportionnelle à rho*v²*Cd*A/2, vitesse relative au vent, portance facultative selon type d'appareil. Échauffement représenté par une jauge stylisée et calibrée pour le gameplay, non une simulation d'ingénierie. Chaque appareil possède enveloppe de vol, énergie, masse, poussée, résistance et capacité d'atterrissage ; les valeurs inventées sont étiquetées adaptation gameplay.

## 3. États et transitions
STRATEGIC → APPROACH → ORBIT → ENTRY → ATMOSPHERIC → LANDING → LANDED → ON_FOOT. Branches POD, ABORT, EXTRACTION, ASCENT, DOCKING. Chaque transition : préconditions, réservation de destination, chargement, validation terrain/collision, commit atomique, annulation et restauration. Un seul propriétaire de l'entité joueur à la fois. Ne jamais dupliquer inventaire ou véhicule lors du changement de caméra. Entrée et sortie atmosphérique utilisent une hystérésis pour éviter les oscillations. La transition visuelle peut être continue même si les scènes changent sous le capot ; documenter les masquages.

## 4. Commandes et expérience
Clavier/manette : translation, lacet, tangage, roulis, accélération, freinage, stabilisation, caméra, scanner, autopilote, demande d'atterrissage, annulation. Mobile : commandes simplifiées et autopilote. Modes assisté, semi-manuel et expert. Réglages FOV, inversion axes, sensibilité, zone morte, secousses, flash, sous-titres, réduction du mal des transports. Aucun changement de mode ne réinitialise la trajectoire. Les commandes dangereuses en jeu exigent une confirmation configurable.

## 5. Déploiements
Vaisseau : vérifier pente, dégagement, état de surface, gabarit et disponibilité des collisions. Pod : sélectionner destination, confirmer équipement, charger corridor, descendre, freiner, poser, ouvrir, enregistrer l'objet persistant. Largage individuel : équipement adapté au monde et au lore, pas de survie automatique dans le vide. Vaisseau de clan : hangar et navettes ; capacité de poser le bâtiment principal selon modèle. Extraction : revenir au véhicule ou appeler un transport autorisé ; gérer compagnons, cargaison, dommages et échec. Aucun accès direct à une zone non prête.

## 6. Streaming prédictif
Précharger selon vitesse, direction, accélération et destination ; priorité aux collisions et terrain proche, puis bâtiments, végétation, PNJ, textures fines. Fenêtre de prédiction adaptative ; annuler les requêtes devenues inutiles. Cache LRU borné, budgets CPU/GPU distincts, décompression en worker, uploads GPU étalés. Si réseau lent : réduire vitesse assistée ou maintenir une orbite d'attente, afficher état de chargement, conserver contrôle et retour. Ne jamais laisser tomber le joueur à travers le terrain. Le passage à pied active la simulation locale sans recréer les entités persistantes.

## 7. Budgets initiaux à mesurer
Cibles proposées : 60 fps desktop (16,7 ms), 30 fps mobile (33,3 ms), p95 frame time suivi séparément, aucune pause >250 ms durant le parcours nominal après préchargement. Mesurer mémoire, requêtes, débit, temps de tuile prête, erreurs de collision et latence de commande. Les cibles ne sont pas des résultats. Définir profils matériel et réseau ; tester cache froid/chaud, connexion coupée, retour d'arrière-plan, changement de résolution et perte de contexte GPU. Dégrader d'abord ombres, distance, végétation et textures, jamais la cohérence des collisions.

## 8. QA et preuves
VOL-01 : orbite → sol → orbite, mêmes IDs et inventaire. VOL-02 : annulation à chaque état. VOL-03 : panne réseau et reprise. VOL-04 : passage antimeridien et pôles. VOL-05 : origine flottante sans saut visible ni dérive. VOL-06 : changement cockpit/externe/stratégique. VOL-07 : pod récupérable après sauvegarde. VOL-08 : gravité faible et monde sans atmosphère. VOL-09 : atterrissage refusé sur pente incompatible. VOL-10 : sauvegarde interrompue sans duplication. VOL-11 : compatibilité archives Guerre des clans indépendantes. VOL-12 : retour The Isles sans écraser progression ou chenil. Capturer vidéo continue et images ingame 16:9, télémétrie, commandes, commit, configuration et anomalies. Aucun de ces tests n'a encore été exécuté.

## 9. Références et décisions ouvertes
No Man's Sky : continuité perceptible ; Elite Dangerous : assistance et cockpit ; Predator/AVP : silhouettes et technologies par œuvre. Ne pas attribuer une capacité de vol à un appareil canonique sans source. Décisions réversibles : moteur 3D, modèle de vol exact, coordonnées The Isles, secteur pilote, limites de vitesse et budgets. Prochaine passe : données géographiques et contrat de tuiles.
