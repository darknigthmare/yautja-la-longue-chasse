# SYS-02 R1E-F2 — Transport du chasseur, accueil au clan et retour vers sa coque

**8 décembre 2026 — lot de code et contrat de la PR #278, conservée en brouillon.**

F2 prolonge l’[intervention intérieure F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md). Après l’embarquement réel du chasseur et de Suture Noire, le joueur peut préparer un passage au Clan Ship, y débarquer, parcourir ses salles et regagner sa coque par le même cotre. La coque personnelle conserve son voyage V159, son emplacement au signal de détresse et ses avaries pendant toute cette rotation.

Le contrat coûte **180 marques supplémentaires avant le départ**. Ce montant est une règle de jeu originale, pas un tarif canonique. Il comprend une recharge unique au clan et le retour vers la coque source. Le joueur peut donc terminer le trajet déjà engagé avec un solde nul. Les trois spécialistes restent réservés jusqu’à la dépose du joueur dans sa coque, au retour de Suture dans le cotre et au dernier retour du cotre vide au clan.

Cette livraison reste partielle pour SYS-02. Elle transporte le chasseur de cette campagne ; elle n’invente aucun autre survivant et n’accorde aucun soin, équipement, remorquage ou récupération de cargaison. L’accueil passager reste une visite à partir de la mission de secours, avec un retour prévu vers la même coque. La section de validation distingue le code contrôlé, la recette navigateur isolée et les vérifications distantes de la PR.

Le [parcours E de réception durable](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md), publié pendant ce travail dans `729b3694e3098daefc8399a064b801e4eedfd5ff`, est intégré et conservé. Les deux parcours ont des issues différentes :

| Choix avant engagement | Entrée réelle | Issue du contrat |
| --- | --- | --- |
| Accueil durable E | Le joueur rejoint le poste de sas depuis sa coque et marche dans la liaison puis la réception. Une intervention F1 antérieure doit avoir rendu le joueur à sa coque et Suture au cotre sans engager son repli réservé. | Le joueur reste au clan et retrouve ses services. La coque demeure au SOS ; sa récupération reste à produire. Aucun supplément F2 n’est demandé. |
| Visite et retour F2 | Le joueur et Suture ont terminé l’embarquement F1 ; confirmation des 180 marques supplémentaires. | Visite en consultation, puis retour préparé vers la même coque ; les spécialistes restent réservés jusqu’au retour final du cotre vide. |

Un journal E existant, même annulé, interdit une confirmation F2. Une confirmation F2 interdit tout ordre de passage E. Ce choix conserve une seule autorité pour le même joueur et ne convertit pas une visite en réception définitive. Les tests croisés vérifient les deux sens, y compris le second sas source ouvert après le retour du passager. Les écritures gardent les exigences E de progression figée ; seule la confirmation F2 correctement validée permet son débit exact de 180 marques.

## 1. Une personne transportée et une coque qui reste sur sa route

| Élément | Autorité conservée | Effet de F2 |
| --- | --- | --- |
| Campagne | `SaveGame.createdAt` | Le passage utilise le propriétaire de la sortie et de l’intervention existantes. |
| Joueur | `intervention.playerId`, dérivé `rescue-player-r1ef:` suivi du propriétaire | La même identité passe de `source` à `cutter`, puis `clan`, puis `cutter`, puis `source`. |
| Coque personnelle | Instance acquise, manifeste du voyage, SOS et position V159 | Son identité, sa route, ses dégâts et son emplacement ne suivent jamais le cotre. |
| Cotre | `craftInstanceId` de la sortie R1E-B | Le même appareil effectue les trajets. Aucun nouvel appareil possédé n’est ajouté. |
| Équipage | Preuve historique de `star-watch`, `black-suture`, `threshold-guard` | Veille des Astres, Suture Noire et Garde du Seuil restent affectés à cette sortie jusqu’à sa clôture effective. |
| Salle du joueur au clan | `transport.roomId`, relu depuis les commandes | Ce checkpoint de salle ne remplace pas l’amarrage de la coque personnelle. |

`currentSpaceRescueMissionR1EF` relie le propriétaire, le voyage courant, la coque, le SOS, l’accusé radio et le journal complet de la sortie. `spaceRescuePlayerLocationR1EG` expose ensuite la localisation dérivée du joueur (`source`, `cutter` ou `clan`) et sa salle au clan, indépendamment de l’occupation de l’équipage.

`activeSpaceRescuePresenceR1EF` conserve son rôle d’occupation. Il ne libère pas les spécialistes à la première arrivée du cotre au clan, ni au débarquement du joueur, ni à son réembarquement. Pour F2, la libération attend `sortie.phase === 'closed-transport'` et `transport.phase === 'closed'`. Après cette clôture, le contrat temporaire rend l’autorité aux lieux ordinaires de la campagne.

La preuve de recrutement reste historique : relire une sortie engagée n’exige pas que ses propres spécialistes soient de nouveau disponibles à leurs postes. En parallèle, la présence courante continue d’exclure ces trois personnes des postes, avatars, bonus de service et recrutements simultanés incompatibles.

Sources : [présence et localisation](../../../app/game/systems/spaceRescuePresenceR1EF.ts), [résidence des compagnons](../../../app/game/systems/companionResidence.ts), [moteur de sortie](../../../app/game/systems/spaceRescueSortieR1EB.ts).

## 2. Préparer le passage avant de fermer le sas

`transport-confirm` exige un embarquement F1 réellement acquis : le joueur et Suture Noire sont dans le cotre, l’escorte est terminée, la sortie est à poste, le sas est ouvert et le pilote est immobilisé. Le cotre doit encore être utilisable et disposer du carburant nécessaire à son premier retour au clan. Une silhouette d’interface, un manifeste fourni par l’appelant ou une simple arrivée à la zone du SOS ne suffit pas.

La confirmation est refusée si un retour F1 sans passager a déjà commencé. Pour une intervention F1 sans journal de passage E ni confirmation F2, `safe-return-step` conserve son sens : il remet le joueur dans la coque source avant le repli du cotre.

Le débit de **180 marques** est distinct des 180 marques déjà payées pour mobiliser la sortie R1E-B. Il s’effectue avec la confirmation, une seule fois. L’interface et `GameClient` vérifient également `tribunalAccessV147(save.tribunalV147).clanShip` avant ce nouveau passage. Un exil interdit cette préparation ; il ne supprime pas le retour d’un contrat déjà engagé.

La confirmation F2 utilise sa propre réserve. Une limite atteinte dans les commandes manuelles F1 ne doit pas griser ce passage si son embarquement et les autres conditions restent prouvés. Le panneau reçoit donc le verrou global de campagne/sauvegarde, sans réutiliser le verrou des commandes manuelles déjà épuisées.

Sources : [conditions de confirmation](../../../app/game/systems/spaceRescueTransportR1EG.ts), [débit V159](../../../app/game/systems/spaceRoutesV159.ts), [admission et scènes de campagne](../../../app/game/GameClient.tsx), [panneau F2](../../../app/game/SpaceRescueTransportPanelR1EG.tsx).

## 3. États, refus déterminants et chemin de reprise

Chaque `transport-step` persiste un seul ordre et exécute une seule primitive du plan courant. Les passages du joueur restent explicites. Le planificateur ne consent pas au débarquement, à la visite ou au réembarquement à sa place.

| État relu | Action disponible | Refus déterminant | Reprise et suite du contrat |
| --- | --- | --- | --- |
| Embarquement F1, sans transport | `transport-confirm`, ou repli F1 sans passager | Joueur ou Suture encore dans la coque, escorte en cours, carburant insuffisant, exil, paiement indisponible ou repli F1 déjà commencé | Conserver l’embarquement ; compléter les conditions ou ramener le joueur à sa coque par le repli F1. |
| `to-clan` | `transport-step` | Les commandes libres de pilotage, de sas et d’intervention ne peuvent plus détourner la rotation | Sécuriser le sas, se séparer puis parcourir les secteurs avec le carburant et les avaries existants. |
| `clan-docked` | `transport-disembark-clan` | Une arrivée du cotre ne vaut pas débarquement du joueur | Le joueur reste dans le cotre jusqu’à cette action ; le planificateur attend. |
| `clan-visit` | Déplacements locaux, portes `transport-room`, consultation des dossiers | Une commande de salle non adjacente est refusée ; la visite ne lance aucune mission ni opération sur la coque distante | Reprendre la salle conservée, rejoindre le hangar puis le point du cotre. |
| Visite ayant consommé ses 32 portes libres | Portes réservées vers le hangar | Seul le prochain voisin de l’itinéraire natif vers le hangar est accepté | Jusqu’à 8 transitions réservées permettent de rejoindre le cotre sans ouvrir une nouvelle tournée. |
| `clan-visit`, joueur au hangar | `transport-reboard` | Réembarquement depuis une autre salle, second chargement de retour ou seconde rotation | Le joueur repasse dans le cotre ; la phase devient `to-source`. |
| `to-source`, encore au clan | `transport-step` de recharge, puis de départ | Recharge hors du clan, recharge répétée ou départ avant chargement | Le carburant prévu est ajouté une fois, puis le même cotre repart vers la même coque. |
| `to-source`, en route | `transport-step` | Aucun saut direct vers le sas et aucune modification de la coque source | Vol, second rendez-vous, alignement, pinces, joint, équilibrage et ouverture du sas. |
| `source-docked` | `transport-disembark-source` | La proximité de la zone ne suffit pas : le sas doit être réellement ouvert | Le joueur et Suture franchissent le seuil vers la coque source ; le planificateur attend cette action. |
| `returning-empty` | `transport-step` | Le cotre ne se sépare pas avec Suture encore dans la coque | Suture regagne le cotre, puis la procédure referme le sas et ramène l’appareil au clan. Le joueur reste dans sa coque. |
| `closed` | Consulter le reçu ; reprendre la campagne ordinaire | Aucun nouveau trajet, paiement ou remplissage par le même contrat | Équipage libéré ; coque et route source conservées. |
| Écriture refusée ou conflit entre sessions | Conserver la dernière campagne confirmée | Aucun déplacement durable ne peut être annoncé sur une écriture non confirmée | Résoudre la sauvegarde, puis relire et reprendre le même journal. |

`nextRescueTransportStepR1EG` retourne `null` pendant `clan-docked`, `clan-visit` et `source-docked`. Ces pauses réclament les actions explicites du tableau. Si un contrat F2 existe, `safe-return-step` suit le même plan de transport ; il ne réinterprète pas le passager comme un nouveau repli F1.

Sources : [planificateur F2](../../../app/game/systems/spaceRescueTransportR1EG.ts), [réduction et replay](../../../app/game/systems/spaceRescueSortieR1EB.ts), [retour central](../../../app/game/systems/spaceRescueSafeReturnR1E.ts).

## 4. Accueil passager dans les vraies salles du Clan Ship

L’accueil reste monté dans l’écran de mission de secours. Il ne fabrique jamais `clanShipDocking.aboard` et ne monte pas un `ClanShipHub` alimenté par une fausse sauvegarde d’amarrage. Le panneau affiche séparément **le joueur au clan** et **sa coque personnelle sur sa route**, avec le modèle et l’intégrité relus dans la campagne.

`ClanShipInterior` reçoit la vraie sauvegarde inchangée et un mode de présentation `passengerTransport`. Dans le hangar, ce mode remplace l’image et les libellés d’amarrage personnel par ceux du cotre. Les quartiers restent les installations réellement enregistrées pour le Clan Ship (`site='clan'`), sans afficher les quartiers personnels comme s’ils avaient voyagé. L’ancienne escorte de retour au clan ne prend pas le contrôle de cette visite distincte.

Les itinéraires d’interface guident le contrôleur existant. Ils ne changent pas directement de salle : le chasseur marche, respecte le mobilier et atteint la porte avant que le contrôleur demande `transport-room`. Le moteur vérifie l’adjacence de la salle et le budget de visite.

**La preuve durable porte sur la salle, pas sur les coordonnées intérieures du clan.** Les positions et animations de `ClanShipInterior` restent locales. Après un rechargement, le joueur reprend à l’entrée sûre de la salle enregistrée. Les commandes de salle n’importent aucun `x/y`, et leur validité ne constitue pas une attestation persistée de proximité à la porte. L’interface impose la marche et la proximité par son contrôleur natif ; le moteur F2 atteste l’adjacence et la succession des salles.

| Salle | Consultation réellement alimentée | Action de campagne accordée par cette visite |
| --- | --- | --- |
| Hangar | Contrat payé, cotre réservé, retour vers la coque source | Réembarquer après avoir rejoint le point du cotre. |
| Conseil | Mandat existant, contrats accomplis et contrat en cours | Consultation ; les trois spécialistes restent affectés au transport. |
| Armurerie | Armure et armes équipées, armes déjà possédées | Consultation du registre existant. |
| Entraînement | Missions accomplies et meilleurs scores enregistrés | Consultation du dossier de chasse. |
| Archives | Entrées connues du codex et recrutements déjà obtenus | Consultation des découvertes existantes. |
| Trophées | Trophées déjà inscrits dans la campagne | Consultation sans nouvelle prise. |
| Baie médicale | Compagnons déjà inscrits en récupération ou manquants | Consultation des dossiers ; aucun soin ni transfert de patient. |

Le poste du hangar ouvre le dossier de retour et le bouton « Embarquer pour retrouver ma coque ». Les salles n’ouvrent pas les réducteurs habituels d’atelier, de soin, de réaménagement de coque ou de départ en mission. En cas d’exil déjà engagé, l’interface conserve l’itinéraire vers le hangar et le retour payé, tout en fermant les consultations des autres postes.

Sources : [accueil passager](../../../app/game/SpaceRescueTransportPanelR1EG.tsx), [scène native et mode passager](../../../app/game/ClanShipInterior.tsx), [géométrie du clan](../../../app/game/systems/clanShipInterior.ts), [quartiers existants](../../../app/game/CompanionQuartersScene.tsx).

## 5. Carburant et réserves bornées

La distance `D` est celle déjà calculée pour la sortie, entre 1 et 8 secteurs. Le premier trajet vers le clan conserve le carburant restant de la mobilisation initiale. La recharge F2 est une nouvelle opération attestée, exécutée après le réembarquement et avant le départ du clan : elle ajoute **`2D + 2` unités** à `fuelLoaded` et `fuelRemaining`.

Cette recharge est comprise dans les 180 marques payées avant le premier départ avec passager. Elle n’efface ni la consommation précédente ni les dégâts, impacts, ticks tactiques ou compteurs d’arrimage. `returnFuelLoaded` interdit un deuxième chargement. Le second contact avec la coque crée une nouvelle procédure de rendez-vous en conservant le compteur d’étapes d’arrimage déjà parcourues.

| Budget de contrat | Limite | Usage |
| --- | --- | --- |
| Ordres F2 au total | 160 | Confirmation, manœuvres, passages du joueur et portes du clan. |
| Primitives de manœuvre F2 | 112 | Un ordre guidé dérive une primitive de navigation, de sas ou de retour de Suture. |
| Portes de visite libres | 32 | Transitions entre salles adjacentes pendant l’accueil. |
| Portes réservées au retour | 8 | Exclusivement le prochain voisin sur le chemin natif vers le hangar. |
| Navigation manuelle antérieure | 96 | Limite historique inchangée. |
| Intervention manuelle antérieure | 320 | Limite F1 inchangée. |
| Journal combiné | 576 | Le contrat F2 utilise la place réservée à sa terminaison ; il ne s’ajoute pas à un repli F1 déjà engagé. |

Les 160 ordres constituent un plafond, pas une autorisation de remplir arbitrairement toutes les catégories. Les plafonds de manœuvre et de visite, ainsi que les changements de phase uniques, préservent les commandes nécessaires à la fin de la rotation. Les commandes libres précédentes sont refusées dès la confirmation F2. L’interface les masque pour ne présenter que la prochaine action applicable.

Sources : [bornes et recharge](../../../app/game/systems/spaceRescueTransportR1EG.ts), [compteurs cumulés](../../../app/game/systems/spaceRescueSortieR1EB.ts), [intégration des contrôles](../../../app/game/SpaceRescueSortiePanelR1EB.tsx).

## 6. Sauvegarde unique, reprise et conflit

Le seul journal durable du transport reste `spaceRoutesV159.rescueSortieLogR1EB`. `transport`, le manifeste du passager, les positions de l’intervention et la localisation au clan sont des lectures de ce journal ; ils ne constituent pas une deuxième sauvegarde modifiable séparément.

`spaceRescueTransportSuccessorR1EG` contrôle les écritures ordinaires. L’engagement ajoute exactement la confirmation à un préfixe existant et débite exactement les 180 marques. Pendant le contrat, une écriture conserve le préfixe du journal et n’ajoute au plus qu’un ordre. Le reste de la route source, l’acquisition de la coque, l’amarrage personnel et les autres sorties historiques restent conservés. Une étape ultérieure ne demande pas un second paiement.

L’import d’une archive est vérifié séparément : il peut rejouer les commandes et leurs identités, mais ne dispose pas d’un ancien portefeuille fiable permettant de certifier son histoire financière externe. Le contrôle de succession protège la progression des écritures ordinaires ; il ne prétend pas transformer un fichier fourni par l’utilisateur en preuve cryptographique de paiement.

Le checkpoint de campagne utilise la destination `rescue-transport` pendant la rotation active. La reprise rejoint l’écran de mission contenant le transport et sa visite, au lieu de choisir automatiquement le pont personnel ou de déduire un amarrage au clan. Les gardes de campagne empêchent les autres scènes de matérialiser simultanément le joueur dans un autre lieu. La dépose dans la coque ne suffit pas à lever le contrat : le dernier retour vide du cotre doit encore être terminé.

Sources : [continuité des écritures](../../../app/game/systems/spaceRescueTransportContinuityR1EG.ts), [frontière SaveGame](../../../app/game/save.ts), [checkpoints de campagne](../../../app/game/systems/campaignSlots.ts), [montages et gardes](../../../app/game/GameClient.tsx).

## 7. Périmètre restant et limites explicites

Le joueur peut terminer cette visite et retrouver sa coque ; il ne peut pas conserver le cotre pour un autre trajet, s’installer durablement au clan par ce contrat, repartir sur une autre mission ou demander une seconde rotation. Les services qui supposent la coque personnelle amarrée conservent leurs exigences habituelles.

F2 n’améliore pas l’état de la coque source et n’assimile pas son intégrité à la santé du joueur. Les blessures, soins, résurrection, compagnons à récupérer, cargaisons, inventaires déplacés, remorquage et réparations à distance restent hors de cette tranche. La présence d’une baie médicale au clan ou d’une place médicale dans le cotre ne crée aucun traitement.

Les figures du cotre et la géométrie des scènes restent originales et tactiques. Le plan de vol n’est pas une simulation orbitale. La marche locale au clan n’est pas un journal de coordonnées et ne constitue pas, à elle seule, une preuve anti-usurpation de proximité persistée.

## 8. Validation, provenance et limites

Les preuves F1 et les recettes cockpit antérieures conservent leur périmètre historique. Elles sont référencées dans le [rapport F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md) et le [rapport de continuité R1E](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md) ; elles ne certifient pas le nouveau transport F2.

La suite F2 utilise le [helper de campagne réellement acquise](../../../tests/helpers/space-rescue-transport-fixture-r1eg.mjs) et les [tests du contrat passager](../../../tests/space-rescue-transport-r1eg.test.mjs). Le scénario doit partir d’un recrutement et d’un embarquement F1 obtenus par les actions de jeu. Aucun faux `clanShipDocking.aboard`, acteur prépositionné au clan ou inventaire de remplacement ne peut servir de preuve.

### 8.1. Résultat consolidé et provenance

**429 tests réussis dans 33 fichiers, dont 19 tests F2 ; 25 groupes de recette Chromium réussis dans quatre bancs séparés.** Ces résultats portent sur l’intégration qui conserve le parcours E publié en parallèle. Ils ne constituent pas une addition des anciens résultats F1, E et F2.

| Référence | Valeur vérifiée |
| --- | --- |
| Parent distant conservé | `729b3694e3098daefc8399a064b801e4eedfd5ff` |
| Commit des sources intégrées | [`71908f8197f625e90f4797c9a82db6eb7192e5a2`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/71908f8197f625e90f4797c9a82db6eb7192e5a2) |
| Arbre des sources | `197cd6e746e5dea7b8db8e93c428ad0dbc912c50` |
| Exécution locale | Node `v24.22.3`, Chromium `158.0.8127.0`, le 8 décembre 2026 |
| Concordance des fichiers | **64 fichiers** contrôlés par SHA-256 et identifiant de blob Git, dont les **58 sources distinctes** consignées par les quatre recettes navigateur. |
| Référentiel QA | **130 cas** ; les 114 lignes reçues du parent E sont conservées sans modification. Les cas F2 occupent 115 à 130. |

Le [manifeste de validation](preuves-transport-r1eg-20261208/validation.json) contient les commandes, les résultats et les limites de collecte. Le [manifeste des sources exécutées](preuves-transport-r1eg-20261208/executed-sources.json) relie les empreintes des rapports au commit ci-dessus.

Les rapports bruts conservent leur HEAD de collecte, `f01eb124979c77aa9224796fd59112e3c3b022bc`. Ils ont exécuté les fichiers de travail après résolution de l’intégration, avant la finalisation de l’index Git. Ils ne prétendent donc pas avoir été lancés depuis un commit créé ensuite. Les empreintes de ces fichiers concordent avec l’arbre `197cd6e7` et le commit `71908f81` ; aucun code, test, script ou workflow n’est modifié par le commit documentaire qui leur succède. Le statut d’index conservé dans le rapport n’est pas un marqueur de conflit dans les sources compilées.

### 8.2. Moteur, sauvegarde et compilation

| Contrôle | Résultat et preuve |
| --- | --- |
| Suite SYS-02 intégrée | **429/429**, 0 échec, 0 ignoré ; 33 fichiers, environ 207,6 s. [Journal](preuves-transport-r1eg-20261208/regression.log), [commande complète](preuves-transport-r1eg-20261208/regression-command.json). |
| Contrat F2 | **19 tests inclus dans les 429** : admission, débit atomique, rotation à solde nul, invariants de coque, disponibilité de l’équipage, budgets, replay/import, archives, emplacements de campagne, SSR et exclusion réciproque E/F2. |
| Écritures réelles | `writeSaveWithStatus` refuse le quota, la perte silencieuse d’écriture, le débit discordant et la session périmée. Les octets antérieurs et le préfixe du journal restent protégés ; un nouvel essai produit une seule confirmation. |
| Mélange E/F2 | Les deux tests croisés parcourent chacun huit états, dont l’annulation E et le second sas source F2. Réducteur, replay, import et writer refusent les mélanges ; le retrait F1 réel reste compatible avec E. |
| Rendu SSR | Le vrai accueil utilise une campagne acquise : cotre présent, coque personnelle absente du hangar, spécialistes toujours réservés. Ce contrôle ne prouve pas une interaction navigateur. |
| TypeScript global | `tsc --noEmit` réussi en 88,598 s, puis contrôle final réussi en 14,677 s après le raccord du conteneur de scène E à `gameShellRef`. [Commande globale](preuves-transport-r1eg-20261208/typescript-command.json), [commande finale](preuves-transport-r1eg-20261208/typescript-final-command.json). |
| ESLint | **56 fichiers**, `--max-warnings=0`, réussi en 39,308 s. Contrôle final de `GameClient` réussi en 29,458 s après le même raccord. La note Babel sur la taille de ce fichier n’est pas un avertissement ESLint. [Commande globale](preuves-transport-r1eg-20261208/lint-command.json), [commande finale](preuves-transport-r1eg-20261208/lint-gameclient-final-command.json). |

Le garde E de progression figée reste actif. La confirmation F2 n’obtient son exception financière que si son propre contrôle de succession accepte le journal et le débit exact. Le test à solde nul vérifie le contrat jusqu’à sa clôture, et pas seulement le premier débarquement au clan.

### 8.3. Quatre recettes navigateur sur les sources intégrées

| Recette | Résultat | Ce qui a réellement été exécuté |
| --- | --- | --- |
| [F2 — visite et retour](preuves-transport-r1eg-20261208/transport-f2/report.json) | **5/5 groupes**, 6 captures, 55,959 s | Embarquement, quota refusé puis confirmation payée, premier vol, écriture de réception perdue puis nouvel essai, débarquement, marche native, consultation, reprises, réembarquement et rotation achevée. **45 manœuvres desktop**, **7 portes au total**, une recharge de **4 unités pour D=1**. Le solde reste nul et la coque reste à 0 %. |
| [E — réception durable](preuves-transport-r1eg-20261208/reception-e/report.json) | **8/8 groupes**, 7 captures | Chemin réel du pont au sas, collisions et seuils, purge de touche au blur, suspension en pause, reprise aux checkpoints de passage et de réception, 13 commandes de retour, arrivée durable unique, retrait F1 vers E et réserve de fin de passage. |
| [F1 — intervention réversible](preuves-transport-r1eg-20261208/intervention-f1/report.json) | **4/4 groupes**, 5 captures | 58 déplacements desktop et 2 en tactile émulé, 8 portes, consentement, escorte, embarquement et 15 actions de repli ; reprise et présentation à 320 pixels. |
| [Cockpit — pilotage et sas](preuves-transport-r1eg-20261208/cockpit/report.json) | **8/8 groupes**, 4 captures | Régression du pilotage, du sas, des refus, de la reprise et du retour guidé, avec contrôle du petit écran. |

Les quatre rapports relèvent **zéro erreur JavaScript de page**. F2 collecte aussi les erreurs de console, les requêtes échouées, les réponses HTTP ≥ 400 et les assets locaux manquants : **les cinq listes sont vides**. Ses 66 assets servis représentent 8 609 946 octets et portent leurs empreintes dans le rapport. E relève également les assets manquants, sans en trouver ; E, F1 et le cockpit ne collectent pas les erreurs console/réseau avec la même étendue. Leur absence d’erreur de page ne doit pas être présentée comme une collecte réseau complète.

Le banc F2 utilise le **writer de production** avec un adaptateur `Storage` qui injecte les défaillances. Les préconditions SOS et escorte sont obtenues par les réducteurs ; le navigateur joue ensuite l’embarquement, le paiement et la rotation. Le banc E injecte son échec à sa frontière d’import/export ; son rappel de service de clan produit une notification. Les vrais contrats de sauvegarde et les opérations de clan sont contrôlés par les tests correspondants, sans prétendre qu’une opération complète de campagne a été jouée dans ce banc E.

### 8.4. Lecture des captures et portée du petit écran

Les captures ont été examinées : décors et sprites sont chargés, le joueur est visible, la coque personnelle ne figure pas au quai et les deux types d’accueil restent distincts. La [vue du hangar F2](preuves-transport-r1eg-20261208/transport-f2/02-clan-hangar.png) expose le prix payé, la réservation et la coque distante ; la [consultation médicale](preuves-transport-r1eg-20261208/transport-f2/03-medical-consultation.png) reste un dossier de consultation ; la [fin de rotation](preuves-transport-r1eg-20261208/transport-f2/05-rotation-complete.png) conserve le reçu. Le dessin du cotre est un prototype tactique original, sans validation artistique ou canonique revendiquée.

À **320 pixels**, la [capture F2](preuves-transport-r1eg-20261208/transport-f2/06-mobile-320px.png) et les mesures donnent une largeur de document de **320 pixels**, sans débordement horizontal. Les commandes placées hors du décor mis à l’échelle mesurent au moins **44 × 44 pixels** ; le bouton d’interaction mesure environ **230 × 48 pixels**. Les alternatives d’approche et d’interaction ont été utilisées pendant la recette tactile émulée.

Les cibles à l’intérieur du décor gardent leur taille réduite par la caméra : un point de service mesuré vaut environ **38,72 × 19,36 pixels**. Cette livraison ne revendique donc pas 44 pixels pour chaque cible de scène. Le petit écran E est piloté par un pointeur tenu via la souris, sans `hasTouch` ; F2 utilise bien un contexte tactile émulé. Aucun appareil tactile physique, lecteur d’écran ou dispositif de manette n’a été certifié. La recette F2 utilise notamment la touche d’interaction `E`, mais ne constitue pas un audit complet du focus clavier.

### 8.5. Publication et limites restantes

Le [workflow SYS-02](../../../.github/workflows/sys02-route-return.yml) rassemble les 33 fichiers de tests, les 56 cibles lint et les quatre recettes Chromium, sans doublons. Son checkout partiel inclut les assets E/F2 réellement demandés. Ses filtres couvrent aussi la géométrie native du clan et son CSS. Il cible explicitement le commit de tête de la PR.

La [PR #278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) reste en brouillon. Son onglet de vérifications donne l’état distant du SHA publié ; les succès locaux ci-dessus ne valent ni réussite GitHub Actions, ni build de production, ni déploiement Vercel.

Les preuves E déjà publiées et les anciennes preuves F1/cockpit sont conservées. Les 370 tests et 17 tests F2 de la préparation antérieure à l’intégration restent un résultat historique ; **le résultat courant est celui des 429 tests, dont 19 F2, et des 25 groupes navigateur**. La matrice QA distingue les 130 scénarios documentés des tests automatisés exécutés.

Les quatre bancs montent des composants de production isolés. **Le parcours complet de `GameClient` n’a pas été joué dans Chromium** ; ses raccords et gardes bénéficient ici de la relecture, du typage et du lint. La salle de visite persiste, les coordonnées de marche internes restent locales. Les soins, autres survivants, objets transportés, remorquage, devenir de la coque et qualifications matérielles demeurent les travaux suivants décrits dans le périmètre.
