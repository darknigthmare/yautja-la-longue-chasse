# Insertion et récupération en 3D

La simulation fournit les positions, les vitesses, la poussée et la progression des manœuvres. `World.ts` place le vaisseau et le chasseur, règle la caméra et transmet ces valeurs à `Deployment.ts`. Les maillages sont construits localement avec Three.js. Le repère utilise le mètre, avec +Y vers le haut et la proue dirigée vers −Z.

## Traversée de la baie et raccord avec l’orbite

La fonction [bayPose](../../app/game/spee/launch.ts) utilise le temps de simulation à 60 Hz. La rampe rentre en 0,92 s et le volet finit de se fermer à 1,16 s. La navette avance à partir de 2,52 s et survole le seuil à 2,28 m de hauteur. L’ouverture se situe à −12,55 m dans le repère du pont. La caméra suit le même axe à 18 m de la coque. En portrait, le champ s’élargit dans la baie, puis le bras de caméra s’allonge une fois le seuil dégagé.

Le jeu compose le fond orbital et le modèle local dans le même contexte WebGL. Pendant le départ, l’horizon vu par le sas correspond à l’entrée de la trajectoire vers l’aire. Au changement de repère à 7,5 s, le centre local de la coque se trouve à environ 90,5 m de son berceau. L’arc du globe prend alors le relais. Il n’existe aucune carte d’attente entre les deux. La géométrie locale de mission apparaît sous le couvert nuageux à l’approche du secteur, à moins de 20 km sur Terre. La transition conserve le même modèle de navette.

Les [tests de sortie](../../tests/spee-launch.test.mjs) couvrent le seuil, les contrôles du siège, la reprise, la marche arrière et le refus d’une carte périmée. Le [parcours Chromium](../../scripts/qa-spee-launch.mjs) part du menu de l’édition autonome. Il vérifie la caméra et l’identité de la carte jusqu’à la marche.

## SPEE 11 · Amarrage au vaisseau-mère

Au retour d’une mission, confirme le retour au hangar depuis l’orbite terrestre. En vol libre, demande le rappel de la navette vers le vaisseau-mère. Le guidage rejoint un point situé **850 m devant le berceau**, décalé de 36 m à tribord et de 28 m vers le haut. La navette s’y immobilise face au sas. Le point d’alignement et la baie sont attachés au même repère. La latitude, la longitude, l’altitude et le cap du vaisseau-mère déterminent l’horizon en vol libre.

L’[amarrage](../../app/game/spee/docking.ts) prend **20 s** après alignement. La touche **F** bascule entre le temps normal et une lecture huit fois plus rapide. La touche **X** interrompt la rentrée et fait retracer le couloir en sens inverse. La navette retrouve son point de départ en orbite ou en vol libre. Une interruption pendant l’ouverture de la rampe commence par la refermer, puis libère les patins avant de soulever la coque. Le sens de parcours s’inverse dès la commande, sans calcul du freinage nécessaire pour changer de direction.

| Temps depuis l’alignement | Ce que voit le pilote |
|---|---|
| 0 à 6 s | La caméra suit la navette depuis l’arrière. La coque extérieure et les feux du [vaisseau-mère](../../app/game/spee/Carrier.ts) s’agrandissent à l’approche du sas. |
| 6 à 9,5 s | La navette arrive sur l’axe à 145 m du berceau et 55 m/s. Elle ralentit jusqu’à 13 m/s à 26 m du centre. |
| Vers 10,72 s | Le centre franchit le seuil. La coque reste de niveau et les patins sont rentrés. |
| 12,25 à 13,5 s | Les patins commencent à sortir. La navette s’immobilise en sustentation au-dessus du berceau. |
| 13,5 à 16,9 s | La navette pivote de 180° pour présenter sa rampe à l’allée du fond. La caméra suit le virage entre les portiques. |
| 16,9 à 18,7 s | La navette descend de 2,28 m jusqu’au pont. |
| 18,7 à 20 s | Quatre brides viennent retenir les patins. Après verrouillage, le volet s’écarte et la rampe se déploie. Le pilote reprend la marche vers la borne. |

L’approche initiale utilise une interpolation cubique depuis l’arrêt. Les deux freinages suivants appliquent des décélérations longitudinales de 12 puis 3,25 m/s². La position et la vitesse restent continues aux raccords. C’est une manœuvre guidée dans le repère du pont. Elle ne modélise ni le choc sur les patins, ni les forces entre deux véhicules indépendants. Les [brides du hangar](../../app/game/spee/Hangar.ts) et la caméra dépendent de la progression enregistrée. Une reprise au milieu du demi-tour retrouve les mêmes angles et les mêmes distances. Une ancienne sauvegarde restée au stade du compte à rebours orbital reprend au début de la nouvelle approche.

## Profils terrestres

| Parcours | Approche | Retour |
| --- | --- | --- |
| Vaisseau personnel | Le vol manuel commence à 42 m au-dessus du site, sous réserve du dégagement du terrain. Le pilote parcourt la rampe en 2,6 s. | La même rampe permet de rejoindre la cabine. Un rappel aérien est aussi possible si la simulation valide le point d’extraction. |
| Capsule individuelle | Séparation nominale à 15 600 m au-dessus du site. Quatre tuyères freinent la capsule. Deux vantaux coulissent en 2 s autour de la coque. Le chasseur franchit le seuil en 1,5 s. | Le chasseur rentre par le même passage. Les portes se referment pendant le rappel. Le treuil remonte la capsule fermée, qui reste accrochée sous le vaisseau pendant l’ascension. |
| Harnais | Séparation nominale à 3 600 m. Le chasseur déploie les bras en chute puis se redresse à mesure que ses deux rétropropulseurs prennent le relais. | La balise indique le point de rappel. Son mât se rétracte sous le pilote et se redresse au levage. |

La base de la capsule repose sur le sol. Son sommet atteint 3,755 m et le seuil du passage vers +Z est à 0,23 m. La caméra suit la charge, puis élargit le cadre pour montrer le treuil et le vaisseau ensemble. Le passage entre la Terre orbitale et le terrain local se fait à 20 km sous les nuages. Ceux-ci se dissipent avant le largage de la capsule.

Le tambour est placé à 1 m de hauteur et à 4,45 m vers l’arrière par rapport au pivot du vaisseau. Le crochet descend pendant 3 s, puis la charge monte pendant 3 s. Pour un chasseur suspendu, les premières 1,65 s de l’ascension animent le passage du seuil arrière jusqu’à la cabine, dans le repère du vaisseau en mouvement.

Le câble suit le segment entre le tambour et le crochet. Le rendu ne simule ni son élasticité ni les oscillations de la charge. La vitesse oriente les traînées au-delà de 24 m/s. La poussière provient des points d’impact des jets sur un plan local, avec une trajectoire balistique simplifiée. Ces effets visuels ne modifient pas les collisions et ne nécessitent aucune donnée de sauvegarde supplémentaire.

## Sortie extravéhiculaire sur les 29 autres astres solides

Le globe et le terrain utilisent le même contexte WebGL et la date julienne de la mission. La caméra orbitale suit la latitude et la longitude de la trajectoire. Le terrain prend le relais au plus bas des trois seuils définis par `approachHeight` dans `simulation.ts` (20 km, 80 % de l’altitude orbitale, entrée en guidage vertical). Le fondu du globe s’achève avant la séparation de la capsule ou du harnais. Les altitudes de séparation varient selon le profil de vol de l’astre.

La combinaison étanche se compose d’un casque à visière solaire, d’une bague de cou, de réservoirs dorsaux, de gants et de bottes articulées. Le projecteur du casque éclaire la surface dans les deux vues et s’éteint sous camouflage. La caméra extérieure se décale au-dessus de l’épaule droite pour garder le dépôt visible pendant le prélèvement. Chaque dépôt collecté allume un témoin de même couleur sur le sac. Le compteur sauvegardé pilote aussi la sélection du dépôt suivant sur le terrain.

Une poussée négative commande les buses supérieures. Les jets de freinage restent visibles dans le vide, où les traînées atmosphériques sont désactivées. Le chasseur se redresse à l’approche du contact, même sous la très faible pesanteur de Phobos. La couleur des grains vient du profil minéral et leur accélération verticale vient de la gravité locale. La vitesse d’éjection est limitée pour garder les particules à proximité des tuyères, avec une hauteur de jet de 4 m au plus et une course horizontale de 18 m. Il s’agit d’un effet local sans transport de poussière à longue distance.

## Vérification

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-deployment*.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-docking*.test.mjs
```

La suite contrôle le dégagement de la porte sur neuf rayons, les poses, la répétabilité des particules, les extrémités du câble, le mât, la combinaison et la libération des ressources. Les tests Chromium vérifient la production de pixels, les erreurs WebGL et un trajet lunaire aller-retour en capsule avec les trois prélèvements. Sans la variable d’environnement, les cinq tests géométriques et physiques restent actifs.

Un contrôle séparé dans Chromium à 640 × 360 a parcouru les trois itinéraires de Verdant par commandes simulées, avec 19 images de contrôle entre le largage, le retour au sol et l’extraction. Dans une scène isolée à 720 × 405, la capsule fermée a demandé 8 appels de dessin et 3 306 triangles. Le treuillage avec vaisseau, balise et chasseur a demandé 33 appels et 6 090 triangles. Ces mesures excluent le terrain et l’interface.

Une seconde série de 17 vues dans Chromium couvre la capsule sur la Lune de nuit, le harnais sur Phobos et le vaisseau sur Mars et Titan. Le contrôle visuel des prélèvements porte sur la Lune et Mars.

Les [contrôles d’amarrage](../../tests/spee-docking.test.mjs) parcourent les 1 200 pas de la manœuvre, testent six points d’abandon, puis reproduisent un rappel complet depuis une altitude de 525 km. Le premier rappel est interrompu dans le sas. Le second est sauvegardé et repris pendant le demi-tour. L’identité de la navette, le cap du vaisseau-mère et la position finale du pilote sont contrôlés.

Les sommets visibles du modèle de navette sont projetés à 241 instants sur chacun des trois formats 16/9, 390/844 et 1/3. À proximité du seuil, la coque se trouve entre **2,886 et 6,982 m de haut** et s’étend jusqu’à **4,929 m** de part et d’autre de l’axe. Les trois cadrages conservent les sommets à l’intérieur de l’image. Des rayons vérifient que le hangar laisse libre l’axe de la caméra pendant la rentrée. Le [contrôle WebGL](../../tests/spee-docking-world.test.mjs) suit neuf instants de la manœuvre dans Chromium à 720 × 405. Définir la variable `SPEE_QA_CAPTURE` avec un dossier de sortie permet de conserver ces vues.
