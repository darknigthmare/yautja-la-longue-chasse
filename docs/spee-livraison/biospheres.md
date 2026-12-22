# SPEE 15 · Biosphères des exoplanètes

## Observer une communauté

Depuis les [routes interstellaires](univers.md), ouvrir l’adresse `C0DE-2A7B-104F`, rejoindre Féraar 104F I avec **J**, puis lancer l’approche avec **N**. À basse altitude, ouvrir **Faune** sous les coordonnées. **E** pose la navette puis permet de sortir.

Le premier tableau dénombre les animaux à **147 m** du pilote dans toutes les directions. Il indique les herbivores, les prédateurs, les jeunes, les fuites et les poursuites. Les juvéniles figurent déjà dans l’effectif de leur espèce. L’observation ne dépend pas du cadrage de la caméra.

Le second tableau porte sur les régions chargées autour du pilote. Il récapitule la réserve végétale, la matière organique en décomposition, le stress maximal du sol et les événements de la population locale. Les pourcentages expriment des indices de simulation du jeu. Les cumuls changent avec les régions traversées. Sous le plafond d’une galerie, le relevé de surface est masqué.

## Effet des interventions

- **G** à pied creuse à cinq mètres. Chaque forage de surface réussi réduit de 32 % la réserve du pâturage touché et ajoute 38 points de stress, dans la limite de 100 %. L’ouverture d’une galerie par **B** perturbe aussi le sol. Les travaux sous terre ne produisent pas de deuxième alerte de surface.
- L’alerte étend la fuite à 52 m pendant six secondes. Hors alerte, la perception directe du visiteur vaut 14 m à pied et 23 m pour une navette sous 38 m. Le pilote sous terre ne déclenche pas cette fuite.
- Le stress baisse d’un point par seconde de simulation active. La couverture végétale se reconstitue progressivement selon le biome, la consommation et la matière organique disponible. Le relief excavé reste creusé. Les tiges et les touffes ne repoussent ni dans la cuvette ni sur une rampe ouverte.
- Les animaux refusent d’entrer dans ces ouvertures et évitent le train de la navette. Un individu surpris par une excavation peut en sortir. Les collisions restent des contrôles de proximité sur le sol et ne modélisent pas une ossature physique.

## Réseau trophique et migration

La simulation se déroule à **8 Hz**, indépendamment du rendu. Une interpolation graphique maintient la continuité de la foulée. Le comportement de fuite et de marche des animaux à six pattes existants est désormais calculé par la simulation. Les chasseurs ont une silhouette basse, des défenses et des crêtes qui changent de couleur en poursuite. Les jeunes grandissent jusqu’à la taille adulte. Les végétaux portent des couronnes, des chapeaux, des épines ou des touffes basses selon le biome et la vigueur du pâturage.

Les herbivores consomment des réserves locales. Un pâturage plus favorable peut provoquer un déplacement de 32 à 165 m vers un autre pâturage de la même région. Les prédateurs adultes affamés recherchent une proie jusqu’à 67 m. La proie tente de fuir quand le chasseur est proche. Une capture à 2,25 m retire effectivement la victime de la population et nourrit le chasseur. Les restes et les apports du broutage se décomposent et favorisent la repousse.

La reproduction requiert deux adultes de la même catégorie à moins de 18 m, des réserves d’énergie, un sol suffisamment sain, de la nourriture et une place libre dans la population. Les deux parents dépensent de l’énergie et doivent récupérer avant une nouvelle naissance. Vieillesse et épuisement peuvent aussi entraîner des décès. Les durées et seuils servent à rendre ces cycles observables en jeu. Ce sont des espèces et des rythmes fictifs.

## Persistance et budgets

La sauvegarde conserve **huit régions de 360 m de côté au maximum**, avec jusqu’à 48 animaux et 27 pâturages par région. Le total ne dépasse donc pas 384 individus persistants. Les positions et les identités suivent une grille cartésienne de 10 m projetée sur la sphère, y compris au passage de l’antiméridien et des pôles. Les adresses de système et de corps identifient le monde propriétaire.

Une région mémorisée conserve les positions, cibles, âges, réserves, phases de récupération, pâturages et événements. Seules les régions actives sous 215 m avancent. En orbite et pendant la fermeture du jeu, leur horloge reste suspendue. Si le déplacement vers une nouvelle zone sature la mémoire, les régions les plus anciennes sont remplacées. Une région évincée sera recréée à partir de sa graine et des excavations restantes. La persistance des forages et galeries relève d’un registre distinct.

Les anciennes sauvegardes sans champ `biosphere` restent acceptées. La première visite à basse altitude initialise les populations. Le HUD copie uniquement les résidents à portée, les données des pâturages et les compteurs régionaux. Les sauvegardes et archives gardent l’état complet.

## Vérification

Depuis la racine, exécuter `node --experimental-strip-types --test --test-isolation=none tests/spee-biosphere.test.mjs tests/spee-exo.test.mjs`.

Les contrôles couvrent une reprise par export et import, la cadence du simulateur, la rotation de la caméra, le bilan des effectifs, le retour de matière organique, la réponse aux travaux, la continuité polaire, la limite de mémoire et le refus des données incohérentes. Pour une vérification en jeu, comparer la réserve et le stress avant puis après **G**, tourner le dos à la zone et surveiller la récupération. Recharger ensuite la sauvegarde et vérifier que le creux est toujours visible.
