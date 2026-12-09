# Une vie de Yautja · enfance, apprentis et prédation V2

Livraison du 9 décembre 2026, dans la continuité de la [V1](life-paths-v1-delivery.md) et de la PR 299. Le développement et les premières recettes ont utilisé la consolidation `421688b0a9f614d7d25589a84ac86c98ffd0bbea` avec la V1. La PR 299 ayant été fusionnée pendant ce travail, la V2 est publiée séparément depuis la consolidation actualisée `f671886e681279a35026c0d62173c032f999ae96`. La V1 et son audit restent des états historiques ; ce document décrit les ajouts de la V2.

Le raccord à cette base conserve à la fois la reprise d’une capture de Réserve en attente d’écriture et la réservation du chasseur par les trois activités de vie. Les contrôles relancés après ce raccord et la qualification distante sont distingués des premières recettes dans le dossier QA et la PR de suite.

## Résultat jouable et accès

La création d’une nouvelle campagne conduit désormais à l’un de **six foyers d’enfance**, choisis à partir de l’apparence de départ et conservés dans le journal. Chaque foyer possède un décor, un outil et une contrainte réellement utilisés par le parcours. L’origine familiale ajoute son récit et ses approches.

Dans **Homeworld ou pont → Vie, fonctions et alliances**, l’onglet **Mentor** propose **vingt individus**. Le joueur choisit un apprenti et une manière de lui enseigner. Les trois séances reposent sur deux acteurs, leurs positions, leurs signaux et leur retour. Les capacités et les réactions diffèrent entre personnes. Les chasses préalables sont les missions réelles de la campagne.

Le même dossier, onglet **Bad Blood**, donne accès à **quatre rencontres originales avec des Yautja adultes neutres**. Un chasseur Blooded peut y engager sa première agression sans être déjà déclaré Bad Blood. Approche, observation, assaut délibéré, ripostes, couverture, extraction et compte rendu ont des effets persistants. L’agression et le meurtre alimentent le véritable système judiciaire.

Ces activités utilisent le propriétaire de sauvegarde existant. Une sortie déjà ouverte reprend après chargement et empêche le départ simultané dans une autre activité. Les liens personnels, le foyer et les actes de prédation sont aussi visibles dans les archives de retraite, de mort Hardcore et de sacrifice Black God.

## 1. Bad Blood : le rejet du code devient une conduite jouable

Le précédent utilisé est *Predator: Bad Blood*. Dans leur [entretien direct](https://www.avpgalaxy.net/website/interviews/evan-dorkin-derek-thompson/), Evan Dorkin et Derek Thompson évoquent les trophées de congénères du personnage. [NECA décrit officiellement l’Enforcer](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-enforcer-predator-action-figure-from-series-12) comme un chasseur de Bad Blood. Ces sources établissent la possibilité de ce comportement et de cette poursuite ; les quatre personnes, le barème et la procédure de notre campagne sont originaux.

La prédation en série est une possibilité de conduite. Le terme Bad Blood ne devient pas un diagnostic universel de tueur en série, et l’exil ne vaut pas crime. Sexe, phénotype, prothèse réparatrice, origine et échec de chasse ne déclenchent pas cette déclaration.

| Étape jouée | Effet enregistré |
| --- | --- |
| Entrer dans le secteur et observer | Approche sans crime ; retour pacifique possible. |
| Confirmer l’attaque d’un Yautja neutre identifié | Une agression, son enregistrement, un mandat et la déclaration Bad Blood ; perte d’au plus 120 d’honneur. |
| Tuer la cible | Le dossier de la même agression devient un meurtre ; perte supplémentaire d’au plus 380 d’honneur. |
| Répéter ces actes | Traque plus pressante ; après deux morts, extension des mandats concernés à la frontière. |
| Revenir, extraire, consigner le retour | Deux circuits clandestins récupérés, utilisables pour brouiller une rencontre suivante. |
| Fuir après l’assaut | Les faits transmis restent inscrits, même sans récompense ni victoire. |

Les quatre victimes ont des résistances, patrouilles et contextes différents. Elles sont nommées dans la [fiche complète de prédation](bad-blood-predation-v2-20261209.md). Une cible morte reste morte ; une cible agressée qui survit se retire sous protection. Le joueur ne peut pas exploiter sa réapparition pour multiplier des gains.

Le combat emploie la position, les obstacles, la parade au bon moment, les frappes et l’approche du défenseur. Les balayages de traque menacent les cases exposées. La récompense clandestine sert réellement à réduire cette pression ; elle ne produit ni trophée légitime ni honneur de clan.

Les mandats et restrictions existants s’appliquent aux services, au mentorat officiel et à la fédération. Les qualifications passées ne sont pas effacées lorsque leur exercice est suspendu. Les ports neutres ne reçoivent pas arbitrairement toutes les alertes. Le pont judiciaire distingue une agression préméditée d’un duel reconnu, d’une défense légitime, d’un mandat Enforcer ou d’une guerre déclarée.

## 2. Vingt apprentis avec un apprentissage individuel

Le catalogue comprend **dix mâles et dix femelles**, avec **dix morphotypes classiques, cinq Feral et cinq Super**. Ce sont vingt individus originaux, jeunes adultes Unblooded, comprenant les deux cadets déjà présents, Saar-Kesh et Vrakh-Sen. Les dix-huit autres sont des apprentis de camp. La liste complète est dans la [fiche de mentorat](apprentice-mentorship-v2-20261209.md) ; les histoires, valeurs, descriptions et répliques réellement utilisées sont dans [`apprenticeRosterV2.ts`](../../app/game/systems/apprenticeRosterV2.ts).

Chaque fiche conserve nom, sexe, morphotype, origine, clan, spécialité, histoire, mentalité, apparence, cinq capacités, méthode d’apprentissage préférée, trois chapitres et trois réactions situées. Les différences portent sur des individus ; aucune race ne reçoit automatiquement un caractère ou un alignement.

Les cinq capacités agissent dans le cercle d’enseignement :

| Capacité | Différence de jeu |
| --- | --- |
| Observation | Portée de lecture et vérification d’un repère. |
| Agilité | Durée, en pas, d’une couverture préparée. |
| Endurance | Réserve consommée pendant les déplacements. |
| Sang-froid | Portée des signaux et tolérance à la pression. |
| Technique | Récupération du souffle pendant une halte commune. |

La démonstration, la discussion de la piste et l’épreuve bornée sont trois méthodes consenties. La préférence individuelle modifie la confiance de départ. Le mentor commande depuis sa véritable position ; les cloisons et la distance interrompent les signaux. L’apprenti dispose de sa position, de ses ressources et de ses décisions de déplacement. Les deux doivent revenir, puis le débrief est enregistré séparément.

Un seul accord personnel est actif à la fois. Les dossiers des autres apprentis restent conservés. Une suspension ne réinitialise pas la méthode, les enseignements ou les preuves consommées. Les pénalités de retrait sont plafonnées pour préserver un chemin de reprise.

### Chasses et cadets déjà présents

Pour un nouvel apprenti de camp, une victoire réelle du mentor, obtenue après l’accord sur la mission associée à la fiche, prépare chaque enseignement. Le bouton du dossier ouvre le briefing de cette mission avec ses règles d’accès existantes. L’apprenti est resté au camp : le compte rendu ne lui attribue aucune participation native fictive.

Pour Saar-Kesh et Vrakh-Sen, la disponibilité, le contrat de résidence, les éventuelles affectations, l’état médical et la formation V23 existante restent requis. Leur preuve vient de leur propre formation et de leur retour de chasse. Le dossier permet de rejoindre les lieux de compagnons pour poursuivre ce parcours. Les deux systèmes ne fabriquent ni second cadet ni double récompense.

Une ancienne victoire, une défaite ou une preuve déjà consommée ne valide pas une nouvelle leçon. Les trois enseignements préparent une épreuve personnelle ; le rite Blooded garde son existence et ses conditions propres.

## 3. Race choisie, foyer d’enfance et actions

Les six lieux ajoutés répondent au choix de départ avec des environnements et des actes distincts :

| Foyer original | Correspondances de la campagne | Préparation et contrainte |
| --- | --- | --- |
| Veilleurs de la Canopée | Références classiques et autres profils non affectés à un foyer spécialisé | Fixer un cordage à la grande racine. |
| Gardiens des Falaises | Feral | Déployer un voile, puis attendre l’accalmie dans la combe. |
| Garde de Basalte | Super ; Berserker, Falconer, Tracker, référence Assassin | Fermer une conduite de vapeur sur les terrasses. |
| Veilleurs des Crêtes | Spiked Tail, Hornhead, référence Bone Crown | Attacher la longe, lire les fanions et franchir au bon moment. |
| Dépositaires du Seuil | Alpha, Stalker, Ghost | Prendre la lampe et éclairer le coude de la galerie ambrée. |
| Sentinelles des Marées | Viper, Hive Wars, Wasp | Amarrer le ponton, puis attendre les traverses découvertes. |

Le routage reconnaît les **25 profils morphologiques existants**, avec le gabarit Feral/Super comme repli lorsque aucun profil de référence n’est choisi. Il ne présente pas ces 25 apparences comme 25 espèces biologiques. Une référence Assassin ou Bionic ne dote pas le nouveau-né d’une augmentation artificielle.

Les clans, foyers et correspondances sont des créations du jeu. Les sources officielles ne prouvent pas que chaque phénotype naît obligatoirement dans ces lieux. Les six origines familiales O1–O6 et leurs deux approches ajoutent les différences de récit et de gestes : **72 combinaisons lieu × origine × approche** sont praticables.

Le journal scelle ensemble l’origine, le corps, la corpulence, la morphologie et le clan. Une nouvelle apparence adulte ne change pas rétroactivement l’enfance. Les gestes de préparation doivent être accomplis à portée ; la météo et la position survivent à la reprise. La fin rejoint explicitement une cohorte interclans, en conservant le foyer d’origine.

La naissance est une mémoire narrative, puis une ellipse conduit à l’enfance jouable. Les nouveaux fonds accompagnent les atlas Youngling V214 déjà présents. Les anciennes campagnes gardent leur prélude V1 et ne sont pas renvoyées à la naissance.

## 4. Sauvegardes, autres fonctions et fin de vie

Les nouveaux champs optionnels `apprenticeMentorshipV2` et `badBloodPredationV2` appartiennent à la campagne identifiée par `createdAt`. Une sauvegarde ancienne garde leur absence. L’enfance utilise le champ historique `birthPreludeV1`, dont le discriminateur peut désormais être V1 ou V2.

Les réducteurs appliquent une commande à une révision précise. Le writer vérifie ensuite le successeur demandé. La position et les conséquences ne s’affichent comme acquises qu’après confirmation de sauvegarde. Une agression écrit le journal, la justice et l’honneur dans la même transaction. Une écriture réussie dont l’accusé de réception s’est perdu peut être réconciliée sans deuxième crime ni deuxième perte d’honneur.

Le chasseur ne peut pas se trouver dans deux activités de vie à la fois. Les raccourcis vers la chasse, la réserve ou le voyage respectent cette réservation. Les réglages, la reprise et le repli restent possibles. Les versions futures, propriétaires étrangers, révisions invalides et mutations de récompenses étrangères au geste sont refusés ou conservés pour récupération selon le contrat existant.

La retraite, le décès Hardcore et le sacrifice Black God affichent le foyer d’enfance, les liens d’apprentissage, les agressions et les morts établies. Ces souvenirs demeurent rattachés au chasseur. Les apprentis ne sont pas transférés comme du butin à un héritier.

Les autres voies de la V1 — exilé, Enforcer, Adjutant, chef de fédération — conservent leurs opérations. Les nouvelles agressions affectent leurs droits par le même système social. Ce lot n’invente pas de seconde hiérarchie concurrente pour la chefferie, la réserve ou Black God.

## 5. Ressources et qualification

Les chemins d’images sont lus directement depuis les catalogues du runtime. La qualification attend vingt portraits et six fonds, décode leurs pixels, vérifie dimensions, confinement dans `public`, unicité des fichiers et unicité des pixels. Le [manifest de provenance artistique](life-paths-v2-art-provenance-20261209.json) identifie les illustrations originales et les captures du rendu modulaire existant. Un fichier présent ou un test réussi n’est pas une certification artistique 1:1.

Les [preuves de cette livraison](../qa/life-paths-v2-20261209/README.md) indiquent les résultats exacts, les premières erreurs rencontrées et leurs corrections. Les recettes navigateur montent les vrais composants et réducteurs avec des campagnes de recette. Elles ne sont pas présentées comme une traversée intégrale du GameClient hydraté.

## Portée de la version

Les rencontres Bad Blood utilisent deux dispositions tactiques de 8 × 6 cases ; le mentorat réutilise trois plans de 9 × 5 cases pour soixante combinaisons personne/enseignement. Les six enfances sont six premières séquences différenciées avant la cohorte commune. Ce sont les scènes effectivement jouables de ce lot.

Les dix-huit nouveaux apprentis ne sont pas encore dix-huit compagnons natifs déployables dans HuntCanvas ou les vaisseaux. Leurs portraits et aperçus modulaires ne constituent pas dix-huit ensembles d’animations entièrement nouveaux. Les quatre rencontres de prédation ne branchent pas encore une option universelle d’assassinat sur chaque PNJ de chaque niveau. Le cycle biologique complet, six campagnes d’enfance intégrales et la carrière Blooded complète de chaque nouvel élève restent des périmètres séparés.

La publication du code et l’état du déploiement web sont rapportés séparément dans la PR. Aucun contrôle de ce document ne vaut, à lui seul, confirmation de mise à jour du site public.
