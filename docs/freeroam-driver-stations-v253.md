# V253 — trois sièges observés et quatre postes de conduite encore ouverts

## Raccords ajoutés

Cette continuation part du contenu V252 publié dans `a87c9d81f3b6db1194100e0f73f279c155086e2e`.
Les sept PNG des postes précédemment non calibrés ont été examinés. Leurs octets, dimensions
et SHA-256 sont conservés dans le [manifeste V253](../app/game/data/homeworldTraversalProfilesV253.json).
Les acquisitions, commandes, collisions et données de campagne restent sous leurs propriétaires existants.

| Machine | Rôle dans la bible conservée | Raccord visible retenu |
|---|---|---|
| Canopy Glider | Un pilote | Nacelle ouverte avec assise en filet, entre les ailes. |
| Escape Orb | Un occupant | Siège central, accoudoirs et sol intérieur de la bulle. |
| Chariot de l’Arbitre | Un Arbitre et deux gardes | Titulaire du trône frontal ; les gardes ne sont pas ajoutés dans ce lot. |

Le Canopy présente une divergence de production : la bible décrit un harnais central et le travail précédent
attendait une pose suspendue ; son PNG existant montre une assise ouverte en filet. Le raccord suit cette
assise effectivement visible. Il ne valide pas un harnais sous les ailes, une posture de vol suspendue,
le repli dorsal ou les animations propres au planeur.

Le Chariot reçoit une **composition de titulaire du trône**, pas un nouveau poste de pilote. Son entrée
« Non possédable » et ses règles de disponibilité restent intactes. La recette peut présenter une apparence
sur ce trône sans conférer sa possession à une sauvegarde.

## Corps, contacts et profondeur

Les trois profils emploient le solveur monté existant. Le bassin rejoint le centre du siège observé ;
les membres gardent leurs longueurs et les corps leur morphologie. Les mains atteignent les accoudoirs
ou rails dans la limite de leur anatomie ; les prises adaptées restent reliées au support source.
L’écart entre prise source et main atteinte est conservé dans le diagnostic.

Les deux côtés du corps sont placés devant le dossier de ces trois sièges. Les pixels des surfaces proches
reprennent ensuite leur place devant le personnage : rail de nacelle, strut d’aile et nez du Canopy,
accoudoirs et rebord de siège de l’Orb, accoudoirs, tablier et crête avant du trône. Les anciens profils
gardent leur ordre de passes antérieur.

Dans l’Orb, un polygone mesuré sur l’intérieur visible de la bulle limite **toutes les passes du personnage**,
ses équipements et les liaisons de contact. Trois petites régions du PNG apportent des reflets après
les mains, à opacités explicites de 0,22, 0,16 et 0,16. Le siège entier n’est pas repeint comme une couche
de verre. Cette opération réutilise le dessin ; elle ne prétend pas reconstruire l’optique, les fissures
animées ou les faces cachées du vitrage.

Les largeurs d’affichage de 220, 190 et 220 unités pour Canopy, Orb et Chariot sont des choix de présentation.
Elles ne constituent pas une certification des dimensions physiques ou des échelles biologiques.

## Les quatre postes qui restent non calibrés

| Machine | Observation et limite |
|---|---|
| Skiff de déploiement | Six sièges visibles pour les six chasseurs ; le poste séparé du septième membre, le pilote, n’est pas identifiable. Un siège passager n’est pas rebaptisé pilote. |
| Grand Trophy Hauler | Arches, treuils et plateforme de charge visibles ; aucun poste du pilote distinct des deux opérateurs. |
| Forge mobile | Le poste proche du bras de forge appartient à l’atelier ; l’image ne permet pas de le distinguer d’un poste d’artisan. |
| Sled du voleur de trophées | Cage, émetteurs et pinces de chargement visibles, sans siège ni commandes distincts. Le joueur n’est pas installé dans la cage à trophées. |

Le diagnostic conserve leur présentation générique non certifiée. Il ne déclare pas ces quatre cas terminés.

Le cumul V251–V253 comprend **19 profils de véhicule et un profil de monture Ice Fang**. Avec le transport
natif Sand Skimmer, **20 véhicules** disposent d’un placement dédié. Sur les 34 machines revues,
les autres catégories restent sept cabines sans silhouette extérieure, un drone sans pilote,
quatre postes non calibrés et deux sources exclues.

## Vérification de code et de sources

Le [rapport de tests](../production/freeroam-continuation-v253/driver-stations/unit-report.json) décrit les commandes exécutées :

- **7 tests réussis** dans les suites V252 et V253, aucun échec ni test ignoré dans cette commande.
- **24 PNG vérifiés** : les 17 sources des profils antérieurs, puis les sept images revues ici. Identité SHA-256,
  dimensions, pixels visibles et transparence réellement présents sont contrôlés.
- **5 226 configurations V252** conservées et **1 206 configurations V253** : trois sièges × 67 apparences
  × deux orientations × trois vitesses.
- Dans V253, erreur maximale des pieds de `4,0194366942304644e-14` pixel à zoom 1 ; bassin sur le siège
  et longueurs des segments conservées. Les centres du visage et les contacts de l’Orb restent dans sa bulle.
- **Écart maximal des mains : 5,533958489167723 pixels à zoom 1.** Il concerne l’Orb,
  `ref10-heavy-cannon-statue`, direction droite (`heading = 0`), vitesse 200, distance de phase 137,
  main arrière. Ce nombre n’est pas attribué au Chariot, dont le maximum mesuré est de 5,329561340 pixels.
- Le vrai corps de fonction `drawTransportPoseV238` vérifie, avec contexte de rendu contrôlé,
  les clips de toutes les passes, l’ordre des reflets après les mains, le facteur d’alpha du contexte appelant,
  l’absence de reprise supplémentaire sans occupant et le comportement des anciennes cabines.

Le seuil technique de six pixels n’est pas une validation artistique ni une affirmation d’adhérence parfaite.
Les contrôles de matrices et de contexte ne remplacent pas les images de composition.

## Recette Canvas

La recette [qa-traversal-profiles-v253.mjs](../scripts/qa-traversal-profiles-v253.mjs) a réussi,
avec les SHA des sources inchangés entre compilation et fin de capture :

- 30 compositions réelles : trois sièges, deux orientations et cinq apparences
  (Classic, Super, Young, Spiked Tail, Feral portant le backpack effectivement sélectionné) ;
- 14 comparaisons sans aucun pixel différent sur sept anciens postes, en isolant le changement de renderer V253
  face au renderer V252 et en gardant exactement les mêmes modules d’avatar et catalogues courants.
  Les cinq anciens postes habités doivent charger un nombre strictement positif de calques ; la cabine fermée
  War Skiff et le Tracker Drone sans pilote doivent en conserver zéro ;
- deux contrôles du clip de l’Orb, exécutant la fonction de production avec des marqueurs de test,
  et deux témoins négatifs désactivant le clip dans la fixture seulement ;
- quatre gros plans réels pour montrer la limite de portée maximale et inspecter le visage et les mains
  sous les trois régions de reflet.

Les marqueurs du contrôle de clip ne sont utilisés ni dans les compositions réelles ni dans le jeu.
Le [rapport Canvas](../production/freeroam-continuation-v253/driver-stations/canvas-report.json) conserve
les nombres, contacts, SHA et résultats : **zéro asset manquant, zéro erreur JavaScript**. Chromium et le
serveur de recette sont fermés à l’issue du passage, y compris si le lancement du navigateur échoue.

Le contrôle du bord conserve un cas de rasterisation explicite. Deux essais initiaux, conservés dans le
dossier de preuve, ont échoué sur la règle « aucun pixel hors du masque à alpha arrondi ». Le sens droit
présente un pixel au point `(469, 286)`, d’écart maximal 4/255, avec un alpha identique de 252 dans les deux
images. Son centre se trouve 0,535740 pixel hors du contour, mais son carré coupe réellement le polygone
sur **0,01199545 pixel carré**. Une intersection analytique du carré et du polygone identifie cette couverture
partielle, sans élargir le contour de la bulle. La version finale conserve le compte brut d’un pixel de bord,
et ne détecte aucun pixel modifié d’écart supérieur à 3/255 hors du masque qui soit dépourvu de cette
intersection. Les témoins sans clip exposent respectivement **368 530 et 368 529 pixels** extérieurs,
jusqu’à **342,39 pixels** du bord ; ils vérifient que le contrôle détecte une suppression réelle du clip.
Aucun changement du renderer de production n’a été nécessaire pour ce diagnostic.

Captures réelles et inspection :

- [Trois sièges, cinq corps, sens gauche](../production/freeroam-continuation-v253/driver-stations/canvas-occupied-stations-left.png).
- [Trois sièges, cinq corps, sens droit](../production/freeroam-continuation-v253/driver-stations/canvas-occupied-stations-right.png).
- [Gros plan du cas maximal Orb / ref10](../production/freeroam-continuation-v253/driver-stations/canvas-contact-detail.png) :
  la croix rouge indique la prise cible, le cercle clair la main réellement atteinte. L’écart visible reste
  de **22,132834 pixels à zoom 4**, distinct du maximum de **5,533958 pixels à zoom 1** ; aucune main
  éloignée n’est présentée comme parfaitement au contact.
- [Gros plan du visage, des mains et des reflets](../production/freeroam-continuation-v253/driver-stations/canvas-glass-detail.png) :
  les régions de reflet ne montrent pas de nouvelle pièce opaque de siège ou de montant sur le visage
  ou les mains dans les deux sens inspectés.

Le [reçu d’inspection visuelle](../production/freeroam-continuation-v253/driver-stations/visual-review.json)
identifie les captures par SHA-256. Cette inspection de compositions ne certifie ni une fidélité artistique
1:1, ni toutes les combinaisons d’équipement, ni le jeu complet.

## Reproduction et portée

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-profiles-v252.test.mjs \
  tests/homeworld-traversal-profiles-v253.test.mjs

CHROMIUM_PATH=/path/to/chromium node scripts/qa-traversal-profiles-v253.mjs
```

Le serveur lit les octets publics locaux ou les blobs exacts `HEAD:public/...` dans un checkout sparse.
La recette ne télécharge pas de navigateur et n’extrait pas le répertoire public. Les sept PNG de revue
ont été ouverts séparément depuis des copies temporaires exactes ; aucun fichier source n’a été retouché.

Le guide de développement du projet, la documentation installée sur la frontière serveur/client
et les références épinglées `create-game-assets` / `custom-engines` ont été consultés.
Les images conservent leur état de production antérieur : aucune validation humaine 1:1, nouvelle
anatomie directionnelle, animation de véhicule, performance globale ou campagne complète n’est revendiquée.
