# Quêtes et voix du clan — avenant du 9 novembre 2026

Base de travail : `19317af4f6cf05532a8ba56dbfe8f56fc4b225d9`, après les PR 128, 129 et 130. Cet avenant complète la bible ; il ne réécrit pas les reçus historiques et ne clôt pas le registre général.

## Ce qui change réellement dans ce lot

Les douze opérations du Clan Ship gardent leurs identifiants, conditions, lieux, séquences d’actions, scores, scans et récompenses. Leurs briefings, plusieurs objectifs et les présentations des six contacts sont réécrits. Les trois incidents et le retour du Berceau reçoivent la même passe. Le relevé exact avant/après est dans la feuille **Reecritures** du [classeur publié](../../production/quetes-vivantes-20261109/Yautja_Quetes_Vivantes_Bible_20261109.xlsx).

OPS-B05 reçoit un premier système de conversation dans le panneau natif d’équipage : quatre sujets, six interlocuteurs et cinquante répliques écrites. Il lit les opérations et les affectations existantes ; il ne crée ni progression de relation ni deuxième sauvegarde. Le sujet choisi est local à l’interface. Aucun dialogue ne donne de preuve, de marques, de rang, de recrue ou de quartier.

La conversation exige le contexte de bord et le poste réel de l’interlocuteur. Le panneau conserve son accès physique existant. Un portrait dans le répertoire n’est pas une présence : réserve, transfert, indisponibilité et dossiers invalides ne produisent pas une voix à distance. Les deux témoins de C37 parlent de l’audience lorsqu’ils sont réellement réunis dans la galerie, puis retrouvent leur poste après sa clôture.

Les retours distinguent victoire, défaite et repli d’un engagement spatial **réellement terminé** dans le moteur. Une victoire archivée reste consultable après l’acceptation d’une autre opération. Aucun résultat de chasse au sol, blessé, mort ou trophée n’est inventé à partir de ce rapport tactique.

## Règle d’écriture applicable à la suite

Une quête commence par quelqu’un qui veut quelque chose, et par une situation observable. Le personnage ne récite pas le fonctionnement de la sauvegarde. Son vocabulaire dépend de son rôle, de sa personnalité et de ce qu’il sait réellement.

- Donner une raison concrète à chaque geste : empêcher une prise dangereuse de sortir du sas, reconnaître une arme confiée, dégager le retour des blessés, cacher une route de chasse, distinguer le tueur de celui qui ramène le coffre.
- Ne pas remplacer le jargon administratif par du faux rituel omniprésent. Une pièce défectueuse reste une pièce ; chaque réparation n’est pas une épreuve sacrée. Les termes de navigation, d’analyse du biomask, de confinement et d’énergie restent légitimes lorsqu’ils désignent une technologie présente.
- Réserver « audit », « contrôle de version », « validation », « état persistant », « workflow » et les identifiants de production aux documents et aux erreurs techniques explicites. Ne pas les faire prononcer par un personnage pour expliquer son désir.
- Montrer la conséquence que le moteur sait produire. Une préparation de route ne devient pas une escorte simplement parce que son texte la raconte. Une conclusion de provenance ne devient pas une nouvelle chasse ; une conversation ne change pas l’affectation.
- Garder les personnages capables de douter, de refuser, de céder sur un point ou de reconnaître un autre chasseur. Ne pas rendre toute la race charitable, sadique ou soumise à un seul code présenté comme universel.
- Une réplique longue n’est pas nécessairement plus vivante. Les réponses ne doivent pas toutes employer « sang », « honneur », « trace » ou une métaphore. Une remarque sèche sur une arme ou une place encombrée suffit parfois.

## Six voix, six préoccupations

| Interlocuteur | Préoccupation propre | Façon de parler | À éviter |
| --- | --- | --- | --- |
| Balafre de Cendre | Préparer le geste qui manque et transmettre sans chasser à la place du joueur | Direct, critique, attaché à sa propre chasse | Un maître qui récite une morale à chaque phrase |
| Veille des Astres | Garder une approche et une route de retour utilisables | Précise, patiente, attentive au départ suivant | Une console qui annonce des statistiques |
| Griffe de Fer | Savoir qui a porté une arme et ce qui restait au dernier tir | Concret, exigeant, peu impressionné par la seule puissance | Un gestionnaire d’inventaire moderne |
| Trace Froide | Conserver les images qui contredisent le récit facile | Observateur, prudent avant d’accuser | Un juge omniscient ou un distributeur d’indices gratuits |
| Suture Noire | Avoir des outils et un passage prêts quand les chasseurs reviennent | Tranchante, pratique, hostile à la blessure cachée | Une infirmière humaine générique ou une guérisseuse miraculeuse |
| Garde du Seuil | Savoir ce qui franchit le sas avec une prise | Bref, méfiant, attentif aux verrous | Des aphorismes systématiques sur les portes |

### Les échanges au poste, du premier travail à la Veille Partagée

Au même râtelier, Griffe de Fer commence par demander au joueur de retrouver les porteurs des armes. Quand les marques concordent, il peut lui demander de veiller sur les armes de son cercle. Aux archives, Trace Froide a déjà chassé sur Oseris-IV. Il demande de nouveaux relevés parce que la proie d’aujourd’hui a pu prendre d’autres passages. Lorsqu’il propose ses services, il offre le regard d’un second pisteur sur les images que le joueur vient de rapporter. Les mesures exactes de l’opération restent consultables sous les répliques. Dans le hangar, une récupération réussie établit que la capsule est rentrée. Garde du Seuil peut demander ce qu’elle contient, même après avoir lu ce résultat. [Échanges conditionnels des six contacts](../../app/game/systems/clanShipCrewDialogue.ts)

Pour montrer qu’une relation change, choisir d’abord qui se permet quoi avec qui. Quand le cercle est reconnu, Balafre accepte par exemple que l’apprenti critique le placement de ses propres cibles. Si l’on traduit une scène dans la langue de *Badlands*, Watkins distingue l’adresse respectueuse de l’adresse familière. Une nomination au conseil suffit à établir un droit de parole dans ce clan du jeu. Employer une forme intime demanderait en plus de montrer un rapprochement entre ces deux personnes. [Formes d’adresse attestées](LANGUE_YAUTJA.md) · [Britton Watkins sur la langue du film](https://www.latimes.com/entertainment-arts/movies/story/2025-11-10/predator-badlands-yautja-alien-language-dan-trachtenberg-britton-watkins)

Pour un personnage à visage découvert, l’équipe de Wētā décrit le sourire de Dek par un mouvement des mandibules et des joues accompagné d’un resserrement des yeux. À bord, un élève pourrait déplacer l’une des cibles du vétéran et attendre son verdict. Si la scène appelle une réponse amusée, laisser l’élève chercher ce mouvement sur le visage découvert de Balafre. S’il est masqué, on peut lui faire vérifier le nouvel angle puis céder sa place à l’élève. Ces deux propositions de mise en scène gardent le sens du geste même lorsque le visage disparaît. [Karl Rapley sur le visage de Dek](https://vfxvoice.com/connecting-emotionally-with-the-alien-hunter-at-the-heart-of-predator-badlands/) · [Direction de jeu pour un duo en mouvement](culture-yautja/PORTER_ET_SE_DEPLACER_ENSEMBLE.md)

## Ce que racontent désormais les opérations

Le sas n’est plus un exercice de procédure : une prise revient avec un chasseur, et sa présence ne lui donne pas accès aux coursives. Le râtelier porte des marques que Griffe de Fer veut comparer avant qu’une accusation ou un mauvais choix d’arme n’en découle. Le trajet des soins se prépare parce que le prochain blessé ne pourra pas dégager lui-même son passage. Balafre demande d’étudier ce qu’une proie aurait pu faire en retour, plutôt que de compter des cibles.

Les départs de terrain restent attachés aux lieux et aux proies existants. Les seuils de score et d’analyses restent lisibles dans la zone d’objectifs de l’interface ; les personnages ne les présentent pas comme une monnaie de leur culture. Les interceptions et récupérations protègent les routes et les retours du clan, sans transformer les trois simulations tactiques en scènes d’abordage parcourables.

C37 garde ses indices B-17 et T-04, ses deux conclusions recevables et ses deux erreurs. Balafre reconnaît le transport du coffre mais refuse que sa chasse soit effacée. Trace distingue le récit de l’observation. Le retour du Berceau décrit ce qui est réellement ramené ; aucun socle ne reçoit une crête absente.

## Repères de franchise, avec leur portée

1. **Predator: Hunting Grounds — PlayStation** : chasse de combattants dangereux, équipement avancé, trophées. https://www.playstation.com/fr-fr/games/predator-hunting-grounds/
2. **Predator: Hunting Grounds — IllFonic** : traque, arsenal et adversaires dignes du trophée dans ce jeu. https://predator.illfonic.com/about/
3. **Alien vs. Predator — 20th Century Studios** : chasse initiatique, architecture technologique et alliance de circonstance dans ce film. https://www.20thcenturystudios.com/movies/alien-vs-predator

Ces références soutiennent des situations et des capacités, pas les paroles des six personnages. Les noms, fonctions, usages de bord, récompenses et relations de ce clan sont des **créations originales de Yautja : La Longue Chasse**. Aucune expression yautja inventée n’est présentée comme une traduction canonique. Les continuités et les inventions du projet restent distinguées.

## Critères toujours ouverts

OPS-B05 reste partiel : les réactions générales existent, mais pas encore un réseau relationnel couvrant chaque chasse de terrain, chaque blessure, chaque trahison et tous les lieux. La qualification navigateur doit être attachée au commit exact et aux captures de ce lot ; elle ne se déduit pas des 42 contrôles C37 antérieurs. Les boutons passent par les commandes existantes ; une manette physique n’a pas été testée.

OPS-B04 (accompagnement physique du groupe revenu), OPS-B06 (routines autonomes), OPS-B07 (animations de rôle), OPS-B08 à B15 et OPS-Q26 gardent leurs besoins propres. R2-M027 reçoit des textes, pas le mentor en visite, l’intégrité indépendante de la crête ou l’audio/VFX manquants. Les travaux mobilité, compagnons et DLC des autres branches sont préservés.

## Contrat d’intégration

| Domaine | Liaison réelle |
| --- | --- |
| Entrée / cycle de vie | `ClanShipOperationsPanel` conserve son ouverture au poste ; `ClanShipCrewDialogue` est démonté avec le panneau, sans abonnement ou effet global supplémentaire. |
| Source de vérité | `inspectClanShipOperations`, `inspectCompanionResidence`, `inspectClanShipTrophyHearing` et `clanShipTrophyWitnessPost`. |
| Commandes | Boutons natifs `type=button`, `aria-pressed`, focus visible, navigation clavier et `useMenuGamepad` du panneau parent ; aucun nouvel ordre de campagne. |
| Écriture | Aucune. Les réponses sont dérivées des reçus déjà confirmés. Le schéma `SaveGame` reste inchangé. |
| Vérification | `tests/clan-ship-dialogue.test.mjs`, régressions de campagne, `scripts/qa-clan-dialogue-browser-20261109.mjs`. La fixture de prérequis est déclarée séparément d’un parcours de campagne complet. |
