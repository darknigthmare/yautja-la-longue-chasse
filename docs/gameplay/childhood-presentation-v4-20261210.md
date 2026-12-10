# Enfance V4 · gestes et ressources des douze sorties

## Objet du lot

La V3 a livré deux sorties pour chacun des six foyers, avec des règles spatiales, une charge suivie, des signaux reçus et un retour distinct du compte rendu. La V4 rend ces actions visibles dans `NurseryPrologueScreen` et charge les images correspondant à la partie du prologue en cours. Elle s’appuie sur `main` au commit `c8345f74a01ef491f1145fd20d71f72c0cf04766` ; la branche de travail est `feature/life-paths-v4-20261210`.

Les parcours, les dialogues des six origines et le journal `chaptersV3` gardent leur propriétaire V3. Les contrats du récit restent décrits dans [Enfance V3](childhood-chapters-v3-20261209.md). La V4 ajoute une présentation locale après l’acceptation d’une commande par l’écrivain de campagne ; elle n’ajoute aucun champ de sauvegarde.

## Gestes réellement utilisés

Les cellules ont été ouvertes et inspectées dans les atlas Youngling existants avant leur affectation. Les personnages conservent leurs dessins Yautja, leur morphologie de naissance, leurs orientations, leurs pivots et leurs ancres de main. Le partenaire conserve le dessin rival existant. Aucun nouveau corps, silhouette humaine, rig ou ensemble de sprites n’est introduit dans ce lot.

| Action confirmée | Présentation V4 | Cellule source |
| --- | --- | --- |
| Observer une trace, identifier un relais | Le jeune s’abaisse au point atteint ; la pose attend la fin de son déplacement interpolé | Première cellule `ko`, où le jeune est à genoux |
| Transmettre un signal | Le joueur lève le bras ; un repère visuel rejoint le destinataire autorisé | Deuxième cellule `ready` |
| Répondre au signal d’un partenaire | Le partenaire lève à son tour le bras avant d’avancer d’un appui | Deuxième cellule `ready`, puis marche native |
| Prendre une charge | Abaissement, puis mains ouvertes ; l’objet rejoint l’ancre de main | Première cellule `ko`, puis première cellule `throw` |
| Ajuster une attache | Pose basse auprès de la charge confirmée | Première cellule `ko` |
| Faire halte avec une charge | L’objet est posé aux pieds pendant la halte puis repris | Première cellule `ko`, objet interpolé entre le sol et l’ancre |
| Rendre une charge | Mains ouvertes, abaissement et dépôt ; l’objet fixe n’est dessiné qu’après le dépôt animé | Première cellule `throw`, puis première cellule `ko` |
| Rendre compte au guide | Présentation mains ouvertes après le retour accepté | Première cellule `throw` |

Les noms `ko`, `ready` et `throw` appartiennent au manifeste historique. La V4 sélectionne les cellules observées ; elle n’active ni blessure, ni KO, ni attaque dans les règles de l’enfance. La seconde cellule `ko`, allongée, n’est jamais utilisée pour ces gestes. Le déplacement avec charge garde le cycle de marche natif et son ancre de main par cellule. Ce réemploi ne constitue pas un nouveau cycle de portage dessiné image par image.

Le signal d’un partenaire respecte l’ordre de présentation : émission, réponse visible, puis déplacement. L’autorité reste la commande déjà validée par `childhoodChaptersV3`. Le renderer n’invente pas un destinataire invisible ni une connaissance à distance. Lorsqu’un partenaire répond, son nom et « reçu » partagent un même libellé, pour éviter deux textes superposés au-dessus de sa tête.

`childhoodGestureV4.ts` contient seulement le type du geste, son avancement local, le choix des cellules et l’ancrage de l’objet. Le geste n’est créé qu’après une écriture acceptée. Une écriture refusée laisse position, objet, partenaire et dernier geste confirmé inchangés. Après fermeture puis réouverture du navigateur, la sauvegarde reprend l’action confirmée sans rejouer artificiellement une animation ancienne.

## Pause et mouvements réduits

La pause bloque l’interpolation, l’horloge visuelle et l’âge du geste. L’animation attend aussi que le personnage ait rejoint l’appui auquel appartient la commande. Son temps est plafonné par image, pour éviter qu’un retour d’onglet saute une séquence entière en un seul incrément.

La préférence de mouvements réduits supprime les déplacements et transferts interpolés. Une cellule explicite reste visible : bras levé pour le signal, pose basse pour l’observation ou la halte, mains ouvertes pour le portage. La règle de réception, le souffle, les actions disponibles et la sauvegarde restent identiques. Les commandes existantes au clavier, à la manette et au tactile passent par le même écrivain de campagne.

## Chargement des images par scène

Le chargement précédent demandait dès le foyer les images de l’arène, du village commun, de la lame, du trajet de sortie et de l’audience adulte. La liste mesurée comprend **19 images** pour les profils équilibrés inspectés. Les scènes V2/V3 du foyer n’utilisent que les quatre atlas de jeunes, joueur et rival dans les deux orientations, et l’atlas de l’instructeur.

`nurserySceneArtV4.ts` distingue maintenant deux périmètres :

- **Foyer** : ces cinq images seulement, avec validation des cadres d’acteurs ; un seul fond V2 ou V3 est demandé selon l’étape visible.
- **Suite du prologue** : la banque historique complète, avec les scènes et le corps Unblooded pour l’accueil. Les sauvegardes qui commencent déjà dans ces phases chargent directement cette banque.

La transition du foyer vers la suite attend la banque complète. La dernière image de la transition `loading` → `prompt` ne transmet jamais une banque partielle au renderer historique du village. Le chargement possède un `AbortController` ; quitter une scène ou relancer une demande annule ses requêtes encore en attente, retire les callbacks et empêche un ancien décodage de remplacer la scène courante. L’API historique `validateNurseryArt` garde sa liste complète par défaut ; le foyer fournit explicitement sa liste d’acteurs.

| Profils vérifiés | Banque du foyer | Banque complète | Un tampon RGBA du foyer | Un tampon RGBA complet |
| --- | ---: | ---: | ---: | ---: |
| `classic-balanced`, `feral-balanced`, `super-balanced` | 5 images | 19 images | 31 451 712 octets, environ 30 Mio | 119 541 120 octets, environ 114 Mio |

Les valeurs utilisent les dimensions réelles des PNG : largeur × hauteur × 4 octets, hors fond courant. La baisse de ce budget théorique est d’environ **73,7 %** pendant le foyer. Elle ne mesure ni la mémoire résidente de Chromium, ni les copies GPU, ni le coût de son cache. Le crash observé lors de la qualification V3 n’est pas attribué à ces images : sa cause n’a pas été établie.

## Sauvegardes et culture

Les anciennes sauvegardes V1 et V2 conservent leur parcours. Aucun chapitre n’est ajouté rétroactivement ; aucune réussite, position, réception de signal ou origine familiale n’est recalculée par le système d’animation. La version et le bornage du journal V3 ne changent pas. Les tests historiques du vrai écrivain de campagne, de l’import et des transitions restent applicables.

Les six foyers sont des créations du jeu, selon la fiche V3. Les gestes représentent l’observation accessible, l’entraide, l’entretien du matériel et le retour auprès d’un guide. Une tâche d’enfant ne produit ni rang Blooded, ni trophée de chasse, ni culpabilité héritée. Le rôle du guide et la morphologie ne constituent pas une mentalité canonique imposée. Les dessins procéduraux de jarre, cadre, plaque, flotteur et relais demeurent des objets d’exercice originaux ; ce lot ne revendique aucune fidélité visuelle officielle 1:1.

## Qualification livrée

La qualification est détaillée avec les commandes et les captures dans [le dossier QA V4](../qa/life-paths-v4-20261210/childhood/README.md).

- **20/20 tests historiques** : règles V3 des 72 couples sortie/origine, parcours V1/V2, journaux, reprise et écrivain de campagne.
- **6/6 tests V4** : listes de ressources, banque historique complète, annulation des demandes, cellule d’observation, pause, signal reçu, mouvements réduits et transfert d’objet sans doublon.
- **30/30 tests de rendu historiques** : présentation V47, composition de victoire V71 et continuité V72.
- **4/4 tests V214** : 17 anatomies, prises sur pixels des deux corpulences extrêmes, continuité vers le duel, l’accueil, le dojo, les toits et la première chasse.
- **12/12 sorties dans Chromium** : véritable `NurseryPrologueScreen`, dessins natifs, retour parcouru et compte rendu distinct ; trois fermetures puis réouvertures complètes de Chromium par sortie ; zéro erreur de page et zéro échec de ressource.

La recette utilise un hôte de test autour du vrai composant et un checkpoint local stocké sur disque. Elle ne représente pas une partie complète depuis `GameClient` ni une qualification de tous les navigateurs, de toutes les manettes physiques ou de toutes les anatomies à l’écran. La revue des pixels couvre les cellules sources et les captures nommées dans le dossier QA. Les 17 recettes morphologiques sont vérifiées par les tests historiques ; ce chiffre n’est pas présenté comme 17 traversées navigateur.

## Limites artistiques restantes

Les douze parcours gardent leurs appuis discrets et leurs fonds V3. Le lot améliore les gestes contextuels avec les cellules existantes ; les transitions corporelles entre ces cellules ne sont pas un nouveau travail d’animation articulée. Les cellules de signal et de mains ouvertes restent partagées avec le prologue historique. Une production artistique ultérieure peut fournir des séquences d’observation, de portage et de coopération propres à chaque jeune, avec une revue humaine dédiée. Aucun statut de certification humaine 1:1 n’est posé par cette livraison.
