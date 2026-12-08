# SYS-02 R1E-F1 — Intervention intérieure et embarquement réversible

**Prolongement vérifié :** [R1E-E — passage du joueur et réception au clan](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md) peut succéder à cette intervention après son dégagement manuel. Cette fiche conserve les résultats et le périmètre F1 de sa publication ; le nouveau bilan décrit leur intégration et les vérifications rejouées.

**8 décembre 2026 — contrat partiel de la PR #278.**

F1 permet à Suture Noire de franchir le sas ouvert du cotre, de parcourir l’intérieur du vaisseau personnel, de rejoindre le joueur et de l’accompagner jusqu’à un embarquement local attesté. Cet embarquement reste réversible : le joueur regagne sa coque avant le départ du cotre. Le retour guidé prend en charge ce repli, puis la fermeture du sas et le trajet de retour existants.

**Le départ avec un passager et sa réception au Clan Ship ne sont pas livrés.** Le contrat F1 peut se terminer sans déplacer la coque V159 ni créer une arrivée du joueur au clan. SYS-02 reste partiel. Le code vérifié est publié dans le commit `05344259c200056e8794de74a65150e330ae49f8` ; les résultats consolidés et leurs limites figurent en section 9.

Cette note complète les rapports [R1E-B](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md), [R1E-C1/D1](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md), [retour guidé](SYS02-RETOUR-SECOURS-REPRISE-R1E-20261208.md) et [continuité du secours tactique](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md). Leurs preuves datées conservent leur périmètre propre.

## 1. Personnes, coque et autorité de la scène

L’intervention réutilise la sortie payée et son journal. Elle ne constitue pas un nouveau recrutement ni une seconde campagne de transport. Les identités sont liées au même propriétaire, au même voyage, à la même instance de coque et au même cotre.

| Élément | Source et identité | Portée du contrat F1 |
| --- | --- | --- |
| Propriétaire de campagne | `SaveGame.createdAt` | L’identité de campagne lie les commandes et leur relecture. Le nom affiché du chasseur ne sert pas de clé. |
| Joueur représenté | `rescue-player-r1ef:` suivi du propriétaire | Identifiant dérivé propre à cette scène. Il ne prétend pas retrouver un ancien `actorId` global dans le profil. |
| Coque source | Instance acquise V89/V161, voyage V159, `trip.distressR1C.hullInstanceId` | L’intervention conserve cette coque, son voyage, ses dégâts et son emplacement. Une coque seulement présente au catalogue ne suffit pas. |
| Sortie | `rescue-sortie-r1eb:` suivi de `tripId` | Même mission que la réservation R1E-B ; aucune seconde mobilisation payée pour entrer dans l’intérieur. |
| Cotre | `clan-cutter-r1eb:` suivi du propriétaire et du voyage | Même appareil que celui amené au sas. L’intervention ne le transforme pas en coque personnelle possédée. |
| Secouriste contrôlée | `black-suture`, Suture Noire | Spécialiste déjà recrutée et prouvée par les postes du clan. Aucun personnage de remplacement n’est créé. |
| Autres spécialistes réservés | `star-watch`, `threshold-guard` | Leur réservation appartient à la même sortie ; ils ne deviennent pas des passagers à évacuer. |
| Passager local | Identifiant du joueur, seulement après `intervention-board` accepté | Une entrée dérivée dans le manifeste temporaire du cotre. Aucun compagnon ou survivant supplémentaire n’est déduit de la détresse. |

Le lancement de l’intervention exige une sortie valide `on-station`, un cockpit immobilisé, un cotre encore utilisable et la procédure d’arrimage réellement parvenue à `open`. Le replay atteste les étapes qui ont ouvert ce sas. Un état d’interface, un point dessiné près du collier ou un manifeste fourni par l’appelant ne remplace pas cette preuve.

Sources : [moteur F1](../../../app/game/systems/spaceRescueInterventionR1EF.ts), [sortie R1E-B](../../../app/game/systems/spaceRescueSortieR1EB.ts), [preuve d’équipage](../../../app/game/systems/spaceRescueCrewProofR1E.ts), [raccord V159](../../../app/game/systems/spaceRoutesV159.ts).

### Un nouvel ancrage de scène, explicitement limité

Le premier `intervention-start` place Suture Noire au seuil intérieur du sas, au point local `(600, 710)`. Le joueur commence à l’ancrage existant de la passerelle, obtenu par `shipInterior25dSpawn('galaxy-map')`.

Cet ancrage est **une nouvelle mise en scène jouable**. La position ordinaire de l’intérieur personnel était locale au composant ; elle n’était pas un checkpoint global du joueur dans `SaveGame`. F1 ne prétend donc pas reconstruire une ancienne position qui n’a jamais été enregistrée. Après le premier ordre, les deux positions de cette intervention proviennent exclusivement du replay ; remonter le panneau ou importer la sauvegarde ne recrée pas l’état initial.

Les avaries de la coque ne prouvent pas une blessure du joueur. Le personnage représenté n’est déclaré ni inconscient, ni mourant, ni soigné par l’ouverture de cette scène. Aucun état de santé n’est ajouté au profil.

## 2. Huit salles existantes et déplacements contrôlés

F1 utilise le circuit existant sur deux ponts de `shipInterior25d`. Il s’agit d’une géométrie originale du jeu, avec mobilier, collisions et portes associées, sans revendication de plan canonique ou de reproduction artistique à l’échelle.

| Identifiant | Salle |
| --- | --- |
| `galaxy-map` | Passerelle de navigation |
| `wall-armory` | Armurerie |
| `clan-archives` | Archives du chasseur |
| `appearance-forge` | Forge des parures |
| `trophy-hall` | Galerie des trophées |
| `medical-bay` | Baie médicale |
| `training-arena` | Cercle d’entraînement |
| `launch-airlock` | Sas de chasse |

Une commande `intervention-move` contient seulement une cible locale `x, y`. Le déplacement demandé est limité à **160 unités de géométrie** et doit respecter le segment praticable et les collisions de la salle. Ce nombre n’exprime ni une distance canonique en mètres ni une durée de voyage. Le contrôleur réalise des sous-pas bornés ; un delta temporel fourni par l’appelant n’est pas admis.

Un déplacement local ne change pas de salle. `intervention-door` doit désigner une vraie porte de la salle courante et satisfaire la proximité du contrôleur existant. En escorte, le joueur doit lui aussi avoir atteint le passage avant la transition. Le franchissement utilise les entrées associées aux portes, avec un placement local praticable du suiveur.

`intervention-assist` exige la présence des deux personnes dans la même salle, une distance maximale de **64 unités** et un segment praticable entre elles. Cet ordre établit l’accompagnement. Avant lui, déplacer Suture ne déplace pas le joueur. Pendant l’escorte, le suiveur avance avec le contrôleur de chemin et un budget borné ; il n’est pas collé arbitrairement à la position de la secouriste.

Sources : [géométrie et contrôleur](../../../app/game/systems/shipInterior25d.ts), [déplacements F1](../../../app/game/systems/spaceRescueInterventionR1EF.ts), [panneau d’intervention](../../../app/game/SpaceRescueInterventionPanelR1EF.tsx).

## 3. Embarquement local et sortie toujours accessible

L’embarquement demande une escorte active et les deux personnes au seuil du sas de chasse. La proximité de **64 unités** et la continuité praticable du seuil sont contrôlées pour chacune. `intervention-board` place ensuite le joueur et Suture dans le cotre et clôt l’escorte locale.

`rescueInterventionManifestR1EF` retourne uniquement l’identifiant du joueur lorsque celui-ci est dans le cotre. Cette liste est dérivée du journal, sans champ de manifeste modifiable importé. Elle n’est pas un reçu d’évacuation, de débarquement ou de soins. Les deux places passagers et la place médicale annoncées par le prototype R1E-B ne créent aucun occupant supplémentaire.

Trois commandes distinctes permettent de terminer la présence intérieure :

- `intervention-leave-player` fait repasser le joueur et Suture du cotre vers le seuil de la coque source, avec une escorte terminée. Le sas doit rester ouvert.
- `intervention-release` termine l’escorte lorsque les deux personnes se trouvent au seuil, dans la coque source. Le joueur y reste.
- `intervention-return-rescuer` fait regagner le cotre à Suture lorsqu’elle est au seuil et n’escorte plus le joueur.

Le sas et le départ du cotre ne sont libérés que lorsque **Suture est dans le cotre, le joueur dans la coque source et aucune escorte n’est active**. La présence temporaire du joueur dans le cotre n’autorise donc pas à fermer le sas, rompre le contact ou partir vers le clan.

### États, refus et reprise

| État relu | Action possible | Refus déterminant | Reprise ou terme disponible |
| --- | --- | --- | --- |
| Cotre réservé, avant départ | Préparer et piloter selon R1E-B/C1 | L’intérieur ne peut pas commencer au hangar ou pendant le vol. | Annuler le départ ou exécuter le retour guidé existant. |
| Cotre à poste, sas encore fermé | Achever la procédure D1 | L’ouverture de l’intérieur exige `docking.phase === 'open'`. | Séparation et retour guidés selon l’état réel du sas. |
| Sas ouvert, intervention absente | `intervention-start` une seule fois | Aucun checkpoint d’acteur, blessure ou passager fourni par le client n’est accepté. | Retour guidé sans entrer, ou début de l’intervention. |
| Suture dans la coque, joueur non accompagné | Marcher et franchir les portes jusqu’au joueur | Les obstacles, portes lointaines et tentatives d’assistance à distance sont refusés. | Le repli ramène Suture ; le joueur non accompagné reste à son emplacement F1. |
| Escorte active | Faire progresser les deux personnes vers le sas | Aucun passage de porte si le suiveur n’est pas prêt ; aucun embarquement distant. | Retour au seuil, libération du joueur, retour de Suture seule. |
| Joueur et Suture dans le cotre | `intervention-leave-player` | Départ passager, fermeture du sas et évacuation finale restent indisponibles. | Le premier ordre pertinent du retour guidé remet les deux personnes dans la coque source. |
| Joueur dans la coque, Suture au seuil, escorte terminée | `intervention-return-rescuer` | Suture ne peut pas regagner le cotre depuis une autre salle ou un point éloigné. | Retour de Suture au cotre, puis procédure de fermeture. |
| Joueur dans la coque, Suture dans le cotre | Fermer, dépressuriser, désarrimer et revenir | La coque personnelle ne suit pas le cotre. | Fin `closed-no-extraction` ; les trois spécialistes redeviennent disponibles. |
| Retour guidé commencé | Prochaine primitive déterministe du même retour | Les commandes libres ne peuvent plus détourner les budgets réservés. | Reprendre les étapes restantes après réouverture ou import. |
| Écriture refusée ou conflit de sauvegarde | Conserver la dernière campagne confirmée | Aucun acteur ne doit être annoncé durablement avancé sur une écriture non confirmée. | Réessayer après résolution, ou relire la campagne confirmée par l’autre session. |

Ces états sont ceux des contrats et de leurs tests de production. La recette navigateur F1 indiquée en fin de document couvre les composants isolés, leurs commandes et la reprise locale. Le parcours complet de `GameClient`, les appareils physiques et la navigation de campagne restent à vérifier séparément.

## 4. Repli borné : 128 étapes intérieures et 32 de navigation

`nextRescueSafeReturnR1E` reste le planificateur central. Si des personnes occupent encore le passage, il consulte `nextRescueInterventionReturnR1EF` avant toute fermeture du sas. Une commande persistée `safe-return-step` exécute **une seule primitive existante** ; elle ne conclut pas toute l’intervention ou tout le vol en un clic.

Le plan traite les situations suivantes :

1. Un joueur déjà embarqué repasse d’abord dans sa coque avec Suture.
2. Une escorte en cours revient par les salles et les portes jusqu’au seuil de la coque source, puis libère le joueur.
3. Suture rejoint le cotre depuis ce seuil.
4. Le retour existant ferme le sas, dépressurise, libère le joint et les pinces, s’écarte puis parcourt les secteurs jusqu’au point de départ.

| Budget | Limite et rôle |
| --- | --- |
| Commandes ordinaires de sortie | 96 ; les limites historiques de pilotage et d’arrimage restent applicables aux commandes libres. |
| Intervention manuelle | 320 commandes, décomptées séparément des ordres ordinaires de navigation. |
| Réserve de repli intérieur | 128 étapes ; seuls les ordres choisis par le planificateur de repli peuvent utiliser cette réserve. |
| Réserve de retour du cotre | 32 étapes de navigation et de désarrimage, conservées du retour guidé précédent. |
| Plafond combiné de replay F1 | 576 entrées au maximum : 96 + 320 + 128 + 32, sous les contraintes propres à chaque catégorie. |

Le premier ordre de retour verrouille les commandes libres. Le dépassement d’un budget manuel n’autorise ni repositionnement direct, ni effacement du compteur, ni nouveau carburant. Le contrôleur conserve les collisions, la proximité, l’identité et les règles de portes pendant les étapes réservées. Si aucune prochaine étape légale ne peut être démontrée, l’état reste conservé et le départ est refusé.

Les déplacements intérieurs n’ajoutent aucun carburant et ne réparent aucune coque. La séparation et le vol consomment les ressources selon leurs primitives existantes. Les dégâts et impacts du cotre restent ceux du même appareil ; le solde de mobilisation n’est pas remboursé par un repli.

Sources : [retour central](../../../app/game/systems/spaceRescueSafeReturnR1E.ts), [budgets et replay de sortie](../../../app/game/systems/spaceRescueSortieR1EB.ts), [repli intérieur](../../../app/game/systems/spaceRescueInterventionR1EF.ts).

## 5. Occupation des trois spécialistes

`activeSpaceRescuePresenceR1EF` relie le voyage actif, le SOS, l’accusé radio et le journal de sortie. Il retourne les trois identités prouvées, l’identifiant de mission, `interventionActive` et `playerInCutter`. La réservation commence dès `prepared` et prend fin à `closed-no-extraction`.

L’occupation ne dépend pas du maintien des dégâts de la coque sous le seuil initial du SOS. Une stabilisation ou une réparation ultérieure ne remet pas les spécialistes à disposition tant que le cotre n’est pas revenu. La validation de l’événement SOS et de ses éventuelles réparations reste celle de V159 et des reçus existants.

La preuve d’équipage historique reste lisible pendant cette occupation. Exiger à nouveau les trois personnes disponibles à leur poste pour relire leur propre mission rendrait toute sortie invalide après son départ. Les contrôles de disponibilité servent aux nouvelles actions ; le replay utilise la preuve déjà enregistrée.

| Point central | Effet de la réservation |
| --- | --- |
| `availableClanResidenceCrew` | Retire les trois spécialistes des services et bonus disponibles ailleurs. |
| `companionUsesLegacyClanPost` | Masque l’acteur de l’ancien poste et ferme le dialogue associé. |
| `companionResidencePresence` | Classe un résident concerné en `mission`, masque son avatar et désactive son service ; sa couchette reste conservée. |
| `crewBusy` | Refuse les affectations, transferts, mises en réserve et suspensions incompatibles avec la sortie engagée. |
| `expeditionBoardingIssue` | Refuse une réutilisation parallèle du spécialiste dans un autre départ. |
| `clanResidenceCrewPostRooms` | Relit les mêmes disponibilités pour les postes effectivement utilisables. |

Cette occupation est dérivée du journal. Elle ne crée ni second registre de recrutement ni faux déploiement associé à une mission de chasse. La fin du retour rend les services à nouveau disponibles sans réinstaller les quartiers et sans modifier leur état médical.

Sources : [présence F1](../../../app/game/systems/spaceRescuePresenceR1EF.ts), [propriétaire des résidences](../../../app/game/systems/companionResidence.ts).

## 6. Une seule sauvegarde V159 et aucune coque téléportée

Les ordres `intervention-*` sont ajoutés au journal `spaceRoutesV159.rescueSortieLogR1EB[].orders`. `intervention`, ses positions, son escorte et le manifeste temporaire sont des lectures dérivées. Aucun nouveau champ autonome de position globale, stockage local parallèle ou manifeste importable n’est introduit.

L’inspection reconstitue la scène depuis l’origine et les ordres acceptés. Elle refuse les clés inconnues, acteurs substitués, champs de position injectés, commandes impossibles et incohérences d’identité. L’export/import passe par la frontière de sauvegarde existante. Les écritures refusées et les conflits de session conservent les derniers octets confirmés au lieu d’attribuer un déplacement non enregistré.

Pendant une intervention active, les opérations concurrentes de coque et les changements de lieu incompatibles doivent être refusés ; la reprise doit rouvrir l’intervention enregistrée. `interventionActive` devient faux lorsque le joueur est dans sa coque et Suture dans le cotre. La réservation de l’équipage reste toutefois active jusqu’au terme du vol de retour.

`clanShipDocking` n’est pas utilisé pour simuler l’arrivée d’un joueur ramené par le cotre. Ce registre associe actuellement la présence au Clan Ship et l’amarrage de la coque personnelle. Le placer artificiellement à `aboard` ferait apparaître la coque abandonnée au clan. F1 conserve donc le voyage, le SOS, les dégâts et l’emplacement de cette coque après son repli.

Sources : [V159](../../../app/game/systems/spaceRoutesV159.ts), [sauvegarde](../../../app/game/save.ts), [intégration de campagne](../../../app/game/GameClient.tsx), [amarrage du Clan Ship](../../../app/game/systems/clanShipDocking.ts).

## 7. Preuves disponibles et limites de leur portée

### Prérequis réellement construits dans les tests

Le [helper de campagne F1](../../../tests/helpers/space-rescue-intervention-fixture-r1ef.mjs) obtient les contrats et recrutements via les réducteurs de production, acquiert une coque par le parcours V89/V161, enregistre son départ du hangar, émet le SOS, obtient l’accusé radio, paie la réservation et pilote jusqu’à l’ouverture du sas. Il utilise les vrais exports/imports.

Les résultats de missions préparatoires, ressources initiales et observations de combat restent des entrées contrôlées de test. Cette construction ne doit pas être présentée comme une campagne complète jouée dans le navigateur. Les acteurs et les manifestes F1 ne sont pas amorcés par des positions ou drapeaux forgés ; les tests d’altération fournissent volontairement de telles données pour vérifier leur rejet.

### Couvertures F1

| Suite | Contrats exercés |
| --- | --- |
| [Intervention](../../../tests/space-rescue-intervention-r1ef.test.mjs) | Identités, collisions et mobilier, transitions de portes, proximité, escorte sur les deux ponts, manifeste réversible, repli depuis les huit salles, budgets, intégration V159, import hostile, rendu SSR, refus d’écriture et conflit entre deux sessions. |
| [Présence](../../../tests/space-rescue-presence-r1ef.test.mjs) | Réservation des trois spécialistes, conservation de la preuve historique, refus de double utilisation, incohérences de propriétaire/voyage/SOS/coque, distinction entre fin d’intervention et fin de sortie, vrai embarquement, résidence aménagée conservée et stabilisation avant intervention. |
| [Retour historique](../../../tests/space-rescue-safe-return-r1e.test.mjs) | Journaux anciens et saturés, retour physique, intégrité, carburant et compatibilité des budgets précédents. |
| [Contacts](../../../tests/space-rescue-contact-lock-r1e.test.mjs) | Conservation des contacts hostiles et rapports non réglés ; refus des nouveaux départs incompatibles et accès au repli des anciennes sorties. |

La suite consolidée passe **267 tests dans 24 fichiers**, dont **24 nouveaux scénarios F1** répartis entre intervention et présence. Après la correction de deux libellés du plan, les **16 tests d’intervention** ont été rejoués avec succès. Les 267 tests ne sont pas présentés comme une seconde exécution après cette correction visuelle : l’ordre exact des contrôles figure dans le manifeste de validation.

Les rendus SSR et appels de réducteurs prouvent leur comportement dans ces tests. Ils ne prouvent pas les événements clavier ou tactile, le focus, les transitions réelles de `GameClient`, les performances, le lecteur d’écran ni les animations dans un navigateur.

### Preuves cockpit antérieures, conservées séparément

La révision distante `096ed6ee5f130e81af2beaad05b1ba5d6cad5d48` apporte le [bilan de continuité et de recette R1E](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md) et son [rapport navigateur](preuves-r1e-20261208/report.json). Ce bilan rapporte une recette Chromium du cockpit, de l’arrimage et du retour sans extraction, avec un harness employant les composants et réducteurs de production. Il conserve aussi le résultat historique de 204 tests et les huit groupes navigateur de ce lot.

Le rapport précise sa base Git, le worktree modifié et les empreintes des sources réellement exécutées. Sa portée n’est pas celle d’une campagne `GameClient` complète ; la vue de 320 pixels ne constitue pas un test sur appareil tactile physique.

**Ces preuves cockpit demeurent historiques.** Le lot F1 possède sa propre [recette navigateur](preuves-intervention-r1ef-20261208/browser-report.json), avec quatre groupes validés. Le cockpit a également été rejoué sur les sources réunies : [huit groupes de régression](preuves-intervention-r1ef-20261208/cockpit/report.json). Aucun de ces parcours isolés ne certifie les changements de lieu complets de GameClient.

## 8. Ce qui reste à produire pour une évacuation complète

L’étape suivante doit distinguer durablement la localisation du joueur transporté de celle de sa coque personnelle. Elle doit attester le départ avec passager, son arrivée et son accueil au Clan Ship tout en conservant la coque source sur sa route. Cette réception ne peut pas être remplacée par une écriture d’amarrage personnel.

F1 ne livre pas de blessure, stabilisation médicale, soin, résurrection, transfert d’inventaire, récupération de cargaison, sauvetage d’un compagnon, remorquage ou épave visitable. La présence de Suture et d’une baie médicale ne vaut pas traitement. Aucun équipement absent de la campagne n’est attribué. Le cotre conserve une capacité de remorquage de zéro.

Les passages à une simulation orbitale, à une pression/oxygénation de pièces physiques, au temps de campagne et à des personnages supplémentaires exigent leurs propres données attestées. La géométrie F1, le manifeste local et les capacités annoncées du prototype ne constituent pas ces preuves.

## 9. Validation finale

Code : [`05344259c200056e8794de74a65150e330ae49f8`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/05344259c200056e8794de74a65150e330ae49f8). Le commit local vérifié est `5be240d7d3b95029bda1477d66f2d949c79afb30` ; les deux utilisent exactement l’arbre `713a68da2803e256127ad23fd2c88b8cf002a5fc`. Les changements de la révision distante `096ed6e` sont conservés.

| Contrôle | Résultat et preuve |
| --- | --- |
| Suite consolidée | **267/267**, zéro échec, zéro ignoré, 24 fichiers, 154,1 secondes. [Journal](preuves-intervention-r1ef-20261208/tests.txt). |
| Vérification après correction visuelle | **16/16** tests d’intervention, 28,6 secondes. [Journal final](preuves-intervention-r1ef-20261208/final-ui-tests.txt). |
| Types Next et TypeScript global | Génération réussie ; `tsc --noEmit` termine avec code 0 sur les sources finales. [Types Next](preuves-intervention-r1ef-20261208/typegen.txt), [sortie TypeScript vide, code 0 attesté dans le manifeste](preuves-intervention-r1ef-20261208/typecheck.txt). |
| Lint | 35 fichiers, code 0, aucune erreur ni avertissement ESLint. La note Babel sur la taille de GameClient ne constitue pas un avertissement ESLint. [Journal](preuves-intervention-r1ef-20261208/lint.txt). |
| Chromium F1 | **4 groupes réussis**, Chromium 158.0.8127.0. 58 déplacements sur ordinateur, 2 déplacements tactiles émulés, 8 portes et 15 commandes de repli. [Rapport](preuves-intervention-r1ef-20261208/browser-report.json). |
| Régression cockpit | **8 groupes réussis** sur les composants et réducteurs de production. [Rapport distinct](preuves-intervention-r1ef-20261208/cockpit/report.json). |
| Mobile et inspection visuelle | Viewport 320 px sans débordement horizontal ; commandes au moins 44 px. Libellés des deux acteurs séparés et texte COTRE dégagé, sans changer les positions. [Capture mobile](preuves-intervention-r1ef-20261208/05-mobile-320px.png). |
| Empreintes et portée | Tous les fichiers suivis par les deux rapports navigateur correspondent aux sources finales. [Manifeste complet et commandes](preuves-intervention-r1ef-20261208/validation.json). |
| CI distante et déploiement | À lire sur le SHA de la PR ; les résultats locaux ne sont pas un certificat de CI ou de mise en production. La PR reste en brouillon. |

Le parcours Chromium commence sur une sortie payée et un sas ouvert obtenus par les réducteurs. L’entrée, les déplacements, les portes, le consentement, le passage au cotre et le repli utilisent les commandes affichées. Le manifeste passe de 0 à 1, reste identique après rechargement, puis revient à 0 au repli. La coque source reste à 0 % dans ce scénario, son voyage et le profil ne changent pas, et les spécialistes ne retrouvent leurs services qu’après le retour effectif du cotre.

Captures de la recette : [entrée au sas](preuves-intervention-r1ef-20261208/01-source-airlock.png), [escorte consentie](preuves-intervention-r1ef-20261208/02-consented-escort.png), [joueur embarqué](preuves-intervention-r1ef-20261208/03-player-boarded.png), [retour sans extraction](preuves-intervention-r1ef-20261208/04-return-complete.png).

La collecte navigateur constate zéro événement `pageerror`, c’est-à-dire aucune exception de page non interceptée. Elle ne collecte pas exhaustivement `console.error` ni les échecs réseau. Les événements tactiles sont émulés ; aucun appareil physique, manette ou lecteur d’écran n’est certifié. La géométrie et les marqueurs restent un prototype original.

Deux premières tentatives TypeScript et un lint exécuté en parallèle ont été interrompus par une pression mémoire (code 137). Les contrôles finaux ont abouti après séquencement ; aucune règle de validation n’a été supprimée.
