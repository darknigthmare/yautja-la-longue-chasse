# V242 — Présentation des chasses souterraines et élites

## Raccord au jeu

Le rendu lit l’état déterministe de `homeworldHuntsV242.ts`. Il ne décide ni
des dégâts, ni de la progression, ni des récompenses. La scène conserve son
propre déplacement, sa caméra et son tri en profondeur.

| Élément | Implémentation | Contrat |
| --- | --- | --- |
| Ressources | `app/game/homeworldHuntAssetsV242.ts` | Un lot régional actif de une à trois planches décodées ; libération lors du changement de région. |
| Rendu des acteurs | `app/game/homeworldHuntRendererV242.ts` | `enqueueHuntsV242` ajoute les créatures et les impacts à la même file de profondeur que les décors et le chasseur. |
| Scènes et cartes | `homeworldInstanceRendererV241.ts` et `homeworldTraversalRendererV231.ts` | Les grottes intègrent les acteurs locaux ; les extensions élites ont leur propre décor extérieur, leur atlas et leurs seuils accessibles depuis la région. |
| Indications d’attaque | `huntAttackShapeV242` et `huntTelegraphPolygonsV242` | Les mêmes coordonnées définissent les formes de dégâts et leur projection au sol. |
| HUD | `HomeworldHuntHudV242` | Boss proche, phase, santé, ouverture, objectif courant et actions X/C/V. |
| Journal | `HomeworldHuntJournalV242` | Objectifs concrets, état de remise au clan, récompenses et conditions d’accès aux territoires élites. |
| Contrôles | `tests/homeworld-hunt-presentation-v242.test.mjs` | Ressources, transitions de lot, formes, poses, profondeur, culling, textes et sémantique du HUD. |

Le composant de traversée doit suspendre sa simulation lorsque le lot requis
n’est pas décodé. Le chargeur fournit un état stable `idle`, `loading`, `ready`
ou `error`, une liste des sources en échec, un abonnement et une opération
de nouvel essai. Une ressource qui ne répond pas après quinze secondes échoue
explicitement. Un ancien chargement ne peut pas terminer le lot d’une nouvelle
région et une simple lecture d’image n’amorce aucun chargement.

## Provenance des créatures

La V242 réutilise **27 planches physiques existantes** de l’écologie V8 pour
**40 affectations région/rôle**. Chaque planche contient six poses réelles :
repos, déplacement A, déplacement B, attaque, impact et mort. Les PNG mesurent
1 536 × 192 pixels, répartis en cellules de 256 × 192. Aucun PNG n’est
repeint, recoloré ou généré dans cette passe de présentation.

Le [manifeste](../art-source/homeworld-hunts-v242/manifest.json) conserve les
chemins, les liaisons, le commit source, les SHA-256 et les identifiants de
blobs Git des fichiers utilisés. Le commit de provenance est
`375c8ae621231ec6de12f810e41655ec849e283c`.

| Région | Prédateur | Dominant | Géant et boss mondial |
| --- | --- | --- | --- |
| Couronne Froide | Snow prowler | Rime claw | Glacier ram |
| Chaîne des Orages | Smoke wyvern | Smoke wyvern | Smoke wyvern |
| Côte des Léviathans | Shellback | Armor crab | Leviathan spawn |
| Réserve Interdite | Spore hound | Iron croc | River ghost brute |
| Marais Luminescents | Mire shell | Mud crusher crab | Delta hydra juvenile |
| Jungle des Piliers | Amber jaw stalker | Mist pouncer | Walking mangrove |
| Désert de Verre | Burrow snake | Glass scorpion | Boneback carrier |
| Grottes Thermiques | Ember crawler | Slag beetle | Volcanic ashmaw |
| Marches de Cendre | Hell hound stalker | Basalt ram | Volcanic ashmaw |
| Ruines de la Première Cité | Stone crawler | Glyph serpent | Ancient guardian |

Ces noms de fichiers indiquent leur source technique ; les noms affichés sont
ceux des rencontres régionales du catalogue V242. Le colosse de jungle est un
être végétal ; celui des ruines est une sentinelle mécanique. Le runtime et ses
récompenses distinguent ces adaptations d’une prise animale.

Les grades géant et boss mondial partagent volontairement leur anatomie. Leur
taille visible suit leur rayon physique, avec un ancrage commun au sol. Ils
ne constituent pas deux planches inédites. Les Orages partagent une famille
ailée pour leurs quatre grades ; cette réutilisation ne compte pas comme
quatre nouveaux monstres graphiques.

Les sources V8 sont des créations et adaptations originales déjà présentes
dans le projet. Leur raccord ne constitue aucune nouvelle validation artistique
humaine ni certification de fidélité canonique 1:1.

## Lisibilité des attaques

Les coups de griffes dessinent un cône, les charges une capsule sur leur axe,
les écrasements un disque autour de leur cible et les ondes un anneau. Le centre
de l’anneau reste effectivement vide dans le tracé. Les formes sont figées avec
la cible d’anticipation du runtime. La collision et la visibilité derrière une
paroi restent gouvernées par la simulation de la scène.

Une bordure orange discontinue annonce le coup ; le tracé devient plein pendant
l’attaque. La progression autour du pied indique l’anticipation. La récupération
affiche un anneau vert et le texte « Ouverture », cohérents avec le bonus de
dégâts du runtime. Le boss mondial dormant indique que les deux dominants
doivent être vaincus.

Les effets visuels proviennent uniquement des événements sérialisables du
runtime : arc des lames, trace de plasma, trace d’esquive, impact, changement de
phase et fin de rencontre. Chaque effet porte sa zone ; aucun effet de l’ancien
étage n’est projeté dans le nouveau. Les poses de marche alternent les cellules
de déplacement et les poses d’attaque, d’impact et de mort ont leurs propres
cellules.

L’option de mouvement réduit garde toutes les zones de danger et leurs durées.
Elle fige l’alternance de marche et l’expansion des impacts. Aucun tremblement
de caméra ni modification du temps de simulation n’est ajouté par le renderer.

## Interface et récompenses

Le HUD montre un boss actif ou proche, son grade, sa phase sur trois, sa santé
et sa fenêtre d’attaque. Les touches sont **X** pour les lames, **C** pour le
plasma et **V** pour l’esquive ; les boutons correspondants sont aussi de vrais
contrôles accessibles. Les attentes sont exprimées en secondes et les coûts
en énergie sont visibles. La santé du joueur et ses réserves restent dans le
HUD de traversée existant.

Le journal différencie les contrats en cours, les contrats accomplis à rapporter
et les contrats déjà consignés. Il indique l’honneur, les marques et les
matériaux attendus sans les présenter comme déjà acquis. Les trois conditions
d’accès élite utilisent le helper du runtime : rang, expédition régionale et
rapport de la chambre profonde. Un guidage de chasse disponible conduit à la
position d’origine d’une rencontre du niveau courant ; il n’invente pas un
chemin vers une autre carte.

Une prise peut être consignée dans un hall de clan ou à la capitale selon les
conditions du règlement de la sortie. L’entrée d’un territoire élite autorise
un transport compatible : son corps utilise la même pose et l’orientation
que dans la traversée. Un transport garé dans l’extension conserve son point,
son orientation et son approche ; un transport resté dans la région d’origine
n’est jamais dessiné à ces coordonnées locales.

## Vérification de cette couche

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-hunt-presentation-v242.test.mjs
```

**9 tests réussis**, aucun échec. La vérification inclut les dimensions et les
pixels occupés des six cellules des 27 fichiers, la propriété du lot et les
callbacks périmés, un nouvel essai après échec, les quatre formes d’attaque,
les poses effectivement envoyées à Canvas, la file de profondeur, l’absence
de mutation de la simulation, les coordonnées de carte et le HTML du journal.
Les deux tests d’intégration entrent par les interactions de production,
dessinent les adversaires de la grotte, sélectionnent un seuil élite sur
l’atlas puis vérifient le rendu de l’extension et du transport réellement garé.

ESLint est également passé sur les trois nouveaux fichiers TypeScript/TSX, les
deux renderers raccordés et ce fichier de tests, sans erreur ni avertissement.
Le contrôle TypeScript strict ciblé sur ces cinq fichiers a produit zéro
diagnostic, avec les dépendances réelles du projet. Ces contrôles Canvas et SSR
ne prouvent ni le parcours navigateur, ni les pixels finaux, ni la performance
du jeu complet. Ces éléments relèvent de la recette intégrée V242.
