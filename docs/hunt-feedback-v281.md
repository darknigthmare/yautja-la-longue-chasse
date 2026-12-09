# V281 — Prélèvements rapides, gestes soignés et préparation différée

## Périmètre et provenance

Ce lot poursuit les animations de chasse après la fusion de la PR #290.
La reprise part de `86fa64f75eca9a109f620591c6a9b9fdddac4679`.
La branche intègre ensuite `main` au commit
`0165053d205959a1992e29d0fce58ea30dd5cf54` (PR Réserve #305), sans conflit.
Il reprend aussi les corrections de portage V278, de hissage V279 et de
lisibilité V280 qui n'étaient pas présentes dans la tête V277 fusionnée.

Le commit V278 local `dd85aa113c2794397d695392791bad731558b4cb` et les sources
intermédiaires V279 étaient encore accessibles. Le dernier dossier temporaire
V280 ne l'était plus : ses corrections ont été reconstruites, puis vérifiées
dans cette nouvelle branche. Ce lot ne prétend donc pas republier à l'identique
un ancien commit ou ses preuves visuelles disparues.

## Choisir selon le temps disponible

Le menu propose **Rapide** et **Soigné** avant de lancer un dépeçage ou un
prélèvement. Chaque prélèvement annonce sa durée réelle, sa qualité prévisible,
sa masse, son volume et le motif d'un éventuel refus. Le dépeçage annonce sa
durée et son admissibilité. Le temps tient compte de l'état de l'outil.
La chasse continue pendant l'opération.

| Choix | Temps par rapport au geste historique | Qualité | Lecture du geste |
| --- | --- | --- | --- |
| Rapide | × 0,62 | −16 points par rapport à la base historique | 1 ou 2 contacts, dégagement et rangement courts |
| Soigné | × 1,70 | Jusqu'à +8 points, limités par le potentiel physique de la partie | 3 ou 4 contacts, levée distincte et inspection |

L'analyse reste utile. La fragilité de la pièce et les dégâts du combat limitent
son potentiel ; prendre davantage de temps ne répare pas une pièce détruite.
Un dépeçage rapide réduit aussi de 10 points le potentiel de la peau à prélever.
Ces valeurs sont un équilibrage original du jeu, pas des valeurs canoniques
reprises d'un film ou de *Predator: Hunting Grounds*.

Exemple théorique, outil intact et crâne-colonne intact non analysé :
2,604 secondes / qualité 72 en rapide, contre 7,14 secondes / qualité 96 en
soigné. Après analyse, les qualités deviennent 84 et 100. Le menu recalcule
ces chiffres pour la proie et l'outil réellement présents.

## Pièces, ressources partagées et atelier

| Action | Objet conservé | Masse / volume | Compatibilité |
| --- | --- | --- | --- |
| `harvest-skull` | Crâne et colonne, sens historique conservé | 2,4 kg / 3 | Consomme tête et colonne |
| `harvest-head` | Tête brute | 4,8 kg / 4,5 | Peut être suivie d'une colonne seule ; exclut l'ensemble complet |
| `harvest-spine` | Colonne seule | 1,2 kg / 2,2 | Peut être précédée ou suivie d'une tête ; exclut l'ensemble complet |
| `harvest-limb` | Avant-bras de trophée | 1,6 kg / 2,2 | Une pièce indépendante, une seule fois |

Les quatre options humaines sont réservées aux **34 identités de combattants
humains déjà explicitement répertoriées** pour le crâne. Le nom d'une créature
ou une catégorie humanoïde ne suffit pas à lui inventer des os humains.
Les règles de proie digne, protégée et attribuée à un compagnon sont conservées.
Les peaux, tissus et os des espèces déjà répertoriées gardent leur catalogue.
Le menu de The Isles possède aussi les trois nouveaux libellés ; les quatre
prises humaines y partagent le filtre anatomique, sans apparaître sur une
bête, un synthétique, une identité inconnue ou une proie inadmissible.

Toutes les pièces reviennent au stade **brut**. Le sac précise le mode de prise
et le nettoyage à effectuer au poste. Le même identifiant traverse le dépôt,
la reprise, l'extraction, le nettoyage, le traitement, le séchage et le montage.
L'atelier transforme la pièce existante : il ne génère ni nouveau trophée ni
remise à neuf de sa qualité. Paiements et gestes déjà effectués restent acquis
après une pause. Une deuxième livraison de la même rencontre reste sans effet.

Les options combinées et séparées partagent leur stock anatomique. Déposer
une tête au sol ne rétablit pas le droit de prendre un crâne-colonne sur le
même corps. Les gains liés à la proie et l'usure de l'outil ne sont pas multipliés
par une animation ou un second passage d'un callback.

## Dépecer au sol ou sur le support réel

Il est désormais possible de porter une carcasse encore brute, de la hisser
sur un crochet admissible, puis d'y effectuer son premier dépeçage. Le portage
reste limité par la masse, les mains libres et les appuis ; la suspension exige
le support réel et conserve les règles du Code. Le corps reste le même acteur.
Il n'est pas copié pour passer du sol au câble ou pour changer d'apparence.

Le travail suspendu vise le cou, le torse ou le coude réellement dessinés.
L'admission d'une méthode vérifie trois poses sur l'anatomie actuelle du joueur,
aux extrêmes et au milieu de la coupe. Elle refuse une position où la lame
ne pourrait pas toucher la pièce. Les contrôles d'appui, d'obstacle, de
propriété et d'emport restent actifs pendant l'opération.

## Variantes d'animation et rendu

Huit familles utilisent deux méthodes et deux variantes, soit **32 variantes
paramétrées** : dépeçage, peau, tissu, os, crâne-colonne, tête, colonne et
avant-bras. Il s'agit de nouvelles chorégraphies du rig existant, pas de 32
planches de sprites nouvellement générées.

Les variations portent sur le bassin, le torse, la tête, l'appui arrière,
l'orientation de la lame, les contacts, la levée et l'inspection. Le choix est
déterministe et enregistré à l'admission. Ni le rafraîchissement du canvas ni
une reprise de sauvegarde ne le tirent à nouveau au hasard.

Le retrait visuel du corps, la pièce tenue et l'accent de séparation utilisent
la même limite de phase : environ 44–48 % en rapide et 74–76 % en soigné.
Le rendu ne crédite aucune prise. La fin acceptée du geste reste l'autorité du
reçu ; une interruption avant cette fin conserve la partie sur le corps et
ne consomme pas l'outil.

Les semelles et longueurs des membres sont conservées. Les mouvements réduits
atténuent les mouvements secondaires, sans changer l'identité, le temps ni
l'admission du prélèvement. Les sons suivent les contacts réellement franchis,
et ne se rejouent ni en pause ni pendant la simple tenue du trophée.

Les pièces utilisent les sources présentes dans le dépôt :

- `flayed-human.png` : tête et avant-bras découpés à leurs coordonnées mesurées ;
- `human-skull.png` : crâne humain, également visible après nettoyage d'une tête ;
- `trophy-spine.webp` : huit segments articulés de colonne.

Une colonne seule n'affiche aucun crâne. Le retrait de l'avant-bras masque sa
zone source et empêche son redessin pendant l'oscillation. En mode gore réduit,
ou si une texture manque, la représentation reste un symbole distinct de la
pièce. Ces découpes ne constituent pas une nouvelle validation artistique 1:1.

## Restauration V278–V280

Le portage conserve les deux prises de main et la sangle du corps réellement
transporté. Les accessoires tenus se rangent, y compris l'épée Golden Angel
dans le rendu natif. Les compagnons ne récupèrent pas la sangle du joueur.

Le hissage alterne deux tractions et deux reprises de prise. Le corps reste
à hauteur constante pendant les reprises et finit de monter avant le
verrouillage. La préférence de mouvements réduits conserve la même translation,
la même opacité et le même câble. Les indicateurs de trophée protègent la zone
occupée par le corps, les mains et la sangle.

Le corps humain suspendu utilise la place disponible avant d'être réduit :
pour le marine de référence, 70 unités de corps et 12 de câble dans la chute
de 82 unités. L'exposition du sprite humain est relevée localement en vision
normale ; les filtres spectraux conservent leur chemin existant et l'état du
Canvas est restauré après le dessin.

## Références et statut culturel

- [IllFonic — Predator: Hunting Grounds, The Predator's Mission](https://predator.illfonic.com/about/) : le studio distingue le crâne de la colonne entière, plus précieuse.
- [Stan Winston School — Predator 2, making of](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits) : accessoires de corps dépecés, tête de King Willie et salle de trophées.
- [Propstore — accessoire de trophée de Predators](https://propstore.com/product/predators/predator-trophy-skull/) : accessoire crâne-colonne associé à Stans et Mr. Black. La fiche comporte une coquille d'année dans son texte ; le film est de 2010.

Ces références étayent les formes de prise et les motifs visuels. Les durées,
scores, gestes d'inspection, chaîne d'atelier et avant-bras exposable sont des
adaptations originales de campagne. Ils ne sont pas présentés comme une
coutume universelle de tous les Yautja. La qualité de conservation reste
distincte de l'honneur du chasseur.

## Vérification

Les résultats et limites exacts sont consignés dans
[`hunt-feedback-v281-verification.json`](hunt-feedback-v281-verification.json).
Le workflow de campagne appelle désormais les nouveaux tests de méthodes,
contacts, pièces, portage et hissage en plus de ses vérifications existantes.

Une preuve supplémentaire utilise les fonctions réelles du jeu dans Skia
Canvas, sans navigateur : deux planches de huit poses au total et un comparatif
rapide/soigné de sept secondes, à 12 images/s. Elle conserve les horloges de
production, les 15 pièces du chasseur et les 54 textures vérifiées. Les images,
la vidéo, les mesures et les empreintes des 853 sources sont dans
`production/hunt-feedback-v281/native-node-visual/`.

Cette preuve montre aussi les limites actuelles : la carcasse suspendue encore
brute utilise la silhouette de secours avant la fin du dépeçage. Deux poses
d'inspection demandent une position de main au-delà de sa portée ; le rig
conserve sa longueur et la pièce reste attachée à la main réellement résolue.
Il reste donc un travail artistique de tenue et de lisibilité, ainsi qu'une
validation du navigateur et d'une chasse complète. L'export technique à
12 images/s n'est pas une mesure de la fréquence du jeu.

Les anciens guides externes épinglés `game-feel`, `save-systems` et
`custom-engines` n'étaient pas accessibles pendant cette reprise. Les guides
locaux, les contrats de production et le chapitre culturel ont servi de base.
