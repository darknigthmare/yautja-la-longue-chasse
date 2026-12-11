# Predator vs Spider-Man — raccord des sprites

## Catalogue actif

Le catalogue `app/game/data/spidermanSkinnerVariantsV1.json` est chargé par
`userHunterVariants.ts`. Il enregistre quatre identités et une tenue alternative :

| Identifiant | Configuration |
| --- | --- |
| `spiderman-hunter-01` | Chasseur 01, masque et armure propres |
| `spiderman-hunter-02` | Chasseur 02, masque et armure propres |
| `spiderman-hunter-03` | Chasseur 03, masque indépendant et armure propre |
| `spiderman-skinner` | Skinner / Bad Blood |
| `spiderman-skinner-rat-outfit` | Même Skinner, coiffe et écharpe en peaux de rats, sans biomask métallique par défaut |

Les 170 pièces utilisent les slots du personnage modulaire. Chaque configuration
garde quinze pièces anatomiques mobiles. Les PNG complets sont consultables dans
l’éditeur ; la chasse et Homeworld composent les pièces avec le rig existant. Les
choix de pièces, couleurs, motifs et armes empruntent la sauvegarde existante.

## Sources et cadrages

Les images de `public/assets/comics/spiderman-skinner/` restent intactes. Un
`sourceRect` en pixels isole un objet lors du rendu, sans créer de PNG découpé ni
modifier ses pixels. Le DOM utilise une fenêtre à débordement masqué ; Canvas
utilise les mêmes coordonnées. La coloration est appliquée après extraction de
la fenêtre en mémoire. Les dimensions déclarées doivent correspondre à celles
de l’image chargée ; un cadre hors limites ou une taille incohérente est rejeté.

Les masques 01 et 02 viennent de la première cellule de leur atlas d’équipement.
Le masque 03 et celui de Skinner sont indépendants. La cellule Skinner qui mélange
masque et dreads est exclue. La tête corrigée, la coiffe frontale de rats isolée
et la longue tresse isolée remplacent leurs premières versions dans le rig.
La tenue de rats garde le biomask métallique dans ses choix facultatifs, sans
le porter par défaut : dans `IMG_5660`, cet objet est tenu séparément à la main.
Retirer ou remettre volontairement le masque conserve la coiffe, le visage et
l’écharpe ; le comportement général du bouton de masque ne change pas.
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

Les huit tests purs de `tests/spiderman-skinner-sprites-v1.test.mjs` couvrent :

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

Les preuves du dernier passage, après le retrait du biomask métallique porté
par défaut sous la coiffe de rats, sont conservées avec cette documentation :

- [Aperçu final des douze rigs](qa-spiderman-skinner-sprites-v1/rigs-and-weapons.png)
- [Rapport de chargement : 353 cadrages, zéro erreur](qa-spiderman-skinner-sprites-v1/report.json)
