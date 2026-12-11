# Predator vs Spider-Man — raccord des sprites

État courant complété par le [couvre-bouche et les compléments V3](SPIDERMAN_SKINNER_FIDELITE_V3.md)
du 11 décembre 2026, après la [reprise de fidélité V2](SPIDERMAN_SKINNER_FIDELITE_V2.md).
Les preuves V1 et V2 ci-dessous conservent leur périmètre historique.

## Addendum V3 — matière, couverture et suivi de tête

`skinner-rat-mouth-cover-front-v1.png` fournit le couvre-bouche en peaux de rats
cousues demandé par l'utilisateur. Il remplace l'écharpe textile de l'ancien
atlas sous les deux identifiants `spiderman-skinner-neck-wrap` et
`spiderman-skinner-rat-outfit-neck-wrap`. Sa position couvre la bouche et les
mandibules inférieures ; son rattachement à la tête permet de suivre leurs
changements d'orientation. Le slot `neck-wrap` conserve aussi le rattachement au
torse pour les autres pièces qui l'utilisent.

Le vêtement de visages est retiré du seul préréglage rats par défaut, afin de
retrouver le torse visible de `IMG_5660`. Il reste sélectionnable et une tenue
enregistrée peut le conserver. Les identifiants, les couleurs et les choix
de pièces déjà sauvegardés ne sont pas réinitialisés.

## Catalogue actif

Le catalogue `app/game/data/spidermanSkinnerVariantsV1.json` est chargé par
`userHunterVariants.ts`. Il enregistre quatre identités et une tenue alternative :

| Identifiant | Configuration |
| --- | --- |
| `spiderman-hunter-01` | Chasseur 01, masque et armure propres |
| `spiderman-hunter-02` | Chasseur 02, masque et armure propres |
| `spiderman-hunter-03` | Chasseur 03, masque indépendant et armure propre |
| `spiderman-skinner` | Skinner / Bad Blood |
| `spiderman-skinner-rat-outfit` | Même Skinner, coiffe et cape en plusieurs peaux de rats attachées, couvre-bouche cousu séparé, sans biomask métallique ni vêtement de visages par défaut |

Les 170 pièces utilisent les slots du personnage modulaire. Chaque configuration
garde quinze pièces anatomiques mobiles. Les PNG complets sont consultables dans
l’éditeur ; la chasse et Homeworld composent les pièces avec le rig existant. Les
choix de pièces, couleurs, motifs et armes empruntent la sauvegarde existante.

## Sources et cadrages

Les anciennes images de `public/assets/comics/spiderman-skinner/` restent
conservées ; les corrections V2 sont de nouvelles sources avec un suffixe `-v2`.
La V2 comptait 45 PNG historiques : 39 sources V1, cinq corrections et
la nouvelle lame courbe ; les ajouts V3 sont suivis dans leur propre dossier. Un
`sourceRect` en pixels isole un objet lors du rendu, sans créer de PNG découpé ni
modifier ses pixels. Le DOM utilise une fenêtre à débordement masqué ; Canvas
utilise les mêmes coordonnées. La coloration est appliquée après extraction de
la fenêtre en mémoire. Les dimensions déclarées doivent correspondre à celles
de l’image chargée ; un cadre hors limites ou une taille incohérente est rejeté.

Les masques 01 et 02 viennent de la première cellule de leur atlas d’équipement.
Le masque 03 et celui de Skinner sont indépendants. La cellule Skinner qui mélange
masque et dreads est exclue. La tête corrigée, la coiffe frontale de rats isolée
et la longue tresse isolée remplacent leurs premières versions dans le rig.
La V2 emploie `skinner-rat-hood-front-v2.png` et `skinner-rat-cape-v2.png` :
chaque assemblage montre plusieurs petites peaux distinctes. La première coiffe
avec un seul gros museau et deux grandes oreilles symétriques est conservée
pour l'historique, mais remplacée dans les sélections concernées. L'image complète
`skinner-rat-outfit-full-v2.png` conserve une seule longue tresse latérale. Elle
montre le harnais et le filet du torse ; l'ancienne couche modulaire du vêtement
de visages demeure disponible séparément, sans être prétendue visible dans ce PNG.
Les grandes pointes de l'épaulière ne font plus partie de la tenue rats par
défaut ; les peaux recouvrent cette épaule dans le sprite complet final.
La pièce d'armure reste sélectionnable, avec son identifiant conservé.
La tenue de rats garde le biomask métallique dans ses choix facultatifs, sans
le porter par défaut : dans `IMG_5660`, cet objet est tenu séparément à la main.
Retirer ou remettre volontairement le masque conserve la coiffe, le visage et
le couvre-bouche ; le comportement général du bouton de masque ne change pas.
La tresse est réfléchie autour de son placement avant la transformation de la
tête, afin que son attache reste à la nuque et sa longueur visible derrière le
bras. Cette réflexion est commune au DOM et au Canvas.

Le motif du visage est nommé selon la référence visible sur **Kraven**. Cette
photo ne suffit pas à l’attribuer à un clan de Kraken. Les trois chasseurs gardent
une anatomie commune reconstruite ; leurs visages démasqués ne sont pas attestés
par les vues masquées. Le corps de Skinner conserve une légère texture résiduelle
en losanges.

## Armes consommées par le jeu

`app/game/data/spidermanSkinnerArsenalV1.json` est fusionné dans le registre
`producedArsenal.ts`, utilisé par l’arsenal, le rig DOM et le Canvas de chasse.

| Modèle | Famille existante | Vues |
| --- | --- | --- |
| `spiderman-hunter-01-wristblades` | Lames de poignet | Ensemble complet et deux lames isolées examinables |
| `spiderman-hunter-02-multiblade` | Mêlée lourde | Vue principale |
| `spiderman-hunter-03-polearm` | Arme d’hast | Vue principale |
| `spiderman-skinner-sword` | Épée | Vue principale |
| `spiderman-skinner-wristblade` | Lames de poignet | Ensemble complet et lame isolée examinable |
| `spiderman-skinner-curved-hand-blade` | Épée | Nouvelle vue principale de la lame courbe de main |

Le lot actif compte **six modèles et neuf vues**. La lame courbe de la couverture
`IMG_5666.jpeg` reste une arme distincte de l'épée droite et de la lame de poignet.
Son rattachement à la famille épée réemploie le comportement de mêlée existant.

Les familles conservent leurs statistiques et leurs conditions d’accès. Les
poignées et placements sont des réglages de travail. Les boîtiers complets des
deux armes de poignet remplacent le gantelet porté lorsque l’image de l’arme est
visible, y compris si ce gantelet vient d’une autre variante. À la rétraction,
le gantelet revient. L’ensemble fixe apparaît en fondu ; son boîtier ne coulisse
pas. Les lames internes de ces PNG ne bénéficient pas d’une animation séparée.
Le comportement des armes déjà articulées reste inchangé.

## Gore réduit et portée des contrôles

Les revêtements de visage, le biomask recouvert et le vêtement en peaux de visages
sont des pièces optionnelles marquées `goreLevel: explicit`. Le réglage sauvegardé
les masque dans la chasse, dans le rig DOM et dans Homeworld (hub, régions,
passages, expédition et déplacement à pied ou monté). Il conserve l’anatomie et
la sélection en mémoire pour éviter de modifier la tenue sauvegardée.

Les deux revêtements V2 sont des adaptations sèches sans sang. Ce traitement
graphique ne change pas le filtrage des pièces ni la sélection déjà sauvegardée ;
il ne constitue pas une reproduction 1:1 de tous les matériaux des photographies.

### Preuves historiques V1

Lors de la passe V1, les huit tests purs de
`tests/spiderman-skinner-sprites-v1.test.mjs` couvraient :

- le catalogue actif, les quinze slots anatomiques et la persistance ;
- le rejet des fenêtres source invalides et des dimensions incohérentes ;
- les marques et revêtements de visage optionnels ;
- la tenue de rats sans métal devant le visage, avec biomask facultatif et persistant ;
- les cinq armes, leurs huit vues et les empreintes des fichiers inchangés ;
- l’emploi de fenêtres d’atlas par le vrai rig DOM ;
- le remplacement d’un gantelet emprunté pendant le déploiement ;
- le retrait des trois couches explicites dans Homeworld DOM et Canvas.

La vérification navigateur est un test distinct, activé par `CHROMIUM_PATH`.
Le 11 décembre 2026, elle a confirmé l’égalité des pixels entre le peintre commun
de chasse et Homeworld pour les cinq configurations, leurs deux orientations
et une tenue recolorée avec motif. Le rig DOM est également chargé dans ce test.
Le script `scripts/qa-spiderman-skinner-sprites-v1.mjs` produit un aperçu du vrai
rig DOM : cinq tenues, les cinq armes équipées et deux états du gore réduit. Son
passage a chargé douze rigs et 353 cadrages, sans image manquante ni erreur de
page. Les contrôles logiciels ne constituent pas une validation artistique : `generated-unvalidated`,
`not-certified-1-to-1` et `working-placement` restent les statuts du pack.

Les preuves du passage V1, après le retrait du biomask métallique porté
par défaut sous la coiffe de rats, sont conservées avec cette documentation :

- [Aperçu final des douze rigs](qa-spiderman-skinner-sprites-v1/rigs-and-weapons.png)
- [Rapport de chargement : 353 cadrages, zéro erreur](qa-spiderman-skinner-sprites-v1/report.json)

Les contrôles de la V2 ont leur propre suivi dans le
[dossier de reprise](SPIDERMAN_SKINNER_FIDELITE_V2.md#vérification-et-portée).
La passe finale réussit 30 tests, charge 15 rigs et 413 cadrages, et examine
chaque masque sur les seuls quinze segments anatomiques. Elle comprend aussi
le sprite complet final à sa taille native, avec l'épaule recouverte.
Les résultats historiques ci-dessus ne sont pas une preuve de passage des
nouveaux fichiers, cadrages ou placements.

La [passe V3](SPIDERMAN_SKINNER_FIDELITE_V3.md#vérification-et-portée) compte
40 tests ciblés réussis et 20 rigs chargés avec 547 cadrages, sans image cassée,
ressource manquante ni erreur JavaScript. Le couvre-bouche est examiné seul sur
l'anatomie, puis avec la coiffe dans les deux orientations et à deux angles
de tête. Les preuves et le sprite complet V3 sont conservés dans le dossier
`qa-spiderman-skinner-fidelity-v3/` ; les résultats V1 et V2 restent historiques.
