# SYS-17 R2 — Alertes, communications et recherche

**8 décembre 2026 — CONÇU ; aucune implémentation, recette de gameplay exécutée ou création graphique dans ce lot.**

Cet approfondissement de [SYS-17](17-furtivite-suspicion-alarme-poursuite.md) définit comment une information circule entre des observateurs, ce qu'une cellule de sécurité peut en déduire, comment elle recherche le chasseur et ce qu'elle conserve après son départ. Les quatre réseaux, opérations et valeurs proposés sont des **créations originales du jeu**, sans appareil, doctrine ou performance radio déclarés canoniques.

Base de code inspectée : main **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**, reprise documentaire R1 **d62f7e942cdbf695aafebe0526e5c1bb21a0d176**. R2 préserve [SYS-03](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), [SYS-05](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md), [SYS-06](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md) et les [règles communes](REGLES_TRANSVERSALES.md).

**Frontières :** SYS-13 possède la perception individuelle, les réactions de faune et leurs signaux physiques locaux. SYS-17 consomme une observation limitée ; il possède transmission, réception, recherches collectives, renforts et mémoire de sécurité. La PR #267 conserve visages, lentilles, camouflage et effets associés ; la PR #270 conserve abordage et cycle de sas. Aucune animation ou manœuvre de ces chantiers n'est redéfinie.

## 1. Audit de l'existant

| Source et symboles vérifiés | Comportement existant | Limite à traiter |
| --- | --- | --- |
| [huntSystems.ts](../../../app/game/systems/huntSystems.ts) — AiBrain, stepAiBrain | Patrouille, suspicion, recherche, couvert, coordination, engagement, fuite ; dernier point connu et durée de perte de contact. | C'est un cerveau individuel. Certains intents utilisent encore observation.target ; SYS-13 doit qualifier ces usages. R2 ne suppose pas ce risque corrigé. |
| Même module — receiveAiAlert | Fait passer un allié en recherche, avec suspicion au moins 0,56 et coordonnée reçue. | Aucun canal, expéditeur, âge, incertitude, délai ou accusé de réception dans cette signature. |
| [HuntCanvas.tsx](../../../app/game/HuntCanvas.tsx) — aiStep.raisedAlert, receiveAiAlert | La coordination choisit des alliés actifs de même faction dans un rayon local ; une vocalisation est émise et targetPosition est directement partagée. | Le partage direct n'est pas conditionné par un vrai réseau radio/voix ; une position réelle courante ne doit pas remplacer l'observation figée dans le futur message. |
| [corpseDiscoveryV112.ts](../../../app/game/systems/corpseDiscoveryV112.ts) — stepCorpseDiscoveryV112 | Découverte réelle du corps, reçus par observateur/canal, radio différée de 0,8 seconde vers au plus quatre alliés ; pas de retransmission radio en chaîne. | Radio locale simplifiée, sans relais ni coupure de câble. La source et le corps doivent encore exister lors de l'envoi en attente. Ce contrat historique n'est pas modifié par R2. |
| Même module — restoreCorpseDiscoveryV112 ; HuntCanvas — updateCorpseDiscoveryV112 | Réception liée au run, à de vrais acteurs/cadavres ; réaction vers le corps, sans fournir la position du chasseur ; checkpoint ecosystem conservé. | Cette bonne séparation doit survivre au raccord. Une découverte ne doit pas déclencher deux enquêtes via deux adaptateurs concurrents. |
| [clanWarOperationsV115.ts](../../../app/game/systems/clanWarOperationsV115.ts) — commandStealthV115 | Exercice à cases, alarme, mémoire courte du premier garde, leurre, couvert, écoute et coupure électrique. Alarme à 3 : défaite de l'exercice. | Ne démontre pas furtif → combat → repli continus dans un même moteur d'action. Préserver ce mode historique et ses archives. |
| [clanWarStealthReinforcementV144.ts](../../../app/game/systems/clanWarStealthReinforcementV144.ts) — commandWarStealthAlertReinforcementV144, setStealthReinforcementMode | Un second garde facultatif ; choix manuel/leurre ; ancienne politique ambiguë explicitée avant reprise. | Ce garde d'exercice n'est pas une escouade prélevée sur une réserve stratégique de campagne. |
| [clanWarStealthAcousticsV115.ts](../../../app/game/systems/clanWarStealthAcousticsV115.ts) — warStealthListenCueV115 ; [clanWarStealthDecoyV141.ts](../../../app/game/systems/clanWarStealthDecoyV141.ts) — warStealthDecoyPatrolV141 | Indice est/ouest/proche et trajet du garde vers une position de leurre réellement atteignable. | Exemples locaux utiles ; aucune localisation omnisciente ou portée universelle ne s'en déduit. |

La [réconciliation historique](../../clan-war-stealth-reconciliation-local.md) décrit des essais datés de V115/V144 ; R2 n'en hérite pas les résultats. Le boss de Vey possède également son événement ponctuel spawn-support de deux gardes : il reste une mécanique écrite, distincte du futur budget de réseau. Ni les poids de perception, ni les chasses existantes, ni les sauvegardes ne sont modifiés ici.

## 2. Contrat d'information

Une observation entrante possède un observateur, une origine, un instant logique, un canal sensoriel, un fait, une zone estimée et ses limites. SYS-13 peut indiquer « mouvement derrière les feuilles, direction approximative » ; SYS-17 ne complète pas avec les coordonnées cachées du joueur. Un corps découvert donne une position de corps, une ronde manquée donne une dernière étape attendue.

Le message proposé ajoute sourceObservationId, messageId, originNodeId, recipientNodeId, sourceSceneId, sourceClockId, observedAt, sentAt, receivedAt, deliveryRevision et hopCount. Ce sont des **champs de conception**, pas des exports TypeScript existants. La position et l'incertitude sont figées au départ. Une observation nouvelle peut les préciser avec une nouvelle version ; relayer l'ancienne ne la rajeunit pas.

La cellule mémorise séparément : contact probable, intrusion confirmée, dernière zone connue, hypothèse d'espèce, identité d'acteur, appartenance de clan. Un masque aperçu permet de décrire un masque ; il ne prouve pas automatiquement le porteur, la propriété de l'objet ou son clan. Une image exploitable peut être jointe à un signalement SYS-06 ; aucune alarme ne prononce un verdict.

Une réception validée enregistre **contenu et reçu dans la même mise à jour locale**. L'accusé envoyé ensuite à l'expéditeur peut échouer ; le destinataire garde ce qu'il a effectivement reçu. L'expéditeur affiche alors « réception non confirmée » et réessaie avec le même identifiant. Tout accusé doit correspondre exactement au message, à son origine et à sa révision ; celui d'un autre flux reçu par le même relais ne confirme rien pour l'archive en attente. Ce schéma décrit le comportement futur, sans prétendre qu'un coordinateur entre stockages existe déjà.

## 3. États d'une cellule et transitions

Une cellule est un groupe local de postes reliés à une aire réelle : lisière, galerie, halte ou poste. Elle n'est ni toute une faction ni toute une planète. Son état collectif ne remplace pas le cerveau de chaque membre.

| État proposé | Entrée prouvée | Action de la cellule | Sortie/refus |
| --- | --- | --- | --- |
| Routine | Aucun signal actif pertinent | Rondes et postes prévus | Une absence de données n'efface pas un incident archivé. |
| Vérification | Signal local incertain ou contrôle de ronde manqué | Désigner un observateur disponible, vérifier la zone estimée | Faux signal constaté → retour progressif ; pas de cible cachée fournie. |
| Alerte locale | Intrusion ou danger directement confirmé dans l'aire | Protection des personnes/objectifs, tentative de transmission | Émetteur indisponible : la cellule agit localement ; les autres restent ignorantes. |
| Alerte partagée | Rapport pertinent effectivement reçu | Réaffectation limitée, ordre de recherche ou demande de renfort | Réception ne signifie ni vue directe ni identité certaine. |
| Recherche | Contact perdu avec une dernière zone connue | Fouiller secteurs accessibles, tenir sorties réellement connues | Nouvelle observation → réorientation ; fin du budget → veille renforcée. |
| Combat local | Contact actif détenu par les combattants concernés | Engagement selon leurs capacités et ordres | Les cellules éloignées ne reçoivent pas une solution de tir. |
| Reprise de veille | Recherche terminée sans contact nouveau | Rétablir postes et garder les précautions motivées | L'archive et les dégâts persistent. |
| Mémoire de site | Incident clos ou départ du chasseur | Adapter visite suivante selon faits reçus et moyens disponibles | Aucune vague automatique, aucune condamnation d'un clan inconnu. |

L'identification et l'état des communications sont des axes indépendants. Une cellule peut être en combat sans connaître l'identité ; une autre peut avoir une identité ancienne sans savoir où se trouve la cible. Une panne n'efface pas un ordre déjà reçu. Un garde continue sa recherche locale pendant que son opérateur vérifie le relais.

## 4. Canaux : capacités et limites

| Canal | Ce qu'il transporte | Conditions de réception | Coupure et limite |
| --- | --- | --- | --- |
| Voix | Avertissement audible, description courte, direction indiquée | Portée acoustique, bruit de fond, obstacles et audition fournis par la simulation | Une paroi ou un torrent peut masquer la voix ; pas de coordonnées exactes injectées. |
| Radio | Rapport formulé et ordre adressé | Émetteur/récepteur réellement équipés, liaison autorisée, énergie et état disponibles | Échec de liaison distinct de silence volontaire ; un cri ne remplace pas automatiquement une radio. |
| Caméra câblée | Séquence cadrée jusqu'à la console | Capteur actif, câble intact, console capable de recevoir | Pas de suivi hors champ ; enregistrement local et réception distante séparés. |
| Liaison filaire | Rapport entre deux postes fixes | Chemin de câble connu et alimentation requise | Une rupture affecte ce lien, pas tous les capteurs de la région. |
| Geste visible | Signal simple convenu | Ligne de vue, orientation et destinataire attentif | Pas de contenu complexe ou d'identité prouvée par un signe. |
| Messager | Rapport retenu ou support transporté | Acteur disponible, trajet praticable, arrivée et remise réelles | Blessure, détour ou capture retardent la remise ; aucun message à l'arrivée théorique seule. |

Les latences du catalogue sont des durées minimales de préparation/transmission, **pas la vitesse physique d'une onde**. Pour un messager, une valeur zéro signifie absence de délai artificiel ajouté ; la durée effective reste celle de son déplacement. Les liens inverses d'accusé sont explicitement nommés. Une voie à sens unique ne reçoit pas un accusé par télépathie.

Avant achèvement de l'envoi, couper le canal peut interrompre le message ; le destinataire ne conserve que l'éventuel fragment effectivement reçu, avec son incomplet. Après réception, couper le canal interdit les suites et accusés mais ne supprime pas le contenu. Un relais qui a reçu peut retransmettre même si l'observateur initial est tombé ; il conserve alors l'âge et les limites de son rapport.

## 5. Recherche, fausses alertes et traces différées

La recherche part d'une **zone**, pas d'une trajectoire parfaite. Un responsable distribue secteurs et sorties connues à des groupes disponibles. Un garde ne sait pas qu'un autre a fouillé une pièce avant de recevoir son compte rendu. Une zone jugée vide n'est pas impossible à retraverser ; sa mention porte un instant et des limites de perception.

Une diversion sonore entraîne une vérification proportionnée. La découverte d'un leurre peut modifier la confiance dans **ce type de signal et ce lieu**, sans rendre les gardes insensibles à tous les bruits futurs. Une panne ou une absence de réponse motive un contrôle de poste ; elle ne prouve ni meurtre, ni auteur, ni position actuelle. Les règles ne deviennent pas omniscientes pour contrer une tactique répétée.

Une ronde manquée n'est constatée que si un horaire/checkpoint attendu existe. Une marge explicite évite qu'un simple arrêt autorisé déclenche l'alarme. Le poste récepteur constate « non revenu » ; une équipe cherche le dernier tronçon prévu. Trouver ensuite le garde mort ajoute un fait, sans réécrire la première alerte en témoignage visuel.

Les corps et traces gardent leur ancrage et leur état. Le système V112 demeure l'émetteur de la découverte physique ; le nouvel adaptateur réutilise son reçu au lieu de créer un second événement. Déplacer un corps change son lieu de découverte, pas l'histoire déjà transmise. Effacer un support matériel ne supprime pas une copie reçue ailleurs.

Après départ, un site ne simule pas arbitrairement une nuit entière parce que le navigateur est fermé. Sa prochaine ronde se résout seulement par le propriétaire du temps : simulation locale reprise ou transition de campagne explicitement raccordée. Sans cet adaptateur, l'incident différé reste en attente, sans faux témoin ni clôture automatique.

## 6. Renforts finis et paramètres bornés

Une demande de renfort précise cellule demandeuse, danger reçu, rôle attendu et point de rendez-vous praticable. La réserve choisit une escouade réellement disponible et la rend indisponible ailleurs dès réservation confirmée. L'ordre accepté ne fait pas arriver les acteurs : ils marchent ou voyagent depuis leur source. Si la route est coupée, ils attendent ou changent de route ; aucun spawn de remplacement près du joueur.

Les renforts ne connaissent que le dernier rapport reçu. Ils peuvent renforcer une sortie, protéger une archive ou retrouver une ronde, sans devenir systématiquement une vague de combat. Déployer deux groupes épuise une réserve de deux groupes jusqu'à leur retour confirmé ou un réapprovisionnement explicite par SYS-05. Une nouvelle alerte ne ressuscite pas les pertes.

Paramètres R2 **originaux à mesurer**, distincts des constantes actuelles :

- Message : quatre sauts de relais maximum ; une réception par nœud, origine et révision. Un accusé ne crée pas une nouvelle alerte.
- File locale : trente-deux émissions en attente par site de référence. Les répétitions identiques sont regroupées ; saturation visible et nouvelles tentatives différées, sans supprimer une preuve déjà reçue.
- Réessai : deux tentatives supplémentaires maximum sur un même lien, espacées d'au moins deux secondes de simulation. Une liaison rétablie permet un nouvel essai explicite sans incrémenter les pertes ni demandes de renfort.
- Vérification sonore : huit à vingt secondes visées selon trajet ; recherche collective : quarante-cinq à quatre-vingt-dix secondes visées, hors contact nouveau et temps de marche bloqué.
- Ronde : contrôle attendu toutes les trente secondes de simulation locale, marge initiale de dix secondes ; ces valeurs ne s'appliquent qu'aux quatre sites de test.
- Réserve : une ou deux escouades identifiées selon réseau ; un ou deux déploiements au total avant retour/réapprovisionnement confirmé.

Ces limites empêchent les boucles A → B → A et les cascades infinies. La réception conserve les faits même lorsqu'un budget de recherche est épuisé. Un système saturé ne conclut pas « aucun incident ».

## 7. Vigilance persistante et résultats de furtivité

La **vigilance de site**, proposée de 0 à 3, décrit une préparation locale ; elle n'est ni honneur, ni réputation morale, ni mandat.

| Niveau proposé | Cause nécessaire | Effets possibles, avec ressources réelles |
| --- | --- | --- |
| 0 — routine | Pas d'incident actif connu | Rondes normales. |
| 1 — vigilance | Signal inhabituel reçu mais cause non établie | Vérifier un poste, modifier une ronde disponible. |
| 2 — intrusion constatée | Preuve d'intrusion reçue | Protéger un objectif, contrôler les accès, demander une réserve finie. |
| 3 — crise locale | Combat ou sabotage grave effectivement connu | Priorité d'évacuation/protection, fermeture des passages autorisés par leur propriétaire. |

La baisse d'un cran demande fin des contacts, vérification des postes nécessaires et un cycle calme confirmé, initialement soixante secondes locales sur les sites de test. L'archive demeure. Un poste irréparable empêche certaines vérifications mais ne condamne pas à une alerte maximale perpétuelle : le responsable consigne « capteur indisponible », réaffecte les moyens réels et peut clore une recherche infructueuse.

Le résultat de mission sépare **objectif accompli**, **détection locale**, **signal diffusé**, **identité établie** et **traces laissées**. Une infiltration découverte peut réussir son objectif et rentrer ; une mission sans combat peut être identifiée par une image reçue. Les informations visibles au joueur proviennent de son observation ou de renseignements acquis : pas de carte exacte de toutes les alarmes cachées.

SYS-06 reçoit un signalement à qualifier, jamais une condamnation. SYS-05 reçoit les moyens mobilisés et l'indisponibilité attestée, jamais une garnison inventée. SYS-03 conserve routes, corps, caches et camps. Aucun de ces raccords ne transforme l'exercice V115 en campagne : activation versionnée et recette distincte obligatoires.

## 8. Quatre opérations originales de six phases

Le [catalogue des réseaux](SYS17-RESEAUX-R2-20261208.json) décrit les nœuds, canaux et réserves à produire. Ses lieux sont des aires de conception ; ils ne sont pas déclarés visitables. Les quatre opérations visent douze à vingt-cinq minutes chacune.

### A. Le relais de la lisière — SYS17-NET-01

1. **Reconnaître.** Observer un poste original et sa ronde depuis le couvert ; le briefing annonce une liaison au commandement, sans révéler tous les destinataires.
2. **Approcher.** Pister une proie passée près du poste. Le joueur choisit détour lent ou franchissement sous surveillance ; les critères de perception viennent de SYS-13.
3. **Isoler.** Couper le relais accessible ou attendre le passage du garde. Un témoin peut encore appeler à voix ; retirer la radio ne rend pas la lisière sourde.
4. **Agir.** Récupérer l'objectif de chasse. Si le garde confirme une intrusion, il avertit ses voisins et essaie la radio. « Contact à la lisière. Je n'ai pas son visage. »
5. **Se retirer.** Rompre la vue, choisir une sortie connue et éviter les groupes partis de la réserve. Le même terrain, les blessés et les dégâts subsistent.
6. **Constater.** Rapport séparant objectif, témoins et messages reçus. Échec : objectif laissé ; retrait : piste conservée ; transmission déjà reçue : vigilance distante maintenue, sans identification automatique du clan.

### B. La galerie muette — SYS17-NET-02

1. **Préparer.** Un équipement égaré doit être récupéré dans une galerie originale ; repérer caméra, console et passage latéral, avec droits de récupération établis par la mission.
2. **Traverser.** Déjouer le champ de caméra sans lui attribuer une vision derrière les parois. Une trace de chaleur se limite au capteur et à son profil déclaré.
3. **Couper.** Sectionner une liaison accessible ou détourner un observateur. Si la console a déjà reçu l'image, la coupure ne l'efface pas.
4. **Suivre le message.** La radio du secteur est indisponible ; un garde dépêche le messager réellement présent. « Porte le relevé. Pas de réponse sur la ligne. »
5. **Récupérer et sortir.** Le joueur peut retarder le trajet par un obstacle compatible ou gagner sa propre sortie. Le messager ne livre rien avant son arrivée ; aucun ordre de mise à mort n'est imposé.
6. **Après-coup.** Réserve engagée seulement si le rapport arrive et qu'un groupe reste disponible. Échec : objet non récupéré ; retrait : scène conservée ; messager blessé : rapport retardé, sans substitution d'un second acteur gratuit.

### C. Les veilleurs du ravin — SYS17-NET-03

1. **Lire l'accord.** Un passage autorisé traverse une halte d'un clan original. Le droit de passage ne donne pas une chasse libre sur sa réserve.
2. **Choisir la voie.** Une rupture de terrain sépare deux sentinelles. Les gestes nécessitent une vue réelle ; une voix peut se perdre dans le torrent.
3. **Poursuivre la piste.** Une cible de la mission franchit le secteur réservé. Le joueur peut renoncer, attendre une autorisation ou poursuivre avec les conséquences annoncées.
4. **Faire circuler les faits.** Un coureur porte l'observation au responsable. « Il a franchi la borne. Je n'ai vu aucune prise. » La description reste limitée à l'acte observé.
5. **Sortir ou rencontrer.** Rejoindre le passage de retour ou rencontrer une garde disponible ; aucune apparition d'Enforcer n'est déduite d'un soupçon.
6. **Régler la suite.** SYS-06 peut recevoir le signalement. Retrait avant la borne : aucune violation inventée ; échec de chasse : pas de trophée ; poursuite observée : accès local discuté selon accord, sans culpabilité automatique du clan entier.

### D. Le poste qui se souvient — SYS17-NET-04

1. **Repérer.** Une archive locale enregistre la zone d'une chasse pendant une liaison extérieure coupée. Le joueur peut constater la panne, sans savoir gratuitement tout ce qui a été filmé.
2. **Agir.** Accomplir l'objectif sans effacer le monde : corps, outils et traces gardent leurs positions ; une caméra hors champ ne devient pas témoin.
3. **Choisir.** Récupérer une pièce autorisée, neutraliser le capteur ou privilégier la sortie. Neutraliser maintenant ne supprime pas l'enregistrement antérieur.
4. **Extraire.** Quitter par le trajet réel. Aucun bonus « non identifié » définitif n'est promis tant que les données reçues ne le permettent pas.
5. **Résoudre le différé.** Une activité de campagne explicitement reliée peut permettre la réparation du relais par son propriétaire. « Archive reçue. La séquence s'arrête au pilier. » Sans raccord temporel, cette étape reste en attente.
6. **Revenir.** Le site mobilise uniquement ses moyens restants et montre les précautions découvrables. Échec : objectif intact ; retrait : incident archivé ; identité non établie : sécurité accrue contre une intrusion inconnue, sans mandat contre le joueur.

## 9. Continuité du monde et sauvegardes

Furtivité, combat et repli partagent l'instance de terrain, les acteurs, les projectiles/dangers pertinents, les portes et les objectifs. Un changement d'état de sécurité ne redémarre ni adversaires ni récompenses. Cette exigence R2 s'applique aux futures scènes produites ; les fins d'exercice V115 restent inchangées jusqu'à une évolution explicitement activée.

À conserver dans le propriétaire approprié : identité de run/site, version du graphe, origine des observations, contenus reçus, émissions en cours, accusés, états de liens, réservations de groupes, itinéraires connus, postes visités, vigilance et résolution différée. Les modèles proposés complètent les snapshots existants ; ils ne les remplacent pas par une sauvegarde indépendante.

Pause, changement de focus et chargement suspendent les délais locaux selon le contrat de scène. Une émission reprise garde le temps déjà effectué. Les tours stratégiques et jalons de campagne restent distincts : aucun tour converti arbitrairement en secondes radio ou en années de vie d'un héros. Une mission suspendue n'envoie pas de nouvelles patrouilles parce qu'un jour réel s'est écoulé.

Si l'écriture de la réception échoue, l'ancien état durable reste la référence ; aucun message de succès. Si le reçu destinataire existe mais l'accusé source manque, la reprise confirme ce reçu et ne redéploie personne. Une réservation de groupe reste indisponible à la source jusqu'au dénouement vérifié, même lorsque son modèle n'est pas affiché dans la scène.

Migration : un checkpoint ancien sans réseau garde ses règles historiques ; aucune surveillance passée n'est inventée. Une version future inconnue ou une identité de site incompatible refuse le raccord sans écraser l'archive. Les anciens reçus V112 gardent leur provenance et leurs limites ; ils ne deviennent pas rétroactivement des messages envoyés à des nœuds qui n'existaient pas.

## 10. Présentation, animation et audio

Le biomask montre ce que le chasseur a réellement compris : regard tourné, appel entendu, voyant de réception visible, chemin d'un messager observé, avertissement d'une sortie surveillée. Un diagnostic de développeur peut afficher le graphe complet ; l'interface de jeu ne révèle pas ce graphe sans reconnaissance.

Commandes abstraites proposées : écouter, observer, examiner la liaison, interrompre, présenter un accord, choisir une sortie et confirmer un retrait. Elles se raccordent aux réglages réels clavier/manette/tactile. Aucun raccourci n'est présenté comme déjà disponible. Un maintien interrompu garde l'état réel du câble ; fermer une fiche ne réussit pas un sabotage.

À produire : posture d'écoute, regard vers zone estimée, avertissement local, manipulation d'émetteur générique original, arrivée/remise du messager, formation de recherche et retour au poste. Les corps Yautja suivent les gabarits et l'animation modulaire de leur chantier. Aucun jeu de frames de camouflage concurrent.

Props modulaires : capteur, support, câble, console et source d'alimentation séparés, avec états intact/coupé/indisponible ; silhouettes originales clairement distinguées des références officielles. VFX sobres de transmission et de panne ; SFX de voix étouffée, bruit de relais, réception et appel manqué. Chaque signal utile possède une indication visuelle et un sous-titre adapté, sans afficher l'identité secrète de l'émetteur. Aucun asset, frame, pivot ou son n'est livré par ce document.

## 11. Douze tâches de production

Toutes sont **À IMPLÉMENTER**. Les dépendances désignent des contrats à vérifier, pas des raccords déjà opérationnels.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS17-R2-01 | P0 | Cartographier producteurs, cellules et propriétaires de scène/temps | Sources de l'audit, SYS-13 | Chaque observation possède sa source ; aucune coordonnée cachée substituée. |
| SYS17-R2-02 | P0 | Messages figés, provenance et identité distincte du contact | SYS17-R2-01 | Relais ne rajeunit ni ne précise une observation ancienne. |
| SYS17-R2-03 | P0 | Réceptions, accusés et coupures avant/après envoi | SYS17-R2-02 | Contenu et reçu locaux atomiques ; destruction tardive n'efface pas une réception. |
| SYS17-R2-04 | P0 | États de cellule et recherche distribuée | SYS17-R2-02, SYS17-R2-03, navigation réelle | Secteurs accessibles et comptes rendus requis ; pas de poursuite omnisciente. |
| SYS17-R2-05 | P0 | Déduplication, limites de sauts et saturation | SYS17-R2-03 | Boucle de relais ne crée ni nouvelles preuves ni renforts supplémentaires. |
| SYS17-R2-06 | P0 | Réservations et arrivée des renforts finis | SYS17-R2-04, SYS-05, propriétaire des acteurs | Groupes indisponibles ailleurs ; aucune arrivée sans parcours confirmé. |
| SYS17-R2-07 | P1 | Adaptateur de découverte V112 et rondes manquées | SYS17-R2-02, SYS17-R2-04, SYS-13 | Un corps génère une origine unique ; absence de ronde n'identifie aucun tueur. |
| SYS17-R2-08 | P1 | Quatre graphes locaux et leurs canaux | SYS17-R2-03, SYS17-R2-05, SYS17-R2-06 | Toutes les liaisons ont conditions/échec ; messager remet après arrivée réelle. |
| SYS17-R2-09 | P1 | Quatre opérations et continuité furtif/combat/repli | SYS17-R2-04, SYS17-R2-07, SYS17-R2-08 | Objectifs, acteurs et dégâts identiques lors des transitions ; exercice historique préservé. |
| SYS17-R2-10 | P0 | Sauvegarde, reprise et compatibilité des graphes | SYS17-R2-02, SYS17-R2-03, SYS17-R2-06 | Double reprise ne rejoue ni réception ni déploiement ; ancienne archive non réinterprétée. |
| SYS17-R2-11 | P1 | Vigilance de site, différé et signalement limité | SYS17-R2-07, SYS17-R2-10, SYS-03/05/06 | Pas de temps hors ligne, de stock gratuit ou de condamnation automatique. |
| SYS17-R2-12 | P2 | Art, audio, commandes et recettes de terrain | SYS17-R2-08 à SYS17-R2-11, chantier animation existant | Clavier/manette/tactile et son coupé qualifiés ; preuves artistiques séparées. |

## 12. Recette et statut

[SYS17-SCENARIOS-R2-20261208.json](SYS17-SCENARIOS-R2-20261208.json) contient exactement **12 recettes déclaratives, non exécutées**. Elles couvrent coordonnées figées, canaux, coupures, accusés, cascades, faux signaux, rondes, découverte différée, réserve finie, transitions et reprises.

Les configurations JSON ne sont pas chargées par le moteur. Leur validation structurelle ne prouve pas une transmission en jeu, un cheminement, une capture navigateur, une performance ou une fidélité 1:1. L'acceptation future exige les quatre parcours réellement joués avec succès, retrait et interruption, sur un commit identifié, sans effacer les limites des modules historiques.


## Continuation native du 10 décembre 2026 — premier saut radio

Les lignes SYS17-R2-01, 02, 03, 05 et 10 du suivi cumulatif sont **partiellement implémentées** par [ce lot natif](../../hunt-contact-radio-sys17-v1-20261210.md). Les exigences et acceptations ci-dessus restent inchangées. La source publiée est `46db4615390d97f63d8e542d63cd950cbb0260ea`, composée avec la forge dans I0 `c11d3392e3ff4145c551ea18b38cd6a8dfa088f4`.

Le producteur et la réception utilisent les vrais acteurs de HuntCanvas, leur équipement et leur faction. Une observation est figée; seul un nouveau contact direct autorise un paquet, la réception ne rajeunit pas sa date et la voix locale garde ses conditions d’audibilité. La réception et l’ACK sont distincts; les deux codecs de reprise vérifient le registre. Le registre est borné à 64 paquets et ne constitue pas le réseau complet de relais.

Les quinze cas de module, quatre cas du vrai consommateur et trois scénarios du composant monté sont publiés; leur CI dédiée est encore en attente à cette publication. Leurs reçus devront garder la tête réellement exécutée. Aucun succès global n’est déduit de la seule présence du code.

AUD07, recherche distribuée, réserve finie, graphes et messagers physiques, radios destructibles et rencontre complète à deux postes restent ouverts. Les anciennes tables R2, les exigences et les reçus historiques ne sont pas réécrits.
