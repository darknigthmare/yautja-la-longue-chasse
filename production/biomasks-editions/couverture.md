# Couverture des biomasks de personnalisation

## Inventaire synchronisé le 7 décembre 2026

Les **60 lignes biomask** de l’inventaire sont désormais réconciliées avec le catalogue utilisé par l’atelier : **60 références raccordées à 59 identités équipables**, dont les deux déclarations de Serpent vers le même masque. Les **46 anciens statuts « à illustrer »** étaient un export obsolète ; leurs images et raccordements existaient déjà. La fidélité visuelle **1:1 reste non certifiée** et les reprises artistiques sont suivies séparément.

[Détail des 46 correspondances et méthode](reconciliation-20261207.md) · [Rapport recalculable](inventory-reconciliation-20261207.json) · [Réserves de fidélité](inventory-fidelity-notes-20261207.json).

## Origine des livraisons

Le registre utilise les 60 lignes dont le champ `part_slot` vaut `biomask` dans [l’inventaire de personnalisation](../../docs/customisation-yautja-v181-source-inventory.csv). L’inventaire conserve aussi des ajouts V182 à V186. Les accessoires, teintes et plaques faciales ont leurs propres emplacements. Les masques de jeux et de BD ajoutés au-delà de ce registre figurent dans le [catalogue des éditions](../../app/game/data/biomaskEditions.json).

| État dans cette livraison | Lignes |
|---|---:|
| Déjà équipable | 14 |
| Illustré dans ce lot | 36 |
| Archive rendue équipable | 6 |
| Alias de Serpent | 1 |
| Lot antérieur | 3 |

Serpent et Alien désignent la même récompense de précommande. Abyss, Cyclone et Vapor appartiennent à un lot antérieur. Ces quatre lignes restent dans le tableau pour que chaque identifiant du CSV puisse être retrouvé. Les sprites de l’édition du jeu conservent le statut de reconstitution visuelle.

| Masque · identifiant source | Support | État | Correspondance |
|---|---|---|---|
| [Jungle Hunter (1987)](https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1) · `biomask-necajungle-jungle-hunter-1987` | figurine | Déjà équipable | `mk-01-jungle` Module V62 préexistant. |
| [City Hunter (1990)](https://predator.illfonic.com/) · `biomask-phgbase-city-hunter-1990` | jeu | Déjà équipable | `mk-02-city` Module V62 préexistant. |
| [Scar (AVP 2004)](https://predator.illfonic.com/) · `biomask-phgbase-scar-avp-2004` | jeu | Déjà équipable | `mk-03-scar` Module V62 préexistant. |
| [Celtic (AVP 2004)](https://predator.illfonic.com/) · `biomask-phgbase-celtic-avp-2004` | jeu | Déjà équipable | `mk-04-celtic` Module V62 préexistant. |
| [Chopper (AVP 2004)](https://predator.illfonic.com/) · `biomask-phgbase-chopper-avp-2004` | jeu | Déjà équipable | `mk-05-chopper` Module V62 préexistant. |
| [Wolf (AVPR 2007)](https://predator.illfonic.com/) · `biomask-phgbase-wolf-avpr-2007` | jeu | Déjà équipable | `mk-06-wolf` Module V62 préexistant. |
| [Feral (Prey)](https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/) · `biomask-phgsteam-feral-prey` | jeu | Déjà équipable | `mk-07-feral` Module V62 préexistant. |
| [Boar (Lost Tribe)](https://www.avpgalaxy.net/merch/neca/predator/other/) · `biomask-necaother-boar-lost-tribe` | figurine | Déjà équipable | `mk-08-boar` Module V62 préexistant. |
| [Snake (Lost Tribe)](https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure) · `biomask-necasnake-snake-lost-tribe` | figurine | Déjà équipable | `mk-09-snake` Module V62 préexistant. |
| [Falconer](https://predator.illfonic.com/) · `biomask-phgbase-falconer` | jeu | Déjà équipable | `mk-10-falconer` Module V62 préexistant. |
| [Mr. Black / Berserker](https://predator.illfonic.com/) · `biomask-phgbase-mr-black-berserker` | jeu | Déjà équipable | `mk-11-berserker` Module V62 préexistant. |
| [Fugitive (2018)](https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/) · `biomask-phgsteam-fugitive-2018` | jeu | Déjà équipable | `mk-12-fugitive` Module V62 préexistant. |
| [Dek — entraînement](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure) · `biomask-necadek-dek-entrainement` | figurine | Déjà équipable | `mk-13-dek` Module V62 préexistant. |
| [Enforcer (étude)](https://predator.illfonic.com/) · `biomask-phgbase-enforcer-etude` | jeu | Déjà équipable | `mk-14-enforcer` Module V62 préexistant. |
| [Default (PHG)](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-default-phg` | jeu | Illustré dans ce lot | `phg-default` Édition du jeu reliée à la fiche officielle. |
| [Eclipse](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-eclipse` | jeu | Illustré dans ce lot | `phg-biomask-phg10-eclipse` Édition du jeu reliée à la fiche officielle. |
| [Immortal](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-immortal` | jeu | Illustré dans ce lot | `phg-biomask-phg10-immortal` Édition du jeu reliée à la fiche officielle. |
| [Inferno](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-inferno` | jeu | Illustré dans ce lot | `phg-biomask-phg10-inferno` Édition du jeu reliée à la fiche officielle. |
| [Journeyman](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-journeyman` | jeu | Illustré dans ce lot | `phg-biomask-phg10-journeyman` Édition du jeu reliée à la fiche officielle. |
| [Nocturne](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-nocturne` | jeu | Illustré dans ce lot | `phg-biomask-phg10-nocturne` Édition du jeu reliée à la fiche officielle. |
| [Phalanx](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-phalanx` | jeu | Illustré dans ce lot | `phg-biomask-phg10-phalanx` Édition du jeu reliée à la fiche officielle. |
| [Plague](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-plague` | jeu | Illustré dans ce lot | `phg-biomask-phg10-plague` Édition du jeu reliée à la fiche officielle. |
| [Phoenix](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-phoenix` | jeu | Illustré dans ce lot | `phg-biomask-phg10-phoenix` Édition du jeu reliée à la fiche officielle. |
| [Prophet](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811) · `biomask-phg10-prophet` | jeu | Illustré dans ce lot | `phg-biomask-phg10-prophet` Édition du jeu reliée à la fiche officielle. |
| [Wretch](https://forum.predator.illfonic.com/t/patch-notes-2-14/18974) · `biomask-phg14-wretch` | jeu | Illustré dans ce lot | `phg-biomask-phg14-wretch` Édition du jeu reliée à la fiche officielle. |
| [Haze](https://forum.predator.illfonic.com/t/patch-notes-2-14/18974) · `biomask-phg14-haze` | jeu | Illustré dans ce lot | `phg-haze` Édition du jeu reliée à la fiche officielle. |
| [Rival](https://forum.predator.illfonic.com/t/patch-notes-2-14/18974) · `biomask-phg14-rival` | jeu | Illustré dans ce lot | `phg-rival` Édition du jeu reliée à la fiche officielle. |
| [Salamander](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642) · `biomask-phg28-salamander` | jeu | Illustré dans ce lot | `phg-biomask-phg28-salamander` Édition du jeu reliée à la fiche officielle. |
| [Mors](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642) · `biomask-phg28-mors` | jeu | Illustré dans ce lot | `phg-biomask-phg28-mors` Édition du jeu reliée à la fiche officielle. |
| [Foxtrot](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642) · `biomask-phg28-foxtrot` | jeu | Illustré dans ce lot | `phg-biomask-phg28-foxtrot` Édition du jeu reliée à la fiche officielle. |
| [Tank](https://forum.predator.illfonic.com/t/patch-notes-2-40/28174) · `biomask-phg40-tank` | jeu | Illustré dans ce lot | `phg-tank` Édition du jeu reliée à la fiche officielle. |
| [Lord (AVP 2010)](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) · `biomask-avp2010-lord-avp-2010` | jeu | Illustré dans ce lot | `legacy-biomask-avp2010-lord-avp-2010` Édition du jeu reliée à la fiche officielle. |
| [Spartan (AVP 2010)](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) · `biomask-avp2010-spartan-avp-2010` | jeu | Illustré dans ce lot | `legacy-biomask-avp2010-spartan-avp-2010` Édition du jeu reliée à la fiche officielle. |
| [Stalker demi-masque (AVP 2010)](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) · `biomask-avp2010-stalker-demi-masque-avp-2010` | jeu | Illustré dans ce lot | `legacy-biomask-avp2010-stalker-demi-masque-avp-2010` Édition du jeu reliée à la fiche officielle. |
| [Serpent / Alien (AVP 2010 précommande)](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) · `biomask-avp2010-serpent-alien-avp-2010-precommande` | jeu | Illustré dans ce lot | `legacy-biomask-avp2010-serpent-alien-avp-2010-precommande` Édition du jeu reliée à la fiche officielle. |
| [Claw (AVP 2010)](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) · `biomask-avp2010-claw-avp-2010` | jeu | Illustré dans ce lot | `legacy-biomask-avp2010-claw-avp-2010` Édition du jeu reliée à la fiche officielle. |
| [Lasershot (Kenner / NECA)](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1) · `biomask-necalaser-lasershot-kenner-neca` | figurine | Archive rendue équipable | `neca-lasershot-ultimate-2019` Les deux rendus historiques A et B de cette référence sont équipables. |
| [Dek Bone Bison](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure) · `biomask-necadek-dek-bone-bison` | figurine | Illustré dans ce lot | `figure-biomask-necadek-dek-bone-bison` Édition du jeu reliée à la fiche officielle. |
| [Samurai (PHG/NECA)](https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure) · `biomask-necasamurai-samurai-phg-neca` | figurine | Illustré dans ce lot | `figure-biomask-necasamurai-samurai-phg-neca` Édition du jeu reliée à la fiche officielle. |
| [Shaman (Lost Tribe)](https://www.avpgalaxy.net/merch/neca/predator/other/) · `biomask-necaother-shaman-lost-tribe` | figurine | Archive rendue équipable | `neca-shaman-ultimate-2022` Les deux rendus historiques A et B de cette référence sont équipables. |
| [Warrior (Lost Tribe)](https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures) · `biomask-necalost-warrior-lost-tribe` | figurine | Archive rendue équipable | `neca-warrior-series-6` Les deux rendus historiques A et B de cette référence sont équipables. |
| [Scout (Lost Tribe)](https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures) · `biomask-necalost-scout-lost-tribe` | figurine | Archive rendue équipable | `neca-scout-lost-tribe-series-6` Les deux rendus historiques A et B de cette référence sont équipables. |
| [Father / Njohrr](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) · `biomask-phgfather-father-njohrr` | jeu | Illustré dans ce lot | `phg-biomask-phgfather-father-njohrr` Édition du jeu reliée à la fiche officielle. |
| [Anubis](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) · `biomask-phganubis-anubis` | jeu | Illustré dans ce lot | `phg-biomask-phganubis-anubis` Édition du jeu reliée à la fiche officielle. |
| [Oni](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) · `biomask-phgoni-oni` | jeu | Illustré dans ce lot | `phg-biomask-phgoni-oni` Édition du jeu reliée à la fiche officielle. |
| [Jotun](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) · `biomask-phgjotun-jotun` | jeu | Illustré dans ce lot | `phg-biomask-phgjotun-jotun` Édition du jeu reliée à la fiche officielle. |
| [Tracker — silhouette de masque](https://www.20thcenturystudios.com/movies/predators) · `film-predators-2010-biomask-tracker-silhouette-de-masque` | film | Illustré dans ce lot | `film-film-predators-2010-biomask-tracker-silhouette-de-masque` Édition du jeu reliée à la fiche officielle. |
| [Wolf — usure et dégâts du casque](https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem) · `film-avpr-2007-biomask-wolf-usure-et-degats-du-casque` | film | Illustré dans ce lot | `film-film-avpr-2007-biomask-wolf-usure-et-degats-du-casque` Édition du jeu reliée à la fiche officielle. |
| [Feral — masque en matériaux organiques](https://www.20thcenturystudios.com/movies/prey) · `film-prey-2022-biomask-feral-masque-en-materiaux-organiques` | film | Illustré dans ce lot | `film-film-prey-2022-biomask-feral-masque-en-materiaux-organiques` Édition du jeu reliée à la fiche officielle. |
| [Chasseur viking — masque](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) · `film-kok-2025-biomask-chasseur-viking-masque` | film | Illustré dans ce lot | `film-film-kok-2025-biomask-chasseur-viking-masque` Édition du jeu reliée à la fiche officielle. |
| [Chasseur féodal — masque](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) · `film-kok-2025-biomask-chasseur-feodal-masque` | film | Illustré dans ce lot | `film-film-kok-2025-biomask-chasseur-feodal-masque` Édition du jeu reliée à la fiche officielle. |
| [Kwei — casque et silhouette](https://www.20thcenturystudios.com/movies/predator-badlands/) · `film-badlands-2025-biomask-kwei-casque-et-silhouette` | film | Illustré dans ce lot | `film-film-badlands-2025-biomask-kwei-casque-et-silhouette` Face équipée détourée sur une photographie du véritable accessoire publiée par Wētā Workshop. Le photogramme en trois-quarts sous lumière rouge figure dans la même fiche. Le prototype NECA possède sa propre fiche. |
| [Mr Black — forme exacte de masque PHG](https://forum.predator.illfonic.com/t/patch-notes-2-19/20975) · `official-v181-biomask-mr-black-forme-exacte-de-masque-phg` | jeu | Archive rendue équipable | `phg-mr-black-2021` Les deux rendus historiques A et B de cette référence sont équipables. |
| [City Hunter — Rebreather PHG](https://forum.predator.illfonic.com/t/patch-notes-2-19/20975) · `official-v181-biomask-city-hunter-rebreather-phg` | jeu | Illustré dans ce lot | `phg-rebreather` Édition du jeu reliée à la fiche officielle. |
| [Saber (Dutch Shoulder Pauldron) — biomask PHG](https://forum.predator.illfonic.com/t/patch-notes-2-19/20975) · `official-v181-biomask-saber-dutch-shoulder-pauldron-biomask-phg` | jeu | Illustré dans ce lot | `phg-official-v181-biomask-saber-dutch-shoulder-pauldron-biomask-phg` Édition du jeu reliée à la fiche officielle. |
| [Serpent Predator — masque exclusif de précommande AVP 2010](https://www.xzone.cz/download/AVP_360_PREORDER_UK_lr.pdf) · `v182-avp2010-biomask-serpent-predator-masque-exclusif-de-precommande-avp-2010` | jeu | Alias de Serpent | `legacy-biomask-avp2010-serpent-alien-avp-2010-precommande` Même masque de précommande que biomask-avp2010-serpent-alien-avp-2010-precommande. |
| [Abyss — biomask PHG](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768) · `v184-masks-biomask-abyss-biomask-phg` | jeu | Lot antérieur | `predator_12` Abyss, Cyclone et Vapor avaient déjà reçu leur étude multivue. L’archive de portage donne une autre vue de cette entrée. |
| [Cyclone — biomask PHG](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768) · `v184-masks-biomask-cyclone-biomask-phg` | jeu | Lot antérieur | `predator_16` Abyss, Cyclone et Vapor avaient déjà reçu leur étude multivue. L’archive de portage donne une autre vue de cette entrée. |
| [Vapor — biomask PHG](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768) · `v184-masks-biomask-vapor-biomask-phg` | jeu | Lot antérieur | `predator_17` Abyss, Cyclone et Vapor avaient déjà reçu leur étude multivue. L’archive de portage donne une autre vue de cette entrée. |
| [Armored Lost — nouveau biomask NECA](https://store.necaonline.com/blogs/news/shipping-predators-series-11-a-new-pacific-rim-action-figure-2-pack-and-tf2-blu-soldier-and-heavy) · `v186-armored-lost-neca-variant-biomask-armored-lost-nouveau-biomask-neca` | figurine | Archive rendue équipable | `archive-neca-armored-combat-lost-series-11-2013` Les deux études portées correspondent à la figurine Series 11. Le tirage Ultimate 2020 a sa propre fiche. |

## Recoupement des 115 fiches d’archives

Les 115 fiches de la galerie renvoient à un modèle équipable ou à une finition précise. Les portraits de présentation de 2019 ont été comparés aux écrans nommés de la personnalisation PHG.

| Correspondance | Fiches |
|---|---:|
| Modèle déjà équipé, dont Plague, Default et Nocturne | 51 |
| Modèle rendu équipable au cours de la revue des archives | 57 |
| Finition de la coque de démonstration *Mask Scars* | 6 |
| Autre tirage du même masque NECA | 1 |

Les six finitions de la planche IllFonic gardent chacune leur motif et deux rendus portés. Les deux photographies de Kwei, accessoire du film et prototype NECA, ont des fiches séparées. Les sources et les limites de la restitution de face sont indiquées sur chaque édition.

[Table des 115 identifiants](archives-115.json) · [Contrôle des calques et des vues](archives-115-qa.json) · [Écrans des trois portraits PHG](../../docs/art/biomasks/portraits-phg-2019.jpg) · [Écrans NES et Mega Drive](../../docs/art/biomasks/consoles-nes-mega-drive.jpg)

## Hommages et éditions du jeu

[Comparer les 15 modèles et les six finitions](../../docs/art/biomasks/biomasks-hommage-et-jeu.jpg) · [Voir six essayages en mission](../../docs/art/biomasks/biomasks-essayage-en-mission.jpg)

Les portages NES et MSX2 ont chacun leur paire. L’édition MSX2 conserve aussi le trois-quarts visible à l’écran-titre. Pour *Predator: Cold War*, le chasseur turquoise à mentonnière plate et optiques rouges possède sa propre paire, à côté du chasseur de la scène du blizzard. Les deux études du prototype Kenner Night Recon sont consultables à l’angle des photographies de l’accessoire.

## Archives illustrées

[Le catalogue d’archives](../../public/game/customisation/biomasks/archives.json) relie 115 fiches par support à trois représentations chacune. Les entrées comptent des études de support, un même personnage pouvant apparaître dans plusieurs œuvres ou éditions.

| Support de la référence | Entrées |
|---|---:|
| Créations du jeu | 9 |
| Catalogue du jeu V62 | 14 |
| Predator: Hunting Grounds | 39 |
| Portages communautaires | 9 |
| Figurines NECA | 44 |

## Études PHG et modèles du jeu

Eclipse, Immortal, Inferno, Journeyman, Nocturne, Phalanx, Plague, Phoenix, Prophet et Wretch possédaient déjà des paires A/B dans les archives. Leur géométrie diffère des captures nommées de Hunting Grounds. Les nouvelles éditions reprennent ces captures. La galerie d’archives conserve les études de novembre sous leur provenance d’origine.


## Apparitions dans les jeux et dans les BD

Les costumes Classic, Mr. Black, Falconer et Tracker du jeu mobile Predators (2010) correspondent à quatre masques du film. [La fiche du jeu mobile](../../docs/art/biomasks/predators-mobile-2010.json) réunit la vitrine de l’époque et les correspondances.

Le contrôle des 46 profils BD V197 repère 39 profils avec une ou plusieurs paires produites. Captive, Four-Armed, Gollywomp et Pig Iron apparaissent à visage découvert. Aucune vue de masque attribuable n’a été retenue pour Infected, Lefty et Lucky Boy. Les éditions supplémentaires issues d’autres œuvres sont détaillées dans [l’audit BD](../../docs/art/biomasks/audit-bd-v197.json).

## Planches de comparaison

- [Jeux vidéo · éditions OldSchool et La Longue Chasse](../../docs/art/biomasks/jeux-oldschool-et-longue-chasse.png)
- [Bandes dessinées · première série](../../docs/art/biomasks/bd-oldschool-et-longue-chasse.png)
- [Hunting Grounds · neuf modèles](../../docs/art/biomasks/phg-neuf-apercu.jpg)
- [Cinéma, Hunting Grounds et figurines · quinze faces](../../docs/art/biomasks/forge-cinema-phg-neca.png)
- [Concrete Jungle 2005 · Scarface et Long Spear](../../docs/art/biomasks/concrete-jungle-2005.png)
- [Predators sur mobile · quatre correspondances avec le film](../../docs/art/biomasks/predators-mobile-2010.json)
- [Dix biomasks de Hunting Grounds · capture nommée et face de la forge](../../docs/art/biomasks/phg-dix-sources-forge.jpg)
- [Bandes dessinées · audit des 46 profils V197](../../docs/art/biomasks/audit-bd-v197.json)
- [Bandes dessinées V197 · dix paires](../../docs/art/biomasks/bd-v197-1.png)
- [Bandes dessinées V197 · huit paires](../../docs/art/biomasks/bd-v197-2.png)
- [Bandes dessinées V197 · douze paires de Slasher à Predator X](../../docs/art/biomasks/bd-v197-3.png)
- [Bandes dessinées V197 · huit paires de Hishinde au prince du Wakanda](../../docs/art/biomasks/bd-v197-4.png)

## Planches complémentaires

- [Les quinze variantes Kenner, Warlord et Kwei](../../docs/art/biomasks/kenner-et-cinema.jpg) · [Sources et variantes](../../docs/art/biomasks/kenner-et-cinema.md)
- [Vega 4 sur Super Nintendo et Dernier de son clan sur Game Boy](../../docs/art/biomasks/jeux-1993.png) · [Revue des 70 fiches jeux et portages](../../docs/art/biomasks/jeux-portages-perimetre.json)
- [Les treize versions de personnages d’Extinction](../../docs/art/biomasks/extinction-2003.png) · [Attribution par unité](../../docs/art/biomasks/extinction-2003.json)
- [Warrior de Hive Wars · Kenner 1998](../../docs/art/biomasks/kenner-hive-wars.jpg)
- [Costumes de Concrete Jungle et classes PC de 2001](../../docs/art/biomasks/jeux-costumes-et-classes.png)
- [Origine des identités et costumes de jeux](../../docs/art/biomasks/jeux-costumes-et-classes.json)
- [Contrôle des attributions BD supplémentaires](../../docs/art/biomasks/bd-extension-audit.json)
- [Bandes dessinées supplémentaires · planche 1](../../docs/art/biomasks/bd-extension-1.jpg)
- [Bandes dessinées supplémentaires · planche 2](../../docs/art/biomasks/bd-extension-2.jpg)
- [Bandes dessinées supplémentaires · planche 3](../../docs/art/biomasks/bd-extension-3.jpg)
- [Bandes dessinées supplémentaires · planche 4](../../docs/art/biomasks/bd-extension-4.jpg)

- [Études A/B des archives · planche 1](../../docs/art/biomasks/comparaison-archives-1.jpg)
- [Études A/B des archives · planche 2](../../docs/art/biomasks/comparaison-archives-2.jpg)
- [Études A/B des archives · planche 3](../../docs/art/biomasks/comparaison-archives-3.jpg)
- [Études A/B des archives · planche 4](../../docs/art/biomasks/comparaison-archives-4.jpg)
- [Études A/B des archives · planche 5](../../docs/art/biomasks/comparaison-archives-5.jpg)
- [Études A/B des archives · planche 6](../../docs/art/biomasks/comparaison-archives-6.jpg)

- [Night Recon · prototype Kenner en vue documentée](../../docs/art/biomasks/night-recon-prototype.jpg)

- [Trois figurines rapprochées de leurs photos de référence](../../docs/art/biomasks/comparaison-figurines-sources.jpg)

- [Émissaires et masque endommagé du Fugitif](../../docs/art/biomasks/neca-emissaires-et-fugitif.jpg)

- [Atomic Drive-In et les planches de Golden Angel](../../docs/art/biomasks/atomic-drive-in-et-golden-angel.jpg)

## Éditions disponibles dans la forge

| Support | Modèles | Éditions | Vues de la fiche |
|---|---:|---:|---:|
| Hunting Grounds | 23 | 23 | 109 |
| Bandes dessinées | 77 | 154 | 154 |
| Autres jeux vidéo | 42 | 84 | 208 |
| Films et animation | 7 | 8 | 26 |
| Figurines | 24 | 46 | 82 |

Les 130 éditions issues des archives disposent également de calques portés. [Registre des archives équipables](../../app/game/data/biomaskEditionsArchives.json).

Les 140 paires OldSchool et jeu partagent les dimensions, la transparence et l’attache du calque porté. Les masters HD conservent le dessin propre à chaque édition. [Empreintes des calques](calques-portes.json).

[Cadrages avant et après, méthode d’essayage et contrôles dans le moteur](essayage.md).
