# SPEE · Galeries des mondes interstellaires

## Premier percement

Après la [descente sur une planète ou une lune](exoplanetes.md), sortir par la rampe et conserver le cap de sortie. Utiliser **B** ou **Percer une galerie**. Le début de la tranchée se trouve à 3 m devant le personnage. Le ciel reste visible pendant les 12 premiers mètres de rampe. Avancer sous le premier arceau ambré pour atteindre le tunnel. Les flèches cyan au sol indiquent la sortie.

| Commande | Sur le terrain | Dans la galerie |
| --- | --- | --- |
| B | Ouvrir la rampe et le premier tronçon | Prolonger de 7 m à moins de 3 m du front de taille |
| G | Creuser une cuvette ou approfondir un ancien forage | Déblayer à moins de 3 m dans le tronçon droit ou 4,8 m dans une cavité |
| I | — | Amorcer le [forage libre](volumes.md) ou prolonger une branche |
| Retour arrière | — | Détacher une partie du plafond à 3,2 m dans une cavité |
| ZQSD ou WASD | Marcher, Maj pour courir | Entrer, avancer, revenir ou se décaler jusqu’à la paroi |
| V | Changer de caméra | Changer de caméra, avec rapprochement automatique devant la roche |
| E | Embarquer près de la navette | Rejoindre la surface et la navette avant de remonter à bord |

La distance au front et la profondeur s’affichent pendant la descente. Le troisième et le cinquième tronçon subissent un éboulement à 2,25 m du début du nouveau tronçon. Les gravats bloquent la marche et le percement. Se rapprocher, déblayer puis poursuivre. L’obstruction reste en place si la visite est interrompue. La sortie ne nécessite ni chargement de carte ni commande de téléportation.

## Géométrie et collisions

Chaque galerie commence par une section rectiligne de largeur 4,8 m. Le sol de la rampe descend progressivement jusqu’à 5,2 m sous le relief local. Après la rampe, la hauteur intérieure est de 3,5 m au centre de la voûte. Une même position horizontale peut accueillir un marcheur au-dessus ou au-dessous du toit. Seule la traversée de l’entrée permet de passer entre ces deux niveaux. La caméra vérifie son trajet contre la voûte, les murs, le sol et le front. Elle se rapproche du personnage ou passe à hauteur de visière si l’espace manque.

Le rendu découpe l’ouverture dans le matériau du sol et conserve le toit au-delà du premier arceau. Le maillage comprend le plancher, les parois, le plafond, le linteau, le front et les gravats. Les veines minérales emploient les coordonnées locales du tunnel. Les variations de roche, glace, volcanisme et matière organique dépendent du biome. Les [autres corps rocheux](autres-reliefs.md) peuvent réutiliser les dimensions, le profil de collision, l’ouverture et le maillage communs.

Le maillage de chaque galerie est construit dans le repère tangent à son entrée. Quand le terrain se recentre, seule la transformation de la géométrie change. Le chargement couvre toutes les directions à 220 m autour du joueur. Le retrait intervient au-delà de 245 m pour éviter des rechargements à la frontière. Les changements de longueur et les éboulements modifient seulement la galerie concernée.

## Sauvegarde et limites

- Une sauvegarde interstellaire conserve jusqu’à 16 galeries et 128 cuvettes de surface. La partie droite atteint au maximum 54 m, dont 12 m de rampe et six tronçons couverts de 7 m. Un refus de percement conserve les tracés existants.
- La position de l’entrée est géographique. Le système, le corps, le cap, le nombre de tronçons et le blocage déterminent la reconstruction. Le niveau du marcheur est conservé sous la voûte. Une sauvegarde SPEE 14 sans galerie demeure lisible.
- Les tracés trop proches, la zone de pose de la navette et les nouveaux forages menaçant une galerie sont protégés. Les ouvertures retirent les plantes et perturbent la biosphère locale.
- Le [forage libre](volumes.md) peut ouvrir des branches et des salles à partir du front de taille. Le journal conserve la graine, les tirs et l’éventuel éboulement. Les éboulements sont déterministes. Les petits éclats animés sont décoratifs. La masse de gravats constitue un obstacle physique.

## Vérification reproductible

Exécuter `node --test --test-isolation=none tests/spee-exo.test.mjs tests/spee-exo-galeries.test.mjs tests/spee-biosphere.test.mjs`.

Le parcours interstellaire teste l’entrée sur la planète procédurale `sys-c0de2a7b104f-b00`, les six tronçons, les deux éboulements, la reprise de sauvegarde, le retour à pied et la remontée en orbite. Des contrôles séparés vérifient les deux hauteurs de marche au même point, les coordonnées près des pôles et de l’antiméridien, les intersections des rayons avec les triangles de la voûte et du plancher, le recul de la caméra et la libération des géométries.
