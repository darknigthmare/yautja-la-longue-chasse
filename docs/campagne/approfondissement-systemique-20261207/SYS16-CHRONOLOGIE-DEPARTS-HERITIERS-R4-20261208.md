# SYS-16 R4 — Chronologie, départs et héritiers

**8 décembre 2026 · Conception originale à raccorder · Aucun nouveau comportement de jeu implémenté par ce document.**

Cette passe approfondit la [fiche SYS-16](16-timeline-vivante-canon-et-heritage.md). Parent documentaire : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c** ; code inspecté sur cette branche : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La [bible de campagne](../BIBLE_DE_CAMPAGNE.md), les décisions L-01 à L-10, les [règles des compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md) et le [complément Warp](../WARP_UNIVERSE.md) conservent leurs identités et leurs priorités.

Le résultat recherché est concret : savoir qui peut encore accompagner le joueur, annoncer ce qu'un engagement ferait perdre, préserver les histoires déjà vécues, puis rencontrer des successeurs qui possèdent leur propre existence. Les quatre parcours ci-dessous sont des situations originales de conception. Ils ne créent ni dates officielles, ni nouveaux personnages canoniques, ni quatre missions ajoutées aux 68 fiches historiques.

## 1. Audit : plusieurs horloges et des propriétaires déjà réels

| Source inspectée | Contrat observé | Limite pour SYS-16 |
| --- | --- | --- |
| [clanChronicle](../../../app/game/systems/clanChronicle.ts) : CHRONICLE_EVIDENCE, CHRONICLE_RITES, getChronicleRank | Les preuves elder-time-passage et ancient-time-passage appartiennent à des reconnaissances narratives ; les anciens ordres de rites restent lisibles. | Une preuve d'ellipse n'est pas un calendrier universel. Le rang calculé du profil et le rang narratif restent distincts. |
| [elderAssemblyV168](../../../app/game/systems/elderAssemblyV168.ts) : ELDER_RELIEF_YEARS, commitElderAssembly | La relève Elder annonce 80 années ; confirm-relief exige assemblée, reconnaissance Elite, révision et chronique admissibles. | Conserver cet acte ; ne pas lui additionner silencieusement les années d'un autre système. |
| [ancientHearingR2M056](../../../app/game/systems/ancientHearingR2M056.ts) : ANCIENT_SERVICE_POSTS, ancientHearingView | Trois relèves de 100, 125 et 100 années, séparées par des contrôles, produisent 325 années narratives. | Chaque ordre reste une étape du journal ; lire une archive n'avance pas toute la galaxie. |
| [elderNarrativeRank](../../../app/game/systems/elderNarrativeRank.ts) et [clanShipOperations](../../../app/game/systems/clanShipOperations.ts) : completeNarrativeSeniorRite, actClanShipOperations | Les cérémonies validées raccordent leurs preuves au rang. L'audience Ancient demande les actes et la présence requise. | Aucun certificat R4 concurrent ; les sources et leurs callers restent propriétaires. |
| [earthOkavangoV171](../../../app/game/systems/earthOkavangoV171.ts) : earthOkavangoAccessV171 | L'admission terrestre dérive E1, E3 ou E4 des preuves d'ellipse ; le déplacement vérifie aussi coque et routes. | Ces étiquettes d'accès ne fixent pas une année civile pour tous les personnages. |
| [warpEpochsV165](../../../app/game/systems/warpEpochsV165.ts) : departWarpV165, returnFromWarpV165, branchVisitV165 | Un voyage actif, un retour réservé et des visites par branche ; les états de populations, morts et objets restent situés. | L'année de destination ne vieillit ni ne rajeunit automatiquement la campagne. Une reconnaissance jouable ne prouve pas toute la chronique cinéma. |
| [planetInsertion](../../../app/game/systems/planetInsertion.ts) : inspectExpeditionRoster, settleExpeditionOutcome | Recrutement, affectation et disponibilité ready/recovering/missing ont leurs contrats ; les résultats de mission modifient ces disponibilités. | Une frontière d'époque ne guérit pas un blessé et ne résout pas une disparition. |
| [heritageV152](../../../app/game/systems/heritageV152.ts) : receiveHeritageV152, moveHeritageWeaponV152 ; [campaignSlots](../../../app/game/systems/campaignSlots.ts) : createHeirCampaignSlot | Le legs est reçu à la création d'une autre partie, avec propriétaire distinct, refus des réclamations déjà connues et emplacement unique de l'arme léguée. | Ce mécanisme de nouvelle partie ne recrute pas un héritier PNJ dans la campagne courante. |
| [hardcoreV155](../../../app/game/systems/hardcoreV155.ts) : recordHardcoreDeathV155, closeHardcoreChronicleV155 | Mort constatée puis clôture confirmée ; une chronique morte ne reprend pas la chasse et un legs déjà scellé reste unique. | Absence, départ historique et mort sont trois faits différents ; aucune mort fabriquée par l'horloge. |
| [legacyFinaleR2](../../../app/game/systems/legacyFinaleR2.ts) : legacyFinaleMatchesSaveR2, legacyFinaleSuccessorR2 ; [save](../../../app/game/save.ts) : parseSaveImport, writeSaveWithStatus | Les transmissions et leurs témoins déjà enregistrés sont conservés ; imports et écritures rapprochent les journaux et leurs successeurs admissibles. | Un témoin absent ensuite n'efface pas une preuve reçue. Cette protection ne remplace pas l'audit d'un nouveau champ temporel. |

### Branche voisine à réconcilier, distincte de main

La [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) est observée à **9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4**, sans fusion ni tests rejoués ici. Ses sources ont déjà un [calendrier fondé sur les arrivées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/galacticChronologyV1.ts), un [préavis avant voyage](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/temporalDepartureWarningV1.ts) et un [départ historique raccordé à l'arrivée](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/historicalDepartureV1.ts).

Ce préavis indique les compagnons réellement concernés et les contacts acceptés ; il refuse un départ incompatible avec mission, travaux financés, disparition ou récupération. Son consentement lie propriétaire, voyage, années et identités affectées. Son empreinte d'interface ignore le compteur de temps joué. Le départ conserve les archives, retire les affectations et ne transforme pas le rappel vers un film en décès joué. Les [adieux V18](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/adieux-historiques-v18.md) existent comme dialogues facultatifs ; ils ne remplacent pas la confirmation du saut.

Le [rapport V20](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/heros-historiques-heritiers-factions-v20.md) étend le domaine à douze historiques et douze représentants originaux, avec Dark/Exalted indépendants. Il signale encore **S-V20-001**, l'année 2004 trop grossière pour ordonner les événements de Bouvetøya et le rappel de Wolf. R4 approfondit ce manque et les raccords aux ellipses ; il ne recatalogue pas ces acteurs ou leurs 84 étapes supplémentaires. Les [soins V28 de #285](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md) conservent aussi leurs échéances historiques : soigner ne rappelle pas un personnage déjà parti.

## 2. Séparer événement, présence et connaissance

Le dossier d'une fenêtre comporte un acteur identifié, sa continuité, un événement d'ouverture, les conditions de rencontre et de recrutement, un événement de fermeture et la source de ces règles. Une borne inconnue reste inconnue. « Disponible avant son récit » est une adaptation de campagne à sourcer ; cela ne prouve pas que le personnage se trouvait officiellement sur notre navire, ni qu'une année de décès est connue.

Trois lectures sont nécessaires. **La vérité de continuité** décide quels événements peuvent exister. **La présence jouable** indique où se trouve l'individu, avec ses engagements. **La connaissance du joueur** contient seulement les informations reçues. Une fenêtre peut se fermer sans que le journal annonce la mort exacte du personnage. Le message peut dire « a répondu à l'appel de son clan » ; la nouvelle de son destin arrive ensuite par une source et un événement distincts.

Un personnage indisponible ne perd pas automatiquement toute relation. Distinguer accord, affectation, installation, déploiement, convalescence, captivité et départ définitif. Un départ temporaire conserve les affaires et la place de retour selon le contrat existant ; un départ définitif libère l'affectation selon une opération confirmée. Une salle fonctionnelle n'est pas une chambre personnelle : retirer une alcôve ne supprime pas l'infirmerie ou les archives communes.

Le registre accepte des sources confirmées, des adaptations originales, des continuités alternatives et des faits à vérifier. Il n'élève jamais une source incertaine au rang de date officielle lors d'une migration. Une identité possédant plusieurs noms reste un seul individu ; un rôle de garde ou un preset visuel ne devient pas un acteur vivant par simple entrée de catalogue.

## 3. Faire avancer la campagne une seule fois

L'événement temporel proposé possède une origine : arrivée confirmée, commande de relève, conclusion d'un récit ou activité explicitement reliée à l'époque. Il indique l'état logique avant, l'état logique après, le propriétaire et la version de correspondance. Le nombre d'arrivées de la branche voisine, les 80 années Elder et les 325 années Ancient ne s'additionnent pas implicitement. Une même scène ne doit pas compter comme arrivée puis comme nouvelle ellipse si les deux décrivent le même passage.

La correspondance entre ces horloges reste à produire sur une révision choisie. Pour une nouvelle commande qui promet une conséquence globale, une correspondance absente bloque cet engagement avant mutation. Une ancienne preuve de rite reste recevable dans son domaine sans qu'une date soit reconstruite arbitrairement. Les accès historiques déjà gagnés restent conservés ; la mise à niveau ne joue pas rétroactivement tous les départs oubliés.

Les secondes locales, tours militaires, années narratives et étapes ordonnées gardent leurs unités. Menu, pause, chargement, horloge du système et fermeture de l'application ne franchissent aucune fenêtre. Une visite du Warp choisit une branche et son récit ; elle ne remplace pas la date de la campagne principale par celle affichée sur la destination. Le retour réservé du Warp reste possible selon son contrat propre, même si une autre opportunité est fermée dans la branche visitée.

La sauvegarde doit retenir les événements acquis et leurs origines, pas seulement la dernière année affichée. Un reçu déjà appliqué ne provoque aucun second départ. Un import ancien ne rouvre pas une fenêtre consommée sur la même lignée. Une restauration volontaire suit les règles d'import du propriétaire ; elle n'est pas présentée comme une garantie contre toute copie externe d'une sauvegarde locale.

## 4. Prévenir avant l'engagement qui change réellement l'époque

Le préavis porte sur **la commande qui produit le changement**, jamais sur toute hausse d'honneur ou de rang calculé. Il apparaît avant le lancement d'une mission à ellipse et avant l'engagement d'une relève concernée. Il présente la période visée, les personnes ou contacts connus qui partiront, les arcs ou adieux encore ouverts et les obligations à résoudre. Les motifs inconnus restent masqués ; annoncer une perte de disponibilité n'exige pas de révéler le futur décès.

Réutiliser les propriétaires et le dialogue de la branche voisine lorsqu'ils sont intégrés. Pour la future extension narrative, l'accord doit identifier commande, campagne, révision du plan, événement visé, correspondance d'horloge et conséquences connues. Il n'est ni certificat de rang, ni autorisation de mutation des stocks. Lire le préavis ne réserve pas un compagnon ; confirmer le voyage ne le guérit pas.

Recalculer au moment de l'engagement puis au règlement. Un autre compagnon accepté, une nouvelle disparition, un spécialiste engagé, un chantier payé, une durée différente ou une source de continuité corrigée invalide le contexte concerné. Revenir au préavis indique précisément la différence. Les secondes passées à lire la fenêtre ou une option sonore changée ne doivent pas invalider cet accord.

Si une divergence apparaît après le départ, conserver le trajet réellement acquis et ses coûts. Suspendre la conséquence temporelle au point de reprise sûr prévu ; ne pas rembourser fictivement le carburant, téléporter l'équipe ou valider l'époque en forçant les obligations. Résoudre le conflit ou présenter le consentement adapté avant la mutation restante. Une mission annulée avant engagement libère ses réservations admissibles ; une mission déjà accomplie conserve ses preuves.

## 5. Ordonner plusieurs événements dans une même période

Le problème S-V20-001 appelle un **ordre de sous-phases**, pas une nouvelle année inventée. La conception distingue l'appel du rite, l'événement du vaisseau et le rappel du nettoyeur, selon les faits à qualifier dans les sources du récit. Ces libellés de travail ne constituent ni scènes produites ni dates officielles. Chaque sous-phase possède ses propres personnes affectées et peut laisser les autres encore disponibles.

Un graphe d'événements fixe les précédences nécessaires et accepte des événements indépendants. Il n'impose pas qu'un joueur ait vu une cinématique pour que l'événement du monde soit acquis. En revanche, la connaissance précise et les dialogues de deuil exigent leur propre information reçue. Sauter une cinématique déjà réglée ne saute pas le dépôt d'un objet ou la réception d'un témoin.

Une grande ellipse peut traverser plusieurs sous-phases. Le plan annonce la fermeture cumulée des opportunités connues et résout les événements dans leur ordre causal, sous la même opération logique. Il ne distribue pas automatiquement les équipements, adieux, récompenses ou représentants correspondant à chaque seuil. Si une étape exige une personne engagée dans un secours non résolu, ce conflit bloque avant l'engagement ou suspend la transaction prévue ; il ne se résout pas par effacement.

## 6. Départs, personnes empêchées et garde des biens

Avant le départ définitif, dresser le bilan de l'acteur : corps et lieu, mission, soins, objets confiés, installation et obligations. Les soins R3 et les postes V28 gardent leurs coûts et reçus. Une personne captive n'est pas remise au clan parce que plusieurs années passent. Une personne transportée reste liée au porteur ou au véhicule tant qu'un dépôt ou transfert réel n'a pas confirmé une autre garde.

Le préavis offre des choix compatibles : finir le secours, achever ou annuler un travail selon les matériaux déjà consommés, remettre une garde, ou différer la mission chronologique. Il n'impose pas l'achat d'un service fictif pour franchir un seuil. Un refus ne supprime pas la personne et ne transforme pas une indisponibilité technique en mort narrative.

Un objet prêté exige restitution ou mandat documenté. Le matériel personnel d'un chasseur qui part reste le sien ; sa fidélité ne le donne pas au joueur. Les œuvres mémorielles aux archives n'activent aucun bonus de présence et ne dupliquent pas l'original exposé. Si la destination et la source relèvent de sauvegardes distinctes, conserver le protocole R1 : réserve, transfert prouvé, effet et reçu ensemble chez le destinataire, acquittement puis clôture. Un calendrier ne fournit pas une transaction globale.

## 7. Succession : reprendre une piste avec une autre personne

Trois héritages restent séparés : le témoignage transmis dans le monde, le recrutement d'un représentant original et le legs entre parties V152. Le premier peut exister sans les deux autres. Une archive de loyauté reçue éclaire les paroles d'un nouvel allié ; elle ne lui donne ni souvenir direct des scènes, ni accord déjà signé, ni statistiques et armes de son prédécesseur.

Le représentant se présente avec un nouvel identifiant, une relation de clan attestée ou originale annoncée, un objectif et des limites propres. Il peut être un disciple, un proche ou un membre de la même tribu cherchant vengeance. Aucune filiation biologique n'est inventée pour expliquer le remplacement. Sa mission personnelle et son consentement restent nécessaires ; apparaître dans un dialogue ne réserve pas sa cabine.

La mort autorisée ferme l'instance vivante de l'ancien acteur. Le représentant n'annule ni cette mort ni les dettes ou faits du dossier. Une accusation n'établit pas à elle seule une condamnation Bad Blood ; la qualification revient à SYS-06. Un héritier peut demander réparation à partir d'une preuve recevable sans obtenir automatiquement une sentence.

Le legs V152, lui, conserve son parcours de nouvelle partie : propriétaire différent, emplacement vide, testament valide et réclamation unique dans les emplacements vérifiables. L'original de l'arme conserve un seul lieu ; le masque mémoriel ne devient pas une deuxième possession active. Les bonus existants appartiennent à ce contrat et ne sont pas redistribués à chaque représentant PNJ.

## 8. Quatre parcours originaux en six phases

### A — L'appel avant la longue relève

| Phase | Déroulé et issue observable |
| --- | --- |
| Découverte | Au conseil, une mission propose une absence longue. Le joueur voit le rôle qu'il assumera et les contacts déjà connus qui deviendraient indisponibles. |
| Préparation | Il rejoint les archives et choisit de conclure un adieu facultatif. Une conversation refusée reste ouverte ; rien n'oblige à finir toutes les loyautés. |
| Engagement | Le plan relit équipe, état des soins et engagements. Un allié nouvellement accepté impose une prévision actualisée, avec la différence affichée. |
| Action | Le joueur accomplit les actes du parcours existant. Les preuves appartiennent au rite ; la confirmation du préavis ne vaut aucun succès. |
| Retour | Le règlement compare l'événement autorisé et les propriétaires. Une écriture refusée conserve la reprise, sans annoncer que les compagnons sont déjà partis. |
| Conséquence | L'ellipse confirmée ferme seulement les fenêtres prévues. Le joueur retrouve les archives conservées et les services réellement disponibles. |

### B — Deux appels dans la même période

| Phase | Déroulé et issue observable |
| --- | --- |
| Découverte | Un signal annonce le départ d'un groupe pour son rite. Un autre chasseur attend un ordre différent ; le partage d'une année ne les confond pas. |
| Préparation | Le joueur consulte ce qu'il connaît des deux appels. Les conséquences inconnues restent formulées comme indisponibilités possibles, sans annonce de décès. |
| Engagement | Le premier événement est confirmé avec ses seuls acteurs. La seconde fenêtre conserve son état jusqu'à la preuve du déclencheur suivant. |
| Action | Une information réelle provenant de l'événement intermédiaire est reçue ; elle ouvre la sous-phase suivante sans prétendre que le joueur l'a vécue. |
| Retour | Une relecture du même message ne retire aucune personne supplémentaire. Une interruption conserve le dernier événement confirmé et son information connue. |
| Conséquence | Le second appel ferme sa propre fenêtre. Les hommages éventuels attendent une nouvelle recevable, et les représentants restent des rencontres distinctes. |

### C — Le poste encore occupé

| Phase | Déroulé et issue observable |
| --- | --- |
| Découverte | Le briefing détecte un chasseur historique encore en récupération et un objet confié au poste. Le changement d'époque est annoncé mais indisponible. |
| Préparation | Le joueur rejoint le service réel, finance l'intervention admissible et organise la garde de l'objet. La réservation seule ne constitue pas traitement. |
| Engagement | Une demande concurrente de secours est refusée tant que le praticien reste réservé. Une interruption médicalement sûre ou une relève confirmée peut ensuite le libérer ; le patient conserve son lieu et son départ historique n'est pas forcé. |
| Action | Le soin, le dépôt et la remise sont confirmés par leurs propriétaires. Une partie des ressources consommées reste consommée si le travail s'interrompt. |
| Retour | Le joueur revient au briefing. Le plan relit l'aptitude et les reçus ; l'ancien consentement n'autorise pas les nouvelles conséquences. |
| Conséquence | Après nouvel accord recevable, le départ peut être réglé ; sinon la mission chronologique est différée avec tous les acquis locaux conservés. |

### D — Celui qui reprend la piste

| Phase | Déroulé et issue observable |
| --- | --- |
| Découverte | Une source recevable confirme le destin de l'ancien chasseur. Un membre original de sa tribu demande à voir ce qui a réellement été rapporté. |
| Préparation | Le joueur apporte un témoignage déjà archivé ; une simple copie n'ajoute pas une deuxième source indépendante ni un trophée matériel. |
| Engagement | Le nouvel individu expose ses propres conditions. Il peut refuser l'expédition ; l'histoire de son prédécesseur n'impose pas son recrutement. |
| Action | Une chasse originale confronte le récit à un lieu praticable, avec retour et preuve. Une issue partielle laisse ouverte la question non résolue. |
| Retour | Le rapport distingue fait, supposition et demande de réparation. La justice reçoit les faits admissibles sans condamnation automatique. |
| Conséquence | L'accord et l'affectation du nouveau venu suivent leurs règles. Aucun équipement ou bonus du mort n'est copié, et son mémorial reste une archive. |

## 9. Données, reprises et compatibilité

Le [catalogue de quatre fenêtres](SYS16-FENETRES-R4-20261208.json) décrit des machines d'états de conception, pas un format importé. Le futur raccord doit porter identité de campagne, continuité, événement source, version de correspondance, état logique avant/après, acteurs affectés et accusés des propriétaires. Un champ « année » isolé ne suffit pas à vérifier un consentement ou une sous-phase.

Séparer préparation, engagement et effet durable. Une écriture refusée n'affiche pas de départ accompli ; une écriture dont seule la confirmation manque se rapproche sans réappliquer l'effet. Une réservation ancienne ne remet pas un acteur en deux lieux. Une commande d'une autre campagne, une étape déjà consommée ou une version future inconnue refuse la mutation et garde les données récupérables.

Les nouvelles sauvegardes et migrations doivent maintenir la distinction entre faits anciens et obligations futures. Ne pas créer un adieu, une mort, une dette ou un recrutement pour remplir un champ absent. Les preuves locales déjà enregistrées restent acquises. Les profils THE PIT, replays et Chroniques cinéma peuvent représenter un personnage de leur récit ; ils ne rouvrent jamais son instance de campagne. Les Réécritures déclarent explicitement leur continuité et leurs droits limités de transfert.

## 10. Art, présentation et critères de production

Le joueur doit comprendre la conséquence sans lire un schéma technique. Le préavis montre personnes concernées, lieu actuel, opportunités à conclure et choix disponible ; les détails de version restent dans le diagnostic. Les icônes de présence, absence, souvenir et acteur alternatif doivent être distinguables sans dépendre de la couleur seule. Les noms inconnus et le sort non appris restent protégés par le journal de connaissances.

Produire les gestes de départ, remise d'affaires, consultation d'archive, salut, refus et rencontre du représentant sur les gabarits réels. Un saut de scène ne remplace pas un embarquement requis. Les voix, mandibules, regards et sons signalent l'événement confirmé ; ils ne font pas croire à la présence physique d'un portrait d'archive. Les salles, silhouettes et équipements historiques exigent leur revue de source ; les héritiers originaux ont une identité visuelle propre.

La première tranche doit relier une commande narrative existante à une fenêtre connue, avec différer, accepter, contexte modifié et reprise après refus d'écriture. La seconde ordonne deux événements sans modifier leurs dates de source. L'extension aux autres personnages suit leurs dossiers réconciliés, sans recopier une liste d'héritiers ni convertir une mention « source à vérifier » en recrutement.

## 11. Travaux de production

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS16-R4-01 | P0 | Réconcilier les horloges et propriétaires sur les révisions d'intégration choisies | Aucune | Arrivées, relèves et Warp gardent unités, origines et limites distinctes. |
| SYS16-R4-02 | P0 | Définir événement temporel et correspondance versionnée sans date inventée | SYS16-R4-01 | Une source non mappée ne provoque aucun changement global implicite. |
| SYS16-R4-03 | P0 | Raccorder le préavis existant aux commandes narratives qui changent réellement l'époque | SYS16-R4-02 | Prévision ciblée, différer possible, hausse de profil sans saut hors périmètre. |
| SYS16-R4-04 | P0 | Revalider accord et engagements avant départ puis règlement | SYS16-R4-03 | Acteur, plan, continuité ou obligation modifiés suspendent la mutation concernée. |
| SYS16-R4-05 | P0 | Ordonner les sous-phases historiques de S-V20-001 | SYS16-R4-02 | Deux appels d'une même période ferment seulement leurs fenêtres respectives. |
| SYS16-R4-06 | P1 | Raccorder indisponibilité, soin, captivité, portage et garde des biens | SYS16-R4-04 | Aucun patient effacé, guérison gratuite ou transfert sans réception. |
| SYS16-R4-07 | P1 | Séparer vérité de continuité et connaissance transmise au joueur | SYS16-R4-05 | Départ connu sans décès annoncé ; témoignage reçu conservé après absence. |
| SYS16-R4-08 | P1 | Raccorder les représentants existants à leurs propres accords et preuves | SYS16-R4-06, SYS16-R4-07 | Nouvel individu sans équipement, statistiques ou reçu du prédécesseur copiés. |
| SYS16-R4-09 | P1 | Préserver legs entre parties, original unique et isolation des modes | SYS16-R4-02, SYS16-R4-08 | V152 conserve ses droits ; PIT, Warp et mémoire ne recrutent personne dans la campagne. |
| SYS16-R4-10 | P1 | Produire migrations et reprise des événements temporels | SYS16-R4-04, SYS16-R4-05, SYS16-R4-09 | Anciennes preuves conservées ; refus futur/périmé ; aucune seconde application après reprise. |
| SYS16-R4-11 | P2 | Produire préavis lisible, scènes d'adieux et rencontre du représentant | SYS16-R4-07, SYS16-R4-08 | Présences, gestes, voix et informations connues correspondent à la situation réelle. |
| SYS16-R4-12 | P2 | Jouer les quatre parcours et leurs refus sur les propriétaires raccordés | SYS16-R4-06, SYS16-R4-10, SYS16-R4-11 | Recettes, versions, captures et limites consignées ; aucune validation artistique déduite des JSON. |

Les [douze recettes SYS-16](SYS16-SCENARIOS-R4-20261208.json) restent **non exécutées**. Cette passe vérifie documents, références et graphes ; elle ne mesure ni comportement du jeu, ni performances, ni qualité artistique et ne produit aucun asset.
