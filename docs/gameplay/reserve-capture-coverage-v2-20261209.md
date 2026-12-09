# Réserve — couverture des captures et provenance V2

Audit du 9 décembre 2026. Base de lecture initiale : `d7ab09c04c22a2e1a3186a1b529260147e220ff1`, puis fichiers V2 en cours de travail. Extension Amengi relue sur l’intégration `5ea6c7ac5ab75a9f8e260f8630662b085b685aa6` après fusion de PR 300 ; le raccord V2 est reporté sur cette base.

Ce document est un nouvel audit de périmètre et de contrats. Il ne remplace ni les preuves V1 ni leurs résultats datés. Une ligne de catalogue, un test de politique ou un portrait ne prouvent pas qu’une capture a été jouée. Les vérifications de transaction et les recettes des nouveaux adaptateurs doivent être attribuées à leur propre code exécuté.

## 1. Périmètre retenu

Le raccord doit couvrir chaque créature ou ennemi admissible : capture jouée, admission en stase, sélection, déploiement, puis éventuelle recapture du même individu. Le Cryostalker n’est qu’une source de ce périmètre.

L’admissibilité est vérifiée à deux niveaux : le profil natif décrit un corps et son rôle ; l’occurrence précise décrit l’individu réellement présent dans une partie, sa génération, sa mission et ses protections. Un profil de crocodile admissible n’autorise pas à enlever le crocodile nommé d’un contrat de mort. Un rôle de technicien armé ne permet pas de capturer le patient ou l’opérateur à escorter d’une mission RTS.

Les décisions suivantes sont explicites :

- Les petites faunes et animaux inoffensifs répétables sont inclus. Leurs dégâts nuls et leur fuite sont conservés. Une prise peut être obtenue par filet, sécurisation et embarquement, sans imposer de blessure.
- Les synthétiques, automates et flores offensives non uniques sont inclus. Leur corps est neutralisé puis embarqué intact en confinement. `bodyKind` et les libellés les distinguent d’une capture biologique vivante.
- Les humains non combattants, les alliés, les personnes à secourir et les identités de scénario non prouvées répétables restent fermés. Une profession ou une silhouette armée ne suffit pas à prouver l’hostilité.
- Les Amengi du présent ont leur propre nature `alien` : leurs proxies de combat techniques ne les transforment ni en humains ni en Yautja. Seuls six rôles hostiles effectivement répétés ouvrent une nouvelle rencontre hors quête ; leur statut combattant reste obligatoire.
- Les personnages uniques, les occurrences liées à une quête bloquante ou à une mort obligatoire, et les simulations restent fermés.
- Un identifiant inconnu, une source manquante ou un booléen de protection absent provoquent un refus. Un nom, une catégorie générale, un compteur historique ou une option importée ne constituent jamais une preuve d’acquisition.

La politique et les profils sont dans [reserveCaptureCatalogueV2.ts](../../app/game/systems/reserveCaptureCatalogueV2.ts). Les tables supplémentaires explicitement relues sont dans [reserveCaptureExtendedSourcesV2.ts](../../app/game/systems/reserveCaptureExtendedSourcesV2.ts), avec le helper dédié [reserveCaptureAmengiSourcesV2.ts](../../app/game/systems/reserveCaptureAmengiSourcesV2.ts). Ces tables contiennent des instantanés natifs revus ; elles n’interprètent aucune nouvelle donnée de sauvegarde comme une permission.

## 2. Inventaire du catalogue partagé

Le catalogue partagé contient **755 profils**, y compris les profils explicitement fermés, répartis entre **14 sources**. Ce total compte des définitions par source : des variantes d’une espèce utilisées par deux moteurs gardent deux références de provenance. Il ne représente ni 755 espèces distinctes, ni 755 captures effectuées. Les neuf prises Endgame admissibles ont leur propre table, sans doublon de propriété entre modules. L’extension issue de `5ea6c7ac` ajoute vingt profils Amengi aux 735 profils précédemment recensés.

La répartition exacte de la politique est la suivante :

| Politique de profil | Nombre | Condition |
| --- | ---: | --- |
| `eligible` | 522 | Une occurrence répétable, non protégée et réellement jouée reste obligatoire |
| `requires-combat-proof` | 6 | La même occurrence doit aussi fournir un témoin réel d’hostilité |
| `excluded` | 227 | Aucune nouvelle expédition de capture ne peut être ouverte pour ce profil |
| **Total** | **755** | **528 profils sélectionnables selon leurs conditions ; 227 fermés** |

Les **528 profils sélectionnables sous conditions** se répartissent par nature de corps :

| `bodyKind` | Profils |
| --- | ---: |
| `animal` | 330 |
| `flora` | 58 |
| `human` | 66 |
| `synthetic` | 19 |
| `yautja` | 49 |
| `alien` | 6 |
| **Total** | **528** |

Les **9 profils Endgame admissibles** s’ajoutent à ce périmètre et sont gérés séparément ; ils ne sont inclus ni dans les 755 profils du catalogue partagé ni dans ses 528 profils sélectionnables. Ces décomptes décrivent la couverture des définitions et leurs conditions, sans attester une capture jouée de chaque profil.

| Source stable | Profils | Identifiants / inventaire exact | Politique de profil |
| --- | ---: | --- | --- |
| `hunt-ecology-v8` | 207 | 198 V8, `earth--…` × 5 et `badlands--…` × 4 ; `RESERVE_CAPTURE_AUDITED_ECOLOGY_IDS_V2` | Éligibles, sauf six professions humaines exigeant un témoin réel d’hostilité |
| `hunt-legacy-v7` | 30 | `RESERVE_CAPTURE_AUDITED_V7_IDS_V2` et `ENEMY_V7_DEFINITIONS` | Profils de combat relus ; protection obligatoire de l’occurrence |
| `hunt-base` | 7 | `rifle-soldier`, `scout`, `heavy`, `cryostalker-runner`, `cryostalker-brute`, `razor-hound`, `bad-blood-initiate` | Profils génériques du moteur historique |
| `homeworld-life-v229` | 135 | 16 définitions initiales, 118 camps et `pillard-bad-blood` ; inventaire explicite `RESERVE_CAPTURE_AUDITED_LIFE_IDS_V2` | Les dix nommés et les attaques de houle sans corps entier sont fermés |
| `homeworld-hunt-v242` | 40 | Dix régions × `guard`, `boss`, `giant`, `world-boss` | Le rôle de profil n’annule aucune obligation de mort ou identité de quête de l’occurrence |
| `isles-fauna-v1` | 53 | Toutes les clés de `islesLivingWorldV1.species` | Faune générique incluse, y compris les seize profils à dégâts nuls |
| `isles-people-v1` | 43 | Toutes les clés de `islesLivingWorldV1.people.types` | 19 rôles armés génériques et un chien inclus ; 21 humains non combattants et deux personnages identifiés fermés |
| `isles-verdant-v1` | 10 | Six rôles humains et quatre faunes de `islesFreeHuntV1` | Quatre rôles armés et quatre faunes inclus ; archéologue et villageois fermés |
| `isles-named-v1` | 15 | Cinq légendaires, six primes, la légende et le chef de Verdant, Kost et Hale | Tous fermés ; aucune nouvelle rencontre ne clone leur identité |
| `war-unit-v6` | 30 | `W3-U01` à `W3-U30`, feuille « Unités de guerre » | Une occurrence combattante individuelle ; jamais une équipe entière ou un sujet de secours |
| `war-fauna-v239` | 1 | `understory-prey` | Nouvelle rencontre physique distincte de l’événement de traversée |
| `legacy-reserve-v66` | 160 | V66 : 8 ; V107 : 8 ; V108 : 16 ; V109 : 32 ; grandes traques : 96 | « Identité de scénario, répétabilité non établie. » Aucune affirmation arbitraire d’unicité canonique |
| `legacy-reserve-generic-v2` | 4 | `leader`, `technician`, `marksman`, `veteran` | Nouveaux rôles génériques armés, explicitement répétables, distincts des 160 personnes historiques |
| `amengi-native-v1` | 20 | `AME-P01` à `AME-P10`, `AME-I01` à `AME-I10` | Six rôles génériques du présent inclus dans de nouvelles rencontres ; deux neutres, deux boss nommés de quête et dix acteurs de mémoire fermés |

La clé de définition Réserve est `source-<source>-<definitionId en minuscules>`. La clé native reste inchangée : `W3-U01` demeure la définition RTS native, tandis que son identifiant Réserve est sûr pour la sauvegarde. Les tests contrôlent la bijection, la longueur, les caractères et l’absence de collisions.

### Origines et unités

`nativeOrigin` décrit la provenance nominale du profil. Le reçu conserve `occurrence.origin`, validé par `sourceLocationId`. Une unité Naraka utilisée dans une rencontre terrestre a une prise d’origine Terre ; elle ne reçoit pas automatiquement l’origine de sa feuille écologique.

Les lieux additionnels canoniques sont `isles-archipelago`, `isles-verdant`, `war-clans-frontier`, `legacy-vharuun`, `legacy-avar-kesh`, `legacy-khar-duun`, `legacy-iskhel`, `legacy-reserve-approach`, `amengi-strata-coast` et `amengi-reliquary-memory`. Leurs libellés sont centralisés dans `RESERVE_CAPTURE_SOURCE_LOCATIONS_V2`. Le dernier lieu décrit une provenance de mémoire fermée ; sa présence au registre n’autorise jamais une prise physique. Une occurrence Amengi doit conserver le lieu et l’époque de son profil, même si un autre libellé de lieu est canonique dans le jeu.

`sourcePhysical` conserve les statistiques du moteur source, séparées de l’équilibrage Réserve. Pour The Isles, la vitesse source reste exprimée en mètres par seconde ; `projectionUnitsPerMetre: 60` déclare le transfert vers les unités 2D de HuntCanvas. Les dimensions de projection des volumes natifs sont 106,2 × 51 pour le corps animal de secours et 30 × 102,6 pour le corps humain. Ces dimensions ne prétendent pas reproduire chaque maillage GLB. Les métadonnées `flies`, `swims`, `waterOnly` et `habitat` sont conservées : neuf profils d’oiseaux, sept nageurs et le requin exclusivement marin demandent une locomotion et un terrain compatibles dans l’adaptateur. Cette conservation des métadonnées ne vaut pas preuve que la locomotion a déjà été vérifiée en recette.

## 3. Moteurs et preuve de capture réellement disponibles

| Famille / entrée runtime | Mécanisme historique observé | Adaptation V2 et preuve nécessaire |
| --- | --- | --- |
| Endgame `endgameV213`, `capture-start`, `hunt-capture` | Duel à indices et gestes, filet puis épargne/embarquement | Rejouer les actions de la prise, produire un reçu individuel versionné ; aucun corps physique de HuntCanvas n’est prétendu capturé par ce duel |
| HuntCanvas : `makeEnemy`, `spawnEligibleWaves`, `updateHuntTraps`, `captureCheckpoint`, `resultFor` | Le filet applique réellement `restrainedUntil` à un `EnemyState` identifié ; pas de transfert vivant historique complet | Une occurrence de nouvelle expédition, un filet réel, une sécurisation à portée avant expiration, le même individu au retour physique et une transaction source/stase |
| Homeworld Life : `homeworldOpenWorldV225`, checkpoints V236 | Capture possible à pied, en retraite, avec filet, interaction à moins de 90 et santé sous 30 % ; événement portant la clé acteur | Conserver la clé individuelle complète et sa génération. L’ancien tableau `captured` retire le suffixe `#…` et ne doit pas servir de reçu individuel |
| Homeworld chasse V242 | Moteur séparé, santé, rôles, mêlée/tir/esquive, comptes de morts | Aucun filet vivant historique à détourner. Une nouvelle rencontre dédiée peut transférer le profil ; les quêtes de la chasse régionale restent protégées |
| The Isles : `islesFaunaV1`, `islesPeopleV1`, `islesFreeHuntV1` | Populations physiques, santé, fuite/attaque, personnes armées ou civiles ; pas de reçu vivant vers Réserve | Profils transférés vers une nouvelle approche réellement jouée. Une capture dans le moteur 3D d’origine demanderait son propre témoin, sa génération et son retour, non produits par le simple catalogue |
| Guerres de clans V234–V244 | Membres individuels physiques ; une vraie capture de quête existe dans RTS07 | Rôle individuel pour nouvelle expédition. Ne pas importer l’opérateur de RTS07, les témoins, blessés ou unités alliées |
| Anciennes Réserves V66/V107/V108/V109/grandes traques | `down` correspond à santé nulle ; `secured` est une sécurisation de trophée ; transport de lots et récupération | Les anciens états ne prouvent aucune capture vivante. Quatre nouveaux rôles génériques utilisent leurs statistiques et arts natifs dans une nouvelle rencontre |
| Abordage et sites spatiaux | Les approches physiques réutilisent des rosters HuntCanvas ; d’autres systèmes manipulent navires, objets ou grilles | Valider le véritable acteur et la nature de la rencontre ; un vaisseau « capturable » ne fournit pas un occupant vivant |
| Arène, entraînement, scènes narratives, DLC sans source disponible | Combats sportifs, fenêtres de projection, décès imposés, secours ou simples adaptateurs de retour | Sources fermées tant qu’une rencontre admissible et une preuve corporelle individuelle n’existent pas |

Les nouvelles expéditions utilisent [reserveCaptureExpeditionV2.ts](../../app/game/systems/reserveCaptureExpeditionV2.ts) et [huntCaptureV2.ts](../../app/game/systems/huntCaptureV2.ts). Elles instancient un véritable acteur par `makeEnemy` dans HuntCanvas. Le terrain est une nouvelle approche explicitement tirée d’un modèle existant ; il n’est pas présenté comme la carte d’origine de tous les modes. Les récompenses, morts, boss et progression de la mission modèle ne doivent pas être appliqués à la campagne.

### Points d’entrée à protéger

Dans HuntCanvas, les vagues portent leur index et leur sélection écologique ; les menaces d’extraction et soutiens de boss sont aussi des acteurs réels. `updateObjectiveFlow` peut exiger `supportKills >= huntObjective.targetCount` avant d’ouvrir un boss. Une capture ne doit jamais incrémenter un compteur de mort pour contourner ce verrou. Le raccord des nouvelles approches dédiées évite de changer ces contrats.

Dans Homeworld, `resumeTraversalCheckpointV236` et `planTraversalReturnV236` sont les frontières pertinentes pour le rejeu, la propriété de campagne et le règlement atomique. Un acteur `definitionId#instance` peut réapparaître : le suffixe seul ne remplace pas une génération. Les anciens `wildReserve`, `captured`, soutes et statistiques ne sont jamais convertis en nouveaux reçus.

La politique partagée exige `repeatable:true` ainsi que `unique`, `questBlocking`, `mandatoryDeath`, `rescueSubject`, `noncombatant`, `allied` et `simulated` explicitement faux. Elle exige une identité d’acteur, un run, une génération et un lieu canonique. Elle ne constitue pas un témoin moteur : l’adaptateur doit recalculer ces valeurs à partir de sa configuration et de son journal, sans croire un formulaire ou une sauvegarde arbitraire.

L’identité de terrain `capture:field:<owner>:<sourceBatch>` dépend du départ, qui possède un seul acteur. Le champ `receipt.sequence` compte séparément les captures réussies : une sortie échouée peut laisser un trou dans les identifiants sans inventer une prise. Cela empêche de renommer le même acteur d’un départ sous un autre identifiant, même après l’élagage des anciens rapports. Le registre conserve aussi le dernier état source indispensable ; son absence ou un lot de tête décalé ne doivent pas être réparés silencieusement à l’import.

Les six profils humains V8 qui demandent un témoin d’hostilité sont `naraka-delta--delta-surveyor`, `naraka-delta--field-medic-naraka`, `serekh-9--corporate-desert-ranger`, `mycora-v--infected-colonist`, `acheron-sigma--relic-raider` et `acheron-sigma--corporate-archaeologist`. Le témoin doit concerner le même acteur, viser le joueur et porter un tick valide. Une nouvelle expédition ne doit pas fabriquer cette preuve à partir de l’intitulé du métier.

## 4. Endgame : neuf sources et un civil fermé

Le module [endgameCaptureSourcesV2.ts](../../app/game/systems/endgameCaptureSourcesV2.ts) possède ce mapping. Les huit faunes dangereuses sont `cryostalker`, `dune-burrower`, `canopy-prowler`, `ash-salamander`, `mire-hydra-young`, `reef-stalker`, `spore-bearer` et `obsidian-sentry`. `mercenary` est un combattant humain générique. `civilian` reste exclu.

| Mission source | Nouvelle rencontre endémique après réussite |
| --- | --- |
| `jungle-vey` | `canopy-prowler` |
| `ice-cryostalker` | `cryostalker` |
| `volcano-bad-blood` | `ash-salamander` |
| `swamp-hydra` | `mire-hydra-young` |
| `desert-sandmaw` | `dune-burrower` |
| `ocean-leviathan` | `reef-stalker` |
| `fungal-hivemind` | `spore-bearer` |
| `ruins-ancient-guardian` | `obsidian-sentry` |

La salamandre n’est pas le Bad Blood de la mission, le jeune hydre n’est pas l’hydre unique vaincue et la sentinelle obsidienne n’est pas le gardien de scénario. Les intrusions humaines, Bad Blood et clans rivaux auparavant repoussées ne deviennent pas des corps capturés. Les fronts et descentes Queen n’offrent pas de preuve vivante supplémentaire par leur seul texte.

Les reçus `reserve-v1` Cryostalker et `reserve-v2` gardent leur génération explicite et leur compteur permanent partagé. Une mise à jour ne réattribue pas les anciennes séquences, ne reconvertit pas l’ancienne soute et ne crée pas une seconde prise à l’admission ou à la recapture.

## 5. Campagnes, Terre et Badlands

Le catalogue V8 contient 24 profils endémiques dans chacun des huit mondes et six itinérants communs. Les 207 identifiants relus sont inscrits explicitement dans le catalogue V2 ; leur source native est [ecologyV8.ts](../../app/game/ecologyV8.ts), avec les quatre profils de [badlandsFaunaV1.ts](../../app/game/badlandsFaunaV1.ts). Les trente V7 restent reliés à [enemyRosterV7.ts](../../app/game/enemyRosterV7.ts).

Les cinq faunes terrestres sont `earth--nile-crocodile`, `earth--saltwater-crocodile`, `earth--black-maned-lion`, `earth--jaguar`, `earth--leopard`. Les quatre Badlands sont `badlands--prime-beetle`, `badlands--prime-scorpion`, `badlands--prime-lizard`, `badlands--prime-serpent`.

Les campagnes principales demandent des objectifs de mort/trophée pour Commandante Vey, Cryostalker Alpha, le Bad Blood, l’Hydre de vase, la Matriarche Sandmaw, le Léviathan abyssal, le Cœur-Mère mycélien et le Gardien d’obsidienne. Ces occurrences restent fermées, même lorsqu’un profil apparenté est disponible ailleurs.

[earthRealtimeV1.ts](../../app/game/systems/earthRealtimeV1.ts) crée les approches `earth-okavango-action-*`, `earth-contract-action-*` et l’évasion Argos. Les contrats nommés Crinière-Noire, Nuit-Ronde et Vieux du Fitzroy ne sont pas remplacés par des captures génériques. Les cibles humaines nommées, les décisions d’épargne et les captifs d’enclos à libérer conservent leurs rôles. Une arme ramassée, un gage de reddition ou une porte d’enclos ouverte ne valent pas reçu de corps vivant.

[badlandsNativeHuntV1.ts](../../app/game/systems/badlandsNativeHuntV1.ts) exige six morts de soutien avant son serpent de boss. La nouvelle expédition peut rencontrer un individu des quatre faunes ; elle ne change pas cette progression en assimilant une capture à une mort. Dek, Thia, Tessa et les identités de récit ne deviennent pas des profils génériques par similitude de nom ou d’apparence.

## 6. Homeworld : populations, gardiens et contrats

[openWorldLifeV227.ts](../../app/game/systems/openWorldLifeV227.ts) expose 16 présences initiales, 108 camps génériques et dix nommés, plus le pillard dynamique recensé séparément. Leurs identifiants exacts sont figés dans `RESERVE_CAPTURE_AUDITED_LIFE_IDS_V2`.

Les dix identités nommées fermées sont `nomme-reine-des-sables`, `nomme-seigneur-coulees`, `nomme-dhu-saal`, `nomme-neth-yra`, `nomme-krav-ul`, `nomme-thal-meq`, `nomme-ysk-aru`, `nomme-ghur-eth`, `nomme-oth-kesar`, `nomme-zhar-vos`. Une houle ou une attaque de léviathan décrite comme événement de terrain ne possède pas un corps entier à mettre au filet ; elle reste fermée. Les deux profils Bad Blood génériques ont un corps et un art natifs : le refus historique du filet de faune n’est pas une déclaration d’unicité.

Les quarante profils [homeworldHuntsV242.ts](../../app/game/systems/homeworldHuntsV242.ts) sont identifiés par région et rôle. Les statistiques de source restent séparées : garde 82 HP, boss 380, géant 1 000, boss mondial 1 700, avec variantes élites 190/620. Les formes de mangrove mobile et automates gardent respectivement `flora` et `synthetic`.

Les contrats V244 et V245 sont une protection au niveau de l’occurrence. L’audit a relevé 19 étapes de chasse/19 acteurs dans V244 et 359 étapes/555 acteurs dans V245 ; ces étapes suivent des morts. Un suffixe d’identifiant n’est pas à lui seul une permission ni une protection : le vrai contrat source doit établir le rôle. Les troupeaux ambiants, montures, compagnons, patrouilles alliées et voyageurs n’ont pas automatiquement le statut d’ennemi à capturer.

## 7. The Isles : toutes les populations examinées

Sources principales : [islesLivingWorldV1.json](../../app/game/data/islesLivingWorldV1.json), [islesFreeHuntV1.json](../../app/game/data/islesFreeHuntV1.json), [islesFaunaV1.ts](../../app/game/isles/islesFaunaV1.ts), [islesPeopleV1.ts](../../app/game/isles/islesPeopleV1.ts), [islesSceneV1.ts](../../app/game/isles/islesSceneV1.ts).

Les 53 faunes et 43 populations sont toutes recensées, sans limiter l’inventaire aux grands prédateurs. Les seize profils à dégâts nuls sont `phoque`, `aigle`, `mouton`, `oiseau-de-mer`, `corbeau`, `vautour`, `singe`, `perroquet`, `heron`, `antilope`, `tortue`, `chevre`, `rat`, `pigeon`, `mouette`, `renard`. Aucun ne reçoit une attaque inventée en Réserve.

Le catalogue contient aussi les six rôles humains de Verdant (`braconnier`, `garde`, `garde-forestier`, `unite-tactique`, `archeologue`, `villageois`) et ses quatre faunes (`sanglier`, `jaguar`, `crocodile`, `chien`). Vance, Moreau, Kost, Hale, les légendaires, primes, chef de Verdant et décisions narratives restent protégés. Le Prédicateur figure dans les primes nommées, y compris son emploi narratif à Verdant.

Le moteur peut armer certains civils après une provocation. Le catalogue ne transforme pas ce mécanisme en autorisation de provoquer un fermier, un berger ou un bûcheron pour remplir la stase. Les trois rôles restent fermés dans les nouvelles expéditions de profil. De même, `fauve-du-zoo` dépend historiquement de l’ouverture d’un enclos : la nouvelle rencontre de faune ne prétend pas avoir déplacé ou libéré cet acteur d’événement.

Les populations d’origine sont déterministes par cellule, graine et période ; un individu mort peut revenir après le délai prévu. Un futur raccord au moteur 3D doit donc conserver la génération réelle du corps. Le présent transfert de profil vers une nouvelle rencontre n’est pas une conversion des historiques de mort, d’honneur ou de population.

Les seize entrées de flore Isles sont des éléments de décor et de ressources, pas seize adversaires dotés de santé. Elles ne sont pas ajoutées artificiellement au nombre de corps capturables. Les îles et missions utilisent de nombreux rôles déjà couverts : aucune duplication par carte n’augmente le nombre d’espèces.

## 8. RTS, anciennes Réserves et autres scénarios

### Guerres de clans

La bible V6 fournit trente définitions de rôles ; le moteur V234 les développe en membres `squadId-M<n>`. Le catalogue conserve les statistiques par membre : santé bornée entre 16 et 34, attaque par membre entre 2 et 8, portée et vitesse natives. Il ne transforme pas une sélection d’escouade en trente captifs. Les arts réutilisent la même résolution d’identité et une vraie frame droite idle, ou sa frame native tenue lorsque l’animation idle n’existe pas.

[clanWarRtsSourceMissionsV129.ts](../../app/game/systems/clanWarRtsSourceMissionsV129.ts) couvre 24 missions. Le commentaire historique d’un autre module parlant de 18 dossiers ne constitue pas l’inventaire runtime actuel. `W3-RTS07` possède une capture réelle de l’opérateur `W3-U05` avec alliés à proximité, durée de capture, escorte et extraction. Ce témoin appartient à la quête ; il ne devient pas une prise Réserve. Les patients, médecins alliés et témoins protégés gardent également leur contrat de mission.

La `understory-prey` V239 est une faune physique de traversée, avec ses frames natives, sa vitesse 90 et ses dégâts 2. Le profil de nouvelle expédition est distinct du déclencheur d’événement initial ; les deux orientations du sprite ne sont pas deux espèces.

### Anciennes Réserves

Les 160 fiches historiques sont conservées avec leurs noms, rôles, arts et statistiques, mais fermées faute de preuve de répétabilité. Ce choix n’invente pas un statut « unique canonique ». Les quatre nouvelles rencontres sont Chef d’escorte armé (`leader`), Technicien de combat armé (`technician`), Tireur de précision armé (`marksman`) et Vétéran mercenaire armé (`veteran`). Elles n’utilisent aucun nom des personnes historiques.

Leur base physique reprend les rôles existants : 70 HP, dégâts 8, portée 470 et vitesse 57 unités/seconde, ou 48 pour le vétéran, avec les atlas natifs raider/marine/sniper. L’équilibrage Réserve demeure séparé. Aucun trophée `secured`, corps `down`, transport de pièces ou archive d’expédition n’est converti rétroactivement en capture vivante.

### Abordage, espace, Queen, arène et DLC

Les six classes d’abordage relues sont `rodeur-epine`, `barge-ecorcheuse`, `fregate-braise`, `escorte-coloniale`, `transport-synth`, `brouilleur-renegat`. Les gardes physiques des approches peuvent réutiliser un profil de combat déjà inventorié ; les maîtres de navire et objectifs de mort restent protégés par occurrence. `barge-ecorcheuse-captive-01` est un non-combattant à secourir, pas une prise. Les grilles `spaceBoardingV216` décrivent attaques et objets, sans reçu d’occupant vivant. Le mot capturable d’un contact de flotte désigne son vaisseau.

[spaceHuntSitesV4.ts](../../app/game/systems/spaceHuntSitesV4.ts) recense 22 sites. Les cinq `sh-echo-genna-bison`, `sh-echo-genna-kalisk`, `sh-echo-avp-rite`, `sh-echo-pred2-heat` et `sh-echo-game-preserve` sont des mémoires/simulations : `simulated:false` est obligatoire pour un reçu physique. Les autres sites réemploient leurs vrais rosters ; leur titre ou référence culturelle n’autorise pas l’import d’un protagoniste nommé.

Les descentes Queen, rites de première chasse, entraînements, duels narratifs et arcs de compagnons possèdent morts imposées, partenaires ou décisions de récit. Les descriptions de drones, reines ou auxiliaires ne créent pas automatiquement de nouvelles définitions corporelles. Les rosters réellement utilisés sont déjà référencés lorsque disponibles ; les acteurs de quête restent fermés. Le mandat de justice `capture-alive` cible le joueur concerné par la procédure et n’est pas un circuit de proies Réserve.

Les 201 fiches de packs de [pitDlcCatalogue.generated.json](../../app/game/systems/pitDlcCatalogue.generated.json) ne sont pas 201 créatures sauvages. Personnages nommés, avatars et duel sportif ne prouvent pas une occurrence ennemie capturable. Les phases appelées capture dans l’arène sont des fenêtres de projection/prise de combat, sans embarquement vivant.

[killerOfKillersDlc.ts](../../app/game/systems/killerOfKillersDlc.ts) est un adaptateur de lancement et de retour. Le contenu annoncé sous `/game/dlc/killer-of-killers/index.html` n’était pas disponible dans les fichiers suivis de ce checkout lors de l’audit ; aucun inventaire complet de ses acteurs internes n’est donc revendiqué. Sa source inconnue reste fermée. Les autres identités nommées de DLC ne sont pas ouvertes par un rapprochement de nom ou un simple ticket de retour.

### Amengi : extension sur l’intégration `5ea6c7ac`

[amengiNativeHuntV1.ts](../../app/game/systems/amengiNativeHuntV1.ts) construit vingt parcours distincts à partir de [amengiCampaignV1.ts](../../app/game/systems/amengiCampaignV1.ts). Le premier arc se déroule au présent, **Yautja Prime · Littoral des Strates** ; le second est une **Mémoire du reliquaire · reconstitution originale**, avec `extractionMode: 'memory'`. Le filet disponible dans un parcours ne transforme pas ses acteurs de quête en prises Réserve.

Les six rôles suivants sont hostiles dans `createAmengiNativeHuntV1` et apparaissent plusieurs fois avec des identifiants individuels distincts dans une même mission. Ils sont donc retenus comme profils génériques d’une **nouvelle rencontre répétable hors quête**. Aucun acteur déjà lié aux objectifs d’un parcours n’est déplacé, cloné depuis une sauvegarde ou considéré comme vaincu par sa capture.

| Définition | Nom natif | Santé / dégâts / vitesse natifs | Répétition constatée | Combat source | Transport Réserve |
| --- | --- | --- | --- | --- | --- |
| `AME-P01` | Éclaireur des cendres | 68 / 8 / 118 | `AME-P-M01` | Mêlée | Capsule |
| `AME-P02` | Sentinelle des failles | 102 / 12 / 87 | `AME-P-M01` | Mêlée | Capsule |
| `AME-P03` | Récupérateur de reliques | 86 / 10 / 98 | `AME-P-M02` | Mêlée | Capsule |
| `AME-P04` | Sapeur des citernes | 95 / 10 / 76 | `AME-P-M03` | Tir | Parachute |
| `AME-P05` | Porte-carapace | 172 / 16 / 62 | `AME-P-M09` | Mêlée | Transport lourd |
| `AME-P06` | Guetteur voilé | 90 / 11 / 76 | `AME-P-M04` | Tir | Parachute |

La vitesse reste celle du moteur 2D, en unités de monde par seconde. La santé, les dégâts et les dimensions sont ceux des acteurs natifs, pas les valeurs d’équilibrage de la Réserve. Les transports constituent un choix de logistique Réserve explicite ; ils ne prêtent ni capacité de vol ni équipement de parachutisme aux personnages du récit. `sourcePhysical.combatArchetype` et `runtimeKind` conservent les proxies techniques `bad-blood-initiate`/`yautja` ou `rifle-soldier`/`human`. La biologie reste `bodyKind: 'alien'` et le rendu utilise le vrai corps Amengi. Le choix mêlée/tir provient de ces archétypes effectivement exécutés, sans ajouter les capacités encore décrites seulement dans la bible.

Les quatorze autres profils sont fermés avec des raisons distinctes :

- `AME-P07` **Soigne-mue** et `AME-P09` **Archiviste dissident** sont des interlocuteurs neutres dans le renderer natif, sans corps combattant ni dégâts. Le fait que la bible décrive une attitude défensive ne leur attribue pas une hostilité jouée.
- `AME-P08` **Maître des tunnels** et `AME-P10` **Prétendant de cendre** sont des boss nommés visés par un objectif `defeat`. `stepHuntAuthoredObjectivesV1` exige alors un acteur actif et mort ; une capture ne doit pas satisfaire ou contourner cette condition.
- `AME-I01` à `AME-I10` appartiennent uniquement à la reconstitution ancestrale. Même les rôles militaires génériques ne fournissent aucune prise matérielle du présent. Leurs profils restent visibles dans l’inventaire d’audit, avec leurs corps natifs, et fermés indépendamment d’un indicateur importé `simulated:false`.

Le profil fermé `AME-I07` conserve comme référence l’acteur boss de `AME-A-M03` (360 HP, hauteur 178). Son occurrence de soutien dans `AME-A-M08` a une santé plafonnée à 230 et une hauteur de 158 ; elle reste elle aussi fermée. Cette différence native ne crée pas une permission ni une nouvelle identité capturable.

L’intégration apporte aussi des propriétaires de scène durables supplémentaires. `GameClient.go` réserve la scène Amengi à `amengiCampaignV1.activeRun` et la chronique à `activeLifeActivityV2`, qui lit `lifePathsV1.active`, `apprenticeMentorshipV2.active` et `badBloodPredationV2.active`. Ces états existent sans `spaceRoutes.trip` : le garde partagé de départ/import de capture doit les vérifier directement, puis figer leurs journaux pendant une sortie. Les données historiques inactives ne constituent pas une interdiction. Leur raccord et sa preuve appartiennent au module de session et aux tests de transaction, pas au seul catalogue.

## 9. Arts : provenance et limites de fidélité

| Famille | Art conservé | Limite déclarée |
| --- | --- | --- |
| V8/V7 | Chemin exact de l’atlas natif et frame 0 ; Badlands images distinctes | Aucune validation artistique nouvelle déduite du mapping |
| Roster historique | Images V4, dont le partage natif du Razor-Hound avec `cryostalker-runner` | Le partage reste visible dans `nativeVisual`, pas présenté comme portrait distinct |
| Homeworld Life | 45 définitions statiques sélectionnent les sept atlas réellement utilisés ; les autres faunes reprennent l’ellipse native | Une ellipse est une forme native procédurale, sans portrait d’espèce spécifique |
| Bad Blood Homeworld | Véritable idle V74 `unblooded-e.png`, source 1536 × 1024, cadrage `[173,10,200,502]` | Aucune planche entière étirée en personnage |
| Homeworld V242 | Atlas exact par région/rôle, partages géant/boss mondial conservés | Les rôles partageant l’art ne deviennent pas des designs distincts |
| Isles | 72 références de modèle natif parmi les 121 profils ; URL GLB/animation, dimensions et teinte conservées lorsqu’elles existent | Le rendu 2D est une projection déclarée des volumes de secours de `buildHuman`/`buildPrey`, sans prétention de reproduire le maillage spécifique |
| RTS | Vraie image et vrai rectangle de la frame native par identité | Le cadrage préserve l’individu ; le portrait immobile ne prouve pas une animation complète |
| Anciennes Réserves | Trois atlas natifs raider/marine/sniper | Partages natifs explicitement conservés, sans créer 164 nouveaux portraits |
| Amengi | Vingt WebP natifs `/game/amengi-v1/runtime/AME-….webp`, dimensions source 768 × 1152 et bounds réellement sélectionnés par `spriteForRole` | Calibrage de `production-v2/manifest.json` prioritaire quand présent, sinon bounds du manifeste runtime remis à l’échelle ; corps immobiles, sans prétention de rig complet ni de validation artistique humaine |

Les SVG de secours sont de petites chaînes contrôlées : formes et couleurs du renderer, sans script, image externe ou URL injectée. Ils sont des transferts techniques des formes existantes, pas une génération artistique. `nativeVisual`, `nativeModel` et `artGap` permettent de distinguer présence d’un art, provenance exacte et fidélité artistique.

La cinématique de largage doit utiliser les individus du manifeste de déploiement et ces arts : soutiens, prises, caisses et joueur proviennent du même état confirmé. Une silhouette d’illustration, un nombre de caisse ou un acteur ajouté au seul rendu ne prouve pas une présence physique. Le temps de la scène découle du tick du snapshot pour permettre pause, reprise et rechargement cohérents.

## 10. Vérifications et critères de réception

Après extension Amengi, **19 tests de catalogue/politique sont écrits dans [reserve-capture-catalogue-v2.test.mjs](../../tests/reserve-capture-catalogue-v2.test.mjs), sans exécution de cette version par cet auditeur**. Ils vérifient les 755 identités, les décomptes de politique et de corps, les inventaires natifs, valeurs physiques, arts/cadrages, modèles, protections, dix nommés Homeworld, humains ambigus, faunes à dégâts nuls, 30 membres RTS et 160 personnes historiques. Les trois cas Amengi comparent les vingt profils au vrai factory natif, vérifient la répétition des six génériques et gardent les quatorze exclusions fermées malgré des indicateurs permissifs. Ils n’exécutent pas vingt captures physiques.

Les tests de rendu dans [reserve-capture-panel-renderer-v2.test.mjs](../../tests/reserve-capture-panel-renderer-v2.test.mjs) vérifient les familles du catalogue, le départ refusé de la campagne initiale, les vrais profils protégés, le crop V74, l’écart GLB déclaré et les libellés biologiques ou de confinement intact. Ils ne créent aucun reçu ni session terminale artificielle et ne revendiquent aucune acquisition jouée. Les résultats des gates pilotés séparément doivent être ajoutés avec leurs journaux et le commit effectivement exécuté. Un résultat antérieur à l’intégration Amengi ne valide pas ses nouvelles définitions, et aucun résultat de V1 n’est réutilisé comme validation de V2.

Les preuves nécessaires à la réception sont les suivantes :

1. Chaque profil admissible ouvre une configuration et une vraie scène source. Un profil exclu ou inconnu n’en ouvre aucune. Les catégories synthétique/flore, faune inoffensive, oiseaux et espèce marine doivent être explicitement examinées ; la seule présence au catalogue ne suffit pas.
2. Des parcours joués représentatifs montrent le vrai filet, la portée, la santé positive, la sécurisation puis le retour physique. Tuer, abandonner, mourir, sortir avant le retour, laisser expirer le filet ou perdre la scène ne crée aucun reçu.
3. Le même individu et sa génération traversent source, reçu, stase, manifeste, terrain Réserve, recapture et retour. Chaque charge ou soutien est relié au manifeste réel ; une équipe RTS n’est pas importée comme un individu implicite.
4. Les commandes refusées, répétées, périmées, étrangères, demi-admissions, imports futurs et écritures interrompues ne dupliquent pas la prise. La fermeture permanente survive à l’archivage et à l’élagage. La sauvegarde exacte retenue doit pouvoir être confirmée ou réessayée sans nouveau départ.
5. Les contrats de mort, personnages nommés, civils, patients, alliés et simulations restent fermés dans les adaptateurs, pas seulement dans un test isolé de la politique. Les anciens compteurs, trophées et soutes ne changent pas de sens.
6. La recette navigateur couvre une acquisition, l’admission, la sélection, la nouvelle arrivée avec unités/caisses/joueur, une recapture, le retour, le rechargement et une écriture en échec. Les erreurs, ressources demandées et manquantes, version du navigateur, hash des sources et limites du pilote doivent être conservés.

Une recette de fixture doit dire si GameClient n’est pas monté et si son pilote lit des coordonnées invisibles au joueur. Une preuve technique de cadre ou de DOM ne constitue pas une validation artistique, une preuve de perception humaine ou une démonstration de tous les profils. Le rapport final devra garder ces limites au lieu de les effacer après un succès.
