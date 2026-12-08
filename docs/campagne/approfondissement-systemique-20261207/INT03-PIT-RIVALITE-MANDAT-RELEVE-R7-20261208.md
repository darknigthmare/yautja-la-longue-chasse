# INT-03 R7 — Deux cercles, un passage : rivalité, mandat et relève

**8 décembre 2026 · Opération transversale originale à produire · Aucun nouveau gameplay livré par ce document.** Parent documentaire : **364e21fa65ea3c738f3219e7df5773260cd69c5a** ; code inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Le [catalogue de parcours](INT03-PARCOURS-R7-20261208.json) et les [huit recettes](INT03-SCENARIOS-R7-20261208.json) complètent les chapitres [THE PIT](SYS14-CARRIERE-RIVALITES-RETOUR-R4-20261208.md), [rangs et responsabilités](SYS15-RANGS-RITES-RESPONSABILITES-R4-20261208.md) et [chronologie](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md). Ils n’ajoutent aucune mission aux 68 fiches historiques et ne modifient pas L-01 à L-10.

## 1. Intention et place dans la campagne

Le joueur affronte deux lectures opposées du combat, revient auprès des personnes présentes, puis doit faire passer deux chasseurs dans un lieu où frapper plus fort ne résout rien. S’il possède déjà les conditions narratives requises, il peut ensuite choisir sa responsabilité auprès de l’assemblée et décider séparément de la relève. L’expérience recherche un changement de rythme : échauffement libre, affrontements exigeants, respiration au retour, décision de terrain et engagement expliqué.

Les duels utilisent comme références les originaux déjà fournis au projet **Arid Ermit Yautja** et **Yautja Mutated**. Leurs profils existent ; leur participation à cette opération, leurs échanges et leur présence physique en campagne sont des propositions nouvelles. Aucun âge, clan, parenté ou cause de mutation n’est tiré de leur apparence. Un participant indisponible ne se remplace pas par une copie de sa carte.

Cette préparation reste facultative. Une victoire sportive ne remplace ni la chasse, ni le mentorat, ni le jugement du passage, ni les conditions Elder. La branche complète de l’opération cible un chasseur déjà admis au jugement natif et dont le mentorat requis est confirmé. Les autres joueurs conservent leurs modes de duel habituels ; R7 ne crée aucun péage préalable à une mission, un rite ou une partie ancienne. Si le jugement est déjà acquis, sa preuve est relue ; la scène ne doit pas être rejouée pour obtenir une seconde validation.

## 2. Audit des contrats et des limites réelles

| Source lue | Comportement observé | Conséquence pour cette opération |
| --- | --- | --- |
| [Originaux V56](../../../app/game/systems/pitOriginalFightersV56.ts), `PIT_ORIGINAL_FIGHTERS_V56` | Arid possède une riposte de contact ; Mutated exerce une pression corporelle plus lente. Les profils n’ajoutent ni camouflage, projectile ni régénération. | Respecter ces moyens. `progressionAvailable: false` ne signifie pas que les duels sont impossibles ; leurs chroniques ne sont pas produites. |
| Même source | Statut visuel d’une pose détourée, zéro clip natif et identité canonique non certifiée. | Les télégraphies animées décrites plus bas sont à produire et à vérifier ; elles ne sont pas annoncées comme déjà visibles. |
| [Stages originaux](../../../app/game/systems/pitOriginalStagesV56.ts), `PIT_ORIGINAL_STAGE_ASSOCIATIONS_V56` | Arid est associé au Cercle Ambre ; Mutated au Cercle Sang, comme expositions originales. | Ces choix ne prouvent ni planète d’origine ni voisinage physique entre les deux arènes. Les passages R7 restent proposés. |
| [Combat](../../../app/game/systems/pitCombat.ts), `createPitCombatState`, `stepPitCombat` | Gardes haute/basse, préparation, contact, récupération, déplacement, saut, projection et horloge propres au duel. | Les approches demandent une lecture des fenêtres réelles. Aucun bonus caché n’est attribué à un style de jeu. |
| [Avatar personnel](../../../app/game/systems/pitPersonalFighterV147.ts), `canPitPersonalFighterEnterModeV147` | Apparence personnelle admise en CPU/local/entraînement sur le profil mécanique Jungle Hunter ; exclue des parcours Arcade/Circuit/Descente. | Le caller désactive actuellement `personalAvailableV147` en `narrativeEncounter`. La variante narrative avec avatar est donc un raccord à produire, pas une capacité déjà admise. |
| [PitCanvas](../../../app/game/PitCanvas.tsx), `onNarrativeComplete`, `reportedMatchFrameRef` | Les extraits narratifs CPU rapportent au récit en mémoire avant le writer historique. La barrière des statistiques d’extension examine J1. | Un J1 première édition peut produire un rapport CPU face à un original. Ne pas généraliser l’exclusion au seul adversaire. L’observation persistante INT-03 reste à raccorder. |
| [PitSave](../../../app/game/systems/pitSave.ts), `applyPitResult`, `PIT_SAVE_MAX_APPLIED_RESULT_IDS` ; [GameClient](../../../app/game/GameClient.tsx), `recordPitMatch`, `withPitWriteLock` | Sidecar propriétaire distinct, aucun gain de campagne et fenêtre de 1 024 résultats ; écriture et replay séparés. | Ce cache borné ne sert pas de mémoire éternelle d’un mandat. CPU/local n’attendent pas tous l’acquittement comme Arcade/Circuit. |
| [Épreuves narratives](../../../app/game/systems/pitNarrativeTrialsV57.ts), `resolvePitNarrativeOutcome` | Match CPU, participants et arène sont vérifiés ; le réducteur ne modifie aucun stock ou rang. La politique non létale de l’extrait concerné est une présentation narrative. | Ne pas croire que cette étiquette change les dégâts ou apporte une sauvegarde. INT-03 doit intégrer sa propre admission et ses conclusions. |
| [Conclusions V80](../../../app/game/systems/pitFinishersV80.ts), `observePitFinisherV80` ; [conclusions V107](../../../app/game/systems/pitWorkbookConclusionsV107.ts), `observePitWorkbookConclusionV107` | PitCanvas transmet le contexte narratif : V80 conserve une conclusion non létale ; V107 refuse la fatalité hostile dans ce contexte. | Garanties situées à ces appels. Une future autodestruction ou autre commande létale exige son propre contrôle ; la variante reste indisponible si ce contrôle manque. |
| [Jugement du passage](../../../app/game/systems/elderPassageJudgmentV168.ts), `canJudgeElderPassage`, `simulateElderPassage`, `commitElderPassageJudgment` | Accès, positions, traces, ancrages et deux solutions natives : ordonner le croisement ou préparer le pont. | Le score des duels ne prépare pas les ancrages. La démonstration demeure celle de R2-M050 et n’est pas recopiée dans un second journal. |
| [Mentorat](../../../app/game/systems/elderMentoringV168.ts), `inspectElderMentoring`, `commitElderMentoring` | Appuis, observation du novice et retour au témoin possèdent un règlement distinct. | Sa preuve préalable est relue ; regarder deux matchs ou gagner contre Arid ne l’accorde pas. |
| [Assemblée](../../../app/game/systems/elderAssemblyV168.ts), `commitElderAssembly`, `canConfirmElderRelief` ; [GameClient](../../../app/game/GameClient.tsx), `onElderAssemblyCommand` | Dépositions, choix conseil/voyage puis confirmation de relève distincts ; le caller exige la persistance avant succès. | Conserver ordre, révision, droits et preuve native. Les 80 années annoncées par cette relève ne s’ajoutent pas à la durée des rounds. |
| [Héritage](../../../app/game/systems/heritageV152.ts), `receiveHeritageV152` ; [résidence](../../../app/game/systems/companionResidence.ts), `companionResidenceAvailability` | Legs entre parties et disponibilité d’un compagnon ont leurs propres propriétaires. | Un départ ou une relève ne recrute pas un héritier, ne guérit pas un absent et ne duplique pas une arme. |

Le caller `openPit` conserve un écran de retour parmi cité, pont et Clan Ship. Il ne prouve pas une marche dans les vestiaires. Pour INT-03, l’entrée retenue doit posséder ses ancres, son propriétaire et les trajets réellement produits. Une lecture réussie des modules ne qualifie ni ce parcours spatial, ni les animations des deux originaux.

## 3. Distribution et règles annoncées

Le chasseur conserve son individu de campagne, sa présentation personnelle éventuelle et son profil de duel comme trois références liées. Arid et Mutated sont deux identités de catalogue distinctes ; leurs futures présences de séance doivent être admises explicitement. L’arbitre de séance est un rôle original à produire, chargé seulement de constater les faits autorisés. Un compagnon déjà recruté peut venir comme observateur si son accord, sa présence et ses engagements le permettent. Cette présence ne donne ni soin gratuit, ni nouveau serment, ni expérience de loyauté inventée.

Les deux affrontements emploient des corps de session et une conclusion explicitement non létale. Leurs PV et ressources restent ceux du mode. Le KO ne déclenche pas la mort Hardcore de campagne, ne crée aucun trophée anatomique et ne guérit pas une blessure extérieure. L’option de gore réduit ne change pas cette politique. Le contexte narratif est effectivement transmis aux conclusions V80/V107 ; leurs protections doivent rester présentes dans le raccord. Toute finition, autodestruction ou commande létale nouvellement exposée est examinée avant admission : si elle échappe à cette politique, cette variante ne démarre pas. Une simple mention « non létal » dans un dialogue ne désactive aucune commande.

Le joueur voit avant le premier duel : profils retenus, équipement réellement disponible dans la session, règle d’issue, possibilité de sortir, portée des observations et absence de prime de campagne. La difficulté affichée n’est pas relevée après le choix. Les contrats des [compagnons R6](SYS04-COMPAGNONS-LOYAUTE-CAPTIVITE-RELEVE-R6-20261208.md), des [soins R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) et des [transitions R5](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) demeurent applicables dans leurs domaines.

## 4. Espaces et itinéraires à construire

Le catalogue comporte huit espaces. L’accès PIT, les deux arènes et le jugement/assemblée possèdent des points d’entrée logiciels existants ; les seuils physiques et leur liaison ne sont pas démontrés par ces écrans. Vestiaire, aire d’échauffement et sortie avec réception constituent des espaces proposés. Le site d’intégration doit être choisi avant de leur attribuer une position dans une carte de campagne.

Le vestiaire sépare la circulation du dépôt d’équipement. L’aire d’échauffement reste accessible sans traverser un combat actif. Ambre offre une lecture dégagée des distances de riposte ; Sang rend lisibles l’appui lourd et la récupération après engagement. Aucune colonne décorative n’est placée dans une zone de contact sans collision qualifiée. Une coursive de sortie relie chaque cercle au poste de réception et à l’accès initial ; le joueur n’est pas obligé de lancer le second duel pour sortir du premier.

Le jugement conserve ses unités en cases et ses positions natives. Les arènes conservent leurs unités de simulation. Leurs échelles ne sont pas converties en mètres par une règle arbitraire. Largeur, hauteur, dégagement de caméra, portage éventuel et emplacement des témoins doivent être mesurés sur le corps et le contrôleur retenus. Les liens du catalogue établissent une topologie de conception, pas une preuve de franchissabilité.

Trois conduites de combat sont réellement différentes. **Pression mesurée** : entrer pendant une récupération observée, employer une séquence courte puis sortir ; le risque est de prolonger l’attaque face à la riposte. **Appât et punition** : présenter une ouverture, rester hors du contact déclenché et punir sa récupération ; le risque est de céder trop d’espace ou de mal lire l’horloge. **Contrôle de distance** : varier garde, marche et repositionnement autorisé pour travailler à l’allonge utile ; le risque est de se laisser enfermer au bord. Aucune conduite ne reçoit par nature une meilleure note d’honneur. L’échauffement permet de les essayer sans modifier le résultat officiel.

## 5. Huit moments jouables répartis en six phases

### INT03-B01 · Phase 1 — Entrer avec les personnes réellement présentes

À l’accès retenu, le chasseur rejoint le point d’accueil et rencontre l’arbitre. Le joueur peut préparer la séance, vérifier les refus précis ou repartir. La liste montre l’observateur présent et les participants confirmés ; une silhouette prévue reste indisponible. Le dépôt ne contient que les biens réellement confiés, avec gardien et possibilité de restitution. Aucun canon de campagne n’est consommé pour charger un profil de duel.

**Arbitre, dialogue original proposé :** « Deux cercles. Deux adversaires. Montre ce que tu lis avant de montrer ce que tu frappes. » Le chasseur peut répondre « J’entre », « Je veux éprouver ma garde » ou « La séance attendra ». La dernière réponse libère seulement les réservations encore annulables. Une personne déjà engagée dans un service reste sous son contrat.

### INT03-B02 · Phase 2 — Éprouver une lecture sans gagner une preuve

Dans l’aire d’échauffement, le joueur travaille garde, portée et sortie de récupération avec les outils d’entraînement réellement admis. Une démonstration présente l’intention du profil de riposte, puis laisse le joueur tenter une réponse. Le joueur peut répéter, changer de conduite ou rejoindre le cercle ; aucune répétition n’ajoute une victoire. Les commandes sont celles du combat, accessibles au clavier, à la manette et au tactile selon les interfaces produites.

**Observateur, si réellement présent :** « Son silence n’est pas une ouverture. Regarde son appui. » Sans observateur, l’indice reste visible dans la posture produite et dans l’aide accessible ; l’absence d’un compagnon ne supprime pas l’information nécessaire. Une animation encore manquante bloque la qualification de cette lecture, même si les fenêtres de simulation sont correctes.

### INT03-B03 · Phase 3 — Cercle Ambre : provoquer la riposte d’Arid

Le duel contre Arid commence seulement après admission de cette tentative. Son profil récompense une attaque adverse mal engagée par une riposte de contact. Le joueur peut presser brièvement puis se retirer, feinter une entrée et attendre, ou travailler à sa portée recevable. L’arbitre ne révèle pas la prochaine commande CPU. Une fenêtre punissable doit se lire dans le mouvement, avec un retour équivalent lorsque le son est coupé.

Le résultat est celui du moteur : victoire, défaite ou égalité recevable. Une esquive spectaculaire, une longue série ou une salutation n’invente pas une condition secrète. **Arid, réplique originale proposée après accord de participation :** « Tu as vu la place où je t’attendais. » Cette phrase possède une variante cohérente si le joueur a surtout subi les ripostes ; elle ne prétend pas mesurer une psychologie absente du moteur.

### INT03-B04 · Phase 3 — Cercle Sang : contenir la pression de Mutated

Le second duel exige une nouvelle admission des participants et du contexte. Il emploie la pression corporelle du profil Mutated : engagements plus lourds, portée et récupération à lire. Le joueur peut interrompre ce qui est réellement interruptible, défendre puis se replacer, ou laisser passer le contact engagé avant de répondre. Le profil ne reçoit ni régénération, ni appendice offensif, ni projectile à partir de son nom.

Une première défaite ne ferme pas automatiquement ce duel facultatif ; le règlement annoncé décide si le joueur continue, reporte ou sort. Une option d’adaptation reste explicitement affichée et ne réécrit pas le résultat précédent. Les conditions de reprise conservent la tentative, le profil et l’arène. **Arbitre :** « Sa force ferme l’espace. Ne lui abandonne pas aussi ton choix. »

### INT03-B05 · Phase 4 — Sortir, retrouver l’observateur et recevoir les biens

Après l’issue du duel courant, le joueur rejoint la sortie admise. Une clôture sportive peut être acquise alors que la marche de retour ou la restitution reste à accomplir. Le joueur choisit de récupérer un bien confié, d’attendre son destinataire, ou de conserver un dépôt recevable et explicitement localisé. Un couloir bloqué conduit au détour qualifié ou à une attente sûre ; le bouton de bilan ne traverse pas l’obstacle.

La fatigue de session peut être montrée sans fabriquer une blessure persistante. Un patient de campagne déjà reconnu exige sa véritable admission médicale, un poste et un praticien disponibles. **Observateur :** « Je suis revenu avec toi. Les autres faits attendent leur témoin. » Le texte s’adapte si le partenaire n’a pas participé ; aucune présence n’est déduite de l’affectation.

### INT03-B06 · Phase 5 — Faire reconnaître le fait exact et répondre à la rivalité

Au poste de réception, l’arbitre peut recevoir l’observation limitée de la séance lorsque son futur producteur et son writer sont raccordés. Le joueur peut demander une revanche, accepter une remarque sur un fait observé, ou clore la discussion. La rivalité retient le contexte reçu ; elle n’exige pas l’hostilité et ne devient pas une affaire de tribunal par défaut. Un désaccord sportif ne produit pas une déclaration Bad Blood.

**Autorité locale :** « Le cercle atteste ce duel. Il n’atteste ni une reine abattue, ni le retour d’un pack. » Si le joueur présente ce résultat comme condition d’un rite natif, la réponse rappelle les preuves réellement exigées. L’examen ne retire pas le résultat sportif. Les preuves déjà reçues restent consultables après le départ d’un observateur. Les [audiences R1](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md) gardent seules leurs décisions lorsqu’une véritable affirmation relève de leur domaine.

### INT03-B07 · Phase 5 — Tenir le passage au lieu de gagner un troisième duel

Le joueur déjà admissible rejoint le jugement natif du passage. Il lit les traces, observe la circulation puis choisit la solution recevable : organiser le croisement avec l’ordre prévu, ou préparer les deux ancrages du pont et le tester. Les points doivent être réellement atteints ; cliquer sur un aperçu de carte ne prépare pas l’autre rive. Le joueur suit les deux chasseurs jusqu’au résultat de la simulation native et rend compte au témoin.

**Témoin, réplique de liaison proposée :** « Ici, le passage n’appartient pas au plus fort. Fais-les revenir tous deux. » Un test mal réglé laisse l’épreuve incomplète selon son moteur ; le succès PIT ne force pas `resolved`. Une preuve déjà durable est simplement relue. Si le mentorat requis manque, l’assemblée reste indisponible avec son motif natif ; l’opération n’accorde pas ce mentorat et ne réécrit pas R2-M049.

### INT03-B08 · Phase 6 — Choisir la responsabilité puis décider de la relève

À l’assemblée réellement admise, le joueur fait entendre les dépositions encore nécessaires, puis choisit conseil ou engagement itinérant selon le contrat natif. Lire ces choix ne confirme pas la relève. Une seconde décision, lorsque ses conditions sont réunies, engage la reconnaissance et le passage narratif prévu. **Autorité :** « Ton engagement est nommé. La relève est une autre décision. »

Le raccord temporel futur présente les conséquences connues avant tout nouvel effet global : personnes concernées, travaux engagés, preuves déjà reçues et possibilité de différer. Une année affichée ne suffit pas à ordonner tous les départs. Le joueur peut conserver sa responsabilité sans lancer l’ellipse ; une reprise après confirmation reconnaît le terminal durable sans rejouer les dépositions. Un représentant ultérieur garde identité, accord et équipements propres. Il n’est pas présenté comme enfant biologique ou réincarnation d’un absent sans source recevable.

## 6. Quatre issues, sans nouvelle obligation cachée

**Engagement et relève confirmés.** Les faits de duel recevables sont conservés dans le périmètre produit ; le jugement, les dépositions et les décisions natives sont confirmés chez leurs propriétaires. Seuls les effets admis sont acquis. Une remise d’équipement encore ouverte garde son responsable ; la relève n’efface pas cette dette.

**Preuves reçues, décision différée.** Le joueur rentre avec les observations admises et choisit de différer un acte nommé : jugement, assemblée ou relève. Une condition manquante motive ce report seulement s’il le choisit ; elle ne classe pas automatiquement son départ. Aucun délai civil ne convertit le report en faute. Les opportunités temporelles suivent leur vraie commande.

**Sortie volontaire.** Le joueur renonce avant le prochain engagement, termine les restitutions nécessaires ou laisse un dépôt consenti, puis revient à l’ancre autorisée. Les combats déjà réglés demeurent. Une demande de sortie non encore physiquement accomplie reste une phase en cours, pas ce terminal.

**Défaite sportive ou épreuve incomplète.** Après une défaite, une égalité ou un jugement incomplet, le joueur choisit explicitement de clore cette opération sur ce résultat. Le KO de session ne tue personne en campagne ; une simulation de passage manquée ne condamne pas automatiquement les deux chasseurs. Les accès natifs déjà acquis restent disponibles.

Le bilan documentaire est exclusif, sans nouveau moteur de résultat. **O01 prime lorsque la relève est effectivement confirmée**, même après une défaite préparatoire. Sinon, la dernière décision recevable de clôture retient une seule intention : **O04**, clore sur le résultat constaté ; **O02**, différer un acte nommé ; **O03**, renoncer au reste du parcours. Une défaite antérieure ou une condition manquante ne décide jamais à la place du joueur. Poursuivre les actes avant clôture remplace le choix provisoire ; le bilan exige toujours le retour recevable et les faits durables correspondants.

## 7. Temps, écrivains et confirmations

La nouvelle observation narrative doit posséder une identité d’opération, les identités de session admises, le producteur du fait et un reçu durable au propriétaire de campagne. Le wrapper narratif en mémoire constitue un point de raccord, pas cette preuve. La première tranche doit obtenir et rapprocher l’acquittement du destinataire avant de présenter l’observation comme enregistrée. Elle ne modifie pas en retour le sidecar Pit et ne verse ni XP, ni honneur, ni marques supplémentaires.

Réception matérielle et reçu sont confirmés ensemble localement, puis la source reconnaît l’acquittement et clôt sa garde. Si l’acquittement manque, l’original reste indisponible à la source. Une opération future de retour exige son propre trajet. Un terminal lisible est reconnu sans reconstruire une ancienne arène incompatible ; une phase physique exige encore un monde et une configuration recevables. Les données futures inconnues sont conservées sans être transformées en séance neuve.

Les PR voisines **#269 à `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`**, **#284 à `83f9fdc2942f3b44ffd5a0e81fd0e04698851519`** et **#285 à `d9ec4fa3a23149bab47498bc272b4db9bdbc8b55`** restent observées séparément de main en R7. Leurs contrats de préavis, loyauté, soins et présence sont référencés dans SYS-04/SYS-16. Le mentor V25 réservé peut voir sa validation suspendue pendant une opération spatiale ; cette réservation ne crée pas une interdiction générale de partir. Les six contrats personnels et leurs épisodes ne sont pas remplacés par INT-03.

## 8. Production visuelle et première tranche

Arid et Mutated demandent des animations lisibles de garde, engagement, contact, récupération, déplacement, recul, KO non létal et salut. Le découpage doit respecter leurs dessins fournis ; aucune nouvelle arme ou anatomie n’est ajoutée pour remplir le moveset. Les objets déposés, portes, appuis du passage, témoins et écrans de décision ont leurs propres états. Le son d’un impact ne remplace pas sa collision ; caméra et pivot visuel ne déplacent pas le corps simulé. Pause, perte de focus et retour neutralisent les commandes maintenues.

La première tranche qualifiable comprend **un seul duel CPU narratif avec un J1 de roster actuellement admis**, son observation durable limitée, un retour produit et la consultation d’une preuve native déjà existante. Elle atteste une séance préparatoire, pas un combat physique de l’avatar de campagne. Le caller exclut aujourd’hui la présentation personnelle des rencontres narratives ; sa nouvelle variante exige donc un raccord explicite, une admission complète et une qualification avant activation. Choisir le profil mécanique Jungle Hunter ne suffit pas à transporter l’apparence ou l’individu de campagne. Le second duel, les passages complets, la reconnaissance et le préavis sont ajoutés quand les propriétaires correspondants sont raccordés. Aucun succès de chargement, fichier PNG ou graphe connexe ne certifie la fluidité, la traversée ou la fidélité artistique 1:1.

## 9. Six travaux d’intégration

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| INT03-R7-01 | P0 | Fixer admission de la séance, identités et observation narrative compatible avec les modes Pit | SYS14-R4-01, SYS14-R4-02, SYS15-R4-07 | Avatar narratif indisponible avant raccord ; conclusions et éventuelles commandes létales contrôlées ; corps de session, stats et observation distincts, sans gain doublé. |
| INT03-R7-02 | P0 | Produire accès, échauffement, deux cercles et retour avec les passages réellement qualifiés | INT03-R7-01, SYS18-R5-06, SYS14-R4-03 | Chaque acteur atteint les bons points ; sortie alternative avant le second duel et restitution réelle sans téléportation. |
| INT03-R7-03 | P1 | Raccorder les huit moments, leurs lectures de combat et leurs variantes accessibles | INT03-R7-02, SYS14-R4-11, SYS07-R3-08 | Riposte et pression se lisent sans capacité inventée ; les trois conduites restent jouables ; KO non létal sans effet corporel de campagne. |
| INT03-R7-04 | P0 | Recevoir le fait sportif limité et ouvrir le jugement natif sans contourner ses preuves | INT03-R7-01, INT03-R7-03, SYS14-R4-10, SYS06-R1-03, SYS15-R4-02 | Reçu confirmé une fois ; ni replay ni duel ne fabriquent mentorat, chasse ou réussite du passage. |
| INT03-R7-05 | P0 | Relier assemblée, décision de relève et préavis aux acteurs et obligations réels | INT03-R7-04, SYS15-R4-08, SYS16-R4-03, SYS16-R4-04, SYS16-R4-08 | Responsabilité et relève séparées ; conséquences revalidées ; preuves reçues conservées et représentant distinct. |
| INT03-R7-06 | P1 | Exécuter les huit recettes sur les tranches intégrées et consigner leurs limites | INT03-R7-02, INT03-R7-03, INT03-R7-04, INT03-R7-05, SYS18-R5-09 | Preuves de jeu, writer, reprise, mode et art séparées ; aucune promotion de statut depuis la seule validation des documents. |

**Statut :** huit moments, quatre issues et six travaux décrits ; huit recettes non exécutées. Les contrôles de cette passe portent sur documents, identifiants, sources, liens et topologie. Aucun runtime, asset, build, test de combat ou parcours navigateur n’a été exécuté ou modifié par INT-03 R7.
