# INT-02 — La halte qui ne reçoit plus · R7

**8 décembre 2026 — conception originale, non implémentée.** Parent documentaire inspecté : **364e21fa65ea3c738f3219e7df5773260cd69c5a** ; code de référence : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Le [parcours structuré](INT02-PARCOURS-R7-20261208.json) décrit huit moments jouables ; les [huit recettes](INT02-SCENARIOS-R7-20261208.json) restent **non exécutées**. Aucun niveau, raccord de sauvegarde ou asset n’est livré ici.

## 1. Promesse : chasser pour tenir un poste

Un poste occupé conserve sa garnison et ses réserves, mais son berceau de manutention est immobilisé. Les arrivants peuvent encore franchir le seuil et remettre un petit objet à la main. Les chargements lourds restent dehors ; employer la dernière équipe de garde au déchargement affaiblirait réellement le poste. Le joueur voit le bras arrêté, une charge sécurisée au sol et le technicien qui refuse de travailler sous tension. La panne appartient à cette installation originale ; elle ne réécrit aucune victoire historique.

Un rapport reçu situe une barge hostile susceptible de transporter une cartouche compatible retirée du poste. Cette piste autorise une recherche située, pas la création de l’objet ni un droit de saisie. Le chasseur doit identifier la coque, réussir l’interception, pénétrer à bord face à l’équipage réellement présent, constater ce qu’elle contient et choisir ce qu’il ramène. Il peut préserver le transport pour une prise future, neutraliser la menace par sabotage ou sauver son groupe en laissant l’objectif.

L’enjeu dépasse le chargement : partir avec les meilleurs gardes retire des personnes au poste ; couper les communications ennemies change ce que leur réserve apprend ; saborder ferme la possibilité d’exploiter la coque. Revenir avec la cartouche sans technicien disponible laisse le berceau arrêté. Une réussite complète demande de combattre, transporter, recevoir et remettre en fonction, sans distribuer une victoire globale à chaque étape.

Cette opération n’ajoute ni mission aux 68 missions, ni personnage canonique, ni rang. Elle préserve L-01 à L-10, les quêtes biomask et les arcs de loyauté. Les rôles locaux ci-dessous restent des rôles originaux ou des individus déjà présents dans le roster.

## 2. Socle vérifié et raccords nécessaires

| Source inspectée dans le parent | Ce qu’elle permet d’affirmer | Frontière pour INT-02 |
| --- | --- | --- |
| [Conquest V1](../../../app/game/systems/clanWarConquestV1.ts), `applyConquestMissionResultV1` | Résultat recevable appliqué à son point, conséquences et reçu propres ; régions capturées verrouillées. | L’état du poste doit posséder son raccord d’occupation ; aucune reprise d’une victoire déjà réglée. |
| [Front V85](../../../app/game/systems/clanWarV85.ts), `warOrderIssueV85`, et [convois V105](../../../app/game/systems/clanWarConvoyRouteV105.ts), `warConvoyRouteIssueV105` | Ordres, personnes, stocks locaux et étapes terrestres contrôlées sont vérifiés dans leur domaine. | Le convoi hostile spatial n’est pas un trajet V105 renommé. S/M/I, RAV d’exercice et cargaison matérielle ne se convertissent pas. |
| [Conseil V147](../../../app/game/systems/clanWarCouncilReviewV147.ts), `buildWarCouncilAuditV147` | Dossiers issus de rapports vérifiés ; sortie explicitement sans mutation de campagne. | Présenter un dossier ne livre pas une pièce et ne change pas le propriétaire d’un territoire. |
| [Combat spatial piloté](../../../app/game/systems/clanShipSpaceBattleV1.ts), `spaceBattleResultV1` | L’arrimage offensif produit `boarding-attack` avec classe cible et graine. | Détruire l’ennemi à distance ne crée ni intérieur visité ni butin. |
| [ClanShipBoardingHandoffV1](../../../app/game/ClanShipBoardingHandoffV1.tsx) et [ClanShipSpaceEncounter](../../../app/game/ClanShipSpaceEncounter.tsx) | L’issue réelle à pied rejoint le règlement de rencontre ; les ordres sont confirmés un par tour. | Le caller signale une séquence partiellement avancée si la vue disparaît. Il manque le raccord durable propre à cette intégration. |
| [Abordage V1](../../../app/game/systems/shipBoardingV1.ts), `createShipBoardingV1`, `shipBoardingOutcomeV1` | Classe, graine, entrée, segments, vagues, objectifs et chef viennent du véritable hôte ; succès offensif signifie `captured`. | Ce mot ne signifie ni acquisition personnelle, ni cargaison reçue ; les récompenses du modèle de mission ne sont pas réattribuées. |
| [Rencontres de route](../../../app/game/systems/spaceTravelBoardingV1.ts), `drawSpaceTravelContactV1` | Un contact hostile donne une défense ; l’offensive provient des contacts passants. | INT-02 ne transforme pas un hostile en offensive de route pour bénéficier d’un autre propriétaire de reprise. |
| [Acquisition V89](../../../app/game/systems/shipAcquisitionV89.ts), `normalizeShipAcquisitionAuthorityV89` | L’autorité dépend du candidat R2-M021, de moyens consommés et d’un accord attesté. | Cette autorité ne peut pas être rebaptisée reçu de prise ennemie. |
| [Incidents](../../../app/game/systems/clanShipIncidents.ts), `actClanShipIncident`, et [diagnostic](../../../app/game/systems/clanShipMaintenanceDiagnostics.ts), `readClanShipRelayDiagnostic` | Actions physiques contextualisées ; diagnostic lié à son installation et à l’instantané de rencontre. | R2-OPS-B02 n’est ni une fabrique de pièces ni le réparateur générique du nouveau poste. |

La [PR #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) est distincte du parent, observée ouverte à **ccc8a2fe3eef6db16cdea41c32c177e65c214e2a**. Son [rapport primaire V15](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/ccc8a2fe3eef6db16cdea41c32c177e65c214e2a/docs/ship-boarding-v15-validation-20261208.md) décrit une préparation commune et le raccord GameClient : route, marques, journal, roster et retrait du checkpoint sont préparés ensemble ; résultat annoncé après écriture confirmée ou réconciliation exacte. Le contact capturé et l’engagement V3 sont contrôlés. Un captif sauvé peut être journalisé sans être recruté.

Ces acquis prolongent les continuités V13/V14 décrites dans [SYS-19 R6](SYS19-ABORDAGE-SABOTAGE-PRISE-EXTRACTION-R6-20261208.md) : même combat, décision, retour, sas et séparation, avec portage partagé. La continuité V14 reste qualifiée pour son hôte offensif de route ; la préparation V15 traite les rencontres de route selon ses propres gardes. Ces contrats ne règlent pas automatiquement le combat piloté retenu ici, la garde d’une prise ou le fret. Les preuves de callbacks et du writer, le banc navigateur logiciel avec poses contrôlées et une campagne entière jouée restent trois portées distinctes ; R7 ne rejoue aucune de ces validations.

**Admission bloquée jusqu’au raccord** : INT-02 part d’un vrai `boarding-attack` du combat piloté. Le propriétaire de la rencontre reste responsable de son règlement ; les champs matériels doivent rejoindre les propriétaires retenus, avec reprise qualifiée. Aucun journal concurrent ni appel au résultat abstrait de substitution ne fait semblant d’avoir joué l’abordage.

## 3. Préparer une opération finie

L’offre relit le poste, le contrôle actuel, les personnes disponibles, l’identité de l’opération et le transport admis. Une occupation historique ne suffit pas à autoriser cette scène. La première tranche isole une barge du convoi ; sa composition périphérique demeure hors simulation et n’accorde aucun renfort. Classe et graine sont conservées ; une classe remplacée par fallback ne devient pas une identité de prise.

Le responsable montre les réservations déjà engagées. Le technicien garde son poste ou annonce son indisponibilité ; l’envoyer comme garde de prise interdit simultanément sa prestation. Un acolyte ne rejoint le groupe qu’après affectation, présence et aptitude constatées. Un captif n’existe que s’il a été effectivement instancié. La garnison laissée au poste, les vagues natives, le chef et les personnes embarquées restent des ensembles identifiés, sans recrues apparues entre deux écrans.

La réserve ennemie puise dans le budget d’acteurs de l’instance admise. Affecter un acteur à une cellule ne le duplique pas dans une vague ; les déclencheurs et progressions natifs restent conservés. Une unité réservée derrière une porte n’est pas encore arrivée. Passer de discret à frontal ne renouvelle ni adversaires, ni munitions, ni ressources de soin.

Le briefing affiche trois informations utiles : ce qui manque au berceau, ce qui a réellement été reçu sur la barge, et ce que le transport peut accepter. Les services E, F2 et H du [voyage R5](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) ne deviennent pas transporteurs de fret, de montures ou d’autres passagers, ni remorqueurs. Sans transport matériel admis, la branche de récupération reste indisponible ; le joueur peut différer sans dépense nouvelle.

## 4. Huit espaces et trois façons de les traverser

| Espace | Usage et lecture | Contraintes à qualifier |
| --- | --- | --- |
| S01 · Cour du poste | Départ, réservations, constat des gardes présents. | Passage de retrait conservé ; personnel et mobilier occupent réellement l’espace. |
| S02 · Aire manuelle | Embarquement puis remise des petites charges, même berceau arrêté. | Capacité de réception limitée ; aucune décharge lourde autorisée par le seul atterrissage. |
| S03 · Fenêtre d’interception | Combat piloté et arrimage sur la coque identifiée. | Distance, exposition, intégrité et conditions natives de grappin. |
| S04 · Insertion de coque | Ancre native `world.spawn`, préparation et retour proposé au sas. | Le retour V13 à l’insertion doit être raccordé ; l’extraction historique en queue n’est pas confondue avec elle. |
| S05 · Coursive de service | Angle mort, relais local, détour lisible. | Seuil vers soute incompatible avec un corps porté ; détour par commandement proposé. |
| S06 · Soute du lot | Identifier, décrocher, sécuriser ou laisser l’original. | Voie large vers le sas ; charge volumineuse exclue du passage technique. |
| S07 · Commandement | Ancre d’arène native, chef et console proposée. | Objectifs obligatoires conservés ; sortie large et détour signalés avant armement. |
| S08 · Berceau du poste | Installation, essai et capacité réellement remise en service. | Arrêt sûr, place du technicien, zone d’essai et dégagement de sortie. |

Les connexions sont décrites dans le catalogue. Le trajet chargé principal relie S06 à S04 ; le trajet de secours pour un corps passe par S07, S05 puis S04. La petite trappe S05–S06 sert au chasseur admissible, jamais à faire passer un corps par téléportation. Si le détour n’est pas physiquement libre, le joueur sécurise une position ou renonce ; aucun passage ne s’invente à la fermeture du sas.

Les mesures seront dérivées du contrôleur de chaque scène : volume du chasseur équipé, charge, corps porté, appuis, hauteur libre, pente, virage, portée du geste et champ de caméra. Les unités spatiales de la bataille et celles du niveau à pied restent séparées. Aucun mètre canonique ni exemple Homeworld n’est recopié. Connexité du catalogue, collisions, franchissement animé et lisibilité demandent des preuves différentes.

| Approche | Engagement et actions propres | Coût et limite durable |
| --- | --- | --- |
| Prélèvement discret | S04–S05–S06 ; écouter, exploiter la ronde observée, couper le relais avant émission, identifier la cartouche. | Détour et charge restreinte ; gardes contournés vivants. Les objectifs et le chef de l’hôte ne sont pas supprimés. |
| Prise d’assaut | S04–S06–S07 ; ouvrir la voie large par le combat, tenir le seuil, garder une coque intacte. | Blessures et alerte ; prise proposée seulement avec garde durable, accord et moyens d’acheminement. |
| Neutralisation par sabotage | Relever la sortie, sécuriser ce qui peut l’être, atteindre S07 puis armer selon les gardes natifs. | Retour sous pression, coque et biens laissés exposés ; saborder n’assure pas le rétablissement du poste. |

La première approche diminue l’exposition périphérique, la deuxième investit des personnes pour conserver la coque, la troisième accepte sa perte. Le choix reste révisable tant que ses actes ne sont pas engagés ; une alarme reçue, une blessure, une cartouche déposée ou un sabotage armé ne disparaît pas quand l’intention change.

## 5. Six phases, exactement huit moments jouables

### Phase 1 — Comprendre ce qui tient encore

**M01 · Devant le berceau arrêté, en S01.** Le joueur inspecte le dommage depuis la zone sûre, suit le technicien jusqu’au point utile et choisit qui quittera le poste. Il peut déléguer moins de gardes et accepter davantage de risque à bord. Le passage manuel est essayé sans charge dangereuse avant toute pression. Responsable : « Le seuil tient. Le berceau ne prend plus rien. » Technicien : « Rapporte la bonne cartouche. Je vérifierai le montage. » Le diagnostic fixe une compatibilité à contrôler, pas une récompense promise.

### Phase 2 — Obtenir une entrée réelle

**M02 · Accrocher la bonne barge, en S03.** À partir de S02, le transport admis rejoint la fenêtre ; les coûts et personnes restent ceux de ce départ. Le joueur identifie la cible, manœuvre sous le feu et tient les conditions natives du grappin. Il peut rompre le contact ou détruire la coque, avec les pertes correspondantes. Seul `boarding-attack` autorise l’entrée offensive prévue. Pilote ou acolyte présent : « Si tu veux son chargement, garde la coque. » L’invitation à aborder n’accorde encore aucun objet.

### Phase 3 — Ouvrir un chemin et choisir un original

**M03 · Lire la ronde depuis S04.** Le joueur observe la coursive, le pont large et le retour. Il peut laisser passer un garde, neutraliser celui qui ferme la voie ou prendre le pont sous le feu. Un relais affiche seulement le message effectivement reçu : « Bruit dans la coursive. Contrôlez le seuil. » Le couper avant émission empêche cette transmission ; après réception, la cellule garde le lieu observé et son ancienneté. Les ennemis cherchent depuis ces faits, sans connaître la position actuelle du chasseur à travers les cloisons.

**M04 · Décrocher la cartouche, en S06.** La caisse aperçue depuis l’entrée peut être vide, endommagée ou incompatible selon l’état admis. Le joueur lit ses marques, expose son support, libère ses fixations et place l’original dans la charge autorisée. Un acolyte peut tenir un angle s’il est réellement présent ; il ne charge pas automatiquement tout le décor. « Celle-ci porte notre marque. Le logement est intact. » En cas de provenance insuffisante, la pièce reste sous garde pour décision recevable ; le texte du briefing n’autorise pas sa consommation. Un captif rencontré pose un arbitrage matériel supplémentaire.

### Phase 4 — Décider ce que devient la coque

**M05 · Tenir le commandement, en S07.** Les objectifs et le chef restent ceux de l’hôte ; une entrée discrète ne saute pas leur règlement. Le joueur neutralise la résistance exigée puis décide : conserver, saborder selon les gardes natifs ou se retirer avec ce qu’il a réellement sécurisé. « La passerelle est prise. Qui reste la tenir ? » Sans garde apte, un `captured` reste une victoire tactique. Armer demande la console accessible ; désarmer impose le contre-geste natif et ne répare pas les brèches apparues. Rien ne déplace la cartouche restée dans la soute.

### Phase 5 — Revenir avec les présents

**M06 · Repasser le sas S04.** Le joueur choisit entre le pont large et le détour réellement libre, couvre le groupe, dépose une charge si elle empêche le secours et revient chercher une personne si le temps et le monde le permettent. Le portage partagé V13 accepte un seul corps : acolyte ou captif. Le poste de soin et ses consommations restent dans leur propriétaire. « Pose la caisse. Il ne passera pas seul. » Le sas compte les embarqués physiques ; sa fermeture et la séparation sûre ne sont pas un bouton de retour au poste. Un sabotage continue selon son compteur natif jusqu’à la condition terminale.

### Phase 6 — Recevoir, puis faire fonctionner

**M07 · Remettre en S02.** À l’arrivée réelle, le réceptionnaire présent vérifie l’original, l’état, l’espace et l’autorisation. Il peut accepter la cartouche et refuser le reste faute de capacité. « La pièce est reçue. Le blessé attend un poste libre. » La réception d’un objet ne vaut pas admission médicale, recrutement du captif ou rentrée de toute la coque. Les témoins remettent leurs observations connues ; chacun conserve ce qu’il a personnellement reçu, même si le relais tombe ensuite.

**M08 · Réarmer le berceau en S08.** Après admission, le joueur sécurise l’énergie, place la cartouche et aide le technicien disponible à verrouiller le montage. Les outils et personnes quittent la zone d’essai. Un mouvement à vide puis l’essai autorisé montrent la capacité obtenue ; un défaut maintient la restriction avec ses coûts acquis. « Le mouvement tient. Une charge à la fois, jusqu’au prochain contrôle. » Cette limite est calculée par la future qualification de service, sans valeur chiffrée inventée. Le joueur retourne en S01 constater les postes réellement tenus.

## 6. Remises, occupation et quatre issues

Chaque original conserve provenance, lieu, détenteur et état. La réservation n’est pas le transfert. Une réception écrit ensemble l’effet local et son reçu ; l’accusé permet ensuite à la source de clôturer. Si l’accusé se perd, la destination garde son objet et la source réconcilie le même transfert, sans remboursement ni second exemplaire. Un retour ultérieur constitue un nouveau trajet. Les contrats viennent de [SYS-09 R3](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) et [SYS-11 R3](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md).

La prise éventuelle a sa propre garde durable : responsables présents, personnes réservées, coque localisée et moyens de tenue. Elle doit être confirmée **avant** le retrait de l’archive tactique qui en constitue encore la seule preuve récupérable. Titre, équipage, propulsion, remorquage et réception restent des obligations distinctes. Une coque déjà reçue reste reçue si le remorqueur est perdu pendant son retour ; cette perte ouvre son bilan propre sans reprendre la livraison. Le convoi final est un transport matériel proposé, distinct des services E/F2/H.

Le bilan plein exige aussi de solder le manifeste requis : personnes et biens attendus sont reçus ou confiés à une garde recevable. Une affectation volontaire de garde de prise, effectivement reçue chez son propriétaire, n’est pas un abandon ; les soins après réception peuvent rester ouverts. Le manifeste engagé ne peut pas être réduit après une blessure pour masquer un absent. Si le berceau fonctionne mais qu’un compagnon attendu reste sans réception ni garde recevable, le bilan est partiel et la réparation acquise est conservée.

| Issue | Bilan matériel et humain | Conséquence du poste |
| --- | --- | --- |
| Pleine | Retour recevable, cartouche reçue puis consommée une fois, opérateur présent, essai réussi et manifeste requis soldé par réception ou garde recevable. | Capacité qualifiée rouverte. La garde reprend après retour physique et reprise de poste confirmée, ou relève recevable ; présence et convalescence restent distinctes. Aucun territoire ni rang gagné automatiquement. |
| Partielle | Menace neutralisée, original reçu ou personnes sauvées, mais service incomplet ou personne/bien requis encore sans réception ni garde recevable. | Fonction réellement restaurée conservée, même avec retour humain incomplet ; sinon service limité ou arrêté. Stockage et soins gardent leurs capacités. Un sabotage réussi peut appartenir à cette issue. |
| Renoncement ou différé | Départ non engagé, retrait natif ou retour volontaire ; coûts déjà consommés et biens réellement déposés conservés. | Poste inchangé dans ses fonctions prouvées. Nouvelle tentative seulement si les moyens et l’état du monde l’autorisent. |
| Défaite selon le mode | Perte native réglée ; morts confirmés, absents et personnes laissées restent distincts. Aucun captif automatiquement recruté. | Vulnérabilité selon les gardes réellement manquants et faits transmis ; aucune conquête annulée ni résurrection déclenchée par ce chapitre. |

Les conséquences d’occupation suivent [SYS-05 R1](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md) : service, garde, réserves et contrôle sont séparés. Réquisitionner un lot sans accord ou sacrifier un tiers peut nourrir un dossier selon [SYS-06 R1](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md), après transmission recevable. Une rumeur hostile n’identifie pas automatiquement un Bad Blood. [SYS-17 R2](SYS17-ALERTES-RECHERCHE-R2-20261208.md) garde la différence entre observation, émission, réception et recherche.

Les horloges restent distinctes : simulation tactique, tour de guerre et événements de campagne. Fermer le jeu ne termine ni réparation, ni siège, ni traitement. Un terminal durable est reconnu même sans monde reconstructible ; une action physique inachevée attend son monde compatible. Données futures, étrangères ou incohérentes sont préservées et refusées sans les remplacer par une opération neuve.

## 7. Production, première tranche et acceptation

L’art doit rendre visibles le berceau arrêté, le seuil manuel, les fixations de la cartouche, le relais, les voies chargées et la zone interdite d’essai. Les animations couvrent inspection, déverrouillage, dépôt sûr, reprise de charge, aide à une personne, passage du sas et réaction à un essai raté. Elles doivent respecter les collisions et la place des mains. Les sons distinguent transmission partie, réception locale, verrou mécanique et alarme de sabotage ; sous-titres, pictogrammes et contrastes doivent porter la même information. Aucun son entendu ne prouve à lui seul un reçu persistant.

La première tranche vise une seule classe et graine vérifiées, un poste, une cartouche originale, une équipe finie et le trajet manuel. Elle commence par apprentissage sûr du seuil et de la charge, puis ajoute combat, relais et retour sous pression. La prise de coque reste fermée tant que garde et acheminement ne sont pas qualifiés. Les trois approches et quatre issues doivent ensuite employer la même instance ; elles ne sont pas démontrées par quatre menus séparés.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| INT02-R7-01 | P0 | Fixer l’admission poste–combat piloté–abordage et le propriétaire du règlement durable. | SYS05-R1-01, SYS19-R6-01, SYS02-R5-01 | Hostile identifié, vrai boarding-attack, révisions et reprise liés ; aucun contact de route requalifié ni second journal. |
| INT02-R7-02 | P0 | Monter les huit espaces et relier les trois approches au retour chargé. | INT02-R7-01, SYS19-R6-02, SYS11-R3-02, SYS02-R5-03 | Huit moments jouables sur un monde cohérent ; corps et charge passent les alternatives admises avec preuves distinctes du graphe. |
| INT02-R7-03 | P0 | Relier la réserve finie, les messages reçus et les objectifs natifs aux décisions de coque. | INT02-R7-02, SYS17-R2-03, SYS17-R2-06, SYS19-R6-04, SYS19-R6-05 | Aucun renouvellement d’acteurs ; relais coupé après réception sans amnésie ; chef et sabotage réglés par leur vrai hôte. |
| INT02-R7-04 | P0 | Enchaîner garde, extraction, réception partielle et remise au technicien. | INT02-R7-03, SYS19-R6-06, SYS19-R6-07, SYS19-R6-08, SYS09-R3-06, SYS11-R3-03, SYS11-R3-05 | Portage unique, garde durable avant retrait d’archive, reçu destination avant accusé, réparation sans pièce ou opérateur refusée. |
| INT02-R7-05 | P0 | Clore les quatre bilans avec occupation, transport final et reprise de terminal. | INT02-R7-04, SYS05-R1-08, SYS19-R6-09, SYS19-R6-10, SYS02-R5-08, SYS06-R1-03 | Coque reçue conservée malgré perte du remorqueur ; morts, absents, coûts et obligations localisés ; terminal sans monde reconnu une fois. |
| INT02-R7-06 | P1 | Qualifier les huit recettes et la présentation du parcours intégré. | INT02-R7-05, SYS19-R6-11, SYS11-R3-11, SYS02-R5-10 | Résultats sur SHA nommé ; captures, essais chargés, commandes et revue artistique séparés ; aucun test conçu annoncé exécuté. |

La réception documentaire vérifie les identifiants, les liens, les symboles et la cohérence du parcours. Elle n’établit ni franchissabilité réelle, ni équilibre, ni cadence, ni disponibilité campagne. La sortie de production exige les huit recettes sur une révision intégrée, le bilan de chaque approche et la justification visible de toute restriction restante.
