# Audit des 42 sources de canon plasma

Inspection du 10 décembre 2026. Les trois planches de diagnostic présentent les 42 vues principales des modèles produits ; les PNG natifs Wolf, Scar, Celtic, Chopper et Boar ont aussi été ouverts séparément. Les quinze sources initialement classées « tube lisible non mesuré » ont ensuite été ouvertes individuellement sur grilles natives : treize paires proposées et deux cas reclassés à plusieurs ports. Les sources originales ne sont pas modifiées. Les images annotées sont des diagnostics, pas de nouveaux assets de jeu.

[Index complet, coordonnées et SHA-256](index.json) · [propositions chiffrées](candidate-calibrations.json) · [planche 1](contact-01.png) · [planche 2](contact-02.png) · [planche 3](contact-03.png).

| Classe | Nombre | Portée du constat |
| --- | ---: | --- |
| Calibration inscrite au début de l'audit | 2 | Jungle et City. La troisième calibration initiale, `legacy-caster`, est hors des 42 modèles produits |
| Axe visible proposé | 17 | Quatre grandes sources et treize tubes mesurés après revue individuelle ; état de revue séparé ci-dessous |
| Conflit de côté de bouche dans les métadonnées | 1 | `user-series03-red-open-face-statue-weapon-1` ; ouverture apparente à droite, métadonnée actuelle à gauche |
| Arrière non univoque / vue raccourcie | 9 | Une bouche visible ne permet pas de fabriquer un arrière, une profondeur ou un axe interne |
| Plusieurs ports, primaire à préciser | 11 | Les neuf initiaux, plus les deux cas reclassés après agrandissement ; ne pas choisir un trou depuis le seul pivot ou sa taille |
| Flash déjà peint masquant la bouche | 2 | `user-ref13-silhouette-c-weapon-1` et `user-ref13-silhouette-c-weapon-2` ; la source contient déjà le bleu de l'émission |

Les classes sont disjointes et totalisent 42. Elles décrivent une inspection des sources, pas 42 axes acceptés ni 42 montages FPS relus.

## Premier lot : cinq paires relues

| Asset | Arrière apparent | Bouche apparente | Incertitude / restriction |
| --- | --- | --- | --- |
| `wolf-plasma-caster-avpr` | (414, 224) | (1225, 237) | ±18 px ; centre du capot circulaire arrière vers la pointe de sortie enregistrée |
| `scar-plasma-caster-avp` | (250, 280) | (1430, 292) | ±20 px ; milieu apparent du corps arrière vers le centre sombre de la bouche, différent du point de bord enregistré |
| `celtic-plasma-caster-avp` | (540, 445) | (1387, 433) | ±20 px ; jonction proximale du corps du tube, pas la grande roue basse |
| `chopper-plasma-caster-avp` | (565, 292) | (1316, 292) | ±18 px ; milieu proximal du tube vers la bouche enregistrée, bras de montage exclu |
| `user-series03-red-open-face-statue-weapon-1` | (50, 36) | (125, 35) | ±4 px dans une source de 135 × 138 ; bouche apparente à droite, alors que le point enregistré est (8,1 ; 34,5), à gauche |

Les cinq paires initiales ont été relues indépendamment par le propriétaire du renderer, puis inscrites par lui avec accord de l'intégrateur. Cet audit n'a pas édité `fpsBoreCalibrationV1.ts`. Les annotations restent des **axes apparents dans le plan de l'image**, sans attestation d'alésage interne, de face cachée ou de proportions cinéma. Les points sont sur des pixels d'alpha 252–255 ; cela établit leur présence dans l'illustration, pas leur exactitude mécanique. Les marges indiquées sont des estimations visuelles, pas une précision statistique garantie.

## Second lot : treize paires pour revue indépendante

| Index / asset | Arrière apparent | Bouche apparente | Repère choisi et marge indicative |
| --- | --- | --- | --- |
| 5 · `user-ref03-crimson-horned-mask-weapon-2` | (170, 30) | (5, 32) | Milieu du corps allongé vers son front gauche ; ±5 px |
| 10 · `user-ref12-crowned-cyber-hunter-weapon-3` | (330, 51) | (11, 51) | Corps latéral vers l'ouverture rectangulaire gauche, charnière exclue ; ±5 px |
| 16 · `user-ref17-axe-cannon-statue-weapon-1` | (119, 132) | (28, 160) | Segment cylindrique visible avant l'ornement vers la grande bouche ; ±6 px, aucun arrière caché inventé |
| 17 · `user-ref19-blooded-weapon-1` | (89, 25) | (16, 37) | Corps arrière visible vers l'ouverture sombre ; ±3 px |
| 18 · `user-series02-engraved-spikes-weapon-1` | (89, 23) | (13, 31) | Corps/capot arrière visible vers la bouche circulaire, bras exclu ; ±3 px |
| 19 · `user-series02-bone-blue-weapon-1` | (93, 26) | (16, 54) | Corps arrière visible vers la bouche, axe oblique ; ±4 px |
| 20 · `user-series03-black-panther-horned-leader-weapon-2` | (102, 25) | (15, 51) | Corps arrière rectangulaire vers le front circulaire, poignée exclue ; ±4 px |
| 21 · `user-series03-cyber-jawmask-weapon-1` | (95, 50) | (17, 82) | Segment cylindrique proximal visible vers l'ouverture lumineuse ; ±5 px. Le bleu peint est un cœur statique, pas une animation de tir |
| 23 · `user-series03-grey-red-chain-weapon-1` | (79, 30) | (15, 23) | Cylindre arrière visible vers la bouche ; ±4 px |
| 27 · `user-series03-bone-crown-lineart-weapon-3` | (61, 24) | (16, 31) | Corps arrière vers l'ouverture triangulaire gauche ; ±3 px |
| 28 · `user-series03-bone-crown-lineart-weapon-4` | (19, 24) | (67, 31) | Source droite inspectée séparément, sans miroir automatique ; ±3 px |
| 29 · `user-series03-dino-tomic-green-weapon-1` | (32, 52) | (127, 19) | Segment arrière visible vers le trou oblique ; ±4 px. Le point enregistré (130,24 ; 41,1) se trouve plus bas sur l'extérieur |
| 34 · `user-series03-bronze-engraved-equipment-weapon-3` | (190, 36) | (108, 33) | Corps rectangulaire visible vers l'ouverture unique, articulation exclue ; ±4 px |

Ces treize sources ont une grille et un overlay individuels nommés d'après l'asset. Tous les points proposés sont sur des pixels d'alpha 255 ; l'alpha n'est pas une preuve d'axe mécanique. Le JSON sépare proposition, source/empreinte, marge et statut de revue. Les deux sources retirées du lot sont `user-ref04-grayscale-heavy-weapon-1` (sorties supérieure et cylindre inférieur) et `user-series03-green-chitin-warrior-equipment-weapon-1` (grosse bouche et second tube inférieur). Aucune paire n'est proposée pour elles.

Les vues frontales, les multiples ports et les flashes peints exigent encore une décision de source ou de primaire avant une calibration. Ne pas les accepter depuis le seul champ `muzzle` du manifest. Les dix-huit propositions et les deux calibrations initiales ne deviennent pas 42 canons certifiés.
