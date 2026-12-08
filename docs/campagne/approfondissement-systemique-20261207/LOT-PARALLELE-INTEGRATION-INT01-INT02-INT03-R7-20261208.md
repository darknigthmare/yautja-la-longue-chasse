# Septième passe parallèle — trois opérations à travers les 19 systèmes

**8 décembre 2026 · R7 · Conception d’intégration, non implémentée par ce lot.** Les [six passes précédentes](README.md) approfondissent les 19 cycles séparément. R7 décrit trois opérations où ces cycles doivent fonctionner ensemble, dans des espaces lisibles et avec des décisions de jeu. Le joueur chasse, combat, choisit une route, protège un allié, intercepte un convoi et affronte un rival ; les registres servent à conserver les conséquences de ces actes.

Parent documentaire : **364e21fa65ea3c738f3219e7df5773260cd69c5a**, publié dans la [PR #288](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288). La tête de main observée au démarrage reste **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c** ; les sources locales inspectées restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Les branches voisines ont été relues aux révisions indiquées plus bas.

## 1. Trois opérations, trois expériences distinctes

| Opération | Expérience à produire | Premier raccord à qualifier |
| --- | --- | --- |
| [INT-01 — Expédition en grotte, piste et secours](INT01-EXPEDITION-GROTTE-PISTE-SECOURS-R7-20261208.md) | Lire la vapeur et les traces, descendre sur trois niveaux, poursuivre une proie, choisir entre charge et mobilité, puis remonter avec les personnes et originaux effectivement pris en charge. | Le host régional doit conserver l’opération et son résultat réel avant de donner aux compagnons, prélèvements ou secours une portée qu’il ne possède pas encore. |
| [INT-02 — Poste, convoi et abordage](INT02-POSTE-CONVOI-ABORDAGE-R7-20261208.md) | Approcher un poste sous pression, repérer un convoi adverse, obtenir l’interception, choisir une prise recevable ou une destruction, puis remettre les moyens réellement récupérés au bon service. | Le contact du combat piloté, l’abordage et la remise au poste doivent conserver leurs propriétaires ; la clôture V15 des rencontres de route ne couvre pas automatiquement ce trajet. |
| [INT-03 — PIT, rivalité, mandat et relève](INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md) | Lire deux styles de duel, choisir son engagement, assumer le résultat devant un rival, puis accepter, différer ou refuser une responsabilité selon les preuves et la période. | L’observation narrative du combat doit devenir recevable et durable sans rejouer les statistiques historiques, les récompenses ou le calcul du rang. |

Chaque opération possède **six phases, huit moments jouables, trois approches et quatre issues**. Ses espaces, liaisons, acteurs, décisions et remises sont décrits dans un catalogue : [INT-01](INT01-PARCOURS-R7-20261208.json), [INT-02](INT02-PARCOURS-R7-20261208.json) et [INT-03](INT03-PARCOURS-R7-20261208.json). Ces catalogues sont des données de conception, sans import par le runtime.

Les trois opérations sont des propositions originales du jeu. Elles ne remplacent aucune des **68 missions**, n’ajoutent aucun fait canonique, ne renomment pas les trophées historiques et ne modifient ni L-01 à L-10, ni les 40 quêtes biomask, ni les programmes personnels de loyauté. Leurs identifiants `INT-01` à `INT-03` désignent des raccords de production, pas trois nouveaux systèmes à ajouter aux dix-neuf.

## 2. Décrire ce que le joueur peut réellement faire

Le [guide Level Design épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) conduit la construction : mesurer le corps et ses moyens, disposer les passages, enseigner un danger dans une situation lisible, puis le combiner avec une décision sous pression. Le [contrat des moteurs personnalisés](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md) impose de rattacher cette méthode aux contrôleurs et propriétaires du projet. Les valeurs d’exemple d’un autre moteur ne deviennent pas des mesures de notre jeu.

**Une approche doit changer l’action.** Dans la grotte, une voie étroite et une voie adaptée au transport ne demandent pas le même équipement ni le même trajet de retour. Pour le convoi, obtenir une position favorable, préserver la cargaison et maintenir un sabotage sont des objectifs parfois incompatibles. Dans le PIT, laisser venir une riposte et rompre une pression continue appellent des lectures de combat différentes. Un dialogue peut annoncer ces possibilités ; il ne réalise pas la manœuvre.

**L’opposition reste située.** Une proie fuit depuis son contact et selon les passages produits. Un garde agit sur une perception, un ordre reçu ou une position mémorisée. Les réserves stratégiques ne réapparaissent pas dans chaque salle. Un rival de duel ne devient pas témoin de tout ce qui s’est passé dans la campagne. Chaque moment décrit son signal, ses adversaires et la conséquence d’un choix, pour que l’interface puisse informer sans donner une connaissance impossible.

**La pression alterne avec des possibilités de décision.** Les opérations ménagent des lieux pour observer, changer d’approche et reconnaître une issue partielle. Aucun compagnon n’est blessé par obligation scénaristique si le joueur l’a protégé ; la variante solo garde une route recevable. Une scène de retour ne transforme pas un lot laissé derrière en matériel reçu. Le joueur peut finir une opération avec une obligation de récupération explicitement conservée.

## 3. Les fondations natives qui changent le plan de production

| Domaine inspecté | Ce qui existe déjà | Limite précise pour l’opération R7 |
| --- | --- | --- |
| Grottes Thermiques | Adversaires régionaux, segments et primitives réellement consommées, notamment plafond bas et courant ascendant de vapeur. | Le commentaire d’un hook incomplet ne prouve pas l’absence de toutes les primitives. L’annexe à trois niveaux reste une proposition ; le trophée solo historique ne devient pas la récompense d’un groupe. |
| Chasse régionale | Terrain régional, résultat simplifié et registre de sortie ; [appelant GameClient](../../../app/game/GameClient.tsx), `completeRegionHuntV1`. | Le caller ferme la scène avant le résultat de `persistSocialProgress`. Un refus garde l’ancien save, mais n’offre pas le même résultat terminal en attente que `completeMission`. |
| Guerre et convois | Domaines de conquête, front, ressources et exercices déjà distincts. | Un résultat stratégique ou un exercice logistique ne fournit ni manifeste de convoi hostile, ni caisse physique disponible dans la campagne. |
| Rencontres de route | Les contacts spatiaux possèdent leur direction, leur attitude et leur propriétaire. | Une attitude hostile donnant une défense n’est pas renommée en offensive pour réutiliser un autre contrat. L’opération INT-02 retient le chemin réel du combat piloté et qualifie son raccord. |
| PIT | Profils de combattants, modes, matchs narratifs, conclusions non létales situées et règlements natifs. | Les originaux ne prouvent pas une progression complète. Le caller désactive actuellement l’avatar personnel dans un `narrativeEncounter` ; sa variante narrative exige un raccord explicite. Statistiques et confirmations diffèrent selon le mode. |
| Rites et chronologie | Reconnaissance, responsabilités, préavis et transitions ont déjà des propriétaires. | Une victoire de duel n’invente ni titre reconnu, ni saut d’époque, ni disponibilité d’un héritier. |

Dans le PIT, le contexte narratif est déjà transmis au finisher V80 et refuse la conclusion létale V107 concernée. Ces gardes existantes doivent être conservées ; une future commande létale ou d’autodestruction n’est pas réputée couverte par un simple libellé. La première qualification du raccord peut utiliser un J1 de roster admis, tandis que le parcours final avec le chasseur personnel attend son admission explicite.

Les audits détaillés et les symboles figurent dans chaque chapitre. Les liens aux sources du catalogue pointent uniquement vers le parent inspecté. Les fonctions présentes sur une branche voisine sont documentées séparément ; elles ne sont pas déclarées disponibles dans main.

Ces limites sont des conditions d’admission de la future tranche. L’interface d’une opération incomplètement raccordée ne doit pas consommer un engagement avant de découvrir que son résultat ne peut être reçu. La production commence par le vrai propriétaire, la configuration engagée et le résultat récupérable, puis ouvre le parcours local correspondant.

## 4. Actualisation des branches pendant R7

Quatre chantiers ont avancé depuis la photographie R6. Leurs rapports primaires ont été lus ; leurs résultats de tests restent les leurs.

| Branche observée, ouverte et non fusionnée | Avancée reconnue | Limite conservée dans R7 |
| --- | --- | --- |
| [Armes #268 · 582cfbda](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/582cfbdae292e6f0556a55760891b437371b55db/production/modular-weapons-20261207/continuation-20261208c.md) | 63 kits conservés ; fouet Wolf et tentacule Clan Leader suivent les phases réelles de mêlée dans les deux rendus et leur inspecteur. | Aucun contact par maillon, simulation de corde, nouvelle sauvegarde d’animation ou validation artistique 1:1 n’est déduit. Un aperçu de coup ne dépense aucune ressource de campagne. |
| [Abordage #270 · ccc8a2fe](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/ccc8a2fe3eef6db16cdea41c32c177e65c214e2a/docs/ship-boarding-v15-validation-20261208.md) | V15 prépare ensemble route, marques, journal, roster et retrait du checkpoint ; elle vérifie le contact réellement engagé et rapproche une confirmation perdue. | Ce raccord appartient à son hôte de rencontre de route. Un captif journalisé n’est pas recruté ; fret, prises et autres hôtes demandent leurs raccords. Le parcours isolé ne constitue pas toute la campagne jouée. |
| [Soutiens #287 · cf14bcce](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/cf14bccebc86dd692415ffb444cefc86a84ef201/docs/gameplay/hunt-support-continuation-v4.md) | V4 relie le pistage aux preuves fixes, la reconnaissance à un point choisi, la réserve de retour à la route et les foulées au déplacement réel. | Le molosse n’acquiert pas un cheminement universel autour des murs. L’estimation de retour dépend du porteur et du terrain ; le drone consommable conserve sa politique propre. |
| [Réserves #289 · b6000ab2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/b6000ab2c603a2237c452a7ddece6283751bc970/docs/gameplay/reserve-hunt-tactics-v1.md) | Les nouveaux départs figent `encounterRules: 'tactics-v1'` avec leur terrain hybride ; perceptions, attaques annoncées et mémoire bornée sont conservées. | Une ancienne sortie V1 ou V2 garde ses règles. Ce moteur n’est pas injecté dans une grotte régionale, un convoi ou un duel par simple analogie. |

Les compagnons, soins et mentorat conservent les révisions observées en R6 : #269 `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`, #284 `83f9fdc2942f3b44ffd5a0e81fd0e04698851519`, #285 `d9ec4fa3a23149bab47498bc272b4db9bdbc8b55`, ainsi que l’équipement d’Acolyte #279 `88ca2a3e0a5b97cfd90353a9450bde44624602d1`. Le service H #278 reste à `2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc` : nouvelle expédition après E, coque d’intégrité strictement positive et retour du cotre vide, sans fret, autre passager ou remorquage. Les rapports R6 ne sont pas réécrits pour leur attribuer ces observations ultérieures.

## 5. Raccorder les conséquences aux actes et aux personnes

Le contrat de chaque remise nomme ce qui circule, son propriétaire source, son destinataire, sa preuve de réception et son recours en cas de refus. Les chapitres R1–R6 gardent la définition détaillée des règles ; R7 les applique à un passage concret de l’opération.

La réception de matériel au poste ne remet pas seule le service en marche : personnel, accès et capacité doivent être recevables. Un résultat d’abordage ne fabrique pas la cargaison décrite par l’intention du joueur. Un trophée, un prêt, un patient et une observation peuvent terminer le même trajet avec des destinataires différents. Un refus de l’un ne déclare pas les autres reçus par avance.

Un effet et son reçu sont écrits ensemble chez leur propriétaire local. Une confirmation perdue se rapproche ; elle ne rend pas à la source l’original déjà reçu. Le retour physique ultérieur est une autre opération. Les gardes durables doivent aussi précéder le retrait de l’archive qui détenait les personnes ou biens. Il n’existe pas de transaction atomique globale présumée entre sauvegardes indépendantes.

Les suites se déclenchent sur les faits admis : service rouvert, acteur reçu, rival effectivement rencontré, responsabilité acceptée ou période revalidée. Le temps civil hors ligne ne fournit pas une convalescence ou un trajet manquant. Une issue terminale déjà durable se reconnaît sans reconstruire l’ancienne scène ; une phase physique reprend seulement dans son monde et sa configuration compatibles.

## 6. Production parallèle et critères de fin

Les trois équipes peuvent avancer ensemble sur leurs contrats et leurs espaces. Le [suivi R7](SUIVI-PRODUCTION-PARALLELE-R7-20261208.csv) contient **18 tâches d’intégration**, six par opération. Elles dépendent des travaux système déjà identifiés et ne les déclarent pas achevés. Le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) conserve les 228 lignes antérieures puis ajoute ces tâches, soit **246 travaux**. Dans sa colonne historique `system_id`, `INT-01` à `INT-03` désignent le propriétaire du lot d’intégration ; les systèmes `SYS-01` à `SYS-19` gardent leurs identités.

| Passage de production | Résultat recevable |
| --- | --- |
| Admission | Une révision et un propriétaire retenus, moyens présents, engagements compatibles et refus avant consommation si le raccord manque. |
| Première traversée | Départ, objectif et retour praticables avec le contrôleur réel, y compris les gabarits chargés et une alternative à une voie bloquée. |
| Opposition | Perception, préparation, réponse et récupération lisibles ; acteurs et réserves identifiés, sans connaissance ou renfort gratuit. |
| Issue partielle | Un bien ou acteur reste réellement ailleurs ; la suite conserve son identité, ses droits, son lieu et son responsable. |
| Reprise | Interruption avant et après un engagement, écriture refusée, confirmation récupérée et configuration étrangère traitées par le bon propriétaire. |
| Présentation et art | Les actes restent lisibles avec options réduites ; corps, prises, pivots, profondeur, animations et sons possèdent leurs preuves propres. |

Les chapitres précisent les besoins artistiques par espace et action. Une pose existante n’atteste pas une animation complète. Les valeurs de déplacement, portée, volume chargé et temps de réponse restent à mesurer sur les contrôleurs retenus. Ni la connexité d’un graphe ni la présence d’un PNG ne qualifie un passage, une collision ou la fidélité visuelle.

## 7. Recette et couverture des dix-neuf systèmes

Les [huit recettes INT-01](INT01-SCENARIOS-R7-20261208.json), [huit INT-02](INT02-SCENARIOS-R7-20261208.json) et [huit INT-03](INT03-SCENARIOS-R7-20261208.json) sont des scénarios de vérification **non exécutés**. Les 24 nouvelles recettes portent le cumul à **290**, sans convertir les 266 anciennes en tests passés.

La [couverture d’intégration](COUVERTURE-INTEGRATION-19-SYSTEMES-R7-20261208.csv) relie chaque système à des moments et à des remises nommés. Une étiquette générale sur une opération ne suffit pas : la ligne doit pointer vers un usage effectif dans les données de conception. Cette couverture s’ajoute aux **19 dossiers approfondis et 76 parcours par système** des six passes précédentes ; les trois opérations transversales sont comptées séparément.

La [vérification documentaire R7](VERIFICATION-PARALLELE-R7-20261208.md) et son [résultat structuré](VERIFICATION-PARALLELE-R7-20261208.json) contrôlent schémas, sources, références, topologie, choix, issues, tableaux et dépendances. Les 94 livrables spécifiques R1–R6 restent inchangés. **Aucun runtime, test de gameplay, parcours navigateur ou asset n’est exécuté ou modifié par R7.** Les futures preuves devront préciser la révision, l’hôte et le parcours réellement exercés.
