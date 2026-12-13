# V260 — prises réglables et inspection anatomique des transports

## Défaut corrigé

Le raccord V251–V259 dessinait déjà une liaison entre la commande source et la
main réellement atteinte. Pour un bras trop court, sa cible restait pourtant
hors portée. Le cas Scout Grav Sled / Couronne osseuse conservait un écart
mesuré d'environ 10,146 pixels à zoom 1. La longueur des os était correctement
préservée, mais la cible demandée ne représentait pas l'extrémité adaptée.

V260 règle explicitement cette extrémité pour cinq profils historiques dont
la source identifie un guidon, un pommeau ou un poste de commande. Le solveur
recalcule ensuite la pose sur la nouvelle prise : les erreurs viennent des
contacts réellement résolus, jamais d'un simple remplacement du diagnostic.

| Profil historique | Repère existant conservé |
| --- | --- |
| Clan Hoverbike | Pommeau devant le coussin de selle |
| Scout Grav Sled | Extrémités de la barre de commande ; pieds sur le pont |
| Trophy Carrier | Pupitre devant le poste debout |
| Swamp Skimmer | Guidon tubulaire devant le siège |
| Jungle Strider | Guidon du marcheur et coussin haut |

L'opt-in `adjustableHandgrips` figure dans les données V251/V252, avec une
provenance explicite d'adaptation originale. Les pixels et repères sources
restent inchangés. Cette adaptation ne certifie pas une nouvelle mécanique
canonique ni une dimension physique du véhicule.

Le Canopy historique à nacelle, les sièges passagers, la capsule Escape Orb,
le trône de l'Arbiter, les rails sans commande distincte et les trois véhicules
utilitaires sans poste identifié ne reçoivent pas cette règle par inférence.
Le nouveau harnais Canopy V260 possède son propre dessin, ses poignées et sa
recette ; il peut demander explicitement le même helper sans modifier l'ancien
profil à nacelle.

## Raccord géométrique

`homeworldTraversalGripFitV260.ts` reçoit la première pose, les prises demandées
et les repères source. Il corrige seulement les commandes qui restent hors de
la tolérance du solveur. Une réserve de flexion proportionnelle à l'écart, au
maximum 3 % du rayon épaule/main, évite de laisser un coude bloqué en extension.
La réserve tend vers zéro avec le défaut ; franchir le seuil ne rétracte pas
brusquement une prise de 3 %.

Une cible trop proche de l'épaule est repoussée vers l'extérieur de la portée
minimale. Une cible trop éloignée est rapprochée. Les éventuelles reprises
restent bornées ; le booléen `converged` conserve un échec au lieu de déclarer
un contact réussi. La matrice actuelle converge en une reprise au maximum.

Le résultat `gripFitV260` conserve séparément :

- les deux repères de l'image (`sourceHandgrips`) ;
- les deux demandes après adaptation à la stature (`requestedHandgrips`) ;
- les deux extrémités réglées (`fittedHandgrips`) ;
- l'erreur antérieure et l'erreur résiduelle réellement mesurée ;
- le déplacement total depuis la source et le réglage supplémentaire ;
- le nombre de reprises et leur convergence.

L'assise, les pieds, les dimensions corporelles et les longueurs des segments
restent celles de leur propriétaire. Les traits de liaison du renderer
rejoignent toujours les repères source, puis les mains effectivement posées.
Le rendu ne modifie aucune sélection sauvegardée ni aucune règle d'acquisition.

## Inspection sans armure

`TraversalPlayerVisualV246.inspectionHideEquipmentV260` est une option de revue,
absente des sauvegardes. Elle retire masque, filet, armure, gants, bottes,
armes, sacs et autres accessoires du rendu d'inspection. Elle garde les quinze
segments anatomiques, les mains de prise de leur propre corps, les dreadlocks,
les appendices faciaux et la queue lorsqu'ils font partie du personnage.

La copie d'apparence est fournie par `traversalInspectionAppearanceV260`.
Le renderer de transport l'utilise également pour résoudre les contacts :
retirer une botte ou un gant ne conserve donc pas le point de contact de cette
pièce par-dessus la main ou le pied nu. La tête native emploie la source sans
masque, qui conserve les mandibules. Sans l'option d'inspection, les couches
ordinaires restent inchangées.

## Vérification

Les résultats sont conservés dans
`production/freeroam-continuation-v260/transports/`.

| Contrôle | Résultat observé |
| --- | --- |
| Suite contacts V260 + régressions V251 et Skiff V258 | 11 tests réussis, aucun échec ni test ignoré |
| Matrice des cinq commandes | 9 630 configurations ; 4 760 demandent un réglage ; une reprise au maximum |
| Erreur maximale finale des mains | 0,0000099923 pixel dans cette matrice |
| Erreur antérieure maximale à zoom 1 | 10,146655 pixels, conservée dans le diagnostic |
| Réglage supplémentaire maximal à zoom 1 | 10,607431 pixels |
| Appuis de pieds et assise | Conservation exacte face au témoin à zoom 1 ; pieds au plus à 5,13 × 10⁻¹⁴ pixel de leur cible dans la matrice V260 |
| Corps et apparences | Six corps natifs avec quatre demandes de gabarit, plus 83 variantes modulaires ; sauvegardes et longueurs des segments conservées |
| Inspection anatomique | Deux tests réussis : six corps natifs et les 83 variantes modulaires, tous les segments conservés |
| Recette Chromium | 120 compositions réussies, 66 ressources chargées, aucune erreur JavaScript ou ressource absente |
| Revue des cinq captures | Quatre anatomies dans les deux sens, sans équipement ajouté ; contacts et profondeurs inspectés, sans certification artistique |

Les 107 demandes d'apparence incluent des gabarits que le normaliseur peut
ramener à leur réglage autorisé ; elles ne sont pas 107 anatomies distinctes.
La matrice comprend les deux sens, trois vitesses et trois zooms. Le contrôle
des mouvements réduits exige la même pose au repos et en déplacement.

Commandes de domaine :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-controls-v260.test.mjs \
  tests/homeworld-traversal-profiles-v251.test.mjs \
  tests/homeworld-traversal-supports-v258.test.mjs
node --experimental-strip-types --test tests/traversal-anatomy-inspection-v260.test.mjs
CHROMIUM_PATH=/tmp/chromium node scripts/qa-traversal-controls-v260.mjs
```

La recette navigateur exerce les composants Canvas de production avec quatre
apparences, les deux sens et trois vitesses sur chacun des cinq véhicules.
Le passage final conserve aussi le résultat du mouvement réduit, les
empreintes des sources de rendu et le snapshot de toutes les dépendances du
bundle : aucune n'a changé pendant ce passage. Le premier lancement utilisait
un lanceur Chromium sans son binaire installé ; son échec est conservé. La
reprise réussie utilise le binaire disponible dans `/tmp/chromium`.
Les cercles orange désignent la source ; les cercles verts désignent la prise
réglée. Le reçu navigateur fait autorité sur son résultat et conserve les
empreintes, les captures et les éventuels échecs d'environnement. Il ne prouve
ni une campagne complète ni la fidélité artistique de tous les assemblages.

## Relecture culturelle

Référence : cinq véhicules originaux du catalogue de mobilité du projet et
leurs images déjà présentes. Point de vue : le pilote ajuste sa prise à son
propre corps. Choix individuel : un poste adapté, sans nouveau rite ni droit
de faction. Geste lisible : mains sur les commandes, pieds sur leur appui,
assise conservée. Conséquence : représentation cohérente du pilote ; aucune
modification des déplacements, des collisions, des coûts ou de l'inventaire.
