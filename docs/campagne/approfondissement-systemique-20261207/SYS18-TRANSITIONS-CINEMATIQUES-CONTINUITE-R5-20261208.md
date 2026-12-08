# SYS-18 R5 — Transitions, cinématiques et continuité des scènes

**8 décembre 2026 — conception originale ; aucun raccord moteur, asset ou scénario de recette exécuté par ce lot.** Cette passe approfondit la [fiche SYS-18](18-transitions-cinematiques-et-continuite.md). Parent documentaire : **a4abe6f8e983165910d9eb31dac3daa72a7742df** ; base de code inspectée : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La [bible](../BIBLE_DE_CAMPAGNE.md), L-01 à L-10, les contrats R1–R4 et leurs propriétaires conservent leur autorité.

L’objectif est un passage compréhensible entre deux situations jouables : savoir qui traverse, ce qui reste derrière, quand l’engagement devient durable et où reprendre une interruption. Une caméra ne transporte personne. Une scène chargée ne prouve ni arrivée, ni soin, ni récompense. Les quatre protocoles proposés utilisent les contrats existants et décrivent les raccords encore nécessaires, sans créer un moteur général de sauvegarde.

## 1. Audit : ce que les sources assurent réellement

Les liens suivants désignent les sources du dépôt au parent indiqué. Une fonction pure fournit un contrat ; son appelant décide quand une écriture et un changement d’écran deviennent effectifs. Les deux niveaux doivent donc être examinés ensemble.

| Source et symbole | Contrat observé | Limite pour SYS-18 |
| --- | --- | --- |
| [planetArrival](../../../app/game/systems/planetArrival.ts), `requestPlanetArrivalHandoff`, `resumePlanetArrival`, `advancePlanetArrival` | Le montage distingue préparation, lecture, pause, remise en attente, fin et erreur récupérable. Lecture naturelle et passage demandé rejoignent la remise. Une reprise revient au début du plan courant, en pause. | Les 62 secondes du montage sont une durée de présentation ; elles ne certifient pas un voyage galactique ou un déplacement manuel. |
| [planetArrivalRun](../../../app/game/systems/planetArrivalRun.ts), `inspectPlanetArrivalRun` | La configuration initiale est figée avec propriétaire, run, difficulté, équipement, inventaire et apparence ; le plan d’insertion doit correspondre. | Recharger les préférences courantes ne permet pas de substituer un équipement ou une autre coque au départ accepté. |
| [GameClient](../../../app/game/GameClient.tsx), `finishPlanetArrival`, `mountArrivalHunt` | La campagne doit confirmer la fin d’arrivée avant de monter la chasse. Cette arrivée avec configuration figée reste le point récupérable jusqu’au premier véritable snapshot du Canvas. | Ne pas ajouter un second départ entre ces deux points, ni annoncer un snapshot déjà écrit avant confirmation. |
| [HuntCanvas](../../../app/game/HuntCanvas.tsx), `persistencePayloadFor`, `restoreCheckpoint` | Le Canvas possède le monde et son snapshot concret. Il distingue reprise et nouvel essai ; contrôle terrain personnalisé, insertion, rites et autres états restaurés. | Un snapshot incompatible ne justifie pas une nouvelle scène fraîche présentée comme la même rencontre. |
| [activeHuntSave](../../../app/game/systems/activeHuntSave.ts), `writeActiveHuntSave`, `claimActiveHuntSave` | Enveloppe bornée, propriétaire, run et séquence ; protection des formats inconnus et relecture après écriture. Une reprise revendique une nouvelle identité d’écrivain sans effacer d’abord le snapshot. | La comparaison puis écriture n’est pas une transaction atomique entre onglets. L’appelant doit revérifier avant règlement. |
| [GameClient](../../../app/game/GameClient.tsx), `persistActiveHunt`, `checkHuntSessionForSettlement` | L’appelant conserve la tentative d’écriture, réconcilie et refuse qu’une ancienne session règle la suivante. Récompenses de campagne avant retrait du sidecar. | Le callback courant du Canvas est `void` ; le gel systématique sur refus d’écriture n’est pas une garantie générale de ce montage. |
| [huntInsertion](../../../app/game/systems/huntInsertion.ts), `beginHuntCompanionBoarding`, `huntInsertionOutcome` ; [planetInsertion](../../../app/game/systems/planetInsertion.ts), `settleExpeditionOutcome` | Présence réelle à l’extraction, états d’embarquement et bilan des membres ; conséquences réglées avec le résultat de mission. | Une case réservée ou une silhouette ne transforme pas un membre resté dehors en membre extrait. |
| [homeworldTransitionsV110](../../../app/game/systems/homeworldTransitionsV110.ts), `stepHomeworldTransitV110`, `homeworldInteriorExitV110` | Admission du corps entier avec charges actuelles ; palier refusé renvoie au départ enregistré. Une sortie intérieure exige son approche extérieure exacte. | Pas de déplacement silencieux de caisse, de passage à travers un mur ou de récompense dans ce module. |
| [HomeworldHub](../../../app/game/HomeworldHub.tsx), `exitInterior`, `recordLocationV77` ; [reprise V111](../../../app/game/systems/homeworldArrivalRecoveryV111.ts), `planHomeworldArrivalRecoveryV111` | Le caller recontrôle le propriétaire avant une arrivée différée, garde l'intérieur si le seuil est bloqué et peut proposer une restauration bornée d'un point extérieur déjà enregistré. | Cette restauration explicite conserve ses documents et attend sa confirmation ; elle ne qualifie pas une traversée de la porte bloquée. |
| [homeworldCheckpointV77](../../../app/game/systems/homeworldCheckpointV77.ts), `inspectHomeworldCheckpointV77` | Niveau, révision de disposition, point extérieur, intérieur éventuel et coordonnées locales distincts. | La validité de forme doit être suivie de l’admission spatiale ; elle ne prouve pas seule un sol praticable. |
| [campaignWorldResumeV70](../../../app/game/systems/campaignWorldResumeV70.ts), `campaignWorldResumeV70` | Un ancien voyage terminal ne remplace pas un chapitre actif de jeunesse ou de campagne. | La dernière destination affichée n’est pas automatiquement la scène à réhydrater. |
| [playerAnchorage](../../../app/game/systems/playerAnchorage.ts), `actAtPlayerAnchorage` | Automate de postes dock, forge, gallery, kennel, avec essais puis mise en service. | Cette progression discrète ne constitue pas un parcours physique validé entre quatre pièces. |
| [spaceTravelBoardingV1](../../../app/game/systems/spaceTravelBoardingV1.ts), `pendingSpaceTravelContactV1`, `spaceTravelAdvanceBlockedV1` | Contact dérivé du propriétaire, voyage et route ; avance retenue quand l’événement reste à résoudre. | Ce module n’est ni une sauvegarde universelle de navire ni un manifeste complet de personnes et de fret. |

### Avancées parallèles prises en compte

La **PR #270**, observée à **1b3e33bdbf5eb41005ea03489dae8cef4325253b**, possède déjà la continuité native V14 `hunt → decision → return`. Son [rapport primaire](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1b3e33bdbf5eb41005ea03489dae8cef4325253b/docs/ship-boarding-v14-validation-20261208.md) décrit le snapshot initial à temps zéro, la configuration engagée figée, le gel des corps sur refus du writer, la décision durable avant retour, la demande conservée pendant le chargement différé et le règlement de perte terminale avant débrief. SYS-18 ne recrée pas ce travail. La branche reste non fusionnée ; ses preuves isolées ne certifient pas une campagne complète dans `GameClient`.

La **PR #278**, à **a094faba08196d32e43c84cd92fbf63af888926f**, distingue déjà accueil durable E et visite F2 avec retour payé. Son [rapport F2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a094faba08196d32e43c84cd92fbf63af888926f/docs/campagne/approfondissement-systemique-20261207/SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) impose des débarquements explicites, la même coque source laissée au SOS, le même cotre et les spécialistes réservés jusqu’à clôture. E et F2 sont exclusifs, y compris au replay, à l’import et aux écritures. F2 reprend une **salle**, pas les coordonnées de marche ; il autorise une consultation, sans soin, fret, réparation ou remorquage. Cette branche non fusionnée ne doit pas être décrite comme une continuité manquante.

## 2. Propriétaires : une transition ne reprend pas tout le jeu

| Domaine | Autorité à conserver | Conséquence pour un raccord |
| --- | --- | --- |
| Campagne et monde durable | Sauvegarde native et registres de mission, région, voyage ou opération | Une destination ne remplace pas les droits, événements et engagements déjà enregistrés. |
| Acteur et corps jouable | Runtime de scène, puis snapshot et règlement prévus par son propriétaire | Blessure, état vital, position autorisée et charges consommées suivent le même acteur. |
| Configuration engagée | Configuration du run validée au départ | Un chargement tardif ne relit pas un nouvel inventaire pour fabriquer un chasseur mieux équipé. |
| Présentation et entrées | Hôte de scène, préférences accessibles, caméra et audio | Une préférence de mouvement réduit peut changer ; elle ne modifie pas les effets matériels du passage. |
| Groupe et cargaison | Registre de présence, preuve de franchissement et reçus du domaine | Une réservation ne vaut ni recrutement, ni présence, ni livraison. |
| Temps | Horloge native explicitement désignée par l’action | Animation, simulation tactique, journal de voyage et ellipse narrative restent distincts. |

Le contrat proposé mémorise une référence au propriétaire et à son opération, la phase confirmée, les identités transportées, la configuration acceptée et les deux ancres. Il référence les preuves existantes au lieu de recopier leurs soldes. Une autorité ne se transfère qu’après admission de destination et confirmation durable selon le domaine. Un rendu intermédiaire peut montrer le trajet, mais il ne possède ni un second acteur actif ni un inventaire exploitable.

L’interface doit rendre les différences visibles : « passage en préparation », « embarqué », « arrivée en attente de confirmation », « présent à destination ». Un membre absent garde son emplacement et son problème. Une personne en soin reste occupée jusqu’à interruption sûre ou relève effective ; ouvrir une autre scène ne libère ni le soignant ni la place du patient.

## 3. Avant, pendant et après le point irréversible

Chaque raccord expose sa frontière réelle : confirmation de départ, franchissement joué, engagement d’une ressource ou règlement d’un résultat. L’ordre ne peut pas être universellement réduit à « jouer une vidéo puis sauvegarder ». L’arrivée planétaire conserve d’abord sa configuration et son état ; V14 exige son premier snapshot accepté avant simulation ; un transfert matériel R1 réserve la source, atteste le passage puis écrit ensemble effet et reçu de destination.

Avant la frontière, annuler conserve la source selon son contrat et n’accorde aucune arrivée. Après un effet durable, annuler la présentation ne rembourse pas l’effet. Si l’accusé manque après réception, la source reste indisponible jusqu’à réconciliation : ce n’est plus un échec autorisant restitution. Un retour exige sa propre traversée ; afficher la caméra du départ ne constitue pas ce retour.

Le writer peut refuser, écrire puis échouer à relire, ou constater une autre session. Ces situations réclament une lecture de l’autorité actuelle. Le nouvel essai réutilise la même opération et les mêmes preuves ; il ne débite pas une seconde charge et ne remet pas les ennemis à neuf. Si un résultat terminal existe déjà, on réconcilie ce résultat. S’il n’a jamais été confirmé, on le présente comme en attente.

Le gel prévu par R5 concerne le raccord nouvellement intégré et doit être attesté chez son appelant. Il ne faut pas attribuer rétroactivement cette propriété à tous les writers existants. Sur le Canvas général inspecté, l’émission n’obtient pas un résultat structuré de persistance ; c’est une dette précise à traiter, avec conservation du dernier snapshot et sans réinitialisation de la rencontre.

## 4. Chargement différé, réponse obsolète et ressources absentes

Une demande asynchrone appartient au propriétaire, au run ou voyage, à la phase et à la révision de contenu qui l’ont déclenchée. À sa résolution, l’hôte recontrôle ces valeurs et l’existence de la scène. Une réponse de A arrivant après l’ouverture de B ne monte rien dans B, n’applique aucun résultat et ne déplace aucun acteur. Une demande de retour conservée attend un contrôleur prêt, puis est consommée une fois ; le rapport V14 décrit déjà ce cas pour son propre hôte.

`HuntCanvas` utilise `alive` après le chargement groupé et remet accumulateur et temps de frame à zéro ; cela protège ce montage contre une résolution après démontage. Ce contrôle ne remplace pas à lui seul la revalidation d’une commande de campagne. R5 propose de rendre explicites les deux obligations dans chaque raccord plutôt que d’ajouter une autorité centrale concurrente.

Les ressources sont classées par effet. Un décor de remplacement lisible ou un SFX absent peut autoriser une présentation dégradée annoncée. Une collision, un repère de débarquement ou une géométrie nécessaire indisponible empêche l’engagement correspondant. Un sprite manquant ne change ni l’identité ni les dimensions physiques de l’acteur. Le secours visuel ne fabrique pas une porte ou une nouvelle rampe.

Après une mise à jour incompatible, conserver l’archive et offrir l’issue native supportée ; un raccord sans migration définie reste bloqué avec explication. Une ancienne archive compatible peut utiliser sa migration documentée. Le texte « repris » doit correspondre à ce qui a réellement été restauré, avec la bonne granularité de coordonnées ou de salle.

## 5. Cinématique, consentement et action physique

Le bouton « passer la présentation » retire les plans facultatifs. Il n’accepte pas un départ temporel, ne choisit pas qui abandonner, ne termine pas un soin et ne franchit pas un sas fermé. Le consentement nomme le plan courant, ses participants et conséquences connues. Une modification matérielle avant engagement rend ce plan à examiner de nouveau ; un effet déjà durable ne réclame pas un nouveau consentement pour être réconcilié.

Le montage planétaire existant permet un handoff après lecture ou passage demandé. Sa configuration a déjà été engagée par le lancement : R5 ne transforme pas cette arrivée en manœuvre manuelle absente du code. Pour une nouvelle sortie jouable, les actes indispensables restent joués : rejoindre le seuil, embarquer, fermer une liaison dangereuse ou rejoindre le retour. Le montage peut entourer ces actes sans les accomplir à leur place.

Un résultat terminal doit être réglé par le domaine avant sa présentation de débrief. Revoir une mort, une remise de trophée ou une entrée au clan ne répète pas la mutation. Les variantes visuelles lisent dégâts, blessure, absence et type d’arrivée déjà confirmés. Elles ne montrent pas un membre sauvé si son état dit qu’il est resté derrière.

## 6. Pause, focus et horloges

Le Canvas inspecté intercepte perte de focus, `pagehide`, visibilité cachée et déconnexion de manette ; il vide les entrées tenues, impose un retour neutre de manette et met en pause. Son briefing gèle simulation, dégâts et horloges. L’overlay externe conserve le Canvas monté et vide l’accumulateur. Une reprise ne doit donc pas transformer le temps d’attente en rafale, chute ou déplacement différé.

Une horloge de présentation mesure le plan ; l’horloge tactique mesure les pas de simulation acceptés ; le voyage progresse selon ses commandes natives ; l’âge narratif ne change que par ses événements autorisés. La fermeture d’un onglet ne vaut aucune de ces actions. Les ellipses et préavis demeurent ceux de [SYS-16 R4](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md), sans conversion automatique des secondes de vidéo en années.

Chaque recette doit tester pause avant le seuil, pendant le chargement et après réception. Les voix et sous-titres reprennent au repère de présentation autorisé ; le même dialogue ne relance pas sa mutation. Les commandes de dialogue possèdent leur focus : Entrée ou E ayant fermé un panneau ne doit pas immédiatement déclencher l’action physique suivante.

## 7. Ancres, corps, charges et instances

Un identifiant d’ancre comprend son domaine : scène, instance, niveau ou salle, révision de disposition et point d’approche. Les coordonnées cinématiques d’[arrivalSpatial](../../../app/game/systems/planetArrivalSpatial.ts), notamment `ARRIVAL_STAGE`, décrivent une composition ; elles ne deviennent pas des coordonnées mondiales après changement de caméra. Une cible HUD de 44 pixels ne donne aucune largeur praticable au sas.

Le raccord décrit largeur, hauteur, appui, dégagement, pente et volume balayé du corps et de sa charge. Ces mesures restent à produire pour chaque nouveau passage. Le [guide Level Design épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) impose des parcours dimensionnés puis éprouvés : un graphe connecté n’atteste pas une traversée praticable, encore moins avec une civière ou une monture.

V110 vérifie l’encombrement courant. Une arrivée régionale essaie seulement trois approches écrites à 70, 100 et 140 unités du point public ; si elles sont occupées, l’hôte conserve son checkpoint sûr. Une charge au niveau zéro ne bloque pas une autre altitude ayant les mêmes XY. Une sortie intérieure garde son ancre exacte et le joueur à l’intérieur si celle-ci est obstruée.

Le caller propose aussi, lorsque ses conditions sont réunies, la récupération V111 d'un ancien point extérieur proche enregistré par une opération de cargo interrompue sans charge portée. Cette opération revalide le corps entier, conserve les anciens documents et confirme son checkpoint avec son reçu. Elle annonce une restauration, jamais une marche à travers la porte ; R5 préserve cette issue native au lieu d'inventer une ancre de secours.

Le groupe se traite par individus : présent, en franchissement, arrivé, laissé sur place selon preuve. L’aide native d’un compagnon peut déjà le remettre actif ; ne pas la redéfinir comme une simple stabilisation. La sortie d’un corps, d’un trophée ou d’une cargaison ne les répare pas. Une monture exige son propre contrat : `mountV1` n’est pas sérialisé par la chasse inspectée, et un retour local au poste n’atteste pas une position persistante de campagne. R5 ne promet pas aujourd’hui une reprise montée.

Pour les régions, [R5A](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md) réutilise le seed d’un terrain inachevé, sous générateur compatible. Cela ne conserve pas les blessures de l’Alpha régional et ne crée pas une migration entre régions. [huntPreyContinuityV1](../../../app/game/systems/huntPreyContinuityV1.ts) applique des politiques ciblées à des proies connues ; ces politiques ne s’étendent pas à tous les boss par changement d’écran.

## 8. Frontières Pit, Warp et guerre de clans

[pitSave](../../../app/game/systems/pitSave.ts), notamment `pitSaveStorageKey`, possède son domaine et sa fenêtre bornée d’identifiants de résultats. Un combattant présenté dans Pit n’est pas un compagnon vivant recruté dans la campagne. Revenir au menu ne copie ni sa santé ni son équipement dans le chasseur.

[warpEpochsV165](../../../app/game/systems/warpEpochsV165.ts) possède départ, branche visitée et retour réservé. Une arrivée dans une époque ne règle pas automatiquement l’âge courant. [clanWarSessionV85](../../../app/game/systems/clanWarSessionV85.ts) garde ses contextes et écritures de session ; une composition d’exercice ne fournit pas un équipage réel. Les adaptateurs éventuels doivent nommer les seuls effets autorisés et leur reçu natif.

Le protocole de retour proposé restaure le propriétaire de scène connu, puis vérifie la priorité de reprise de campagne. Aucun solde, acteur ou résultat secondaire n’est importé par analogie. Les modes peuvent garder leurs images de transition propres tout en partageant des exigences de lisibilité, de focus et de gestion d’erreur.

## 9. Quatre parcours originaux en six phases

Ces parcours sont des créations de conception, sans statut canonique ni preuve d’exécution. Le [catalogue](SYS18-PROTOCOLES-R5-20261208.json) expose leurs états et reprises ; leur cohérence logique ne remplace pas le blockout et les recettes physiques.

### A — Le largage sous ciel blanc

1. **Préparer.** Le départ accepté fige chasseur, coque, insertion et équipement ; le ciel blanc signale une visibilité réduite, sans changer le terrain.
2. **Admettre.** Vérifier ressources nécessaires, point d’arrivée et identité du run avant montage ; une archive active incompatible conserve la source.
3. **Présenter.** Jouer ou passer les plans facultatifs, avec sous-titres et mouvement réduit ; aucune ressource supplémentaire n’est débitée par le bouton.
4. **Transmettre.** Confirmer le handoff natif ; une réponse retardée d’un autre départ est rejetée. Le premier snapshot réel prend ensuite le relais.
5. **Reprendre.** Un refus garde le même départ et la phase récupérable ; recharger ne fournit pas un nouvel inventaire.
6. **Restituer le contrôle.** Attendre entrées neutres, expliquer la visibilité, puis laisser le joueur agir depuis l’ancre admise.

### B — La caisse devant le palier

1. **Observer.** Un groupe rejoint une circulation verticale ; une charge est visible au niveau d’arrivée, avec ses dimensions et son propriétaire.
2. **Préparer.** Réserver seulement les places réellement utilisables ; un patient ne quitte pas sa place de soin sur un clic de caméra.
3. **Traverser.** Jouer l’approche et le transport avec trajectoire continue ; une charge mobile peut modifier l’admission pendant le trajet.
4. **Admettre.** Relire le palier : s’il est occupé, appliquer le retour natif au départ ; aucun corps ne traverse la caisse.
5. **Résoudre.** Déplacer physiquement l’obstacle par une action autorisée ou choisir un autre passage existant ; ne pas improviser un socket.
6. **Confirmer.** Une nouvelle tentative réussie constate chaque arrivée et son état ; l’animation de porte ne guérit personne.

### C — Le dernier retour de la triade

1. **Lire la situation.** Le chasseur possède un trophée, un allié blessé atteint l’extraction et un autre reste hors de portée.
2. **Décider.** Afficher les présences et conséquences ; différer conserve la situation tactique selon sa pause native, sans nouvel allié.
3. **Rassembler.** Jouer l’aide, le déplacement et l’embarquement nécessaires ; aucune cinématique ne complète la liste des extraits.
4. **Régler.** Produire un bilan cohérent, puis faire accepter le règlement natif et ses reçus avant retrait de la reprise.
5. **Réconcilier.** Une panne d’écriture conserve la même tentative et le même bilan ; une session remplacée perd le droit de régler.
6. **Présenter le retour.** Montrer uniquement les arrivants confirmés ; garder blessure, absence et cargaison réellement remise dans la suite permanente.

### D — La même entrée après l’écho

1. **Situer.** Le joueur quitte une activité secondaire pour reprendre une campagne dont une chasse régionale reste inachevée.
2. **Clore le domaine.** Confirmer seulement les résultats autorisés du mode ; une victoire Pit ne recrute pas sa silhouette.
3. **Choisir la reprise.** Relire la priorité native : un chapitre actif prévaut sur une ancienne destination terminale.
4. **Reconstituer.** Pour la région admissible, reprendre le seed selon R5A et contrôler la version de terrain ; ne pas annoncer une proie globalement persistante.
5. **Traiter l’écart.** En cas de contenu incompatible, conserver l’archive et la voie de récupération supportée ; aucun nouveau monde n’est substitué sous le même nom.
6. **Rendre la scène.** Reprendre au seuil ou repère réellement garanti, garder les états du mode séparés, puis rendre les entrées neutres.

## 10. Art, VFX, SFX et espaces à produire

| Lot | Production attendue | Critère utile |
| --- | --- | --- |
| Largage | Plans adaptés aux arrivées réellement supportées, masques de brouillard, sous-titres et variantes de caméra | Le repère d’arrivée reste lisible ; le brouillard ne cache pas un obstacle nécessaire. |
| Seuils et circulation | Gabarits corps, patient, caisse, monture et portes ; volumes balayés et appuis | Mesures du monde documentées, parcours aller et refus retour joués dans un blockout. |
| Groupe | Animations blessure, attente, embarquement et absence ; poses de charge cohérentes | Aucun passager supplémentaire, membre guéri ou objet dédoublé au changement de plan. |
| Liaison sonore | Boucles de trajet, pression, impacts et voix avec points de reprise | Une reprise ne superpose pas deux boucles ; couper une voix ne coupe pas sa preuve durable. |
| Accessibilité | Mouvement réduit, contraste, alternative sonore et focus visible | Les actes obligatoires restent compréhensibles sans animation longue ni information seulement colorée. |

Ces éléments sont à produire ou à qualifier pour les nouveaux parcours. Les assets natifs existants restent réutilisables après vérification ; ce chapitre ne revendique aucune nouvelle planche finale, collision validée, performance ou conformité de petit écran.

## 11. Douze tâches d’intégration

Les dépendances sont locales et acycliques. Les priorités concernent l’ordre d’intégration d’un futur lot, sans prétendre que le code documentaire réalise ces tâches.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS18-R5-01 | P0 | Fixer les propriétaires, opérations et ancres de chaque raccord. | Aucune | Chaque effet possède un unique propriétaire et une référence native vérifiable. |
| SYS18-R5-02 | P0 | Documenter les points d’engagement et de reprise des quatre protocoles. | SYS18-R5-01 | Annulation préalable et réconciliation après effet sont distinguées. |
| SYS18-R5-03 | P0 | Raccorder le retour de persistance à l’hôte qui doit retenir le passage. | SYS18-R5-02 | Refus du writer conserve corps, ressources et opération sans annonce durable. |
| SYS18-R5-04 | P0 | Revalider commandes asynchrones et requêtes de contrôleur différé. | SYS18-R5-01, SYS18-R5-03 | Réponse périmée sans effet ; demande courante consommée une fois. |
| SYS18-R5-05 | P0 | Séparer passage de présentation, consentement et actes physiques. | SYS18-R5-02 | Lecture et skip donnent les mêmes effets autorisés, sans franchissement gratuit. |
| SYS18-R5-06 | P0 | Produire et éprouver les gabarits des ancres et passages nouveaux. | SYS18-R5-01 | Corps entier, niveau et charge contrôlés ; aucun socket improvisé. |
| SYS18-R5-07 | P0 | Raccorder les preuves individuelles de groupe et de cargaison. | SYS18-R5-03, SYS18-R5-06 | Bilan et destination correspondent aux seuls franchissements confirmés. |
| SYS18-R5-08 | P1 | Qualifier pause, horloges, focus et retour neutre des entrées. | SYS18-R5-04, SYS18-R5-05 | Aucun rattrapage temporel ni action tenue à la reprise. |
| SYS18-R5-09 | P0 | Préserver séparation des instances, modes et formats futurs. | SYS18-R5-01, SYS18-R5-03 | Retour sans import implicite de résultat, acteur ou terrain incompatible. |
| SYS18-R5-10 | P1 | Produire les variantes visuelles et sonores des quatre parcours. | SYS18-R5-05, SYS18-R5-06, SYS18-R5-08 | État blessé/absent/chargé lisible et variante accessible disponible. |
| SYS18-R5-11 | P0 | Exécuter les douze recettes sur une révision intégrée identifiée. | SYS18-R5-07, SYS18-R5-08, SYS18-R5-09, SYS18-R5-10 | Preuves d’échecs writer, reprise, géométrie et isolation liées aux sources exécutées. |
| SYS18-R5-12 | P1 | Consolider les preuves et limites par parcours. | SYS18-R5-11 | Distinguer inspection, tests de contrats, navigateur, matériel et art ; aucun succès extrapolé. |

## 12. Recette et statut de cette livraison

Les [douze scénarios QA](SYS18-SCENARIOS-R5-20261208.json) portent tous le statut `not-executed`. Ils demandent notamment refus d’écriture, reprise après effet, commande obsolète, asset manquant, focus, palier occupé, groupe incomplet, instance incompatible et retour de mode. Le catalogue est `design-only-not-implemented` : ses graphes décrivent une cible, pas une API ajoutée.

Les contrôles documentaires attendus couvrent JSON, identifiants, références de symboles, destinations d’états, accessibilité des terminaux, douze tâches et douze QA. Aucune compilation ou recette du jeu n’est revendiquée pour ce lot de trois documents. Les résultats des branches voisines gardent leur provenance propre, leur statut non fusionné et leurs limites. La future intégration devra publier la révision réellement exécutée et les captures des parcours physiques, sans convertir un graphe valide en preuve de continuité vécue.
