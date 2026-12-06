# Culture yautja : perception, interlocuteurs et conséquences

## Portée de cette suite

Cette passe du 5 décembre 2026 poursuit les [corrections de chasse et de réserve](CORRECTIONS_DU_JEU_20261205_CHASSE_ET_RESERVE.md), à partir du commit `b5e594382c0dd0b690ce801d71c3596aa31cc16e` de la PR 236. Elle corrige les comportements exécutés, les informations annoncées et leur conservation dans la campagne. Les quatre captures jointes proviennent des composants existants du jeu.

Les décisions suivent les distinctions du chapitre culturel : [information perceptible](PERCEPTION_ET_FAUSSES_PISTES.md), [soin et coopération](CORPS_SOINS_ET_COMPAGNONS.md), [provenance des prises](PROVENANCE_DES_TROPHEES.md) et [relecture des créations](RELECTURE_DES_CREATIONS.md). Le tribunal, le régime de la réserve et les engagements du Paria restent les usages écrits pour cette campagne. Cette passe n'en fait pas des lois communes à tous les Yautja et n'ajoute pas de nouvel emprunt à une œuvre sans source.

## 1. Le Paria perd le contact avec une cible cachée

Le Paria du volcan utilisait la position actuelle du joueur derrière un obstacle. Son déplacement pouvait également traverser une structure. Il conserve maintenant une observation dans le système de perception existant : vue, thermique et bruit effectivement reçu. Un bruit indique son lieu d'émission ; il ne met pas à jour la position d'une personne désormais cachée.

Quand le contact direct est perdu, le Paria annule l'attaque en préparation et rejoint sa dernière position connue. Son déplacement passe par la collision du terrain. Une nouvelle observation permet de reprendre le combat. Le camouflage ne supprime pas une détection thermique justifiée, et un mur bloque aussi ce contact. La mémoire utilise le registre déjà sauvegardé des adversaires : les anciens checkpoints sans cette entrée restent lisibles.

Les engagements particuliers du combat sont conservés : le duel réglé et la purge déjà armée, y compris après la mort du boss, gardent leurs conséquences existantes. Ce contrôleur demeure au sol ; il n'ajoute ni escalade ni recherche de chemin autour des obstacles.

Deux autres erreurs de perception sont corrigées dans la chasse. Le camouflage du joueur ne réduit plus la visibilité d'un compagnon exposé. Un ennemi ne réagit plus à n'importe quel projectile proche : l'objet doit encore voler, pouvoir blesser, être perceptible et avoir une trajectoire qui approche son corps. Un projectile derrière un mur, déjà tombé, passant loin au-dessus ou s'éloignant ne suffit plus.

**Code :** [HuntCanvas](../../../app/game/HuntCanvas.tsx). **Régression :** [15 cas de perception et de reprise](../../../tests/hunt-culture-v19.test.mjs).

## 2. Les entretiens rejoignent la personne présente

Après une réaffectation du navire, les incidents du relais et du lot scellé pouvaient commencer à l'ancien poste vide de Griffe de Fer ou du Garde du Seuil. Leur entretien d'acceptation suit maintenant leur affectation réelle et exige leur présence. Les commandes du relais et du lot restent à l'emplacement de ces objets ; elles ne déménagent pas avec leur responsable.

Un nouvel entretien nomme son interlocuteur et conserve le lieu où il a eu lieu. Les anciens événements de maintenance, qui ne nommaient pas de témoin, gardent leurs octets et leurs coordonnées lors de la lecture, de l'export et de l'import. Un changement d'affectation ne réécrit pas les souvenirs.

Les paroles de retour vérifient aussi les preuves avec les mêmes lecteurs que les systèmes de progression. Une structure de données ressemblant à un contrat terminé, une résidence contradictoire ou un amarrage non établi ne suffit plus à faire annoncer un fait accompli.

**Code :** [incidents et présence](../../../app/game/systems/clanShipIncidents.ts), [dialogues du navire](../../../app/game/systems/clanShipDialogue.ts). **Régression :** [voix et positions](../../../tests/clan-ship-voices-v19.test.mjs).

## 3. Silex et Rhazor : préparer avant de prétendre avoir accueilli

Les choix préparatoires des deux compagnons racontaient une rencontre physique, un soin ou un rappel réussi alors que le transport n'avait pas eu lieu. Les textes situent désormais l'animal et décrivent le travail réellement accompli par le joueur : préparer son accueil, laisser un passage, prévoir le soin ou convenir d'un signal d'arrêt. Le refus d'une contrainte ne fait plus parler ou réagir un animal absent.

Le panneau montre ce contexte uniquement à la phase qui le justifie. Les preuves de chasse, les étapes, les identifiants et les récompenses restent ceux du système existant. Enregistrer un plan ne produit ni présence à bord, ni admission au chenil, ni amélioration de santé, ni entraînement réussi. L'accord et l'installation restent des étapes séparées.

Cette correction rend le récit des préparatifs exact. Elle ne produit pas une nouvelle scène de sauvetage, un transport pilotable ou une animation de soin.

**Code :** [résidence et textes](../../../app/game/systems/companionResidence.ts), [panneau](../../../app/game/CompanionResidencePanel.tsx). **Recette navigateur :** [script](../../../scripts/qa-culture-companions-v19-20261205.mjs), [rapport et empreintes](../../../outputs/qa-culture-v19-20261205/voices/browser/report.json).

## 4. Une évasion change réellement la population de la réserve

Une issue d'arène annonçant une évasion laissait le captif dans la liste. Elle retire maintenant exactement l'individu engagé, même si plusieurs captifs du même type sont présents. Les autres individus et compteurs restent conservés. Une simple défaite du joueur dans l'arène ne libère pas automatiquement son adversaire.

Lors d'une défense perdue, le système enlève un captif de la liste ordinaire, puis une bête native si cette liste est vide. Une ancienne intrusion encore active dans une réserve devenue vide n'annonce plus une évasion inexistante. Le panneau compte aussi les bêtes natives et propose la défense lorsqu'elles sont seules dans la réserve.

**Code :** [conséquences de fin de campagne](../../../app/game/systems/endgameV213.ts), [population et commande de défense](../../../app/game/EndgamePanelV213.tsx). **Régression :** [évasions, doublons et reprises](../../../tests/endgame-consequences-v19.test.mjs).

## 5. Le civil, le masque et le tribunal suivent le même acte

La passe précédente retirait le faux combat du civil désarmé et son gain de prestige. Le raccord de cette passe ajoute une preuve au tribunal lorsque le joueur accomplit réellement le coup mortel en portant un biomasque.

Le panneau reçoit le matériel effectivement équipé dans la campagne. Il montre ce masque et indique le relevé qui sera conservé. Sans biomasque, il ne dessine pas de masque et ne promet pas d'enregistrement. Le code local du clan reste le même ; l'absence de source ne vaut pas approbation du geste.

Le dossier est créé au moment de l'écriture confirmée, après vérification de l'état précédent et du résultat exact de la commande de mise à mort. Il décrit un civil déjà sans arme, conserve une trace du masque et n'invente aucun témoin. Une hausse isolée du compteur, un équipement ajouté après le geste ou l'import d'une vieille campagne ne produit pas cette preuve.

L'acte et le dossier forment une seule écriture. Si elle est refusée, le dernier état confirmé conserve le civil vivant et aucun dossier. Une reprise réussie enregistre une seule affaire. Deux actes distincts ont des traces distinctes ; les écritures ordinaires ne peuvent plus effacer leur compteur historique pour réutiliser un identifiant. Le remplacement explicite d'une archive conserve son chemin séparé, sans accusation rétroactive.

**Aucun verdict ni retrait d'honneur ne résulte de l'ouverture du dossier.** La peine appartient toujours au tribunal joué. Les essais vont jusqu'à une audience effective pour distinguer l'enregistrement de la preuve et l'effet du jugement. L'épargne libère le civil sans dossier et sans mérite de chasse ajouté.

**Code :** [contexte et preuve d'arène](../../../app/game/systems/endgameCampaignV213.ts), [écriture de campagne](../../../app/game/save.ts), [raccord du client](../../../app/game/GameClient.tsx), [scène de réserve](../../../app/game/EndgamePanelV213.tsx). **Régression :** [sept cas d'intégration et de tribunal](../../../tests/reserve-tribunal-culture-v19.test.mjs). **Recette navigateur :** [script](../../../scripts/qa-culture-reserve-v19-20261205.mjs), [rapport et empreintes](../../../outputs/qa-culture-v19-20261205/reserve/browser/report.json).

## Vérification de cette version

Les groupes ci-dessous se recoupent. Leurs nombres ne doivent pas être additionnés comme un total de tests uniques. Les journaux de reproduction avant correction sont conservés comme constats d'échec de l'ancienne version, pas comme résultats de la version finale.

| Groupe | Résultat et portée | Preuve |
| --- | --- | --- |
| Chasse | 123 tests réussis dans six suites : perception, contact, insertion, systèmes, mêlée et projectiles | [Journal](../../../outputs/qa-culture-v19-20261205/hunt/tests-final.log) |
| Navire et compagnons | 115 tests réussis dans six suites : dialogues, présence, incidents, trophées et résidence | [Rapport](../../../outputs/qa-culture-v19-20261205/voices/report.json), [journal](../../../outputs/qa-culture-v19-20261205/voices/tests.log) |
| Conséquences de réserve | 18 tests réussis dans cinq suites, dont évasions, capture, origines et archives | [Journal](../../../outputs/qa-culture-v19-20261205/reserve/consequences-tests.log) |
| Écriture et tribunal | 24 tests réussis : sept nouveaux cas de raccord, tribunal terrestre existant, refus/conflits de stockage et conséquences de réserve | [Journal](../../../outputs/qa-culture-v19-20261205/reserve/integration-tests.log) |
| Navigateur, réserve | 28 contrôles réussis à 1100 et 390 px : clavier, clic, toucher, masque, épargne, refus d'écriture, reprise et défense des bêtes natives | [Rapport](../../../outputs/qa-culture-v19-20261205/reserve/browser/report.json) |
| Navigateur, compagnons | 16 contrôles réussis aux mêmes largeurs : plans, choix refusé, écriture refusée, reprise et absence de bénéfice physique inventé | [Rapport](../../../outputs/qa-culture-v19-20261205/voices/browser/report.json) |

Les 44 contrôles navigateur emploient les vrais composants, réducteurs et lecteurs/écrivains de campagne. Ils ne relèvent aucune erreur JavaScript, aucune ressource manquante ni aucun débordement horizontal. Les quatre captures ont été inspectées visuellement ; les empreintes des sources sont stables pendant les parcours.

Les états de départ sont explicitement préparés. Le parcours de réserve admet des prérequis Elder et une population antérieure, puis exécute les ruches écrites, la fondation, la cession et les neuf défenses avec les réducteurs de production. Les compagnons utilisent des résultats de chasse préparés par leurs callbacks et rejoignent directement les coordonnées des postes dans la fixture. Il ne s'agit pas d'une traversée complète de `GameClient`, des régions ou du navire.

**Typage :** le programme de chasse, avec une racine, deux déclarations et 1 193 sources, passe sans diagnostic. Le contrôle final des neuf autres sources modifiées passe également sans diagnostic avec leurs imports réels ; il demande les diagnostics de ces neuf fichiers, pas ceux de toutes les dépendances. Une tentative préalable couvrant tous les diagnostics de ce second programme a été arrêtée avec le code 137 avant résultat : sa cause n'est pas établie et elle ne vaut pas compilation réussie. [Chasse](../../../outputs/qa-culture-v19-20261205/hunt/types-final.log), [neuf sources](../../../outputs/qa-culture-v19-20261205/reserve/types-final.log), [tentative interrompue](../../../outputs/qa-culture-v19-20261205/reserve/types-full-attempt.json), [script reproductible](../../../scripts/verify-culture-v19-types.mjs).

ESLint passe sur les sources, tests et scripts concernés. Le [relevé de validation](../../../outputs/qa-culture-v19-20261205/validation.json) conserve les commandes, les journaux et les empreintes finales. La relecture indépendante du raccord réserve/tribunal n'a pas trouvé de défaut matériel bloquant.

## Limites conservées pour la suite

Restent à produire ou à vérifier : le partage négocié des prises de compagnons, le pistage et le transport physique de captures sur un terrain complet, les scènes d'arrivée et de soin des animaux qui dépassent les préparatifs, la navigation autour d'obstacles complexes et la traversée de toute la campagne. Les gestes, voix, corps et animations demandent toujours leur validation artistique dédiée. Aucune mesure de performance ni compilation de production complète n'est revendiquée ici.

Cette publication complète la branche de travail de la PR 236. Elle ne signifie ni fusion dans `main`, ni déploiement public, ni certification de toute la bible.
