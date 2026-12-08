# Réserves — ramures et dissimulation sur plusieurs plans

## Intention et périmètre

Continuation du chantier [traque tactique](reserve-hunt-tactics-v1.md), depuis
`5377368b09d0cf823e13fc19ed83f2a6b37cd8f9`, sur
`feat/reserve-hunt-preparation-20261208` / PR 289.

Dans les arènes de combat en profondeur, le joueur peut rejoindre les arbres de
la rive lointaine ou de la rive proche, grimper, se déplacer sur une branche,
bondir vers une ramure reliée puis redescendre. Les herbes et les autres abris
agissent sur la perception du chasseur **et** des proies. Une montée ne change
pas arbitrairement le plan au sol : `x/y` décrivent le sol et `z` l’élévation.

Les quatre arènes forestières reçoivent chacune six arbres, six perchoirs et
quatre liaisons, répartis en deux parcours de trois arbres. Les quatre arènes
minérales proposent des creux d’éboulis ou des débris adaptés à leur biome.

| Contenu nouveau | Quantité |
| --- | ---: |
| Arènes dotées d’un habitat | 8 |
| Arènes forestières avec ramures | 4 |
| Arbres accessibles / perchoirs | 24 / 24 |
| Liaisons réciproques de ramure | 16 |
| Îlots de couvert au sol | 36 |
| Îlots de feuillage en hauteur | 24 |
| Profondeurs de couvert au sol par arène | 3 |

Ces habitats enrichissent les 28 secteurs existants. Ils ne créent ni proie
supplémentaire ni remplacement d’individu à une transition de caméra.

## Commandes et parcours

Les raccourcis ci-dessous sont les valeurs par défaut ; l’interface utilise les
raccourcis configurés dans la campagne et les boutons tactiles existants.

| Situation | Action | Résultat |
| --- | --- | --- |
| Au sol, près d’un arbre accessible | **E / Grimper** | Ascension physique pendant 42 ticks à 30 Hz. |
| Sur une branche | **Gauche / Droite** | Déplacement limité à l’appui réel de la ramure. |
| Sur une branche reliée | **Espace + direction / Bondir** | Bond interpolé vers une branche indiquée, avec une trajectoire en hauteur. |
| Sur une branche | **E / Descendre** | Descente physique vers le pied de cet arbre pendant 32 ticks. |
| Au sol dans une île de végétation | Immobilité | Réduction de la visibilité après la fin des indices de mouvement/exposition. |
| Proie neutralisée à portée | **E / Interagir** | Capture prioritaire sur une éventuelle entrée d’arbre voisine. |

La montée est volontaire et demande un accès proche et dégagé. Le maintien de
la touche ne relance pas une action à chaque tick. Une monture reste au sol.
Une liaison absente dans la direction choisie laisse le joueur sur son appui.
Les accès au sol, les descentes et les liaisons ont été dimensionnés avec le
rayon réel de 18 unités du chasseur ; les voies de passage ordinaires restent
disponibles pour rejoindre les autres secteurs.

Le déplacement sur une ramure conserve son plan. Le sol avant/arrière reste
accessible par les commandes de profondeur lorsque le joueur est descendu.
Les transitions de scène et le retour au vaisseau s’effectuent au sol. Les
commandes d’attaque et de capture attendent la fin d’une montée, d’un bond ou
d’une descente ; une fois établi sur la branche, le joueur retrouve son combat.

## Couvert, perception et riposte

Un couvert possède un rectangle au sol, une plage de hauteur et une densité.
L’acteur doit entrer suffisamment dans ce volume. Sauter au-dessus d’herbes
basses ne conserve donc pas automatiquement leur bénéfice.

Les deux côtés partagent les mêmes règles de dissimulation optique. Un acteur
immobile dans un couvert dense devient difficile à distinguer à distance ; le
mouvement, une attaque, un impact ou une réception laissent une exposition
temporaire. Le HUD indique **Couvert · immobile**, **mouvement perceptible** ou
**position exposée**, sans promettre une invisibilité absolue.

Les contre-mesures restent actives :

- la proximité et une recherche dans le même massif peuvent révéler une silhouette ;
- une position haute facilite l’observation des herbes au sol ;
- le bruit conserve son point et son instant d’émission ;
- les traces et le flair à portée restent utiles, y compris quand la vue est perdue ;
- le scanner révèle une silhouette dans la végétation à sa portée, sans détailler
  la santé, l’intention ou une attaque que le joueur ne voit pas ;
- les obstacles solides continuent à intervenir dans la ligne de vue et de tir.

La végétation ne devient pas un mur à projectiles. Une attaque déjà préparée
peut atteindre son point visé après une perte de contact. L’obstacle solide est
testé avec la hauteur interpolée du rayon. Sous ces nouvelles règles, tirs et
filets peuvent viser une branche ; les limites de hauteur des coups de lame,
charges et frappes au sol demeurent distinctes. Les annonces et le calcul
d’impact conservent le même point visé verrouillé.

Une proie qui se replie ou perd le contact peut chercher un îlot de couvert
accessible à proximité de sa position et éloigné du **souvenir** de la menace.
La destination est conservée pendant une durée bornée, puis la proie peut
reprendre son comportement. Le choix n’accède pas aux coordonnées courantes
d’un chasseur devenu invisible.

Les rivaux Yautja peuvent aussi gagner un arbre proche après une perte de
contact, puis utiliser leur rôle depuis cet appui ou redescendre. Les humains
et les créatures utilisent les couverts du sol. Une proie neutralisée ou morte
en hauteur revient au sol par le chemin prévu ; son identité, sa résistance et
son état de capture ne sont pas remplacés.

## Présentation et ressources

Le rendu utilise les troncs, plateformes de couronne, roseaux, fougères,
lianes, dalles et débris déjà présents dans le projet. La pose native de grimpe
du rig sert à l’ascension et à la descente ; le bond utilise les poses de saut
et de chute. Aucune nouvelle animation dessinée n’est revendiquée.

Chaque arbre, branche et rang de feuillage est trié selon sa profondeur au sol.
L’élévation ne change pas artificiellement l’ordre avant/arrière. Un élément
qui recouvre le chasseur local s’atténue pour préserver sa lisibilité. Ce calcul
ne lit pas la position des proies cachées et ne les révèle pas indirectement.

La caméra accompagne l’élévation du joueur. Les pieds de branches accessibles
et leurs directions de bond sont lisibles depuis la ramure ; le point de montée
apparaît à proximité. Les explications restent dans le briefing et la pause,
avec des indications contextuelles courtes sur le terrain. Les ressources du
nouvel habitat sont préchargées avant la reprise de la chasse.

## Contrat de sauvegarde et intégration

Le nouveau lancement demande explicitement :

```ts
{ type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v1' }
```

Il engage `active.hybrid.habitat.version = 1` avec le manifeste et le coût
existants. La combinaison nécessite les règles tactiques et le terrain V2.
Les sorties historiques V1, V2 et V2 tactiques restent sans habitat. Aucun ajout
silencieux en milieu de sortie n’est accepté par le writer canonique.

L’état conserve, par acteur, le perchoir ou la traversée en cours, les points
de départ et d’arrivée, les échéances, l’exposition et un éventuel objectif
de refuge. Les références et les positions sont validées contre les données
de cette version. Un changement futur de placement doit respecter ce contrat
ou introduire une nouvelle version ; déplacer un arbre référencé par une
sauvegarde en cours n’est pas une migration implicite autorisée.

| Responsabilité | Module |
| --- | --- |
| Habitats, arbres, perchoirs, liens, volumes de couvert | `app/game/systems/reserveHuntHabitatWorldsV1.ts` |
| Traversées, dissimulation, objectifs de refuge, validation | `app/game/systems/reserveHuntHabitatV1.ts` |
| Intégration du déplacement, du combat et de la sauvegarde hybride | `app/game/systems/reserveHuntSimulationV2.ts` |
| Perception, perte de contact, attaques et proies en hauteur | `app/game/systems/reserveHuntTacticsV1.ts` |
| Engagement et rejeu par le writer | `app/game/systems/reserveHuntV1.ts` |
| Scène, rig, caméra, HUD et commandes | `app/game/ReserveHuntFieldV2.tsx` |
| Décor trié par profondeur et indications de ramure | `app/game/ReserveHuntHabitatLayerV1.tsx` |

## Références et limites d’adaptation

Le [descriptif officiel d’IllFonic](https://predator.illfonic.com/about/)
documente les déplacements de Predator dans la canopée, les branches reliées,
la vision thermique dans le sous-bois et l’importance des bruits. Les
[notes officielles de la mise à jour 2.50](https://predator.illfonic.com/news/patch-notes-2-50/)
décrivent notamment l’amélioration des indications d’entrée dans les arbres.
Ces références étayent la direction de jeu et la distinction entre vision
ordinaire, thermique et indices sonores.

Les huit habitats, les coordonnées, les temporisations, les portées et le
fonctionnement du combat en profondeur sont des **adaptations originales de
La Longue Chasse**. Ils ne constituent pas une reproduction certifiée du
Predkour d’IllFonic ni une règle universelle attribuée aux films ou aux comics.

La méthode suit le guide local `docs/GAMEDEV_AGENT_GUIDE.md` et les références
`level-design` / `custom-engines` du commit épinglé
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9` : métriques communes, parcours
réels, séparation du rendu et de la simulation, et preuves liées aux sources.

## Vérification de ce lot

Les preuves finales de CI et les captures seront ajoutées après exécution du
commit publié. Les preuves du jalon tactique précédent restent attachées à
leurs propres sources et ne sont pas réattribuées à ce lot.

Les suites dédiées couvrent les accès et les ressources des huit habitats,
la montée et les liaisons physiques, les états optiques, les rôles des proies,
le rendu filtré des contacts, les anciennes règles et le writer réel. La
recette navigateur ajoute une campagne indépendante : approche au sol,
cachette de roseaux, reprise en pleine montée, bond vers la deuxième ramure,
arbre de l’autre profondeur et descente avec le bouton tactile à 390 × 844.

Le banc utilise les vrais composants, simulation, writer, localStorage et
parseur dans une campagne isolée. Il ne couvre pas tout GameClient en
production, une manette physique ni une mesure de fréquence d’images sur
matériel cible. Le navigateur local s’est arrêté avant le lancement de la
chasse et des processus d’analyse ont reçu un SIGKILL dans l’environnement
partagé ; ces tentatives ne sont pas comptées comme des vérifications réussies.
