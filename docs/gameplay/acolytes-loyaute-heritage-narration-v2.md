# YAUTJA — LA LONGUE CHASSE — Acolytes, compagnons, lignées et missions de loyauté (V2)

**Date :** 2026-12-07 · **Nature :** bible de conception et spécification de production. **Non implémenté par la seule PR documentaire.**

**Modification demandée :** un personnage Yautja décédé dans son œuvre ne revient pas miraculeusement, **mais un membre distinct de sa tribu, de son clan, de sa lignée, de sa meute ou un héritier rituel** peut venir réclamer réparation. Tous les Acolytes et compagnons narratifs, y compris les individus issus d'une œuvre connue lorsqu'ils sont réellement recrutables, disposent d'une **série de quêtes personnelles de loyauté** avec branches, répercussions, progression et fins.

**Inspiration de structure :** les missions de loyauté de Mass Effect, sans reproduire leurs dialogues, personnages, scénarios, mécaniques ou systèmes de moralité tels quels. L'expérience Yautja doit rester faite de chasse, épreuves, rites, honneur, chasseurs, clans, technologies, proies et rapports de force — jamais une simple collecte de points d'affection.

## 1. Raccordement à ce qui est déjà dans le dépôt

| Registre existant | Ce qu'il garantit déjà | Ce que V2 ajoute **sans** le remplacer |
| --- | --- | --- |
| `app/game/systems/companionResidence.ts` | Contact, proposition, étapes d'accord, installation, réserve, déploiement, statut de l'allié ; six contacts narratifs (Brèche, Silex, Rhazor, Éclisse, Lance-Fendue, Opale) | Une **histoire personnelle** après recrutement, indexée par son ID unique, qui ne crée pas une deuxième recrue. |
| `app/game/systems/clanShipOperations.ts` | Six membres uniques et contrats préalables ; effets de rôles en bord | Quêtes personnelles **post-recrutement**, crise de loyauté et disponibilité sans annuler les preuves du contrat initial. |
| `app/game/systems/planetInsertion.ts` | Membres de triade et répartition de l'expédition | Arcs personnels des compagnons de la triade, opportunités de synergie, indisponibilités de mission et retour. |
| `app/game/systems/elderMentoringV168.ts` | Mentor et novice réels dans une épreuve de passage | Patron d'écriture des rites d'Acolyte, mémoire du mentor, preuves de formation ; pas un bonus de niveau artificiel. |
| `app/game/systems/clanChronicle.ts` et `honorProgressionV166.ts` | Rangs/rites et preuves distincts ; départ du Young Blood vers Elder | Conditions de mentorat selon rang et accomplissements, sans transformer un compagnon vétéran en novice. |
| `app/game/systems/justice.ts`, `honorTribunalV147.ts`, `homeworldSideStoryV66.ts` | Statut reconnu/exilé/accusé/Bad Blood, preuve, tribunal, faux soupçon sans condamnation automatique | Vérité/vengeance/mandat, refus de violence déshonorante et conséquences documentées pour les alliances. |
| `app/game/systems/homeworldRegionHuntV1.ts` / `HuntCanvas` | Chasses régionales jouées dans le moteur avec obstacles, proies, objectifs et récompenses | Missions de loyauté **avec des niveaux réellement jouables** et points de départ/retour, pas uniquement du texte. |
| `app/game/systems/clanWarOperationsV115.ts`, `mobility/mountsV153.ts`, `huntingHoundsV147.ts` | Opérations, montures, hounds, statut physique et contrats de retour | Traversée inter-modes (campagne/Assaut/Outer Ops/RTS), sans dédoublement d'ID ni consommation des talents d'un absent. |
| `app/game/hunterLore.ts`, `catalogueRoster.ts`, `docs/v177-phg-complete-customization-audit.md` | Identités et sources, corps/PHG et registre de références | Distinction **personnage historique / héritier original / hommage esthétique** ; vérification 1:1 de l'équipement avec identité propre. |

**Attention** : les documents de suivi et les classeurs V6/V112 identifiés ne sont pas tous entièrement lus cellule à cellule. Les liaisons et scènes supplémentaires ci-dessous sont **proposées** jusqu'à vérification sur la feuille précise du classeur, sa source et le gameplay natif.

## 2. Le principe « héritier d'un Yautja mort » — 7 liens possibles

Une mort connue peut être **le point de départ d'une autre histoire, non une résurrection**.

| Lien | Idée de scénario | Conditions et limites |
| --- | --- | --- |
| Frère/sœur/parentèle | Une même famille demande réparation | **N'affirmer ce lien pour aucun personnage canonique sans source**. À défaut, l'écrire comme **création originale du jeu**. |
| Descendant | Porte une dette familiale ancienne, pas les souvenirs de l'ancêtre | Cohérence des dates ; aucun personnage historique humain encore vivant des siècles après sans source. |
| Membre du clan/tribu | Veut récupérer une arme, un biomask, un trophée et le nom du défunt | Même clan **si une source l'établit**, sinon nouveau clan fictionnel avec lien narratif explicite. |
| Apprenti du défunt | A reçu ses gestes, mais pas ses pouvoirs/équipements par magie | Mentor avéré ou relation inventée clairement déclarée, apprentissage et transmission à jouer. |
| Frère d'armes / compagnon de chasse | A juré de ramener les restes, de protéger un enfant, de finir une chasse | Vœu personnel distinct de la vengeance meurtrière ; pas de copie des stats du mort. |
| Héritier rituel | Désigné par une épreuve ou une dette de sang, sans parenté biologique | Droit limité à certaines reliques ; validation par rite, Elder ou tribunal suivant l'arc. |
| Rival survivant | Cherche à dépasser le défunt, nettoyer sa réputation ou réparer une erreur | Relation nuancée : il peut respecter la proie qui a vaincu son rival sans punir l'innocent. |

### 2.1. Contrat de provenance par héritier (obligatoire)

Fiche :
`sourceCharacterId`, `sourceTitle`, `workType`, `workVersion`, `sourceSceneOrPage`, `sourceContinuity`, `canonicalFate` (confirmed-dead / presumed-dead / unknown / alive), `canonicalClanKnown`, `sourceRelationshipClaim` (attested / original-game-proposal / unknown), `successorId`, `successorDisplayName`, `relationKind`, `relationshipNarrativeProof`, `mourningDate`, `successorBirthOrRankContext`, `targetResponsibilityStatus`, `sourceRestrictions`, `assetReferences`, `missionArcId`.

**Invariants inviolables :**
1. `sourceCharacterId !== successorId`, même si le masque ou le nom honorifique est transmis.
2. Le personnage historique conserve sa mort, son œuvre et ses statistiques d'origine ; aucune propriété « revived ».
3. Le successeur est **un nouveau Yautja du jeu**, avec visage, cicatrices, voix, pigmentation, rang, psychologie, rituels et équipement propres.
4. Un membre de la même tribu n'est **pas** nécessairement le fils, frère ou clone du défunt.
5. Le contenu source exact doit être attribué : film, comics, jeu, figurine, DLC, etc. Les noms/relations sans preuve sont décrits comme **adaptation originale**.
6. La cible de la vengeance est **la personne responsable après vérification** ; un trophée remporté dans un duel loyal ne donne pas un droit illimité d'exécuter des innocents.
7. Si la proie responsable est morte ou inaccessible (temps écoulé), l'arc peut porter sur ses traces, une souche Xenomorph, un conflit de clans, un Bad Blood à l'origine de la mort, une arme perdue, un honneur à restaurer.
8. Une éventuelle vengeance illégitime alimente justice et Tribunal : la branche « vengeance » n'est jamais un passe-droit au code.

### 2.2. Fonction narrative des reliques

Masque mémoriel : se connecter à la série de 40 quêtes de biomask mémoire **si leurs dossiers sont réellement raccordés** ; les visions montrent les dernières minutes enregistrées, pas une omniscience surnaturelle. Arme héritée : les canons, poignées, chargeurs, bras articulés, gauntlets et lames doivent respecter l'arsenal modulaire réel. Trophée : transfert journalisé, preuve de provenance, droit d'exposition au mausolée et à la maison ; un objet récupéré ne se clone pas chez son héritier.

Un héritier peut demander **restitution**, **hommage**, **jugement** ou **vengeance rituelle** ; le joueur n'est pas forcé à devenir Bad Blood pour l'accompagner.

## 3. Exemples de personnages morts et héritiers proposés

**Ces héritiers ne sont pas déclarés canoniques.** Les personnages historiques ci-dessous sont des sources potentielles d'inspiration. Chaque œuvre doit être contrôlée scène par scène avant d'en faire une fiche de production ou un asset 1:1. Laisser un `sourceStatus = needs-verification` si la continuité, le clan ou un décès reste discuté.

| Décès ou disparition servant de référence | Héritier / relation **proposée et originale** | Quête et nuance morale |
| --- | --- | --- |
| Jungle Hunter (*Predator*, 1987) | Porte-Cendre, membre d'un clan qui conserve un enregistrement | Retrouver la preuve, affronter un Bad Blood opportuniste, choisir entre désigner une proie digne et nourrir une vendetta stérile. Aucun descendant humain créé. |
| City Hunter (*Predator 2*, 1990) | La Veille des Toits, gardienne de trophées de la même tradition proposée | Récupérer la route du trophée et éprouver une piste urbaine, sans condamner l'adversaire qui a survécu loyalement au duel. |
| Celtic (*AVP*, 2004) | Lame-de-Givre, partenaire rituel d'une autre épreuve | Reconstituer la perte du biomask en pyramide, juger la menace Xenomorph et récupérer un rite inachevé. |
| Chopper (*AVP*, 2004) | Épine-Pâle, chasseuse d'un clan lié par le rite | Traquer la piste du parasite et récupérer un équipement ; une violence aveugle contre les témoins serait sanctionnée. |
| Scar (*AVP*, 2004) | Porte-Marque, héritier de serment (non parent) | Protéger l'honneur du rituel, respecter une alliée qui l'a aidé, ramener la preuve de la chasse et corriger une rumeur injuste. |
| Wolf (*AVP: Requiem*, 2007) | Cendre-de-Fer, ancien élève **fictif** du style de confinement | Contenir une contamination et récupérer les preuves sans propager de technologie ; le maître décédé n'est pas recréé en tant que recrue. |
| Berserker / Mr. Black (*Predators*, 2010) | Noire-Marque, survivant d'une faction rivale **proposée** | Héritage controversé : vengeance personnelle vs condamnation d'une chasse déshonorante, avec branche Bad Blood possible selon preuve. |
| Feral (*Prey*, 2022) | Crête-Ancienne, héritier de traditions similaires dans une époque ultérieure | Une dette de mémoire séparée de l'époque 1719 ; pas de cible humaine ressuscitée. La chasse respectait-elle son adversaire ? |
| Personnage de comics/NECA/PHG absent ou mort | Porteur d'emblème inédit, identité originale individualisée | Sourcer d'abord le personnage, le clan et l'issue ; pas de lien familial déclaré canonique sur un packaging ambigu. |
| Personnage de *Killer of Killers* ou *Badlands* | **Blocage de production jusqu'à preuve** de statut/chronologie | Histoires possibles, mais aucune attribution de mort ou filiation sans dossier et validation œuvre par œuvre. |

**Note de lore :** il existe plusieurs continuités et extrapolations dans les comics/jeux. Ne pas traiter une interprétation de wiki de fan comme un fait canonique universel. Le système est une **adaptation fan-game assumée** : l'événement officiel reste inchangé, la quête nouvelle reste originale.

## 4. Acolytes et compagnons — qui peut avoir une mission de loyauté ?

- **Vrai Acolyte** : chasseur jeune, sans rang confirmé, sous formation du joueur lorsqu'il a droit de mentorat. Progression par le parcours d'initiation, épreuves, maîtrise des armes, respect du code, autonomie. Ne pas promouvoir arbitrairement un Elder en Acolyte.
- **Compagnon Blooded ou Elite** : chasseur de même rang ou supérieur qui voyage avec le joueur par contrat ; il a lui aussi une chaîne de loyauté personnelle **sans être traité comme subordonné apprenti**.
- **Compagnon nommé d'une œuvre** : si vivant/libre et recruitable après audit, a une quête personnelle **originale compatible avec sa caractérisation** ; si mort, sa mission est celle du **successeur** (autre ID).
- **PNJ de bord ou soutien** : arc de confiance professionnel (pilote, armurier, soin, navigateur), pas une romance générique plaquée ; conséquences sur ses tâches lorsqu'il est effectivement affecté.
- **Animal** : lien de dressage et confiance V147/V153 déjà existants, **pas** une quête Yautja de loyauté écrite comme pour un être parlant ; peut être un compagnon impliqué dans une mission personnelle de son maître.
- **Synthétique/allié non Yautja** : son histoire et ses protocoles propres ; ne pas lui attribuer la culture Yautja par défaut.

Chaque compagnon **unique** obtient au minimum un déclencheur, une progression de missions, un conflit de valeurs, une épreuve active et un épilogue. Les unités ordinaires nombreuses peuvent utiliser des familles de contrats paramétrées, jamais six chapitres « copier-coller » identiques.

## 5. Structure Mass Effect adaptée à une longue chasse Yautja

Une **chaîne de loyauté standard = 6 missions personnelles distinctes + entre-scènes + épilogue**. Ce sont des cibles de conception, pas une durée annoncée ni du contenu déjà rendu.

| Phase | Mission | Boucle jouable requise | Effet de scénario |
| --- | --- | --- | --- |
| S0 (déclencheur) | Rumeur, souvenir ou dette | PNJ avec présence réelle, conversation conditionnelle et acceptation | Quête dans le journal ; Acolyte conserve son poste/contrat d'origine. |
| S1 | La piste brisée | Explorer une zone existante ou nouvelle, suivre traces, combattre une menace, ramener un témoin ou enregistrement | Découvrir un fait vérifiable, pas « +20 confiance » automatique. |
| S2 | Le poids du clan | Se déplacer au foyer de clan/archives/tribunal, répondre à un proche, accomplir un défi local | Met en tension devoir collectif et demande personnelle. |
| S3 | La proie se défend | Chasse ou infiltration réelle à plusieurs objectifs, danger environnemental, sauvegarde d'un compagnon blessé possible | Compagnon exprime une conviction, accepte/refuse une action. |
| S4 | Le choix du serment | Épreuve/défense sous pression ; décider d'un coût ou d'une méthode | Branche irréversible ou réparable selon preuves. |
| S5 | Le rite de loyauté | Niveau et boss/cible uniques, capture ou duel ou restitution, rapport et choix de conséquence | Serment, partenariat indépendant, rupture, suspension, jugement ou mort selon événements réels. |
| SE (épilogue) | Les cendres et les noms | Retour physique à bord/maison/temple/mausolée, dialogue de conséquences, inscription | Une récompense et des réactions persistantes s'appliquent **uniquement à l'issue reconnue**. |

**Variation obligatoire :** au moins deux scènes et deux mécaniques significativement différentes par arc (ex. poursuite sur terrain volcanique + duel à l'ombre d'un sas ; escorte d'un blessé + capture d'un Bad Blood). Une série de six dialogues sur une page web **ne valide pas** six missions.

### 5.1. Mission de loyauté ne signifie pas automatiquement « très loyal »

La loyauté est la **confiance dans le lien**, non une récompense binaire pour avoir satisfait chaque demande. Si le joueur protège un innocent plutôt que de tuer l'assassin présumé, l'Acolyte peut d'abord ressentir une rupture avant d'admettre la vérité ; l'issue de meilleure confiance exige des preuves et parfois un autre rite. Ne pas verrouiller automatiquement le joueur hors campagne principale en cas d'échec personnel.

### 5.2. Déclenchements et rythme

- Précondition stricte : **recrutement réellement validé + registre compagnon actif**, aucune quête avant un accord si les règles ne le prévoient pas.
- Conversation après mission, après visite d'un lieu, après retour de proie, lors d'un soin ou à l'approche d'une date narrative (jamais une horloge serveur imaginaire).
- Les actes de la campagne principale servent d'indices mais ne complètent **pas** rétroactivement les actes que le compagnon demandera d'accomplir **après** son recrutement.
- Pendant les missions de loyauté, le compagnon concerné doit être présent ou explicitement absent pour une raison scénarisée, jamais téléporté depuis Outer Ops.
- Contenu sensible à la progression : un Acolyte qui a atteint Blooded change ses dialogues et défis, un Elder allié ne reçoit pas des tâches de novice.
- Les arcs de plusieurs compagnons peuvent s'intersecter : si deux demandes de justice s'opposent, le joueur peut arbitrer avec des preuves réelles, pas en maximisant toutes les jauges en un choix.

## 6. Modèle relationnel recommandé : réputation, confiance et serment séparés

Ne pas multiplier des « jauges Mass Effect » sans sens ni preuve. Proposer deux lectures distinctes :

**A. Variables comportementales calculées à partir des événements** (valeurs de production proposées, à équilibrer) :
- **Confiance 0–100** : fiabilité en situation de chasse, secours, promesses tenues.
- **Respect 0–100** : compétence, tenue du code, courage, choix dignes ; un compagnon rival peut respecter sans être ami.
- **Conflit de valeurs** : événements enregistrés de désaccord (ex. refus de massacrer une proie désarmée, droit de duel, protection du clan).
- **Liaison** : mentor/élève, frère d'armes, partenaire de dette, service/mandat, membre de réseau, ami clanique — **pas une notion de propriété**.
- **Autonomie** : capacité à juger et refuser un ordre illégitime, distincte d'obéissance mécanique.

**B. États narratifs discrets de l'arc** :
`undiscovered → offered → accepted → active → crisis → {pledged | respected-independent | unresolved | estranged | discharged | dead}`.

Les étapes chronologiques ne doivent pas être déduites d'un score. Une fin de rite exige **une preuve de mission et un choix**, puis écrit un **reçu unique**. Par exemple, `pledged` nécessite la preuve du S5 et un serment accepté ; `respected-independent` peut offrir des missions de soutien sans équipage permanent ; `estranged` donne un épisode de réconciliation possible sous condition, sans « acheter +50 loyauté ».

### 6.1. Confiance et équipement

- Le joueur est libre de personnaliser l'Acolyte avec pièces permises par l'espèce/gabarit, mais **la confiance ne déverrouille pas automatiquement l'armure d'une figure historique**.
- Récompenses authentiques : honneur du clan, recette de pièce, biomask témoin, peinture de clan, technique d'escouade, dialogue et geste animé, rang de formation **lorsque le rite prouvé le justifie**.
- Les talents puissants s'activent si le compagnon est **présent et disposé**, équipé du module, vivant, et si le serment donne réellement cette coopération ; pas de bonus fantôme depuis la réserve.
- Les compagnons peuvent proposer de léguer une arme à leur mort **si** une procédure narrative et de récupération existe ; pas de clonage automatique.

## 7. Choix d'alignement dans les missions personnelles

| Profil de l'Acolyte | Chasseur honorable | Enforcer mandaté | Bad Blood | Issue positive et issue négative |
| --- | --- | --- | --- | --- |
| Jeune novice | rite, sécurité, proies dignes | apprentissage encadré par le mandat | s'il suit un renégat, corruption/rupture à scénariser | Blooded respectueux / désobéissance ou rupture |
| Héritier d'un défunt | retrouver auteur et contexte, duel légitime, honorer le mort | recueillir preuve, arrêt d'un criminel, décision du Tribunal | vendetta brutale, pillage ou vengeance déshonorante avec conséquences | mémoire honorée / obsession et exil |
| Pisteur clanique | coopération et chasse sans bruit | preuve admissible, surveillance | filatures clandestines et manipulation | confiance lucide / mensonge et départ |
| Guerrier Elite | duel consentant, respect mutuel | mission d'interception autorisée | pacte dangereux, pas de fidélité garantie | compagnonnage / retrait et rivalité |
| Médecin ou technicien | devoir de soin et sécurité du clan | retour vivant et confinement licite | contrebande/risque de contamination | lien professionnel / refus de service |
| Enforcer | si mandat du joueur effectif, maintien du code | mission de capture et preuve | un Enforcer qui déserte devient ex-Enforcer **dans une scène** | mandat confirmé / révocation |
| Bad Blood | incompatible par défaut avec équipage honorable sans arc de recours | cible de mandat, pas agent public | pacte instable et enjeux internes | alliance provisoire / trahison réelle et motivée |

**Règle narrative critique :** la vengeance d'un parent/clan ne rend pas un meurtre d'innocent honorable. L'Enforcer n'est pas un « skin » ni un alignement moral absolu ; Bad Blood et exilé demeurent distincts jusqu'au jugement/acte prévu par l'histoire.

## 8. Quêtes personnelles à écrire pour tout compagnon déjà connu du jeu

**La campagne actuelle contient des recrues originales identifiées ; ne pas réutiliser leurs noms pour inventer des unités « nouvelles »** :

| Recrue et propriétaire existant | Départ de loyauté proposé | Crise/épreuve | Conséquence jouable prévue |
| --- | --- | --- | --- |
| Ash-Scar (`ash-scar`) | Ancien jeune formé disparu dans une épreuve de tir | Remettre un apprenti en danger pour obtenir un trophée ou organiser un retrait sous le feu | Programme de formation renforcé si réellement nommé au poste. |
| Star-Watch (`star-watch`) | Perte de balises d'un couloir galactique lors d'une ancienne chasse | Protéger un convoi blessé ou poursuivre une proie prestigieuse | Navigation de protection vs extraction rapide ; choix tactique limité. |
| Iron-Claw (`iron-claw`) | Arme de chasse altérée portant sa signature | Identifier une falsification et retrouver les pièces sans condamner l'armurier trop vite | Réparations plus fiables, protocole d'armurerie amélioré. |
| Cold-Trace (`cold-trace`) | Biomask mémoire marqué d'un faux témoin | Conserver traces contradictoires face à une nouvelle chasse | Révélation de pistes légitimes seulement, pas d'omniscience. |
| Black-Suture (`black-suture`) | Un blessé vivant est déclaré « inapte » avant une mission de prestige | Extraire le blessé et tenir un sas hostile, ou l'abandonner | Réduction de pertes si présente/affectée ; relation perdue si abandon. |
| Threshold-Guard (`threshold-guard`) | Contamination d'un hangar et suspicion de sabotage | Confiner une créature sans sacrifier des civils désarmés | Logistique de sas, rejet d'entrée impossible, statut de mandat respecté. |
| Lance-Fendue (`lance-fendue`) | Ancien élève réclame un duel pour une blessure ancienne | Avouer une erreur, affronter une proie, respecter le jugement | Technique de contre-attaque et confiance de mentor, non promotion automatique. |
| Triade (`TRIO_MEMBERS`) | Échos du rite de Quatza-Rij et de la pyramide | Deux compagnons veulent deux réponses incompatibles à un serment ancien | Épreuve de cohésion : 2 ou 3 issues persistantes, les deux identités restent distinctes. |
| Brèche / Silex / Rhazor | Ancienne piste, peur du collier, retour des petits | Soins, rappel et confrontation au danger | Apprentissage d'ordre animal réel (non dialogue Yautja). |
| Éclisse / Opale | Mémoires et droits de systèmes technologiques | Sécuriser le réseau / protéger une personne sans dévoiler un secret | Missions de confiance technique, consentement et limitations des outils. |

**Recrue canonique vivante** : écrire un dossier personnel dont les motivations concordent avec sa source (pas de réécriture de sa famille ou de sa loyauté passée). **Successeur d'un canon mort** : écrire une histoire neuve distincte, avec une citation de la mort officielle seulement en contexte d'archives.

## 9. Direction narrative et technique de six campagnes pilotes

Le catalogue machine-lisible associé donne les six missions et indices par arc. Voici les branches/pivots principaux qui doivent avoir **un vrai gameplay** :

1. **Ligne de cendres** (héritier du Jungle Hunter) : piste biomask → chasse dans la canopée → gardien de clan → piège d'un traqueur renégat → duel et preuve → serment d'honneur ou vendetta démesurée. Le personnage du film ne réapparaît pas.
2. **Les toits sans trophée** (héritière du City Hunter) : récupération d'un symbole → réseaux de ruelles → témoin rival → piège territorial → duel rituel → reconnaissance de l'adversaire digne ou condamnation arbitraire.
3. **La marque qui demeure** (héritier de Scar) : perception des traces Xenomorph → rite de pyramide → escorte d'un porteur blessé → récupération d'une arme marquée → conflit autour d'une preuve humaine → témoignage et relique au mausolée.
4. **Cendres de confinement** (élève fictif de Wolf) : signaux de contamination → laboratoire abandonné → trajet d'évacuation → verrouillage d'un sas → bataille finale contre créature active → débrief technique/éthique.
5. **La dette des novices** (Acolyte original) : rencontre maître → apprentissage arme/pivot → chasse en binôme → dispute sur cible digne → rite Blooded adapté → reconnaissance.
6. **Le serment brisé** (compagnon Enforcer/Bad Blood) : mandat ou pacte → ordre litigieux → preuve → poursuite → tribunal ou rupture → affiliation reconnue, défection ou réhabilitation.

**En parallèle** : chaque contact de base (Ash-Scar, Star-Watch, Iron-Claw, Cold-Trace, Black-Suture, Threshold-Guard, Lance-Fendue, Triade) reçoit son propre arc avec ses conflits de rôle. Les détails de scène, objectifs et assets sont dans le catalogue V2 ; ils restent des propositions jusqu'au raccordement.

## 10. Dossier de mission exigé pour la production

Chaque mission doit avoir les champs, sans exception :
`arcId`, `questId`, `order`, `companionId`, `speakerId`, `hubDepartureId`, `worldId/regionId`, `levelInstanceId`, `mapAndBiomeSource`, `triggerReceipts`, `requiredJusticeStatus`, `requiredMandate`, `partyMinMax`, `departureConversation`, `missionObjectives`, `combatEncounterIds`, `interactions`, `branchChoiceIds`, `branchConsequences`, `homeReturnTrigger`, `companionAvailability`, `rewardReceipts`, `cameraNotes`, `spriteAnimRequirements`, `VFX/SFX`, `saveOwnerAndRevision`, `qaEvidence`.

### 10.1. Gameplay de chasse — impératif

Chaque arc comporte au moins :
- Trois séquences de terrain aux environnements/obstacles différents ;
- Deux combats significatifs (pas des vagues de silhouettes fixes) ;
- Une scène où une décision du compagnon a un effet de jeu immédiat ;
- Un choix difficile fondé sur la vérité/les conséquences, avec possibilité de confrontation ;
- Un vrai retour à un lieu (Clan Ship, chenil, homeworld, mausolée ou tribunal) pour clôturer l'arc ;
- Au moins une mécanique propre à son identité (pisteur = traces vérifiables, navigatrice = convoi, armurier = défaillance mécanique, vétéran = duel/formation).

### 10.2. Dialogue et voix

Dialogue Yautja spécifique, silences, clicks, growls, posture et gestes. Sous-titres intelligibles même sans audio, options non équivalentes, réponses conditionnelles par rang/tribu/justice et par historique des missions. Chaque scène contient un script ID, intention, état caméra, gestuelle de mandibules/yeux, port du masque, VFX camouflage et son. Un « choix moral » sans monde qui réagit ne compte pas comme branche achevée.

### 10.3. Alliances et fidélité au joueur

Après loyauté `pledged`, permettre des techniques de duo, ordres plus riches, intervention de protection, participation aux réactions de clan, missions Outer Ops spécialisées **avec même ID et bail de déploiement**. Après `respected-independent`, l'allié répond à certains appels mais n'est pas une recrue permanente. Après `estranged`, interaction réduite, quête de réconciliation autorisée seulement par preuve ; `dead` ferme toutes les missions futures pour cet individu dans la continuité active.

## 11. Spécification de sauvegarde proposée (non encore intégrée)

Ne pas changer directement les DTOs stricts V147/V153, ni la version de `companionResidence.ts`, sans migration explicite. Ajouter un sidecar **optionnel** du genre `SaveGame.acolyteStoriesV1` portant :

```ts
type ArcState = "offered" | "active" | "crisis" | "pledged" |
  "respected-independent" | "unresolved" | "estranged" | "discharged" | "dead";

interface LoyaltyCampaignV1 {
  version: 1;
  ownerCreatedAt: string;
  revision: number;
  companions: Array<{
    canonicalInstanceId: string;        // lien vers membre de companionResidence ou recrue nouvelle
    arcId: string;                      // un arc proposé, pas un « nouveau » recrutement
    state: ArcState;
    chapterIndex: number;
    completedQuestReceipts: Array<{
      questId: string; encounterRun: number; missionResultId: string;
      proofId: string; atRevision: number;
    }>;
    relationship: { trust: number; respect: number; conflictEventIds: string[] };
    branchFlags: string[];              // liste validée par l'arc
    endingId: string | null;
  }>;
}
```

**Champ illustratif** : la forme exacte dépend du contrôle de normalisation/migration `save.ts`, de la validité des IDs déjà possédés et du système de preuves des missions. Ne pas créer de `canonicalInstanceId` d'après un nom affiché ou le même modèle visuel, ni accepter arbitrairement `dead` comme état décrété par le client.

**Sécurité et persistence** :
- Les chapitres se résolvent uniquement par reçus de mission authentiques émis depuis les moteurs existants, après l'acceptation et par ordre.
- Tous les événements ont un `missionResultId` unique : reprise, double appel et débrief rejoué ne produisent pas de bonus répétés.
- La progression de loyauté n'écrase pas la déclaration judiciaire globale ; elle peut **demander** une action de justice/tribunal validée à part.
- Les arcs narratifs ne modifient pas `clanMarks`, `rankId`, `expeditionRoster`, `companionResidence`, `mobilityV1` ou l'équipement sans action métier propre et autorité.
- Réutiliser `expectedRevision`, contrôle d'owner et refus des états futurs/incohérents.
- Deux compagnons identifiés par la même origine historique peuvent exister **uniquement s'ils ont deux identités originales distinctes** avec preuves, pas deux instanciations du même héritier unique.

## 12. UI, animation, audio et contenu à produire

### 12.1. Terminal de compagnons — concept

Sur Clan Ship / résidence / aire d'entraînement : carte par recrue avec portrait 2D et rig validé ; **statut actuel** (réserve, déployé, soigné, absent), **lien personnel**, **mission en cours**, **branche**, **souvenirs/reliques**, **missions disponibles**, **poste**, **configuration**, **compétences**, **dialogues**, **archives**. Les sections indisponibles restent verrouillées avec cause, et non une fausse action.

Déclencheurs narratifs : halo biomask/holo si réellement équipé ; discussions après retour du front, réactions des autres membres, conversations contextuelles au foyer, scène de conseil, menu pause/journal avec suivi « Rejoindre mon compagnon à… ».

### 12.2. Nouvelles animations modulaires

- Acolyte : salutation, défi, refus, serment, acceptation, posture de deuil, contemplation du biomask, pose d'offrande, sortie de lame, garde en duo, formation, réaction à blessure du maître.
- Héritier : contact avec masque ancien, remise du trophée, reconnaissance d'un adversaire digne, colère retenue, deuil, marque rituelle facultative, prise de fonction.
- Compagnon : regard, mandibules, yeux, clicks/growls, gabarits rig, clignotements biomask, camouflage/de-camouflage selon le système de masque actuellement réellement installé.
- Duo : poignées de mains/avant-bras, croisements d'armes et couverture, alignement des vrais pivots des six corps, montures et supports de gabarits.
- Maison, mausolée, clan/ship : cinématique courte contextualisée, sans faux mouvement ni personnage flottant ; synchronisation silhouette/masque/relique.
- SFX originaux sourcés/dédiés : serment, biomask mémoire, balises, torches, atmosphère, repli, signal de patrouille ; réutiliser la pipeline audio native existante.

**Aucune étude d'animation, prompt ou vignette n'est une preuve de séquence intégrée**. Tests moteurs, captures de face/dos/profil et QA de performance à faire pour chaque rôle.

## 13. QA scénarisée et preuves bloquantes

| ID | Scénario | Critère de recette |
| --- | --- | --- |
| LOY-QA-001 | Accepter mission personnelle d'un non-recruté | Refus sans journal ni coût ; pas de faux NPC. |
| LOY-QA-002 | Accepter arc d'une recrue présente en Outer Ops | Attente ou refus, aucun clone ni sortie simultanée. |
| LOY-QA-003 | Charger vieil état SaveGame sans sidecar | Aucun arc inventé comme accompli ; système absent = verrou prudent. |
| LOY-QA-004 | Terminer chapitre S3 avant S2 | Aucune validation ni récompense. |
| LOY-QA-005 | Rejouer débrief S5 / 2 onglets | Un seul reçu et une seule issue ; seconde tentative rejetée. |
| LOY-QA-006 | Héritier de Jungle Hunter | Son ID est distinct de la figure décédée ; relation originale clairement indiquée. |
| LOY-QA-007 | Enforcer perd le mandat pendant S4 | Accès suspendu et résolution narrative ; ne transforme pas automatiquement le compagnon en Bad Blood. |
| LOY-QA-008 | Joueur `exiled` | Le réseau Bad Blood ne s'ouvre pas sans transition scénarisée. |
| LOY-QA-009 | Vengeance sans preuve et cible innocente | Poursuite non automatiquement légale ; réaction compagnon et Tribunal selon l'acte réel. |
| LOY-QA-010 | S5 honore proie digne | Le joueur peut terminer loyalement sans meurtre arbitraire. |
| LOY-QA-011 | Compagnon meurt dans gameplay autorisé | L'arc s'interrompt, la mort n'est pas effacée par reload futur, éventuel héritage distinct. |
| LOY-QA-012 | Deux compagnons revendiquent un objet | Un seul propriétaire / lieu / transfert vérifié, aucun duplicata. |
| LOY-QA-013 | Compagnon `pledged` non affecté | Aucun bonus fantôme appliqué au navire ou au combat. |
| LOY-QA-014 | Relation variable, issue fixée | Édition de confiance côté client ne remplace pas les reçus de quêtes et preuves. |
| LOY-QA-015 | Recrue connue vivante puis décédée dans une autre continuité | Pas de mélange : un personnage n'apparaît pas deux fois sous une identité partagée. |
| LOY-QA-016 | Mission de fidélité des compagnons de bord | Tests sur contrat originel, réserve, retour, service actif, dialogues et animations réels. |

**Prérequis de fermeture :** tests unitaires avec données de jeu réelles, `npm run typecheck`, chargement navigateur, mission complète, sauvegarde/reprise, dialogue/audio/animation, inspecteur de provenance, absence de doublons et de coûts fantômes, QA artistique 1:1. Les fichiers V2 présentés ici sont une **spécification**, non la preuve de ces résultats.

## 14. Traçabilité, scénarios et réutilisation

- **[Catalogue d'arcs personnels V2](acolytes-quetes-loyaute-v2.json)** : scénarios structurés par étapes, branche, faction, région pressentie, récompense de principe, et **statut `design-only`**.
- **[Écosystème et huit domaines V1](ecosysteme-propriete-recrutement-personnalisation-v1.md)** : achat/acquisition, propriété et personnalisation.
- **[Matrice de factions V1](matrice-recrutement-rare-et-factions-v1.md)** : statuts et contrats.
- **[Backlog de production CSV](plan-production-ecosysteme-v1.csv)** : travail restant avec des IDs vérifiables.

**Référence esthétique seulement** : structure de mission de loyauté inspirée par Mass Effect, **sans scènes copiées** ; le récit du jeu reste celui des Yautja, chasseurs du code, du clan et de la longue chasse.
