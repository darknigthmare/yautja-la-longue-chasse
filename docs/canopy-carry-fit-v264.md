# Canopy V264 — attache dorsale et dégagement pendant la marche

11 décembre 2026 · suite de la présentation compacte V263, dont les sources restent inchangées.

## Défaut observé

Le paquet V263 conserve sa taille native sur chaque anatomie. Sur le corps Young,
sa partie inférieure descend sous le sol pendant la marche. Le contrôle du raster
réel reproduit un recouvrement de **0,833 unité monde**, à zoom 2,4, dans les cycles
contrôlés. La boîte de présentation conservatrice détecte aussi ce problème ;
elle n'est pas utilisée comme unique preuve du défaut visible.

Les galeries antérieures montraient le paquet près du sol en pose fixe, mais ne
vérifiaient pas un cycle de locomotion complet. Cette suite contrôle les six corps
natifs, Couronne osseuse et Spiked Tail, dans les deux sens.

## Correction

`homeworldCanopyCarryPresentationV264.ts` fournit une attache dorsale réglée sur
l'anatomie effectivement choisie. La correction est une translation exprimée
dans les coordonnées locales du torse. Une même attache suit ainsi tout le cycle,
sans glisser à chaque pas pour rester artificiellement au-dessus du sol.

Le réglage est déterminé à partir du solveur existant, sur les extrêmes d'attente,
de marche et de course, dans les deux orientations. Le cache est limité à 32
anatomies et sa clé inclut la morphologie réelle et le propriétaire du corps
modulaire. Aucun identifiant de figurine, d'effet ou de teinte ne crée un corps.

La boîte alpha V263 mesurée dans l'espace source est complétée par une marge de
raster. Elle sert exclusivement au dégagement de la présentation 2D. La garde
visée est de quatre unités, avec une marge de calibration de 0,5 unité. Ce réglage
ne crée aucune profondeur physique, aucune collision et aucun droit d'entrée en
instance.

Dans le périmètre contrôlé, seuls **Young** et **Couronne osseuse** ont besoin
d'un relèvement. Les six autres assemblages conservent exactement leur ancienne
position. Le Canopy reste affiché à `220 / 1536` unité par pixel source, multiplié
seulement par le zoom de scène. Le chasseur conserve sa stature et les longueurs
de tous ses membres.

Pendant la prise ou la pose, le relèvement rejoint progressivement la même
attache dorsale. Les deux mains sont recalculées vers les prises réelles du
master. Le solveur ne change que les rotations des bras ; une cible inaccessible
resterait signalée par la mesure d'erreur. Le point de départ et d'arrivée au sol
reste celui de V262, sans téléportation supplémentaire.

## Versions, sources et propriété

Seul un départ explicitement V264 choisit `drawCanopyCarriedV264`. Les modules
de présentation V262 et V263 restent inchangés. La possession et les gestes
restent ceux de `canopyCarryVersion: 262` ; le renderer ne modifie ni sauvegarde,
ni inventaire, ni énergie, ni équipement dorsal.

Le master V260, le rig compact et l'atlas auxiliaire V263 sont réutilisés avec
leurs pixels existants. Aucune nouvelle image, recoloration, réduction du paquet
ou vue arrière reconstituée n'est introduite. Une source absente conserve le
repli complet V262 ; la nouvelle translation n'est jamais appliquée à l'ancien
grand assemblage de secours.

Les illustrations restent des créations originales `generated-unvalidated`.
Les appuis et le geste sont propres au matériel du projet ; ils ne décrivent pas
une coutume générale des Yautja. Les contrôles sans équipement sont uniquement
une présentation d'inspection et ne modifient pas l'apparence sauvegardée.

## Contrôles

Le test `tests/canopy-carry-fit-v264.test.mjs` couvre :

- 8 320 poses : huit corps, deux sens, huit vitesses et 65 phases ; dégagement,
  fixité de l'attache dans le torse, échelle source et anatomie conservée.
- 2 336 états de prise et pose : huit corps, deux sens, deux gestes, leurs 73 pas ;
  deux contacts de mains, longueur de chaque membre et même extrémité au sol.
- Trois zooms, le mouvement réduit et l'inspection de l'équipement sans changement
  de sélection ou d'inventaire.

La recette `scripts/qa-canopy-carry-fit-v264.mjs` emploie les véritables PNG et les
fonctions de dessin du jeu. Pour chaque corps, elle mesure 260 compositions du
paquet ancien et corrigé : deux directions, marche/course et 65 phases. La
dernière ligne de pixels visibles et les pixels de frange sont lus dans le Canvas.
La garde ne provient donc pas seulement d'une boîte géométrique.

Les galeries comparent V263 et V264, avec les corps sans armure, masque ou équipement
qui masquerait les articulations. Les étapes de prise utilisent un zoom plus
large pour montrer le déploiement complet des pièces sans couper les ailes.
Deux pannes indépendantes vérifient une égalité RGBA exacte avec le repli V262,
puis le retour à la présentation V264 quand l'image redevient disponible.

Les premières tentatives navigateur restent conservées dans le dossier de
production : l'une s'est arrêtée faute d'attente des images des mains agrippées ;
l'autre a terminé les mesures, captures et replis Young mais a rejeté une empreinte
de `save.ts` changée par le chantier simultané. Elles ne sont pas requalifiées en
validations complètes.

La [campagne complète du 11 décembre à 00:46 Paris](../production/freeroam-continuation-v264/carry/browser/attempts/2026-12-10T23-46-33.943Z/report.json)
passe sur les huit corps. Elle conserve 780 empreintes de sources, les 134
ressources effectivement servies et 16 captures, sans image manquante ni erreur
JavaScript. Les 2 080 comparaisons correspondent chacune à un rendu ancien et un
rendu corrigé ; elles ne sont pas comptées comme 2 080 tests unitaires.

| Corps | Garde minimale visible V263 | Garde minimale visible V264 |
| --- | ---: | ---: |
| Classique | 7,917 | 7,917 |
| Ancien | 9,167 | 9,167 |
| Super | 14,167 | 14,167 |
| Feral | 10,000 | 10,000 |
| Chasseuse | 7,083 | 7,083 |
| Young | −0,833 | 5,833 |
| Couronne osseuse | 2,083 | 5,833 |
| Spiked Tail | 7,500 | 7,500 |

Les valeurs sont en unités de scène, obtenues en divisant les pixels par le zoom
2,4. Une valeur négative signifie que des pixels franchissent le sol enregistré.
Les 160 comparaisons supplémentaires Young/Couronne couvrent quatre zooms et les
trois résolutions du raster ; la plus faible garde visible y est de cinq unités.
Les franges transparentes non nulles restent elles aussi au-dessus du sol.

Les trois groupes de tests numériques passent ; ils sont inclus une seule fois
dans les [58 contrôles finaux du périmètre Canopy](../production/freeroam-continuation-v264/verification/canopy-regression-final.tap).
L'erreur maximale de contact des
mains est de `1,73e-13` unité projetée et l'écart d'échelle source de `2,78e-17`.
Ce sont des résidus de calcul flottant, pas des mesures de fidélité artistique.
Les longueurs des membres et les matrices de locomotion du corps restent
inchangées. L'attache locale ne dérive pas entre les phases du cycle.

La relecture des galeries a demandé un recentrage horizontal des seules vues de
prise : certains bouts d'aile sortaient de leur vignette. Le script possède une
reprise `--refresh-hands` qui conserve les mesures et les vues de marche déjà
réussies, compare toutes les dépendances de production, puis refait uniquement
les huit planches de mains. Les deux recettes antérieures sont conservées en
texte avec les empreintes attestées. Ce recentrage ne change aucun rendu du jeu.

La [reprise de cadrage à 00:50 Paris](../production/freeroam-continuation-v264/carry/browser/attempts/2026-12-10T23-50-53.366Z/report.json)
passe dans un seul navigateur, avec un contexte fermé entre chaque anatomie.
Elle conserve les huit planches de marche, remplace les huit planches de mains et
ne recompte aucune mesure. Les 16 JPEG finalement retenus ont été ouverts et
relus : dégagement du paquet, conservation des silhouettes, points de prise et
cadrage des ailes. Il s'agit d'une inspection par l'assistant, pas d'une validation
artistique humaine. Le [résumé du sous-lot](../production/freeroam-continuation-v264/carry/verification/summary.json)
relie ces preuves et leurs empreintes.

## Limites

Ce contrôle porte sur l'assemblage, ses gestes et son dégagement au sol projeté.
Il ne fournit pas de nouvelle face arrière, d'accès étroit, d'atterrissage sur
branche, de camouflage de feuillage ni de tir aérien. Le paquet reste grand sur
un Young, conformément à son échelle conservée. Les parcours de campagne et les
sauvegardes relèvent de la recette d'intégration V264. Aucune certification
artistique humaine 1:1 ou mesure de FPS du jeu entier n'est déduite de ces tests.
