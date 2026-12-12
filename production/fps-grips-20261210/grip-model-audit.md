# Audit des prises — sources de tir et exceptions de modèles

Base : `304340431fb143bdad4a5c0a8c1d98c317162744`. Aucun code de jeu, état, droit d’équipement ou PNG source n’est modifié.

Le catalogue entier de 235 modèles et les empreintes de leurs masters par défaut ont été contrôlés : aucune différence de SHA256. Vingt sources de modèles de tir/filet et le lance-filet historique ont été regardées individuellement. Les 215 autres modèles restent une classification de registre, sans prétention de revue artistique individuelle.

[Inventaire de 235 identités](grip-model-audit.json) · [Contacts de source mesurés](grip-firearm-contacts.json)

Les contacts sont des approximations dans le plan des illustrations. Un alpha opaque démontre que le point touche un pixel de la pièce, pas qu’il constitue une poignée canonique ou un contact mécanique confirmé. Les marges sont des estimations d’inspection, pas des cotes de prop. Les vues restent `generated-unvalidated` / `not-certified-1-to-1`.

## Exceptions à préserver

- Les familles de gameplay `rifle` et `energy-rifle` contiennent des pistolets ; ne pas imposer une prise de fût à deux mains. Les deux petits pistolets Sun Crown sont des identités séparées, sans visual `paired` attestée.
- Broken Tusk possède deux poignées verticales. Emissary possède une poignée avant verticale et Fugitive une poignée avant inclinée. Scout demande une autre articulation du pouce à l’arrière.
- Scarface Spear Gun possède une poignée transversale horizontale. Le Feral NECA a un manche arrière axial, le Feral PHG un cadre longitudinal.
- La source Bone Crown classée `spear-gun` ne montre pas de pontet : sa partie enveloppée de cuir est à gauche. Le label « arme de poing » ne prouve pas une arme à feu.
- Le filet City a un petit onglet dessous ; le filet PHG a une silhouette de canister sans poignée dessinée. Aucun des deux ne justifie une gâchette inventée depuis son nom.
- Le Blade Fighter est présenté comme une arme d’aile. Sa source ne permet pas de fixer une main de tir ; le pivot de registre est un point de montage candidat, pas une poignée attestée.
- Les fouets `clan-leader-tentacle-neca` et `oni-chain-whip-phg` sont sur gantelet ; le `lasershot-assault-cannon-neca` est sur épaule. Leur famille de gameplay ne doit pas leur ajouter une poignée de main.

## Contacts inspectés

Tous les contacts primaires et de soutien non nuls ci-dessous touchent des pixels alpha 252–255 dans les masters courants. Un soutien ou une gâchette `null` doit rester non attesté, sans socket créé par simple héritage de famille.

| Modèle | Forme observée | Primaire | Soutien | Gâchette | Marge source |
| --- | --- | --- | --- | --- | --- |
| `broken-tusk-rifle-neca` | two-vertical-grips | (315, 435) | (724, 468) | null | ± 18 px |
| `emissary-neca-rifle` | pistol-plus-vertical-foregrip | (530, 1327) | (246, 918) | null | ± 18 px |
| `emissary2-neca-rifle-view` | pistol-plus-vertical-foregrip | (390, 1233) | (675, 846) | null | ± 18 px |
| `fugitive-lab-rifle-neca` | pistol-plus-angled-foregrip | (1335, 550) | (590, 470) | (1185, 474) | ± 18 px |
| `user-series03-sun-crown-dual-pistols-weapon-1` | pistol-trigger | (41.8, 77) | null | null | ± 4 px |
| `user-series03-sun-crown-dual-pistols-weapon-2` | pistol-trigger | (148.8, 77) | null | null | ± 4 px |
| `scout-long-range-blaster-neca` | thumbhole-plus-vertical-foregrip | (470, 394) | (1080, 515) | null | ± 24 px |
| `blade-fighter-wing-gun-a-neca` | no-attested-hand-grip | null | null | null | non mesuré |
| `renegade-rifle-neca` | organic-pistol-open-guard | (277, 611) | null | null | ± 20 px |
| `ahab-engineer-gun` | organic-loop-grip | (365, 1440) | null | null | ± 24 px |
| `user-ref06-polearm-partner-weapon-2` | pistol-trigger | (225.5, 110.76) | null | null | ± 5 px |
| `handheld-plasma-caster-phg` | curved-pistol-grip | (360, 1120) | null | null | ± 24 px |
| `anubis-eye-of-ra-phg` | pistol-trigger | (587, 678) | null | null | ± 22 px |
| `wolf-plasma-pistol-avpr` | pistol-open-guard | (262, 636) | null | null | ± 22 px |
| `feral-spear-gun-neca` | axial-shaft-grip | (561, 1050) | null | null | ± 18 px |
| `scarface-spear-gun` | transverse-handle | (565, 1070) | null | null | ± 20 px |
| `user-observations-bone-crown-weapon-4` | curved-wrap-uncertain | (19, 46) | null | null | ± 5 px |
| `feral-crossbolt-gun-phg` | longitudinal-rear-wrap | (300, 400) | null | null | ± 24 px |
| `city-net-launcher` | short-tab-underbody | (1250, 615) | null | null | ± 25 px |
| `net-gun-phg` | cylinder-cradle | null | null | null | non mesuré |

Le lance-filet historique 256×384 a une poignée en L dans son petit crop ; contact proposé `(103, 218)`, ±3 px. Sa gâchette exacte reste non résolue. La tentative d’un point dans le pontet du Renegade a été rejetée après mesure alpha0 : la transparence du trou ne devient pas un bouton.

Le lecteur peut reprendre ces contacts pour l’alignement d’une nouvelle illustration de main, mais doit ensuite contrôler doigts devant/derrière, accès au garde-main, articulation poignet/avant-bras et visibilité réelle du modèle. Cette table ne valide ni les nouvelles mains générées ni une fidélité 1:1.
