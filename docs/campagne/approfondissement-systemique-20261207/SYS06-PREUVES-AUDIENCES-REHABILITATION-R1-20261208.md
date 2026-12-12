# SYS-06 R1 — Preuves, audiences et réhabilitation

**8 décembre 2026 — CONÇU ; aucune modification du moteur, aucun scénario exécuté, aucun asset produit par ce lot.**

Cette extension approfondit [SYS-06](06-honneur-rites-et-bad-blood.md) et les [règles communes](REGLES_TRANSVERSALES.md). Elle prépare une justice de chasse lisible : comprendre les faits retenus, poursuivre une action concrète, répondre devant l'autorité compétente et vivre avec une décision durable. Elle ne crée ni monnaie d'honneur, ni rang, ni chronologie parallèle. Les quatre parcours et les valeurs R1 sont des **créations originales du projet**, pas des affaires ou des règles universelles attestées dans la franchise.

Base réellement inspectée : **main, e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Les branches SYS-02, SYS-19 et personnalisation poursuivent leurs propres travaux. Le présent dossier consomme leurs futurs rapports vérifiés ; il ne spécifie pas à nouveau secours spatial, sabotage, recrutement ou héritiers.

## 1. Audit : ce que le dépôt fait déjà

| Source vérifiée et symboles | Comportement observé | Limite pour R1 |
| --- | --- | --- |
| [justice.ts](../../../app/game/systems/justice.ts) — JusticeProgress, applyJusticeAction, getJusticeRouteControl | Trois affaires scénarisées ; pièces, identité, transmission, mandats et cinq juridictions ; exil volontaire distinct de Bad Blood ; équipement conservé. | IDs fermés, procédures par panneau ; pas une simulation complète d'Enforcers physiques. Une accusation falsifiée transmise peut produire un mandat de capture, sans prouver la culpabilité. |
| [honorTribunalV147.ts](../../../app/game/systems/honorTribunalV147.ts) — recordInfractionV147, deliberateV147, applyTribunalActionV147 | Huit catégories, traces et témoins, quatre étapes d'audience, verdict, gel des nouveaux rangs, réparation et seconde chance. | Pas de provenance causale complète, responsabilité d'ordre, révision ciblée ou contrat de réparation particulier. |
| [huntCodeV1.ts](../../../app/game/systems/huntCodeV1.ts) — isDefenselessHumanV1, defenselessKillViolationV1 | Distingue certains humains sans défense ; émet une violation nommée. Les champs disarmed/surrendered sont prévus mais leurs producteurs ne sont pas établis par cette lecture. | Les boss sont exclus de ce classificateur. Ce prédicat local ne constitue pas un code universel pour toutes les espèces et tous les modes. |
| [HuntCanvas.tsx](../../../app/game/HuntCanvas.tsx) — appel de defenselessKillViolationV1 ; [save.ts](../../../app/game/save.ts) — withDefenselessInfractionsV147 | Un humain classé sans défense tué ne produit pas de trophée ; le règlement inscrit une trace de masque au tribunal. | Le raccord ne démontre ni présence d'un témoin, ni récupération physique du masque, ni transmission à l'autorité. Ne pas étendre cette connaissance à toute la galaxie. |
| [save.ts](../../../app/game/save.ts) — applyTribunalActionToSaveV147 ; [GameClient.tsx](../../../app/game/GameClient.tsx) — persistTribunalV147 | Prépare ensemble profil, déclaration de justice et tribunal, puis passe par la persistance sociale de campagne. | Cette transaction locale n'unifie pas les sauvegardes des autres modes. Les producteurs futurs doivent être raccordés un par un. |
| [HonorTribunalPanelV147.tsx](../../../app/game/HonorTribunalPanelV147.tsx), [JusticePanel.tsx](../../../app/game/JusticePanel.tsx) | Les actions attendent l'accusé d'écriture avant d'annoncer leur réussite. | Scènes, déplacements, commandes manette et accès physiques complets non établis. La note finale du panneau tribunal prétend encore qu'aucune chasse n'inscrit d'infraction : elle est dépassée par le raccord ci-dessus. |
| [homeworldSideStoryV66.ts](../../../app/game/systems/homeworldSideStoryV66.ts) — applyHomeworldSideStoryV66 | Sépare observations, aveu, dépôt et condamnation ; une demande de conclusion excessive est refusée. | Histoire particulière « La marque empruntée », pas adaptateur générique. R1 ne rejoue pas son enquête. |
| [clanShipTrophyHearing.ts](../../../app/game/systems/clanShipTrophyHearing.ts) — reduceClanShipTrophyHearing | Audience C-37 d'attribution du mérite, avec ses propres identités et présence. | Aucun crime ou retrait d'honneur ne doit être déduit d'un désaccord d'attribution. |

### Écarts explicites à résoudre avant le code R1

V147 associe sa sanction **exile** à la déclaration **bad-blood** ; [blackGodV162.ts](../../../app/game/systems/blackGodV162.ts), fonction blackGodBadBloodV162, lit également tout tribunal.exile comme Bad Blood. R1 exige de qualifier séparément exclusion territoriale, rupture volontaire et déclaration criminelle. Cette correction reste **à implémenter**, avec lecture compatible des anciens verdicts ; aucun destin historique n'est réécrit par le document.

deliberateV147 acquitte tout le dossier lorsqu'une trace contraire est présentée. R1 demande d'indiquer **quelle affirmation** elle réfute : prouver qu'un trophée appartient au pack ne réfute pas nécessairement un abandon de technologie distinct. Le calcul actuel des pertes compte les pièces à charge, de 500 à 1 500 ; ajouter des copies d'une même source ne doit pas aggraver la peine R1. Les barèmes historiques restent des paramètres du projet, non des faits de lore.

priorEstablishedCount considère actuellement une affaire antérieure sans verdict comme non acquittée. R1 réserve la récidive aux décisions établies et applicables. Enfin complete-reparation accepte une chasse terminée après le verdict ; le code annonce lui-même ce contenu comme provisoire. La future réparation doit avoir un contrat identifié. Rien de cela n'est déclaré corrigé ici.

## 2. Faits, coutumes et connaissances distinctes

Le système conserve quatre niveaux : **fait simulé**, **trace accessible**, **affirmation portée au dossier**, **conclusion de l'autorité**. Une action survenue hors de toute observation peut laisser une trace future ; elle ne renseigne pas immédiatement un juge. L'absence de preuve disponible n'efface pas l'événement. Inversement, une silhouette enregistrée ne prouve pas l'identité de son porteur.

Une pièce décrit sa source, son lieu, sa période de capture, son détenteur, ce qu'elle montre et ce qu'elle ne montre pas. Son état est local, transporté, remis ou reçu par telle autorité. Une transmission confirmée laisse une copie auprès du destinataire ; détruire ensuite le relais ou le masque n'efface pas cette réception.

L'autorité applique une coutume identifiée et versionnée, annoncée avant une obligation connue. Trois **profils de travail originaux**, sans attribution à une tribu officielle, permettent de produire des variantes :

| Profil de coutume proposé | Question centrale | Limite |
| --- | --- | --- |
| Garde du mérite partagé | Qui a réellement traqué, affronté, protégé et prélevé ? | La possession matérielle ne prouve pas la chasse ; aider ne vole pas automatiquement le mérite. |
| Conservation des savoirs du clan | Qu'a-t-on laissé accessible, et quelles possibilités de récupération existaient ? | Une retraite contrainte n'est pas assimilée à un abandon volontaire sans examiner le terrain. |
| Engagement de chasse accepté | Quelle obligation a été annoncée et comprise avant le départ ? | Une préférence d'un autre clan ne devient pas rétroactivement une loi connue du joueur. |

Ces profils ne modifient pas les décisions L-01 à L-10. Deux autorités peuvent reconnaître les mêmes faits et proposer des réparations différentes. Le désaccord est affiché avec sa portée territoriale ; il ne produit pas deux retraits pour une même obligation déjà réglée.

## 3. Contrat de preuve et responsabilité

Champs **proposés**, non exportés par le moteur : caseId, allegationId, sourceEventId, sourceOwnerId, campaignId, continuityId, actorId, targetId, orderId, observedAt, receivedAt, jurisdictionId, customVersion, evidenceId, parentEvidenceId et decisionRevision. Les instants se rattachent à l'horloge de leur système propriétaire ; aucune conversion arbitraire en date de campagne.

Chaque affirmation distingue : acte, auteur, état de la cible, contexte, connaissance de l'acteur, ordre éventuel et conséquence. Elle vaut **non documentée**, **contestée**, **établie dans ce contexte** ou **réfutée sur ce point**. Aucune somme de points de confiance ne remplace ces conditions. Un enregistrement est authentique tout en étant incomplet ; une copie authentique n'est pas une seconde observation indépendante.

| Situation | Responsabilité examinée | Ce qui reste interdit |
| --- | --- | --- |
| Action directe du joueur | Acteur, action, cible et possibilités réelles au moment concerné. | Déduire l'intention d'un simple score de dégâts. |
| Compagnon autonome | Acte propre et connaissances effectivement disponibles au compagnon. | Condamner automatiquement le chef ou tous les membres du clan. |
| Ordre explicite reçu | Texte/commande, destinataire, accusé de réception et application réelle. | Traiter un ordre émis mais non reçu comme exécuté. |
| Ordre ambigu | Sens disponible pour chaque acteur, demande de précision possible et contexte urgent. | Transformer « couvre le passage » en preuve d'un ordre d'abattre une cible rendue. |
| Contre-ordre | Réception avant/après l'action et capacité réelle d'interrompre. | Annuler rétrospectivement un acte déjà accompli ou ignorer un contre-ordre reçu à temps. |
| Témoignage indirect | Ce que le témoin a vu, entendu ou appris d'autrui, avec origine. | Fusionner ces trois catégories en témoin omniscient. |

Un membre absent, blessé ou occupé peut fournir un enregistrement déjà déposé. L'audience n'invente pas sa présence et ne le retire pas d'une mission. Sa loyauté ne transforme pas une parole fausse en preuve fiable. Un témoignage incomplet n'est pas en lui-même un parjure.

## 4. Cycle et transitions de décision

Les nouveaux états s'ajoutent à une couche de dossier rattachée au propriétaire de campagne existant ; ils ne sont pas de nouveaux états V147 déjà acceptés.

| Transition proposée | Préconditions et action réelle | Effet persistant | Refus ou issue alternative |
| --- | --- | --- | --- |
| Signal → dossier à qualifier | Trace ou récit avec source ; identifier l'affirmation. | Signal conservé, sans peine ni mandat automatique. | Source manquante : conserver comme information non attribuable. |
| Dossier → recevable | Pièce reçue, portée connue, sujet identifié pour l'acte concerné. | Autorité et coutume applicables enregistrées. | Identité incertaine : demande d'information, sans capture du joueur par défaut. |
| Recevable → confrontation | Présenter accusation et limites ; joueur disponible au lieu prévu. | Révision du dossier et étapes ouvertes. | Mission active : proposer un retour/ajournement sans téléportation. |
| Confrontation → terrain | Une question déterminante reste accessible par chasse, récupération ou escorte. | Objectif précis et faculté de retrait. | Aucune piste réelle : décider sur limites connues, ne pas générer une preuve providentielle. |
| Terrain → retour | Extraction réelle de personne/pièce par son système propriétaire. | Reçu du transport puis remise au lieu d'audience. | Pièce laissée dehors : dossier local inchangé. |
| Confrontation → décision | Chaque affirmation est traitée ; derniers effets lisibles. | Verdict motivé, portée, obligations et droits affectés. | Contradiction déterminante : ajournement ou acte non établi, pas culpabilité par défaut. |
| Décision → réparation | Obligation acceptée, contrat de chasse/récupération attribué. | Objectifs, propriétaire et conditions de réussite figés. | Rang ou route inaccessible : fournir une tâche accessible, sans forcer une promotion. |
| Réparation → reconnaissance | Preuves du contrat et remise reçues une fois. | Obligation soldée ; seules restrictions liées levées. | Chasse étrangère au contrat : refus explicite. |
| Décision → réexamen | Nouvelle pièce matérielle pertinente, non simple répétition. | Nouvelle révision liée à la décision ancienne. | Aucun élément nouveau : historique consultable, pas nouveau tirage. |

L'audience propose d'écouter, montrer une pièce, préciser un fait, demander une mission ciblée ou accepter une décision expliquée. Le joueur peut partir avant un engagement irréversible ; le dossier reste à son étape. Un refus public d'un ordre contraignant demeure un choix séparé, avec son texte et ses conséquences, jamais l'effet caché du bouton Fermer.

## 5. Paramètres de production bornés

Valeurs R1 **originales à équilibrer**, sans remplacement des paramètres V147 :

- Présentation : trois affirmations principales par écran, huit pièces et huit témoins par volet, avec pagination des données existantes ; aucune suppression silencieuse au-delà.
- Audience courante : objectif de trois à six minutes d'interaction, sans minuterie punitive pendant la lecture. Deux questions de terrain maximum par dossier initial, chacune justifiée.
- Relecture : une répétition d'un même événement et ses copies partagent la même origine ; zéro peine supplémentaire pour ces copies.
- Notification : une annonce initiale puis au plus un rappel par activité de campagne effectivement validée. Hors ligne, aucune convocation ne devient expirée par temps civil.
- Dossier prioritaire : quatre cartes visibles ; les autres restent archivées et consultables. Cette limite d'affichage n'abaisse pas la capacité actuelle de 32 infractions/32 verdicts.
- Réparation initiale : une obligation principale et au plus deux conditions liées à l'acte. Durée visée d'un parcours : douze à vingt-cinq minutes, hors détour volontaire.

Le budget existant de justice vaut deux interventions et le refroidissement jusqu'à 1 800 ticks ; GameClient le fait actuellement avancer par timer de cinq secondes sur certains écrans. Ce mécanisme d'interface **n'est pas l'horloge mondiale**. R1 conserve son contrat tant que le propriétaire de temps de campagne n'est pas raccordé.

## 6. Sanctions ciblées et mandat Enforcer

Une décision précise l'acte retenu, ce qui n'est pas établi, l'autorité, la coutume, l'obligation et l'issue de retour. Un avertissement n'enlève pas la propriété d'un vaisseau. Une restriction de présentation d'un trophée n'interdit pas tous les soins. Un gel de promotion utilise le système de rang existant ; aucun rang acquis n'est retiré ou gagné ici.

La restitution concerne une instance réellement possédée ou contrôlée. Si l'objet n'est plus accessible, le jugement ouvre une tâche de récupération ; il ne le recrée pas. Le dossier C-37 garde son règlement non pénal. Les récompenses de combat, les obligations de réparation et les peines restent des effets distincts, chacun avec reçu. R1 ne promet pas une prime d'honneur pour avoir réparé sa propre faute.

L'exil volontaire reste possible sans mandat. L'exclusion d'un territoire doit porter son motif et ne suffit pas à qualifier Bad Blood. Une déclaration Bad Blood exige sa décision propre, les actes retenus et l'autorité qui la prononce. Les anciens verdicts V147 restent lisibles comme décisions de leur version ; leur migration ne blanchit ni ne condamne rétroactivement personne.

Pour une intervention physique future, conserver la doctrine **capture vivante** des mandats justice actuels. Un prévôt reçoit un dossier applicable, identifie le sujet, expose l'ordre, accepte la reddition, puis escorte par une route existante. Le traqueur utilise dernière information et traces ; le capteur emploie une capacité réellement disponible. Ces rôles n'autorisent ni apparition sur le joueur, ni position révélée à travers les murs, ni équipe dupliquée.

La station neutre et le port clandestin ne reconnaissent pas automatiquement le mandat extérieur. Une alerte reçue peut modifier l'accueil local selon son propre accord ; elle n'autorise pas une saisie arbitraire. Couper la poursuite baisse la pression locale, sans effacer un mandat transmis. Le raccord des arrestations et des combats demeure à produire avec les propriétaires d'acteurs et de scène.

## 7. Quatre parcours originaux à produire

Les titres ci-dessous sont de nouveaux contenus de conception. Les scènes, acteurs, dialogues, objets et missions ne sont pas présentés comme déjà placés. Tous gardent une extraction jouable, sans récompenser une simple lecture.

### A. La piste empruntée — faux soupçon

Durée visée : 15–20 minutes ; enjeu : une signature de masque ressemble à celle du joueur, sans prouver son action.

1. **Convocation au retour.** Un gardien montre le fragment et sa coupure. « Ta marque est visible. Le porteur ne l'est pas. » Le joueur accepte la vérification ou poursuit ses affaires ; aucune faute n'est inscrite par l'ajournement.
2. **Retour sur la piste.** Un passage de chasse mène au dernier point connu de l'enregistrement. Le joueur suit les traces de la proie et affronte un prédateur territorial ; aucune flèche ne révèle le porteur inconnu.
3. **Choix de terrain.** Récupérer le relais coincé sous la carcasse ou suivre immédiatement un témoin menacé. Les deux objectifs restent accessibles si leurs situations physiques le permettent ; le jeu n'invente pas une exclusivité.
4. **Extraction.** Le fragment est porté ou le témoin accompagné jusqu'à la sortie. Une chute peut endommager une copie, sans modifier l'original déjà reçu par le gardien.
5. **Audience courte.** Comparer le créneau de transmission, l'origine de la copie et ce qu'a réellement vu le témoin. « Je confirme le relais. Pas le visage derrière. » Une incompatibilité établie réfute l'identification concernée.
6. **Retour au clan.** Le dossier classe l'accusation non établie ou demande une précision. Aucun autre individu n'est condamné pour remplacer le joueur. Retrait : soupçon documenté sans peine ; échec : piste perdue, déclaration non aggravée ; suite : le relais reste catalogué comme copié.

### B. Le passage tenu — ordre ambigu

Durée visée : 18–25 minutes ; enjeu : protéger une extraction et rendre compte d'un ordre.

1. **Préparation.** Un compagnon original déjà recruté reçoit « tiens le passage ». Le journal garde destinataire et réception ; cette mission n'ajoute pas de recrue.
2. **Rupture du plan.** Une menace change de position tandis qu'une cible se rend. Le joueur peut préciser « bloque », « replie » ou « protège le porteur », selon les actions réellement supportées au moment de la production.
3. **Action physique.** Le compagnon agit selon son information disponible. Une liaison coupée rend le contre-ordre non reçu ; un ordre reçu avant la frappe permet l'interruption si l'animation l'autorise.
4. **Sortie du terrain.** Évacuer le groupe et le journal ; un compagnon blessé reste blessé. Le joueur peut se retirer sans abandonner automatiquement les survivants.
5. **Confrontation.** Examiner l'action du compagnon et l'ordre du chef séparément. « J'ai entendu le premier ordre. Le second n'est jamais arrivé. » L'autorité ne convertit pas l'ambiguïté en instruction meurtrière.
6. **Conséquence.** Une action réellement fautive peut demander une réparation précise au responsable ; une erreur de liaison motive un exercice contextualisé, sans effacer le dommage. Échec de chasse : pertes réelles seulement ; faute distincte : dossier distinct ; aucune baisse automatique de loyauté inventée.

### C. L'écho revenu — preuve tardive

Durée visée : 15–22 minutes ; enjeu : corriger une affirmation après un jugement sans effacer toute l'histoire.

1. **Signal daté.** Après une activité de campagne validée, un relais jusque-là inaccessible redevient joignable par un événement prévu. Il annonce un fragment, pas sa conclusion.
2. **Accès au lieu.** Traverser le terrain rendu dangereux par la proie ; le joueur choisit approche discrète ou combat. Le niveau d'alerte reste celui de la scène.
3. **Récupération.** Sécuriser le module ou une copie vérifiée ; une destruction réelle ferme cette piste. Aucun rechargement du dossier ne régénère l'objet.
4. **Retour et dépôt.** Porter le module, le remettre à l'autorité compétente et faire constater son origine. La transmission à une autre juridiction exige son propre reçu.
5. **Réexamen.** « Cette séquence change l'heure de l'ordre. Elle ne change pas la chute du chasseur. » La nouvelle pièce peut corriger l'auteur, atténuer une contrainte ou laisser le verdict inchangé selon sa portée.
6. **Reconnaissance.** Ajouter une décision de révision liée à l'ancienne. Lever uniquement la restriction devenue injustifiée ; toute compensation passe par son propriétaire et un reçu. Retrait : ancienne décision applicable ; échec : preuve inaccessible, sans culpabilité nouvelle ; épilogue : la rectification est connue seulement des autorités informées.

### D. Revenir avec la dette — réhabilitation

Durée visée : 20–25 minutes ; enjeu : réparer un acte établi par une action liée à ses conséquences.

1. **Présentation.** Un exilé admissible à la seconde chance se rend au représentant accessible. « Tu peux revenir. La dette reste à porter. » L'acceptation n'est pas encore une levée de sanction.
2. **Contrat.** Récupérer une pièce de technologie effectivement laissée, sans revendiquer le trophée d'un autre. Le lieu, l'instance et la provenance existent avant le départ ; aucune propriété gratuite.
3. **Approche de chasse.** Pister la créature ou le groupe qui a déplacé l'objet. Des conditions connues limitent le prélèvement : récupération du matériel, protection d'un détenteur identifié ou respect d'un partage précis.
4. **Crise et retrait.** L'objet est accessible mais une sortie se ferme. Extraire par la route alternative ou se replier ; abandonner la tentative ne vaut pas seconde faute. Un nouvel acte établi reste jugé séparément.
5. **Remise.** Déposer l'instance récupérée et les faits de mission. Un simple compteur de chasses accru est refusé. Un objet déjà remis ne peut être rendu deux fois.
6. **Retour conditionné.** L'autorité constate l'obligation soldée et lève les restrictions associées. La faute et la réparation restent dans la mémoire ; la seconde chance suit les règles historiques applicables. Aucune dette d'une autre affaire n'est annulée. Échec durable : une nouvelle tentative justifiée ou une réparation alternative liée au dommage, sans rachat forfaitaire universel.

## 8. Présentation et commandes à produire

L'audience se déroule devant un ancien ou un représentant, avec posture, objets déposés, écoute et gestes sobres. Le dossier du gantelet affiche **affirmation / pièce / portée / décision** ; un trait interrompu montre une transmission non confirmée. Aucune couleur seule ne signifie culpabilité. Les glyphes inventés restent décoratifs ; les dialogues sont français tant qu'une traduction attestée n'existe pas.

Actions abstraites à raccorder : interagir, présenter, écouter, comparer, demander précision, ajourner, confirmer et quitter. Clavier : navigation et validation avec touches réellement configurées ; manette : mêmes actions, focus visible et retour sans verdict implicite ; tactile : commandes persistantes, cibles espacées, aucune glissade précise obligatoire. **Aucune touche de cette proposition n'est annoncée comme disponible aujourd'hui.**

Avant une sanction, afficher portée, durée conditionnelle, obligation, restriction et chemin de retour. Le joueur peut relire sans faire avancer un danger hors scène. Une scène de chasse active garde ses règles de pause ; un dossier n'en est pas un refuge magique.

Production artistique requise : poses d'accusation/écoute/refus/remise, gestes de mandibules et regard cohérents, objets tenus avec sockets, lecteur de fragments, silhouettes Enforcer par rôle, entraves seulement si prises en charge, marche d'escorte, retraite et reddition. VFX : réception locale/confirmée, fragment corrompu clairement distingué d'un effet de preuve. SFX : ouverture du lecteur, cliquetis de réponse, dépôt, signal de réception et arrêt ; sous-titrage et informations équivalentes son coupé. Aucun nombre de frames ni statut 1:1 n'est certifié avant production et revue des sources.

## 9. Persistance, révision et raccords

La couche proposée garde identités, version de coutume, provenance des pièces, révisions et étapes. Les records V147 et justice version 1 ne sont pas élargis implicitement : leurs normaliseurs filtrent des types/IDs précis. Prévoir un adaptateur versionné qui conserve les registres historiques et refuse une version future inconnue.

Chaque commande future porte campagne, dossier, révision attendue et identifiant d'opération. Recevoir, décider et solder sont idempotents. Le transport appartient à SYS-03/07/19 ; une remise judiciaire ne crée pas une seconde copie en inventaire. Tant qu'un mode ne fournit pas de reçu vérifiable, il fournit une **information non exécutive**, jamais une sanction.

Une décision préparée est persistée avec ses effets de campagne dans le mécanisme existant. Écriture refusée : ancienne étape conservée, aucun changement annoncé, reprise possible. Un appel vers un autre propriétaire est préparé puis acquitté ; ce protocole est **à construire**, pas une transaction distribuée déjà présente. Reprise après interruption : rejouer seulement la commande non acquittée.

Un import conserve l'origine, l'ordre des décisions et les copies reçues. Une copie ancienne ne peut servir à rejouer une remise, un retrait d'honneur ou une seconde chance. Les limites de registre doivent produire un refus lisible et une conservation durable, sans éliminer les obligations ouvertes. Aucun verdict existant n'est recalculé seulement parce qu'un nouveau barème a été chargé.

## 10. Douze tâches de production

Toutes ont le statut **À IMPLÉMENTER**. « Dépendances » désigne un ordre de travail, pas des systèmes déjà intégrés.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS06-R1-01 | P0 | Inventorier producteurs et propriétaires réels ; corriger les annonces documentaires obsolètes. | Base auditée | Chaque événement référence son émetteur ; aucun mode supposé couvert. |
| SYS06-R1-02 | P0 | Modèle versionné des faits, affirmations et pièces ; conservation des formats justice/V147. | SYS06-R1-01 | Ancien import lisible ; version future refusée ; copie reliée à sa source. |
| SYS06-R1-03 | P0 | Réception locale et transmission confirmée aux juridictions. | SYS06-R1-02 | Détruire le relais n'efface pas une réception déjà acquittée. |
| SYS06-R1-04 | P0 | Responsabilité personnelle, ordre reçu et contre-ordre. | SYS06-R1-02 | Compagnon autonome et ordre non reçu ne condamnent pas automatiquement le chef. |
| SYS06-R1-05 | P0 | Délibération par affirmation ; récidive établie ; exil et Bad Blood qualifiés. | SYS06-R1-03, SYS06-R1-04 | Une contradiction ciblée ne blanchit pas une autre affaire ; affaire pendante non récidive. |
| SYS06-R1-06 | P0 | Reprise, révisions, déduplication et échec de sauvegarde. | SYS06-R1-02, SYS06-R1-05 | Réimport/double confirmation ne répète ni sanction ni seconde chance. |
| SYS06-R1-07 | P1 | Audience au lieu réel et commandes équivalentes. | SYS06-R1-05, SYS06-R1-06 | Quitter/ajourner ne prononce aucun verdict ; aucune téléportation de témoin. |
| SYS06-R1-08 | P1 | Parcours La piste empruntée et Le passage tenu. | SYS06-R1-04, SYS06-R1-07 ; rapports du terrain | Deux boucles complètes avec retrait, échec et retours réellement joués. |
| SYS06-R1-09 | P1 | Preuve tardive et réexamen lié au verdict initial. | SYS06-R1-03, SYS06-R1-06, SYS06-R1-07 | Nouvelle décision appendue ; portée locale et histoire initiale conservées. |
| SYS06-R1-10 | P1 | Réparation par contrat identifié et remise vérifiée. | SYS06-R1-05, SYS06-R1-06 ; propriétaire de mission | Une chasse quelconque ne solde pas la dette ; mauvaise instance refusée. |
| SYS06-R1-11 | P2 | Intervention Enforcer physique et juridictionnelle. | SYS06-R1-03, SYS06-R1-05 ; acteurs/navigation/perception | Mandat applicable, identité et parcours réels ; reddition respectée ; aucun spawn sur le joueur. |
| SYS06-R1-12 | P2 | Art, audio, lisibilité et recette des quatre parcours. | SYS06-R1-07 à SYS06-R1-11 | Contrôles clavier/manette/tactile, son coupé, reprise et revue des assets consignés séparément. |

## 11. Recette et définition de fini

[SYS06-SCENARIOS-R1-20261208.json](SYS06-SCENARIOS-R1-20261208.json) contient **12 scénarios déclaratifs non exécutés** : rumeur, doublons, transmission, ordre, contradiction, récidive, exil, réparation, preuve tardive, reprise, juridiction et sortie d'audience.

Le passage à PARTIEL exige une boucle jouable identifiée, ses raccords et ses limites. TESTÉ exige résultats exécutés sur un commit et un environnement précis. VALIDÉ ART exige revue des sources et apparences ; une recette de données ne suffit pas. Le document et son JSON constituent une conception auditable, sans certification de gameplay, sans nouveau rang, sans scène ou sprite réputé livré.


## Raccord partiel du 10 décembre 2026 — SYS06-R1-07

Le panneau existant permet désormais d’ajourner et reprendre une audience en conservant son dossier. Une révision persistante empêche une sauvegarde périmée de réactiver l’audience. Aucun verdict ni sanction ne résulte de l’ajournement. [Implémentation, tests et limites](../../tribunal-ajournement-sys06-20261210.md).

Le point devient `partially-implemented` dans le cumul R7. L’audience au lieu réel, le parcours naturel complet et l’équivalence manette/tactile restent ouverts. Les constats de conception précédents restent datés; ce raccord ne clôt ni SYS-06 ni les autres lignes du registre.

## 12 décembre 2026 — Rappel du pack et responsabilité au tribunal

Les constats de la section 1 décrivent la version du 8 décembre. Sur la base `b4d823e2`, la récidive exige déjà un verdict lié et non acquitté. Les nouveaux exils portent une déclaration distincte et la réparation exige un départ et un retour rattachés à la peine. Ces règles restent propres à la campagne. Cette suite ajoute le rappel, la provenance et le traitement des pièces au tribunal.

### Jouer les deux issues

Depuis la Terre, lancer la sortie de pack T-CT-P3 au Pantanal. Avancer deux fois, puis attendre la rupture de discipline. Le meneur cherche à faire rentrer les jeunes avec leurs prises de faune. Lui seul doit écarter le danger humain.

1. Au premier tour de l’alerte, choisir **Rappeler Unblooded** avec le numéro du jeune. Le signal exige au plus une station d’écart. Le pack se déplace d’une station vers le couvert. Le passage reste dangereux jusqu’à l’intervention personnelle de l’Adjutant. Le rappel vise ce jeune à ce tour précis, sans modifier la signification des anciens ordres.
2. Sur un autre essai, attendre un tour. Le signal ne laisse plus le temps de regagner le couvert. Intervenir sur place ou se replier reste possible. Si le jeune agit seul au terme du deuxième tour, la sortie échoue. Ouvrir Justice → Tribunal → Comparaître. Examiner les pièces, entendre le jeune ou clore les auditions, puis demander le verdict. L’acte reste inscrit. Il ne prouve aucun ordre de frapper et ne déclenche ni sanction du meneur ni seconde faute après réhabilitation.

### Origines locales du tribunal V147

| Propriétaire | Fait disponible | Limite de connaissance |
| --- | --- | --- |
| `save.ts / withDefenselessInfractionsV147` | Mission, cible et heure de clôture du rapport de chasse | La chasse fige l’état des capteurs pour chaque cible au moment de l’acte. Le résultat de mission reste distinct de la peine. |
| `earthHuntInfractionV171` | Duel terrestre, contrat et ordre après désarmement | Seul le nouvel acte constaté avec le masque ouvre cette affaire. |
| `endgameArenaInfractionV213` | Rencontre de réserve et compteur de l’acte | La transition de l’arène doit correspondre au civil présent. |
| `earthPackInfraction` | Sortie, numéro de l’ordre terrestre, tour et jeune concerné | Le jeune peut témoigner. Sans masque porté, aucune trace de masque n’est ajoutée. |

Pendant une chasse, le masque peut encore être porté après la déconnexion des capteurs. Dans ce cas, le jeu signale l’infraction sans ajouter de relevé. À l’inverse, retirer le masque après un constat ne supprime pas sa trace. Le champ `maskRecordingV147` conserve cette distinction à la reprise. Seuls les anciens rapports sans ce champ consultent le masque de la tenue au règlement. La perte d’honneur prévue par la chasse reste la même dans les deux cas.

Le format 4 de `honorTribunalV147` préserve les dossiers 1 à 3, leurs verdicts et leurs affaires en attente sans déduire une origine d’un texte ancien. La nouvelle règle de responsabilité du pack exige l’origine explicite. Un dossier historique sans origine garde son interprétation antérieure. Le format futur est refusé. Un événement déjà enregistré ne crée pas une deuxième affaire. Dans un même dossier, une copie renvoie directement à son original. Une réfutation ciblée écarte cet original et ses copies. Les témoins indépendants et les autres observations restent examinés. Les anciennes preuves contraires sans cible conservent leur portée globale. Le panneau affiche quatre affaires prioritaires, les suivantes restent accessibles. La campagne contrôle la succession des étapes et refuse le recul d’une audience active.

**Portée partielle** pour SYS06-R1-01, 02, 04, 05 et 06. Le signal est local aux six sorties. Les quatre producteurs réels ne fournissent pas encore de contradictions ciblées ni de copies à collecter sur le terrain. Le traitement de ces deux formes est couvert par des cas de procès préparés. Transmission interjuridictionnelle, responsabilité des autres compagnons et chaînes d’ordres à distance restent ouvertes. Aucun changement de C-37 ni du registre de justice scénarisée.

**Recette à exécuter sur la composition** avec `node --experimental-strip-types --test --test-concurrency=1 tests/earth-pack-outing.test.mjs tests/tribunal-adjournment-v147.test.mjs tests/honor-tribunal-v147.test.mjs tests/hunt-code-tribunal-v1.test.mjs tests/earth-hunt-tribunal.test.mjs tests/reserve-tribunal-culture-v19.test.mjs tests/tribunal-reparation-save.test.mjs`. La recette navigateur d’ajournement porte sur le panneau, pas sur la sortie entière.

### 12 décembre 2026 — SYS06-R1-03 · Remise au juge et accusé conservé

Le relais appartient au dossier V147. Dans Justice → Tribunal, ouvrir **Relais du dossier** sur un constat de chasse, de duel, de la réserve ou du pack. Choisir le destinataire, puis **Transmettre** sur une pièce. L’Elder du clan et l’Adjudicator tiennent chacun leurs accusés. Le jeu ne confie au destinataire que le relevé sélectionné avec son origine, sa portée et ses dates. Une copie de ce relevé revient au même accusé. Un témoin ne voyage pas avec le dossier.

**Recette SYS06-QA-003** — Depuis une sortie du pack avec un masque, laisser le jeune agir de sa propre initiative. Envoyer seulement le constat de l’acte à l’Elder. Vérifier que la contrainte reste à remettre. Essayer de détruire le relais, annuler, puis confirmer. Recharger. L’Adjudicator n’a rien reçu. L’Elder conserve l’accusé et propose **Comparaître sur accusé**. Ajourner puis reprendre cette audience. Le numéro reste attaché à l’ouverture du procès. Les quatre étapes du jugement et le droit de présenter la défense sont conservés. Une remise à une autorité non compétente ou la seule réception d’une contrainte ne permettent pas cette comparution. La comparution sur place reste possible.

Le format 5 relit les dossiers 1 à 4 sans fabriquer d’accusé. Sans origine établie ou sans relevé de masque, la remise à distance est indisponible. Une écriture refusée laisse intact le registre précédent. L’import contrôle les liens entre constat, copie, campagne et audience. Chaque écriture ordinaire accepte au plus une nouvelle remise ou destruction et ne peut pas restaurer un ancien relais.

**Portée partielle.** Le relais se détruit dans le registre. Il n’existe pas encore d’objet à récupérer en déplacement. Aucune propagation vers les cinq juridictions de justice scénarisée, aucune nouvelle coutume de clan et aucune sanction automatique ne sont ajoutées. Les contrôles de stockage et de reprise complètent les tests Node ci-dessus. La recette `node scripts/qa-tribunal-adjournment-v147.mjs` vérifie le panneau sur dossier préparé à deux largeurs. Les contrôles de cette composition restent à exécuter.
