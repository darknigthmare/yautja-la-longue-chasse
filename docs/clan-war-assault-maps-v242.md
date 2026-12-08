# ClanWars assaut V242 — guet autonome et dernière traversée

Travail sur `feat/clan-war-rts25d-assault-art`, depuis V241 `b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab`. Cette tranche raccorde **OR015 — Sauvetage du poste isolé** et **OR009 — Dernière traversée**, puis vérifie la récupération OR019 après la fermeture d’OR009. Elle porte l’assaut à **dix géométries pour onze contrats**.

## Sources et portée culturelle

Les situations proviennent du catalogue original `app/game/systems/clanWarVariantAtlasV120.ts`, famille `original`, `canonClaim: false` :

| Contrat | Objectif source conservé | Traduction physique V242 |
| --- | --- | --- |
| CW120-A-OR-015 | Joindre une garnison encerclée et rétablir une liaison de guet ; la garnison n’est pas automatiquement recrutée. Cratère traversé par un tunnel annulaire ; gel des passerelles. | Groupe local distinct, contact au guet, réparation, propagation du message, réception au relais occidental ; passerelle gelée et tunnel de contournement. |
| CW120-A-OR-009 | Dégager une fenêtre unique pour les survivants et faire sortir les membres déclarés aptes ; l’arrière-garde ne doit pas rester sans sortie. Bassin de pompage et salle des filtres ; fermeture des grilles. | Regroupement nominatif, commande des filtres, ouverture unique, bascule des accès, retour effectif et extraction avant fermeture. |
| CW120-A-OR-019 | Récupérer les personnes laissées dehors. | Reprise du même bassin fermé, du même état matériel et des mêmes formations ; ouverture manuelle par un U20 existant, rendez-vous puis retour. |

Ces mandats, lieux, populations d’exercice, coordonnées, cadences et relations de voisinage sont des **créations locales du projet**. Ils ne constituent ni un rite canonique ni une loi morale commune à tous les Yautja. La garnison n’est pas identifiée à un personnage de la franchise. Son rôle U05 et ses capacités sont repris des règles V6 ; son identité `or015-local-guet-member-1` est créée explicitement pour cet exercice.

Une liaison confirmée ou le retour des survivants ne donne **aucune pression militaire territoriale**. Ces contrats et leur récupération restent sans annexion. Les mécanismes historiques d’XP et de fatigue de l’exercice conservent leurs propriétaires ; la garnison locale ne touche aucun XP de joueur et n’augmente pas son effectif.

## Carte d’intégration

| Contrat moteur | Propriétaire et chemin |
| --- | --- |
| État de la mission | `WarOperationsStateV115.active.assault.mapV238`, version d’archive 238 conservée, champs optionnels `liaisonV242` et `crossingV242` réservés aux nouveaux terrains. |
| Temps et mouvement | `stepAssaultV115`, un échange à la fois ; chemins `WarAssaultPositionV238`, offset sur une arête, hauteur obtenue par interpolation sur la même géométrie. |
| Commandes | Déploiement source, `commandWarAssaultNavigateV238`, `commandWarAssaultPostV238`, `requestWarAssaultRetreatV237`, extraction à 10 AP. Les boutons prévisualisent ces mêmes reducers. |
| Combat local | `warAssaultLocalActorsV242` injecte la garnison dans l’échange simultané existant ; portée, visibilité, occlusion, dégâts et couverts sont ceux du moteur. Le résultat revient dans `liaisonV242.hp`. |
| Sauvegarde | `validWarAssaultLiaisonV242`, registre V238 et contrôle monotone OR019. Les horloges, identités, étapes et pertes ne sont pas recréées par le secours. |
| Présentation | Stage V234 et dock V235 existants. Les positions, verrous, acteurs visibles et reçus proviennent de l’état réel. |
| Vérification | `scripts/qa-clan-war-assault-v242.mjs`, tests `clan-war-assault-liaison-v242.test.mjs`, lecteur et replays publics. |

Le projet reste sur son moteur TypeScript personnalisé. Aucune dépendance ou architecture de rendu n’est remplacée. Les guides utilisés sont le guide local de développement et les références `custom-engines` / `level-design` épinglées au commit `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`.

## OR015 : connaître le poste, joindre ses occupants, recevoir la liaison

Le terrain comporte la route occidentale, un relais de réception, un appui de passerelle, le raccord du guet, un accès aux occupants, une ligne de couverture orientale et un tunnel annulaire en contrebas. Le relief central est opaque. La passerelle supérieure admet **3 PC**, les sections du tunnel **6 PC**. Le gel est annoncé à l’échange **30** puis ferme la passerelle à **45** tant que les appuis ne sont pas dégagés. Une intervention U20 de trois échanges permet de préserver ou de rétablir cette voie. Le tunnel reste une alternative physique.

Le groupe local utilise le gabarit source **U05 : un membre, six PV**. Il défend sa position selon les contacts qu’il voit ; il peut tirer, recevoir des dégâts et tomber dans le même échange simultané qu’un adversaire. Il ne dispose ni d’un ordre joueur, ni d’un bouton de déploiement, ni d’un accès au roster du détachement. Sa chute ne crée pas un faux blessé appartenant au joueur. Les ennemis déployés et leurs vagues conservent leur comportement et leur budget source.

Le contrat distingue trois actes :

1. Un **U01, U05 ou U28** réellement affecté rejoint le guet et établit le contact durant **deux échanges**. Le choix du rôle ne fait apparaître aucun émissaire supplémentaire.
2. Un **U20** présent répare le raccord pendant **trois échanges**. L’achèvement produit une émission datée.
3. Après **trois échanges de propagation**, une formation doit se trouver au relais occidental et y confirmer la réception durant **deux échanges**. L’émission seule ne valide pas la mission.

Chaque intervention coûte quatre AP, occupe l’opérateur et suspend ses tirs. Le déplacement, un impact ou la présence d’un rival au poste interrompent le travail. La progression matérielle déjà réalisée reste conservée. L’accès et la sortie doivent rester dégagés : une formation arrêtée sur le raccord ou l’appui peut bloquer le retour des autres, sans que le moteur les fasse passer au travers.

Le poste indiqué au briefing et les confirmations datées ne constituent pas une vue permanente. `warAssaultLocalVisibleV242` exige une **vue actuelle d’une formation contrôlée**, avec portée et ligne de vue, pour afficher le sprite et les PV courants du guet. Hors de cette vue, le dock indique que son état actuel n’est pas observé et garde seulement les dates de contact, d’émission et de réception. Les reçus d’un impact mortel sur le groupe local ne contournent pas ce filtre de présentation.

## OR009 : une seule ouverture, tous les retours attendus

Le bassin comprend un accès supérieur initial, la commande des filtres, un point de regroupement des survivants, la grille de retour et une maintenance inférieure. Toutes les formations affectées au mandat sont enregistrées dans `requiredTeamIds`. Une réserve non déployée ne vaut pas une formation physiquement présente.

Le passage au point des survivants inscrit chaque formation dans le registre de regroupement. La commande refuse l’ouverture tant que toutes ne sont pas identifiées, vivantes et du côté des filtres. Après trois échanges de travail, la grille s’ouvre pour **54 échanges** et l’accès supérieur initial se ferme. Il faut alors revenir par la grille et payer chaque extraction avant l’échéance. L’ouverture ne peut être réarmée. Une formation attendue hors de combat ou une fermeture avant les retours requis fait échouer le mandat, avec un seul règlement.

La fenêtre de 54 échanges est un **réglage de l’exercice V242**, pas une durée citée dans le lore. Les fermetures affectent le graphe réel et les volumes opaques affichés. Une formation sur une portion devenue fermée n’est pas déplacée automatiquement vers une sortie. Si elle occupe encore le corridor de la grille, elle peut reculer vers le côté qu’elle occupe et être rejointe par ce même côté ; le centre de la porte reste infranchissable. Le secours conserve son offset exact et la fenêtre consommée.

La maintenance est réservée à une **sortie OR019 après fermeture**. Un artisan U20 réellement affecté doit atteindre la commande et travailler quatre échanges. L’ouverture de ce chemin ne change ni `openedAtElapsed`, ni `closedAtElapsed`, ni le rapport initial. Les formations isolées attendent un rendez-vous à trois unités avec ligne de vue avant de recevoir de nouveaux ordres. Les personnes revenues au premier mandat ne sont pas clonées sur le second.

## Continuité et lecteur

Les archives des anciens terrains gardent leurs champs et leur interprétation. L’ancien exercice linéaire sans carte n’est pas transformé rétroactivement en terrain V242. Les nouveaux terrains exigent leurs propres champs ; il n’existe pas de valeur par défaut qui recrée silencieusement une garnison ou une fenêtre déjà consommée. Si les règles ne contiennent pas le rôle source U05, la fabrique de garnison retourne `null`, le lancement ou la reprise d’OR015 est refusé avec un motif explicite et le lecteur rejette le champ de liaison. Aucun occupant de remplacement n’est inventé.

Le lecteur contrôle notamment :

- l’identité exacte du groupe local, le nombre de membres source et la borne réelle de ses PV ;
- le lien entre étapes achevées et dates de contact, d’émission et de réception ;
- les rôles/équipes réellement connus, l’ordre chronologique et le délai de propagation ;
- l’effectif attendu, les regroupements distincts, l’ouverture unique et la date exacte de fermeture ;
- les positions, interventions, accès et relations historiques du registre de secours.

Le secours conserve les informations historiques et ne ressuscite pas le guet. Un échec de fenêtre produit un état terminal lisible : l’état de mission est réglé, les formations restées dehors passent au registre, et le site fermé reste sauvegardable. Les contrôles portent sur la cohérence de l’archive ; ils n’authentifient pas un historique signé de chaque commande.

## Parcours natifs reproductibles

La seule fixture des parcours est la composition initiale, choisie parmi les rôles V6 existants. **Aucune modification de position, de PV, d’AP, de vague ou d’objectif** n’est effectuée ensuite. Les tests de limites qui déplacent explicitement un acteur ou changent une horloge sont séparés et annotés comme fixtures.

| Parcours public | Résultat |
| --- | --- |
| OR015, U07 + U01 + U20 | **89 échanges, 106 commandes acceptées** ; contact à 36, émission à 39, réception à 57 ; trois formations revenues ; groupe local toujours indépendant. |
| OR009, deux U07 | **65 échanges, 75 commandes acceptées** ; regroupement réel, fenêtre ouverte à 39 ; les deux retours ont lieu avant 93. |
| OR009 volontairement manqué | Les mêmes commandes ouvrent la fenêtre à 39, puis les formations attendent réellement jusqu’à **93** ; rapport de défaite, positions conservées. |
| OR019 après cette fermeture | Un U20 déjà présent dans le roster initial rejoint la maintenance, l’ouvre, contacte les deux mêmes survivants puis revient avec eux en **77 échanges** ; rapport initial inchangé. |

Chaque commande acceptée passe immédiatement le lecteur JSON. Les replays reprennent l’état initial et la même suite de commandes ; ils produisent le même résultat. Le parcours OR015 neutralise les contacts adverses effectivement arrivés avant qu’ils ne touchent le détachement ; il ne prétend donc pas démontrer des tirs adverses dans ce parcours précis. Le test de combat du guet vérifie séparément des dégâts simultanés des deux camps et la perte effective de l’occupant.

Exécution :

```sh
node scripts/qa-clan-war-assault-v242.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/clan-war-assault-liaison-v242.test.mjs
```

Les résultats détaillés sont conservés dans `docs/qa/clan-war-assault-v242/native-routes.json`, avec commandes, événements, tirs, rapports et registre du site fermé. La suite V242 compte **14 tests réussis**, dont le nouveau cas de rôle U05 absent. La régression assaut exécutée avant cet ajout comptait **142 tests réussis, zéro échec et zéro test ignoré** ; le contrôle strict et la régression commune finaux restent sous la responsabilité de l’intégration. Le lint ciblé des fichiers modifiés ne signale aucune erreur ni avertissement. La dernière vérification du lecteur inclut aussi le refus d’un contact attribué à un rôle inapte.

## Art, validation et limites

Cette tranche d’assaut réemploie les sprites U01/U05/U07/U20, les balises, les boîtiers et les verrous déjà intégrés. Elle n’ajoute pas de nouvel original graphique et ne requalifie aucune image en art validé. Les nouveaux fonds distinguent le bassin et le cratère du décor jungle générique ; leurs surfaces et biomes détaillés restent à produire. Les gestes de réparation utilisent les vrais reçus de travail U20. Le guet indépendant n’apparaît que sous observation actuelle.

Les vérifications comportementales et de sauvegarde sont distinctes de la validation de rendu. Le bundle des composants Stage/dock compile avec zéro avertissement. La recette interactive, la revue artistique humaine, la fidélité visuelle certifiée et les performances mesurées ne sont pas établies par ces tests moteur. Le raccord au propriétaire global de campagne et une population indépendante persistante au-delà du registre local de secours restent hors de cette tranche.
