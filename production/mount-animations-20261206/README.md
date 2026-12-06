# Montures natives — animations du 6 décembre 2026

Ce dossier conserve les planches natives, les prompts exacts, les annotations de contact
et les preuves de l’export. Les études et pièces historiques de
`production/user-variants-series02/mounts` restent distinctes.

## Contrat d’image et de contact

Chaque monture utilise une caméra fixe en trois quarts, tournée vers la droite.
Les animations `idle`, `walk` et `run` proviennent de poses réellement dessinées dans
les planches sources. Une copie déplacée, tournée ou déformée d’une pose fixe ne
constitue pas une nouvelle pose native.

Les PNG d’une monture ont les mêmes dimensions, la même échelle native et un point
`ground` constant. Le cadrage est enregistré par une translation en pixels entiers.
L’exporteur ne redimensionne pas chaque silhouette pour lui donner artificiellement
la même taille. Si la génération dérive en proportion, il faut corriger la source
ou documenter le défaut ; le recalage ne peut pas le masquer.

Pour chaque pose, les coordonnées de `registrations.json` sont **locales au rectangle
de découpe de la planche**, avant sa translation vers le canevas final :

| Point | Sens |
| --- | --- |
| `ground` | Repère stable du sol, y compris quand un pied est levé. |
| `saddle` | Contact du bas du bassin du cavalier avec l’assise. |
| `handBack`, `handFront` | Contact prévu des mains avec la prise ou les rênes. |
| `footBack`, `footFront` | Contact prévu de la semelle avec l’appui ou l’étrier. |

« Front » désigne le côté au premier plan de l’image ; « Back » le côté éloigné.
Ces contacts sont des annotations dans le plan de l’image, marquées
`authored-interpreted`. Ils ne mesurent pas une anatomie tridimensionnelle cachée.
Le `riderScale` reste fixe pour une monture. Le lecteur utilise ses véritables
points de prise et de semelle pour placer les pièces modulaires.

La première composition dans le vrai lecteur a montré que l’échelle 1,50 du
cavalier rhinocéros était trop grande par rapport à l’étude montée. Elle est
recalée à **1,12**, avec appuis de flanc rapprochés autour de l’assise ; les
pommeaux restent à leurs emplacements visibles. La biomécanique conserve
**1,05**, proche des proportions de son étude montée. Les captures avant
correction et le contrat précédent sont conservés dans `calibration/`.

Le champ `contentBounds` décrit l’union des pixels visibles à alpha > 64 des
poses complètes : il permet de cadrer l’aperçu sans donner au padding transparent
la taille d’une anatomie. Il ne change ni les sprites, ni leurs pivots, ni
l’échelle des personnages.

Un masque `foregroundPolygons`, lorsqu’il est présent, sépare des pixels visibles
de la source. `src` contient alors l’arrière et `foregroundSrc` le premier plan.
Leur recomposition doit restituer exactement les pixels enregistrés. Aucune
surface occultée n’est peinte lors de cette séparation.

## Fichiers

- **Livraison : 36 poses natives**, issues de six planches de génération.
- Canevas final de chaque pose : **640 × 768 px** ; repère de sol **(320, 736)**.
- 36 PNG de base, 36 PNG de premier plan, 6 atlas complets, 6 planches de
  contacts et 6 GIFs de contrôle.

| Monture | Repos | Marche | Course |
| --- | --- | --- | --- |
| Rhinocéros blindé | 6 poses · 5 images/s | 6 poses · 7,5 images/s | 6 poses · 10 images/s |
| Biomécanique | 6 poses · 5 images/s | 6 poses · 7,5 images/s | 6 poses · 10 images/s |

- `raw/` : sorties originales de génération, conservées sans réencodage.
- `prompts/` : texte exact demandé au générateur.
- `registrations.json` : rectangles, points, masques et empreintes des entrées.
- `manifest.json` : preuves de provenance et d’export reproductible.
- `review/` : planches de contrôle avec repères colorés ; ces repères ne figurent
  jamais dans les images du jeu.
- `export.py` : exporteur et validateur.

Le catalogue du jeu est `app/game/data/userHunterMountAnimations.json`.
Les PNG sont dans
`public/assets/user-variants/<identifiant>/mount-animations/<animation>/`.
Le fichier `atlas.png` de chaque animation présente la monture complète dans une
bande ; le lecteur emploie les images séparées pour permettre les occlusions.
Les GIFs sont des aperçus sur fond sombre ; leur palette et leur cadence sont
quantifiées par le format GIF. Le jeu utilise les PNG natifs et les durées exactes
du catalogue.

## Export et vérification

```bash
python production/mount-animations-20261206/export.py
python production/mount-animations-20261206/export.py --check
```

Le premier appel matérialise les PNG et le catalogue. Le second recalcule toutes
les sorties en mémoire et exige des octets identiques. Les deux appels contrôlent
les empreintes des sources et prompts, la transparence, le contenu visible, les
bords des découpes, le maintien des valeurs RGB, la géométrie des contacts, les
doublons de poses après suppression du décalage et la recomposition des éventuels
premiers plans.

Les contrôles de différence entre images prouvent que les sources ne sont pas
des copies exactes décalées. Ils ne prouvent pas à eux seuls une démarche correcte,
une continuité parfaite ou la fidélité artistique. La relecture visuelle doit
comparer les six poses, la jonction de boucle, les proportions et les contacts
avec le cavalier dans le rendu effectif.

Vérification du 6 décembre 2026 : l’export complet et `--check` ont réussi,
avec **92 sorties identiques, 36 poses distinctes et 36 recompositions exactes**
des premiers plans. Les six planches sources et les six planches de contacts
ont été inspectées. Aucun pixel visible à alpha > 64 ne touche un bord de
découpe ou un bord de canevas livré.

La course conserve un sol indépendant des pieds levés : les poses 3 et 4 du
rhinocéros ainsi que la pose 4 biomécanique restent en suspension. Le cadrage de
la course est rapproché des autres allures par une translation horizontale
commune au clip. Le padding protège la queue, les membres étendus et l’espace du
cavalier sans modifier l’échelle des pixels.

Les mains visent les pommeaux visibles. Les bottes biomécaniques sont annotées
sur les deux étriers visibles ; les appuis du rhinocéros sont des contacts de
flanc interprétés, puisque ces planches ne montrent pas d’étriers distincts.
Les masques du premier plan suivent uniquement les arcs de selle déjà visibles
devant le bassin. Le rendu et les tests du cavalier sont contrôlés séparément
par le lecteur de monture.

La revue indépendante du vrai lecteur est conservée dans
`calibration/visual-review.json`, avec les empreintes des six captures examinées
et des références. Elle a conduit à réduire le cavalier rhinocéros, corriger sa
flexion de genou, passer le canon derrière le visage biomécanique et distinguer
la profondeur de la botte éloignée entre les deux montures. La biomécanique montre
deux étriers occupés ; le pied éloigné du rhinocéros reste occulté par son corps,
sans pied isolé dessiné sur sa plaque. Les mains, l’assise et les contours ont été
relus dans les pixels des captures, au-delà de la seule précision des points IK.

Le rapport navigateur final associé comporte **23 contrôles réussis**, sans
erreur JavaScript ni ressource manquante. Le rapport précédent couvrant les six
gabarits, conservé séparément avant le dernier réglage de profondeur, comporte
42 contrôles réussis. Ces résultats techniques et cette revue de captures
laissent le statut artistique `generated-unvalidated`.

Pendant une génération incomplète, `--partial` peut exporter les seules poses
disponibles pour inspection. Une monture à laquelle manque l’un des trois clips
reste alors absente du catalogue runtime. La livraison finale a été exportée
et contrôlée sans cette option.

## Statut artistique

Les images conservent le statut `generated-unvalidated`. La cible de fidélité 1:1
porte sur les références originales et les gabarits du jeu ; l’extraction technique
ne certifie pas cette cible. Les parties cachées, les vues absentes de la sculpture,
les phases de déplacement et les prises non visibles restent interprétées.

Les transitions pour monter et descendre sont des poses du cavalier sur les
animations de monture disponibles. Elles ne sont pas comptées comme des planches
de locomotion supplémentaires. Les sources fixes historiques ne deviennent pas
des animations simplement parce qu’elles sont affichées dans ce lecteur.
