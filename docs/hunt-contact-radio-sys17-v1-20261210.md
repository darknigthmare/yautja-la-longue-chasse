# SYS17 — radio locale, relais et mémoire de contact

## Fouille locale et comptes rendus du 12 décembre 2026

Cette tranche fait avancer `SYS17-R2-04` et la reprise de `SYS17-R2-10`. Elle concerne les acteurs ordinaires déjà équipés dans une chasse, dont les gardes de Vey.

### En jeu

1. Scanner les membres d’un groupe équipé puis se laisser apercevoir par l’un d’eux. Rompre le contact et quitter le dernier emplacement observé.
2. Les destinataires disponibles cherchent autour du point transmis. Chaque garde reçoit un secteur différent lorsque le terrain le permet. Son souvenir conserve la position, la date et l’incertitude du témoin. Une perception plus récente, une réaction à un corps ou une enquête sur le lieu d’insertion garde sa priorité.
3. En restant à proximité d’un garde scanné, chercher l’indication « Fouille ». Lorsqu’il atteint le point, elle devient « Compte rendu ». Le garde ayant émis l’ordre affiche brièvement « Retour reçu » ou « Retours reçus » une fois le trajet de retour accompli. Ces indications sont limitées à 360 unités, hors occultation structurelle et hors signal de découverte d’un corps.
4. Suspendre et reprendre la même sortie. Un accusé de réception confirme seulement la transmission initiale. Un retour évoque un lieu visité à un instant donné. La zone peut être retraversée.

### Règles de simulation

- Neuf secteurs candidats sont examinés autour de la position mémorisée. Les centres sont espacés de 96 à 128 unités selon l’incertitude reçue. Une même observation réserve au plus une fois chaque secteur, relais compris. Un destinataire trop éloigné ou dépourvu de trajet reste sans secteur.
- Le test de passage porte sur tout le volume balayé par le garde entre ses pieds et sa tête. Il tient compte des murs pleins, des fosses, de sa zone de marche et de la proximité du sol de la scène. Les déplacements utilisent les collisions existantes. En fin de fouille, le garde revient à pied vers sa ronde.
- La recherche expire 45 secondes de simulation après l’observation. Une visite nécessite un garde présent à 12 unités horizontales du point sans nouveau contact direct. L’envoi du résultat vers l’émetteur immédiat demande 0,8 seconde de liaison. Une rupture pendant ce délai conserve la visite et retarde le retour. Le témoin initial ne reçoit pas automatiquement les résultats d’un relais distant.
- Le secteur, l’arrivée, le délai de retour et le résultat sont stockés sur le message d’origine. Les deux décodeurs natifs contrôlent doublons, ordre temporel et cohérence de la position de visite. Les archives dépourvues de secteur restent lisibles. Un ancien reçu n’attribue jamais de secteur au rechargement.

### Couverture et limites

`tests/hunt-contact-radio-v1.test.mjs` vérifie les secteurs, la reprise après interruption, les délais de retour, les rapports locaux et les refus d’import. `tests/hunt-contact-radio-runtime-v1.test.mjs` fait marcher les gardes natifs de Vey sur une bande de terrain déclarée, vérifie les obstacles, la priorité à une nouvelle observation et la reprise via les deux décodeurs. La recette Chromium historique conserve ses quatre gardes fixes pour isoler les relais.

Ce premier groupe local partage une observation. Il reste à relier les postes des quatre réseaux de la Bible, les itinéraires entre étages, les sorties réservées, les demandes de renforts, la relève d’un destinataire indisponible et la mémoire durable de site. Un compte rendu reste attaché à son trajet local. Les paramètres de distance et de temps sont propres au jeu.

## Relais de terrain du 12 décembre 2026

Dans la chasse de Vey, un garde placé hors de portée du premier témoin peut désormais rejoindre la recherche par l’intermédiaire d’un allié équipé. Chaque garde relaie au moment où il reçoit son premier exemplaire du rapport. La réception peut précéder le retour de l’accusé. Le groupe conserve le point vu et l’heure de cette observation même lorsque le témoin quitte la scène. Si le chasseur a bougé, le garde lointain peut donc fouiller un endroit vide. Un rapport en retard ne remplace pas un souvenir plus récent.

- Chaque trajet demande 0,8 seconde de simulation, puis 0,4 seconde pour son propre accusé. Une coupure interrompt uniquement la préparation du trajet concerné. Le témoin demeure `observation.observerId`, l’émetteur immédiat devient `origin` et la révision reste 1.
- Le premier trajet porte `relayHops: 0`. Jusqu’à quatre retransmissions supplémentaires sont possibles, chacune limitée aux acteurs vivants, actifs, équipés et de la même faction à 540 unités ou moins. Un rapport ne revient jamais à son témoin. En cas de chemins concurrents, le premier envoi réservé dans l’ordre du registre est conservé. Une route interrompue garde sa réservation.
- Une réception n’ouvre qu’un seul envoi par couple observation et destinataire. Les 64 places du registre restent partagées entre premiers envois et relais. À saturation, les envois excédentaires sont refusés et les reçus restent conservés. Une ancienne sauvegarde sans `relayHops` garde ses paquets historiques en trajet direct, y compris ceux en vol.
- Les deux décodeurs natifs vérifient le reçu antérieur de chaque émetteur, l’heure exacte de transmission, le nombre de sauts et le contenu du rapport. Le chargement ne réémet aucun reçu. La découverte des corps V112 garde son propre circuit.

### Exercice vérifiable

La recette `node scripts/qa-hunt-contact-radio-v1.mjs` place quatre gardes ordinaires de Vey sur un terrain plat, sans déplacement des gardes ni dégâts. A émet vers B et C. D est à 830 unités de A, 610 de B et 390 de C. Le test exige que C transmette le même rapport à D et que D y réagisse. Les actions de pause, déplacement du joueur et reprise depuis un vrai point sérialisé utilisent toujours HuntCanvas. Les tests Node couvrent aussi deux routes concurrentes, les quatre sauts, les refus de reprise et une ancienne sauvegarde.

Cette suite avance `SYS17-R2-01`, `02`, `03`, `05` et `10`. Elle reste partielle. Les quatre réseaux de site, le relais fixe destructible, la saturation visible et son attente différée, les réserves finies, la distribution de secteurs et la mémoire entre visites restent ouverts, ainsi qu’AUD-07.

## Première tranche historique

10 décembre 2026. Base : `dac4b49f5c829aacbedc3a52392bedd7a5197aad`, même code applicatif que H. Ce lot reste autonome de la phase 1 et ne clôt pas AUD-07.

### Comportement raccordé à l’époque

Le producteur est la vraie décision `stepAiBrain` de `HuntCanvas.tsx`. Seul un contact direct actuel peut émettre un nouveau rapport radio. Les acteurs doivent déjà disposer de l'équipement reconnu par `enemyUsesContactRadio`, appartenir à la même faction et rester dans les 540 unités locales. Cette politique historique d'équipement n'est pas étendue aux acteurs originaux des scènes ni à toute une espèce.

Le paquet copie position, date, incertitude et observateur au départ. La préparation prend 0,8 seconde de simulation ; une liaison interrompue avant réception recommence cette préparation avec le même identifiant. Le récepteur enregistre contenu et réception ensemble, puis entreprend une recherche sur le point reçu avec son âge réel. Sa propre vue actuelle reste prioritaire. Le retour d'accusé demande encore 0,4 seconde et la même liaison inverse disponible. Une source perdue après réception ne supprime ni contenu ni reçu. Aucun message reçu ne devient automatiquement une nouvelle observation : ce premier lot ne relaie pas les mémoires radio.

La voix garde son événement sonore réel. En l'absence d'un envoi radio autorisé, la réception locale nécessite les mêmes contrôles de portée, bruit, occlusion et vide que le filtrage acoustique existant. Elle indique le locuteur, pas la position cachée du chasseur.

Le propriétaire est `GameState.contactRadioV1`, capturé et restauré avec les mêmes acteurs et cerveaux. Les deux décodeurs natifs vérifient run, scène, temps, contenu et accusés. Une archive ancienne sans cette clé démarre avec un registre vide. Une réception historique peut survivre au départ de ses acteurs sans les recréer ; un envoi encore en attente exige des endpoints connus et équipés.

### Parcours existant à examiner

1. Entrer dans la chasse de Vey depuis la campagne, puis approcher un groupe humain réellement équipé.
2. Provoquer une observation locale, rompre le contact et observer la recherche du groupe sur la dernière information reçue.
3. Suspendre au point de reprise natif et recharger cette même sortie : une réception déjà appliquée ne recommence pas la recherche.

Ces étapes décrivent le raccord de production. La recette automatisée déclare séparément ses acteurs et conditions initiales ; elle ne prétend pas avoir joué tout le parcours de campagne.

### Périmètre Bible et limites du 10 décembre

Les lignes `SYS17-R2-01`, `02`, `03`, `05` et `10` du [registre R2](campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-R2-20261208.csv) sont `not-implemented` dans la base. Ce lot en traite seulement la radio locale, sans cellule collective ni graphe général. Leur statut maximal après intégration et preuve reste `partially-implemented`.

Le registre conserve au plus 64 paquets par sortie, sans éviction : à saturation, aucun nouveau paquet radio n'est accepté. La voix et les observations individuelles continuent. Le lot ne revendique donc ni réseau durable à fort trafic, ni retransmission multi-sauts. Le reçu possède une incertitude conservée ; aucune nouvelle fouille de zone probabiliste n'est introduite.

Restent à produire : les deux postes authored d'AUD-07, le relais destructible, les canaux câblés/caméras/messagers, les quatre graphes R2, les rondes manquées, les réserves finies et leur marche, la mémoire de site entre visites et l'affichage de l'accusé à l'émetteur. `SYS17-R2-06` et `08` restent hors lot. Les découvertes de corps V112 et les exercices V115/V144 gardent leurs propriétaires.

### Preuves de la première tranche

- `tests/hunt-contact-radio-v1.test.mjs` : paquets, interruptions, accusés exacts, reprise stricte et plafond.
- `tests/hunt-contact-radio-runtime-v1.test.mjs` : vrais constructeurs/décisions/réception de HuntCanvas, vieillissement, refus de retransmission sans vue, priorité à la perception propre, capture/restauration et deux décodeurs.
- [Workflow exact-source](../.github/workflows/sys17-contact-radio-v1.yml) : Node 24, lock inchangé, permissions de lecture. Le résultat appartient au SHA du run ; aucune exécution n'est déclarée par la seule présence de ces fichiers.

La perception limitée suit les précédents contextualisés de [Perception et fausses pistes](campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md) et [Recevoir un signal avant de partir ensemble](campagne/culture-yautja/GROUPE_ET_RIVALITES.md). Les portées, délais et protocoles sont des règles originales du jeu. Aucune fidélité canonique 1:1, nouvelle animation, qualification sonore, revue artistique ou performance mesurée n'est revendiquée.
