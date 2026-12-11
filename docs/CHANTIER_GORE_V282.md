# V282 — Anatomies, variantes de prélèvement et poses de trophée

Suivi du 10 décembre 2026. Suite de V281, intégrée par la PR #310.
Base examinée : `c8345f74a01ef491f1145fd20d71f72c0cf04766`.

Suite : [Gore V283 — reprise du 11 décembre, sprites source et suspension en jungle](CHANTIER_GORE_V283_REPRISE.md).
Les résultats historiques ci-dessous restent ceux de V282.

## Résultat fonctionnel

Cette livraison raccorde les nouvelles pièces au jeu : choix sur la vraie
carcasse, admission physique, geste, séparation visible, objet tenu, reçu de
terrain, inventaire, atelier, sauvegarde et reprise. Une pose de victoire
optionnelle suit le reçu effectif. Elle ne constitue pas un second prélèvement
et ne donne ni récompense supplémentaire ni protection contre les attaques.

Le catalogue contient **27 profils anatomiques, 147 identifiants de proies et
666 couples identifiant/pièce admis**. Ces nombres comptent des règles de
catalogue : ils ne désignent ni 147 espèces biologiques distinctes, ni 666
sprites nouvellement produits. Les 147 identifiants comprennent 34 humains,
12 synthétiques ou machines, 10 xénomorphes, 16 Yautja adverses et 75 entrées
de faune, dont les animaux terrestres des Isles.

## Pièces et cohérence des corps

| Famille | Pièces et différences prises en charge | Restriction |
| --- | --- | --- |
| Humains combattants | Prélèvements existants, tête, colonne, avant-bras, doigt, oreille, œil, dent, main et mâchoire selon le profil. | Les petites pièces désignent un emplacement choisi, par exemple l'index ou l'œil gauche. Le catalogue ne fabrique pas dix doigts interchangeables. |
| Synthétiques humanoïdes | Tête avec châssis et conduites, main, doigt, capteur optique, composant déclaré. | Pas de crâne-colonne humain. Le coupleur ajouté est distinct du noyau mnésique V18. Le modèle assimilé conserve ses pièces de châssis et son propre coupleur ; les machines non humanoïdes offrent seulement leur composant déclaré. |
| Xénomorphes | Dôme/tête, mâchoire interne, dent choisie, griffe et pièce osseuse préexistante selon la caste. | Pas d'oreille ni d'œil humain. L'éperon thoracique du prétorien reste distinct du segment caudal du drone. |
| Yautja adverses | Tête, mandibule inférieure gauche, défense, main et doigt. | Le retrait d'une mandibule conserve les trois autres. Les restrictions de possession, de compagnon et de proie protégée demeurent applicables. |
| Faune | Mâchoire, dent, griffe ou fragment de corne lorsque le profil les déclare, avec les prélèvements legacy compatibles. | Une silhouette de quadrupède ne suffit pas à lui attribuer des griffes ; les brouteurs et les espèces inconnues ne reçoivent pas arbitrairement l'anatomie du Hell-Hound. |

Les schémas de corps déclarés comprennent les humanoïdes, quadrupèdes,
machines, amphibiens, formes serpentines, ailées, arthropodes et aquatiques.
L'appartenance passe par une table d'identifiants explicites ; aucun nom
contenant simplement « synth » ou « xeno » n'autorise une anatomie.

Les nouvelles géométries d'objets sont partagées entre Canvas et SVG. Le jeu,
le menu et l'atelier lisent donc la même forme et les mêmes pièces absentes.
Les étapes brut, nettoyage, traitement, séchage et montage restent visibles.
Les textures humaines intactes V281 sont réutilisées seulement lorsque leur
contenu correspond exactement à la pièce. Une tête privée de son œil ne
redevient pas intacte à l'ouverture de l'atelier.

## Deux méthodes et plusieurs gestes

Il existe 17 actions de récolte. Avec l'écorchement, les 18 familles de travail
disposent chacune de deux méthodes et de deux variantes, soit **72
configurations de technique**. Ce sont des choix de poses et de trajectoires
du rig existant, pas 72 planches d'animation dessinées séparément.

- **Rapide** : multiplicateur de durée `0,62`, pièce brute à conserver pour un
  nettoyage ultérieur, perte de qualité liée à la méthode.
- **Soignée** : multiplicateur `1,70`, meilleure préservation dans la limite
  des dommages déjà subis par la proie et des opérations précédentes.

L'état de l'outil continue d'influencer le temps réel. L'interface affiche la
durée effective, la qualité prévue, l'usure et la charge projetée du sac. Un
nettoyage ultérieur ne répare pas une pièce physiquement détériorée.

La technique est sélectionnée à partir de la source, de l'action et de la
méthode puis conservée dans l'opération. Changer de proie ou de méthode peut
changer le geste ; recharger ou annuler une même opération ne permet pas de
tirer au sort une nouvelle qualité. Les variantes diffèrent par la prise,
l'approche, le maintien et la présentation, tout en partageant les fenêtres
de séparation validées par le gameplay.

## Fluidité et appuis

La pose de travail et la pose de victoire utilisent les véritables dimensions
du chasseur chargé. Les contrôles couvrent les 84 anatomies du chasseur dans
les deux orientations : longueurs des bras, position et orientation des
semelles, cible commune aux deux mains pour les pièces lourdes, raccords de
phases et retour au repos. Les transitions représentatives sont échantillonnées
sur 240 instants.

Au reçu, la pose corporelle et l'angle réel de la pièce sont capturés. La
victoire commence exactement à cette pose ; elle ne remplace pas le dernier
frame par une pose générique. La rotation de l'objet revient progressivement
vers sa position de présentation. Le sol de référence est celui des pieds du
chasseur, y compris devant une carcasse suspendue. La colonne articulée garde
la longueur de ses huit segments en approchant le support.

Le masque de la carcasse et la pièce dans la main changent au même marqueur de
séparation. Avant le reçu, une interruption rend la pièce à l'état de la
carcasse ; elle ne crée aucun objet d'inventaire. Après le reçu, une interruption
de la pose conserve l'objet réellement obtenu.

## Fins de prélèvement occasionnelles

La sélection déterministe réserve environ 40 % des identifiants de reçu à une
présentation prolongée. Ce seuil est une règle de sélection, pas la promesse
que chaque petit échantillon de dix proies contiendra quatre célébrations.

| Fin | Durée | Voix |
| --- | ---: | --- |
| Rangement discret (`secure`) | 0,36 s | Aucune |
| Inspection (`inspect`) | 1,8 s | Aucune |
| Trophée levé (`raise`) | 3,5 s | Rugissement au marqueur 0,80 s |
| Présentation (`present`) | 3,4 s | Rugissement au marqueur 0,74 s |

Les variantes vocales utilisent le rugissement natif, son pilotage des
mandibules et un vrai événement sonore perceptible par l'IA. Le marqueur est
consommé une fois ; pause et reprise ne le redéclenchent pas. Une menace
proche, un projectile hostile, un danger de terrain ou des mains déjà occupées
empêchent le départ automatique. Déplacement, combat, dégâts, interaction et
autres actions prioritaires interrompent la pose sans absorber la commande.
L'arrêt d'une voix de victoire n'arrête pas le canal de mimicry.

## Une seule ressource anatomique par source

Les nouveaux reçus enregistrent la région, l'emplacement et les ressources
effectivement retirées. Une sous-pièce prélevée avant son parent est absente de
ce parent : œil puis tête, doigt puis main, dent puis mâchoire. La masse, le
volume et la qualité reflètent cette absence. Le prélèvement inverse n'autorise
pas une seconde copie de la sous-pièce. Déposer, livrer ou archiver une prise ne
reconstitue pas le stock du corps.

Un verrou explicite relie également les anatomies V282 aux objets V18 dont le
chevauchement a été inspecté : neuf dômes/couronnes xénomorphes et certaines
mâchoires, dents, griffes et cornes de faune. Le verrou utilise l'identité de la
proie et de la définition réelle du trophée. Le champ historique `partId`
V18 ne suffit pas : certains équipements y sont étiquetés `skull`.

Le reçu V18 reste dans son registre et le reçu anatomique dans le sien. Aucun
faux item ni honneur de compensation n'est créé. Les contrôles s'appliquent
au menu, au départ, pendant le travail et au reçu. La reprise conserve les
anciens objets et interrompt une opération devenue incompatible ; elle
n'efface pas rétroactivement les récompenses d'une vieille sauvegarde.

## Sources et statut artistique

L'audit détaillé est dans [AUDIT_ANATOMIE_SOURCES_V282.md](AUDIT_ANATOMIE_SOURCES_V282.md).
Il distingue les accessoires et témoignages de créateurs, les représentations
licenciées, les déductions de morphologie et les adaptations originales du jeu.

La tête et le crâne-colonne ont des références directes. Les nouveaux petits
prélèvements, les durées, les seuils de qualité et les cérémonies occasionnelles
sont des adaptations de gameplay. Cette livraison ne présente pas le prélèvement
d'une oreille ou d'un doigt comme une coutume universelle établie des Yautja.

Les petites pièces sont des **géométries procédurales originales** calibrées
à l'échelle de la main. Aucun pack complet de nouveaux sprites de film en
fidélité 1:1, ni squelette intégral inédit pour chaque proie, n'est revendiqué.
Les sprites source existants et les poses réellement mesurées gardent leurs
identités. Les masques de cadavres sont enregistrés pour des images précises ;
ils ne sont pas projetés sur tous les monstres partageant une catégorie.

Trois cellules de mort sont enregistrées précisément : `colonial-marine`,
`weyland-synth` et `xeno-drone`. Leur masque conserve les pixels existants du
corps, des membres et de la queue après retrait de la tête. Le point de coupe
de l'animation et le masque utilisent la même transformation. Le corps humain
écorché V270 conserve son propre repérage, y compris les petites pièces et les
avant-bras articulés. Les autres sprites de mort doivent encore recevoir leurs
propres masques mesurés ; les replis visuels anciens restent là où cette
inspection n'a pas été faite.

## Vérification et limites de livraison

Les journaux, commandes, captures et empreintes des fichiers vérifiés sont
conservés sous `production/hunt-feedback-v282/`. Le script de capture invoque
les fonctions de production de `HuntCanvas`, les assets du dépôt et le moteur
Canvas Skia. Il ne substitue pas une animation de démonstration au rig du jeu.
La vidéo exportée à 24 images/s sert à la revue visuelle ; elle ne mesure pas
les performances du navigateur ni l'audio réellement entendu.

La passe finale réunit **188 tests réussis sur 188**, répartis dans 17 fichiers,
sans changement des sources pendant l'exécution. ESLint passe sur les 36
fichiers de code modifiés ou créés. Le contrôle TypeScript strict ciblé passe
également. Les deux planches contiennent 18 poses sur six scènes ; la vidéo
montre dix secondes à 24 images/s avec les durées réelles des deux méthodes.
Le [registre des preuves](../production/hunt-feedback-v282/README.md) distingue
ces résultats finaux des tentatives et captures de diagnostic conservées.

Le contrôle TypeScript complet du projet a été arrêté localement par la limite
mémoire, avec le code de sortie 137 et sans diagnostic TypeScript. Un contrôle
strict ciblé utilise la même configuration et charge les dépendances transitives
des modules modifiés, dont `HuntCanvas` ; son résultat est consigné séparément.
La CI complète reste le contrôle global avant intégration.

Les guides locaux de mouvement, d'audio et de sauvegarde ont été lus. Leurs
guides amont optionnels n'étaient pas accessibles dans cet environnement et
ne sont pas annoncés comme lus. Les preuves automatiques et les captures ne
valent pas une validation artistique humaine.
