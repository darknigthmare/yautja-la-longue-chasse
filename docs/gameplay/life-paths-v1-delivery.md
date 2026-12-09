# Une vie de Yautja — raccord jouable des parcours V1

> Évolution du même chantier : [livraison V2 — enfance par foyer, vingt apprentis et prédation Bad Blood](life-paths-v2-delivery-20261209.md). Le présent document conserve l’état de la V1 ; les nouvelles fonctionnalités et leur qualification sont décrites dans l’addendum V2.

## Objet de cette livraison

Demande du 9 décembre 2026 : vérifier et développer le parcours de la naissance à la transmission, ainsi que les voies Bad Blood, exilé, Enforcer, mentor, Adjutant et chef de fédération.

Le [constat du code existant](parcours-vie-audit-20261209.md) distingue ce qui est déjà dans `main`, ce qui appartient à la consolidation #291 et ce qui était seulement conçu dans les documents. Le [dossier de provenance](life-paths-lore-v1.md) distingue les références officielles, les sources secondaires et les inventions du clan jouable.

Cette livraison ajoute un prélude d’enfance différencié, un dossier de vie raccordé à la campagne, vingt et une opérations tactiques, les conditions d’exercice de six voies et une retraite effectivement close. Elle ne constitue pas une reproduction complète de la biologie yautja ni vingt et un grands niveaux natifs supplémentaires.

La consolidation #291 a été resynchronisée au commit `421688b0a9f614d7d25589a84ac86c98ffd0bbea` avant publication de ce lot. La fusion locale est `c67cf66ed` ; les correctifs de navigation pendant les sauvegardes automatiques de cette consolidation sont conservés.

## Accès dans le jeu

- À la création : le choix d’origine affiche le contexte de naissance et d’enfance. Une nouvelle campagne joue les trois premiers gestes propres à l’approche choisie, puis rejoint la nurserie existante.
- Sur le Homeworld et le pont : **Vie, fonctions et alliances** ouvre le dossier dans l’écran de chronique.
- Pendant une opération : déplacement, lecture des dangers, trois objectifs, retour au point d’extraction, puis compte rendu. L’extraction seule n’attribue pas la qualification.
- **Pause / réglages** et **Menu · progression conservée** permettent de sauvegarder et reprendre plus tard. Échap ouvre les réglages pendant une opération. Le repli demeure une décision distincte.
- Une reprise restaure l’opération active. Les autres sorties ne peuvent pas être lancées en fermant le dossier.
- Un Elder ayant scellé son legs au mausolée peut examiner puis confirmer la fin de sa vie active. Le slot devient une chronique consultable, exportable et utilisable pour la transmission existante.

## Les six voies effectivement raccordées

| Voie | Entrée vérifiée | Droits et conséquences de cette version | Opérations ajoutées |
| --- | --- | --- | --- |
| Bad Blood | Déclaration judiciaire existante, distincte d’une accusation ou d’un simple bannissement ; rite Blooded reconnu pour ces sorties autonomes. | Les trois opérations clandestines deviennent disponibles dans l’ordre. Les charges reconnues par le clan sont suspendues. Les objets et titres antérieurs sont conservés. Une victoire n’efface pas le mandat. | Briser la ligne de traque ; Le prix du refuge ; Les chasseurs de chasseurs. |
| Exilé | Rupture volontaire ou bannissement inscrit. La cause reste dans son registre d’origine. | Trois opérations de survie, récupération et témoignage. Chasse indépendante autorisée hors détention ; charges officielles suspendues. Ces opérations ne décrètent aucune amnistie et ne réécrivent pas les verdicts. | Une halte sans clan ; La technologie perdue ; Un témoin du retour. |
| Enforcer | Blooded, trois chasses accomplies, situation régulière, qualification EN-01 jouée et consignée. | Deux mandats supplémentaires après qualification. Autorité revérifiée à chaque geste et au compte rendu ; suspension en cas d’accusation ou sanction, repli toujours possible. Un témoin exilé ne devient pas une cible par son seul statut. | La trace et le mandat ; Le relais du Bad Blood ; Le dernier chasseur vivant. |
| Mentor | Un des deux cadets existants a accepté la relation et reste disponible. Chaque étape exige une, deux puis trois séances V23, chacune appuyée par une sortie réelle avec retour vivant. | Progression séparée de Saar-Kesh et Vrakh-Sen, confiance et discipline acquise. Aucun cadet dupliqué, aucune marque Blooded inventée. L’absence de recrutement, un déploiement, une installation ou un exercice déjà actif empêche son départ. | Lire avant de poursuivre ; La proie et le partenaire ; Le retour autonome, pour chacun des deux cadets. |
| Adjutant / guide | Nomination authentique de la chronique après le parcours M029 et le retour du jeune pack. Le titre de profil seul ne suffit pas. | Trois responsabilités de préparation, récupération et relève. La fonction est cumulable avec la chasse et le mentorat ; elle ne confère pas seule la direction d’un clan. | Avant les premières lames ; Le jeune isolé ; Prendre la relève. |
| Chef de fédération | Chefferie normalisée et conquête R2-M037 réellement terminée ; les guerres libres ne remplacent pas cette campagne. | Trois accords distincts, nom ratifié, membres et cohésion persistants. Le mandat est suspendu si la chefferie, la conquête ou l’autorité du clan cessent d’être valides. Les pénalités d’échec sont plafonnées : une suite de replis ne condamne pas définitivement la ratification. | Le corridor de Basalte ; Les balises de l’Orbite ; Trois clans, une chasse. |

Les opérations emploient **trois dispositions réutilisées sur un terrain de 6 × 4 cases**, avec obstacles, dangers périodiques annoncés et objectifs ordonnés. Leur journal spatial est reconstruit avant validation. Les 21 fiches ont des objectifs et chaînes propres ; elles ne sont pas annoncées comme 21 cartes de chasse en temps réel, cinématiques ou ensembles de sprites originaux.

Les refuges, témoignages et accords acquis ici sont des résultats du dossier. Ils ne créent pas automatiquement une nouvelle zone visitable, un commerce, des renforts militaires natifs ou une réserve possédée. Ces raccords doivent garder leur propre production et leurs preuves de jeu.

## Justice, honneur et fonctions

`hunterSocialStandingV1` dérive les droits depuis la justice et le tribunal existants. Il n’introduit pas une deuxième jauge d’alignement qui contredirait un verdict.

Le changement distingue l’exil du Bad Blood pour les nouveaux verdicts. Les anciennes archives V147, où l’exil déclarait explicitement Bad Blood, conservent leur interprétation. Une accusation ne vaut pas culpabilité. La résolution d’un dossier indépendant n’efface plus une déclaration Bad Blood étrangère à ce dossier. Une prothèse réparatrice n’est pas assimilée à la technologie interdite.

Les titres historiques restent inscrits lorsque leur exercice est suspendu. Le contrôle porte sur l’accès aux fonctions et aux nouvelles opérations. Les nouvelles commandes de chefferie vérifient également la situation sociale avant de reconnaître une charge.

Le tribunal conserve son mécanisme existant de reddition, épreuve imposée et seconde chance lorsqu’il est recevable. La rupture volontaire reste une histoire distincte : cette livraison n’invente pas une réadmission générale ni une effacement de ses causes. Le témoignage EX-03 prépare un récit recevable, sans agir comme un verdict.

## Naissance, morphotype et fin de vie

Le prélude possède six contextes d’origine et deux approches par origine. Les six morphotypes existants ajustent le départ et les appuis : **72 combinaisons testées**, douze approches écrites et un environnement de cour réutilisé. La naissance est racontée ; les gestes jouables suivent une ellipse vers l’enfance. Les sprites Youngling du dépôt sont réutilisés.

Le rang n’est pas l’âge biologique. Les origines ne donnent pas une faute héréditaire et les morphotypes ne constituent pas une liste de sous-espèces dont la gestation ou la longévité seraient attestées. Les parties déjà commencées ne sont pas remises au début.

La retraite exige le rang Elder, un testament de retraite déjà scellé, l’absence d’opération, de détention, de voyage ou de déploiement en cours, puis une confirmation explicite. La date de clôture ne peut pas précéder le scellement. Le testament et la retraite doivent appartenir au même chasseur.

Après clôture, le jeu présente une archive avec le rang, l’origine, les fonctions exercées, les chiffres du legs, le masque, l’arme et les dernières opérations. Seuls le retour aux lignées et l’export sont proposés. Les réglages peuvent encore être enregistrés ; les écritures de progression sont refusées. Les anciens checkpoints demeurent conservés, mais ne peuvent pas réactiver le chasseur retraité, même après avoir changé de slot.

Le décès Hardcore et le sacrifice Black God gardent leurs propres règles. Black God reste une création du jeu avec le seuil existant de **40 000 d’honneur**, le titre Philosopher et son épreuve. Cette livraison ne remplace pas son combat natif ni ne déclare ses capacités postérieures terminées.

## Sauvegarde et compatibilité

Le nouveau champ optionnel `SaveGame.lifePathsV1` est rattaché à `createdAt`. Une partie ancienne sans ce champ conserve son absence après lecture, export et écriture indépendante. Le prélude reste dans le checkpoint de nurserie existant.

Chaque commande de carrière contient la révision observée. Le moteur vérifie l’état réel de la campagne ; le writer reconstruit ensuite le successeur demandé avant d’accepter la transaction. Un panneau ancien, une récompense fabriquée, un trajet traversant les obstacles, un compte rendu anticipé, une version future ou un autre propriétaire ne deviennent pas une réussite.

Le callback réel `persistSocialProgress` inclut ce champ dans sa comparaison d’écriture en attente. Un défaut de confirmation de stockage ne provoque pas un second geste ou une seconde retraite. Le joueur doit relire l’état confirmé avant un ordre différent.

Une tentative interrompue garde son historique jusqu’au repli. Elle n’accorde ni honneur, ni monnaie, ni objet, ni mort arbitraire d’un apprenti. Les quatre marges de sécurité de l’opération sont une règle tactique locale ; elles ne remplacent pas les blessures corporelles et prothèses du système médical.

## Vérification réalisée

| Périmètre | Résultat et portée |
| --- | --- |
| Naissance et compatibilité d’ouverture | 13 tests, dont les 72 combinaisons et les anciennes parties. |
| Moteur des carrières | 15 tests, incluant les 21 trajets, les vrais cadets et exercices, les chaînes de nomination, la chefferie/conquête, les trois accords, les échecs et la retraite. |
| Sauvegarde, slots, nurserie et legs | 80 tests. Les tests exécutent le véritable callback de sauvegarde et les fonctions de checkpoint. |
| Justice, tribunal, droits et Black God | 89 tests du premier lot, puis 11 tests Black God après correction du contrôle historique ; 100 tests validés au total sur ce périmètre. |
| Archive de retraite | 3 tests SSR React avec vraie opération EN-01, vrai scellement et vraie retraite ; affichage protégé pour les identités et liens incohérents. |
| Navigateur enfance | Vrai composant et 19 ressources du dépôt : commandes, échec d’écriture, reprise, trois gestes, passage à la nurserie et commandes mobiles. Stockage de fixture, sans prétendre une campagne complète. |
| Navigateur dossier | Vrai panneau et vrai moteur : mission Enforcer jouée, collisions, objectifs, extraction, compte rendu unique, reprise, refus d’écriture, repli et écran mobile de 390 px. |
| Assemblage central | Graphe GameClient assemblé, imports résolus et SSR initial. Les effets et la campagne hydratée ne sont pas exécutés par cette vérification. |
| TypeScript ciblé | Sept fichiers de carrière, d’enfance et de catalogue : zéro diagnostic avec les types réels du projet. Les éventuels contrôles complémentaires sont consignés dans le rapport de livraison. |

Les captures et rapports ciblés sont conservés dans [le dossier de vérification](../qa/life-paths-v1-20261209/README.md). La première régression des slots vides et son correctif sont décrits, sans remplacer le résultat initial par un faux succès. Le `tsc` global et une tentative ESLint groupée incluant GameClient ont été interrompus sous pression mémoire ; ils ne sont pas déclarés réussis.

Après la resynchronisation, les suites du moteur de carrière, de l’archive de retraite, du vrai callback social et de la navigation pendant les checkpoints ont été réexécutées ensemble. Leur résultat final figure dans `after-consolidation-tests.log`. ESLint ciblé sur les quatre nouveaux systèmes, les deux panneaux, `save.ts`, `campaignSlots.ts` et `types.ts` a également réussi. Une tentative sémantique centrale sur GameClient et ses imports a été interrompue avec le code 137 ; aucun succès global de TypeScript n’est revendiqué.

## Travail qui reste distinct de cette livraison

- Vieillissement biologique, mort naturelle, nouveau-nés animés et départs artistiques propres à toutes les lignées de la franchise.
- Carrière complète de chaque apprenti jusqu’à son propre rite Blooded, à son éventuel départ et à sa succession.
- Lieux physiques des nouveaux refuges, commerces clandestins, procédures de réadmission volontaire et répercussions de chaque mandat sur toutes les populations.
- Gouvernement durable d’une fédération : budgets, délégation, crises, retrait d’un membre, succession et renforts des membres dans les modes de guerre natifs.
- Transformation des opérations tactiques ajoutées en missions natives avec scènes, personnages, animations et références artistiques validées.
- Fin O5 / EXP10, capacités générales après Black God et autres lacunes identifiées dans l’audit.

Ces éléments restent explicitement à produire ou à raccorder. Une case de mission, un titre affiché et un test de données ne constituent pas leur achèvement.
