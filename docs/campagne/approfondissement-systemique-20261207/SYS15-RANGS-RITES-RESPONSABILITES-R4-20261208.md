# SYS-15 R4 — Rangs, rites et responsabilités

**8 décembre 2026 · Approfondissement de conception · Aucun nouveau comportement de jeu implémenté par ce dossier.**

Ce chapitre prolonge la [fiche SYS-15](15-progression-rangs-rites-et-pouvoir.md), les [décisions L-01 à L-10 et l'échelle des rangs](../BIBLE_DE_CAMPAGNE.md), la [justice R1](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md) et les [secours R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md). Parent documentaire : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c** ; code inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Les quatre parcours sont des créations de raccord du projet, pas quatre nouveaux rangs ni une hiérarchie universelle de la franchise.

## 1. Intention : reconnaître un acte puis assumer sa charge

Le joueur doit comprendre ce que son expérience lui permet de tenter, ce que le clan reconnaît déjà et ce qu'une nouvelle charge lui demande. Un chasseur peut être techniquement redoutable sans avoir accompli le rite requis ; un titulaire conserve ses actes reconnus même lorsqu'une sanction suspend l'exercice d'un droit. Une cérémonie conclut un parcours qualifié. Elle ne transforme pas une sélection de menu en chasse accomplie.

Le cycle proposé va de la candidature à l'exercice réel de la responsabilité : examiner les conditions, préparer une épreuve ou un service, accomplir les actes, rapporter les personnes et preuves nécessaires, obtenir une décision recevable, puis agir dans le périmètre accordé. Il admet ajournement, réussite partielle, refus motivé et remplacement d'un témoin. Il conserve les acquis antérieurs et explique précisément ce qui manque encore.

La priorité demeure celle de la bible : pack et trio avant le premier rite, pyramide pour Blooded, vaisseau personnel à ce stade, huit chasses avant les épreuves avancées, Quatza-Rij solitaire et crête de reine pour Elite. Les voies de clan ont ensuite leurs conditions. Une victoire dans THE PIT, une forte valeur d'honneur ou une visite au conseil ne court-circuite pas cette chaîne narrative.

## 2. Audit : plusieurs pistes existent déjà

Les observations suivantes proviennent des sources, sans exécution de ces parcours. Le [guide de développement](../../GAMEDEV_AGENT_GUIDE.md) distingue expressément lecture de code, tests de comportement et preuve en scène.

| Source inspectée et symbole | Comportement présent | Limite pour R4 |
| --- | --- | --- |
| [honorProgressionV166](../../../app/game/systems/honorProgressionV166.ts), `resolveAcquiredRankV166`, `promoteRankV166` | La piste de carrière conserve le plus haut rang acquis et progresse encore automatiquement aux seuils. Ses quatre IDs sont young-blood, blooded, elite et elder. | Elle ne constitue pas le certificat narratif de chacun des niveaux de la bible. R4 ne modifie pas cette règle existante. |
| [honorSourcesV169](../../../app/game/systems/honorSourcesV169.ts), `honorForCampaignRankV169` ; [save](../../../app/game/save.ts), `campaignRankForHonor` | Le calcul soustrait la balance d'honneur extérieur concernée, puis applique la reconnaissance acquise et la politique du tribunal. | Additionner toutes les sources affichées pour prétendre prouver une promotion rituelle serait faux. |
| [clanChronicle](../../../app/game/systems/clanChronicle.ts), `CHRONICLE_RITES`, `evaluateChroniclePromotion`, `migrateV35ClanChronicle` | Une chaîne de preuves et rites nommés distingue le parcours narratif ; la migration conserve les accès historiques sans fabriquer les chapitres manquants. | Le commentaire historique « foundation-only » n'annule pas les callers de cérémonies aujourd'hui présents ; la liste ne couvre pas tous les niveaux tardifs de la bible. |
| [homeworldAdjutantM029](../../../app/game/systems/homeworldAdjutantM029.ts), `homeworldAdjutantEligibilityM029`, `actHomeworldAdjutantM029` | Douze élèves revenus, deux mondes distincts, service du relais et du sas, puis décision auprès du Leader ; le dossier peut être différé. | Cette nomination existe. Le mandat de responsabilité R4 proposé après elle ne la remplace pas et ne la récompense pas une seconde fois. |
| [eliteClanRitesV175](../../../app/game/systems/eliteClanRitesV175.ts), `hasEliteClanHuntHistory`, `verifyEliteClanTrial` | Les huit chasses sont vérifiées ; lames, plasma et chasse holographique produisent des traces rejouées avec critères de précision et retenue. | Un score de Pit ou une déclaration du joueur ne remplace pas ces traces. |
| [eliteRecognitionV174](../../../app/game/systems/eliteRecognitionV174.ts), `eliteRecognitionEvidence`, `commitEliteRecognition` | Crête rapportée, retour solitaire, maîtrise, honneur utile, postes, témoins, préparatifs et reconnaissance ont leurs gardes. L'ordre actuel requiert Adjutant, avec compatibilité de l'ancien ordre. | Le contrat de rapprochement R4 doit appeler cette autorité, pas écrire un second drapeau Elite. |
| [elderAssemblyV168](../../../app/game/systems/elderAssemblyV168.ts), `commitElderAssembly`, `ELDER_RELIEF_YEARS` | Le conseil examine mentorat et jugement, recueille l'engagement, puis confirme la relève ; l'ellipse narrative associée vaut 80 ans. | L'adaptation à une chronologie mondiale et aux départs de compagnons demande un raccord explicite, pas une seconde addition d'années. |
| [ancientHearingR2M056](../../../app/game/systems/ancientHearingR2M056.ts), `ANCIENT_SERVICE_POSTS`, `applyAncientHearing` | Dette, travail, transmission et trois relèves de 100, 125 et 100 ans précèdent la reconnaissance ; une voix déjà inscrite reste consultable après déplacement du témoin. | Ces 325 ans sont un parcours narratif existant ; ils ne donnent pas seuls une année civile universelle. |
| [rankRiteDossierV168](../../../app/game/systems/rankRiteDossierV168.ts), `rankCampaignReceiptsV168` | Le dossier lit les reçus Blooded, Elite et Elder des vrais journaux. | Un panneau d'état n'harmonise pas à lui seul honneur, rang de profil, chronique et droits de propriété. |
| [GameClient](../../../app/game/GameClient.tsx), `onEliteRecognitionCommandV174`, `onElderAssemblyCommand`, `persistSocialProgress` | Journal et chronique de ces reconnaissances sont soumis ensemble au writer de campagne ; un refus reste un résultat en attente. | Un réducteur ayant accepté la commande n'est pas une sauvegarde réussie. Aucun stockage global nouveau n'est supposé. |

La piste numérique utilise actuellement 0, 1 500, 5 000 et 8 000 comme seuils de ses quatre IDs ; le départ à zéro de young-blood est une compatibilité explicitée dans V166. La bible situe aussi Young Blood à 500 sur son échelle plus large. Ce sont deux représentations à présenter correctement, pas un nombre à corriger silencieusement. Les titres Adjudicator, Philosopher et la forme ultime Black God restent les propositions de projet signalées dans la bible ; Ancient y est un titre d'âge, pas un raccourci obtenu par accumulation de matchs.

### Branche voisine à préserver

La [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), observée au SHA **9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4**, n'est pas fusionnée dans le code inspecté. Ses [préavis temporels](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/temporalDepartureWarningV1.ts) possèdent déjà `temporalDepartureWarningV1`, `temporalDeparturePreflightBlockV1`, `temporalConsentMatchesV1` et un instantané de contexte. Le consentement lie propriétaire, trajet, années avant/après et personnes affectées. Les registres incompatibles, compagnons disparus ou en récupération, déploiements et travaux financés peuvent bloquer le départ concerné.

Son [tableau des échéances](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/historicalCompanionDeadlinesV13.ts) lit contacts acceptés, recrutements et archives ; il n'accorde ni personnage ni année. R4 prévoit de réconcilier ce socle avec les commandes d'ellipse et les responsabilités supplémentaires. Il ne présente pas le préavis comme entièrement absent, ni les résultats de tests annoncés par la branche comme rejoués ici.

## 3. Six notions à montrer sans les confondre

| Notion | Ce qu'elle établit | Ce qu'elle ne livre pas seule |
| --- | --- | --- |
| Expérience et maîtrise | Gestes et disciplines appris, parcours techniques qualifiés | Cérémonie, mandat ou commandement de clan. |
| Honneur et réputation | Actes crédités selon leur source, relations et appréciation du clan | Droit de convertir un score de session en certificat. |
| Rang de profil | Position conservée dans la piste historique de carrière | Tous les chapitres narratifs correspondants. |
| Certificat rituel | Acte nommé accepté par son autorité et sa chaîne de preuves | Possession d'un navire, disponibilité d'un équipage ou droit illimité d'ordonner. |
| Fonction et mandat | Charge, personnes concernées, lieu, durée logique et limites | Nouvelle promotion à chaque service rendu. |
| Époque et disponibilité | Fenêtre permettant une rencontre ou un engagement | Résurrection, vieillissement automatique par temps de menu ou consentement implicite. |

Le panneau de progression doit donner une explication exploitable : « retour solitaire reçu, crête à rapporter », « charge connue mais exercice suspendu », « décision disponible auprès du Leader ». Il peut proposer le chemin vers l'acte manquant. Il ne doit pas masquer une condition derrière une barre d'XP complète ni montrer un personnage indisponible comme témoin immédiatement présent.

Les conditions se classent en acquis durables, moyens présents et décisions ponctuelles. Une chasse reconnue reste acquise ; le poste cérémoniel doit être accessible aujourd'hui ; le mandat porte sur cette opération. Une condition dynamique devenue fausse suspend la prochaine action sans retirer rétroactivement une preuve valide.

## 4. Candidature, sources et examen

Un dossier proposé rassemble l'identité de campagne, le rite visé, la version de ses conditions, les références aux actes natifs et les besoins restant ouverts. Les identifiants proposés du [catalogue](SYS15-RITES-R4-20261208.json) servent à la conception ; ils ne sont pas ajoutés à `CHRONICLE_RITES` par ce fichier.

Une preuve conserve son origine : retour d'expédition, reçu de reine, trace d'exercice, extraction d'une équipe ou témoignage effectivement entendu. Copier le même enregistrement dans les archives, le dossier et le journal ne produit pas trois actes. Un rapport collectif peut établir la participation du trio, mais la contribution individuelle demandée par le rite conserve son propre acteur. L'audience n'attribue pas la prise au membre qui a simplement porté le dossier.

Le contrôle examine aussi le sens de la preuve. Une crête transférée légalement constitue un objet réel, mais ne démontre pas que son détenteur a accompli la chasse exigée. Inversement, une preuve de victoire déjà reçue ne devient pas inexistante parce que son témoin est parti. Le contrat du rite décide s'il exige encore l'original physique à la présentation ; l'archive ne le recrée pas. Les droits de consultation, garde, exposition et consommation restent distincts.

L'examen donne une réponse motivée : prêt, incomplet, contradictoire, incompatible ou hors fenêtre. Un manque de données n'est ni une faute d'honneur ni une falsification prouvée. Le joueur peut rapporter une preuve existante, accomplir la condition manquante, demander un témoin autorisé ou ajourner. En cas de conflit social, le dossier transmet les faits à SYS-06 ; il ne rend pas lui-même un jugement d'exil.

## 5. Épreuve, retour et cérémonie

L'épreuve garde son moteur et sa politique de risque. Les exercices L-06 restent des simulations qualifiées ; une chasse réelle conserve les corps, dégâts, ressources et issues de son système. Un événement spectaculaire du Pit ne devient pas une reine abattue dans Xeno Prime. Les [sauvegardes du Pit](../../../app/game/systems/pitSave.ts), notamment `PIT_SAVE_STORAGE_KEY` et `PIT_SAVE_MAX_APPLIED_RESULT_IDS`, sont séparées de la campagne ; la liste limitée à 1 024 résultats n'est pas une protection éternelle contre toute réimportation.

Un éventuel acte sportif reconnu comme indice de maîtrise devra être explicitement accepté par l'autorité de campagne, avec son mode, sa version, son acteur et son origine vérifiables. R4 n'ouvre aucun crédit d'honneur, marque, objet, rang ou mission depuis un replay ou un entraînement. Le droit d'être évalué reste distinct du droit d'être promu.

Le retour précise qui est arrivé et ce qui a été reçu. Un blessé ramené conserve sa politique médicale ; un absent conserve un dossier de recherche ; un trophée resté dans une soute distante n'apparaît pas sur le socle. Le responsable peut rendre compte d'une réussite partielle sans prétendre avoir accompli la condition « tous revenus ». Aucun quota ne supprime l'individu qui manque.

Au lieu de cérémonie, le joueur rejoint le poste, dispose des preuves requises et entend l'autorité disponible. La validation native produit le certificat une fois. Le choix de regarder ou d'écourter une présentation audiovisuelle ne donne pas une seconde récompense et ne contourne pas le geste ou l'acte requis : les séquences jouables obligatoires restent jouées. Une interruption après inscription reprend la présentation ou ouvre la sortie ; elle ne réarme pas le rite.

Le certificat mentionne ce qui devient possible. Il peut ouvrir la préparation d'un contrat ou reconnaître une fonction ; l'acquisition d'un navire conserve sa voie, son propriétaire et sa réception. Les habitants d'une base ne deviennent pas une escouade disponible parce que leur chef reçoit un titre. Le recrutement, l'accord et la présence de chaque personne restent vérifiés ailleurs.

## 6. Exercer, déléguer et perdre temporairement un droit

Un mandat de service identifie l'autorité, le responsable, les participants concernés, l'objectif, les moyens confiés, la destination du rapport et la condition de clôture. Il engage des capacités réelles. Un Adjutant ne conduit pas simultanément deux sorties ; un mentor réservé par #269 n'est pas libre pour une cérémonie parallèle ; un médecin en intervention reste engagé selon SYS-07/SYS-11.

La délégation demande un remplaçant consentant et apte. Elle transfère seulement les droits prévus et les moyens effectivement remis. Le titulaire garde son histoire et les obligations non transférées. Un ordre reçu par radio ne transporte personne, ne donne pas l'équipement du chef et ne répare pas la liaison rompue avec le groupe.

La [politique du tribunal](../../../app/game/systems/honorTribunalV147.ts), `effectiveRankV147` et `rankTrialsBlockedV147`, conserve ses règles de gel et de blocage. R4 décrit les droits proposés de manière précise : accès à une épreuve suspendu, commandement limité, restitution demandée ou mandat maintenu sous témoin. Il ne remplace pas les décisions existantes par une baisse générale d'XP et n'efface pas un rang acquis de la chronique.

Une accusation infondée peut aboutir à la levée de restriction sans service réparateur imposé. Si la réparation est fondée, l'autorité en fixe les conditions : restituer un bien, sécuriser un passage ou rendre compte d'une mission autorisée. Le rapport d'action ne clôt pas automatiquement le jugement ; l'autorité reçoit le résultat et statue. Une nouvelle faute ne transforme pas arbitrairement l'ancien acquittement en faute rétroactive.

## 7. Préavis avant une vraie transition temporelle

La hausse de rang n'implique pas en soi un saut d'époque. Pour une commande qui en produit réellement un, réutiliser et étendre le préavis vérifié de la branche voisine : propriétaire, commande exacte, révision du plan, passage prévu, personnes connues concernées et engagements affectés. Le joueur doit voir ce qui deviendra indisponible avant de lancer la mission ou la relève irréversible, sans exposer un destin qu'il ne connaît pas encore.

Lire le préavis ne fait pas avancer le monde. Refuser laisse la préparation ouverte et les acquis intacts ; cela ne retire pas un grade déjà reconnu. Une confirmation porte sur cette version de ce passage. Changement de groupe, capture, soin, transit, service réservé, travaux financés, durée ou continuité impose une nouvelle évaluation. L'absence de changement pendant la lecture n'exige pas un nouveau clic à chaque seconde.

Le contrôle se répète au départ et au règlement. Un engagement incompatible doit être résolu par son propriétaire : terminer, reporter, libérer correctement ou effectuer une relève. L'accord sur le saut ne soigne pas un compagnon en récupération et ne transforme pas un disparu en départ volontaire. Si une conséquence nouvelle apparaît au règlement, suspendre avant la mutation temporelle ; conserver les résultats locaux acquis et demander le choix pertinent sans rejouer leurs gains.

Les 80 ans de la relève Elder et les 325 ans d'Ancient ne s'additionnent pas aveuglément à la chronologie des arrivées spatiales. Un raccord versionné doit établir la correspondance des jalons avant toute nouvelle commande globale. Les anciennes preuves restent valides sans inventer une année civile. À défaut de correspondance ou de registre compatible, le nouveau passage temporel reste indisponible ; la sauvegarde ne reçoit pas une mort ou une disparition déduite d'une date fabriquée.

## 8. Persistance et reprise

Le journal de rite et les modifications de chronique détenus par la campagne se règlent avec son writer. Les étapes déjà acquises ont des identifiants stables ; une reprise présente la phase durable connue. Une réponse de commande acceptée mais non persistée reste en attente. Si l'écriture a réussi et seule sa confirmation échoue, rapprocher la version durable avant un nouvel essai ; ne pas rejouer le coût ou le certificat.

Les sources extérieures conservent leurs propriétaires. Une livraison suit le protocole R1 : réservation source, transfert prouvé, effet et reçu ensemble chez le destinataire, acquittement puis clôture. Un résultat de Pit reste un résultat de Pit tant qu'aucun contrat de campagne ne l'admet. Un prêt de matériel de rite ne devient pas une acquisition au changement d'écran.

Une sauvegarde antérieure garde ses accès reconnus et sa chaîne historique. La variante legacy de la chronique reste lisible ; elle n'autorise pas une nouvelle partie à recevoir un ancien rite retiré. Un champ nouveau absent reçoit une valeur compatible sans fabriquer témoin, chasse ou fonction. Une version future inconnue refuse la mutation et garde les données récupérables. L'import d'une vieille copie ne doit pas rouvrir un acte déjà consommé par l'autorité active.

## 9. Quatre parcours originaux en six phases

Ces parcours développent les raccords et conséquences autour des missions existantes ; ils n'ajoutent pas de nouvelles missions au compte historique.

### A — Le second répond des absents

1. **Mandat.** Après la nomination M029 réellement inscrite, un Adjutant reçoit un service de retour d'une cohorte déjà identifiée. Le Leader fixe la destination et les limites ; aucune seconde nomination n'est distribuée.
2. **Préparation.** Vérifier les participants, le matériel confié, les engagements et les passages compatibles. Un élève encore soigné ne rejoint pas le groupe par simple affectation.
3. **Action.** Une rupture de route impose regroupement, détour ou secours. Le responsable distribue les tâches aux acteurs disponibles et accompagne le déplacement réel.
4. **Retour.** Recompter les arrivants, recevoir les blessés et garder le dossier des absents. Déposer les équipements confiés selon leur état effectif.
5. **Décision.** Le Leader examine les faits. Retour complet et obligation tenue permettent de reconnaître le service ; une issue partielle laisse les obligations attribuées à leur propriétaire avec un secours adapté. La tentative ne se clôt qu’après confirmation durable du rapport et de ces responsabilités. Un writer refusé ou une confirmation incertaine maintient l’attente, sans libérer les engagements.
6. **Suite.** Libérer les réservations réellement closes, enregistrer la responsabilité exercée et ouvrir un futur service approprié. Le rang acquis ne monte ni ne baisse automatiquement.

### B — La crête et les trois voix

1. **Dossier.** Le candidat réunit les références du retour solitaire, de la reine, des huit chasses, de la maîtrise et de L-06. L'ordre actuel ou legacy est identifié avant l'évaluation.
2. **Préparation.** Prévoir la présentation des originaux requis et la disponibilité des témoins. Une photographie du trophée ne déplace pas sa crête depuis une autre soute.
3. **Rapprochement.** Comparer chaque fait à son propriétaire. Deux archives du même retour ne comptent qu'une fois ; une crête achetée ne prouve pas la chasse personnelle.
4. **Audience.** Rejoindre les postes natifs, présenter et entendre. L'absence d'un témoin permet ajournement ou représentation autorisée, sans effacer sa déposition déjà reçue.
5. **Reconnaissance.** Déléguer la validation au rite Elite existant, avec ses conditions finales. Inscription et chronique sont confirmées avant l'annonce d'un droit nouveau.
6. **Suite.** Montrer les voies désormais préparables et leurs moyens manquants. Aucun navire, équipage, mandat d'Enforcer ou gain de Pit n'est créé par cette seule cérémonie.

### C — Un titre, une charge suspendue

1. **Notification.** Un titulaire conserve son rang, mais reçoit une restriction de commandement identifiée après une affaire recevable. La notification distingue accusation, mesure provisoire et décision.
2. **Examen.** Présenter les faits et les témoignages réellement reçus. Une origine commune n'est pas comptée comme plusieurs témoins indépendants.
3. **Action conditionnelle.** Si une réparation est fondée, accomplir le service autorisé avec participants et moyens réels. Si l'accusation est écartée, passer directement au règlement motivé sans dette inventée.
4. **Remise.** Rapporter biens, personnes et résultat au destinataire compétent ; un échec partiel ne s'annonce pas comme réparation achevée.
5. **Décision.** L'autorité lève, adapte ou maintient la restriction selon les faits. Le registre conserve l'historique de l'affaire et le certificat antérieur.
6. **Suite.** Reprendre seulement les fonctions autorisées et libérer les engagements terminés. Une visite ultérieure ne rejoue ni restitution ni réhabilitation.

### D — Ceux qui prennent la veille

1. **Dossier.** Le candidat présente les actes de mentorat et de jugement exigés par l'assemblée Elder. Si la relève est déjà inscrite, seule sa conséquence nouvelle est ouverte.
2. **Préparation.** Identifier le remplaçant, ses engagements et les biens à remettre. Le préavis expose le passage prévu et les indisponibilités connues avant l'engagement.
3. **Choix.** Accepter ce plan précis ou différer. Une nouvelle capture ou affectation invalide sa préparation ; les anciens actes restent acquis pendant la résolution.
4. **Relève.** Jouer la remise, puis confirmer l'opération native et le raccord temporel compatible. Le résultat ne devient utilisable qu'après l'écriture durable requise ; un refus conserve la phase en attente.
5. **Réception.** Vérifier fonctions transmises, présence du successeur et lieux de garde. Le remplaçant reste un individu distinct ; les pertes et adieux ne sont ni maquillés ni rejoués.
6. **Suite.** Reprendre conseil ou engagement itinérant dans les limites reconnues. Le certificat Elder n'accorde pas Ancient, ne refait pas l'ellipse et ne livre pas automatiquement un héritage matériel.

## 10. Présentation et production audiovisuelle

Les interfaces doivent relier condition, cause et action possible : preuve manquante, autorité attendue, voie vers le poste, risque connu du passage d'époque. Les aspects techniques des versions et reçus restent dans le diagnostic ; le joueur voit ce qu'il peut faire et les conséquences de son choix. Les motifs de refus doivent rester lisibles au clavier, à la manette et au tactile sans faire défiler simultanément le monde.

La production comprend arrivée et retrait du cercle, présentation d'une prise, gestes de témoin, remise d'un signe, transfert de registre, relèves et réactions du groupe. Les pièces modulaires conservent pivots, profondeur et proportions de l'acteur. Une voix enregistrée peut être entendue comme archive, avec une présentation distincte d'un témoin physiquement présent. Le décor, le son optionnel et les VFX n'accordent aucun état de jeu à eux seuls.

Ces animations, scènes et variantes devront être rapprochées des ressources existantes puis qualifiées sur leurs références. R4 ne produit ni sprites ni preuve de fidélité 1:1. L'accès à une arène, un bouton actif ou une vidéo de cérémonie ne démontre pas le parcours complet avec refus, retour, sauvegarde et responsabilité exercée.

## 11. Douze travaux de production

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS15-R4-01 | P0 | Cartographier rang de profil, chronique, honneur et droits | L-01 à L-10, V166/V169, chronique | Deux pistes explicites, ordre actuel et legacy préservés ; SYS15-QA-R4-001. |
| SYS15-R4-02 | P0 | Rapprocher preuves par origine et propriétaire | SYS15-R4-01, dossiers natifs | Copies non cumulées, original et acte distingués, refus motivés ; SYS15-QA-R4-002. |
| SYS15-R4-03 | P1 | Raccorder le mandat après nomination Adjutant | SYS15-R4-02, SYS07-R3-05, M029 | Participants identifiés, retour réel, obligation partielle conservée sans nouveau rang ; SYS15-QA-R4-003. |
| SYS15-R4-04 | P1 | Étendre le dossier de préparation Elite sans doubler le rite | SYS15-R4-02, L-05/L-06/L-07 | Huit chasses, traces, maîtrise, retour solitaire et crête relus par propriétaires ; SYS15-QA-R4-004. |
| SYS15-R4-05 | P1 | Relier décision, cérémonie, reçu et sortie | SYS15-R4-03, SYS15-R4-04 | Dernier acte durable, reprise sans deuxième certificat, sortie jouée ; SYS15-QA-R4-005. |
| SYS15-R4-06 | P1 | Définir mandats, disponibilité et relève des fonctions | SYS15-R4-05, SYS-04/11 | Aucun équipage créé, acteur non dédoublé, délégation bornée et reçue ; SYS15-QA-R4-006. |
| SYS15-R4-07 | P0 | Isoler résultats Pit et qualification de campagne | SYS15-R4-02, SYS07-R3-08, SYS-14 | Replay et entraînement sans crédit de campagne ; indice éventuel soumis autorité ; SYS15-QA-R4-007. |
| SYS15-R4-08 | P0 | Réconcilier préavis existants et ellipses narratives | SYS15-R4-01, SYS-16, #269 | Accord lié au passage exact, contrôles départ/règlement, pas de double horloge ; SYS15-QA-R4-008. |
| SYS15-R4-09 | P1 | Raccorder restrictions, examen et restauration ciblée | SYS15-R4-06, SYS-06, tribunal V147 | Acquis conservés, accusation écartée sans réparation forcée, droits bornés ; SYS15-QA-R4-009. |
| SYS15-R4-10 | P0 | Raccorder versions, writer et reprises incertaines | SYS15-R4-03, SYS15-R4-04, SYS15-R4-08, SYS15-R4-09 | Aucun effet avant persistance, propriétaire/version/reçu relus, anciennes parties intactes ; SYS15-QA-R4-010. |
| SYS15-R4-11 | P2 | Produire gestes, parcours et retours accessibles | SYS15-R4-05, SYS15-R4-06, rigs et scènes | Quatre parcours en six phases, présence et archive distinctes, entrées qualifiées ; SYS15-QA-R4-011. |
| SYS15-R4-12 | P2 | Qualifier raccords complets et conservation des acquis | SYS15-R4-01 à SYS15-R4-11 | Douze recettes jouées sur SHA/mode ; comportement, art et performance séparés ; SYS15-QA-R4-012. |

Les [douze recettes SYS-15](SYS15-SCENARIOS-R4-20261208.json) restent toutes non exécutées. Le catalogue décrit quatre rites ou mandats de raccord, pas quatre nouvelles implémentations. Aucun build, test runtime, parcours navigateur ou examen artistique n'est revendiqué par ce chapitre.
