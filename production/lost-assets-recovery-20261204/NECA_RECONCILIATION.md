# NECA — rapprochement des annonces 61 / 58 / 9

## Résultat

**Les 61 fiches de modèles ou d’apparences du lot historique disposent déjà d’une source native courante dans THE PIT : 57 images historiques encore actives et quatre révisions documentées. Aucune source actuelle de ce lot ne doit être régénérée ou réimportée.**

Base contrôlée : `c40bdb3f29091e286aed4bd9f493af529ef93307`. Il s’agit de 61 fiches de modèles/costumes ; ce nombre ne désigne ni 61 individus canoniques distincts ni 61 jeux d’animations complets.

La vérification rapproche les octets des PNG de trois archives accessibles, les objets Git, le catalogue `pitUserHuntersV44.json` et les résultats réels de `getPitUserVariant` dans `pitUserRoster.ts`. Aucune image n’a été modifiée. Les anciennes versions exclues restent absentes de la sélection courante.

## Pourquoi les décomptes différaient

| Nombre annoncé | Périmètre exact vérifié | Conclusion |
| --- | --- | --- |
| 61 PNG | Archive historique `YAUTJA_NECA_COMBAT_61_PNG.zip`, 61 PNG distincts | Inventaire réellement produit, accessible et contrôlé. |
| 58 présents dans Git | 58 empreintes historiques exactes dans HEAD | 57 sont encore actives ; le Dek antérieur à correction n’est conservé que dans le dossier historique. |
| 3 manquants | Anciennes images de Scar, Youngblood et Hive Wars | Accessibles dans l’archive historique ; remplacées dans le jeu par leurs corrections natives, explicitement documentées. |
| 9 originaux retrouvés | Sous-dossier `01_PREMIER_LOT_RECUPERE` de la récupération de novembre | Compte local à cette livraison, pas inventaire global du dépôt. |
| 52 non récupérés | Écart 61 − 9 dans ce même reçu de novembre | Ne démontre pas 52 sources actuelles manquantes dans le jeu. |
| 61 fiches actuellement raccordées | 57 images historiques actives + 4 révisions actives | Le résolveur réel du jeu retourne la source attendue pour les 61 fiches. |

## Les quatre révisions retenues

| Fiche | SHA historique | SHA courant | Raison native / sélection |
| --- | --- | --- | --- |
| Dek — Training Armor | `bb6aeca61c71…` | `fb324d3ef045…` | Continuité anatomique restaurée aux genoux et aux mollets ; pivots de figurine retirés. |
| Scar — masque | `b391d423ab43…` | `6a0a69930df1…` | Main rendue lisible derrière les lames du gantelet. |
| Youngblood | `549d2e11c69e…` | `80be32047ecc…` | Raccord des lames au gantelet corrigé ; main et équipement conservés. |
| Hive Wars Predator | `b2bd7497f033…` | `85a003e57318…` | Raccord des lames au gantelet corrigé. |

Les exclusions du catalogue portent `historical-pre-correction` pour ces quatre anciens dessins. Le PNG historique de Dek existe encore dans le dossier de récupération. Les trois autres anciens PNG n’existent pas dans HEAD, mais leurs octets restent accessibles dans l’archive de 61 : ce ne sont donc pas des fichiers définitivement perdus. Réintroduire ces trois images dans la sélection active irait à l’encontre de la demande de conserver les dernières versions.

## Archives effectivement lues

| Archive | PNG | Octets du ZIP | SHA-256 du ZIP | Contrôle |
| --- | ---: | ---: | --- | --- |
| `YAUTJA_NECA_COMBAT_61_PNG.zip` | 61 | 139129024 | `e4ad1ee63811c8cbfe4a4f54d58412bd26d5ffbebd555864804df0e24f8e339c` | CRC + dimensions/alpha et SHA des 61 membres. |
| `YAUTJA_NECA_03_AVP_9_PNG.zip` | 9 | 21364171 | `0566b6dc592fc916f7e182b9750c9d5bb766157a6215842aeb19b67293ef97fb` | CRC + correspondance au manifeste historique + SHA de chaque membre. |
| `YAUTJA_NECA_04_KENNER_11_PNG.zip` | 11 | 24627580 | `188c9559696cd295061bbd32edc4bea1bbaa8c76701ec964e523f3815e199195` | CRC + correspondance au manifeste historique + SHA de chaque membre. |

Les vingt images des archives AVP et Kenner sont toutes identiques à un objet Git déjà présent sous `public/game/sprites/v44/user-hunters/`. Les vingt ont aussi une variante active dans le catalogue et se résolvent par le module runtime. Les versions corrigées de Scar, Youngblood et Hive Wars figurent dans ces archives. Le quatrième correctif, Dek, a été relu directement depuis Git et contrôlé par son SHA-256.

## Limites de la preuve

Les archives décrivent elles-mêmes des adaptations 2D et n’attestent pas une fidélité artistique absolue 1:1. L’égalité SHA/Git démontre la conservation exacte des octets. La lecture du catalogue et du résolveur démontre le raccord de l’illustration à sa variante. Elle ne démontre ni l’existence de toutes les animations, ni une campagne propre à chaque personnage, ni une nouvelle validation artistique humaine. Aucun parcours navigateur du jeu complet n’a été exécuté pour cet audit documentaire.

## Preuves et fichiers sources

- [Catalogue des variantes et exclusions V44](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/c40bdb3f29091e286aed4bd9f493af529ef93307/app/game/data/pitUserHuntersV44.json)
- [Résolveur runtime THE PIT](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/c40bdb3f29091e286aed4bd9f493af529ef93307/app/game/systems/pitUserRoster.ts)
- [Reçu du sous-dossier de récupération de novembre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/c40bdb3f29091e286aed4bd9f493af529ef93307/art-source/project-recovery-20261117/neca-combat-conversation/INVENTAIRE.json)
- [Manifeste des archives restaurées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/c40bdb3f29091e286aed4bd9f493af529ef93307/archives/chatgpt/sources-originales/YAUTJA_NECA_LIVRAISON_MANIFESTE.json)
- Rapport machine `neca-original61-reconciliation.json` : les 61 correspondances, octets, SHA-256, Git blob, exclusions et contrôles du résolveur.
- Rapport complémentaire `neca-two-archive-reconciliation.json` : les 20 membres AVP/Kenner, versions corrigées et correspondances exactes avec Git.

## Correspondances des 61 fiches

| Fiche native | Variante active du jeu | Sélection courante |
| --- | --- | --- |
| `assassin_armored` | `assassin-armored-sans-casque-2ac69a3fed` | Octets historiques identiques |
| `assassin_unarmored` | `assassin-unarmored-sans-casque-f0adbb6d27` | Octets historiques identiques |
| `berserker` | `berserker-avec-casque-ba1f7a7b1e` | Octets historiques identiques |
| `city_hunter` | `city-hunter-avec-casque-12136078fe` | Octets historiques identiques |
| `classic_2010` | `classic-2010-avec-casque-85d431ce69` | Octets historiques identiques |
| `dek_training_armor` | `dek-training-armor-avec-casque-fb324d3ef0` | Révision documentée |
| `emissary_1` | `emissary-1-sans-casque-44ef420485` | Octets historiques identiques |
| `emissary_2` | `emissary-2-sans-casque-c181be48da` | Octets historiques identiques |
| `falconer` | `falconer-avec-casque-f5618ed362` | Octets historiques identiques |
| `feral` | `feral-avec-casque-b99fbf82fe` | Octets historiques identiques |
| `fugitive` | `fugitive-avec-casque-921c7d5c54` | Octets historiques identiques |
| `jungle_hunter` | `jungle-hunter-avec-casque-53f4eb349a` | Octets historiques identiques |
| `kwei` | `kwei-avec-casque-15bf6cfd2f` | Octets historiques identiques |
| `tracker` | `tracker-avec-casque-eec1933f8f` | Octets historiques identiques |
| `armored_lost` | `armored-lost-avec-casque-aeab570085` | Octets historiques identiques |
| `boar` | `boar-avec-casque-f9f9f1c467` | Octets historiques identiques |
| `classic_lost` | `classic-lost-sans-casque-8d719978d7` | Octets historiques identiques |
| `elder_greyback` | `elder-greyback-sans-casque-7955bb66ac` | Octets historiques identiques |
| `guardian` | `guardian-avec-casque-7d1ef347a9` | Octets historiques identiques |
| `scout` | `scout-avec-casque-359d1fe6e5` | Octets historiques identiques |
| `shaman` | `shaman-avec-casque-db421d1f77` | Octets historiques identiques |
| `snake` | `snake-avec-casque-5ec6f6c795` | Octets historiques identiques |
| `stalker` | `stalker-avec-casque-27c7641323` | Octets historiques identiques |
| `warrior` | `warrior-avec-casque-47aa6ab427` | Octets historiques identiques |
| `ancient_warrior` | `ancient-warrior-avec-casque-0f1a3e26c0` | Octets historiques identiques |
| `celtic` | `celtic-avec-casque-0764ed4b53` | Octets historiques identiques |
| `chopper` | `chopper-avec-casque-148c44c153` | Octets historiques identiques |
| `elder_avp` | `elder-avp-avec-casque-342033dd00` | Octets historiques identiques |
| `scar` | `scar-avec-casque-6a0a69930d` | Révision documentée |
| `serpent_hunter` | `serpent-hunter-avec-casque-50efbc5192` | Octets historiques identiques |
| `temple_guard` | `temple-guard-avec-casque-ea543fea56` | Octets historiques identiques |
| `wolf` | `wolf-avec-casque-4261aca172` | Octets historiques identiques |
| `youngblood` | `youngblood-avec-casque-80be32047e` | Révision documentée |
| `clan_leader` | `clan-leader-avec-casque-178dde36c0` | Octets historiques identiques |
| `cracked_tusk` | `cracked-tusk-avec-casque-5c57dedef4` | Octets historiques identiques |
| `ghost` | `ghost-avec-casque-7c76e3c426` | Octets historiques identiques |
| `hive_wars` | `hive-wars-avec-casque-85a003e573` | Révision documentée |
| `lasershot` | `lasershot-sans-casque-f48fe92f58` | Octets historiques identiques |
| `lava_planet` | `lava-planet-avec-casque-433e2660c5` | Octets historiques identiques |
| `nightstorm` | `nightstorm-avec-casque-cbfc02f4a2` | Octets historiques identiques |
| `renegade` | `renegade-avec-casque-00fe8e1935` | Octets historiques identiques |
| `scavage` | `scavage-sans-casque-0882851a4d` | Octets historiques identiques |
| `spiked_tail` | `spiked-tail-avec-casque-824cdfaf46` | Octets historiques identiques |
| `stalker_kenner` | `stalker-kenner-avec-casque-a3689ab176` | Octets historiques identiques |
| `ahab` | `ahab-avec-casque-0c8ceb1c95` | Octets historiques identiques |
| `albino` | `albino-sans-casque-f14f2f2ad6` | Octets historiques identiques |
| `alpha` | `alpha-sans-casque-fe4ff2a15a` | Octets historiques identiques |
| `arcade_hunter` | `arcade-hunter-avec-casque-7f4f60ae4a` | Octets historiques identiques |
| `arcade_mad` | `arcade-mad-sans-casque-e260fa0d71` | Octets historiques identiques |
| `arcade_warrior` | `arcade-warrior-avec-casque-b003f01a0f` | Octets historiques identiques |
| `bad_blood` | `bad-blood-avec-casque-06fe1d9e8e` | Octets historiques identiques |
| `big_red` | `big-red-avec-casque-45c8f7f300` | Octets historiques identiques |
| `broken_tusk` | `broken-tusk-avec-casque-e9e621098c` | Octets historiques identiques |
| `enforcer` | `enforcer-avec-casque-ca164d8925` | Octets historiques identiques |
| `golden_angel` | `golden-angel-avec-casque-2ddd3e2aeb` | Octets historiques identiques |
| `hornhead` | `hornhead-avec-casque-02c6c272c0` | Octets historiques identiques |
| `samurai` | `samurai-avec-casque-d75f93b15e` | Octets historiques identiques |
| `scarface` | `scarface-avec-casque-bca00052d4` | Octets historiques identiques |
| `stone_heart` | `stone-heart-sans-casque-8311f9970f` | Octets historiques identiques |
| `viper` | `viper-avec-casque-80daab7cc8` | Octets historiques identiques |
| `wasp` | `wasp-avec-casque-7c078f8e5a` | Octets historiques identiques |
