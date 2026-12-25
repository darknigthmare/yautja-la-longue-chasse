# SPEE : les différents chasseurs (22 décembre 2026)

Demande : « pareille pour les différent yautja en fidélité 1:1 intrangisante », avec la règle de fidélité à la franchise quand une référence existe.

## Ce qui change

Le chasseur en blocs de SPEE disparaît. Un corps sculpté le remplace partout : au sol, sur Terre, en station, au hangar, en selle, autour des feux de camp et dans la vue du masque (les avant-bras visibles sont ceux du chasseur choisi). La combinaison spatiale reste celle d'avant.

Le carnet (**L**) gagne une page « Chasseur ». Elle montre chaque corps masqué et à visage nu. Le choix est appliqué aussitôt et gardé dans `spee.exo.hunter`. Il ne change que l'apparence : ni force, ni arme, ni honneur.

## Références

Chaque corps a été relevé sur les images des films, étudiées hors dépôt. Les noms affichés sont les nôtres.

| Chasseur | Référence | Taille en jeu |
|---|---|---|
| Chasseur de la jungle | Film de 1987 : le premier chasseur, seul contre un commando. | 2,20 m |
| Chasseur des toits | Film de 1990 : le chasseur de la grande ville. | 2,20 m |
| Ancien du clan perdu | Film de 1990 : l’ancien qui remet un pistolet de 1715. | 2,24 m |
| Novice marqué | Film de 2004 : le novice du temple sous la glace. | 2,18 m |
| Novice au masque à barreaux | Film de 2004 : le plus fort des trois novices. | 2,24 m |
| Novice aux longues lames | Film de 2004 : le premier des trois novices à tomber. | 2,19 m |
| Ancien à la cape rouge | Film de 2004 : le chef venu reprendre le corps du novice. | 2,30 m |
| Nettoyeur | Film de 2007 : le vétéran envoyé effacer l’accident. | 2,24 m |
| Chasseur entravé | Film de 2010 : le prisonnier du camp. | 2,20 m |
| Chef à la mâchoire | Film de 2010 : le chef des trois du monde-réserve. | 2,36 m |
| Fauconnier | Film de 2010 : celui qui lance le drone. | 2,32 m |
| Maître des limiers | Film de 2010 : le meneur des chiens de chasse. | 2,33 m |
| Fugitif | Film de 2018 : le transfuge. | 2,25 m |
| Géant modifié | Film de 2018 : le poursuivant du transfuge. | 3,30 m |
| Chasseur des grandes plaines | Film de 2022 : le chasseur de 1719. | 2,28 m |
| Jeune banni | Film de 2025 : le cadet jugé trop faible. | 2,13 m |
| Frère aîné | Film de 2025 : l’aîné du jeune banni. | 2,34 m |
| Chef aux bois noirs | Film de 2025 : le père, chef du clan. | 2,42 m |
| Colosse du Nord | Film animé de 2025 : l’adversaire des guerriers du Nord, en 841. | 2,75 m |
| Duelliste du château | Film animé de 2025 : l’adversaire des deux frères, en 1609. | 2,50 m |
| Pilote borgne | Film animé de 2025 : l’adversaire de l’aviateur, en 1942. | 2,35 m |
| Seigneur de guerre | Film animé de 2025 : le maître de l’arène. | 2,95 m |

Les cinq personnes des camps (Varekh, Tarno, Ysra, Drenn, Oumak) sont des créations du jeu : peau, tresses, yeux et taille propres, équipement repris d'un chasseur de la liste.

## Animation

- Tresses simulées une à une (voir `SPEE_PREDLOCKS_20261223.md`) ; pagne et cape suivent le mouvement avec retard ; les mandibules claquent et s'ouvrent au cri.
- Le masque quitte le visage dans la main du chasseur et reste pendu à la hanche droite. Il revient par le même chemin.
- Les mains se ferment sur l'arme tenue, et s'ouvrent quand elles sont vides.

## Où c'est écrit

- `data/yautjaHunters.json`, `data/yautjaKin.json` : peau, tête, tresses, masque et tenue de chacun. `yautjaRoster.ts` : la liste.
- `sculpt.ts` : moteur de volumes. `yautjaBody.ts`, `yautjaHead.ts`, `yautjaMasks.ts`, `yautjaArmour.ts`, `yautjaForge.ts` : corps, tête, masques, armures, matières. `yautjaHunter.ts` : assemblage, changement de corps, gestes.
- `exoHunter.ts` : choix sauvegardé ; un choix illisible est conservé tel quel. `ExoHunters.tsx` : la page.
- `scripts/make-spee-hunter-portraits.mjs` : redessine les portraits depuis les modèles. À relancer après toute retouche d'un corps.

## Limites

- Les plus grands (jusqu'à 3,30 m) dépassent des ouvertures de la navette et des cabines.
- Changer de chasseur fige l'image environ une demi-seconde sur la machine de test.
- 95 000 à 173 000 triangles par corps, sans version allégée au loin. Rien n'a été mesuré sur une vraie carte graphique ni sur un vrai téléphone.
- Les masques et armures vus seulement dans les jeux, bandes dessinées et figurines restent à faire.
