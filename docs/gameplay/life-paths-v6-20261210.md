# Parcours de vie V6 — transmission, mémoire et personnages

## Résultat

Ce lot poursuit « Vérifier et développer le code » dans la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315), après la V5 publiée dans `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2`. Il améliore le passage d’une vie de chasseur à la suivante, la mémoire des apprentis et le rendu de leurs masques. Les parcours d’enfance, les épreuves personnelles et les interceptions Enforcer livrés précédemment restent en place.

| Volet | Changement accessible | Référence |
| --- | --- | --- |
| Succession | Une vie effectivement close ouvre le legs ; le menu fait relire le descendant et les objets transmis avant création | [Détail du parcours](succession-v6-20261210.md) |
| Continuité | Un changement de sauvegarde invalide la revue ; un échec d’écriture reste récupérable ; un legs reçu reste réservé après remplacement ou récupération | [Qualification du domaine et des reçus](../qa/life-paths-v6-20261210/succession/README.md) |
| Mémoire | Les apprentis reconnus Blooded gardent leur vraie épreuve et leur témoin dans les trois mémoriaux de fin de vie | [Domaine et mémoire](succession-v6-20261210.md#une-mémoire-correcte-des-apprentis) |
| Apparence | Les masques enregistrés du rig DOM retrouvent leur largeur native, notamment la Carapace sombre de Narek | [Comparaisons avant/après](../qa/life-paths-v6-20261210/apprentice-fit/README.md) |
| Intégration | Correction TypeScript, anciens tests raccordés aux services courants, reprise navigateur attendue jusqu’au chargement réel, inventaire de sources actualisé | [Qualification centrale](../qa/life-paths-v6-20261210/qualification.md) |

## 1. Choisir la prochaine vie

Le jeu possédait déjà l’héritage V152 et ses lieux. La V6 raccorde désormais la création du descendant à une fin attestée par le système concerné : retraite volontaire, mort Hardcore après sa confirmation, ou sacrifice Black God. Un Elder peut préparer son testament pendant sa carrière ; ce seul sceau ne suffit plus à ouvrir une nouvelle transmission.

La revue conserve les chiffres du testament au moment de son scellement. Si le chasseur avait préparé son legs avant de mourir ou de choisir le sacrifice, ce document antérieur reste le sien. La nouvelle cause de clôture n’invente pas un deuxième testament.

### Chemin du joueur

1. Achever la clôture du précédent chasseur par le parcours existant.
2. Revenir au menu, ouvrir **Campagne → Nouvelle partie**, puis choisir un emplacement libre.
3. Choisir le nom, l’origine, le corps et le mode de la nouvelle vie, puis le legs disponible.
4. Ouvrir **Examiner la transmission vers ce descendant**. Les deux parties et les choix sont présentés ensemble.
5. Confirmer ce legs pour ce descendant. Le menu crée la partie puis ouvre son début de campagne.

Un legs indisponible reste expliqué. Il n’est pas remplacé silencieusement par une création sans héritage. Annuler la revue laisse les archives et les choix de campagne intacts.

Le descendant reçoit les éléments déjà définis par le projet : masque au mausolée, arme aux Archives des Lignées, légende et **100 d’honneur** de départ. Le rang et le droit de porter l’arme suivent toujours sa propre progression. Les compagnons, leurs accords, les trophées et les fonctions acquises restent dans la chronique de l’ancien chasseur.

### Écritures et reprises

La revue prépare en lecture seule un document précis, avec une identité de descendant déterminée. La confirmation compare les campagnes, leurs copies de secours et les annexes observées sous le verrou du navigateur. Un changement depuis cette revue impose une nouvelle lecture.

Si le stockage refuse la création, les anciens documents restent en place et le même choix peut être réessayé. Si la création réussit mais que l’ouverture échoue, le message indique **Charger une partie**, l’emplacement du descendant et son point de reprise. Le joueur peut reprendre cet individu sans en créer un second.

La chronique du précédent chasseur est sauvegardée avant le changement de propriétaire. Un ancien checkpoint antérieur à sa retraite ne peut pas rouvrir cette vie close.

## 2. Un seul reçu par transmission

Le contrôle de transmission conserve désormais les reçus dans les emplacements et leurs copies de secours. Remplacer plusieurs fois la partie d’un descendant ne rend donc pas son legs disponible à nouveau.

Les anciennes archives reconnues de remplacement, migration et récupération sont aussi consultées en lecture seule. La revue conserve leur inventaire : ajouter une archive après la préparation invalide la confirmation, même si les fichiers déjà observés n’ont pas changé.

Un import qui contient un héritage ne peut pas contourner une réclamation connue en donnant au descendant un autre propriétaire. Les imports de campagnes sans héritage gardent leur parcours ordinaire. Les héritages déjà reçus avant V6 conservent leurs objets et leur progression.

Les limites de récupération restent explicites : le stockage navigateur peut énumérer ses archives ; un adaptateur minimal peut ne pas le permettre. Des octets totalement illisibles ne suffisent pas à reconstituer un reçu disparu. La [qualification](../qa/life-paths-v6-20261210/succession/README.md#reçus-et-archives-de-secours) distingue ces cas des documents valides, futurs ou endommagés encore reconnaissables.

## 3. Conserver le mérite des apprentis

La mémoire commune aux écrans de retraite, de mort Hardcore et de sacrifice lisait encore l’étape de formation V2. Un apprenti reconnu Blooded en V5 pouvait donc y apparaître comme simplement prêt pour son épreuve.

La V6 relit le dossier personnel validé. Elle distingue une épreuve préparée, un retour qui attend sa reconnaissance et un rite confirmé. Lorsqu’une preuve existe, elle rappelle la mission, le retour, le témoin et la forme de reconnaissance consignée.

L’état du compagnon demeure visible au dernier relevé. Un rite Blooded n’efface pas une mort ou une disparition ultérieure. Les parcours antérieurs des deux cadets de bord restent conservés. Le mémorial est une lecture de la vie de ce mentor ; il ne transfère aucun compagnon vers le descendant.

## 4. Masques : corriger la déformation avant de changer les réglages

La réserve graphique notée en V5 pour Narek a été reproduite avec les vrais styles de l’application et sans équipement. Le navigateur imposait aux images du rig un `max-width: 100%`, adapté aux images ordinaires mais incompatible avec certains rectangles enregistrés. Leur largeur était limitée tandis que leur hauteur et leur position conservaient les valeurs demandées.

Pour Narek, le masque demandait environ 364 unités de largeur dans le repère du rig et n’en recevait que 256. Son émetteur suivait toujours la transformation correcte, ce qui rendait le décalage visible.

La correction retire cette limite uniquement dans le rendu des pièces possédant un rectangle enregistré. Les images, les réglages par masque et tête, les pivots et les sockets restent ceux du registre. Le Canvas conserve son rendu existant.

La vérification porte sur **vingt profils, trois poses, deux orientations et deux états du masque**, soit **240 cas**, réalisés sans armure, brassard ni armes. Les 108 divergences mesurées avant correction disparaissent dans la passe corrigée. La recette vérifie 126 images natives par leur identité Git et leur empreinte, puis contrôle Narek équipé dans les archives.

Le fichier `berserker.webp` utilisé par cette sélection appartient ici à la **Carapace sombre**, création de clan du catalogue. Ce nom de fichier ne constitue pas une attestation de reproduction du masque du film. Les vingt profils utilisent actuellement quatre gabarits ; cette passe ne prétend pas créer de nouvelles anatomies ni certifier toute leur production artistique.

## Cohérence avec le jeu et les sources

La transmission, ses lieux et les quatre éléments du legs suivent la bible déjà utilisée par V152. La retraite reste une décision de conception du projet. Les scènes du Black God appartiennent au récit de cette campagne ; la V6 n’en fait pas une coutume universelle de la franchise.

Le mérite demeure associé à l’individu qui l’a acquis. Les témoins, les morts et les retours ne sont pas réécrits pour simplifier la succession. Aucune commande nouvelle ne fait vieillir les compagnons ni avancer automatiquement l’époque.

Cette livraison ne produit pas de nouvelles cinématiques funéraires, de généalogie biologique complète, de vieillissement continu ou de rite Blooded animé inédit. Elle rend la transmission existante cohérente, vérifiable et mieux reliée à la mémoire de la vie précédente. Les [preuves et limites](../qa/life-paths-v6-20261210/qualification.md) distinguent les tests du moteur, les interactions navigateur, le contrôle de géométrie et les portes globales GitHub.
