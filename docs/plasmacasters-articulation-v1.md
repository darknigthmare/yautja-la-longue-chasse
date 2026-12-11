# Plasmacasters : articulation, canons et personnalisation — V1

**Date :** 11 décembre 2026. **Statut :** implémentation raccordée et recette ciblée réussie : **109/109 tests et 8/8 parcours navigateur**. La fidélité artistique 1:1 reste non validée. Aucun sprite neuf n'est produit dans ce lot.

**Base examinée :** branche `feat/plasmacaster-articulation-20261211`, commit de départ `b897c8e2bb91bd59cf7956787c90b190a81ce984`. Voir le [bilan de recette et ses limites](../production/plasmacaster-v1/README.md) et les [empreintes du code vérifié](../production/plasmacaster-v1/verification.json).

## 1. Intention et périmètre

Le chantier répond à la demande de fidélité du gameplay, des formes, des couleurs et des animations des plasmacasters. Il raccorde les articulations, les bouches de tir et la personnalisation aux ressources existantes, en conservant l'identité des armes.

Le catalogue actuel fournit **42 modèles existants : 7 nommés et 35 références personnelles**. Les sept nommés sont Jungle Hunter, City Hunter, Scar, Celtic, Chopper, Wolf et Boar. Six disposent de kits segmentés ; Boar reste monobloc. Une recoloration ne crée ni arme supplémentaire ni animation. Le camouflage optique reste un effet de gameplay.

Les coefficients numériques relèvent de **La Longue Chasse**. Les pages de produits sous licence documentent l'équipement et fournissent des références visuelles ; les articulations d'une figurine ne prouvent pas la mécanique interne du film. Toute certification artistique exige une comparaison humaine des vues et animations concernées.

## 2. Sources, familles et exceptions

Les sources primaires suivantes ont été consultées pour ce chantier. Les descriptions sont reformulées et leur portée reste limitée à ce qu'elles établissent.

| Famille | Élément documenté et conséquence | Source |
| --- | --- | --- |
| Jungle Hunter, 1987 | NECA décrit un canon orientable et un backpack amovible. Séparer canon, bras et support ; conserver la silhouette du modèle. | [NECA, Ultimate Jungle Hunter](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure) |
| City Hunter, 1990 | Reproduction et galerie propres au City Hunter, avec effet de tir. Sa géométrie doit être relevée séparément ; une recoloration ne démontre pas la conformité. | [NECA, Ultimate City Hunter](https://store.necaonline.com/blogs/news/shipping-this-week-predator-2-ultimate-city-hunter-action-figure) |
| Scar, AVP | Hot Toys décrit le canon acquis durant le récit et porté sur l'épaule gauche. Respecter l'armure et le moment d'acquisition dans la campagne concernée. | [Hot Toys, Scar 2.0](https://www.hottoys.jp/item/view/100002087) |
| Wolf, AVPR | Deux plasma canons sur les deux épaules et un pistolet plasma sont documentés. Les deux montures nécessitent des instances distinctes. | [Hot Toys, Wolf Heavy Weaponry](https://www.hottoys.jp/item/view/100006517.php) |
| Berserker et Tracker, 2010 | Les deux personnages possèdent un canon dans leurs fiches respectives. Ces fiches ne fixent ni vitesse de rotor, ni cadence, ni nombre de projectiles par commande. | [Hot Toys, Berserker](https://www.hottoys.jp/item/view/100001616), [Tracker](https://www.hottoys.jp/item/view/100001667) |
| Hunting Grounds | IllFonic décrit des projectiles de plasma perforants et distingue projectile chargé et impact direct. Un entretien avec les développeurs décrit l'énergie partagée et la visée dégradée après perte du masque. | [IllFonic, armes](https://predator.illfonic.com/the-predator/), [notes 2.50](https://predator.illfonic.com/news/patch-notes-2-50/), [PlayStation, entretien de 2019](https://blog.playstation.com/2019/09/11/everything-we-learned-about-predator-hunting-grounds-at-gamescom-2019/) |
| Feral, Prey | La fiche officielle cite un lance-carreaux. Le dossier local dispose aussi des notes de production distinguant les carreaux à visée laser du plasma. Garder cette famille séparée. | [NECA, Feral](https://store.necaonline.com/collections/featured-at-comic-con/products/prey-ultramate-feral-predator-7-inch-scale-action-figure), [dossier local](v58-feral-lore-equipment.md) |

**Wolf :** ce lot anime son modèle sélectionné. Deux canons autonomes, leur ciblage indépendant et la conversion animée en pistolet ne sont pas implémentés ici. Ils restent un chantier distinct.

**Berserker :** conserver un éventuel rotor comme pièce animée indépendante. Ne pas déduire une mitrailleuse à trois projectiles d'une image frontale ou d'une description secondaire. La rotation de charge et le type de tir sont deux propriétés différentes, à confronter au montage diffusé du film.

**AVP :** Scar, Celtic et Chopper conservent leurs identifiants. Les écarts de dégâts et cadence déjà définis par le jeu ne sont pas des caractéristiques canoniques prouvées. Les vues des canons destinés aux trois chasseurs restent à examiner séparément.

## 3. Montage réellement raccordé

| Assemblage | Comportement actuel |
| --- | --- |
| Support standard | Deux liaisons rigides parallèles tournent sur leurs points d'attache ; le palier suit leur extrémité et porte la tête orientable. Les sprites ne sont pas étirés. |
| Wolf, Scar, Celtic, Chopper | Base du kit fixée au torse et à l'épaule, support distinct et canon mobile. La visée ne fait plus tourner tout le montage avec le bras du personnage. |
| Jungle Hunter et City Hunter | Corps et fût segmentés conservés ; leur raccordement ne devient pas artificiellement un nouveau mécanisme interne. |
| Boar | Image complète conservée. La teinte générale est disponible ; aucune séparation interne de matériaux ou d'articulations n'est inventée. |
| Bouche | La même transformation de pièce sert au rendu, à la lueur de charge et au départ du projectile. |

La fixation propose **celle du modèle**, **épaule gauche** ou **épaule droite**. Le côté anatomique reste stable lors du retournement. La configuration `reference` conserve l'attache d'origine quand le joueur ajoute seulement une couleur. Les transformations communes alimentent aperçu DOM et chasse Canvas.

Un kit doté de son propre socle masque le bras indépendant éventuellement équipé ; la sélection de ce bras reste conservée pour son retour avec un canon nu. Si une pièce du kit manque au chargement, le rendu utilise le modèle complet et la bouche du tir suit ce même modèle complet. Ce secours ne prétend pas animer des articulations absentes.

Le raccordement aux corps personnalisés utilise leurs véritables points d'épaule et évite d'appliquer deux fois le déplacement. Les tests couvrent notamment deux anatomies de référence différentes, les deux côtés, plusieurs déploiements et les poses arrêt/course/escalade. Cela ne certifie pas tous les dégagements de chaque famille Hornhead, Spiked ou Upgraded : la revue visuelle reste nécessaire.

### Calibration des bouches sur les PNG existants

Inspection visuelle du 11 décembre : `jungle-plasmacaster-barrel.png` (1774 × 887), ouverture gauche centrée approximativement en **(171, 512)** ; `boar-removable-shoulder-cannon-neca.png` (1536 × 1024), petite ouverture gauche en **(128, 313)**. Ces coordonnées, ajoutées aux deux assets de `producedArsenal.json`, sont des repères de placement dans les images actuelles. Elles ne mesurent pas les accessoires filmiques et conservent leurs statuts artistiques non validés. Le test ciblé vérifie que le projectile revient dans la zone visible de la bouche après transformation, avec le modèle réellement sélectionné.

## 4. Boucle de chasse

Le parcours raccordé est **rangé → déploiement → visée/charge → tir → récupération**, puis maintien ou repli. `huntCasterMotionV1` avance avec le temps de simulation : déploiement **0,28 s**, repli **0,34 s**, récupération du recul **0,16 s**, vitesse de rotation **7,5 rad/s**. Ces valeurs sont des réglages du jeu, sans équivalent canonique revendiqué.

La rotation rejoint progressivement l'angle demandé par le chemin angulaire court. L'axe atteint alimente le tir. Le support standard utilise un angle de repli local de **−1,35 rad**. Le module possède aussi un servo à butées testable, mais ce lot ne revendique pas de limites anatomiques mesurées pour chaque canon.

Un tir pendant le déploiement est refusé avant débit des ressources. Escalade, travail sur une prise et soin interrompent la charge et font rentrer le mécanisme. Le retrait du biomask retire le verrouillage ; le tir manuel reste disponible. Pause et temps invalides ne font pas avancer le servo.

L'énergie est débitée à l'émission réussie. Cooldown, chauffe, refroidissement et coût de charge restent gérés par `weaponModelGameplay`. Le verrouillage énergétique des missions et l'énergie insuffisante conservent leurs refus explicites. Le recul est déclenché une fois après acceptation du tir.

Le retour de tir n'est pas une glissière mécanique universelle : les pièces suivent les articulations effectivement déclarées par leur kit. Scar possède une charnière sans translation de recul ; son signal d'émission est visuel. Les temporisations ne certifient pas un recul filmique.

Le segment entre l'épaule et la bouche est contrôlé contre plateformes solides et couverts encore présents : une obstruction refuse le tir avant consommation, chauffe ou projectile. Le plasma n'a plus de délai de grâce lui permettant de traverser immédiatement un couvert.

La reprise de checkpoint conserve les ressources et retire l'état transitoire du servo/recul. Aucun nouveau système de panne aléatoire, de dommages persistants du canon ou de réparation mécanique n'est ajouté par ce lot.

## 5. Atelier et couleurs

Le banc **Pièces composées → Canon** sélectionne les modèles existants, la fixation et les couleurs socle/articulations/canon/plasma. La sélection visuelle ne débloque ni n'attribue une arme ; l'armurerie conserve la responsabilité de l'équipement. L'inspecteur des pièces apparaît pour les kits disponibles. Ce lot ne propose pas de mélange arbitraire de pièces entre modèles.

Les pièces réellement séparées prennent leur pigment selon leur rôle enregistré. Les couleurs secondaire, accent et lumière ainsi que la finition héritées sont conservées. Pour un monobloc, les commandes socle/articulations sont désactivées. Les zones de matière déduites de l'éclairage restent provisoires ; elles ne remplacent pas des cartes artistiques dédiées.

Trois palettes de personnalisation sont disponibles : **Acier sombre**, **Bronze patiné**, **Marques rouges**. Ce sont des choix d'atelier, pas des mesures de couleur des films. **Retirer les teintes de cet assemblage** restaure les couleurs héritées sans changer modèle, fixation ou autres assemblages.

L'énergie suit la priorité **pigment d'assemblage → préférence plasma → couleur d'origine**. Charge, émission et projectile l'utilisent ; le laser et ses trois points gardent leurs propres couleurs. Les couleurs invalides reviennent aux valeurs héritées. La sauvegarde accepte `reference` et rejette un assemblage mal formé sans perdre les autres réglages.

L'aperçu propose un cycle de quatre secondes, curseur, étapes directes, pause, sens de lecture, poses arrêt/course/escalade, biomask et pivots. Le curseur de visée va de **−60° à +35°**, plage d'inspection seulement. L'onglet masqué arrête l'animation ; le mouvement réduit conserve les étapes manuelles.

Un modèle monobloc sans support séparé affiche **Au repos / En visée**, avec une indication explicite que son repli articulé reste indisponible. Le banc n'annonce donc pas un mouvement absent de l'image. La lueur d'un canon placé derrière le corps reste à la profondeur de l'arme : elle ne dessine pas un faux œil de plasma devant le masque.

## 6. Geste, son et culture

Appliquer le [chapitre culturel](campagne/culture-yautja/README.md) et sa [fiche de relecture](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md). Le mouvement exprime le personnage et sa tâche : observation, duel, couverture d'un compagnon ou intervention. Ne pas inventer une interdiction universelle du plasma ; les restrictions et sanctions relèvent du code et de la scène effectivement établis dans la campagne.

Les sons existants sont conservés. Une nouvelle banque de servomoteurs et signatures propres aux variantes reste à produire et comparer. La lueur de charge et le flash sont raccordés à la bouche ; leur intensité tient compte du mouvement réduit.

## 7. Raccordement et validation

Raccordements principaux : `HunterPlasmacasterWorkbenchV1`, `HunterRigPreview`, `HuntCanvas`, `hunterCasterKinematicsV1`, `huntCasterMotionV1`, `hunterCasterColorsV188`, `hunterEquipmentColors` et les manifestes existants. Les identifiants des armes et leurs statistiques de famille sont conservés.

| Domaine | Contrôle disponible | État au moment de cette note |
| --- | --- | --- |
| Cinématique | `hunter-rig-v3`, `hunter-caster-kinematics-v1` et `hunter-caster-assembly-v1` : attaches, rigidité, axes, pièces et bouches. | **18/18 réussis**. |
| Chasse | `hunt-caster-motion-v1` : déploiement, ressources, interruption, masque, obstruction et émission. | **7/7 réussis** sur les fonctions de production. |
| Pigments/sauvegarde | `hunter-caster-pigments-v1` : pièces, monobloc, valeurs invalides, énergie, laser, reprise. | **7/7 réussis** lors de la revue indépendante. |
| Atelier/morphologie | `hunter-caster-workshop-v1` : sélection, restauration, cycle et épaules de deux anatomies. | **6/6 réussis**. |
| Navigateur | `qa-plasmacaster-workbench-v1` : établi réel, palettes, persistance, couleur plasma, cycle, fixation, échec d'écriture et mobile. | **8/8 scénarios réussis**, aucun asset manquant ni exception JavaScript ; captures ordinateur 1400 × 1100 et mobile 390 × 844. |
| Rendu de l'aperçu | `hunter-caster-preview-v1` : support unique, support séparé légitime, profondeur des effets et limites monoblocs. | **4/4 réussis** en rendu React réel. |
| Raccords voisins | Visée native, pigments LOT14, entrées de manette, côtés anatomiques, fourreau Golden et horloge optique. | **67/67 réussis** ; total de la recette : **109/109**. |
| Typage et build | TypeScript global puis périmètre de l'atelier. | Interrompus par l'environnement, code de sortie **137** ; typage non validé, build global non exécuté. |
| Art et variantes | Silhouettes, vues, dégagements et signatures propres à chaque référence. | Certification 1:1 non validée ; Wolf double autonome ouvert. |

Joindre aux résultats le commit, les commandes réellement exécutées et un parcours navigateur reproductible. Séparer analyse statique, tests comportementaux, interaction et revue artistique. Un build réussi ne valide pas la fidélité visuelle.

## 8. Variantes et travaux restant ouverts

Restent ouverts : Wolf à deux instances autonomes, conversion en pistolet, Berserker/Tracker documentés séparément, vues manquantes et morphologies à contrôler. Les familles PHG, NECA, comics et équipements de 2018/Badlands nécessitent leur propre inventaire. Les 35 références personnelles ne deviennent pas des modèles canoniques par leur présence dans l'atelier.

La production de sprites supplémentaires reste un chantier identifié. Aucun asset n'obtient le statut `validated` par génération, test automatique ou simple chargement : ce statut conserve le sens de revue artistique humaine défini dans le [guide du projet](GAMEDEV_AGENT_GUIDE.md).
