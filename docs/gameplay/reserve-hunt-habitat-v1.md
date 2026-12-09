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

| Monde | Arènes concernées | Habitat ajouté |
| --- | --- | --- |
| Vharuun | Plaine inondée ; Cercle de rabattage | Figuiers reliés sur deux plans, roseaux, herbes et fourrés. |
| Avar’Kesh | Sous-bois des colosses ; Parvis du charnier | Ramures hautes sur deux plans, fougères et abris du sous-bois. |
| Khar-Duun | Couloir des éperons ; Carrière des éclats | Creux d’éboulis et abris rocheux sur trois profondeurs. |
| Iskhel | Épave gelée ; Champ de forage | Débris de coque et abris de cargaison sur trois profondeurs. |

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

Les pressions brèves au clavier et sur les boutons sont conservées jusqu’au
prochain tick de simulation. Deux pressions distinctes gardent leur relâchement
intermédiaire ; un maintien reste continu pour la capture. L’activation d’un
bouton par Entrée/Espace et l’activation sans séquence de pointeur suivent le
même flux de commandes. Les gestes annulés ne repartent pas après une pause,
une perte de focus, un changement de secteur ou un refus de sauvegarde. La
reprise tient compte des touches enregistrées dans le checkpoint, y compris
pour le premier appui immédiatement après rechargement.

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

**Source vérifiée :** `64730fd53a54ff7055db72837e8b7819e57b112d`, arbre
`37e338908a4b596930406c06795c2c990f191411`. La recette s’est achevée le
8 décembre 2026 à 18:12:57 UTC. Le commit de documentation et de preuves qui
suit conserve exactement les sources de jeu et de recette ainsi vérifiées.

| Contrôle | Résultat et preuve |
| --- | --- |
| Régressions Réserves, habitat et contrats historiques | **183 tests réussis**, aucun échec, aucune annulation, aucun test ignoré — [journal](reserve-hunt-habitat-evidence/node-tests.log). |
| TypeScript, graphe complet du dépôt | **Réussi** — [job dédié](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48126007233/job/147689114827). |
| ESLint des sources modifiées | **Réussi** — [job de vérification](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48126007233/job/147689114134). |
| Interactions dans Chromium | **75 contrôles réussis**, zéro exception et zéro ressource demandée manquante — [rapport](reserve-hunt-habitat-evidence/browser-qa.json) et [journal](reserve-hunt-habitat-evidence/browser.log). |
| Build frontend `vinext` | **Réussi** dans le checkout de code avec les ressources sélectionnées — [job V136](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48126007739/job/147689042382). |
| Concordance des sources du navigateur | Les **24 empreintes SHA-256** des sources recensées par la recette correspondent aux fichiers publiés. |

Les suites dédiées couvrent les accès et les ressources des huit habitats,
les 24 arbres, les 16 liaisons dans les deux sens, les états optiques des deux
camps, les rôles des proies, le combat vertical, le rendu filtré des contacts,
les anciennes règles et le writer réel. Trois régressions supplémentaires
vérifient les appuis brefs, les maintiens et annulations, les fronts sauvegardés
et le cycle de grimpe/descente dans le moteur.

Le navigateur conserve la préparation, la capture du captif original, son
retour unique en stase et le retour physique des auxiliaires. Il vérifie aussi
le refus d’écriture et son rejeu exact, le rechargement, la chasse sans
équipement et une rencontre avec un humain armé. La campagne arboricole
indépendante parcourt réellement le sol jusqu’aux arbres et vérifie :

- le couvert des roseaux, puis celui de la ramure à son altitude réelle ;
- la pause et la reprise exacte au milieu d’une montée ;
- un bond interpolé vers la deuxième branche du plan arrière ;
- le retour au sol et l’accès à un arbre du plan avant ;
- les commandes tactiles à **390 × 844**, avec des cibles d’au moins **44 pixels** ;
- les clics courts pour descendre, remonter puis bondir sur le plan avant ;
- l’activation du bouton focalisé par Entrée et un cycle par activation sans
  séquence de pointeur. Ce dernier contrôle ne simule pas un lecteur d’écran physique.

### Captures brutes relues

Les six captures suivantes proviennent du même run, sans retouche. Leurs
empreintes, leurs noms d’origine et la correspondance avec le commit figurent
dans [verification.json](reserve-hunt-habitat-evidence/verification.json).

| Capture | Observation |
| --- | --- |
| [Terrain en profondeur](reserve-hunt-habitat-evidence/depth.png) | Entrée de l’arène, arbres des deux plans et îlots de végétation. |
| [Couvert au sol](reserve-hunt-habitat-evidence/ground-cover.png) | Roseaux, lecture du couvert et accès contextuel au tronc. |
| [Canopée arrière](reserve-hunt-habitat-evidence/canopy-back.png) | Appui en hauteur et destination du bond sur la branche reliée. |
| [Canopée avant](reserve-hunt-habitat-evidence/canopy-front.png) | Appui atteint après le déplacement au sol vers l’autre profondeur. |
| [Canopée sur mobile](reserve-hunt-habitat-evidence/canopy-mobile.png) | HUD, terrain et boutons Bondir/Descendre à 390 × 844. |
| [Retour au sol sur mobile](reserve-hunt-habitat-evidence/mobile-return.png) | Retour au pied de la deuxième ramure après les activations brèves. |

L’[artefact complet du run](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48126007233/artifacts/16198167652)
contient les 18 captures du parcours. Son SHA-256 a été vérifié avant
extraction : `ab488137552f530eef1769242543bea2da74e9bf0bb35975cf0c1c7ab95ac84b`.
Les six images et les rapports ci-dessus restent conservés dans le dépôt
après l’expiration de cet artefact.

### Incidents résolus et portée des preuves

Une première exécution a dépassé le délai d’installation des dépendances de
Chromium, avant de lancer le navigateur. Le runner a été fixé à Ubuntu 24.04
avec un délai d’installation borné. L’exécution suivante a passé 68 contrôles
avant de révéler le clic bref perdu sur Descendre : un appui et son relâchement
pouvaient survenir entre deux ticks. Le correctif conserve les fronts jusqu’à
leur consommation, puis la recette complète a passé ses 75 contrôles.

Le banc utilise les vrais composants, simulation, writer, localStorage et
parseur dans une campagne isolée. Il ne couvre pas tout GameClient en
production, une manette physique ni une mesure de fréquence d’images sur
matériel cible. Le build `vinext` est distinct du build Next de production.
Les captures ont fait l’objet d’une revue de lisibilité ; aucun statut de
validation artistique humaine des ressources n’a été modifié.

Le navigateur local s’était arrêté avant le lancement de la chasse et des
processus d’analyse avaient reçu un SIGKILL dans l’environnement partagé ;
ces tentatives ne sont pas comptées comme des vérifications réussies. Les
preuves du jalon tactique précédent restent attachées à leurs propres sources.
