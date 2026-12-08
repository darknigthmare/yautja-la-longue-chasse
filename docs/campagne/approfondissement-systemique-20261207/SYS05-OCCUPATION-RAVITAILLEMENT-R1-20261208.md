# SYS-05 R1 — Tenir, approvisionner et rendre un territoire

**8 décembre 2026 — CONÇU ; propositions non implémentées.** Ce chapitre approfondit [SYS-05](05-guerre-des-clans-conquete-occupation.md). Il ne certifie aucune nouvelle conquête jouable, sauvegarde migrée, animation ou recette exécutée. Les valeurs d'équilibrage et opérations ci-dessous sont des **créations originales du jeu**, non des règles officielles de la franchise.

**Base de code examinée :** `main` au commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. La demande du 8 décembre autorise l'approfondissement documentaire parallèle ; les raccordements de code restent dépendants des propriétaires existants et des [règles transversales](REGLES_TRANSVERSALES.md).

## 1. Intention de jeu et limites culturelles

Gagner la bataille ouvre un problème concret : qui garde le passage, avec quelles réserves, au nom de quel accord, et jusqu'à quand ? Le chasseur doit pouvoir prendre un lieu pour protéger une route, obtenir réparation, empêcher une profanation ou défendre une réserve de proies. Annexer toute la planète n'est pas la seule résolution valorisée.

L'occupation proposée désigne une présence militaire et des engagements locaux. Elle ne transforme pas automatiquement les clans en administration humaine uniforme. Chaque clan garde ses usages, ses détenteurs d'autorité, ses lieux interdits et sa lecture de la défaite. Le rôle initialement appelé « gouverneur » dans SYS-05 devient, pour ce lot, **responsable de halte** : un acteur identifié, disponible et accepté, chargé d'engagements précis. Ce rôle original n'ajoute pas un rang à L-01–L-10.

La victoire du chef, le droit de passage, la garde d'une réserve, la possession d'une installation et l'accord d'une lignée sont cinq faits différents. Un duel peut clore le conflit personnel sans contraindre tous les groupes à remettre leurs reliques. Les non-combattants, blessés désarmés et adversaires qui respectent une reddition ne deviennent pas un gisement de trophées. Une violation documentée part vers SYS-06 ; SYS-05 ne prononce ni culpabilité ni déclaration Bad Blood.

## 2. Ce que le dépôt contient réellement

Les chemins sont relatifs à la racine du dépôt. Les observations portent sur les sources, pas sur une partie jouée dans ce lot.

| Source et symbole examinés | Existant constaté | Conséquence pour R1 |
| --- | --- | --- |
| `app/game/systems/clanWarConquestV1.ts` : `ConquestCampaignV1`, `regionControlPercentV1`, `applyConquestMissionResultV1` | Campagne contre un clan, points accomplis, reçus par point/tentative, région capturée verrouillée ; victoire finale au duel du chef. | Conserver ces résultats historiques. Une occupation contestée ne remet pas arbitrairement un point V1 à `open`. |
| `app/game/systems/clanWarConquestStoreV1.ts` : `createConquestStoreV1` | Slot par clan, comparaison des octets observés, fence V94, récupération d'écriture interrompue ; aucune écriture du SaveGame principal. | Aucun « tout est atomique » entre ce slot et la campagne personnelle. Un raccord futur doit avoir son propre protocole explicite. |
| `app/game/systems/clanWarV85.ts` : `WarSimulationV85`, `warSuppliedV85`, `warGarrisonV85`, `changeWarGarrisonV99`, `warOrderIssueV85` | Front libre distinct : personnes localisées, états `fit/wounded/dead`, garde, stocks par dépôt, ordres, liens voisins, transit neutre, production conditionnée. | Réutiliser les règles dans leur contexte. Les acteurs d'exercice Pxx/Fxx ne sont pas des recrues de campagne. |
| `app/game/systems/clanWarConvoyRouteV105.ts` : `planWarConvoyV105`, `queueWarConvoyLegV105`, `removeWarConvoyV105` | Une étape voisine par tour ; un à huit porteurs réels ; réservation des lots au dépôt ; arrêt si contrôle, stocks ou personnel manquent. | Pas de caisse virtuelle ajoutée à la planification, pas de livraison lointaine instantanée. |
| `app/game/systems/clanWarConvoyStateV105.ts` : `completeWarConvoyLegV105`, `validWarConvoyStateV105` | La livraison et son checkpoint partagent la transaction du tour ; un plan bloqué peut être conservé sans autoriser son exécution. | Conserver ce traitement de la reprise, y compris les étapes déjà livrées. |
| `app/game/systems/clanWarOperationsV115.ts` : `WarOperationsStateV115`, `warMissionEligibleV115`, `beginWarOperationV115` | Quatre modes d'exercice, réservations d'équipes, entretien RAV, refus des détachements indisponibles, rapports et blessés. | Ne pas convertir RAV en S/M/I sans contrat ; ne pas déplacer une équipe V115 dans un front V85 par simple copie d'ID. |
| `app/game/systems/clanWarCouncilReviewV147.ts` : `buildWarCouncilAuditV147`, `WarCouncilDossierV147` | Dossiers en lecture seule, `campaignMutation: false`, `readyForCampaign: false` ; limites de preuve explicites. | Une cohérence de source ne prouve pas une occupation ni un transfert de personne. |
| `app/game/systems/clanWarTurnGateV143.ts` : `inspectWarTurnGateV143` | Refus de confirmer un tour pendant écriture, suspension, conflit ou révision périmée. | Préserver ce verrou pour les engagements d'occupation. |
| `app/game/systems/clanWarTravelLedgerV145.ts` : `warOuterTravelLedgerV145` | Trajet Outer Ops issu des passages connus, pauses et progression ; aucun ennemi caché révélé. | Les informations de ravitaillement affichées restent bornées aux observations. |

La documentation `docs/clan-war-30-planets-v146.md` distingue déjà le front V85 des opérations V115. Le chapitre de campagne `docs/campagne/BIBLE_DE_CAMPAGNE.md` fournit les accès de rang et de commandement ; R1 les consomme sans les réécrire. `warBattleModelV106` résout un rapport de force de l'exercice : il ne suffit pas à simuler une population, un traité ou une chaîne d'approvisionnement.

## 3. Deux contextes explicites, aucune conversion silencieuse

**Mode historique.** Une sauvegarde Conquest V1 conserve ses régions capturées, pourcentages, duel, statut et reçus. Ouvrir R1 ne déclenche ni révolte rétroactive, ni facture, ni perte de rang. Une ancienne victoire reste consultable comme victoire de sa campagne de bataille.

**Extension future activée explicitement.** Le joueur choisira un théâtre admissible après présentation des règles et vérification des acteurs, stocks, accès et versions. Le résultat tactique sera conservé comme origine ; le contrôle exercé ensuite sera suivi séparément, dans une extension versionnée du propriétaire retenu pour ce théâtre. Ce document ne choisit pas un nouveau slot universel. Tant que la passerelle entre exercices et campagne n'existe pas, le prototype utilisera un contexte d'essai identifié et n'accordera rien à la campagne personnelle.

Une activation refusée laisse les données d'origine intactes. Un état incomplet ne sera pas « complété » avec une garnison gratuite. Le retour au mode historique conserve l'archive de l'extension et n'en convertit ni le stock ni les survivants en récompenses.

## 4. Boucle complète après une bataille

1. **Constater :** inspecter l'objectif pris, les survivants identifiés, les accès et les destructions ; distinguer constat direct et rapport ancien.
2. **Sécuriser :** neutraliser les menaces encore présentes, ouvrir une sortie praticable et protéger blessés et matériel réellement accessibles.
3. **Choisir un mandat :** halte provisoire, garde d'un passage, protection d'une réserve, restitution conditionnelle ou occupation contestée. Chaque choix annonce obligations et issue de retrait.
4. **Affecter :** réserver les personnes disponibles, nommer le responsable, inventorier le dépôt et préparer la première liaison.
5. **Acheminer :** faire parcourir les passages au convoi ou à l'équipe ; conserver les pertes et retards constatés.
6. **Tenir :** arbitrer patrouille, réparation, relève et engagements locaux ; jouer les crises qui demandent présence et combat.
7. **Réévaluer :** après un tour confirmé ou un événement prouvé, examiner accès, réserves, pressions et accords.
8. **Clore :** stabiliser sous un mandat renouvelable, restituer, évacuer ou perdre le lieu. Le retour des personnes et du cargo est une opération distincte, jamais un effet décoratif du débrief.

Le commandement distant permet de donner un ordre et d'en recevoir l'état. Il ne rend pas le joueur omniscient. Les réserves ennemies restent inconnues sans observation ; un silence radio donne une incertitude, pas immédiatement une destruction.

## 5. États proposés et conditions de transition

Ces états sont du vocabulaire de conception ; aucun export TypeScript correspondant n'est livré.

| État de présence | Entrée exigée | Action et sortie possibles | Refus ou conservation |
| --- | --- | --- | --- |
| À reconnaître | Preuve tactique liée au bon théâtre | Inspection des lieux, repérage des survivants et accès | Un rapport d'exercice seul reste une archive. |
| Sécurisation | Force réellement arrivée et menaces localisées | Ouvrir le dépôt et un chemin de repli ; accepter un cessez-le-feu | Pas de stock utilisable derrière une porte inaccessible. |
| Halte provisoire | Périmètre tenu et responsable présent | Installer le minimum, préparer ravitaillement ou restitution | La bannière posée seule ne crée ni garde ni revenu. |
| Présence soutenue | Garde apte, première livraison/stock local vérifié, mandat applicable | Relève, réparation, patrouille, négociation | La route connue mais non parcourue ne vaut pas livraison. |
| Présence contestée | Cause attestée : raid, refus local, violation d'accord, rupture d'accès | Intervention, réduction du périmètre, réparation d'accord ou repli | Pas d'ennemis générés derrière le joueur pour remplir une jauge. |
| Repli engagé | Destination et passages évalués, manifeste arrêté | Décrocher par étapes, porter les blessés, restituer les lieux | Les personnes non sorties restent identifiées sur place. |
| Restitué / perdu / évacué | Transfert ou perte effectivement résolus | Épilogue local et nouveaux droits d'accès | Pas de récompense supplémentaire en rouvrant la scène. |

Le mandat et l'état physique sont séparés. Une halte peut rester « restituée » politiquement pendant le départ de ses derniers gardes. Une occupation peut rester matériellement tenue alors que son droit est contesté. L'interface montre ces deux informations au lieu d'écraser l'une par l'autre.

## 6. Garnison : les mêmes personnes dans tous les parcours

La première décision porte sur **qui reste**, non sur un bouton donnant un bonus défensif. Une affectation référence l'identité, le contexte d'origine, la présence, l'aptitude et la réservation de chaque personne. La sélection exclut morts, disparus, blessés indisponibles, voyageurs et membres déjà engagés. Un personnage nommé peut refuser une mission incompatible avec son accord ; SYS-04 reste propriétaire de son autonomie et de sa loyauté.

La capacité d'un site dépend des couchages, postes de veille et espaces praticables constatés. Augmenter une capacité sur la carte ne construit pas les espaces. La relève fait arriver le nouveau groupe avant de libérer l'ancien ; si le passage est coupé, le joueur peut retarder la rotation ou assumer un retrait annoncé. Retirer le dernier garde conserve le mécanisme de confirmation déjà présent dans V99.

Dans la future passerelle campagne, la réservation interdira simultanément chasse, RTS, Outer Ops et présence aux quartiers pour les mêmes acteurs. Cette exclusivité globale n'est pas acquise aujourd'hui par les réservations internes de V115. Le critère de livraison exige un parcours concret : affecter, tenter un second départ refusé, rejoindre le site, être relevé, revenir réellement puis redevenir disponible.

## 7. Ravitaillement : stock, trajet et réception

R1 conserve les unités des propriétaires : **S/M/I dans V85, RAV dans V115**, sans taux de change implicite. Les besoins et capacités viennent des catalogues du contexte retenu. Une fiche de dépôt distingue quantité présente, réservation, quantité déjà consommée et lot attendu. Le total attendu n'est pas dépensable.

Dans la tranche fondée sur V105, le plan relie des dépôts contrôlés voisins ; le chargement est réservé selon les règles actuelles, puis une seule étape est résolue par tour. La pause après livraison permet au joueur de confirmer la suite. Une route proposée par l'interface doit aussi satisfaire les capacités et restrictions applicables. Un droit de transit neutre ne transforme pas automatiquement un dépôt neutre en destination de livraison V105 : cette extension nécessite un accord de dépôt et un adaptateur distinct.

Si une route est coupée, trois réponses sont proposées lorsque le terrain les autorise : défendre le passage, préparer un autre trajet valide depuis la position effective, ou ramener les lots disponibles. Une caisse déjà déposée reste au dépôt ; retirer le plan ne la téléporte pas à l'origine. Une interception peut détruire ou capturer seulement le lot effectivement engagé et constaté. Le reliquat resté à l'arrière ne disparaît pas.

Pour une séquence jouée, les caisses ont un conteneur, une capacité de portage et une réception. Pour la résolution stratégique, le passage, le manifeste et le résultat font foi ; elle ne prétend pas disposer d'une animation physique parcourue. Les deux représentations partageront un reçu, jamais deux livraisons. SYS-02 conserve les déplacements spatiaux ; les cargaisons des vaisseaux ne sont pas copiées dans un dépôt avant transfert attesté.

## 8. Pressions locales et équilibrage proposé

Les paramètres suivants constituent une première base de design à mesurer. Ils n'écrasent ni les coûts actuels, ni les bornes des validateurs, ni les statistiques du catalogue.

| Paramètre R1 proposé | Unité et borne initiale | Rôle et garde-fou |
| --- | --- | --- |
| Horizon d'alerte logistique | 2 tours stratégiques confirmés | Prévenir quand les engagements connus ne sont plus couverts ; ne pas dépenser de stock futur. |
| Observation fraîche | Jusqu'à 2 tours depuis reconnaissance | Au-delà, afficher « ancien constat » ; ne pas révéler la situation actuelle. |
| Mandat provisoire | 3 tours avant réexamen | Demander maintenir, relever, renégocier ou évacuer ; pas de perte automatique au troisième tour. |
| Pression armée locale | 0–100 points de design | Résumer les causes identifiées ; ne donne pas une probabilité cachée de mort. |
| Alerte de contestation | 40 points ; crise à 70 | Ouvrir avertissement puis intervention motivée ; la prise reste résolue par actes/rapport. |
| Réaction à un raid repoussé | −15 points, une fois par raid | Nécessite le résultat du même incident ; aucun gain en rejouant son débrief. |
| Engagement matériel non tenu | +10 points par échéance prouvée, plafond +20 par réexamen | La même dette ne déclenche pas plusieurs hausses par interface. |
| Accord réparé | −10 points après acceptation du partenaire | Livraison unilatérale ≠ pardon imposé. |
| Crises simultanées du premier lot | 1 par site, 3 par théâtre | Les causes supplémentaires restent dans le journal ; aucun combat perdu sans possibilité de réponse. |
| Renouvellement d'une crise close | Au moins 2 tours confirmés | Seulement si une nouvelle cause et une force disponible existent. |

Les pressions se calculent à partir d'événements identifiés. Elles ne s'appliquent pas mécaniquement à toutes les populations. Une bande adverse peut vouloir reprendre une forge, un groupe local réclamer une relique, une meute attaquer des réserves exposées ; ces motivations produisent des choix différents. Un stock épuisé suspend les actions dont le coût ne peut être payé, réduit les engagements possibles et appelle repli ou ravitaillement ; il ne tue pas instantanément toute une garnison.

L'horloge de R1 reste attachée aux tours confirmés. Les échéances en millisecondes d'Outer Ops existants gardent leur sens propre ; aucune conversion `Date.now()` → tours d'occupation. Fermer le navigateur ne laisse pas s'accumuler des raids fictifs. Lors d'un futur saut d'époque, SYS-16 fournit les changements annoncés ; si une crise nécessite un choix du joueur, elle est traitée avant l'engagement temporel irréversible.

## 9. Accords, capitulation et restitution

Un accord comporte des parties connues, une autorité compétente, un périmètre, des obligations, une durée et des causes de suspension. Les clauses du premier lot sont : passage autorisé, accès à un dépôt identifié, garde commune d'une réserve, restitution d'une relique unique, retrait de forces et réparation d'une installation. Les coûts sont calculés dans le propriétaire compétent et présentés avant engagement.

Le transit autorise le passage sur certaines routes ; il n'accorde ni souveraineté, ni recettes, ni droit de chasse sur toute la région. Une capitulation peut ouvrir l'évacuation des vaincus, l'abandon d'un poste ou une audience. Elle n'accorde pas automatiquement leur navire, leurs personnes ou toutes leurs technologies. La responsabilité des captifs reste raccordée à SYS-06/07/19, sans recrue ni butin humain automatique.

Une attaque non attribuée suspend au besoin un trajet menacé, mais ne rompt pas immédiatement le pacte au nom d'un coupable supposé. Le joueur peut escorter un témoin, poursuivre une bande armée ou protéger le dépôt pendant l'examen des preuves. Il dispose ainsi d'actions de chasseur pendant la crise, sans remplacer le jugement par une jauge de réputation.

Lors d'une restitution, la nouvelle autorité, les lots remis et les réserves évacuées sont listés séparément. Le responsable adverse doit pouvoir accéder au lieu. Un retrait ordonné peut conserver un droit de passage ou une dette de secours ; il n'est pas automatiquement une faute d'honneur.

## 10. Quatre opérations originales à produire

Ces scénarios utilisent des rôles et lieux de design à raccorder à des territoires existants lors de la production. Ils n'ajoutent pas de clan canonique. Les durées sont des cibles de parcours actif, hors lecture et préparation libre.

### OCC-01 — La passe rendue · 25–35 minutes

1. Après une bataille, reconnaître une passe endommagée et deux sorties ; la garnison locale se retire vers son autel.
2. Choisir entre maintien armé limité ou proposition de restitution contre passage garanti ; le rapport annonce les personnes et lots présents.
3. Accompagner le représentant local jusqu'au poste, en contournant une crue signalée par SYS-03 ; son absence interdit de conclure à sa place.
4. Repousser une bande qui tente de récupérer une caisse d'armes. Le même combat fournit les pertes et preuves ; les gardes retirés ne reviennent pas gratuitement.
5. Remettre le poste, conserver ou reprendre les lots selon l'accord, puis ramener les blessés par le passage ouvert.
6. Au réexamen suivant, vérifier le transit accordé et la présence du nouveau responsable. **Repli :** garder une halte provisoire ou renoncer au corridor ; aucun traité conclu par défaut.

### OCC-02 — La dernière caisse · 30–40 minutes

1. Un poste déjà tenu signale une réserve insuffisante pour sa prochaine opération ; la table montre le dernier stock connu et la date du constat.
2. Charger depuis un dépôt réel, choisir les mêmes porteurs disponibles et réserver les étapes. Aucun véhicule supplémentaire n'est créé.
3. Parcourir un premier passage puis décharger. Une attaque endommage le second accès ; les lots livrés restent utilisables au premier dépôt.
4. Choisir défendre le col, ouvrir un détour praticable avec SYS-03 ou revenir ; une meute attirée par les réserves impose un affrontement ou un contournement.
5. Transporter le reliquat réellement disponible ; un blessé porté occupe de la capacité, obligeant à laisser une caisse identifiée ou obtenir une autre relève.
6. Confirmer la réception et réviser les engagements. **Échec :** annuler l'offensive devenue trop coûteuse et organiser le retrait, sans effacer l'historique de victoire.

### OCC-03 — La réserve profanée · 30–45 minutes

1. Un clan allié accuse la garnison de vider une réserve de proies protégée par l'accord. Les observations sont partielles, l'accusation ne vaut pas verdict.
2. Sécuriser le passage menacé et suivre une piste physique de carcasses et cages ; la scène conserve les individus rencontrés.
3. Intercepter les ravisseurs pendant leur départ. Les protéger de la mort pour obtenir un témoin est une option, avec portage et retour réels.
4. Choisir restituer les captifs animaux, transmettre les preuves à SYS-06 ou maintenir une garde commune pendant l'examen ; aucune espèce nouvelle n'est attribuée gratuitement au joueur.
5. Réparer les accès endommagés et retirer les pièges réellement posés. Les proies ne repeuplent pas instantanément la région : SYS-13 reçoit des faits, pas un ordre de résurrection.
6. Faire accepter le nouvel engagement local. **Repli :** évacuer la réserve en conservant la preuve et l'accusation ouverte ; abandonner l'enquête n'efface pas un incident établi.

### OCC-04 — Après le duel · 35–50 minutes

1. La victoire historique contre le chef est déjà écrite. Une nouvelle phase présente les groupes acceptant l'accord et un poste qui le conteste.
2. Inspecter le poste sans supposer la soumission des occupants ; choisir délégation protégée, démonstration de présence ou désengagement.
3. Convoyer une relève jusqu'à un dépôt existant ; les forces utilisées manquent alors au premier site, ce que montre la table.
4. Défendre ce premier site contre un raid annoncé ou négocier un passage provisoire pour le renfort. Le joueur ne peut être dans deux combats à la fois.
5. Conclure un mandat limité ou retirer le détachement après évacuation. Les reliques contestées restent sous leur propriétaire tant qu'aucune restitution valide n'a eu lieu.
6. Lors du débrief, voir côte à côte victoire du duel et contrôle actuel. **Échec :** perdre ce poste ouvre une revanche locale ; cela ne falsifie pas le duel déjà remporté et ne relance pas sa récompense.

## 11. Présentation et commandes

La table holographique affiche trois couches distinctes : **présence**, **accès**, **engagements**. Un territoire peut donc porter une bannière historique tout en indiquant « accès coupé » et « garde en repli ». Les flèches représentent des passages connus ; des pointillés et un libellé marquent une observation ancienne. Aucune couleur ne porte seule une information.

Le détail d'un site présente gardes présents, indisponibles, stocks vérifiés, lots attendus, responsable, engagements et sortie de repli. La préparation montre l'avant/après des affectations et annonce explicitement le départ du dernier garde. Le message de succès vient après confirmation de l'archive ; en cas de refus, l'écran conserve le brouillon et indique ce qui n'a pas été enregistré.

Clavier, manette et tactile disposent des mêmes actions nommées : sélectionner site, inspecter, comparer trajet, préparer, confirmer, annuler. Les raccourcis exacts seront raccordés au système de commandes existant, non inventés ici comme déjà disponibles. Le tactile doit proposer un panneau fixe plutôt qu'exiger un survol ; la manette conserve un ordre de focus prévisible. Un maintien éventuel n'est réservé qu'à une action engageante clairement annoncée et reste remappable. Les séquences de terrain utilisent les commandes natives du mode joué.

## 12. Persistance et échanges inter-systèmes

L'extension devra conserver l'identité de son contexte, planète, clan, théâtre, source de règles, révision et dernier tour confirmé ; références des preuves tactiques ; mandats ; personnes affectées ; obligations ; incidents ; transferts et reçus déjà appliqués. Il s'agit de champs conceptuels, pas d'un schéma déjà importable. Les stocks demeurent dans leur registre propriétaire ; l'extension garde des références et réservations, pas des copies dépensables.

Dans un propriétaire unique, un engagement confirme ensemble les changements autorisés et leur reçu. Entre propriétaires différents, l'ordre proposé est réservation chez l'émetteur, acceptation liée au même identifiant chez le destinataire, confirmation de réception, puis clôture. Les ressources en transit restent indisponibles au double usage. Une interruption laisse un état récupérable et visible ; le rechargement termine seulement l'étape manquante. Ce protocole reste à concevoir et tester : le fence de Conquest V1 ne le fournit pas automatiquement.

| Producteur | Fait consommé par SYS-05 | Ce que SYS-05 ne décide pas |
| --- | --- | --- |
| SYS-01 / moteur de bataille | Issue, participants, pertes, objet saisi effectivement | Trophée, guérison ou nouvelle personne. |
| SYS-02 | Arrivée effective et cargo transférable | Téléportation, réparation de coque, disponibilité d'un vaisseau. |
| SYS-03 | Passage reconnu, obstruction constatée, accès compatible | Déblocage automatique de tous les modes de locomotion. |
| SYS-04 / roster | Consentement, présence, disponibilité | Loyauté gagnée pour une garde jamais effectuée. |
| SYS-06 | Décision judiciaire et portée de l'autorité | Culpabilité depuis la seule pression territoriale. |
| SYS-09 | Lot disponible, coût et transfert validés | Conversion gratuite de ressources ou richesse créée. |
| SYS-12 / SYS-16 | Quête ouverte, date et conséquences annoncées | Résurrection d'un héros, saut d'époque caché. |

La reprise conserve un convoi bloqué, une garnison incomplète et un retrait en cours. Un import d'une autre planète, d'un exercice ou d'une version future est refusé avec conservation de l'archive initiale. Les bornes déjà présentes dans V105, dont les marges nécessaires pour finir et retirer un trajet, restent applicables ; une extension n'ajoute pas une séquence impossible à clore en fin d'archive.

## 13. Production visuelle et sonore à ouvrir

| Lot proposé, statut **À PRODUIRE** | Contenu et usage | Acceptation attendue |
| --- | --- | --- |
| OCC-ART-01 · halte | Poste, dépôt ouvrable, caisses vides/chargées, accès endommagé/réparé | Échelle et collisions compatibles avec acteurs et portage ; état visuel issu du vrai stock. |
| OCC-ART-02 · présence | Gardes, responsable, relève, blessés, représentants des clans | Instances uniques ; équipements du bon personnage ; orientations adaptées au mode. |
| OCC-ANIM-01 · service | Prendre/déposer, charger, porter un blessé, relever une garde, annoncer un retrait | Pivots et sockets suivis sur toutes les poses ; objets séparés à taille cohérente. |
| OCC-VFX-01 · lisibilité | Rupture de liaison, fumée localisée, signal de réception, projection de route | Effets liés aux événements, arrêt en pause, mode lisible sans flash. |
| OCC-SFX-01 · présence | Pas de colonne, caisse déposée, appel de relève, avertissement de passage | Sons contextualisés, sous-titres ou icônes de fonction, aucune alarme obligatoire pour comprendre. |
| OCC-CINE-01 · passation | Relève, restitution, départ des survivants | Coupe possible sans sauter le transfert, le coût ou la sauvegarde. |

Les ressources réutilisables doivent être identifiées dans l'inventaire avant création. Cette liste n'annonce ni sprites générés, ni fidélité 1:1, ni nouvelles animations. Les originaux du jeu restent marqués comme tels ; une référence de film exige sa propre revue de source.

## 14. Douze travaux de production et acceptations

Tous les travaux ci-dessous portent le statut **À IMPLÉMENTER**. Les dépendances désignent cet approfondissement et ne supposent pas les PR voisines fusionnées.

| ID | Priorité | Travail | Dépendances | Critère d'acceptation |
| --- | --- | --- | --- | --- |
| SYS05-R1-01 | P0 | Fixer propriétaire, contexte et activation explicite de l'extension | Contrats Conquest V1 / V85 / V115 | Ancienne campagne chargée inchangée ; activation impossible sans contexte et identité valides. |
| SYS05-R1-02 | P0 | Relier la preuve tactique à l'état de présence | SYS05-R1-01 | Un même résultat importé deux fois ne crée qu'une présence ; victoire historique inchangée après contestation. |
| SYS05-R1-03 | P0 | Réserver et relever les gardes identifiés | SYS05-R1-01, propriétaire du roster | Un acteur réservé est indisponible ailleurs ; retrait du dernier garde annoncé ; relève exige arrivée réelle. |
| SYS05-R1-04 | P0 | Raccorder stocks et étapes de convoyage existants | SYS05-R1-01, SYS05-R1-03, V105 | Une route coupée garde les lots au bon dépôt ; aucune livraison ni consommation en double. |
| SYS05-R1-05 | P0 | Définir les mandats et les droits locaux | SYS05-R1-02, SYS05-R1-03 | Transit, garde et souveraineté restent distincts ; mandat ne donne aucun revenu indu. |
| SYS05-R1-06 | P1 | Calculer alertes et pressions depuis des causes uniques | SYS05-R1-04, SYS05-R1-05 | Même incident relu sans hausse répétée ; rupture de stock ouvre des choix avant toute perte forcée. |
| SYS05-R1-07 | P1 | Jouer négociation, capitulation et restitution | SYS05-R1-05, contrat SYS-06 | Autorité et réception attestées ; rumeur ne vaut pas rupture punitive ; transfert des reliques unique. |
| SYS05-R1-08 | P1 | Réaliser repli et abandon partiel persistants | SYS05-R1-03, SYS05-R1-04 | Personnes sorties et laissées derrière distinctes ; sauvegarde au milieu du départ sans résurrection ni téléportation. |
| SYS05-R1-09 | P1 | Produire OCC-01 et OCC-02 de bout en bout | SYS05-R1-04, SYS05-R1-07, SYS05-R1-08 | Deux opérations parcourues avec succès, retrait et interruption ; réserves et accès observables au retour. |
| SYS05-R1-10 | P2 | Produire OCC-03 et OCC-04 avec conséquences différées | SYS05-R1-06, SYS05-R1-07, contrats SYS-12/13/16 | Décisions modifient une scène ultérieure sans accorder droits ou personnages absents. |
| SYS05-R1-11 | P2 | Raccorder interface, assets et sons des lots OCC | SYS05-R1-09, SYS05-R1-10 | Parcours clavier/manette/tactile documenté ; états lisibles ; revue artistique distincte par ressource. |
| SYS05-R1-12 | P0 | Qualifier reprise, conflits, imports et limites d'archive | SYS05-R1-01 à SYS05-R1-11 | Exécuter les douze recettes R1 sur le SHA livré ; aucune écriture croisée non prouvée, résultat et limites archivés. |

## 15. Recette et définition de fini

Le catalogue [SYS05-SCENARIOS-R1-20261208.json](SYS05-SCENARIOS-R1-20261208.json) contient **douze recettes déclaratives non exécutées**. Elles couvrent compatibilité historique, doubles résultats, exclusivité des gardes, route coupée, interception partielle, manque de réserve, transit neutre, accusation non attribuée, retrait, sauvegarde refusée, horloge et import incompatible.

La tranche sera dite intégrée quand le joueur pourra gagner une bataille admissible, installer une garde réelle, recevoir un lot, subir une crise motivée, puis stabiliser ou quitter le site avec des conséquences persistantes. Il faudra qualifier les deux branches de sortie, un rechargement intermédiaire et un conflit d'onglets ; parcourir réellement la carte et la scène de terrain ; examiner les assets et commandes concernés. Une vérification de liens ou du JSON ne valide aucune de ces actions.

**Ce lot s'arrête à la conception approfondie.** Les passerelles entre sauvegardes, l'occupation jouable, les quatre opérations, les assets et l'exécution des recettes restent ouverts et sont suivis par les douze travaux ci-dessus.
