# SYS-14 R4 — Carrière, rivalités et retour de THE PIT

**8 décembre 2026 · CONCEPTION originale, non implémentée par R4.** Parent documentaire : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c** ; sources de jeu : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Ce chapitre approfondit la [fiche SYS-14](14-the-pit-carriere-rituels-et-resultats.md) et respecte la [bible propre à THE PIT](../../the-pit/BIBLE_THE_PIT.md). Les quatre parcours sont des créations du projet ; aucune nouvelle scène officielle, mission historique ou animation fidèle n'est déclarée livrée.

## 1. Intention : une carrière située, des résultats attribués correctement

Le joueur doit pouvoir comprendre pourquoi il entre dans un cercle, qui l'attend, ce qu'il risque, les conditions d'une distinction et ce qui se passe après le dernier coup. Sa carrière conserve les victoires, mais aussi un forfait motivé, une rivalité apaisée, un tournoi interrompu et les obligations d'une équipe. Le retour au vestiaire, la récupération d'un équipement confié et la rencontre suivante deviennent des actions lorsque la carrière est reliée au monde physique.

Ce raccord reste à produire. Les modes locaux actuellement sauvegardés possèdent déjà leurs parcours et récompenses ; le projet ne repart pas d'un registre vide. Les nouveautés portent sur l'inscription située, les rencontres autour du combat, les conditions de présence et la transmission limitée d'un fait vers la campagne. Leur activation exige une autorité de carrière identifiée. Une simple apparition du Yautja personnel dans la sélection ne prouve ni son déplacement ni une nouvelle progression sociale.

## 2. Audit des propriétaires existants

| Source inspectée | Contrat trouvé | Frontière pour R4 |
| --- | --- | --- |
| [pitSave.ts](../../../app/game/systems/pitSave.ts), **PitSaveV5**, **applyPitResult**, **writePitSave** | Sidecar V5 par propriétaire exact, révision et séquence monotones, résultats CPU/local/Arcade/Circuit et états de Descente. Le module exclut explicitement honneur, marques, inventaire, trophées et missions de campagne. | Ne pas transformer le writer Pit en writer de campagne ; une attestation future n'est pas une nouvelle prime automatique. |
| Même source, **PIT_SAVE_MAX_APPLIED_RESULT_IDS** | Les 1 024 derniers identifiants sont retenus ; le commentaire d'application limite expressément la garantie à cette fenêtre. | Aucun engagement durable de campagne ne peut dépendre uniquement de ce cache roulant. |
| [GameClient.tsx](../../../app/game/GameClient.tsx), **recordPitMatch**, **recordPitRunTransition**, **withPitWriteLock** | Relecture du sidecar, application puis écriture ; contrôle du propriétaire actif ; Web Locks ou bail local de remplacement ; reprise de certains conflits de révision. Résultat et archive de replay ont des traitements séparés. | Le remplacement local ne constitue pas un compare-and-set atomique universel. Un replay sauvegardé ne certifie pas qu'un résultat a été enregistré. |
| [PitCanvas.tsx](../../../app/game/PitCanvas.tsx), **submitArcadeSettlement**, **submitCircuitSettlement** | Le prochain état de ces parcours attend l'acquittement ; les tentatives anciennes ne remplacent pas la nouvelle. Le rapport ignore relecture, entraînement et bonus. Les parcours de stage restent sans classement ni distinction ; les combattants d'extension hors première édition ne passent pas le writer des statistiques historiques. | Ne pas annoncer une carrière persistante identique pour tout le roster. Le résultat visible et le retour de menu ne prouvent pas un parcours physique durable. |
| [pitCircuit.ts](../../../app/game/systems/pitCircuit.ts), **PIT_CIRCUIT_FIGHT_COUNT**, **applyPitCircuitFightResult** ; [pitArcade.ts](../../../app/game/systems/pitArcade.ts), **PIT_ARCADE_ENCOUNTER_COUNT**, **PIT_DESCENT_FLOOR_COUNT** | Circuit de cinq chapitres et douze combats ; Arcade de huit rencontres ; Descente de huit étages. Récompenses cosmétiques propres au Pit ; reliques de Descente liées au run. | La série originale de six duels proposée ici ne raccourcit aucun de ces parcours historiques. |
| [pitHonors.ts](../../../app/game/systems/pitHonors.ts), **buildPitHonors** ; [pitHonorGalleryV1.ts](../../../app/game/systems/pitHonorGalleryV1.ts), **buildPitHonorGalleryDetailV1** | Dix-huit distinctions projetées depuis des faits canoniques du sidecar. Un chapitre est accompli avec un même chasseur, sans addition des fragments de plusieurs profils. Consultation sans attribution. | Une vitrine physique future lira la même distinction ; sa consultation ne crée pas une seconde coupe ou un trophée anatomique. |
| [pitPersonalFighterV147.ts](../../../app/game/systems/pitPersonalFighterV147.ts), **canPitPersonalFighterEnterModeV147**, **isPitPersonalFighterLiveV147** | Apparence et nom de campagne en J1 CPU/local/entraînement, sur le profil mécanique Jungle Hunter ; pas d'avatar personnel en Arcade/Circuit/Descente ni dans le replay. | Apparence, combattant mécanique et individu de campagne restent trois références liées, sans renommer le replay historique. |
| [pitContentAccessV1.ts](../../../app/game/systems/pitContentAccessV1.ts), **resolvePitContentAccessV1** | Découverte, droit, installation et compatibilité sont distincts. L'accès exige droit admis, installation prête et configuration compatible. | Un contenu connu ou acquis peut rester inutilisable ; une silhouette n'est pas remplacée par une version prétendument fidèle. |
| [pitCharacterChroniclesV79.ts](../../../app/game/systems/pitCharacterChroniclesV79.ts), **getPitCharacterChronicleRouteV79**, **pitCharacterChronicleStorageKeyV79** ; [pitNarrativeTrialsV57.ts](../../../app/game/systems/pitNarrativeTrialsV57.ts), **resolvePitNarrativeOutcome** | Routes narratives versionnées, portées séparées ; épreuve de clan explicitement non létale. Les anciennes routes se résolvent contre leur version. | Une chronique peut représenter un personnage absent ou mort dans la campagne sans le recruter vivant. |
| [pitFinishersV80.ts](../../../app/game/systems/pitFinishersV80.ts), **observePitFinisherV80**, **samplePitFinisherSceneV80** ; [pitReplay.ts](../../../app/game/systems/pitReplay.ts), **createPitReplayCombatState**, **stepPitReplayCombat** | Conclusion visuelle séparée ; restriction non létale narrative, modes de présentation et recettes historiques de replay. | Une animation de conclusion n'accorde ni décès de campagne ni changement de verdict ; un replay ne rejoue pas ses droits. |
| [pitBonusSessionV2.ts](../../../app/game/systems/pitBonusSessionV2.ts), **savePitBonusSessionRecordV2** ; [pitStageJourney.ts](../../../app/game/systems/pitStageJourney.ts), **finishPitStageJourneyFrame** | Records de riposte/précision dans leurs archives propres ; transfert opt-in de deux combattants après projection qualifiée, même tick, santé conservée. | Aucun bonus ne vaut certificat rituel ; cette liaison entre stages ne constitue pas la sortie générale vers la cité. |

Le caller **openPit** mémorise un écran de retour parmi cité, pont et Clan Ship ; **onExit** revient à cet écran ou au menu principal. Il refuse déjà l'ouverture pendant un engagement de trophée en attente. C'est un raccord d'interface réel, pas une marche attestée dans des vestiaires. La carrière physique proposée doit lui ajouter une route et une réception qualifiées, sans fabriquer ces étapes dans une sauvegarde ancienne.

La [PR #266](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266), observée à **c082a3b50d151f07856d4307a94f8ec6cbf89892**, annonce le raccord de l'apparence personnelle, des chargements et conclusions. Elle reste non fusionnée ; son rapport ne prouve pas une carrière supplémentaire. Les résultats et captures de cette branche ne sont pas rejoués ici.

## 3. Identité, inscription et règlement de la rencontre

L'inscription proposée lie un propriétaire de sauvegarde, un individu de campagne s'il existe, une incarnation de roster, un règlement versionné, un lieu et une tentative. Le directeur du cercle constate la présence, l'aptitude et l'accord des combattants concernés. Il ne recrute pas un personnage à partir de sa carte. Une licence de DLC ou une distinction ouvre seulement les droits prévus ; présence dans l'époque et participation à un match physique restent deux vérifications supplémentaires.

Les quatre parcours R4 utilisent des situations originales. Leurs acteurs devront être rattachés à des identités déjà produites ou être créés avec une provenance explicite. Aucun rival générique n'est implicitement Greyback, Scar ou un autre personnage connu. Une rencontre hypothétique reste dans son mode de reconstitution ; elle n'occupe pas simultanément la chambre d'un compagnon vivant dans la campagne.

Le contrat annoncé avant engagement précise nombre de duels, conditions de victoire, égalité, forfait, interruptions, équipement autorisé, coûts éventuels, politique corporelle et effets permis. Le joueur voit les règles utiles et le motif d'un refus. Une restriction apparaissant au dernier écran ne transforme pas rétroactivement une victoire légale en faute. Si l'équipement n'est pas admissible, proposer un changement réellement possible avant le duel ou conserver l'inscription en attente.

Le premier raccord de carrière reste non létal et sans débit de stock par le moteur de duel. L'équipement affiché ne consomme pas les charges de campagne. Un combat sans retenue ou un duel judiciaire futur exige un mode propre, les droits SYS-06/SYS-07, des acteurs réels et une politique figée avant le danger ; il ne s'ouvre pas en retirant l'option de gore réduit. La présentation masquée, une fatalité de replay ou un profil Hardcore emprunté ne valent pas autorisation de mort.

## 4. Parcours, pauses et retour

L'accueil réserve les moyens strictement nécessaires : place, horaire logique, officiels, participants et objets confiés. Une affectation à l'équipe ne suffit pas si l'acteur est déployé, soigné ou attendu ailleurs. La disponibilité est relue au départ du vestiaire et avant le prochain duel. Les réservations ne donnent aucun travail gratuit à un médecin ni un second exemplaire d'une arme.

L'échauffement utilise les outils de formation admis. Le reset d'entraînement restaure son corps de session, sans guérir une blessure extérieure. Un record de bonus peut rester affiché dans son archive, mais n'ajoute pas une victoire au tournoi. L'observateur ne convertit pas les commandes d'un mannequin en témoignage d'un duel réellement disputé.

Pendant le combat, le propriétaire de simulation conserve rounds, coups, horloge et verdict. Les événements de carrière observent les faits autorisés : match commencé, résultat clos, forfait avant départ ou interruption explicitement qualifiée. Une déconnexion, une suspension d'onglet ou une ressource graphique manquante ne devient pas une défaite disciplinaire inventée. Une reprise conserve tentative, règle et point durable ; un abandon clôt cette tentative selon le règlement, sans annuler les combats déjà réglés.

Entre les duels, l'autorisation de poursuivre est distincte du résultat précédent. Les soins de session suivent le mode ; les soins de campagne éventuels passent par le propriétaire médical et un poste effectivement atteint. Le [contrat SYS-07](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) distingue stabilisation, guérison et aptitude ; le [contrat SYS-11](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) conserve les salles et exige un praticien disponible. Revenir au menu ne fournit aucune de ces prestations.

La sortie physique future utilise une ancre de départ et une destination existante. Si l'allée est fermée, le joueur attend dans un lieu réel, emprunte un détour autorisé ou reçoit une aide jouée. Aucun écran de bilan ne téléporte le porteur, l'équipement laissé au dépôt et son compagnon. Un participant incapable de marcher conserve son corps et sa position jusqu'à une prise en charge qualifiée. Le transfert s'achève à la réception, pas à l'apparition de la vignette de victoire.

## 5. Résultat sportif, distinction et responsabilité de campagne

Le résultat sportif appartient au parcours qui l'a produit. Les totaux, distinctions locales et classements ne sont pas des rangs rituels. Le profil de campagne possède par ailleurs ses règles existantes d'honneur et de progression : R4 ne nie pas leurs calculs historiques et ne les remplace pas depuis le Pit. Le raccord vers SYS-15 porte sur un fait recevable pour une candidature définie, avec ses conditions, ses témoins et son autorité ; aucune victoire isolée ne donne automatiquement le certificat proposé.

Une attestation contient propriétaire, tentative, participants, version des règles, issue qualifiée et portée exacte. Elle peut dire « a terminé la série non létale » ; elle ne doit pas dire « a tué une proie en chasse ». Le même fait peut être consulté par plusieurs dossiers lorsqu'ils l'autorisent, mais une consultation ne paie pas à nouveau une récompense et des copies ne deviennent pas des témoins indépendants.

Les distinctions cosmétiques historiques restent accordées par leurs réductions natives. Une nouvelle coupe physique proposée exige un objet unique, une provenance, un receveur et une remise. Tant que ce propriétaire n'est pas raccordé, la tranche ne promet qu'une distinction documentaire de carrière, pas un objet déjà disponible dans l'inventaire. Aucun paiement en marques n'est ajouté aux quatre exemples. Une future prime devra disposer d'un budget et d'une condition de règlement explicites selon [SYS-09](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md).

Le suivi de rivalité retient faits reçus, contexte et issue. Un rival peut proposer une revanche après une défaite digne ou refuser un comportement interdit constaté. Le public ne devient pas omniscient ; une conversation ne transforme pas une rumeur en sanction. Un différend de classement peut suspendre une remise, tout en conservant le combat réellement conclu. Le jugement d'honneur et l'intervention Enforcer restent chez [SYS-06](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md).

## 6. Époque, obligations et membre de remplacement

Le temps des rounds ne s'ajoute pas directement au calendrier du monde. Une future carrière physique consomme seulement les jalons annoncés et reconnus par SYS-16 ; les modes locaux et replays n'avancent pas l'époque. Avant une inscription susceptible de fermer une rencontre ou de croiser un rappel historique, un préavis décrit les conséquences connues, les activités concernées et la dernière occasion de différer. Il ne révèle pas un décès que le joueur ignore.

La confirmation engage une révision précise. Si la composition, le règlement ou l'époque change, le préavis est recalculé avant l'étape irréversible ; une acceptation ancienne n'autorise pas de nouveaux départs cachés. Une échéance entre deux matchs peut fermer le prochain départ et conduire à un forfait ou au report prévu. Les résultats déjà acquis restent inscrits. La scène de départ du compagnon peut être présentée ensuite, mais le fait durable ne dépend pas de son visionnage.

Un rival disparu n'est pas remplacé sous le même identifiant. Un héritier, disciple ou membre de sa tribu dispose de son histoire, de son consentement et de ses biens. Le titre sportif et la parenté n'accordent pas automatiquement ses armes, sa chambre ou une place dans l'escouade. Une nouvelle invitation peut reprendre une rivalité familiale sous un autre contrat ; le dossier conserve distinctement qui a disputé les anciens combats et qui accepte la suite.

## 7. Écritures, doubles demandes et mémoire longue

Les appels existants relisent le sidecar avant mutation et refusent les propriétaires, versions ou révisions incompatibles. Les dossiers R4 doivent conserver cette propriété. Une erreur de stockage ne publie pas une attribution réussie. Si l'écriture a peut-être abouti mais que la relecture échoue, l'opération garde son identifiant ; la reprise rapproche l'état durable avant de proposer un nouvel essai. Elle ne forge pas un autre résultat pour contourner le refus.

Les 1 024 identifiants de **appliedResultIds** sont une protection bornée. Une preuve absente de cette fenêtre ne devient pas une preuve neuve. Pour les distinctions durables futures, conserver un registre fermé de tentative ou un résumé irréversible propre au propriétaire ; si sa provenance ne peut être vérifiée après import ancien, refuser le nouveau gain et conserver l'archive consultable. Il reste à produire et migrer : aucune garantie historique infinie n'est attribuée au cache existant.

Si un fait doit sortir du Pit, sa source confirme un résultat durable et prépare une attestation immuable. Le destinataire vérifie les droits, enregistre son effet et son reçu ensemble dans sa propre écriture, puis acquitte ; la source clôt son envoi de façon idempotente. Une panne entre réception et acquittement ne permet pas une seconde prime. L'attestation non consommatrice peut rester lisible, mais les droits d'attribution demeurent fermés. Une récompense physique suit en plus le transfert réel du bien ; ces deux événements ne sont pas confondus.

La garde d'un équipement au vestiaire reste chez l'inventaire concerné, avec état et contenant. Un dépôt n'est pas une dépense et le retour n'est pas une fabrication. Une pièce empruntée, perdue ou endommagée ne réapparaît pas intacte à la fermeture de l'inscription. Les anciennes sauvegardes reçoivent des champs compatibles sans inventer des victoires, témoins, prêts ou visites. Les replays gardent leur moteur et leurs ressources ; une incompatibilité est expliquée sans les rejouer sous une règle récente.

## 8. Quatre parcours originaux en six phases

### PIT14-A — Les six passages du novice

1. **Accueil.** Le joueur rejoint le directeur d'un cercle local original. L'inscription annonce six duels, une règle non létale, une distinction de participation et l'absence de promotion rituelle automatique. Refuser laisse le joueur au même lieu.
2. **Préparation.** L'officiel contrôle les participants et l'équipement. Une pièce interdite peut rester dans un dépôt réellement disponible ; son ID et son état sont conservés. Une pièce absente ou un acteur indisponible suspend le départ.
3. **Échauffement.** Le joueur travaille une ouverture et une défense dans un entraînement distinct. Réinitialiser cette séance ne remplit ni le tableau de six duels ni la réserve médicale extérieure.
4. **Série.** Les duels avancent selon leurs résultats confirmés. Une défaite n'est pas cachée ; le règlement peut permettre de continuer pour achever les six passages. Un arrêt après trois combats conserve ces trois résultats et laisse la série incomplète.
5. **Retour.** Le participant rejoint le vestiaire, récupère les biens recevables et fait contrôler sa disponibilité. Un résultat en attente d'écriture reste signalé ; la porte ne délivre pas une guérison.
6. **Suite.** Le directeur présente le bilan réel et une invitation adaptée. L'attestation future indique série complète ou partielle ; seule l'autorité rituelle pourra décider de sa recevabilité dans une candidature de rang.

### PIT14-B — La revanche sous témoins

1. **Rencontre.** Un rival original évoque un combat réellement connu. Son défi précise le motif et les témoins attendus. La rumeur d'une autre arène demeure une information à qualifier.
2. **Accord.** Les deux combattants acceptent règle, équipement et sortie non létale. L'absence d'un témoin nécessaire permet un report ; elle ne convoque pas fictivement l'ancien qui l'avait remplacé la saison précédente.
3. **Approche.** Le groupe rejoint le cercle prévu. Le public ne voit que la scène accessible. Les préparatifs et provocations peuvent modifier les réactions, sans ajouter un malus de santé secret.
4. **Duel.** Victoire, défaite ou égalité sont produits par la simulation. Une contestation conserve le résultat brut et suspend seulement la distinction litigieuse ; l'arbitre examine des faits réellement disponibles.
5. **Séparation.** Les combattants quittent le cercle selon leur aptitude. Un abandon administratif reste un forfait ; aucune scène de meurtre n'est attribuée à une simple sortie de menu.
6. **Réponse.** Le rival peut proposer une chasse originale, une revanche ou une fin de différend. Cette proposition exige un nouveau consentement et une mission propre ; elle ne recrute personne et ne paie pas deux fois le duel.

### PIT14-C — Les deux places de la bannière

1. **Constitution.** Deux individus originaux s'engagent dans une épreuve d'équipe à duels alternés. Leur disponibilité et leurs droits sont vérifiés séparément. Cette route proposée n'active pas un tag-assist historique inexistant.
2. **Répartition.** Le contrat fixe qui dispute chaque manche et ce qui se passe en cas de retrait. Le partenaire réservé ne travaille pas simultanément à un poste de bord ; un remplaçant exige un avenant avant la manche concernée.
3. **Mise en place.** Le premier combattant entre, le second attend au lieu autorisé. Aucun double n'apparaît dans l'arène. Le prochain échange de rôle exige sortie et arrivée confirmées.
4. **Épreuve.** Les duels restent à deux combattants. Le dossier d'équipe agrège seulement les résultats expressément prévus, sans additionner les anciens fragments de Circuit de plusieurs chasseurs ni créditer un joueur invité sur le profil hôte.
5. **Retour commun.** Chaque participant rejoint sa destination et reprend ses biens. Une seule réception accomplie laisse l'autre retour ouvert ; une bannière ne masque pas un compagnon encore bloqué au cercle.
6. **Distinction.** La mémoire d'équipe nomme les participants effectifs et les remplacements recevables. Une éventuelle bannière physique a un gardien unique et une remise distincte ; le titre ne produit pas deux objets ni deux promotions.

### PIT14-D — Le dernier duel avant le rappel

1. **Invitation.** Une dernière rencontre est proposée avant un départ de clan déjà annoncé. Le préavis décrit l'indisponibilité prochaine sans révéler un destin inconnu. Le joueur peut différer son autre engagement tant que les règles le permettent.
2. **Vérification.** Au moment de confirmer, présence, époque, obligations et révision du préavis sont relues. Si la fenêtre s'est fermée, le duel est reporté ou abandonné ; un portrait disponible n'autorise pas à recréer le rival.
3. **Préparation.** Les participants rejoignent le lieu et déposent leurs biens selon les droits. Le contrat de rencontre s'arrête au jalon annoncé ; attendre dans un menu n'avance pas cette échéance.
4. **Dernier combat.** Le résultat est produit et réglé avant la suite. Sauter l'outro ne change ni vainqueur ni événement acquis. Si l'engagement est interrompu, la reprise vérifie encore son époque au point prévu.
5. **Départ.** Le rappel suit son propriétaire chronologique ; la sortie du cercle conserve acteur, position et garde des biens. Une disparition ne distribue pas automatiquement son équipement aux spectateurs.
6. **Héritage.** Plus tard, un autre membre de la tribu peut évoquer cette rencontre et proposer sa propre épreuve. Il porte un nouvel ID ; ni le duel ancien, ni le titre, ni la loyauté de son prédécesseur ne lui sont attribués comme vécus.

## 9. Présentation, animation et lecture du joueur

La carrière doit rester lisible dans le monde : officiant présent, file d'entrée compréhensible, participants identifiables, équipement déposé visible et sortie praticable. Les quatre situations demandent accueils, inspections, échauffements, saluts, attente du partenaire, réaction au verdict, restitution et départ. Un miroir de sprite ne remplace pas les asymétries de l'armure ou du bras équipé. Les gabarits, sockets, collisions et gestes utilisent le travail modulaire existant, avec revue séparée des ressources.

Le HUD montre objectif courant, règle de reprise, état de l'inscription et conséquences connues. Il distingue « résultat acquis », « enregistrement en attente », « distinction à recevoir » et « retour incomplet » sans exposer les termes techniques des reçus au joueur. Les remarques du public correspondent à ses connaissances ; les options de mouvement réduit ou son coupé conservent les indications nécessaires. Clavier, manette et tactile disposent du même accès aux règles et au refus.

Les cérémonies et conclusions sont interruptibles à leur point prévu ; leur saut conserve le fait durable et permet une relecture sans second gain. Les futurs visuels de récompense signalent clairement leur statut de concept, ressource intégrée ou art accepté. Aucun nouveau sprite, frame, son, stage, service en ligne ou mode d'équipe jouable n'est produit par ce chapitre.

## 10. Production et acceptation

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS14-R4-01 | P0 | Fixer propriétaires de carrière, identités et frontières de modes. | Audit Pit V5/V147 ; campagne et roster | Session, individu, incarnation et propriétaire distincts ; aucun gain de campagne depuis le writer local. |
| SYS14-R4-02 | P0 | Produire inscription et règlement versionné. | SYS14-R4-01 | Admissibilité, équipement et risques visibles ; refus sans acteur ou dépôt fictif. |
| SYS14-R4-03 | P0 | Raccorder présence, disponibilité et réservations des participants. | SYS14-R4-02, SYS11-R3-03 | Un individu ne prend pas deux rôles ; réserve annulée seulement après sortie sûre. |
| SYS14-R4-04 | P0 | Relier résultat durable et distinction de carrière. | SYS14-R4-02 ; pitSave | Même tentative, même règle, gain unique ; anciennes statistiques conservées. |
| SYS14-R4-05 | P0 | Protéger mémoire longue et reprise des résultats. | SYS14-R4-04 | Cache de 1 024 IDs non assimilé à preuve éternelle ; résultat ancien inconnu sans nouveau gain. |
| SYS14-R4-06 | P1 | Construire PIT14-A et le retour situé. | SYS14-R4-03, SYS14-R4-05, SYS07-R3-08 | Six duels originaux distincts des routes historiques ; dépôt et retour réels ; mode non létal isolé. |
| SYS14-R4-07 | P1 | Produire PIT14-B et la contestation motivée. | SYS14-R4-03, SYS14-R4-05, SYS06-R1-06 | Résultat conservé, attribution litigieuse seule suspendue ; aucune sanction issue d'une rumeur. |
| SYS14-R4-08 | P1 | Produire PIT14-C comme route d'équipe à duels alternés. | SYS14-R4-03, SYS14-R4-05 | Participants effectifs, remplaçant autorisé et deux retours ; aucun tag ni cumul Circuit annoncé. |
| SYS14-R4-09 | P1 | Produire PIT14-D et ses préavis de disponibilité. | SYS14-R4-03, SYS14-R4-05 ; SYS-16 | Préavis relu avant engagement ; départ sans résurrection ni disparition de biens. |
| SYS14-R4-10 | P0 | Raccorder attestations recevables au dossier rituel. | SYS14-R4-04, SYS14-R4-05 ; SYS-15 | Résultat sportif distinct de rang ; effet et reçu destination uniques, acquittement reprenable. |
| SYS14-R4-11 | P2 | Produire scènes, gestes, sons et commandes accessibles. | SYS14-R4-06 à SYS14-R4-09 | Quatre parcours en six phases, états lisibles, revue des ressources séparée de la simulation. |
| SYS14-R4-12 | P0 | Qualifier migrations, sorties et douze recettes. | SYS14-R4-01 à SYS14-R4-11 | Ancien/futur format, propriétaire, refus writer, replay et hors ligne vérifiés sur SHA indiqué. |

Le [catalogue des quatre carrières](SYS14-CARRIERES-R4-20261208.json) expose les conditions et transitions proposées. Les [douze recettes SYS-14](SYS14-SCENARIOS-R4-20261208.json) restent toutes non exécutées. Le contrôle documentaire vérifie IDs, liens, graphes et présence des symboles ; il ne valide ni une partie, ni une promotion, ni une animation ou une performance.
