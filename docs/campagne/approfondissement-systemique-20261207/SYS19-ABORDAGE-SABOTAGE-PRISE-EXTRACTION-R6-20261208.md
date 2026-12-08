# SYS-19 — Abordage, sabotage, prise et extraction · R6

**8 décembre 2026 — conception originale à implémenter.** Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c** ; code de référence : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Ce chapitre approfondit la [fiche SYS-19](19-abordage-infiltration-sabotage-extraction.md). Les [quatre opérations](SYS19-OPERATIONS-R6-20261208.json) sont des données de conception ; les [douze recettes](SYS19-SCENARIOS-R6-20261208.json) restent non exécutées. Aucun combat, asset ou transfert supplémentaire n’est livré par R6.

## 1. Ce que l’abordage doit mener jusqu’au bout

L’objectif est une opération dont le joueur comprend les engagements et les issues : approcher une coque identifiable, entrer par un passage réel, accomplir ou abandonner un objectif, puis régler le sort de chaque personne et bien. Une passerelle tenue, un prisonnier libéré et une caisse déplacée sont trois faits différents. Le retour peut sauver le groupe sans obtenir l’objectif, rapporter une preuve sans son contenant, ou laisser une coque sous garde sans pouvoir l’emmener.

Le système conserve les priorités de la bible, L-01 à L-10, les 68 missions, les 40 quêtes biomask et les arcs de loyauté. Les quatre situations ci-dessous sont **originales**, sans nouvelle espèce, autorité canonique ou scène de film prétendument reproduite. Les huit installations du vaisseau personnel restent celles du jeu ; elles ne servent pas à inventer le plan d’une coque ennemie. La présence d’un pont nommé « trophées » ne prouve aucun prélèvement reçu.

## 2. Audit : main et branche d’abordage ont des portées différentes

| Source inspectée | Contrat observé | Limite pour le nouveau cycle |
| --- | --- | --- |
| [shipBoardingV1](../../../app/game/systems/shipBoardingV1.ts), `createShipBoardingV1` | Intérieur déterministe par direction, classe résolue, graine et nom ; segments, dangers et extraction dérivés du niveau. | Le plan généré n’établit pas à lui seul un trajet chargé, un ascenseur dynamique ou une épave visitable. |
| Même module, `shipBoardingOutcomeV1` | Succès offensif → `captured`, succès défensif → `repelled` ; violations distinctes comptées par leur ID. | Ces résultats ne donnent ni titre de coque, ni prisonniers supplémentaires, ni nouveau droit de trophée. |
| [huntCustomLevelV1](../../../app/game/systems/huntCustomLevelV1.ts), `validateHuntCustomLevelV1` | Validation du terrain personnalisé et de ses liens au vrai hôte de mission. | Les règles de boss, vagues et honneur gardent leur propriétaire ; la validation de forme ne joue pas le parcours. |
| [ShipBoardingV1](../../../app/game/ShipBoardingV1.tsx) de main | Briefing, chasse, débrief ; callback final protégé localement contre un second appel. | Ce verrou de composant n’est pas une garantie durable après rechargement. La continuité V14 appartient encore à une branche distincte. |
| [spaceTravelBoardingV1](../../../app/game/systems/spaceTravelBoardingV1.ts), `pendingSpaceTravelContactV1`, `resolveSpaceTravelContactV1` | Contact dérivé du propriétaire, voyage et route ; réponse liée à ce contact ; résolution avance une étape et propose le règlement des marques. | La progression d’une étape consigne le contact natif ; elle ne décrit pas une livraison de biens ou la propriété de la coque rencontrée. |
| [GameClient](../../../app/game/GameClient.tsx), `settleSpaceTravelContactV1`, `concludeSpaceTravelBoardingV1` | Route et marques confirmées ensemble avant annonce ; résultat refusé conservé pour réessai. | La conservation en mémoire d’un résultat main ne doit pas être présentée comme l’archive complète V14. |
| [ClanShipBoardingHandoffV1](../../../app/game/ClanShipBoardingHandoffV1.tsx), `shipBoardingToEncounterOutcomeV1` | Raccord avec le combat spatial piloté et conversion vers victoire, défaite ou retrait. | La défense et les autres hôtes ne reçoivent pas automatiquement le propriétaire de sauvegarde des rencontres offensives de route. |
| [shipAcquisitionV89](../../../app/game/systems/shipAcquisitionV89.ts), `normalizeShipAcquisitionAuthorityV89`, `shipAcquisitionOwnedHullV89` | Acquisition personnelle liée au candidat R2-M021, aux moyens et à l’accord attestés. | Ce reçu est strictement lié à son candidat ; il ne peut pas être rebaptisé reçu de prise d’un navire hostile. |

Le module V1 utilise les mécaniques des missions hôtes, avec récompenses de base et bonus d’honneur remis à zéro dans le montage d’abordage. Le propriétaire spatial règle sa propre issue. R6 ne réintroduit pas les récompenses de mission du modèle, ne transforme pas la marque de commandement affichée en objet gratuit et ne généralise pas son déshonneur à toutes les juridictions.

### Acquis V13/V14 à raccorder

La [PR #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), observée ouverte à **1b3e33bdbf5eb41005ea03489dae8cef4325253b**, possède déjà un retour bien plus avancé que main. Les [rapports V13](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1b3e33bdbf5eb41005ea03489dae8cef4325253b/docs/ship-boarding-v13-validation-20261208.md) et [V14](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1b3e33bdbf5eb41005ea03489dae8cef4325253b/docs/ship-boarding-v14-validation-20261208.md) ont été lus directement. Leurs tests restent leurs preuves datées ; aucun n’est rejoué ou compté dans R6.

V13 maintient le même Canvas, les cerveaux ennemis, projectiles, blessures, couverts et passagers pendant combat, décision et retour. Armement à la console, désarmement physique de **5,5 secondes**, avaries, vannes, vrai sas d’insertion et poussée jusqu’à distance sûre sont déjà raccordés. Le compteur continue jusqu’au dégagement prévu. L’opération de désarmement n’efface pas les brèches apparues.

V14 étend le champ existant `spaceBoardingResumeV4` à une enveloppe version 3 dès le combat initial des rencontres offensives de route qui possèdent ce propriétaire. Première écriture à temps zéro, configuration engagée, refus d’écriture bloquant la simulation, décision durable puis retour : R6 n’en construit pas une seconde version. Les enveloppes historiques 1/2 et les hôtes non concernés conservent leurs chemins. Navigation globale, ascenseurs dynamiques, prises, remorquage, épaves, campagne navigateur complète et art final restent des chantiers séparés.

## 3. Préparation et entrée : identifier avant d’engager

La préparation relit propriétaire de campagne, voyage/contact ou bataille source, coque attaquée ou défendue, classe, graine, insertion et règle de mode. Un libellé identique n’est pas une identité d’opération. Le fallback de classe existant reste un comportement historique explicite ; un nouvel engagement matériel ne doit pas fabriquer une identité de prise à partir d’une classe inconnue silencieusement remplacée.

Le plan présente objectif, entrée, retour, personnes admises et moyens réellement disponibles. Un compagnon affecté mais encore au poste de soins n’est pas à bord. Un hound, une monture ou un captif de Réserve n’apparaît pas dans la coque parce qu’un autre mode sait le simuler. Les besoins de charge, protection et contrôle des armes rejoignent les propriétaires SYS-04/SYS-08 ; un nouveau gadget n’accorde aucune immunité générique aux alarmes.

Les différentes approches ont leurs conditions : accostage autorisé, interception, brèche ou accès discret. Le choix futur doit produire le passage correspondant, sa consommation et son ancre. Une animation de grappin ne certifie pas l’arrimage. Changer d’approche avant engagement revalide le plan ; une fois entré, on conserve le monde et les dépenses acquises. Renoncer au briefing d’un hôte qui l’autorise ne vaut pas règlement d’un combat jamais joué.

Les [voyages R5](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) restent responsables de la route et du rendez-vous spatial. Reprendre après interception ne place pas le joueur directement dans la soute : approche, arrimage et accès restent nécessaires. Une coque bloquée au signal de détresse ne suit pas le joueur dans son transport de secours.

## 4. Infiltration, combat et information reçue

La furtivité et l’assaut utilisent les mêmes corps et objets. Détruire un capteur, être aperçu, entendre un tir, recevoir un message et identifier un agresseur sont des événements distincts. La [mémoire des alertes R2](SYS17-ALERTES-RECHERCHE-R2-20261208.md) précise les réseaux à produire autour des observations natives : un témoin ne transmet que ce qu’il sait, à un récepteur réellement joint.

Couper un relais avant émission peut empêcher un message ; le couper après réception ne retire pas l’information acquise. La disparition d’un témoin ne restaure ni caméra détruite ni blessure. La recherche doit conserver lieu et ancienneté connus, sans suivre un joueur camouflé à travers les cloisons. Un ennemi sur une passerelle ne bloque pas fictivement la coursive inférieure.

Les renforts futurs viennent d’une réserve identifiée et d’un point d’entrée accessible. Leur réservation ne constitue pas leur arrivée ; un sas fermé peut les retenir sans produire une vague à l’intérieur. Le combat ne remet pas cette réserve à neuf lors d’un passage furtif/frontal. Il faut distinguer ces extensions des vagues natives du niveau et conserver leur progression lorsqu’elles existent déjà.

Le joueur peut raccourcir son objectif pour protéger l’équipe, se retirer sans butin ou reprendre un passage après avoir sécurisé un ennemi réel. Un garde contourné reste vivant ; une porte fermée n’est pas un kill. Les faits d’honneur sont rapprochés dans [SYS-06](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md), avec leurs témoins et pièces, sans condamnation automatique fondée sur une simple alarme ou une population supposée.

## 5. Objectifs, personnes et fret : plusieurs preuves de sortie

Chaque objectif indique son origine, son acte nécessaire et son effet autorisé. Lire un terminal peut fournir une information reçue sans déplacer son support ; emporter le terminal demande une nouvelle capacité physique. Un objet trouvé possède son détenteur, sa quantité, son unité et son emplacement. Une prime de combat, une propriété récupérée et un trophée prélevé ne sont pas trois présentations interchangeables du même résultat.

Sur la branche d’abordage, acolytes et captif sont les véritables corps déjà instanciés. La présence du captif original dépend de sa classe et de sa soute admissible ; on ne le déduit ni d’un nom de navire, ni de crânes dessinés. La partition finale des personnes conserve sauvés, manquants et décès constatés. Explosion, absence et abandon ne fournissent pas, à eux seuls, un certificat de décès ou un recrutement.

Un seul emplacement de portage natif est partagé entre acolyte et captif. Le joueur doit approcher, respecter support et visibilité, puis déposer ou transférer réellement avant de prendre un autre corps. Le soin natif peut relever un acolyte et libérer ce portage ; le budget consommé doit rester attesté. R6 ne remplace pas ce soin par une stabilisation fictivement universelle et ne crée pas une recharge pendant le retour.

Le fret futur exige une route praticable avec sa charge. Une caisse passée entre les portes doit encore atteindre le transport et être reçue. Laisser un colis devant le sas ne l’ajoute pas à l’inventaire. Une personne debout et un objet porté ne consomment pas arbitrairement le même type de place ; leurs contraintes doivent être mesurées séparément. L’évacuation partielle garde chaque élément restant localisé ou explicitement incertain.

Les [politiques corporelles R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md), les [filières de biens R3](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) et les [services d’accueil R3](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) poursuivent le cycle après le sas. Un passager débarqué n’est pas déjà soigné ; un captif sauvé ne rejoint pas automatiquement le roster.

## 6. Sabotage, contre-ordre et compte à rebours

Un mécanisme de sabotage possède son dispositif, son poste d’interaction, son état initial, sa consommation, son mode d’armement et son issue réelle. Le choix dans un panneau prépare une intention ; le geste admissible à la console engage le dispositif. Une interruption avant confirmation conserve les dépenses réellement produites par le moteur, sans annoncer un réacteur armé par une simple sélection.

Le trajet de fuite doit être qualifié avant de proposer un nouvel agencement : corps chargé, étages, portes, appuis, dangers et moyens disponibles. Le chronomètre natif n’est pas remplacé par une durée inventée à partir du nombre de salles. Les nouveaux profils demandent des mesures de traversée, avec marge de décision explicitée et cas de blessure. Ce sont des travaux d’équilibrage, pas une autonomie de survie canonique.

Un incident après armement peut dégrader la route. Le joueur utilise seulement les vannes, passages et contre-ordres réellement disponibles. Aucun ascenseur ne devient opérationnel parce qu’il serait utile au scénario ; aucun couloir de secours ne surgit après coup. Si la sortie est devenue impossible, l’issue suit le mode et les faits. On ne prolonge pas discrètement le compteur pour transformer une perte en réussite.

Dans V13/V14, le désarmement à la même console demande son maintien natif de 5,5 secondes ; le temps et les dangers continuent pendant ce geste. Réussir laisse les avaries existantes, les soins dépensés et le retour à accomplir. Échouer ou relâcher ne rembourse pas les frames écoulées. Une pause confirmée suspend la simulation selon son propriétaire ; le temps civil hors application n’arme ni ne désarme le dispositif.

Le départ exige le vrai sas, le bon plancher, les passagers comptabilisés et les interactions prévues. Fermer la trappe protège les embarqués selon le contrat natif mais ne prouve pas encore la séparation sûre. La poussée et la distance de sécurité suivent leur moteur ; les dégâts de coque ne disparaissent pas dans la cinématique. Celle-ci montre destruction, coque épargnée ou issue partielle selon le résultat confirmé.

## 7. Tenir une coque, obtenir une prise, la déplacer

Le terme `captured` de main décrit une issue offensive. Pour une future prise exploitable, distinguer **contrôle local, garde des personnes/biens, recevabilité du droit, aptitude du bâtiment et livraison**. Aucun de ces états ne découle automatiquement d’un titre de débrief. La prise proposée garde l’identité de la coque et les blessures ou dommages subis pendant l’opération.

La garde vérifie quels postes sont réellement tenus, qui peut agir et quels compartiments restent dangereux. Le sort d’un équipage se traite par acteurs attestés ; ni disparition collective ni recrutements gratuits. Le dossier de prise reçoit les événements nécessaires à l’autorité du jeu, puis une décision explicite. Une contestation garde la coque indisponible pour une autre acquisition, sans effacer le contrôle réellement acquis ni créer une seconde instance.

Le reçu personnel R2-M021 de V89 est lié à son candidat historique et à ses preuves de moyens/accord. Il n’est pas réutilisable en changeant `shipId`. La future prise demande son raccord au propriétaire approprié, avec identité, droits accordés et limites. Une autorisation de pilotage peut rester distincte du titre ; un bien confié ne devient pas une récompense.

Déplacer la coque exige propulsion viable, commande, personnel disponible et destination admissible. Sinon, proposer garde située, réparation, remorquage qualifié ou retrait documenté. Un remorqueur doit rejoindre la cible, s’attacher, parcourir une route compatible et être reçu ; son coût ne téléporte pas la coque. Une station non mobile garde sa nature de station.

Après livraison acquise, le retour du remorqueur constitue une obligation distincte. Une panne conserve son lieu et son engagement ; sa perte définitive attestée ouvre un règlement partiel du service. La coque et son reçu restent chez le destinataire. Ce règlement ne rejoue ni prime, ni transfert, ni accord et ne rembourse pas automatiquement les moyens consommés. Les états des personnes sont constatés individuellement : perdre le remorqueur ne tue pas son équipage par déduction. Gardes, secours et recherches doivent être reçus par leurs responsables avant clôture partielle ; celle-ci ne libère pas leurs acteurs. La reprise reconnaît aussi bien la perte en attente que ce terminal déjà durable.

L’épave future conserve lieu, état, compartiments accessibles, originaux restants et droits de récupération. Son entrée est une autre opération, après rendez-vous et mesure des dangers ; ce n’est pas la reprise d’une ancienne chasse intacte. Aucune prime d’explosion ne remet dans le cargo les trophées restés à bord. Un objectif inaccessible peut rester ouvert sous garde ou être clos comme perte attestée selon sa règle.

## 8. Défense du navire et limites des modes

La défense protège une coque déjà possédée ou confiée ; elle ne copie pas le scénario de prise offensive. Le résultat natif `repelled` revient à son hôte spatial. Le joueur doit savoir quelles personnes étaient présentes, quels postes ont subi une avarie et quels intrus sont réellement partis ou neutralisés. Le quartier d’un compagnon peut subsister pendant son absence sans produire un défenseur supplémentaire.

La future boucle défensive peut ouvrir une réception de blessé ou une remise de matériel, mais seulement après son raccord propre. L’archive offensive V14 n’est pas attribuée automatiquement à cette boucle. L’hôte de bataille pilotée, le Clan Ship et la rencontre de route conservent chacun leur identité et leur règlement. Les noms de salles du hub personnel ne certifient pas les collisions d’un intérieur d’abordage.

Une perte suit la politique annoncée. V14 traite d’abord son vrai Second Souffle, puis règle la perte finale avant le débrief pour ses rencontres engagées ; cela n’étend pas cette règle à tous les modes. PIT, Warp, guerre des clans et repli planétaire restent séparés. Aucun dropship planétaire ne vient fermer un abordage par simple réemploi d’une action d’extraction.

## 9. Persistance : conserver l’opération et son règlement

Le point de reprise lie propriétaire, engagement, coque, classe, graine, entrée, configuration et précision du monde. Les événements irréversibles restent monotones selon leur contrat : morts constatées, objets consommés, alertes reçues, sabotages et embarquements confirmés. Une hausse de santé admissible exige son soin réellement consommé ; le soin n’est pas rejeté parce que le témoin de décision est plus ancien que celui du retour.

Dans V14, le premier point précède la simulation ; `baseResult` reste nul avant une vraie décision et `retryCheckpoint` ne propose pas un relais de chasse antérieur. Un refus du writer garde les corps, fige le domaine prévu et permet de réessayer la même opération. Cette garantie n’est pas attribuée aux callbacks void du Canvas général. La [continuité R5](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) conserve ces différences.

La reprise reconnaît chaque phase durable et les terminaux déjà réglés. Si seule une confirmation manque, elle relit les reçus ; elle ne redemande pas un accord pour refaire l’effet acquis. À l’inverse, un résultat non accepté reste en attente. L’archive future inconnue demeure récupérable et ne provoque pas un nouveau navire frais ; une réponse asynchrone d’un ancien engagement ne réactive pas ses acteurs.

Pour le règlement natif de campagne voisin, route, journal, marques, état de triade et retrait du checkpoint sont déjà réunis chez leur propriétaire. Pour un transfert supplémentaire entre domaines, conserver R1 : réservation source, prise en charge physique, effet et reçu dans une écriture locale durable à destination, accusé puis clôture. Un accusé perdu laisse l’original indisponible à la source. Une restitution réelle est un nouveau trajet ; aucune transaction globale fictive ne remplace ces étapes.

## 10. Quatre parcours originaux en six phases

### SYS19-OPERATION-01 — La soute sous écoute

Une opération vise une preuve située dans la soute d’une Barge écorcheuse et le captif original réellement admis par cette configuration. Le joueur doit arbitrer discrétion, sécurité du passage et charge disponible. Cette combinaison est un scénario original, pas un événement de franchise.

1. **Préparer.** Vérifier contact, groupe présent, objectifs recevables, charge et ancre d’insertion ; le captif n’existe que si la coque et sa soute le définissent réellement.
2. **Entrer.** Franchir le sas puis progresser avec les corps, capteurs et gardes natifs. Un message déjà reçu demeure acquis après coupure de relais.
3. **Agir.** Recevoir la preuve selon son support, libérer le captif à portée et décider ce qui peut être porté ; aucun double emplacement de transport.
4. **Réviser.** Une alerte ou une blessure peut imposer l’abandon d’un colis. Le colis reste localisé ; un soin consommé peut rendre un compagnon actif sans guérir toute l’équipe.
5. **Revenir.** Parcourir la même coque, embarquer chaque personne réellement présente, décider explicitement des laissés et achever la séparation sûre.
6. **Recevoir.** Régler le résultat natif, remettre la preuve reçue et orienter les personnes vers leur accueil. Sauver le captif ne le recrute pas ; le lot abandonné ne devient pas une prime.

### SYS19-OPERATION-02 — La vanne et le dernier pont

L’objectif est de neutraliser une installation hostile. Un chargement peut être laissé pour conserver une voie de retour, et le contre-ordre reste une action physique possible lorsque ses conditions existent.

1. **Préparer.** Qualifier la route jusqu’à la console et le retour chargé ; expliquer armement, risques, contre-ordre et issue de mode avant départ.
2. **Atteindre.** Traverser les ponts réels, conserver les ennemis et dangers rencontrés, puis rejoindre la console au bon plancher.
3. **Armer.** Effectuer le maintien requis ; le compteur commence selon le moteur propriétaire, avec les consommations et avaries réellement engagées.
4. **Choisir.** Face à un passage dégradé, utiliser une vanne admissible, poursuivre une issue connue ou revenir désarmer. Un maintien interrompu ne change pas l’état durable du dispositif.
5. **Dégager.** Rejoindre le vrai sas avec le groupe comptabilisé, fermer puis pousser jusqu’à la distance sûre ; le compteur ne s’arrête pas à la vignette du sas.
6. **Constater.** Enregistrer coque détruite, épargnée ou perte selon les faits ; conserver avaries, charges et personnes restantes. Le spectacle d’explosion ne produit aucun butin à distance.

### SYS19-OPERATION-03 — La passerelle tenue

Une coque est neutralisée mais sa propulsion ne permet plus un retour autonome. La réussite tactique ouvre un dossier de prise ; les moyens de garde et de remorquage restent limités.

1. **Préparer.** Identifier le bâtiment, l’autorité proposée et les moyens disponibles ; la récompense native de contact demeure distincte du futur titre.
2. **Contrôler.** Rejoindre et tenir les postes requis, établir le sort des acteurs réellement rencontrés et les compartiments encore dangereux.
3. **Consigner.** Transmettre les faits de prise et les biens sous garde. Sans décision reçue, le registre n’ajoute pas de coque pilotable à la flotte.
4. **Organiser.** Confirmer droit et destination, puis qualifier équipage, propulsion ou remorqueur ; une pénurie conserve une garde située ou impose un retrait documenté.
5. **Déplacer.** Réparer ou remorquer avec les moyens effectivement engagés et une route admissible. Le joueur peut revenir dans un autre appareil pendant que la coque reste en attente.
6. **Livrer.** Recevoir la même coque avec ses dommages et ses limites, puis rapprocher l’accusé. Le retour prévu du remorqueur reste à accomplir. S’il est définitivement perdu après livraison, clore son service sur une issue partielle attestée, coque reçue conservée et obligations de secours attribuées ; aucun transfert ou gain rejoué.

### SYS19-OPERATION-04 — Le sas que l’on garde

Des intrus menacent un bâtiment allié. La défense doit protéger une circulation et ramener un membre blessé ; une pièce détachée reste dans un compartiment qui ne peut plus être utilisé immédiatement.

1. **Préparer.** Lire l’hôte défensif, les occupants réels, l’état de coque et les moyens présents ; aucune garantie d’archive offensive n’est supposée.
2. **Contenir.** Combattre les intrus natifs et fermer seulement les passages contrôlables. Les alertes et renforts gardent leurs réceptions et réserves réelles.
3. **Reprendre.** Vérifier les postes libérés et les survivants, sans compter comme morts les ennemis simplement repoussés.
4. **Secourir.** Approcher le blessé, utiliser l’aide ou le portage admissible et libérer le passage. Le matériel laissé ne réapparaît pas dans l’armurerie.
5. **Recevoir.** Amener l’acteur au point d’accueil du bâtiment, constater sa présence et conserver ses blessures. Le retour peut être intérieur : aucune coque alliée n’explose pour imiter la fin offensive.
6. **Régler.** Transmettre l’issue défensive au bon hôte, puis suivre séparément réparation, indisponibilité et récupération du compartiment. Recharger le rapport ne repousse pas une deuxième fois la même équipe.

## 11. Espaces, animation et information à produire

Le [guide Level Design épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) impose une qualification par le contrôleur réel : largeur, hauteur, volume balayé, support et charge avant de valider un passage. La route logique du catalogue n’est pas cette preuve. La première tranche doit traverser entrée, console, détour, sas et réception avec le groupe ou la charge retenus.

Les ressources demandées comprennent grappin et attache, joint de sas, portes par état, console et vanne manipulées, civière ou portage compatible, caisse arrimée, poussée, remorque et épave par dommages. Cavalier, porteur, victime et équipement gardent leurs pivots, profondeur, occlusions et gabarits ; un sprite rétréci ne résout pas une porte trop étroite. Les silhouettes provisoires et blockouts voisins ne deviennent pas des assets validés 1:1.

Le HUD distingue objectif, alarme reçue, dispositif armé, temps restant, personne portée, personne laissée et confirmation de sauvegarde. Texte, pictogramme et signal sonore rendent les faits accessibles sans flashes ni volume obligatoires. La réduction du gore ou des secousses ne masque pas un passager absent. Une interaction interrompue, un refus d’écriture et un chargement en cours possèdent des retours différents. Les maintiens sont relâchés aux frontières prévues de pause et de focus.

## 12. Douze travaux et porte de livraison

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS19-R6-01 | P0 | Fixer hôtes, versions, identités d’engagement et propriétaires de règlement | Aucune | Main, V13/V14, défense et combat piloté sont cartographiés sans seconde archive. |
| SYS19-R6-02 | P0 | Qualifier insertion, passages, charge et issues physiques | SYS19-R6-01, SYS18-R5-06 | Parcours réellement franchissable avec le corps chargé ; aucune sortie inventée après armement. |
| SYS19-R6-03 | P0 | Décrire objectifs, acteurs et originaux admis par coque | SYS19-R6-01, SYS02-R5-02 | Aucune personne ni cargaison créée par le briefing, le titre captured ou le décor. |
| SYS19-R6-04 | P1 | Raccorder observations, relais et réserves de renforts | SYS19-R6-02, SYS19-R6-03, SYS17-R2-03, SYS17-R2-06 | Même monde furtif/frontal ; information reçue et arrivées physiques conservées. |
| SYS19-R6-05 | P0 | Préserver sabotage, contre-ordre, sas et séparation natifs | SYS19-R6-02, SYS19-R6-04 | Armement réel, désarmement situé et compteur suivi jusqu’au résultat de départ. |
| SYS19-R6-06 | P0 | Raccorder personne, portage partagé, soin et réception | SYS19-R6-03, SYS07-R3-05 | Un seul corps porté ; soin consommé attesté ; chaque arrivée possède sa preuve. |
| SYS19-R6-07 | P1 | Produire provenance, transport et réception partielle du fret | SYS19-R6-03, SYS19-R6-06, SYS09-R3-06 | Aucun original laissé à bord crédité ailleurs ; effet et reçu destination durables ensemble. |
| SYS19-R6-08 | P1 | Produire dossier de prise, garde, équipage et livraison | SYS19-R6-05, SYS19-R6-07, SYS06-R1-03 | Succès tactique, droits, propulsion et réception de coque restent distincts. |
| SYS19-R6-09 | P1 | Produire épave, remorquage et suites de défense | SYS19-R6-02, SYS19-R6-08 | Même coque et biens localisés ; perte du remorqueur après livraison clôturable séparément ; hôte défensif et politique de perte conservés. |
| SYS19-R6-10 | P0 | Réconcilier reprises, terminaux et écritures refusées | SYS19-R6-05, SYS19-R6-06, SYS19-R6-07, SYS19-R6-09 | Dernière phase durable reconnue sans rejeu ; inconnus préservés ; aucun résultat réglé deux fois. |
| SYS19-R6-11 | P2 | Produire variantes d’espace, art, interface et sons | SYS19-R6-02, SYS19-R6-05, SYS19-R6-09 | Consignes et présentation suivent l’issue réelle ; collisions, animation et revue artistique séparées. |
| SYS19-R6-12 | P2 | Exécuter les douze recettes sur une révision intégrée identifiée | SYS19-R6-10, SYS19-R6-11 | Réussite, retrait, perte, réception partielle et reprise documentés avec preuves de portée explicite. |

La première boucle étend une coque admise et son retour natif par un objectif partiel avec réception vérifiable. Prise, remorquage et défense avancent comme tranches séparées raccordées aux mêmes autorités. Les douze recettes contrôlent identité, hôtes, alerte, charge, sabotage, départ, prise, défense, reprise et preuve spatiale. Les schémas, symboles et graphes peuvent être vérifiés ici ; gameplay, navigateur, matériel, performance et art nécessitent leurs exécutions propres.
