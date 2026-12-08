# SYS-02 R1E-E — Passage du joueur, retour du cotre et réception au clan

**Complément courant — 8 décembre 2026 :** le [retour H vers la coque](SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md) ajoute une expédition après réception E durable, pour **180 marques sur le solde courant**, avec une coque d’intégrité **strictement positive**, trois spécialistes disponibles et le même cotre. Le joueur rejoint physiquement sa coque ; sa route reprend après le retour du cotre vide. Le [contrat anticipé F2](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) demeure distinct et doit être payé avant le premier départ. Le bilan E ci-dessous conserve ses preuves, ses nombres de vérification et ses limites historiques ; ses mentions d’une récupération encore ouverte décrivent ce lot. SYS-02 global reste partiel.

**8 décembre 2026 — prolongement vérifié de la PR #278, conservée en brouillon.**

Le chasseur peut désormais gagner son véritable sas, parcourir à pied la liaison avec le cotre, rentrer à son bord et débarquer au Clan Ship. Son vaisseau personnel reste à la position du SOS, avec le même voyage, les mêmes avaries et le même reçu de propriété. L’arrivée du joueur ne crée pas de mouillage pour cette coque.

Cette livraison réunit les changements parallèles [F1 — intervention et embarquement réversible](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md), publiés dans `05344259c200056e8794de74a65150e330ae49f8` puis documentés dans `4a102773ac49dee165d3330ead7ab92f958598a7`, avec le nouveau transport du joueur seul. Elle conserve les contrats de [continuité précédents](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md). Les preuves de ces lots restent datées ; les nouvelles vérifications sont regroupées dans [le manifeste de ce lot](preuves-transfert-r1ee-20261208/validation.json).

## 1. Parcours jouable et sauvegarde

La console de route permet de revenir au pont quand le cotre tient un sas ouvert. Elle ne déplace pas le joueur dans la liaison. L’embarquement commence seulement lorsque le contrôleur du pont observe le chasseur au service `launch-airlock`, dans une zone praticable et à portée de ce poste.

| Étape confirmée | Présence du chasseur | Condition et conséquence |
| --- | --- | --- |
| Pont personnel | Intérieur existant | Marcher jusqu’au véritable poste du sas ; aucune observation n’est créée par le bouton de la console. |
| Transfert 0 | Seuil de la coque | Même joueur ; annulation possible à ce seuil. |
| Transfert 1 à 5 | Liaison entre les appareils | Franchissements adjacents observés ; fermeture, dépressurisation et départ refusés pendant le passage. |
| Transfert 6 | Cabine du cotre | Retour du cotre par les manœuvres existantes, après fermeture et dégagement du sas. |
| Réception 0 | Cotre arrivé au clan | L’amarrage du cotre ne vaut pas débarquement du joueur. |
| Réception 1 | Passerelle de réception | Premier franchissement à pied enregistré. |
| Réception 2 | Hangar du Clan Ship | Dernier franchissement et reçu d’accueil écrits ensemble ; reprise dans le couloir d’arrivée du hangar. |

Le mouvement est continu dans la scène. Les contrôleurs partagent les métriques du pont : vitesse de 260 unités de géométrie par seconde, empreinte du personnage, sous-pas bornés et collisions avec les parois, le mobilier et la trappe fermée. Ces unités ne prétendent pas représenter une distance canonique en mètres.

**La position persistante est le dernier seuil franchi et confirmé.** Le rechargement ne prétend pas retrouver les coordonnées intermédiaires d’une frame non sauvegardée. Un refus d’écriture ramène le personnage au dernier seuil, arrête ses commandes et lui permet de réessayer la traversée. Une direction tenue continue de fonctionner lorsque l’import de la sauvegarde reconstruit les bindings.

Sources : [géométrie du passage](../../../app/game/systems/spaceRescueWalkR1EE.ts), [contrat des observations](../../../app/game/systems/spaceRescueTransferR1EE.ts), [scène de marche](../../../app/game/SpaceRescueTransferSceneR1EE.tsx), [pont personnel](../../../app/game/ShipInterior25D.tsx).

![Reprise du joueur dans la liaison](preuves-transfert-r1ee-20261208/passage/02-passage-reprise.png)

## 2. Un seul joueur entre l’intervention F et le passage E

Les deux parcours emploient l’identité déjà publiée `rescue-player-r1ef:${owner}`. Les commandes restent dans le journal de la sortie V159 ; aucun deuxième registre persistant de passagers ou de position du joueur n’est ajouté.

F conserve son escorte, son embarquement local réversible et son repli. E peut lui succéder lorsque le joueur est réellement revenu dans sa coque, que Suture Noire a regagné le cotre et que l’escorte est terminée. Le point source F rejoué est alors restitué au contrôleur normal du pont. Le joueur doit marcher de ce point au service du sas avant d’ouvrir E.

Le scénario navigateur vérifie précisément ce raccord : le joueur F revient dans `launch-airlock` à **(600, 686), orienté vers la gauche**, puis rejoint à pied le poste **(850, 395)**. Ces coordonnées appartiennent toutes à la géométrie existante du pont ; elles ne sont pas recopiées depuis un autre repère spatial.

Une fois un passage E inscrit, F devient historique. Tout nouvel ordre F est refusé, même après annulation de E : relancer F aurait sinon replacé le joueur à son ancien ancrage de passerelle. E peut être repris après sa propre annulation. Une intervention F ayant déjà engagé son retour réservé ne permet pas de lancer E.

Dans `GameClient`, F et E retirent les autres scènes physiques du rendu. La revue d’intégration a notamment corrigé le pont personnel qui restait auparavant monté, simplement suspendu, derrière la carte pendant F. Le panneau F est également masqué dès qu’un journal E existe.

Sources : [sortie commune](../../../app/game/systems/spaceRescueSortieR1EB.ts), [présence du joueur](../../../app/game/systems/spaceRescuePresenceR1EE.ts), [raccord de session](../../../app/game/GameClient.tsx), [tests F→E](../../../tests/space-rescue-transfer-r1ee.test.mjs).

## 3. Arrivée du joueur et coque abandonnée

Le dernier pas de réception produit une transition atomique : `closed-player-rescued` dans le journal et `clanShipDocking.arrival` avec le type `rescue-cutter`, la mission et l’instance du cotre. Une moitié de cette transaction est invalide. Le writer refuse aussi un journal modifié dans son passé, une régression de checkpoint ou plusieurs nouveaux ordres réunis en une seule écriture.

Le hangar distingue cet accueil d’un amarrage personnel : il affiche le point d’arrivée du chasseur, sans silhouette de sa coque à quai, sans atelier pour cette coque et sans commande de retour vers elle. Son reçu de propriété, ses biens, ses avaries, son voyage et son SOS sont conservés.

Les services du clan restent accessibles. Les tests accomplissent notamment un vrai contrat intérieur `ship-armory-audit`, enregistrent sa récompense et permettent un réaménagement au clan. Les changements et affectations vers la coque absente restent refusés. Au conseil de guerre, le mode de commandement conserve le front stratégique, les formations et les dossiers ; les scènes qui redéploieraient personnellement le chasseur ne sont pas montées. Leurs archives existantes sont conservées.

L’occupation des trois secouristes provient exclusivement du mécanisme F publié. Une réservation valide les retire des postes et affectations incompatibles jusqu’à la fin réelle de la sortie. Les deux fins, retour à vide et réception du joueur, libèrent cette occupation. La preuve historique d’équipage reste relisible pendant leur absence.

Sources : [amarrage et accueil](../../../app/game/systems/clanShipDocking.ts), [garde de sauvegarde](../../../app/game/save.ts), [occupation commune des officiers](../../../app/game/systems/spaceRescuePresenceR1EF.ts), [résidence](../../../app/game/systems/companionResidence.ts), [conseil de guerre](../../../app/game/ClanWarPanelV85.tsx).

![Arrivée dans le hangar sans la coque personnelle](preuves-transfert-r1ee-20261208/passage/04-accueil-clan.png)

## 4. Reprise, plafonds et admission

Le retour guidé n’invente aucune marche. Quand le joueur se trouve dans la liaison, le plan attend un franchissement observé et maintient le sas ouvert. Les limites historiques de navigation et d’arrimage restent en vigueur ; une réserve distincte permet de terminer la sortie.

Le cas testé le plus long part d’un journal arrivé à 96 ordres alors que le joueur est au premier seuil de la liaison. Il termine en **27 actions**, dans la réserve de 32 : cinq pas confirmés, vingt manœuvres du cotre et deux seuils de réception. Les plafonds de 80 actions de pilotage et de 32 actions de sas sont également couverts. Les budgets et le repli F publiés sont conservés.

Les contacts hostiles et les rapports de combat en attente ne sont pas effacés par le secours. Le départ d’une autre activité, les actions à distance sur la coque et les modes du menu qui créeraient une autre présence du joueur sont refusés pendant le transport. Le joueur arrivé au clan doit attendre une récupération réelle de sa coque pour la réutiliser.

L’admission vérifie aussi le contrat existant du tribunal avant un **nouvel** embarquement. Un exilé ne peut pas commencer un transport vers un Clan Ship qui lui refuserait l’accueil, tandis que le cotre peut toujours repartir à vide. Cette vérification protège l’entrée initiale et une réentrée après annulation ; elle ne purge ni ne réécrit les anciens passages déjà enregistrés.

Une ancienne arrivée planétaire `complete` reste un historique valide. Une visite planétaire encore active ne peut pas coexister avec ce transfert. Les tests couvrent également quota refusé, lecture de confirmation défaillante, réconciliation sans double action et conflit entre onglets.

Sources : [plan de retour](../../../app/game/systems/spaceRescueSafeReturnR1E.ts), [tests de transport et limites](../../../tests/space-rescue-transfer-r1ee.test.mjs), [tests du vrai writer et de l’admission](../../../tests/space-rescue-presence-save-r1ee.test.mjs), [accès au menu](../../../app/game/systems/mainMenuModesV81.ts).

## 5. Vérifications finales locales

| Vérification | Résultat et portée |
| --- | --- |
| Suites du workflow SYS-02 | **345/345 tests**, 29 fichiers, aucun échec ni test ignoré ; 156,2 s. |
| Types des routes Next.js | Génération réussie. |
| TypeScript complet | Réussi, zéro diagnostic ; 88.23 s, exécuté seul. |
| ESLint | **45 fichiers**, zéro erreur ni avertissement ESLint ; 40.28 s. |
| Nouveau parcours E et raccord F→E | **8/8 groupes Chromium**, aucune erreur de page, aucun asset manquant, 32 empreintes de sources stables pendant le parcours. |
| Cockpit, arrimage et retours historiques | **8/8 groupes Chromium**, aucune erreur de page ; 27 sources identifiées. |
| Intervention F publiée | **4/4 groupes Chromium**, aucune erreur de page ; 19 sources identifiées. |

Le nouveau parcours navigateur couvre l’accès au sas depuis le pont par quatre passages, les collisions, la pause, la perte de focus, les commandes enfants, le refus d’écriture et le nouvel essai. Il recharge au milieu du transfert puis de la réception, observe un seul joueur, vérifie la trappe fermée et termine le retour avec 13 commandes explicites dans cette fixture. Il vérifie aussi une reprise au journal 96 et les vues de 320 px.

La régression cockpit conserve la convergence des colliers **240,8 → 120,4 → 0 px**. Le parcours F conserve ses **60 mouvements bornés**, **8 franchissements de porte** et **15 commandes de repli**. Un ancien contrôle de maintenance fondé sur la disposition textuelle d’une condition a été remplacé par le rendu du véritable hangar, hors hangar et en session temporaire.

Les harness ont tourné dans l’arbre de travail fusionné avant création du commit de publication. Leur champ `commit` identifie le HEAD local de préparation ; les empreintes `sourceSha256` et le manifeste identifient les fichiers réellement exécutés.

Les captures ont attendu les sprites et les décors du projet. Les vues de la liaison, du hangar et de leurs variantes mobiles ont été inspectées. Les rapports complets, captures et journaux sont conservés dans [le dossier de preuves](preuves-transfert-r1ee-20261208/validation.json).

### Portée exacte

Les tests de modèle fournissent des observations explicites aux réducteurs ; ce sont les parcours Chromium qui produisent les franchissements en marchant dans les composants de production. Les harness utilisent un propriétaire isolé avec les vrais imports, exports et gardes de succession. Les pannes de stockage sont injectées uniquement dans ce contexte de test.

**Ces vérifications ne constituent pas une exécution navigateur intégrale de `GameClient`.** Ses raccords ont reçu une revue de code, la compilation du projet et le lint. Les parcours existants complets, le build de production, la manette et un appareil tactile physique ne sont pas qualifiés par ce lot. La scène de passage reste un aménagement original de travail ; cette livraison ne valide pas sa fidélité artistique ou canonique.

La recette locale utilise Node **24.22.3** et Chromium **158.0.8127.0**. La CI reste sur Node **22**, utilise le workflow enrichi et archive les trois parcours. Aucun paquet ni lockfile n’a été modifié. Les résultats locaux ne sont pas des résultats GitHub Actions et ne prouvent ni fusion ni déploiement.

## 6. Reproduction et suite du travail

Les listes exactes de tests et de fichiers lint figurent dans [le workflow](../../../.github/workflows/sys02-route-return.yml) et [le manifeste](preuves-transfert-r1ee-20261208/validation.json). Après installation des dépendances verrouillées :

```bash
node node_modules/next/dist/bin/next typegen
node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/playwright-core/cli.js install --with-deps chromium
node scripts/qa-space-rescue-browser-r1e.mjs
node scripts/qa-space-rescue-intervention-browser-r1ef.mjs
node scripts/qa-space-rescue-browser-r1ee.mjs
```

Un Chromium local peut être fourni par `CHROMIUM_EXECUTABLE`. Les sorties utilisent respectivement `QA_RESCUE_OUTPUT`, `QA_RESCUE_INTERVENTION_OUTPUT` et `QA_RESCUE_PLAYER_OUTPUT`. Le typecheck complet a été exécuté seul pour respecter le budget mémoire de l’environnement.

Le transport livré couvre **le joueur seul**. La récupération ultérieure de sa coque, le remorquage, les épaves visitables, les blessés, les compagnons à évacuer, le fret, une horloge et des ressources physiques partagées restent ouverts. La capacité de remorquage du cotre demeure nulle. L’intervention F et le passage E conservent leurs contrôleurs distincts avec un raccord exclusif ; un transport accompagné de bout en bout demanderait encore son propre contrat.

**Statut : passage du joueur et réception au clan implémentés et vérifiés dans ce périmètre ; SYS-02 global toujours partiel.** Les PR #269 et #270 restent séparées, et la PR #278 reste en brouillon.
