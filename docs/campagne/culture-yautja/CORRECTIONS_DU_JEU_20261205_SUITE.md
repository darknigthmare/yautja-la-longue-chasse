# Culture yautja : suite des corrections du 5 décembre 2026

## Portée de cette passe

Cette suite part de `28a9230fd552076ea8c163e5cddd101fc51d84e2`, après la [première passe du 5 décembre](CORRECTIONS_DU_JEU_20261205.md). Elle corrige les actes réellement exécutés dans la formation, le soin, la traversée et le tribunal. Elle conserve les chasses, les combats, les choix et les partenaires de la campagne.

Le correctif touche onze fichiers de production et huit fichiers de tests, dont deux nouveaux tests et un nouveau module de réparation. Quatre documents relient ces changements à la bible principale, à son index culturel et aux critères de relecture. Aucune dépendance n'est modifiée.

Les décisions décrites ici sont celles du jeu et de son clan. Le dernier coup, le partage d'une prise, le traitement d'un captif ou l'épreuve de réparation ne deviennent pas des lois universelles de l'espèce. Le travail applique les distinctions déjà documentées dans la bible : [acte, propriété et mérite](PROVENANCE_DES_TROPHEES.md), [soin et coopération](CORPS_SOINS_ET_COMPAGNONS.md), [enseignement](ENSEIGNER_PAR_L_EXEMPLE.md), [information accessible](PERCEPTION_ET_FAUSSES_PISTES.md) et [relecture des créations](RELECTURE_DES_CREATIONS.md). Aucune nouvelle lecture intégrale des films, romans ou comics n'est revendiquée par cette passe de code.

## 1. Le novice doit avoir vu le mouvement

Dans la formation V69, le reçu « deux demi-tours observés » reprenait le compteur global du vétéran. Il suffisait d'attendre ailleurs pendant ses demi-tours, puis de rejoindre le poste et maintenir Interaction : la leçon pouvait reconnaître deux observations qui n'avaient pas eu lieu.

Pour les nouveaux départs, un demi-tour compte au moment où il se produit, lorsque le novice observe immobile au poste et regarde vers le vétéran. Le premier mouvement reconnu provoque immédiatement un checkpoint ; le second fournit le reçu final lorsque la durée d'observation est également atteinte. La consigne décrit cette action. Le contrôle de campagne empêche de changer de règle au milieu de l'exercice.

Les checkpoints historiques sans le marqueur `observationRules` gardent leur fonctionnement et leurs reçus. Ils ne perdent ni étape ni rang. L'import vérifie les nouvelles données au lieu de les attribuer silencieusement aux anciennes scènes.

**Code :** [moteur V69](../../../app/game/systems/firstHuntSoloV69.ts), [validation de campagne](../../../app/game/systems/campaignSoloV69.ts).

## 2. Soigner respecte la consigne du partenaire

Le médicomp remplaçait l'ordre `hold` par `follow`, même lorsque le partenaire avait seulement été blessé et tenait volontairement sa position. Le soin conserve maintenant la consigne existante, pour un compagnon actif comme pour un compagnon relevé après incapacité. Un ordre explicite de suivi le remet normalement en mouvement.

Cette correction n'ajoute pas une interdiction yautja d'être soigné ou aidé. Elle distingue le soin du changement de tâche. La position et le comportement obtenus survivent à la sérialisation et à la reprise de la chasse. Une ancienne archive ayant déjà enregistré `follow` reste telle quelle : la consigne perdue ne peut pas être reconstituée avec certitude.

**Code :** [insertion et compagnons](../../../app/game/systems/huntInsertion.ts). Les validations existantes de résidence, extraction, rapatriement et soin au navire ont également été exercées ; aucun nouveau défaut établi n'a justifié de les réécrire.

## 3. Capturer vivant ne signifie pas abattre

Le filet utilisé pour alimenter la réserve de faune considérait les cibles sans capacité définie comme capturables. Le camp historique `ruines-badbloods` pouvait donc livrer ses Yautja au registre des bêtes ; la houle du léviathan pouvait aussi entrer dans cette catégorie.

Le moteur exige maintenant une capacité de capture positive du catalogue. Ce camp yautja et la houle sont explicitement exclus. Les bêtes admissibles conservent leurs conditions de blessure, de fuite et de portée. Une action capture une cible, avec le délai prévu, au lieu de prendre plusieurs animaux simultanément.

Cette restriction concerne le **filet de la réserve de faune**. Elle ne pose pas un interdit général de faire prisonnier un Yautja. Une arrestation, une détention ou un sauvetage demanderait sa propre scène et ses conséquences.

La capture dispose d'un événement distinct : l'écran annonce « immobilisé vivant dans le filet ». Il n'ajoute plus « abattu » au message de capture et ne crée pas une mise à mort ou un trophée correspondant. Le retour conserve la suite existante : placer l'animal dans la réserve détenue, ou le relâcher si le joueur ne possède pas cette réserve.

**Code :** [catalogue](../../../app/game/systems/openWorldLifeV227.ts), [moteur de traversée](../../../app/game/systems/homeworldOpenWorldV225.ts), [écran et clavier](../../../app/game/HomeworldOpenWorldV225.tsx).

## 4. Le mérite suit l'auteur réel de la prise

La traversée additionnait les dégâts du joueur, du chien, des recrues et des patrouilles avant de déterminer l'auteur. Une recrue pouvait terminer une cible laissée à une fraction de vie par le joueur sans recevoir ce crédit. À l'inverse, une morsure fatale pouvait être réattribuée à un soutien traité ensuite dans le même pas.

Les impacts sont maintenant appliqués dans leur ordre déterministe de simulation. Le premier impact fatal fixe l'auteur ; les suivants ne frappent plus un cadavre. L'annonce et le registre `takes` conservent la même attribution jusqu'au règlement et au rechargement.

Le barème existant de V229 demeure local : une prise du joueur ou de son chien peut fournir le trophée prévu ; une prise de recrue relève du partage de matériaux et ne devient pas un exploit personnel. L'auteur, l'aide fournie, la propriété de la pièce et le partage doivent rester distingués dans les prochaines créations. Aucun ancien trophée n'a été requalifié à partir d'une provenance insuffisante.

## 5. Le rapport conserve les ordres du chien

Les touches de commande changeaient son comportement en direct, mais le relevé de déplacement ne conservait pas ces ordres. Au retour, le rejeu pouvait laisser le chien au rappel initial et perdre son travail réel.

L'extension optionnelle `houndOrders` enregistre le pas et l'ordre effectivement donné. Le même système applique les commandes en direct et au rejeu, dans leur ordre, y compris le dernier ordre donné juste avant le retour. Les conditions de lien et les ordres connus restent contrôlés. Les anciens relevés sans cette extension restent lisibles et ne reçoivent aucun ordre inventé.

Les hardes V225 utilisent leur compteur existant `hound.down`, distinct des prises combattantes `takes`. Leur travail compte pour le lien au chien. Cette passe n'invente pas de nouveau barème de trophées pour ces hardes.

**Code :** [relevé et rejeu](../../../app/game/systems/homeworldOpenWorldV225.ts), [commande du composant](../../../app/game/HomeworldOpenWorldV225.tsx). Le [règlement V229](../../../app/game/systems/homeworldWildsV229.ts) est exercé sans modification.

## 6. La chute interrompt l'action

Après une attaque fatale, le pas de simulation pouvait encore appliquer une riposte puis une interaction. À proximité d'un village, cela permettait de se reposer et de récupérer sa santé après l'événement d'effondrement. Un danger naturel pouvait aussi faire tomber la santé à zéro sans émettre le retour attendu.

L'effondrement interrompt désormais le pas avant la riposte et la halte. Les dangers naturels déclenchent eux aussi l'événement prévu. Les commandes du chien ne sont plus ajoutées après la chute. La règle de secours existante reste inchangée : l'écran demande le retour et annonce que les siens ramènent le chasseur. Aucun nouvel interdit moral ni mort permanente n'est ajouté.

## 7. Une accusation en attente n'est pas une récidive établie

Le barème de l'abandon de matériel ou d'un frère tombé distingue le premier blâme de la répétition jugée. Le moteur comptait pourtant les dossiers antérieurs sans verdict comme des précédents établis : l'absence de verdict passait le contrôle « différent d'un acquittement ».

Il exige maintenant un véritable verdict, lié au dossier antérieur et différent d'un acquittement. Deux accusations encore en attente ne s'aggravent plus mutuellement. Un acquittement ou une référence à un verdict absent n'établit pas non plus de répétition. Les verdicts déjà archivés ne sont pas recalculés rétroactivement.

**Code :** [barème et délibération du tribunal](../../../app/game/systems/honorTribunalV147.ts).

## 8. Réparer demande un départ et un retour reconnaissables

L'ancienne épreuve acceptait une hausse de `statistics.missionsCompleted`. Ce compteur ne distinguait ni la chasse accomplie pour cette peine, ni son départ, ni ses consignes. Un simple succès supplémentaire pouvait lever le gel.

**Choix de campagne désormais réalisé :** le prochain départ engagé après la peine lie une chasse existante à l'épreuve. Son succès doit avoir été accepté par le règlement de mission, avec les objectifs requis, l'extraction et les consignes annoncées au briefing. Les événements précis de ces consignes doivent être présents et favorables ; l'absence de violation dans un rapport vide ne suffit pas. Le scan déjà produit par le moteur est reconnu comme tel.

| Étape | Comportement |
| --- | --- |
| Peine prononcée ou reddition acceptée | Rang gelé, épreuve ouverte, aucun exploit déduit des anciens compteurs. |
| Départ confirmé | Propriétaire de campagne, mission, tentative, réussites antérieures et heure du départ conservés dans la même écriture que l'arrivée planétaire. |
| Suspension et reprise | L'heure de départ demeure l'identité stable, même si le bail technique de la chasse change. |
| Échec ou repli | Issue conservée, peine inchangée, nouvelle tentative possible ; aucune infraction supplémentaire n'est inventée. |
| Succès avec consigne rompue ou absente | La chasse reste réussie dans la campagne, mais son retour ne valide pas cette épreuve. |
| Succès conforme et règlement accepté | Retour recevable, encore à présenter devant le tribunal. Un autre départ ne l'efface pas. |
| Présentation et écriture confirmée | Gel levé ; pour l'exilé ayant fait sa reddition, retour au clan et unique seconde chance consommée. |
| Écriture refusée | Pas d'annonce de réparation accomplie ; l'état confirmé est conservé et la tentative peut être reprise. |

Le format du tribunal passe à **v2**. La migration v1 conserve actes, verdicts et réparations déjà terminées. Une réparation ancienne encore ouverte attend une nouvelle chasse tracée : son compteur historique ne permet pas de reconstituer la conduite. Un reçu v2 incompatible avec le propriétaire ou la progression est refusé. Une peine endommagée ne doit pas être supprimée par le normaliseur, car cela effacerait aussi son gel.

Ce raccord réutilise les missions existantes. Il ne livre pas une carte ni un boss de réparation spécialement écrits. Les enquêtes des Enforcers, une faction Rogue complète et le rôle de juge du joueur restent des périmètres distincts. L'épreuve est un usage du clan jouable, pas une affirmation nouvelle sur tous les Yautja.

**Code :** [départ et retour de réparation](../../../app/game/systems/tribunalReparationHuntV147.ts), [tribunal](../../../app/game/systems/honorTribunalV147.ts), [panneau](../../../app/game/HonorTribunalPanelV147.tsx), [consommateurs de départ et de retour](../../../app/game/GameClient.tsx), [import et écriture](../../../app/game/save.ts).

## 9. Vérification

Les suites ci-dessous totalisent **265 tests distincts réussis**, sans compter les répétitions d'un même cas pendant la correction. Les défauts du soin et de la récidive ont d'abord été reproduits par un test en échec. La formation a été reproduite dans le vrai moteur ; les cas de traversée suivent le moteur jusqu'au règlement et au registre rechargé.

| Groupe | Tests réussis | Parcours exercés |
| --- | --- | --- |
| Compagnons, insertion, résidence et retour | 107 | Soin actif ou après incapacité, tenir/suivre, reprise réelle, blessures, disponibilité et transactions de retour. |
| Formation V69 | 24 | Observation présente ou absente, orientation, checkpoint immédiat, cadence du composant, parcours complet, import historique, refus d'écriture et reprise. |
| Traversée et terres sauvages | 24 | Capture et relâche, auteur causal, contribution du chien, relevé/rejeu, effondrement, règlement unique et rechargement. |
| Tribunal, départ/retour, dossiers Terre et sauvegardes de chasse | 110 | Procès, absence de fausse récidive, réparation liée à la sortie, règles précises, échec/repli, quotas, présentation, migration, versions futures, propriétaire et reprise. |

Le contrôle **TypeScript global** passe sans diagnostic. **ESLint** passe sur les 19 fichiers JS/TS/TSX modifiés. Le panneau tribunal a été contrôlé à 1100 et 390 px : attente, départ, retour non recevable, retour conforme avec événement de scan, écriture refusée puis acceptée et rechargement. Les trois parcours navigateur de traversée couvrent la capture, la chute et le chien depuis les Forges. Aucun avertissement d'hydratation du tribunal, aucune erreur JavaScript et aucun débordement horizontal constatés dans ces recettes.

Commandes de reproduction depuis la racine du dépôt :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-insertion.test.mjs tests/planet-insertion.test.mjs tests/companion-residence.test.mjs tests/clan-ship-return-escort.test.mjs tests/clan-ship-return-escort-save.test.mjs tests/clan-ship-return-escort-ui.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/first-hunt-solo-v69.test.mjs tests/campaign-solo-v69.test.mjs tests/solo-save-v69.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-wilds-culture-v17.test.mjs tests/homeworld-wilds-v229.test.mjs tests/open-world-life-v227.test.mjs tests/homeworld-open-world-v225.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/honor-tribunal-v147.test.mjs tests/tribunal-reparation-hunt-v147.test.mjs tests/game-client-ship-flow.test.mjs tests/earth-hunt-tribunal.test.mjs tests/honor-sources-v169.test.mjs tests/active-hunt-ownership.test.mjs
node --max-old-space-size=6144 node_modules/typescript/bin/tsc --noEmit --incremental false
```

Les recettes navigateur montent les vrais composants. Le tribunal est rendu côté serveur puis hydraté ; les retours de mission y sont des fixtures déclarées avec les fonctions de règlement réelles. HuntCanvas n'a pas été joué au cours de cette recette. Les contrôles de capture et d'effondrement utilisent un état de départ ciblé ; le parcours du chien commence normalement aux Forges et compare le relevé produit à son rejeu.

Ces vérifications ne constituent pas une partie complète de toute la campagne ni une validation artistique générale. Les animations de boiterie, une médecine détaillée et une mission de réparation dédiée ne sont pas créées ici.

## 10. Consignes pour les prochaines créations

Avant d'attribuer une observation, vérifier le moment où le personnage regarde et ce qu'il peut réellement voir. Avant d'attribuer une prise, distinguer le coup fatal, les soutiens, le transport et la propriété finale. Avant de modifier le comportement d'un partenaire, vérifier si l'action donnée est un soin, un signal ou un nouvel ordre.

Une capture conserve la cible vivante et doit avoir une suite adaptée à sa nature. Une chute doit atteindre les commandes encore actives dans ce pas. Un jugement exige un acte et son traitement par l'autorité concernée ; ni une accusation ouverte ni une simple jauge ne suffisent à fabriquer son histoire.

Pour une épreuve, suivre le départ, l'action exigée, son issue et le retour. Le récit final doit décrire ce parcours, y compris après suspension, import ou écriture refusée. Ces contrôles servent les scènes et leurs conséquences ; ils ne demandent pas de transformer chaque quête en collecte de preuves administratives.
