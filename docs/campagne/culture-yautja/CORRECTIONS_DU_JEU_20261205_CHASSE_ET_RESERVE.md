# Culture yautja : prises, réserve et paroles du clan

## Portée et continuité

Cette passe du 5 décembre 2026 poursuit la correction du jeu à partir de `28a9230fd552076ea8c163e5cddd101fc51d84e2`, sur la branche de la PR 236. La [suite précédente](CORRECTIONS_DU_JEU_20261205_SUITE.md) existait dans la copie de travail, mais n'était pas présente sur cette branche distante. Ses 23 fichiers ont été comparés et repris dans le commit `e5ddcc5a3aa0607215e1c3ceb5c0b5f58f04f7e7` ; son arbre est identique à celui du commit local de récupération `6f5b1d8fe64a5ac119ace8d00df205f752743f75`. Les nouveaux changements décrits ici viennent ensuite.

Le travail porte sur les actes exécutés, leur affichage et leur conservation : auteur d'une prise, corps au sol, information disponible au chien, capture vivante, choix face à un captif désarmé, soin d'urgence et demandes du monde natal. Il ne certifie pas la fidélité de toutes les scènes, de tous les modèles ou de toutes les animations du projet.

Les choix de cette campagne restent situés. Le dernier coup décide ici de l'attribution enregistrée par le moteur ; cela ne devient pas une règle universelle du mérite yautja. La réserve, le tribunal et les rangs de fin de campagne gardent leurs conditions locales. Cette passe applique les distinctions déjà documentées dans [la provenance des trophées](PROVENANCE_DES_TROPHEES.md), [les perceptions](PERCEPTION_ET_FAUSSES_PISTES.md), [le soin et la coopération](CORPS_SOINS_ET_COMPAGNONS.md), [les gestes et les voix](GESTES_ET_VOIX.md) et [la relecture des créations](RELECTURE_DES_CREATIONS.md). Elle ne prétend pas avoir relu intégralement tous les films, romans ou comics.

## 1. La prise du compagnon reste la sienne

Dans la chasse Canvas, une frappe de compagnon utilisait l'entrée de dégâts du joueur. Une mise à mort par Ka’rhek ou Sa’keth pouvait donc fournir au joueur ses points, sa statistique personnelle et un corps présenté comme sa propre prise.

L'auteur de la frappe est maintenant transmis explicitement. Une mise à mort de compagnon produit une entrée nommée, sans gain personnel de mise à mort, et compte pour les objectifs collectifs prévus. La morsure du chien conserve le barème local existant, mais le rapport dit « Proie abattue par ton chien ».

Le corps reste dans le terrain, avec sa physique et sa possibilité d'être découvert par les autres ennemis. Son propriétaire suit la trace et le checkpoint. Le menu indique par exemple « prise de Ka’rhek ». **Analyser** et **Laisser sur place** restent possibles. Marquer à son nom, effacer la trace, dépecer, porter, suspendre ou prélever sont refusés tant qu'aucun partage n'a été convenu. Le validateur commun impose aussi cette règle lorsqu'une commande ne vient pas du menu.

Le jeu ne possède pas encore de scène de partage pour ces prises : aucun transfert fictif n'a été ajouté. Une archive ancienne sans auteur fiable conserve son état ; elle n'est pas réattribuée rétrospectivement.

**Code :** [HuntCanvas](../../../app/game/HuntCanvas.tsx), [menu](../../../app/game/HuntRitesMenuV77.tsx), [registre et commandes](../../../app/game/systems/ritesOfHuntV77.ts), [adaptation des corps du terrain](../../../app/game/systems/huntRitesRuntimeV77.ts).

## 2. Le chien suit une information accessible

Le chien pouvait choisir une cible cachée, connaître sa position courante et traverser des obstacles pendant le rappel ou le rabattage. Sa décision utilise désormais la visibilité réellement disponible ou une empreinte conservée. Une empreinte indique son ancien emplacement ; elle ne révèle pas la position présente d'une proie derrière un mur. Un ordre de cible exige également que le joueur puisse voir la cible.

Le déplacement du chien et la poussée de la proie passent par la collision existante. La perte de contact enlève le marqueur et interrompt l'attaque concernée. La chute du chasseur, la pause et la fin de mission arrêtent l'action du chien. La limite existante de 512 traces reconnues reste respectée, sans vider l'historique pour récompenser une piste déjà lue.

Ce contrôleur demeure au sol : aucune navigation nouvelle avec escalade ou saut n'est ajoutée. La réserve du boss au joueur provient de la règle de soutien déjà présente dans cette campagne, pas d'un interdit général de chasser en groupe.

**Code :** [comportements du chien](../../../app/game/systems/huntingHoundsV147.ts), [déplacement, perception et impacts](../../../app/game/HuntCanvas.tsx).

## 3. La réserve reçoit une capture accomplie

Le bouton de capture fondé sur une ancienne mission réussie ajoutait immédiatement un animal à la réserve. Il ouvre maintenant une rencontre au filet dans le panneau de fin de campagne. La piste conserve sa mission d'origine ; la réussite passée ne crée pas à elle seule un captif.

La rencontre est explicitement non létale : ses actions et son résultat décrivent l'immobilisation, et la commande de mise à mort n'est pas disponible. Le joueur peut libérer la proie. Le registre ne reçoit le vivant qu'après la réussite de la capture et la confirmation de son embarquement. Un abandon, une libération, une mauvaise piste ou une écriture refusée ne donne ni animal, ni trophée, ni réussite de capture. La reprise conserve la rencontre en cours et son origine.

Cette rencontre utilise le panneau existant et son moteur d'affrontement. Elle ne constitue pas un nouveau parcours de pistage dans HuntCanvas, ni un transport pilotable. L'autre entrée de capture déjà disponible sur un monde visité reste une capture jouée ; le quota des pistes de missions s'applique à l'entrée correspondante.

**Code :** [progression et capture](../../../app/game/systems/endgameV213.ts), [panneau](../../../app/game/EndgamePanelV213.tsx), [moteur des rencontres](../../../app/game/systems/earthFieldHunts.ts), [scène et commandes](../../../app/game/EarthDuelSceneV208.tsx).

## 4. Le civil désarmé n'est plus un faux adversaire

Le civil captif n'entame plus un combat armé inventé par le moteur. La scène présente directement son état désarmé et les décisions disponibles. Le laisser repartir retire le captif de l'arène. Le choix de le tuer demeure explicite dans cette branche existante, mais il n'ajoute pas une victoire de chasse à `arenaHunts` et ne débloque pas de prestige par cette voie.

Le constat défavorable conservé par cette branche reste son enregistrement local. Cette passe n'invente pas une perte automatique d'honneur ou une comparution au tribunal qui ne serait pas raccordée. Les confrontations civiles historiques encore actives reprennent au choix, en conservant blessures, archives et compteurs antérieurs.

## 5. Le soin d'urgence et les consignes ne sont plus confondus

La relecture a trouvé un écart entre le texte et les conséquences : les règles d'endurance annonçaient un bonus, mais le Second Wind déclenchait encore une perte générale de dix points d'honneur. De plus, la réparation au tribunal exigeait tous les bonus et rejetait même une règle manquée sans pénalité.

Le soin d'urgence conserve ses effets et ses coûts : un médicomp consommé, l'usage unique et le rétablissement prévu par le moteur. Son événement rapporte le soin sans ajouter une faute générale. Une mission peut toujours réserver un bonus d'endurance au retour sans Second Wind. Les restrictions de plasma sont nommées comme des consignes du clan pour la sortie concernée.

La réparation exige les objectifs requis, l'extraction et les consignes assorties d'une pénalité. Un bonus facultatif manqué ne crée plus une infraction. Les vraies pertes d'honneur et les violations non expliquées restent bloquantes ; le retour doit toujours correspondre à la peine, au propriétaire de la campagne et au départ effectivement enregistré. Les anciens résultats ne sont pas recalculés.

Vey ne promet plus un duel accepté ni une pénalité de tir lourd inexistante : sa dernière phase décrit son couteau et l'ouverture après son attaque. Le duel réglé de l'adversaire Bad Blood garde ses conséquences réelles.

**Code :** [règles et briefings](../../../app/game/data.ts), [soin dans la chasse](../../../app/game/HuntCanvas.tsx), [retour de réparation](../../../app/game/systems/tribunalReparationHuntV147.ts).

## 6. Huit chapitres parlent de gestes et de personnes

Les huit chapitres des deux circuits existants ont reçu 32 textes réécrits — motif, départ, remise et reconnaissance — et huit textes de relation. Cela représente huit chapitres existants, pas 32 nouvelles quêtes.

L'Artisane pense aux attaches et aux traces qui restent lisibles. La Soigneuse prépare le chemin de celui qui revient avec un compagnon sur l'épaule. L'Officier des quais demande des repères sous les rafales et une lecture de la côte. La Forge distingue le matériel réutilisable des marques laissées par d'autres. La Conservatrice demande les traces des Ruines et la caisse du relais extérieur ; elle ne félicite pas le joueur pour une réparation de relais qui n'a pas été jouée.

Les cartes et le carnet utilisent ces textes. Les relations ne sont plus décrites partout comme un dossier passant d'un service à l'autre. Les mots « observation » et « lecture » ne remplacent plus indistinctement un combat, une récupération ou une intervention. Les étapes, prérequis, droits d'accès, monnaies et récompenses continuent d'être validés par les systèmes existants.

**Code :** [voix et phases](../../../app/game/systems/homeworldContractNarrativeV70.ts), [cartes et carnet](../../../app/game/HomeworldContractsV68.tsx).

## Vérification

Les ensembles de tests se recoupent : leurs nombres ne doivent pas être additionnés comme un total de cas uniques.

- **Lot repris :** 265 tests réussis, après récupération des manifestes exacts nécessaires à la copie de travail.
- **Contrats et narration :** 23 tests réussis. Les changements finaux de formulation ne modifient pas les règles.
- **Réserve, rencontres terrestres et règles d'honneur :** 32 tests réussis dans la passe groupée.
- **Compagnons, chiens, corps, insertion et soins :** 124 tests réussis dans sept suites regroupées, dont l'appel réel du soin d'urgence sans perte d'honneur ni double consommation.
- **Réparation, tribunal et croisements de campagne :** 48 tests distincts réussis, répartis entre un groupe de 45 cas et trois consommateurs GameClient. La glace est débloquée par une vraie victoire de jungle dans la fixture. Le retour après Second Wind survit à l'export/import ; une consigne de plasma rompue reste bloquante.
- **Navigateur :** 16 contrôles réserve/civil, 14 contrôles menu des prises et 12 contrôles dialogues réussis, à 1100 et 390 pixels. Ce sont 42 vérifications de composants et de leurs réducteurs réels, sur des états de départ préparés ; pas une partie complète de la campagne.

Les essais navigateur couvrent le clavier, les boutons et le tactile selon le composant, la reprise de capture, le refus d'une écriture, l'absence de prestige pour le civil, les prélèvements refusés et l'analyse sans transfert de propriété. Les dialogues passent par l'acceptation, la reprise et la mise de côté ; les événements régionaux de leurs états terminés sont des fixtures explicitement déclarées. Aucune erreur JavaScript, aucune ressource manquante ni aucun débordement horizontal n'a été relevé. Les dix captures ont été produites à partir des composants du jeu, sans nouvelle illustration.

Un contrôle TypeScript global avait réussi avant les derniers ajouts. La tentative globale suivante a été arrêtée avec le code 137, sans diagnostic : elle ne vaut pas validation globale de la version finale. La qualification sémantique ciblée de la chasse, du chien et des rites passe avec zéro diagnostic : cinq racines, deux fichiers de déclarations et 1 192 sources transitives. La syntaxe et la sémantique du module de réparation passent également sans diagnostic avec le `tsconfig` du dépôt. ESLint passe sur les sources, tests et scripts de ces lots ; les journaux distinguent ces contrôles de la compilation globale.

**Preuves navigateur :** [réserve et civil](../../../outputs/qa-culture-continuation-20261205/endgame/report.json), [prises des compagnons](../../../outputs/qa-culture-continuation-20261205/rites/report.json), [paroles du clan](../../../outputs/qa-culture-continuation-20261205/voices/report.json). Chaque rapport conserve les empreintes des sources utilisées et la portée exacte de son essai.

**Journaux des tests :** [lot repris](../../../outputs/qa-culture-continuation-20261205/checks/recovered-pass17-tests.log), [contrats](../../../outputs/qa-culture-continuation-20261205/checks/contracts-tests.log), [réserve et honneur](../../../outputs/qa-culture-continuation-20261205/checks/endgame-and-honor-tests.log), [124 cas de chasse et de corps](../../../outputs/qa-culture-hunt-group-20261205/tests-final.log), [TypeScript de la chasse](../../../outputs/qa-culture-hunt-group-20261205/types-final.log), [ESLint de la chasse](../../../outputs/qa-culture-hunt-group-20261205/lint-final.log). Le [script TypeScript](../../../outputs/qa-culture-hunt-group-20261205/verify-types.mjs) permet de reproduire le contrôle ciblé.

**Réparation et intégration :** [45 tests du tribunal et des croisements](../../../outputs/qa-culture-continuation-20261205/checks/tribunal-tests.log), [trois consommateurs de départ/retour](../../../outputs/qa-culture-continuation-20261205/checks/tribunal-consumers.log), [TypeScript du module](../../../outputs/qa-culture-continuation-20261205/checks/tribunal-types.log), [ESLint du tribunal](../../../outputs/qa-culture-continuation-20261205/checks/tribunal-lint.log), [ESLint des panneaux et scripts](../../../outputs/qa-culture-continuation-20261205/checks/panels-lint.log), [relevé de validation](../../../outputs/qa-culture-continuation-20261205/checks/validation.json).

## Ce qui reste à produire ou à vérifier

- Un partage de prise réellement négocié et joué entre compagnons.
- Le pistage et le transport physique de ces captures de réserve dans un terrain complet.
- Une mission conçue spécialement pour la réparation, si le projet la souhaite ; le tribunal utilise toujours une chasse existante.
- La navigation du chien au-delà de son contrôleur au sol.
- La validation artistique des corps, armes, gestes, voix et animations, ainsi qu'une traversée complète de campagne.

Les captures schématiques de cette passe vérifient des décisions et des interfaces. Elles ne constituent pas une certification graphique ni une nouvelle série de sprites. La publication sur la branche de travail ne vaut pas fusion dans `main` ou déploiement public.
