# Culture yautja : preuves et retours, consolidation du 5 décembre 2026

## Portée et point de départ

Cette passe continue le travail de la PR #236 à partir de `28a9230fd552076ea8c163e5cddd101fc51d84e2`, sur `claude/bible-manquants-v204`. Pendant sa vérification, les commits `e5ddcc5a3aa0607215e1c3ceb5c0b5f58f04f7e7`, `b5e594382c0dd0b690ce801d71c3596aa31cc16e` puis `5bd67a483d88c836d65201027cdbaa72b83e805c` ont publié trois lots culturels sur la même branche. La consolidation conserve leurs changements et leur schéma de tribunal version 2. Elle complète le [premier rapport](CORRECTIONS_DU_JEU_20261205.md), la [suite initiale](CORRECTIONS_DU_JEU_20261205_SUITE.md), la [passe chasse et réserve](CORRECTIONS_DU_JEU_20261205_CHASSE_ET_RESERVE.md) et la [passe perception et retours](CORRECTIONS_DU_JEU_20261205_PERCEPTION_ET_RETOURS.md).

Au début de cette reprise, le lot préparé précédemment était encore local. Ses corrections de l'observation V69 et du médicomp ont été récupérées après comparaison avec leur base exacte ; leur publication concurrente a ensuite été intégrée. Les corrections de capture et d'effondrement conservent une séparation explicite entre nouvelles et anciennes simulations. Les résultats de tests de ces lots antérieurs ne sont pas additionnés aux contrôles de la présente consolidation : le code réuni est vérifié à nouveau.

Les règles décrites ici sont celles du clan et des scènes de *La Longue Chasse*. Cette passe n'apporte aucune nouvelle attestation extérieure du lore et ne généralise pas les sanctions, les rites ou les tactiques à tous les Yautja. Elle ne modifie pas les dépendances du projet.

La dernière intégration garde notamment la perception mémorisée du Paria, la présence réelle des interlocuteurs à bord, les préparations des compagnons et les conséquences de la réserve. Le nouvel enregistrement d'une mise à mort désarmée dans la réserve s'ajoute à la transaction de sauvegarde sans remplacer les contrôles du tribunal ; l'acte enregistré et le jugement restent deux étapes distinctes.

## 1. Tribunal : du fait jugé au retour de chasse

### Accusation, preuve entendue et récidive

Le tribunal distinguait déjà l'enregistrement d'un acte et son jugement. Deux raccourcis restaient dans la décision : des accusations en attente pouvaient alourdir la récidive, et une accusation dépourvue de charge pouvait aboutir à une peine.

La récidive tient maintenant compte des infractions reliées à une condamnation effectivement rendue. Une affaire encore ouverte et un acquittement ne deviennent pas des fautes établies. Un témoignage à décharge n'est pas compté à charge. Un témoin que le joueur peut appeler intervient dans la décision lorsqu'il a réellement été entendu. Sans pièce ni témoignage entendu à charge, le verdict constate l'absence de fait établi et acquitte.

### Réparation jouée

Le bouton de réparation ne se fonde plus sur l'augmentation de `missionsCompleted`. La preuve suit le parcours réel :

1. Une peine ou une reddition ouvre l'épreuve, avec sa date.
2. Le départ d'une chasse existante lie l'épreuve à la campagne, à la mission, à la tentative et à sa date de départ. Le lien est écrit avec l'arrivée planétaire.
3. Le résultat doit être une nouvelle tentative moderne acceptée par le règlement normal : réussite, objectifs requis et extraction accomplis, engagements obligatoires de la mission tenus et aucune pénalité de conduite. Les bonus facultatifs manqués ne deviennent pas des fautes.
4. Le retour fournit un reçu conservé avec les progrès de mission. La sanction reste active à ce stade.
5. Au tribunal, le joueur présente le retour. Le gel est levé une fois, sans supplément d'honneur ni seconde récompense de chasse.

Les engagements sont reconnus sous leur forme réellement émise par le Canvas, notamment les événements de type `scan`. La consolidation conserve la distinction publiée entre une consigne assortie d'une pénalité et un bonus facultatif : manquer le scan préalable de Vey ou le bonus d'endurance sur la glace ne suffit pas à faire échouer la réparation. Un résultat agrégé historique, un simple compteur, un départ antérieur à la peine, une mission échouée ou abandonnée et un rapport sans conduite vérifiable ne donnent pas de retour réussi. L'échec ou le repli n'ajoutent pas pour autant une nouvelle infraction ; une autre sortie peut remplir l'épreuve.

Une nouvelle condamnation renouvelle la preuve attendue. Une nouvelle accusation ou un acquittement ne détruisent pas un retour déjà obtenu. Le rang acquis reste conservé. Le panneau affiche le rapport attendu ou le titre de la mission recevable et désactive la présentation tant que la preuve manque.

### Sauvegarde et limites

Le départ et le résultat sont vérifiés dans leurs transactions de campagne. Un refus d'écriture conserve l'état durable précédent et permet de reprendre la demande. Les écritures ordinaires ne peuvent pas effacer un reçu, lever une peine sans sa transition ou rétablir une réparation déjà terminée. Un reçu appartenant à une autre campagne ou contredisant ses progrès est refusé à l'import.

Les anciennes peines restent lisibles sans création de preuve ni réécriture lors de la lecture. Le schéma version 2 publié reste celui du tribunal, avec la date de l'épreuve et les états de chasse active, réussie, échouée, abandonnée ou non conforme. Les peines plus anciennes acquièrent leur lien lors d'une nouvelle sortie. La reprise d'une chasse peut remplacer son identifiant technique ; la mission, la tentative et la date du départ lié restent les repères de l'épreuve.

Ce raccord utilise les missions existantes. Il ne crée ni une mission spéciale de réparation, ni des traques dynamiques d'Enforcers, ni le rôle complet de juge pour le joueur.

**Code :** [tribunal](../../../app/game/systems/honorTribunalV147.ts), [raccord de campagne](../../../app/game/systems/tribunalReparationSaveV147.ts), [sauvegarde](../../../app/game/save.ts), [départ et retour](../../../app/game/GameClient.tsx), [panneau](../../../app/game/HonorTribunalPanelV147.tsx).

## 2. Compagnons, ordre, soin et reprise

### Le chien porte son propre coup

La morsure utilisait le même libellé de mise à mort que l'arme du joueur. Le Canvas transmet maintenant la source `hound` au règlement de la prise. Le coup réellement décisif détermine le libellé, même si le joueur ou le chien avaient déjà blessé l'adversaire. La garde de mort empêche le second paiement d'une proie déjà abattue.

Le barème des prises du chien et leurs effets sur l'intégrité anatomique sont conservés. Les revendications publiées dans le lot concurrent restent distinctes : le corps d'une proie abattue par un compagnon garde son auteur, ne donne pas une mise à mort personnelle au joueur et ne peut pas être prélevé comme sa propriété sans le partage prévu. Une victoire n'est pas appelée duel en raison de la seule technique employée. La restriction des attaques du chien contre les cibles principales reste une règle de combat de cette campagne.

### Reprendre sans faire disparaître ni guérir le compagnon

Une reprise à froid restaure les ordres, la cible, la santé et les délais du chien enregistrés. Une relance à un checkpoint dans la même chasse conserve au contraire la blessure ou la mort survenue depuis ce point ; elle ne cumule pas les ordres et marques de la tentative annulée. La relance avant le premier checkpoint réattache le compagnon, qui pouvait auparavant disparaître.

Un snapshot invalide, de version inconnue ou appartenant à un autre chien ne devient pas un animal neuf en bonne santé. Un chien dont la santé est sous le seuil de blessure se rappelle et cesse d'attaquer.

### Un soin respecte la consigne

Le médicomp ne transforme plus automatiquement « tenir la position » en « suivre ». Un compagnon actif ou relevé conserve l'ordre qu'il avait reçu. Les tests exercent les quatre combinaisons actif/à terre et tenir/suivre, puis les déplacements réels et la sauvegarde du compagnon soigné.

**Code :** [Canvas de chasse](../../../app/game/HuntCanvas.tsx), [chiens](../../../app/game/systems/huntingHoundsV147.ts), [compagnons d'insertion](../../../app/game/systems/huntInsertion.ts).

## 3. Monde natal : capture, auteur de la prise et effondrement

### Nouvelles règles, anciens journaux préservés

Les nouvelles traversées portent explicitement `rulesVersion: 2`. Les journaux sans ce champ conservent leur simulation historique. La correction ne réinterprète donc pas rétroactivement leurs attaques, captures ou récompenses. Les validateurs refusent les versions futures et les journaux d'ordres incohérents.

Dans les traversées V2, les ordres donnés au chien sont consignés avec leur tick et leur ordre exact, y compris un rappel saisi juste avant le retour. Le règlement rejoue les mêmes commandes que la scène. L'auteur de chaque prise est le premier participant dont le coup franchit zéro point de vie : joueur, chien, recrue ou patrouille. Les dégâts et leur ordre ne sont pas rééquilibrés par cette correction.

Le compteur affiché inclut aussi les bêtes abattues par le chien dans les hardes. Il reste à zéro pour une capture vivante seule. Le journal, le compteur et le rapport de retour décrivent ainsi la même prise.

### Capturer vivant

Une capture produit un événement `enemy-captured` et le message « Capture vivante au filet ». Elle n'ajoute ni une mise à mort, ni un trophée de mort, ni son honneur. Le filet consomme son délai de récupération ; une seule interaction ne capture plus deux créatures proches.

Le catalogue doit autoriser explicitement la capture de faune. Les groupes `ruines-badbloods` et `rivage-houle` ne peuvent plus être envoyés dans la réserve animale par les nouvelles traversées. Leurs exceptions anciennes restent dans le chemin de rejeu historique, sans être étendues aux nouvelles sorties. Cette restriction concerne la réserve de faune, sans conclure que tout scénario de captivité d'un Yautja serait impossible.

### Arrêter la scène au moment de l'effondrement

Après un coup fatal, la simulation V2 ne laisse plus le chasseur riposter, capturer, interagir ou se reposer dans la même étape. Un danger naturel ou un choc fatal déclenche également le retour de sécurité. Les commandes du chien ne sont plus acceptées après cet effondrement.

### Un trajet, un règlement durable

La relecture du consommateur a révélé un défaut supplémentaire : la porte d'une région réglait d'abord la traversée, puis vérifiait l'admission. Une porte refusée laissait donc le joueur continuer avec le même relevé, tandis que chaque tentative créait une nouvelle identité de règlement. Les récompenses pouvaient être attribuées plusieurs fois et l'usure de l'engin faisait l'objet d'une autre écriture.

L'identité est maintenant créée au départ et conservée jusqu'au retour. L'admission régionale est vérifiée avant tout règlement. Une porte refusée ne consomme rien et le trajet continue ; une entrée autorisée enregistre la région, les récompenses, le lien ou la blessure du chien, la réserve et l'usure de l'engin ou de la monture dans une seule écriture. Un rappel du même retour reconnaît le reçu déjà durable avant de comparer la révision du registre, qui a naturellement avancé lors du premier succès.

Si l'écriture n'est pas confirmée, la scène se met en pause et conserve le relevé exact, avec sa date de fin. Le bouton de reprise soumet cette même demande. Elle ne continue pas à accumuler des gestes pendant l'incertitude. Une porte simplement fermée reste distincte d'un retour qui attend sa sauvegarde.

La scène montée reçoit également l'endurance et l'état issus de la fatigue et de la blessure réelles de la monture, comme le rejeu qui établit son règlement. La correction n'ajoute pas une sauvegarde de la position au milieu des traversées.

**Code :** [simulation](../../../app/game/systems/homeworldOpenWorldV225.ts), [catalogue](../../../app/game/systems/openWorldLifeV227.ts), [composant joué](../../../app/game/HomeworldOpenWorldV225.tsx), [départ aux Forges](../../../app/game/MobilityGarage.tsx), [préparation du règlement](../../../app/game/systems/openTravelSettlementV229.ts), [transaction et accès régional](../../../app/game/GameClient.tsx).

## 4. Le novice doit réellement observer

L'épreuve « Suivre sans être vu » créditait les demi-tours accomplis par le vétéran pendant que le novice se trouvait ailleurs. L'arrivée tardive au poste suffisait à récupérer ce compteur global.

Les nouveaux départs portent `observationRules: 1`. Un demi-tour compte sur l'instant où il est accompli, lorsque le novice est immobile au poste, tourné vers le vétéran et maintient Interaction. Le temps passé à observer reste requis. Le premier demi-tour réellement vu provoque un checkpoint immédiat, avant que le personnage puisse quitter le poste.

Le validateur refuse de changer cette règle au milieu d'une campagne ou d'ajouter un demi-tour observé sans mouvement correspondant du vétéran. Les campagnes anciennes gardent l'absence du champ, leurs règles et leurs reçus. L'instruction affichée explique le geste attendu pour les nouveaux départs.

**Code :** [terrain V69](../../../app/game/systems/firstHuntSoloV69.ts), [validation de campagne](../../../app/game/systems/campaignSoloV69.ts). La scène existante consomme déjà le déclencheur de checkpoint immédiat et le texte d'objectif ; aucun rite ni rang supplémentaire n'est attribué.

## 5. Vérification et limites de la recette

Le bilan consolidé et les commandes de reproduction sont consignés dans [le dossier de recette](../../qa/culture-20261205-suite/README.md). Les captures et rapports navigateur précisent les scènes préparées, les gestes joués, les tailles d'écran et les empreintes des sources utilisées.

Le lot final donne **459 tests natifs réussis sur 459, dans 34 fichiers, sans échec ni test ignoré**, sur l'arbre de travail issu de `HEAD` `9ebdb7737929b49621e655a0ea26a3017365702d` et de la fusion de `5bd67a483d88c836d65201027cdbaa72b83e805c`. Les sources sont restées identiques pendant l'exécution. Le [rapport natif](../../qa/culture-20261205-suite/native-verification.json) conserve la commande exacte, reprise dans le dossier de recette, et le bilan détaillé ; la [sortie complète](../../qa/culture-20261205-suite/native-tests.log) reste disponible. Les lots antérieurs de 304 puis 368 tests ne sont pas additionnés à ce résultat.

Les trois recettes navigateur ont été rejouées séquentiellement sur cet arbre intégré : **17 scénarios réussis sur 17 et 26 captures**. Le [contrôle agrégé](../../qa/culture-20261205-suite/browser-verification-5bd67a.json) compare les empreintes de **445 sources uniques et des 26 captures**, sans différence. Les parcours ne présentent aucune erreur JavaScript ou HTTP ni débordement horizontal. Le tribunal compte 6 scénarios, le monde natal 5 et les retours de traversée 6.

La recette tribunal monte le vrai panneau React et les réducteurs de production. Elle joue les étapes du procès, la présentation et le rechargement. Le départ et le combat de la mission sont préparés dans cette fixture ; leurs transactions sont exercées séparément par les vrais callbacks extraits de `GameClient`.

La recette du monde natal monte le vrai composant et utilise le clavier. Les rencontres de capture et d'effondrement sont préparées ; le parcours du chien part des Forges. Les tests natifs vérifient en complément le rejeu, les sauvegardes refusées/reprises et les anciens contrats de simulation.

La recette de retour utilise le vrai composant, la préparation du règlement et le writer de sauvegarde du jeu. Elle exerce les portes refusées sans règlement, la continuation du trajet et la reprise d'un relevé figé après refus de quota ou de confirmation par relecture. `GameClient` et `MobilityGarage` ne sont pas montés par cette fixture navigateur ; les vrais callbacks et leur persistance sont exercés par les suites natives.

Le **contrôle TypeScript global a réussi sans diagnostic, avec un code de sortie 0**, sur cet arbre intégré et le `tsconfig` du dépôt. Le [rapport TypeScript](../../qa/culture-20261205-suite/typecheck-verification.json) consigne la commande exacte `node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit`, la durée de 86,913 secondes et la vérification des 1 975 sources inchangées.

**ESLint a validé 69 des 70 fichiers modifiés concernés, sans diagnostic sur ces 69 fichiers et sans changement des sources.** Seul `app/game/GameClient.tsx` reste non validé par ESLint : le processus s'est interrompu avec `JavaScript heap out of memory`. Le [rapport ESLint](../../qa/culture-20261205-suite/lint-verification.json) et les traces des tentatives conservent cette limite ; aucune réussite ESLint intégrale n'est annoncée. `git diff --check 5bd67a4` n'a signalé aucune erreur. Les rapports historiques des lots distants sont conservés séparément.

Ces contrôles ne constituent ni un parcours complet de la campagne, ni une validation artistique générale, ni une mesure sur téléphone physique. Aucune nouvelle planche de sprites, animation ou interprétation canonique n'est déclarée livrée ici.
