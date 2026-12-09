# Chasse V275 — impacts du sang, matières du médicomp et réattache des corps

## Point de reprise

Cette passe poursuit la V274 `0f3aa75423a083ddef066fdeb82fe8bfb97fea01`
dans la branche `feat/hunt-rituals-mimicry-medicomp-20261208` et la
[PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290).
Le corps humain préparé, la traction au câble, la colonne articulée en huit
segments, la douleur du médicomp et la capture vocale sont les systèmes
existants. Trois défauts de continuité ont été reproduits puis corrigés.

## Le sang rencontre la vraie face de l’obstacle

La V274 ne recherchait que le dessus des plateformes. Une goutte à `(0, 30)`,
de vitesse `(200, 0)`, franchissait un mur solide entre `x=10` et `x=20` en
un pas de `0,1 s`. Elle terminait à `(20, 37,2)` sans contact.

`stepHuntBloodV270` recherche maintenant le premier contact sur le trajet
parcouru pendant ce pas. Un rectangle solide possède quatre faces ; une
plateforme traversable ou une ancienne surface sans volume solide conserve
son seul dessus. Les gouttes rapides rencontrent aussi les murs fins.

La normale du contact oriente la tache, son noyau humide et son éventuelle
luminosité yautja. Sur un mur, le dépôt se plaque verticalement ; sous un
plafond, il suit la face inférieure. Ses coordonnées restent liées à cette
face lorsqu’elle se déplace ou change de taille. Si la face disparaît, la
trace retombe pendant au plus 0,8 seconde, sans renouveler sa durée restante.
Un nouvel impact ne prolonge pas ce temps.

`HuntCanvas` transmet également les couvertures encore intactes utilisées par
les projectiles. Leurs identifiants sont distincts de ceux des plateformes.
Une couverture déjà détruite ne retient donc plus de sang. Les plafonds de
240 particules et de 56 dépôts, les profils d’espèce et les préférences de
gore et de mouvements réduits restent ceux du jeu.

![Impacts sur les surfaces](../production/hunt-feedback-v275/qa/blood-surfaces-native-v275.png)

Les traits pointillés de cette planche sont des repères de vérification. La
scène amorce une trajectoire contrôlée, puis utilise `stepGame` et le dessin
de production ; elle ne prétend pas montrer une rencontre entière.

## Le médicomp garde la signature de chaque matière

Le boîtier, la pince et le petit résidu de sang héritaient de la signature
globale du chasseur. Cela pouvait donner au matériel la chaleur de sa peau,
et au fluide le signal de son équipement.

Le dessin réutilise maintenant les signatures déjà définies pour le métal
porté, la lame mécanique et la peau. Le résidu frais emploie la signature du
sang de Hunt : chaleur de jeu `0,72`, signal électrique nul et signal
technologique nul. Sa fluorescence en vision naturelle ne devient pas un
détecteur de technologie en vision spectrale.

Les palettes naturelles, les prises, le tiroir, la pince, la durée de soin,
la charge et le cri douloureux sont conservés. Le contrôle raster compare
les pixels du même matériel dans les quatre visions et sous deux signatures
englobantes. L’option sans sang ne retire que le résidu près de la plaie.

![Matières du médicomp](../production/hunt-feedback-v275/medicomp-vision/medicomp-materials-four-visions.png)

## Un corps libéré peut être raccroché

La disparition d’un support détachait déjà son corps. Le menu proposait de
le porter puis de le suspendre à nouveau, mais le reçu historique de la
première suspension bloquait la fin du geste avec « Geste déjà confirmé ».
Le corps restait alors dans les mains.

La réattache est désormais une nouvelle opération physique sur le même
corps. Elle requiert toujours le portage, l’appui, la portée, la capacité et
la disponibilité du support. Les dégâts et la disparition du support
interrompent toujours le hissage. Une sauvegarde prise pendant ce second
hissage reprend la même opération.

La fin libère les mains et relance la stabilisation du corps depuis sa
nouvelle attache. Elle conserve l’unique reçu `hang`, les analyses, les
prélèvements, les témoins et les conséquences d’honneur précédentes. Un
crâne déjà prélevé reste absent. La confirmation d’une violation du Code,
lorsqu’elle est exigée par les règles existantes, reste nécessaire.

Le son de verrouillage suit le passage effectif d’aucun support au support
prévu. Il se produit une fois lors de la réattache, sans attribuer un second
reçu. Une pause, une interruption et une simple lecture de l’ancien reçu ne
produisent pas ce son.

## Références, portée et reprise

Les signatures thermiques, les durées, les conséquences d’honneur et la
physique des gouttes sont des réglages de *La Longue Chasse*. Cette passe
n’ajoute pas de coutume générale à la franchise. Elle conserve la distinction
entre l’état matériel du corps et l’histoire du rite accomplie par le joueur.

La page 35 de Movie Screencaps et les références gamedev épinglées ont de
nouveau été demandées ; elles sont restées inaccessibles depuis le lecteur
web de cette session. Les sprites V274 sont conservés. Les contrôles
géométriques et techniques ne constituent pas une certification artistique
plan par plan du film.

Les commandes, résultats et limites de chaque contrôle sont dans
[les preuves V275](../production/hunt-feedback-v275/README.md).
Les 339 tests ciblés, le contrôle TypeScript strict des fichiers modifiés,
le lint et les scènes de rendu natives passent. La recette supplémentaire
du composant monté reste partielle : les soins et la pause disposent de
preuves, mais des arrêts du moteur Chromium de cause inconnue ont empêché
de conclure les rites et le raccrochage dans ce parcours complet.
La réconciliation générale avec `main` et la dépendance #267 est un chantier
distinct ; cette passe conserve la base actuelle de la PR.
