# SYS-12 R2 — Arcs de chasse et conséquences durables

**8 décembre 2026 — CONÇU, NON IMPLÉMENTÉ.** Sources de jeu examinées sur `main` à `e8ef3b1fafe230ccb0c249ba14b1bea229cba762` ; avenants R1 lus sur la branche documentaire à `d62f7e942cdbf695aafebe0526e5c1bb21a0d176`. Aucun nouveau parcours, dialogue interactif, asset ou test de jeu n'est livré par cette annexe.

Ce dossier approfondit [SYS-12](12-quetes-arcs-et-consequences-durables.md). Le [catalogue des quatre arcs](SYS12-ARCS-R2-20261208.json) contient **24 étapes de conception**, sans chargement par le jeu. Les [douze recettes](SYS12-SCENARIOS-R2-20261208.json) sont **non exécutées**. Les intrigues, personnages fonctionnels, temps et récompenses proposés sont des créations originales du projet. Les 40 quêtes biomask prévues restent un programme à produire et à réconcilier ; ces quatre exemples ne les déclarent pas achevées. Les arcs de loyauté, mentorat et héritage du chantier de personnalisation conservent leurs propres dossiers.

## 1. Ce qui doit changer dans l'expérience

Un chasseur peut accomplir un acte valable sans remplir toute sa commande : sauver un témoin mais perdre la prise, repousser un prédateur sans le tuer, revenir avec un masque illisible, rendre un passage praticable en laissant l'adversaire s'échapper. L'arc doit reconnaître cette histoire, ouvrir une suite appropriée et conserver ce qui a réellement changé. Une ligne « échec » ne doit pas effacer un survivant ramené ; une ligne « succès » ne doit pas inventer le contenu d'une caisse perdue.

La structure conserve une action de chasseur à chaque chapitre de terrain : piste, choix d'approche, franchissement, combat, protection, récupération ou retour. Une mémoire donne un angle sur une chasse passée, puis conduit à une action présente. La lecture d'indices ne devient pas vingt conversations sans danger ni décision. L'observation, l'acquisition physique, la remise et la reconnaissance restent quatre moments différents.

R2 propose une couche d'arcs qui référence les propriétaires actuels. Elle ne remplace ni les missions historiques, ni les contrats de village, ni le classement des trophées, ni le tribunal. Elle prolonge les [expéditions SYS-03](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), les [conséquences territoriales SYS-05](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md) et les [preuves SYS-06](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md), encore au stade documentaire pour leurs extensions R1.

## 2. Audit ciblé du code et des textes

| Source et symbole vérifiés | Socle existant | Limite à respecter |
| --- | --- | --- |
| [homeworldContractsV68.ts](../../../app/game/systems/homeworldContractsV68.ts) — `applyHomeworldContractV68`, `recordContractsFieldEventV68` | Acceptation, abandon, reprise, preuve d'une sortie précise, retour confirmé, remise physique et refus du second gain. | Catalogue et schéma V68/V69 définis ; reprendre recrée les étapes. Ne pas injecter nos 24 étapes dans ces contrats figés. |
| [homeworldContractChainsV69.ts](../../../app/game/systems/homeworldContractChainsV69.ts) — `HOMEWORLD_CHAIN_CONTRACTS_V69` | Circuits originaux séquentiels, prérequis, commanditaires et restrictions. | Les observations de village n'attestent pas une escorte, un kill ou un changement de rang. |
| [minorArcsV160.ts](../../../app/game/systems/minorArcsV160.ts) — `applyMinorArcV160`, `minorArcAccessV160` | LT-1 et SC-1 possèdent des étapes jouables ; registre additif lié au propriétaire. | LT-2/LT-3/SC-2/SC-3 sont explicitement non implémentés. La reprise recommence les preuves : R2 ne change pas cette règle historique. |
| [save.ts](../../../app/game/save.ts) — `applyMissionResult` | Réducteur de résultat de chasse : tentatives, conséquences, ressources et raccord V160. | Il incrémente les tentatives. Relire un rapport ou déclencher un épilogue ne doit jamais le réappeler comme une nouvelle mission. |
| [clanShipHuntDialogue.ts](../../../app/game/systems/clanShipHuntDialogue.ts) — `clanShipHuntDialogue` | Réactions aux reçus qualifiés, interlocuteur effectivement présent, retour du Berceau partagé seulement après choix explicite. | Lecture seule ; aucun gain, recrutement ou lien relationnel. Un meilleur score ne raconte pas la dernière tentative. |
| [companionResidence.ts](../../../app/game/systems/companionResidence.ts) — `companionResidencePresence` | Localisation et service dérivés de recrutement, affectation, installation et disponibilité. | Ce registre de compagnons n'est pas un registre universel du destin de tous les PNJ régionaux. Leur raccord reste à définir. |
| [clanChronicle.ts](../../../app/game/systems/clanChronicle.ts) — `CHRONICLE_RITES`, `recordChronicleEvidence`, `performChronicleRite` | Reçus et rangs narratifs, ordre et compatibilité des rites. | L'existence d'une preuve d'ellipse ne fournit pas un calendrier universel. R2 ne s'attribue pas le droit de faire passer une époque. |
| [longMemoryR2M055.ts](../../../app/game/systems/longMemoryR2M055.ts) — `longMemoryEvidence`, `applyLongMemory` | Comparaison de trois lieux à des conséquences qualifiées, choix et remise dans la bonne salle. | Séquence particulière R2-M055, pas moteur générique d'épilogues. |
| [activeHuntSave.ts](../../../app/game/systems/activeHuntSave.ts) — `checkActiveHuntCompatibility`, `writeActiveHuntSave` | Reprise de chasse liée au propriétaire, mission, tentative, version et séquence. | Stockage actif distinct de la sauvegarde de campagne ; ce n'est pas une transaction distribuée. |
| [clanWarConquestStoreV1.ts](../../../app/game/systems/clanWarConquestStoreV1.ts) — `createConquestStoreV1` ; [clanWarSessionV85.ts](../../../app/game/systems/clanWarSessionV85.ts) — `createWarSessionV85` | Archives de conquête et de fronts séparées, contrôle des écritures périmées. | Une conséquence d'arc ne modifie pas ces archives par une simple écriture dans `SaveGame`. |

Les avenants [Quêtes vivantes](../QUETES_VIVANTES_20261109.md) et [Retours et accords](../QUETES_RETOURS_ET_ACCORDS_20261109.md) imposent déjà des voix situées et une connaissance limitée. [Missions temps réel](../MISSIONS_TEMPS_REEL_20261206.md) décrit des reprises particulières encore incomplètes ; R2 ne transforme pas ces anciens constats en nouvelles validations. Les fonctions ci-dessus ont été lues, pas rejouées dans ce lot.

## 3. Modèle de progression : avancer, suspendre, clôturer

Un arc distingue sa **version de contenu**, son **instance dans cette campagne**, son **étape courante**, ses **faits conservés** et son **règlement**. Un résultat de scène est une entrée pour l'arc, pas un verdict narratif complet. Les statuts ci-dessous sont proposés et ne sont pas ajoutés aux unions V68/V160.

| Transition | Cause et préconditions | Persistance attendue | Refus ou alternative |
| --- | --- | --- | --- |
| Disponible → accepté | Accroche réellement rencontrée, accès et époque compatibles, consentement du joueur | Instance, version, engagements et information connue | Pas d'acceptation implicite en ouvrant le journal. |
| Accepté → actif | Départ et participants disponibles confirmés | Étape, propriétaire du terrain, référence de tentative | Une fiche d'équipe ne constitue pas sa présence. |
| Actif → fait acquis | Action requise réellement observée dans la bonne instance | Fait, provenance, cible, portée et révision | Un ancien trophée ne remplit pas une chasse demandée après l'accord. |
| Actif → partiel | Certains objectifs prouvés, condition de résultat partiel annoncée | Branche, gains permis et objectifs restants distincts | Un objectif obligatoire manquant ne devient pas facultatif à la fin. |
| Actif → suspendu | Repli choisi ou sortie interrompue ; retour traité par son propriétaire | Étape de reprise, pertes et changements déjà confirmés | Suspension sans arrivée ne prétend pas évacuer le groupe. |
| Suspendu → actif | Retour réellement achevé, voie encore disponible et révision recontrôlée | Nouvelle sortie liée à la même instance d'arc | Une fermeture d'époque peut imposer une autre branche ; aucun reset gratuit. |
| Actif → réparation | Échec réparable défini et moyen concret encore accessible | Cause de l'échec, tâche corrective et coût | Pas de quête providentielle si la pièce unique a réellement disparu. |
| Retour → remise | Destinataire légitime disponible, preuve/objet réellement reçu | Reçu, transfert et issue autorisés | Personne absente : conservation locale ou délégation vérifiée. |
| Remise → clôturé | Conditions de l'issue choisie toutes satisfaites | Résultat complet, partiel, échec documenté ou renoncement | Échec d'écriture : attente de confirmation sans annoncer de récompense. |
| Clôturé → épilogue | Déclencheur qualifié et conditions encore vraies | Conséquence distincte et acquittement unique | Aucun retour à l'étape payante de l'arc initial. |

Dans le catalogue JSON, une transition de retrait vers la **même étape** signifie suspension, sortie physique puis reprise explicitement demandée. Elle ne rejoue pas immédiatement la scène. Ces seules boucles ne versent aucune récompense. Une transition terminale porte `nextStageId: null` et une issue nommée ; les autres ont une destination connue et `terminalOutcome: null`. Un résultat partiel conserve ses limites dans toutes les répliques ultérieures. Les faits exigés se lisent selon la branche : constater une absence autorise un refus, jamais une remise. Une clôture partielle règle cette commande ; les objets encore en dépôt gardent leur propriétaire, et une réparation ultérieure demande un engagement distinct sans repayer les faits déjà réglés.

## 4. Preuves, objectifs alternatifs et destin des acteurs

Chaque preuve doit répondre à « qui a fait quoi, à quelle cible, dans quelle tentative, qu'a-t-on réellement observé ? ». Les objets suivent leur identité et leur conteneur. Les copies d'une mémoire partagent la provenance de l'original : elles permettent consultation ou transmission, pas duplication de relique, multiplication de témoignages indépendants ou deuxième récompense.

La mémoire du biomask est un enregistrement partiel : champ de vue, coupures, absence de son ou heure locale incertaine sont exposés. « Le porteur vise une silhouette » ne prouve ni qu'il a tiré ni l'identité de cette silhouette. Un masque retrouvé peut appartenir à un vivant, un disparu ou un mort ; sa présence au sol ne tranche pas ce sort. Une récupération donne d'abord accès à un objet et à ses données disponibles. La restitution, la propriété et le droit d'exposer le masque restent séparés.

Les alternatives sont écrites avant le départ. Une reconnaissance seule ne donne pas implicitement mandat de réparer ou de transporter ; cet élargissement requiert un accord recevable avant les effets concernés. Protéger le passage peut exiger repousser une menace **ou** installer un détour réellement utilisable ; gagner un trophée exige toujours la chasse et le prélèvement appropriés. Capturer un acteur ne devient une option que si immobilisation, présence, transport et réception existent. Jusque-là, l'option demeure indisponible avec une cause claire ; une barre vide n'est pas une capture jouée.

Les états vitaux ne sont pas déduits d'un écran caché : vivant, blessé, disparu, captif, parti et mort ont des preuves différentes. Un PNJ disparu ne fournit pas sa réplique de décès ; un mort confirmé ne réapparaît pas au débrief. Un enregistrement antérieur peut être consulté avec son contexte, sans prétendre parler depuis le présent. Les héros de franchise restent régis par leur continuité et leur fenêtre propre ; les quatre arcs R2 n'inventent aucun destin canonique.

## 5. Remise à un remplaçant légitime

La quête enregistre la **fonction autorisée à recevoir** et la **personne rencontrée**, sans les confondre. Au départ, le joueur apprend qui reçoit l'objet et, si elle existe, la procédure de délégation. Une indisponibilité temporaire permet de conserver la preuve, attendre une activité logique ou rejoindre le poste annoncé. Elle ne crée pas instantanément un frère du donneur d'ordre.

Une délégation valide précise son auteur, son périmètre, sa période, le lieu et la personne distincte qui l'accepte. Le remplaçant doit être réellement présent et capable de recevoir l'objet ; un contact holographique ne vide pas une soute. Si le propriétaire de l'objet est mort, une autorité de conservation peut accepter sa garde sans en acquérir la propriété. Une reprise successorale demande son propre accord : aucun héritier n'est recrutable gratuitement.

Sans destinataire recevable, le journal affiche « objet conservé, remise non réglée ». Une déclaration de perte ou une clôture d'échec peut ensuite être admise par une autorité appropriée, mais ne reconstitue pas l'objet et ne verse pas la prime de livraison. Un changement de nom dans l'interface ne contourne jamais un contrôle d'identité.

## 6. Épilogues différés et passage d'époque

Un effet différé possède un identifiant, l'issue qui l'a ouvert, un déclencheur du système propriétaire, les conditions encore requises, la destination et une cause d'annulation. Exemples : au prochain retour effectivement confirmé dans la région, un poste commente le passage réparé ; au prochain cycle territorial accepté, SYS-05 peut proposer un accord lié à la route. Un simple rechargement, l'ouverture d'un onglet ou l'heure civile n'est pas un déclencheur narratif.

Le traitement relit l'acteur, la route et les droits. Si le témoin est mort entre-temps, la visite prévue est annulée ou remplacée par une trace **déjà autorisée** ; le système n'invente pas son testament. Si une nouvelle crue détruit le pont, la reconnaissance de sa réparation reste historique, mais le dialogue ne dit plus que le passage est sûr. Les événements incompatibles reçoivent une raison terminale ; ils ne reviennent pas indéfiniment dans une file.

Proposition de budget : une nouvelle conséquence majeure visible par activité de campagne validée, trois cartes de rappel au maximum à l'écran, autres conséquences consultables. Ce sont des limites de présentation, pas une permission de supprimer les données. Un effet réglé ne redéclenche ni prime, ni rite, ni attribut de mission. Une suite payante possède une nouvelle commande réellement acceptée et son coût propre.

**Avant une mission ou un rite qui engage un saut d'époque**, le système chronologique prépare un aperçu de la révision actuelle : compagnons qui deviendront indisponibles, quêtes qui expirent, variantes qui restent ouvertes, objets en transit et interlocuteurs remplacés. Le joueur peut revenir finir ses affaires ou confirmer les conséquences annoncées. Ce préavis intervient avant le point d'engagement, jamais après la cinématique. Une modification de l'équipe ou d'une quête invalide l'aperçu ; la confirmation est recalculée. La date de mort future d'un héros n'est pas révélée comme événement déjà arrivé. Si l'écriture échoue, ni l'époque ni le retrait des compagnons n'est présenté comme confirmé. SYS-12 fournit les fenêtres des arcs ; SYS-16 reste propriétaire du passage.

## 7. Récompenses, reprises et propriétaires de sauvegarde

Les récompenses se décomposent par fait : observation reçue, obligation tenue, objet livré, trophée qualifié. Chaque part possède sa condition et son reçu ; aucune formule « succès partiel = moitié de tout » n'est imposée. L'honneur, le droit de passage ou la confiance d'un PNJ ne deviennent pas des jetons universels interchangeables. Les montants seront proposés après comparaison aux contrats existants, sans rendre les 24 étapes artificiellement rentables.

Une suspension conserve observations, blessures et dépenses confirmées ; un retour volontaire n'annule pas une perte. Une réparation ouvre une action encore possible, pas un rechargement du monde avant l'échec. La répétition du récit est gratuite mais ne repasse jamais par `applyMissionResult`. Une vraie nouvelle chasse compte chez le moteur une nouvelle tentative, puis peut compléter l'obligation encore ouverte de l'arc.

| Propriétaire existant | Données qu'il conserve | Relation proposée avec R2 |
| --- | --- | --- |
| `SaveGame`, via `save.ts` | Progression, profil, inventaire et champs narratifs admis ; `homeworld.contractsV68`, `minorArcsV160` gardent leurs schémas. | Champ additif d'arcs à concevoir et valider ; références aux faits, sans duplication des stocks ni réemploi d'IDs historiques. |
| `activeHuntSave.ts` | Snapshot de chasse active, propriétaire, tentative, séquence et reprise. | Fournit le contexte de la scène ; l'arc ne le transforme pas en résultat gagné avant règlement. |
| `createConquestStoreV1` | Campagne de conquête par clan, avec garde transactionnelle. | Demande de conséquence identifiée ; acceptation par ce propriétaire avant clôture côté arc. |
| `createWarSessionV85` | Front, canyon et composition dans leurs domaines séparés. | Aucun objet ou ordre n'est écrit par une mutation isolée du carnet de campagne. |
| Roster/résidence/justice/chronique | Disponibilités, affectations, décisions et rites spécifiques. | Lectures des états qualifiés ; commandes explicitement autorisées à chaque propriétaire. |

Entre registres, conserver une demande préparée, son acceptation et son acquittement ; un destinataire indisponible laisse la conséquence en attente visible. Ce protocole reste à construire : aucun appel local existant ne garantit à lui seul l'atomicité entre toutes les clés. Les versions futures, acteurs étrangers et événements d'une autre continuité sont refusés sans détruire la source. Les tombstones d'effets réglés doivent rester suffisants pour interdire un second gain après compactage ; les plafonds n'autorisent pas une purge d'obligation active.

## 8. Quatre arcs originaux de six étapes

Chaque arc vise **30 à 50 minutes jouées**, hors trajets déjà connus : 3–5 min d'accroche/préparation, 15–25 min d'action variée, 5–10 min de sortie, 2–5 min de remise. Ce sont des hypothèses à mesurer. Le joueur peut interrompre entre les étapes ; le retour a toujours un intérêt concret.

### SYS12-ARC-01 — La poursuite laissée ouverte

**Jungle des Piliers ; mémoire d'un chasseur original, menace animale présente.**

1. **Le masque sous la racine :** atteindre l'objet ou confirmer son emplacement inaccessible ; garder séparés découverte, possession et état de son ancien porteur.
2. **Ce que l'image ne montre pas :** lire le fragment disponible, comparer les repères puis rejoindre la piste ; une coupure maintient l'identité de la menace incertaine.
3. **La proie et le survivant :** suivre l'adulte dangereux ; choisir sa poursuite ou protéger un chasseur blessé réellement rencontré. Sauver le vivant sans prise constitue un résultat partiel valable.
4. **Rouvrir le retour :** dégager le passage ou gagner le détour SYS-03 ; si le premier trajet est perdu, réparer ce qui reste matériellement accessible.
5. **Rapporter les deux histoires :** ramener les personnes et objets présents ; un masque laissé sur place reste une localisation, pas une remise.
6. **Une place pour la mémoire :** le dépositaire autorisé reçoit objet ou rapport incomplet ; la reconnaissance distingue le sauvetage, la chasse et les limites de l'enregistrement.

**Retrait :** reprise de l'étape suspendue avec les pertes conservées. **Échec :** menace non réglée ou objet détruit ; le sauvetage déjà confirmé demeure. **Épilogue :** au prochain retour, le survivant disponible évoque le secours ; en son absence aucun dialogue vivant n'est joué. « Laisse le masque un instant. Celui-ci respire encore. »

### SYS12-ARC-02 — La voie des deux charges

**Grottes Thermiques ; passage utilisé par une expédition et pièce transportée.**

1. **Une commande limitée :** accepter de rendre un trajet praticable ; connaître les charges et les bénéficiaires, sans acquérir le lieu.
2. **Les appuis chauds :** comparer deux voies candidates en parcourant celles accessibles ; une voie reconnue suffit à l’approche. Sans mandat étendu et transport présent, la reconnaissance revient directement au rapport.
3. **Tenir ou poursuivre :** une bête attaque près de la charge ; protéger le porteur ou poursuivre la menace. Les dégâts et objets perdus proviennent de la scène.
4. **La pièce manquante :** monter la pièce intacte, récupérer une pièce encore localisée ou réaliser un détour autorisé ; aucun substitut n'est créé par dialogue.
5. **Le passage sous charge :** conduire le transport réel jusqu'au lieu prévu ; si seul le groupe revient, consigner le matériel perdu.
6. **Un accord à sa mesure :** recevoir la reconnaissance correspondant au trajet et au transport réalisés ; SYS-05 reste libre de refuser un droit territorial plus large.

**Retrait :** réparation suspendue réouvrable tant que ses moyens existent. **Échec :** ouvrage inutilisable et perte reconnue, sans annulation du secours. **Épilogue :** le prochain cycle territorial confirmé examine le passage ; une nouvelle obstruction annule seulement sa promesse d'usage actuel. « Tu peux suivre la bête. Mais cette charge ne franchira pas la vapeur seule. »

### SYS12-ARC-03 — Le masque porté par un autre

**Ruines de la Première Cité ; conflit de prise, adversaires originaux.**

1. **L'image empruntée :** trouver un fragment lié à un masque disparu ; la silhouette enregistrée ne suffit pas à nommer son porteur.
2. **La piste actuelle :** rejoindre les traces fraîches par le relief ; comparer le comportement observé à la mémoire, sans transformer une ressemblance en verdict.
3. **L'affrontement :** agir contre la menace réellement présente ; une fuite, une reddition ou une mort produit des suites distinctes. La capture exige son véritable transport.
4. **Ce qui peut être réparé :** retrouver l'objet encore accessible, restituer une pièce prise à tort ou apporter la contradiction d'une accusation ; SYS-06 décide de l'effet judiciaire.
5. **Le retour des témoins :** transporter les personnes et preuves recevables ; un témoin manquant n'est pas compté dans l'escorte.
6. **Le récit soumis :** remettre les éléments et leurs limites ; victoire de combat, propriété et culpabilité restent trois résultats distincts. Une exonération établie peut conclure la recherche réussie ; elle ne vaut pas échec de quête.

**Retrait :** piste suspendue, aucun mandat gagné. **Échec :** identité non établie ou preuve détruite ; une déclaration sincère ne recrée pas l'objet. **Épilogue :** réaction seulement après décision réellement reçue de SYS-06 ; une révision du jugement adapte la suite sans supprimer son histoire. « Tu reconnais le masque. Montre-moi ce qui te fait reconnaître le chasseur. »

### SYS12-ARC-04 — Le dernier rendez-vous du guetteur

**Couronne Froide ; départ annoncé d'un guetteur original et délégation possible.**

1. **Le rendez-vous :** accepter le relevé d'un plateau avant un départ lié à une transition narrative précise ; aucune échéance ne dépend de l'horloge du navigateur.
2. **La trace sur la corniche :** parcourir le trajet et observer la menace ; un détour peut préserver le retour au prix d'une observation incomplète.
3. **Ceux qui reviennent :** résoudre le danger ou privilégier une extraction ; le relevé reste qualifié par ce choix.
4. **Avant l'époque suivante :** rentrer maintenant ou examiner le préavis du vrai passage chronologique ; annuler le passage laisse le rendez-vous possible. L'arc n'accorde aucun rang.
5. **La bonne personne :** rejoindre le guetteur encore disponible ou sa déléguée distincte si le mandat est établi et accepté ; sans destinataire, garder le dépôt non réglé.
6. **Un récit à transmettre :** consigner remise complète, partielle ou absence de remise ; le départ n'est pas raconté comme une mort.

**Retrait :** reprise possible avant clôture de la fenêtre ; après l'époque, le destinataire doit être réévalué. **Échec :** aucune délégation recevable ; l'objet garde son propriétaire. **Épilogue :** le prochain retour peut montrer une route annotée uniquement si le relevé a réellement été reçu. « Si je suis parti, elle recevra le relevé. Pas mon nom, ni ma chasse. »

## 9. Présentation et production audiovisuelle

Le journal affiche l'action présente, la raison d'une suspension et ce qui subsistera au retour. Une issue partielle utilise son propre titre et ses faits ; elle n'est pas maquillée en coche de victoire. Les objectifs optionnels sont indiqués avant le terrain. Les choix lourds montrent l'acteur ou l'objet concerné, l'effet connu et l'incertitude restante. L'ouverture de la carte, le menu pause et le changement de sujet ne choisissent pas une branche.

Clavier, manette et tactile emploient les intentions existantes, avec focus, retour visible et annulation avant engagement. Les mémoires disposent de sous-titres, d'une avance/relecture et d'une réduction des flashes. Sauter leur présentation conserve seulement les faits effectivement accessibles de la séquence, pas une option cachée. Les voix restent concrètes ; aucun PNJ ne parle de version, de reçu transactionnel ou de validation technique.

À produire : quatre masques/objets mémoriels originaux avec états entier, endommagé et contenu lisible ; décors et repères des 24 étapes ; acteurs présents/absents/blessés selon leurs vrais états ; gestes de lecture, protection, portage, dépôt, refus et remise. Les souvenirs réemploient leurs lieux avec une temporalité visible, sans créer une seconde personne vivante. VFX de projection, coupure, alerte et fin de lecture suivent l'état réel. SFX de pas, lutte, matériel, mémoire et voix ont une alternative visuelle ; musique de chasse, retrait et retour partiel restent distinctes. Tous ces éléments sont **candidats à produire**, soumis aux rigs et à la revue artistique de leurs chantiers.

## 10. Douze travaux et acceptations

**Statut de toutes les lignes : À implémenter.** Aucun de ces critères n'est marqué réussi par le présent document.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS12-R2-01 | P0 | Fixer instance d'arc, version, propriétaire et réception des faits | `SaveGame`, V68/V160, registre de production | Anciens catalogues inchangés ; sources et versions contrôlées ; SYS12-QA-R2-001. |
| SYS12-R2-02 | P0 | Produire progression partielle, suspension et reprise | SYS12-R2-01, SYS-03 | Retrait conserve pertes et preuves ; aucune boucle ne verse de gain ; SYS12-QA-R2-002. |
| SYS12-R2-03 | P0 | Séparer preuve, copie, possession et transmission biomask | SYS12-R2-01, inventaire, SYS-06 | Une silhouette ne nomme pas le coupable ; copie sans nouvel objet ; SYS12-QA-R2-003. |
| SYS12-R2-04 | P0 | Relier état vital, disponibilité et présence des PNJ | SYS12-R2-01, propriétaires d'acteurs et résidence | Mort, disparu et parti donnent trois états corrects ; SYS12-QA-R2-004. |
| SYS12-R2-05 | P1 | Construire remise, délégation et garde temporaire | SYS12-R2-04, inventaire, autorité concernée | Remplaçant distinct, mandat limité, réception physique ; SYS12-QA-R2-005. |
| SYS12-R2-06 | P0 | Dédupliquer règlement d'arc et récompenses | SYS12-R2-01, `applyMissionResult`, persistance campagne | Épilogue et reload sans nouvelle tentative ni prime ; SYS12-QA-R2-006. |
| SYS12-R2-07 | P1 | Créer file de conséquences conditionnelles et annulation | SYS12-R2-04, SYS12-R2-06, SYS-05/06 | Déclencheurs qualifiés, réévaluation et acquittement uniques ; SYS12-QA-R2-007. |
| SYS12-R2-08 | P0 | Raccorder préavis d'époque à la commande propriétaire | SYS12-R2-02, SYS12-R2-04, SYS-16 et chronique | Préavis avant mission engageante ; état changé = nouvel aperçu ; SYS12-QA-R2-008. |
| SYS12-R2-09 | P1 | Relier conséquences aux sauvegardes séparées | SYS12-R2-06, SYS12-R2-07, Conquest/V85 | Refus/reprise sans double effet ni faux accord global ; SYS12-QA-R2-009. |
| SYS12-R2-10 | P1 | Monter les quatre arcs et leurs alternatives de terrain | SYS12-R2-02 à SYS12-R2-09, SYS-03 | 24 étapes jouables avec faits et sorties réelles ; SYS12-QA-R2-010. |
| SYS12-R2-11 | P2 | Produire journal, mémoires, art, animations et audio | SYS12-R2-03, SYS12-R2-10, rigs/HUD existants | Contrôles accessibles, états narratifs et visuels concordants ; SYS12-QA-R2-011. |
| SYS12-R2-12 | P2 | Qualifier migrations, concurrence et branches complètes | SYS12-R2-01 à SYS12-R2-11 | Douze recettes sur SHA ; source/runtime/art séparés ; SYS12-QA-R2-012. |

La première tranche recevable joue ARC-01 depuis la découverte jusqu'au retour complet **et** partiel, avec une suspension, une reprise et une conséquence ultérieure. Les trois autres arcs restent ouverts jusqu'à leurs propres parcours. L'intégrité du JSON et l'existence des liens ne prouvent ni un combat, ni une livraison physique, ni un préavis réellement affiché, ni la fidélité des futurs sprites.
