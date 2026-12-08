# SPACE-04 — Chasses spatiales et easter eggs des films

**État : code, interface et tests ajoutés à la PR #269 ; non fusionné, pas encore validé par recette navigateur.**

## Règles d’intégration

Les chasses spatiales utilisent les terrains et espèces déjà présents dans le jeu, ses contrôles et son moteur HuntCanvas. Un départ exige une vraie coque acquise V89/V161, le système réellement visité, un relevé orbital ou trois gestes de reconnaissance de station, puis une approche à portée de la position réelle du corps stellaire.

Les missions cinématographiques sont des **simulations biomask**, et non un voyage clandestin vers une autre époque. Elles ne ressuscitent aucun personnage, ne tuent pas deux fois des victimes célèbres, n’ajoutent aucune nouvelle orbite fictive et ne font pas croire que les créatures originales du jeu sont des modèles 1:1 de celles des films.

Les scores et résultats du moteur sont consignés dans un journal spatial séparé, sans transférer automatiquement honneur, argent, équipement, recrues ou trophées physiques à la campagne. Une nouvelle attribution de récompense nécessiterait un raccordement explicite et transactionnel au système propriétaire.

## 19 terrains enregistrés

| Catégorie | Nombre | Terrains |
| --- | ---: | --- |
| Planètes | 8 | Oseris-IV (traqueur d’ambre), Nivalis-K (Cryostalker), Cinder-12 (Hell-Hound), Naraka-Delta (hydre), Serekh-9 (Sandmaw), Pelagos-M (léviathan), Mycora-V (ruche fongique), Acheron-Sigma (gardien ancien) |
| Stations | 3 | Sanctuaire de Harde (prédateurs échappés), chantier Vardos (automates), Relais du Pèlerin (parasites et sécurité) |
| Épaves | 3 | Épave des Veilleurs près de Kite, transport aux spores de Mycora, coque profanée près de Pyre |
| Échos de films (simulations) | 5 | Os de Genna (analogue au Bone Bison de Badlands), Kalisk juvénile de Nivalis (pas l’adulte de Genna ni Bud), ruche Xénomorphe de temple inspirée d’AVP 2004 (pas Grid ou la Reine), contre-chasse thermique inspirée de Predator 2 situé en 1997 (pas les victimes réelles), meute Hell-Hound originale en hommage à Predators 2010 |

Tous les terrains sont issus du registre SPACE_HUNT_SITES_V4, avec des IDs de corps présents dans galaxyRegistry.ts et des proies déjà inscrites dans ecologyV8.ts. Les V8 ecology sheet PNG nécessaires sont présents dans public/game/sprites/v8/ecology, dont kalisk-juvenile, temple-xeno, hell-hound-stalker, boneback-carrier et owlf-counterhunter. La présence d’un sprite n’en garantit pas la fidélité exacte au film : ce point reste soumis à un audit artistique.

### Sources de continuité pour les easter eggs

- Predator: Badlands (2025) : Genna, Kalisk, Bud et Bone Bison. Le Kalisk adulte est un individu célèbre avec régénération, non une simple prise à cloner dans le système fictif Kaail. https://www.avpcentral.com/kalisk-giant-badlands-creature
- Predator 2 (1990, histoire en 1997) : contre-chasse O.W.L.F, abattoir et trophées, sans recréation de Harrigan ni de King Willie. https://catalog.afi.com/Film/58654-PREDATOR-2
- Alien vs. Predator (2004) : rite antarctique, drones et Reine, morts du film conservées. https://www.avpcentral.com/alien-vs-predator-2004
- Predators (2010) : évocation des chiens de chasse par une espèce originale Hell-Hound du bestiaire Cinder-12, non par des individus historiques.

## Boucle de jeu réellement câblée

1. Trouver un site dans le nouvel onglet Sites de chasse de l’atlas interstellaire et ouvrir le bon système. Les nœuds orbitaux indiquent le nombre de contrats ancrés à chaque monde ou station.
2. Réaliser le scan du corps d’ancrage (planète et épave) ou terminer le protocole de reconnaissance de station (station et biomask mémoire).
3. Piloter le vaisseau jusqu’au corps ; le serveur de règles de jeu vérifie la portée normalisée, la véritable coque, l’absence de trajet et la présence dans le système.
4. Préparer la chasse : un runID et une instance de terrain sont consignés dans spaceHuntsV4, champ optionnel du carnet SpaceRoutesV159. Une route interstellaire ne peut plus être engagée pendant la chasse active.
5. Jouer dans HuntCanvas en plein écran : proies V8, modules de géométrie originaux isolés, escouades de proies, objectifs, boss et extraction ; le moteur existant gère les contrôles et le combat.
6. Débriefing sauvegardé : si l’écriture est refusée, le rapport reste affiché pour être consigné à nouveau. Aucun butin ou mort canonique n’est dupliqué. Le carnet conserve un historique borné.
7. Reprise d’une session interrompue : le briefing de la chasse active se reconstruit avec son ID et son terrain. La reprise du combat se fait au début de l’instance, pas à une image prétendument checkpointée du combat.

## Fichiers V4

- app/game/systems/spaceHuntSitesV4.ts : 19 sites, sources, créatures et vérification des ancrages.
- app/game/systems/spaceHuntPlayableV4.ts : factory HuntCanvas + niveaux et rosters originaux avec validation du niveau.
- app/game/systems/spaceHuntCampaignV4.ts : actions début/annulation/fin, contrôle de portée et sauvegarde des rapports.
- app/game/systems/spaceRoutesV159.ts : propriétaire unique du carnet spatial et des conditions de coque/voyage.
- app/game/SpaceHuntBoardV4.tsx et son CSS : filtres, cartes de missions, débloquages, approche et départ.
- app/game/SpaceHuntHandoffV4.tsx : véritable écran de chasse 2D et débriefing.
- app/game/GalaxyMapPanel.tsx, InterstellarAtlasV2.tsx et GameClient.tsx : intégration directe à la carte, à l’atlas et à l’état de campagne.
- tests/space-hunts-v4.test.mjs : audit des 19 sites, validation des niveaux, enregistrement/réception, restrictions, replay et easter eggs.

## Manquants au-delà de cette tranche

| ID | Travail | Acceptation |
| --- | --- | --- |
| SPACE-24 | Vraie planète Genna, Kalisk adulte, Bone Bison et autres espèces de Badlands ; relief, régénération, comportements et art 1:1 | Planète source/carte/époque validées, personnage du film non dupliqué, combats et sprites distincts |
| SPACE-25 | Vrais Aliens/Xénomorphes, chasse dans une pyramide et divers vaisseaux et stations AVP/AVPR | 2D 1:1, facehuggers, ruche, acide, Queen et interactions Yautja vérifiables en jeu |
| SPACE-26 | Navires humains USCM/W-Y, équipes, station, marines et abordages complets | Époque compatible, navires et intérieurs distincts, IA, ambiance et résultat enregistré |
| SPACE-27 | Stations réellement accostables avec salles, gardiens, PNJ, missions, réparations, marché et hangars | Vrai droit d’accès, aucune capture de coque ou recrutement automatique |
| SPACE-28 | Missions longues reliées au monde spatial, aux quêtes de loyauté et à ClanWars | Progression par étapes, retour, échec et héritage sans conflit entre sauvegardes |
| SPACE-29 | Réserves spatialisées, descentes, chasse en équipage, boss géants, sauvegarde locale | Les dix réserves existantes restent intactes et chaque départ possède une route autorisée |
| SPACE-30 | Sprites et VFX/SFX multi-vues modulaires 1:1 pour les proies et décors encore non représentés | Références film datées, comparatifs de fidélité et audit de perspective/échelle |
| SPACE-31 | Économie et trophées de chasse interstellaire : ressources, transport, récompenses et état du vaisseau | Seulement via les propriétaires de sauvegarde existants, sans exploit de double récompense |

## Vérifications avant fusion

Exécuter les tests ciblés : node --experimental-strip-types --test --test-concurrency=1 tests/space-hunts-v4.test.mjs tests/space-routes-v159.test.mjs tests/space-stations-recon-v3.test.mjs tests/space-traffic-patrol-v3.test.mjs. Puis npm run typecheck, npm run lint et le build complet. Recette obligatoire sur navigateur et manette : scanner, approcher, lancer, vaincre, extraire, enregistrer, recharger, vérifier les refus. Tester une simulation AVP, Genna et Predator 2 pour confirmer l’absence de conséquences historiques.

**État QA** : fichiers et tests committés et relus via GitHub. Les tests, la compilation et la recette visuelle de ce lot ne sont pas déclarés verts avant exécution. Le quota Vercel peut encore bloquer le build. Aucun nouveau sprite 1:1 de film ni conquête de planète n’est revendiqué.