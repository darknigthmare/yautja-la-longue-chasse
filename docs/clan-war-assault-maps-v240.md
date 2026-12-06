# Assaut V240 — guet à deux circuits et réparation sous le feu

## Résultat

Deux contrats du catalogue V120 disposent maintenant de leur géométrie, de commandes physiques, de conditions de victoire et d’échec, de retours et d’une reprise compatible avec les secours OR019 :

| Contrat | Géométrie | Condition réellement simulée |
| --- | --- | --- |
| `CW120-A-OR-005` — Étouffer le guet | Chambres reliées par une voie haute, un tunnel léger et une dérivation mécanique | Isoler l’émetteur **et** sa réserve locale avec une équipe U20 avant la transmission de l’alarme ; revenir ensuite. |
| `CW120-A-OR-020` — Réparer sous le feu | Balcons autour d’une fosse, atelier, porte et batterie de couverture | Faire réparer deux étapes par les artisans U20, utiliser la commande mécanique après la panne, puis ramener les mêmes formations. |

Le moteur comporte **six géométries d’assaut et sept contrats raccordés**, en comptant le secours qui réemploie le terrain réellement enregistré. Les quatre géométries V238/V239 gardent leurs coordonnées, leurs coûts et leurs règles. Les anciennes archives linéaires ne reçoivent aucun de ces nouveaux mécanismes.

Cette livraison poursuit la V239 publiée au commit `09db216c`. Le suivi de référence demeure [le catalogue V120](../app/game/systems/clanWarVariantAtlasV120.ts) et [la Bible V6 cumulée](../app/game/clanWarBibleV6Source.json). Les deux situations sont des créations originales du projet. Les distances, coûts, délais et interprétations spatiales ci-dessous sont de l’équilibrage de jeu ; le catalogue ne fournit pas ces nombres et ne décrit pas une scène de film à reproduire.

## OR005 — deux sources d’alimentation à interrompre

La mission conserve l’intention du catalogue : approcher le guet, neutraliser sa transmission malgré une réserve d’énergie locale et maintenir le retour praticable. Le détachement doit comporter une équipe U20 existante. Le poste ne fait apparaître aucun artisan et une unité de combat ne peut pas se substituer à cet opérateur.

L’émetteur principal, sur le balcon central, demande trois échanges de travail. La réserve indépendante, sur la chambre orientale, en demande quatre. Chaque intervention coûte quatre AP de coordination à son lancement. Le travail exige la proximité réelle, une ligne de vue, un opérateur vivant et disponible. Un déplacement, un impact ou une contestation l’interrompt ; les étapes déjà réalisées restent conservées et les AP engagés ne sont pas remboursés.

Les circuits sont indépendants : il est possible de couper l’un avant l’autre. Couper seulement l’émetteur laisse le compte à rebours actif. Le HUD signale le nombre de circuits encore actifs, le temps restant et l’alarme imminente à partir de l’échange 50. Les deux circuits doivent être isolés **strictement avant l’échange de terrain 70**. La fin du dernier travail à l’échange 70 arrive trop tard et produit un échec.

Le moteur enregistre `signalV240.silencedAt` lorsque le second circuit est terminé. Une neutralisation effectuée à temps permet de poursuivre le retour au-delà de l’échange 70 ; il n’y a pas de fermeture artificielle de l’issue après succès. Si le signal part, le mandat se clôt avec un rapport d’échec unique. Les personnes encore dehors, leurs PV, leurs identités, leurs équipements et les travaux accomplis passent au registre de terrain habituel. Aucun survivant n’est déclaré extrait à cette occasion.

### Passages et escortes

La voie des chambres donne accès au balcon de l’émetteur puis à la réserve. Le tunnel inférieur admet des formations de **3 PC maximum**. L’entrée et la remontée de maintenance admettent 6 PC. Une commande accessible depuis l’ouest ouvre une dérivation de 12 PC entre la chambre centrale et la redoute ; son travail est facultatif pour couper le signal, mais peut faciliter le retour ou un secours. Ouvrir cette dérivation retire également son écran opaque du calcul de ligne de vue.

Les formations gardent leur volume et ne se traversent pas. Une escorte arrêtée au raccord de la rampe peut réellement empêcher l’artisan de la dépasser. Dans le parcours natif vérifié, l’escorte est réorientée après la première intervention afin de libérer l’accès au second circuit. La réussite n’a pas demandé de retirer les collisions ou de replacer les personnes par un correctif de coordonnées.

### Secours après une alarme transmise

OR019 reprend l’horloge et les circuits du site échoué. Il n’essaie pas de rejouer le mandat de guet. Une alarme déjà transmise ne provoque donc pas une nouvelle défaite automatique du secours. Le joueur doit rejoindre l’artisan isolé, reprendre le commandement par un rendez-vous réel et effectuer son retour.

Un secours terminé ne réécrit pas le rapport d’échec précédent. Si la réserve n’a jamais été coupée, l’état reste explicite : `silencedAt` demeure nul. Le test complet effectue un rendez-vous, sécurise la menace encore présente et revient avec les mêmes deux identités d’artisans. Un repli immédiat sous le feu a bien exposé l’artisan dans une première tentative ; le parcours retenu assure donc sa couverture avant le retour, sans supprimer l’adversaire de la simulation.

## OR020 — artisans, panne et commande manuelle

La géométrie comprend un balcon occidental pour les artisans, une porte sur le palier haut, un balcon militaire oriental et une fosse qui relie les deux côtés. L’arrivée alliée et celle des réserves adverses restent aux extrémités physiques du terrain.

Deux étapes obligatoires restaurent la porte :

1. Réparer le bâti sur la plateforme occidentale : **trois échanges** avec une équipe U20.
2. Régler et ouvrir la porte sur le palier : **quatre échanges**, après la première étape, avec une équipe U20.

La panne se produit à l’échange de terrain **26**. Elle coupe le réglage motorisé si la deuxième étape n’est pas achevée. Une intervention encore active est interrompue au même pas de simulation et ne reçoit pas une unité de travail supplémentaire au moment de la panne. La première étape, les progrès déjà accomplis sur la seconde et les dépenses restent conservés.

Une commande mécanique, accessible depuis l’entrée par la fosse, demande **trois échanges** de travail U20. Elle peut être préparée avant la panne ou raccordée après. Une fois ce circuit matériel achevé, le même artisan peut revenir au palier et terminer le réglage. Cette commande n’ouvre pas la porte à distance : la deuxième étape doit toujours être accomplie sur son propre dispositif.

La porte réparée ouvre effectivement l’arête du balcon, donnée pour 12 PC. Ses approches restent limitées à 6 PC ; le libellé de la porte ne prétend donc pas autoriser une troupe de 12 PC sur toutes les rampes. La fosse offre un détour de 6 PC sans exiger la destruction de l’ouvrage. Ce détour reste praticable dans les deux sens et peut servir aux secours.

La batterie orientale réutilise le mécanisme de tir physique V239 : 18 PV, cadence de trois échanges, portée issue du profil source U14, quatre dégâts d’exercice avant protections. Ses tirs respectent la portée, la hauteur, la visibilité, les couverts et les pertes. Elle peut être neutralisée par des tirs réellement payés de 12 AP. Sa destruction est une option tactique ; les objectifs ne la déclarent pas détruite lorsque le joueur termine simplement la réparation.

La panne ne supprime pas cette batterie : le contrat ne fournit pas de circuit électrique commun entre la porte et l’arme. La portée n’atteint pas automatiquement toute la plateforme occidentale. L’escorte, les abris et l’itinéraire permettent de protéger le travail. Les opérateurs cessent leurs tirs pendant l’intervention et ne sont pas remplacés s’ils tombent.

### Reprise du chantier

Le temps de terrain est conservé dans le même `elapsedV239` que les autres cartes à horloge. La panne est déduite de ce temps et l’existence du secours mécanique de son poste terminé. Il n’y a pas de booléen électrique indépendant susceptible de rétablir le courant lors d’un rechargement.

Le registre OR019 conserve la réparation du bâti, la progression partielle de la porte, les PV de batterie, les couverts et les personnes. Un secours sur un site au temps 26 ne repasse pas au temps zéro. Une archive qui réduit le travail déjà effectué ou réinitialise cette horloge est refusée.

## Raccord technique et limites de propriété

| Contrat | Module |
| --- | --- |
| Graphes, capacité, visibilité, état de puissance et textes d’état | [clanWarAssaultMapsV238.ts](../app/game/systems/clanWarAssaultMapsV238.ts) |
| Choix du détachement, rôle d’opérateur, travail, objectifs et échec du signal | [clanWarAssaultMissionsV238.ts](../app/game/systems/clanWarAssaultMissionsV238.ts) |
| Clôture de la mission et rapport d’échec unique | [clanWarOperationsV115.ts](../app/game/systems/clanWarOperationsV115.ts), appel de `warAssaultContractFailureV240` après le pas de mission |
| Validation des horloges, du signal, des opérateurs et des sites de secours | [clanWarAssaultRegistryV238.ts](../app/game/systems/clanWarAssaultRegistryV238.ts) |
| Rejeu déterministe des deux nouveaux IDs et de leurs terrains de secours | [replay-clan-war-assault-v115.mjs](../scripts/replay-clan-war-assault-v115.mjs) |

La structure de carte reste versionnée 238. Les nouvelles données du signal ne sont permises que sur OR005. Son absence sur une nouvelle partie OR005, sa présence sur une carte historique, une date future de neutralisation ou des circuits incomplets déclarés silencieux sont rejetés. Une intervention attribuée à un rôle incompatible ou une intervention motorisée enregistrée pendant la panne sans circuit mécanique est également rejetée.

Les opérations restent dans leur propriétaire de sauvegarde existant. Aucun résultat n’accorde ici un territoire, une récompense de campagne commune ou un réapprovisionnement fictif. La pause de l’interface arrête les pas de simulation ; sérialiser et relire ne fait avancer ni les travaux ni l’alarme. Les seconds plans en arrière-plan n’écoulent pas un temps de site absent de la simulation active.

## Vérification

La [suite V240](../tests/clan-war-assault-maps-v240.test.mjs) comporte **11 tests**. Elle couvre les rôles, les deux alimentations, la limite de gabarit, le prix des travaux, la panne au milieu d’une opération, le circuit mécanique, les sauvegardes incohérentes, la frontière exacte de l’alarme, les deux parcours gagnés et les secours.

| Parcours sans retouche des positions ou PV pendant l’exécution | Résultat |
| --- | --- |
| OR005, depuis la préparation | Victoire et retour en **86 échanges**, **103 commandes acceptées**, replay identique avec ennemis actifs. |
| OR020, depuis la préparation | Victoire et retour en **85 échanges**, **99 commandes acceptées**, replay identique avec ennemis actifs. |
| OR019 sur OR005 après un échec d’alarme préparé par fixture | Horloge 70 conservée ; rendez-vous et retour en **48 échanges** ; les deux identités de l’équipe U20 restent celles du site d’origine. |
| OR019 sur OR020 après une sortie interrompue préparée par fixture | Bâti terminé, seconde étape à 2/4, panne et temps 26 conservés ; les retours en arrière du travail ou de l’horloge sont refusés. |

La régression ciblée de **11 fichiers passe 110 tests**, zéro échec, annulation ou test ignoré, en **17,551 secondes**. Les fixtures de panne, de date limite et de départ de secours sont séparées des deux victoires natives intégrales. Les parcours vérifiés ne garantissent pas la victoire de toutes les compositions ou de tous les choix tactiques.

Le lint des trois moteurs modifiés, du test V240 et du script de replay passe sans erreur ; un import inutilisé historique du registre a été retiré. La tentative de typage ciblé avec une limite de mémoire de 1 024 Mo s’est arrêtée sur une saturation mémoire, code 134. Elle n’est pas un contrôle TypeScript réussi. Le typage commun final, la recette navigateur et la publication appartiennent au rapport général V240.

Les preuves locales de cette passe figurent dans [le reçu d’assaut V240](qa/clan-war-assault-v240/verification.json). Elles ne constituent pas une mesure de FPS, une certification de fidélité artistique ou une recette interactive des pixels affichés.

## Écarts du catalogue encore ouverts

L’interférence de masque, les tourbillons de poussière et la simulation complète d’un brouillage radio ne sont pas ajoutés à OR005. L’isolement électrique et son signal temporel constituent une adaptation jouable de la situation. Le guet ne donne pas une vision omnisciente à l’adversaire et ne crée pas une garnison infinie après son alarme.

OR020 ne simule pas encore l’usure détaillée de la porte, une chaîne d’acheminement de pièces détachées ni une météo réfractive complète. Le départ d’un artisan interrompt son travail mais n’efface pas matériellement les étapes achevées ; la condition source de chantier est traduite par les travaux interrompus, le risque de perte de l’opérateur et la limite du mandat.

Les plans d’assaut restent des graphes de segments continus avec hauteur, collisions et visibilité. Ces deux géométries ne rendent pas les 300 entrées V120 jouables. Les éventuels nouveaux sprites, leur provenance et leur contrôle visuel sont documentés séparément dans la livraison générale.
