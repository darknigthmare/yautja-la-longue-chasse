# SPACE-03 — La Longue Chasse : patrouilles mobiles, reconnaissance et relais orbitaux

**État : code et tests sur la branche de PR #269 ; non fusionné, non déployé.** Suite de SPACE-01 et SPACE-02, en conservant les propriétaires de sauvegardes et les règles de chasse Yautja. Inspiration : lisibilité de l'exploration de Mass Effect 2/3, **pas** son interface, ses règles de ressources ou ses vaisseaux.

## 1. Lot réellement développé

| Domaine | Changement en code | Périmètre exact |
| --- | --- | --- |
| Patrouilles interstellaires | Système pur spaceTrafficPatrolV3 : profils V2 existants, trajectoires calculées à chaque fenêtre de veille (phase stable par contact), coordonnées/heading, déplacements visuellement interpolés, position reproduite à l'identique après rechargement | Une fenêtre de veille est une action explicite et sauvegardée ; pas encore une IA de flotte libre simulée en continu |
| Reconnaissance NPC | Étapes : identifier le contact à portée, contacter par canal (réponses distinctes par faction), suivre sur **trois fenêtres différentes** ; journal avec ID, hail, tick, 0–3 relèvements | Pas de butin, de recrutement, de propriété ni de combat inventé ; refus sur duplicat, hors-portée, système distant, vaisseau amarré ou non possédé |
| Chronologie | Contact généré à partir du système + sauvegarde + période effectivement confirmée. Hors période inconnue, pas de civil, USCM ou Engineer. Suivis distincts pour année connue/null | Années humaines/Engineer = bornes prudentes de game design, non la preuve qu'un personnage/une coque fut canonique dans ce système |
| Sauvegarde V159 | Champ additif trafficWatchV3 dans le propriétaire existant du voyage ; parsing strict, 24 comptes rendus de systèmes/époques maximum, 1 024 fenêtres par compte, refus des IDs forgés | Pas de nouveau localStorage concurrent ni de blocage destructif des parties V159 anciennes |
| Relevés multi-systèmes | ORBITAL_SIGNALS_V175 conserve **ses quatre signaux originaux et leurs gestes exacts** ; 10 relevés originaux ajoutés sur les autres systèmes depuis des corps du galaxyRegistry | Total 14 signaux pour 12 systèmes, trois gestes chacun ; pas d'objets de film ni de loot attribués à ces sondages créés pour le jeu |
| Stations | Six stations existantes disposent d'un parcours externe à trois repères de vol (scan, alignement, archive), ancré à leur vraie position stellaire, sauvegardé par station/coque | Interactions de **reconnaissance extérieure**, pas un accès fictif à un intérieur ni une autorisation d'accostage |
| Époque des stations | Watcher et cité orbitale Acheron, considérées comme archives humaines, exigent une époque future confirmée avant une opération active | Les fiches archivistiques restent visibles mais le bouton d'intervention est désactivé si la période n'est pas compatible |
| ClanWars 30 planètes | Chaque fiche ouvre désormais son **ID réel** via la prop native initialPlanetId du composant ClanWarPanelV85. Retour dans le moteur et ses sessions existantes | Le lien ne fabrique pas une orbite ni un système galactique ; un front reste un front stratégique jusqu'à cartographie astronomique authored |
| Ergonomie | Distance de contact V3 contrôlée dans le moteur pur et reprise dans l'UI ; boutons Identifier, Contacter, Filature, Avancer la veille, Reconnaissance de station ; manette/clavier de vol conservés | Des mesures en vrai navigateur restent indispensables pour valider la couverture mobile/manette |

### Architecture

- app/game/systems/spaceTrafficPatrolV3.ts — calculs purs, coordonnées NPC, signalement/filature et validation stricte.
- app/game/systems/spaceStationOpsV3.ts — six stations du vrai registre, positions et protocole en trois étapes, verrou d'époque humaine.
- app/game/systems/orbitalSignalsV175.ts — 10 rapports originaux sur 10 systèmes jusque-là non couverts, conservation intégrale des quatre originaux.
- app/game/systems/spaceRoutesV159.ts — actions traffic-watch/identify/hail/shadow et station-scan/align/archive ; droits de coque, présence physique dans le système et sauvegarde ; champs optionnels trafficWatchV3 et stationReconV3.
- app/game/GalaxyMapPanel.tsx et GalaxyStrategicV1.module.css — HUD qui appelle la véritable autorité V159, approche automatique vers des cibles mobiles et mouvements CSS réduits si préféré.
- app/game/GameClient.tsx — contexte de date Warp validée et sélection directe du monde ClanWars depuis l'atlas ; pas de deuxième registre de guerre.
- app/game/InterstellarAtlasV2.tsx — bouton « Ouvrir ce front dans ClanWars » sur chaque planète du tableau réel.
- tests/space-traffic-patrol-v3.test.mjs, tests/space-stations-recon-v3.test.mjs, tests/orbital-signals-v175.test.mjs et tests/interstellar-atlas-v2.test.mjs — nouveaux et adaptés.

## 2. Contrats gameplay importants

### A. Patrouilles

1. Un profil de patrouille est défini par un ID du catalogue Yautja ou un capteur temporaire. Les coordonnées restent **dans le même système**, mais varient après chaque ordre de surveillance. Après sauvegarde, une reprise reconstruit la même position.
2. « Identifier » n'est possible qu'à portée de la vraie coque. « Contacter » exige un relevé préalable et ne vaut jamais permission de clan ou de dock. « Suivre » exige trois tours **distincts**, chacun depuis la nouvelle position.
3. Le circuit ne paye rien et ne crée pas de contrat invisible. Le véritable abordage continue de passer par V1/V159 et le vrai moteur de chasse. Une signature de coque suspecte n'est pas un mandat Enforcer ni un verdict Bad Blood.
4. Si le carnet appartient à une version future, qu'il contient une coque inconnue, des rapports dupliqués ou une station inexistante, l'écriture est refusée : pas de « reset » silencieux pour pouvoir enregistrer une récompense.

### B. Stations

1. Rejoindre la position de la station en **carte de système**, scanner le premier repère, voler au second et aligner la fréquence, puis voler au troisième pour archiver le rapport.
2. Les étapes sont définies à partir de la **position réelle du corps** du galaxyRegistry, non de positions « décoratives » inventées sur la carte générale. La cohérence de la distance dépend de l'aspect de l'écran comme les signaux V175.
3. Le Relais du Pèlerin reste neutre, le Sanctuaire de Harde est protégé par des règles de clan, Vardos reste disputé et les stations abandonnées ne prétendent pas abriter des soldats vivants. Le Pulsar n'octroie aucune route non écrite.
4. Aucun retour de station ne vend un vaisseau, ne téléporte vers une mission, ne prélève un tribut, ne donne une arme ou n'expose une ressource sans son véritable propriétaire transactionnel.

### C. Chronologie

Rappels utiles pour le **cadrage** (les sources citées ne prouvent pas la présence d'une flotte fictive dans l'univers du jeu) :
- Prometheus : **2093** et Alien: Covenant : **2104** — [chronologie franchise révisée au 16 novembre 2026](https://www.avpcentral.com/alien-timeline-movie-order) ; [FAQ Prometheus](https://www.imdb.com/title/tt1446714/faq).
- Alien : **2122** ; Aliens : **2179** (USS Sulaco, force coloniale marine) — même chronologie.
- Tantalus : **2204** est une *branche spécifique du Warp de La Longue Chasse* ; hors de cette branche, aucun raccourci ne change l'époque de la galaxie.
- La fenêtre d'existence technique 2090–2385 pour une archive humaine et 2170–2204 pour un contact USCM est un **choix de jeu provisoire**, pas une preuve de canonicité. Il faut une scène et un lieu sourcés avant un vrai abordage.

## 3. Ce qui reste **non livré** et doit être fait après ce lot

| ID | Travail | Acceptation observable |
| --- | --- | --- |
| SPACE-14 | Vraie IA de patrouille autonome (trajectoires continues, évitement des astres, poursuite, détection, arrêt et reprise) avec journal d'identité sans duplication | Même position après rechargement, pas de téléportation en changeant d'onglet, framerate stable |
| SPACE-15 | Abordages humains/USCM : au moins un vaisseau original de classe sourcée, niveaux complets et équipage marine 1:1, navettes/dropships, animes/VFX/SFX | Entrée-sortie, combat réel, honneur, blessures et sauvegarde, période 2179/2204 validée |
| SPACE-16 | Clan Ship avec passages autorisés et intérieur 2,5D, marchands, chantiers, recrues et missions de loyauté | Le clan, les droits collectifs et les reçus déterminent l'accès |
| SPACE-17 | Stations visitables (neutres/Yautja/humaines selon période), modules intérieurs, salles multi-étages, réparations, couloirs et interactions économiques | Jeu de station instancié, retour à la même position et journal durable |
| SPACE-18 | 30 mondes de ClanWars placés dans un **réseau astronomique authored** et reliés à des routes validées ; conflits et blocus intersystèmes | Aucun front placé aléatoirement sans référence ou décision explicite de création originale |
| SPACE-19 | Réserves spatialisées avec descente, carte, chasse et extraction ; missions multi-étapes, boss, VFX et props | Les modes de réserve actuels ne sont pas écrasés par la consultation spatiale |
| SPACE-20 | Rencontre Engineer scénarisée, extrêmement rare, avec preuves de continuité, biomasse/technologie dangereuses et réactions Yautja adaptées | Pas d'Engineer identifié sans source, aucune récompense gratuite, branche de quête cohérente |
| SPACE-21 | Économie navale : carburant/énergie, dommages persistants de coque, modules de scan, équipage, ravitaillement et cargo | Un seul registre de possession et de paiement, reçu durable, tests d'échec/annulation |
| SPACE-22 | Art visuel 2D : masters de vaisseaux, équipages, intérieurs, stations et drones, pièces et pivots séparés, animations fréquentes, sprites 1:1 par référence | Préviews et preuves de source/échelle, validations artistiques distinctes du simple chargement |
| SPACE-23 | Performance, manette, mobile, économie de sauvegardes, gestes tactiques, UI diégétique et contrôle du zoom sur scène dense | 60 fps cible mesurée (pas revendiquée sans mesure), lecteurs d'écran, moins de 16 ms/frame cible |

## 4. Vérifications à réaliser sur checkout complet

- node --experimental-strip-types --test --test-concurrency=1 tests/space-traffic-patrol-v3.test.mjs tests/space-stations-recon-v3.test.mjs tests/orbital-signals-v175.test.mjs tests/space-routes-v159.test.mjs
- node --experimental-strip-types --test tests/interstellar-atlas-v2.test.mjs tests/galaxy-survey-v1.test.mjs
- npm run typecheck
- npm run lint
- Recette navigateur 390×844, 1440×900, manette, clavier, retour d'arrière-plan, interruption d'action, sauvegarde puis rechargement avant et après un relèvement.

**Statut QA :** fichiers ajoutés/édités et relus via GitHub. À ce stade, aucun résultat de typecheck, test Node, navigateur ou conformité 1:1 de ce lot n'est déclaré vert sans son exécution. Le build-rate-limit de Vercel est un blocage de déploiement, et non une preuve d'erreur TypeScript.

## 5. Provenance des coques ambiantes — règle de continuité

Les patrouilles NPC de la carte utilisent uniquement les **adaptations explicitement originales** du projet (`project-original-avpr-scout-ship`, `project-original-wolf-ship`, `project-original-feral-spaceship`, `project-original-fugitive-spaceship`, `project-original-avp-predator-mothership`, `project-original-upgrade-spaceship`). Elles réemploient leurs anciens masters V13 et ne représentent **pas** Wolf, Prince, Dek ou un vaisseau individuel de film réellement revenu dans une autre époque. Le catalogue complet des coques historiques reste consultable dans l'onglet « Flottes Yautja » mais n'alimente pas automatiquement le générateur de trafic. Test de continuité dans `tests/interstellar-atlas-v2.test.mjs`.

## 6. Chantiers jouables SPACE-04 à SPACE-14 — liens de bible

Cette partie de la bible réunit les développements réalisés après le registre V3 et distingue **fonctionnalités codées**, **artefacts originaux** et **fidélité film 1:1 encore non validée**.

- [SPACE-04 — 41 chasses spatiales, archives biomask et proies V8](carte-spatiale-chasses-v4.md) : contrats sur planètes/stations/épaves, véritables sites et simulations de crânes, sauvegarde d'expédition, zéro propriété inventée.
- [SPACE-05 — origine des crânes Yautja et ponts d'abordage](trophees-origine-cranes-et-abordages-v5.md) : 23 crânes sourcés, 92 médias préexistants réconciliés, 19 analogues originaux jouables, structures de pont, sas et échelles.
- [SPACE-06 — proies, équipements, stations, coques et économie](space-06-proies-vaisseaux-stations.md) : rigs organiques originaux, équipages V8, six stations accostables, achats exacts selon armurerie, dégâts de vide et levage.
- [SPACE-07 — marche libre 2,5D dans les stations](space-07-stations-marche-et-missions.md) : salles reliées, portes physiques, parcours assisté, 12 services à usage unique.
- [SPACE-08 — cabines d'ascenseur, pression et PNJ](space-08-ascenseurs-pression-equipages.md) : vrais planchers mobiles, pression calculée entre compartiments, 11 résidents originaux avec rondes et dialogue.
- [SPACE-09 — surcharge du réacteur et fuite](space-09-sabotage-evasion-vaisseaux.md) : fuite jouable depuis les machines jusqu'à la navette, minuteur, gardes, sas et cinématique originale d'explosion.
- [SPACE-10 — deux fins physiques, pression d'évacuation et équipages de poursuite](space-10-retour-abordage-pression-equipages.md) : **retour obligatoire même sans sabotage**, accroupissement, perte du retour sans explosion, restauration de pression, doctrines marines/synth/Bad Blood, journal V159 et sprite top-view du **vrai vaisseau personnel acquis** dans la cinématique de départ.
- [SPACE-11 — ascenseurs V8 obligatoires pendant le retour multi-ponts](space-11-extraction-multi-ponts.md) : vraie zone finale de réacteur/passerelle, deux trajets verticaux sur les nouvelles coques, contrôle de position, cabine avec arrêt et durée, chrono ajusté, visuels accessibles et tests CI.
- [SPACE-12 — continuité physique combat–évacuation](space-12-continuite-combat-evacuation.md) : sas réellement ouverts, conduites colmatées, santé et endurance restantes transmis de HuntCanvas à la scène d'évacuation, avec tests anti-fraude, re-verrouillage d'urgence et compatibilité des anciens rapports.
- [SPACE-13 — radar opérationnel et échelles de coques](space-13-radar-orbital-et-echelles.md) : pistes physiques et archives distinctes, six ports réellement accostables, réserve Kaail, zones armées et signaux V175 sourcés ; filtre et autopilote sans accès automatique ; tailles adaptatives pour petites capsules et grandes coques de clan selon le registre, le zoom et l'écran.
- [SPACE-14 — filature interstellaire et interception](space-14-interception-flottes-et-patrouilles.md) : analyse déterministe des trois relevés de veille V3, point de rendez-vous au prochain tick, cap, risques par faction, retour du pilotage réel et marqueur fantôme ; aucune capture ou rencontre militaire créée depuis la carte.
- [SPACE-13 — cloisons étanches et ligne de vue des équipages](space-13-cloisons-et-ligne-de-vue.md) : les sas réellement fermés empêchent les gardes de voir ou de tirer à travers, les détecteurs et attaques respectent leur portée et l’état des portes, tests de refus des fausses ouvertures.
- [SPACE-14 — camouflage optique à la navette](space-14-camouflage-optique-evacuation.md) : bouton F / manette / tactile, cellule énergétique bornée, recharge et perturbation de sprint, capteurs propres aux doctrines de garde, tests de furtivité et garde-fou contre les murs étanches.

**Ne pas présenter l'ensemble comme un jeu final validé :** les scripts ciblés ont été écrits, mais aucune exécution verte du build et des tests n'est attestée depuis cette session. Les véritables corps UHD inconnus et intérieurs historiques 1:1 restent à créer, contrôler et intégrer. Vercel était limité par son quota de builds et la PR demeure non fusionnée.
