# Succession V6 — relire la vie close avant de commencer la suivante

## Problème constaté

Le jeu possédait déjà le legs V152, la création d’un descendant dans un autre emplacement, la galerie du mausolée et l’arme unique des Archives des Lignées. Toutefois, le menu proposait un legs dès son scellement, même quand son propriétaire Elder continuait sa carrière. Le scellement et la clôture de la vie étaient deux actions distinctes dans les règles, mais la création d’un descendant n’exigeait que la première.

La V6 conserve les registres existants. `successionV6.ts` en dérive une lecture commune ; aucun deuxième testament et aucune seconde récompense ne sont créés.

## Trois clôtures attestées

| Clôture existante | Ce que la revue vérifie |
| --- | --- |
| Retraite volontaire | Le journal V1 contient la retraite, son identifiant désigne le même testament Elder et sa date suit le scellement. |
| Mort Hardcore | La mort est enregistrée, le joueur a confirmé la clôture et les dates sont cohérentes. Une mort encore en attente ne transmet pas le legs. |
| Sacrifice Black God | La victoire précède le sacrifice confirmé et le testament. Cette voie reste identifiée comme récit propre à la campagne. |

Les réducteurs V155 et V162 permettent de conserver un testament qu’un Elder avait préparé avant sa mort ou son sacrifice. Cette compatibilité est maintenue : la cause de clôture affichée peut donc différer du déclencheur du testament. La légende, les chiffres et les objets du legs ne sont pas recalculés silencieusement.

Un journal futur, une fin contradictoire, un autre propriétaire, un testament non concordant ou une chronologie inversée bloque la nouvelle transmission. Une inscription `bad-blood-e2` ne remplace pas une clôture jouable : cette fin ne possède pas encore le parcours terminal nécessaire.

Les héritages déjà reçus dans les sauvegardes antérieures restent lisibles. Cette garde porte sur une nouvelle création ; elle ne retire ni le masque, ni l’arme, ni l’honneur d’un descendant existant.

## Revue avant création

Le panneau `SuccessionReviewPanelV6` présente côte à côte la chronique source et le nouvel individu : emplacement, nom, origine, corps choisi et mode de mort. Il précise ce que le legs contient et rappelle l’état de la légende au moment du scellement.

La confirmation porte sur cette présentation entière. Changer la source, le descendant, les options ou les données présentées retire l’accord local. Le panneau ne sauvegarde rien ; le véritable service d’emplacements doit confirmer que les données et le propriétaire correspondent toujours à la revue.

Le descendant conserve le début de campagne existant : naissance et enfance, origine choisie, reconnaissances à acquérir. Le bonus d’héritage existant reste **100 d’honneur**, appliqué une fois. Le rang, les prises, les fonctions et les accords des compagnons appartiennent à l’ancien chasseur. L’arme léguée reste aux Archives des Lignées jusqu’au rang permettant son port.

## Continuité du reçu de transmission

Une revue prépare en lecture seule le document exact du nouvel individu. La confirmation vérifie les campagnes, leurs copies de secours, les annexes concernées et les anciennes archives reconnues sous le verrou existant. Une modification depuis la revue demande une nouvelle lecture. Une écriture dont la relecture a échoué peut être réconciliée avec ce même document ; elle ne recalcule ni l’identité ni les 100 points d’honneur.

Les emplacements conservent désormais un reçu optionnel des testaments déjà transmis. Ce reçu accompagne leurs remplacements et leurs copies de secours. Les anciennes archives de remplacement et de récupération sont également consultées quand le stockage permet de les énumérer. Réimporter un descendant différent du même testament ne contourne donc pas une réclamation reconnue. Les campagnes antérieures restent lisibles sans ce champ.

Cette protection porte sur les reçus conservés et reconnaissables. Des octets totalement illisibles dans une ancienne récupération ne permettent pas de reconstituer un testament ; les [limites et scénarios de stockage](../qa/life-paths-v6-20261210/succession/README.md) détaillent ce cas. Aucun contenu historique n’est supprimé pour rendre la transmission possible.

## Une mémoire correcte des apprentis

La mémoire commune aux écrans de retraite, de mort Hardcore et de sacrifice distingue maintenant les états personnels V5 :

- proposition d’épreuve acceptée, sans retour validé ;
- preuve revenue avec son témoin, reconnaissance encore à accomplir ;
- Blooded effectivement reconnu, avec la forme partagée ou sobre consignée.

Le dossier rappelle la mission, la date du retour et le témoin enregistrés. La disponibilité du compagnon reste celle du dernier relevé. Une reconnaissance Blooded n’efface donc pas une mort ou une disparition ultérieure.

Les deux parcours historiques des cadets restent visibles lorsqu’un accord V2 a été commencé ensuite. Le passage par ce mémorial est une lecture : il ne fait progresser aucun apprenti et ne recrute personne dans la nouvelle partie.

## Source et portée culturelle

La transmission, ses lieux et les quatre éléments du legs appartiennent à la [bible de campagne](../campagne/BIBLE_DE_CAMPAGNE.md), déjà documentée par `heritageV152.ts`. La retraite volontaire demeure un choix de conception du projet. Les scènes du Black God ne sont pas présentées comme un rite canonique universel.

La relecture suit les questions de [parenté et transmission](../campagne/culture-yautja/PARENTE_ET_TRANSMISSION.md) et la [fiche culturelle](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md) : attribuer le fait à son auteur, ne pas confondre l’objet remis et le mérite de la prise, conserver l’accord propre de chaque compagnon.

Les [preuves du domaine](../qa/life-paths-v6-20261210/succession/README.md) couvrent les réducteurs réels, la compatibilité des registres, vingt propositions d’apprentissage, un retour natif et la mémoire du rite. La précondition Elder des scénarios emploie le seuil de carrière du jeu et reste Elder après relecture de la sauvegarde ; elle n’invente aucune reconnaissance narrative. Les gestes de confirmation et les écritures du menu font l’objet de la qualification de l’intégration. Cette livraison n’annonce pas de nouvelles cinématiques funéraires, de généalogie biologique complète ou de vieillissement continu.
