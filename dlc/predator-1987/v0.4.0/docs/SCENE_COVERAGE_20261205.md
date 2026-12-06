# Predator (1987) — couverture effective des scènes

**Instantané : 2026-12-05T09:02:43+01:00 — Europe/Paris.**

Le dossier contient **55 fichiers PNG**, dont **55** présents dans le manifeste, activés et conformes à leurs hashes/dimensions. Les sélecteurs du code demandent **55 IDs PNG disponibles** dans les chapitres jouables. Cela mesure les fichiers et leurs raccords au code, pas une fidélité 1:1 ni des animations.

L’audit du film répartit **246 candidats** dans **26 séquences**. Les candidats sont des concepts, des détails, des poses et des effets. Ils ne sont ni 246 fichiers absents ni 246 ressources réalisées. **Aucune séquence d’animation et aucune conformité 1:1 n’est certifiée par cet audit.**

## Vérification effectuée

30 chapitres inspectés : 2 d’arrivée, 16 humains et 12 Predator ; 96 états d’étape évalués. Les 38 panoramas du carnet restent des vues sans progression de mission.

Les fonctions `sceneArtPlan` et `characterArtId` sont exécutées depuis le module réel. Les demandes sont croisées avec `art-manifest.json`, les PNG sur disque et les conditions du moteur. Les acteurs peuvent être hors caméra ou déjà neutralisés ; ce rapport ne prétend pas avoir chargé toutes les images dans un navigateur.

| Source du raccord | SHA-256 de cet instantané |
|---|---|
| `src/art-runtime.mjs` | `e8d48e3da7b2bb9ffe9e5cde1d7051e3d4490a30dcd32530f542294a1edac557` |
| `src/art-manifest.json` | `b1b50ec7aa4b1b154186afcf0579040e5a4165f5452afd2db89144b6dcfe6f1b` |
| `src/game-data.json` | `7c3baf0100474dcb6aee9a14df5b5f9fac4cea3aadbfa256d5e24892757a3a07` |
| `src/browser-engine.js` | `0486df9e52756b4df24c32c673697be178840d9d92e308dbf74324c35bfae85d` |

**IDs demandés mais indisponibles ou bloqués :** —.

**PNG présents sans entrée manifeste :** —.

**Écarts de hash :** —. **Écarts de dimensions :** —.

**PNG non sélectionnés dans un chapitre jouable :** —.

Le chapitre `P01` commence dans la jungle. Son contexte d’arrivée du Hunter ne réalise pas le prologue orbital du film.

## Demande prioritaire : fichiers et raccords

Les 19 fiches prioritaires recoupent les candidats de séquences ; elles ne s’additionnent pas au total de 246. Le palmier isolé figure explicitement ici, ainsi que les deux silhouettes civiles réellement fournies.

| Demande / fiche | PNG disponibles | Chapitres | Limite de référence |
|---|---|---|---|
| Huey / Bell 212 Twin Huey | `huey-bell212` | `A01`, `H01`, `H16` | Type Bell 212 confirmé par le constructeur Bell. Le moteur, les vitrages, la queue et les dimensions doivent suivre les captures ; ne pas substituer UH-1H, Black Hawk ou Bell 412. |
| Bell 206 JetRanger du héliport | `bell206-jetranger` | `A02`, `H01` | Type confirmé par Bell ; les références 007 et 018 montrent son avant/profil. Cet appareil n'est pas le transport principal. |
| Plage et baie d'arrivée | `beach-coast` | `A01`, `A02`, `H01` | Environnement composé de plusieurs plans. Les dimensions complètes de la plage et la géographie hors champ ne sont pas attestées par ces captures. |
| Héliport — pads, marches, balises | `heliport-ground` | `A02`, `H01` | Aucun grand H blanc observé sur les références retenues. Pas de plateforme circulaire moderne inventée. |
| Camion bâché de la base | `canvas-truck` | `A02`, `H01` | RÉFÉRENCE PARTIELLE : cabine hors cadre à gauche. Aucun fabricant, millésime ni immatriculation confirmé. Vue frontale et arrière à compléter avant validation 1:1. |
| Jeep ouverte olive de la base | `military-jeep` | `A01`, `A02`, `H01` | IMCDb classe la principale comme CJ-5 mais année contestée (1972 dans titre, 1976/77+ dans commentaires). Conserver détails de la capture. L'immatriculation ressemble à WT-2628 mais ne pas déclarer lecture certaine sans plan plus net. |
| Poste de Phillips / intérieur du briefing | `palapa-command-post`, `briefing-interior-background` | `A02`, `H01` | « Hut philipine » peut désigner la hutte de Phillips. Nom neutre : poste de Phillips / palapa. Ne pas attribuer une architecture philippine à cette scène. |
| Abri palapa du littoral | `palapa-command-post` | `A02`, `H01` | Abri distinct du poste intérieur. Face arrière et toit complet partiellement hors champ. |
| Palmes, fougères et végétation côtière/jungle | `palm-tree` | `A01`, `A02`, `H01` | Identification botanique exacte et silhouette complète d'un palmier isolé non confirmées par ces seuls plans. Éviter un cocotier générique de plage comme unique végétation. |
| Civils adultes du littoral | `civilian-adult` | `A02` | L'homme qui marche en uniforme vert est un soldat ; ne pas le fusionner aux civils. |
| Jeunes civils du littoral | `civilian-young` | `A02` | Figurants sans armes, comportement d'observation. Ne pas les transformer en ennemis, cibles d'honneur ou combattants. |
| Dutch en tenue d'arrivée | `dutch-civilian` | `A01`, `A02`, `H01` | La tenue civile est séparée des fatigues combat, débardeur et variante boue. |
| Billy en tenue d'arrivée | `billy-civilian` | `A01`, `A02` | Bas du corps insuffisamment visible ici : conserver statut partiel sur pantalon/chaussures. |
| Blain en tenue d'arrivée | `blain-civilian` | `A01`, `A02` | Graphisme exact du T-shirt partiellement couvert par bras ; ne pas inventer slogan. |
| Mac en tenue d'arrivée | `mac-civilian` | `A01`, `A02` | Référence individuelle complémentaire inspectée : mac-in-suit.webp. La silhouette sombre de 011 pouvait faussement évoquer un chapeau. |
| Poncho en tenue d'arrivée | `poncho-civilian` | `A01`, `A02` | Référence individuelle complémentaire inspectée : poncho-arrives-in-civilian-clothes.webp. Chaussures et face arrière non vues. |
| Hawkins en tenue d'arrivée | `hawkins-civilian` | `A01`, `A02` | Référence individuelle complémentaire inspectée : hawkins-early-life.webp. Chaussures et face arrière non vues. |
| Dillon au briefing | `dillon-civilian` | `H01` | Dillon se trouve déjà dans le poste et ne fait pas partie des six commandos débarquant du Huey. |
| Général Phillips | `phillips` | `H01`, `H16` | Référence de face/torse nette ; équipement et chaussures à contrôler sur plans larges. |

## Comment lire les alias

| Relation | Nombre de candidats | Interprétation |
|---|---:|---|
| PNG fixe du concept | 39 | PNG indépendant du même concept ; il reste fixe et à valider. |
| Composant intégré | 26 | Composant peint dans un PNG plus large ; ressource autonome non réalisée. |
| Substitut partiel | 76 | Tenue, silhouette ou décor apparenté ; état ou objet exact demandé encore manquant. |
| Procédural partiel | 12 | Approximation Canvas ou logique partielle ; pas de VFX/sprite spécifique fidèle. |
| À produire/raccorder | 93 | Aucun PNG dédié ni alias suffisant constaté dans le lot. |

Ces catégories décrivent une relation, pas un taux de complétion. Les variantes de costume ne remplacent pas une pose de blessure ; un toit dans une hutte ne devient pas un prop séparé ; le même contrepoids sous plusieurs alias ne devient pas plusieurs PNG.

## Les 26 séquences : raccords réels et travail restant

Les étapes sont indexées à partir de zéro dans le JSON. Les IDs de PNG ci-dessous sont présents, activés et sélectionnés dans au moins une étape associée. La présence d’un personnage dans une étape ne signifie pas que tous ses états filmés sont dessinés.

| Séquence du film | Chapitres / revue seule | PNG réellement sélectionnés | État et manques principaux |
|---|---|---|---|
| 01. Prologue orbital | — | — | **absent** — Aucun chapitre orbital ni décor spatial. P01 commence dans la jungle. |
| 02. Approche de la baie et atterrissage | `A01`, `A02` | `beach-coast`, `bell206-jetranger`, `billy-civilian`, `blain-civilian`, `canvas-truck`, `civilian-adult`, `civilian-young`, `dutch-civilian`, `hawkins-civilian`, `heliport-ground`, `huey-bell212`, `mac-civilian`, `military-jeep`, `palapa-command-post`, `palm-tree`, `poncho-civilian` | **partial** — Arrivée extérieure jouable ; atterrissage, rotation du rotor, poussière et géographie aérienne ne sont pas animés. |
| 03. Civils et abri côtier | `A02` | `beach-coast`, `bell206-jetranger`, `billy-civilian`, `blain-civilian`, `canvas-truck`, `civilian-adult`, `civilian-young`, `dutch-civilian`, `hawkins-civilian`, `heliport-ground`, `mac-civilian`, `military-jeep`, `palapa-command-post`, `palm-tree`, `poncho-civilian` | **partial** — Un adulte et un jeune dans le poste côtier ; autres figurants, pose assise et abri côtier exact restent à produire. |
| 04. Équipe civile et transfert en jeep | `A01`, `A02` | `beach-coast`, `bell206-jetranger`, `billy-civilian`, `blain-civilian`, `canvas-truck`, `civilian-adult`, `civilian-young`, `dutch-civilian`, `hawkins-civilian`, `heliport-ground`, `huey-bell212`, `mac-civilian`, `military-jeep`, `palapa-command-post`, `palm-tree`, `poncho-civilian` | **partial** — Six costumes civils sélectionnés ; personnages debout translatés, pas de cycle de descente, marche ou conduite. |
| 05. Poste de Phillips et briefing | `H01` | `briefing-interior-background`, `command-desk`, `dillon-civilian`, `dutch-civilian`, `phillips` | **partial** — Étape de briefing intérieure ; mobilier/composants partiels et scène de poignée de main non animée. |
| 06. Vol nocturne et insertion | `H01`; revue : `L02` | `beach-coast`, `bell206-jetranger`, `canvas-truck`, `dillon-civilian`, `dutch-civilian`, `heliport-ground`, `huey-bell212`, `military-jeep`, `palapa-command-post`, `palm-tree` | **condensed** — H01 montre le départ à pied vers le Huey. L02 est une revue de décor ; vol en cabine et insertion sur corde ne sont pas un chapitre traversé. |
| 07. Épave suspendue dans la canopée | `H02` | `billy-combat`, `blain-combat`, `crashed-helicopter`, `dillon-combat`, `dutch-combat`, `hawkins-combat`, `jungle-background`, `mac-combat`, `poncho-combat` | **partial** — Épave dédiée et équipe de combat. Placement dans la canopée, fouille et poses d’inspection restent à valider. |
| 08. Découverte de l'équipe précédente | `H03` | `billy-combat`, `blain-combat`, `dillon-combat`, `dutch-combat`, `hawkins-combat`, `jungle-background`, `mac-combat`, `poncho-combat` | **partial** — Événement présent comme objectif ; corps suspendus, plaques et inspection n’ont pas de ressources spécifiques. |
| 09. Observation du camp de guérilla | `H04`; revue : `L08` | `billy-combat`, `blain-combat`, `dillon-combat`, `dutch-combat`, `hawkins-combat`, `jungle-background`, `mac-combat`, `poncho-combat` | **partial** — Reconnaissance sur fond jungle de crête. Les huttes sont sélectionnées dans le camp, pas dans la vue de crête H04. |
| 10. Assaut du camp | `H05`, `P02`; revue : `L09`, `L11` | `billy-hunt`, `blain-combat`, `dillon-combat`, `dutch-combat`, `guerrilla-hut`, `guerrilla-pickup`, `guerrilla-rifle`, `hawkins-combat`, `jungle-background`, `jungle-hunter`, `mac-combat`, `poncho-combat` | **partial** — Camp, pickup, équipe et guérilleros ; intérieur, otages, fortifications et états de destruction manquent. |
| 11. Dillon, documents et capture d'Anna | `H06`, `P02` | `anna-captured`, `billy-hunt`, `blain-combat`, `blain-hunt`, `dillon-combat`, `dutch-combat`, `dutch-hunt`, `guerrilla-hut`, `guerrilla-pickup`, `guerrilla-rifle`, `hawkins-combat`, `jungle-background`, `jungle-hunter`, `mac-combat`, `poncho-combat` | **condensed** — Confrontation et Anna reliées à la sortie du camp ; camp brûlé, documents et comportements thermiques restent partiels. |
| 12. Marche et progression vers l'extraction | `H06`, `H07`; revue : `L04`, `L13` | `anna-captured`, `billy-hunt`, `blain-hunt`, `dillon-combat`, `dutch-hunt`, `hawkins-combat`, `jungle-background`, `mac-combat`, `poncho-combat` | **condensed** — Progression en jungle et personnages ; rivière initiale en revue seulement, sans pose de marche ni relief spécifique continu. |
| 13. Fuite d'Anna et embuscade Hawkins | `H07`, `P03` | `anna-captured`, `billy-hunt`, `blain-hunt`, `dillon-combat`, `dutch-hunt`, `hawkins-combat`, `jungle-background`, `jungle-hunter`, `mac-combat`, `poncho-combat` | **partial** — Objectifs poursuite/attaque et Anna/Hawkins raccordés ; course, chute, enlèvement et réfraction du Hunter restent à réaliser. |
| 14. Attaque de Blain et tir de suppression | `H08`, `P04`, `P05`; revue : `L15` | `anna-captured`, `billy-hunt`, `blain-hunt`, `dillon-combat`, `dutch-hunt`, `jungle-background`, `jungle-hunter`, `mac-combat`, `mac-hunt`, `poncho-combat` | **partial** — Blain et tir de suppression présents en logique ; Mac avec M134, corps, végétation pulvérisée et états de tir manquent. |
| 15. Soins du Jungle Hunter | —; revue : `L19` | — | **absent** — Aucune séquence de soins dédiée. Le secteur de piste en revue ne contient ni kit médical ni pose de soins. |
| 16. Bivouac et défense nocturne | `H09`; revue : `L17` | `anna`, `billy-hunt`, `dillon-combat`, `dutch-hunt`, `mac-hunt`, `night-jungle-background`, `poncho-hunt` | **condensed** — Repos nocturne condensé dans H09 ; sanglier, garde, périmètre et prélèvement du corps restent sans ressources spécifiques. |
| 17. Construction du piège | `H09` | `anna`, `billy-hunt`, `dillon-combat`, `dutch-hunt`, `jungle-background`, `mac-hunt`, `poncho-hunt`, `trap-net` | **partial** — Fabrication au jour et filet partiel ; outils, nœuds animés, déclencheur et mécanisme du piège collectif manquent. |
| 18. Déclenchement et évasion | `H09`, `P06` | `anna`, `billy-hunt`, `dillon-combat`, `dutch-hunt`, `jungle-background`, `jungle-hunter`, `mac-hunt`, `poncho-hunt`, `trap-net` | **partial** — Déclenchement diurne et objectif d’évasion ; filet occupé/déchiré, tronc du premier piège et Poncho blessé ne sont pas réalisés. |
| 19. Poursuite de Mac et Dillon | `H10`, `P07`; revue : `L21`, `L22` | `anna`, `billy-hunt`, `dillon-hunt`, `dutch-hunt-late`, `jungle-background`, `jungle-hunter`, `mac-hunt`, `poncho-hunt` | **partial** — Poursuite et succession plasma/mêlée en logique ; accroupissement, bras blessé, laser à trois points et couverts précis restent partiels. |
| 20. Tronc au-dessus du ravin et dernier combat Billy | `H11`, `P08`, `H12`, `P09`; revue : `L24` | `anna`, `billy-challenge`, `billy-hunt`, `dutch-hunt-late`, `jungle-background`, `jungle-hunter`, `log-bridge`, `poncho-hunt` | **partial** — Tronc de ravin et Billy défi, puis attaque de Poncho ; transport de Poncho, arme déposée et géographie profonde du ravin manquent. |
| 21. Chute, eau et camouflage défaillant | `H13`, `P10`; revue : `L27` | `dutch-mud-vest`, `dutch-river`, `jungle-hunter`, `mud-bank`, `river-background`, `waterfall-background` | **partial** — Cascade, rive, boue et tenue mouillée/gilet sélectionnés ; chute, nage, éclaboussures et panne électrique du camouflage restent à faire. |
| 22. Préparation des pièges de Dutch | `H14`, `P11`; revue : `L29`, `L30` | `counterweight-log`, `dutch-mud`, `jungle-background`, `jungle-hunter`, `mud-bank`, `night-jungle-background` | **partial** — Dutch boueux et contrepoids final, ainsi que l’objectif de trophée du Hunter ; arc, lance, flèches, feu, outils, crâne et poses de fabrication non produits. |
| 23. Chasse nocturne finale | `H15`, `P12`; revue : `L31`, `L32` | `counterweight-log`, `dutch-extraction`, `dutch-mud`, `jungle-hunter`, `night-jungle-background` | **partial** — Fond nocturne et adversaires ; actions avec armes improvisées, abris locaux et effets de feu/plasma restent partiels. |
| 24. Démasquage et corps-à-corps | `H15`, `P12`; revue : `L34` | `counterweight-log`, `dutch-extraction`, `jungle-hunter`, `jungle-hunter-unmasked`, `night-jungle-background` | **partial** — État démasqué et contrepoids ; retrait du masque/tubes, mêlée animée et blessures détaillées restent à produire. |
| 25. Compte à rebours et explosion | `H15`, `P12`; revue : `L35` | `counterweight-log`, `dutch-extraction`, `jungle-hunter-unmasked`, `night-jungle-background` | **partial** — Fuite/autodestruction comme étapes ; bracelet ouvert, glyphes, flash nucléaire, onde et champignon ne sont pas des PNG réalisés. |
| 26. Extraction finale | `H16` | `anna`, `dutch-extraction`, `huey-bell212`, `jungle-background`, `phillips` | **partial** — Huey extérieur, Dutch/Anna/Phillips ; cabine diurne, pilote, Dutch assis et envol restent à produire. |

## Inventaire des PNG et sélection par chapitre

Tous les détails, limites et SHA-256 complets sont dans le JSON compagnon. « prêt » signifie présent + manifeste activé + hash/dimensions conformes ; il ne certifie ni chargement navigateur ni validation artistique.

| PNG | Pixels | Statut fichier/manifeste | Chapitres qui le sélectionnent | SHA-256 |
|---|---|---|---|---|
| `anna` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H09`, `H10`, `H11`, `H12`, `H16`, `P06`, `P09` | `f7f81df946c039e26d4a54fbd8b7d46197f2ea4276757dc3754118ad37154f33` |
| `anna-captured` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H06`, `H07`, `H08`, `P03`, `P05` | `f835d25ab6f17657a030dc56bc1cf2515a7e17614d0e8d70d8c043719b1172bc` |
| `beach-coast` | 1672 × 941 RGB | prêt, pose/plan fixe | `A01`, `A02`, `H01` | `2c1632af65fd5debfb9a3472be5541fb2f8ccf3d92447c347108133b8dc88320` |
| `bell206-jetranger` | 2172 × 724 RGBA | prêt, pose/plan fixe | `A02`, `H01` | `1643296820dcca628ec741af41372d41f310221ea8c816d0be4e826f1c02ed10` |
| `billy-challenge` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H11`, `P08` | `d30fffc4c6ae6ff6682438acb9293d0dc0e80fb57444bb71870ffb21230cc444` |
| `billy-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02` | `feca5584f44d7ce1942b0db27fa3cdecce7564437c89ad9b2838acc45513db48` |
| `billy-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04` | `fa68021d89cc7f8093602d50e793f684fd53c17fc2da729e84e270c932c83ee8` |
| `billy-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H05`, `H06`, `H07`, `H08`, `H09`, `H10`, `H11`, `P02` | `fe283a36303ef3898b7eaf77f03e1a7bdcc738a03e4a3db947f743ba76357cf5` |
| `blain-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02` | `527e71b98a9b6457c937c36f31c8f69782df3b258a84d5cc748f891ec77700dc` |
| `blain-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `P02` | `49ab1e61dc6a29c6f0243dd79572b30bed72914f28b5b11f0aa985b3e8d27dda` |
| `blain-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H06`, `H07`, `H08`, `P04` | `e494341cb02936feb0a0273c57a1cd9e64805eccb068c2a9e8ea50ef2ca705d7` |
| `briefing-interior-background` | 1672 × 941 RGB | prêt, pose/plan fixe | `H01` | `5c9313ab14863f9fe2228ae29bd0a50105264a08e66d8f8a2ac28fcae4f6982e` |
| `canvas-truck` | 1774 × 887 RGBA | prêt, pose/plan fixe | `A02`, `H01` | `61fa53ac072b4459cbd32a2a03cf39d13fb73c1d95d4eabf7b91f1ab48e66ab8` |
| `civilian-adult` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A02` | `0edef743b5fc6e4557f4f83daee54c477604b46cede37d40d7301c6e2cad497c` |
| `civilian-young` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A02` | `b252e213433981cfba85621a68da84415cc51a1a27c5fb1ade84dcb9611974f6` |
| `command-desk` | 1536 × 1024 RGBA | prêt, pose/plan fixe | `H01` | `d453e56d9aa043be9cf30cd15a856b036cf6fce8835c4b300fba756c396f45d0` |
| `counterweight-log` | 724 × 2172 RGBA | prêt, pose/plan fixe | `H14`, `H15`, `P12` | `c96a7ac7c32942816d6330fd7accdd58baf8729b5595b6212e2e0debaa519d66` |
| `crashed-helicopter` | 1660 × 948 RGBA | prêt, pose/plan fixe | `H02` | `4bca724c7b634189c536f9bea8da640ead83ebdd456b25a58806d17d16571651` |
| `dillon-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H01` | `dde65e0cc4f1f4af2074516353a05138fb81b8abe1bf4e4590ec272f8bbae8b5` |
| `dillon-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `H06`, `H07`, `H08`, `H09`, `P02` | `f93eab88f3c56ff5408ed1928e2f91988e67b46dcf85b2a4fc1ee71e8b261101` |
| `dillon-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `P07` | `203d8c0ba70cb140ce970498431706f6a2931193521b3d6ab35478569db288e3` |
| `dutch-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02`, `H01` | `f50251dfc346af1bac9e6291518b41656e947634a9d5da33b9c6201c7a0aaa45` |
| `dutch-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `P02` | `886b9b07bf452d4f939a5cc5d21137fadae1867a18d45c7e2fe84237bb707d8a` |
| `dutch-extraction` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H15`, `H16`, `P12` | `5f6a81b780e117f2221cb1b72581a2dc437dfff0978e6a0906f69110ce8d360f` |
| `dutch-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H06`, `H07`, `H08`, `H09`, `P05`, `P06` | `2ef9656166446d6901c6df77bf8ec6e24aca578109fb9bf0cde6171805497a08` |
| `dutch-hunt-late` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H10`, `H11`, `H12`, `P09` | `c66d32075cc2872b6e555bb884ab6441661e2a13cebe6a35aa350876a4e0f235` |
| `dutch-mud` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H14`, `H15`, `P12` | `54390a705038c58cb8582b45982bbe2e05a64070d1c1e76b92d6235f5a345465` |
| `dutch-mud-vest` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H13`, `P10` | `75a0af0908a156953e8984acc65b7945b38cd11e24dac44842b14a5952af7e48` |
| `dutch-river` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H13` | `1775879c56c2468a82c06faf76be3915a99b9bb432df6517941c0dadc6617367` |
| `guerrilla-hut` | 1774 × 887 RGBA | prêt, pose/plan fixe | `H05`, `P02` | `63a32174e5505843d9dac1750fe1af132b7d4f50202333656df5f187900b7449` |
| `guerrilla-pickup` | 1774 × 887 RGBA | prêt, pose/plan fixe | `H05`, `P02` | `5d337aaf0c631f68222bb1ea2f9cc4e0c3291d39fac99fabb87c06066dfbbe76` |
| `guerrilla-rifle` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H05`, `P02` | `84c61c905edf36c5fd81d2c9f953a77e357c724e5c638df8fcaea11bb5eab62c` |
| `hawkins-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02` | `516f41077bac92a7e7d9b1e774ea5d5d19551ba508eef5f46231559c9a2fecfe` |
| `hawkins-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `H06`, `H07`, `P02`, `P03` | `5691a12daa3a6508cee7bf064636b1da1b9bf33ca6c613f010a35cf0eeeeff4a` |
| `heliport-ground` | 2172 × 724 RGBA | prêt, pose/plan fixe | `A02`, `H01` | `33401639ca0697b6907b9cae6d378f46636d4dfd8a5f685c065eb58966e50cc6` |
| `huey-bell212` | 1774 × 887 RGBA | prêt, pose/plan fixe | `A01`, `H01`, `H16` | `77141f8cf90690b247525b5e51484f36fce9e9694ed662c0fbe91eade6b560ac` |
| `jungle-background` | 1672 × 941 RGB | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `H06`, `H07`, `H08`, `H09`, `H10`, `H11`, `H12`, `H16`, `P01`, `P02`, `P03`, `P04`, `P05`, `P06`, `P07`, `P08`, `P09`, `P11` | `96a90cfdaac5b1d1775aeff81ccc7c6b30d4e3d1b5e08b2e28df4d667a07e57e` |
| `jungle-hunter` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H15`, `P01`, `P02`, `P03`, `P04`, `P05`, `P06`, `P07`, `P08`, `P09`, `P10`, `P11`, `P12` | `12d339692c1d34e72035f1b733979a570b6475e799c7d610bdf566b00abbfdc3` |
| `jungle-hunter-unmasked` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H15`, `P12` | `f69c14d12d13154b4eeaf92bb69a73f8c0b80210d962fe83511e139c2702e32e` |
| `log-bridge` | 2172 × 724 RGBA | prêt, pose/plan fixe | `H11`, `P08` | `0beb18b73a81b2c6297f92b8f53e26d2a55b675cb273b093a14fe6374759340e` |
| `mac-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02` | `349acdacc17fe4841af317374acd48c670053c261c7637fd3d507a65b0b00dec` |
| `mac-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `H06`, `H07`, `H08`, `P02` | `d4d7b5c3facd78651d3544f4e74364637e9037b9242140e144c0499d58548b6f` |
| `mac-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H08`, `H09`, `P05`, `P07` | `5aa30fe9e153427aaf2d1aeaf596c8f6fe6146abfb8ed032539688e9f7320bb9` |
| `military-jeep` | 1536 × 1024 RGBA | prêt, pose/plan fixe | `A01`, `A02`, `H01` | `61a58b819e13549e9a94776d849654dd020574ee70f28505e69c1e42ac4836a0` |
| `mud-bank` | 2072 × 759 RGBA | prêt, pose/plan fixe | `H13`, `H14`, `P10` | `7e4176e095c622f550fd36c6c543c89a61de3690c690153aa24c70cd9b0b4586` |
| `night-jungle-background` | 1672 × 941 RGB | prêt, pose/plan fixe | `H09`, `H14`, `H15`, `P12` | `35b4e0340de7f300e3fc5dfd7fd9e8942511ce2bff9b1a7f4f32635c5731e90b` |
| `palapa-command-post` | 1774 × 887 RGBA | prêt, pose/plan fixe | `A02`, `H01` | `c4874cf4b407db5f6c85fbea8e376201b563164339dee3383139f8cb56bc9a9d` |
| `palm-tree` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02`, `H01` | `c1fe3a490db5ecaf1310197745dc69d5025723c354ff1171e177c799346f6ff4` |
| `phillips` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H01`, `H16` | `0d4c1bc888c81a4d2b6d005ff8b385c6b0cd79019a989489f879033e6555aba7` |
| `poncho-civilian` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `A01`, `A02` | `2dc7502cd7c67d853b0b18412f78a3425d395f733de3cc8e26d4056ecc37df89` |
| `poncho-combat` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H02`, `H03`, `H04`, `H05`, `H06`, `H07`, `H08`, `P02` | `bd115881f7fcda81137b257a63a80cf7cae93360ff8a43ffff84a88d4f488024` |
| `poncho-hunt` | 1024 × 1536 RGBA | prêt, pose/plan fixe | `H09`, `H10`, `H11`, `H12`, `P09` | `0d4050549dbf1cac5b804f61342f2454e856f938f96f38b9bc0e32a0eb325a95` |
| `river-background` | 1672 × 941 RGB | prêt, pose/plan fixe | `H13`, `P10` | `975da4103ac31a1f395bad25e07b879f4336db7165c0829f14c3139c79cd514d` |
| `trap-net` | 1839 × 855 RGBA | prêt, pose/plan fixe | `H09`, `P06` | `b968c317307a39a78d2971296fa11044b500408add8dc80d993ab5215b7b4a50` |
| `waterfall-background` | 1672 × 941 RGB | prêt, pose/plan fixe | `H13` | `afe40f471dc986b4b40ae64b5b52fe9de06504df2905397e6b175fd1ef9ad6ad` |

## Alias des 246 concepts et états

Le détail des étapes qui emploient chaque alias est conservé dans `candidateAliases` du JSON. « ailleurs » signifie que le fichier est présent mais n’est pas demandé dans la séquence associée. Chaque ligne conserve son travail restant ; aucune ne certifie une animation terminée.

| Candidat de l’audit | Alias PNG disponibles | Relation / raccord | Travail restant |
|---|---|---|---|
| `ammo_boxes` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `anna_captive` | `anna-captured` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `anna_escape` | `anna` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `anna_fall` | `anna-captured` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `anna_flee` | `anna-captured` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `anna_observe` | `anna` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `anna_running` | `anna-captured` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `anna_survivor` | `anna` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `arrow_explosion` | — | Procédural partiel | Cercle orange générique de blast ; le code ne fournit pas un effet distinct fidèle à chaque explosion. |
| `bamboo_arch` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `bamboo_cluster` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `barques_cotieres` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `beach` | `beach-coast` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `bell_206_jetranger` | `bell206-jetranger` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `bell_212_huey` | `huey-bell212` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `billy_bare_chest` | `billy-challenge` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Le film ne montre pas le combat complet de Billy ; aucune chorégraphie inventée ne devient canonique. |
| `billy_civil` | `billy-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `billy_combat` | `billy-combat` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `billy_dropped_rifle` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `billy_machete` | `billy-challenge` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Pas de mouvement autonome de lame ni de chorégraphie complète montrée à l’écran. |
| `billy_tracking` | `billy-combat`, `billy-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `blain_body_covered` | `blain-combat`, `blain-hunt` | Substitut partiel · ailleurs | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Mort et corps couvert ne sont pas des variantes produites. |
| `blain_civil` | `blain-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `blain_combat` | `blain-combat` | PNG fixe du concept · ailleurs | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `blain_down` | `blain-combat`, `blain-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Mort et corps couvert ne sont pas des variantes produites. |
| `blain_minigun` | `blain-combat`, `blain-hunt` | Composant intégré | Blain et sa M134 sont peints ensemble ; pas d’arme séparée, rotation des canons, cycle de tir ou manipulation. |
| `blood_mark_small` | — | Procédural partiel | Le cercle rouge générique de hit ne constitue pas un décal persistant de sang sur le sol/feuillage. |
| `boar` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `boar_disturbance` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `bonfire` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `bottles` | `command-desk` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Correspondance fine du modèle de lampe/bouteille à contrôler. |
| `breathing_tubes_detached` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `broken_rotor` | `crashed-helicopter` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Certaines parties de l’épave sont occultées dans le plan source. |
| `burned_camp` | `guerrilla-hut` | Substitut partiel | La hutte est intacte ; aucun état endommagé, incendié ou ruiné n’est fourni par ce PNG. |
| `cabin_red_light` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `camp_barracks_interior` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `camp_footbridge` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `camp_palapa_burning` | `guerrilla-hut` | Substitut partiel | La hutte est intacte ; aucun état endommagé, incendié ou ruiné n’est fourni par ce PNG. |
| `camp_palapa_damaged` | `guerrilla-hut` | Substitut partiel | La hutte est intacte ; aucun état endommagé, incendié ou ruiné n’est fourni par ce PNG. |
| `camp_palapa_large` | `guerrilla-hut` | PNG fixe du concept · ailleurs | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `camp_perimeter` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `campfire` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `canvas_truck` | `canvas-truck` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. La cabine et le modèle restent extrapolés à partir d’une vue partielle. |
| `capsule_descente` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `ceiling_fan` | `briefing-interior-background` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `cigar` | `dutch-civilian` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `civilian_adult_seated` | `civilian-adult` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Le PNG actuel est debout. |
| `civilian_adult_straw_hat` | `civilian-adult` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `civilian_youth_beige_trousers` | `civilian-young` | Substitut partiel | Le jeune actuel porte un T-shirt blanc. Les deux silhouettes torse nu de 016 restent des variantes distinctes non produites. |
| `civilian_youth_dark_trousers` | `civilian-young` | Substitut partiel | Le jeune actuel porte un T-shirt blanc. Les deux silhouettes torse nu de 016 restent des variantes distinctes non produites. |
| `civilian_youth_white_shirt` | `civilian-young` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `claymore` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `cloak_electrical_failure` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `coastal_forest` | `beach-coast` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Pas de parallaxe autonome de mer/côte. |
| `coastal_palapa` | `palapa-command-post` | Substitut partiel | Le poste de Phillips sert de palapa apparentée ; l’abri côtier exact de 016 reste à distinguer. |
| `concealed_trigger` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `counterweight` | `counterweight-log` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `counterweight_log` | `counterweight-log` | Substitut partiel · ailleurs | Le PNG représente le contrepoids vertical du duel final. Il ne valide ni le mécanisme ni le tronc qui blesse Poncho au piège collectif ; il n’est pas raccordé à H09/P06. |
| `crew_pilot` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `crushed_log` | `counterweight-log` | Substitut partiel | Le même PNG est tourné au sol par le runtime ; aucun nouvel état cassé/écrasé n’est fourni. |
| `cut_foliage` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `cut_logs` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `deadfall_log` | `counterweight-log` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `dillon_civil` | `dillon-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `dillon_combat` | `dillon-combat` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `dillon_crouch_hunt` | `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. La variante à deux HK94 reste une pose fixe. Le tir non létal puis la mêlée peuvent être raccordés au gameplay sans sprite de bras blessé. |
| `dillon_last_stand` | `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. La variante à deux HK94 reste une pose fixe. Le tir non létal puis la mêlée peuvent être raccordés au gameplay sans sprite de bras blessé. |
| `dillon_pursue` | `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. La variante à deux HK94 reste une pose fixe. Le tir non létal puis la mêlée peuvent être raccordés au gameplay sans sprite de bras blessé. |
| `dillon_wounded` | `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. La variante à deux HK94 reste une pose fixe. Le tir non létal puis la mêlée peuvent être raccordés au gameplay sans sprite de bras blessé. |
| `distant_mushroom_cloud` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `documents` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `dog_tags` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `door_frame` | `briefing-interior-background` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `door_gunner` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `door_m134` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `duffel_bags` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `dutch_civil` | `dutch-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `dutch_combat` | `dutch-combat` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `dutch_exhausted` | `dutch-extraction` | Substitut partiel | Variante sale/blessée debout ; poses de duel, épuisement assis dans la cabine et réactions restent à produire. |
| `dutch_injured` | `dutch-extraction` | Substitut partiel | Variante sale/blessée debout ; poses de duel, épuisement assis dans la cabine et réactions restent à produire. |
| `dutch_inspect` | `dutch-combat` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `dutch_mud` | `dutch-mud-vest`, `dutch-mud` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Le gilet après la rivière et le torse couvert de boue pendant la préparation sont deux états séparés. |
| `dutch_mud_attack` | `dutch-mud` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Arc, flèche, lance et pose d’attaque ne sont pas dans le sprite neutre. |
| `dutch_run` | `dutch-extraction` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `dutch_support_poncho` | `dutch-hunt-late`, `poncho-combat`, `poncho-hunt` | Substitut partiel | Deux personnages debout indépendants ; la pose de soutien/transport de Poncho reste à produire. |
| `dutch_swim` | `dutch-river` | Substitut partiel | Tenue mouillée après la chute, peinte debout ; nage, chute et sortie de l’eau restent des poses distinctes. |
| `etoiles` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `explosive_arrow` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `explosive_satchel` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fallen_branches` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `fallen_gear` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `falling_branches` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fern_cluster` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `fire_arrow` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fire_smoke` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fire_torch` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `foliage_disturbance` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `forest_hit_splinters` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fuel_can` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `fuel_explosion` | — | Procédural partiel | Cercle orange générique de blast ; le code ne fournit pas un effet distinct fidèle à chaque explosion. |
| `green_blood` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `green_blood_leaf` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `green_blood_wound` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `green_lamp` | `command-desk` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Correspondance fine du modèle de lampe/bouteille à contrôler. |
| `grenade_impact` | — | Procédural partiel | Cercle orange générique de blast ; le code ne fournit pas un effet distinct fidèle à chaque explosion. |
| `guard_bunker` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `guerrilla_leader` | `guerrilla-rifle` | Substitut partiel | Un archétype de guérillero armé est disponible ; costumes, chapeau, travail et commandement spécifiques restent à distinguer. |
| `guerrilla_rifleman` | `guerrilla-rifle` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `guerrilla_sentry` | `guerrilla-rifle` | Substitut partiel · ailleurs | Un archétype de guérillero armé est disponible ; costumes, chapeau, travail et commandement spécifiques restent à distinguer. |
| `guerrilla_straw_hat` | `guerrilla-rifle` | Substitut partiel · ailleurs | Un archétype de guérillero armé est disponible ; costumes, chapeau, travail et commandement spécifiques restent à distinguer. |
| `guerrilla_working` | `guerrilla-rifle` | Substitut partiel · ailleurs | Un archétype de guérillero armé est disponible ; costumes, chapeau, travail et commandement spécifiques restent à distinguer. |
| `hanging_cables` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hanging_lianas` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `hanging_remains` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hanging_vines` | `night-jungle-background` | Substitut partiel | Fond nocturne générique ; abri rocheux, rive de duel et lianes de chaque plan ne sont pas des props distincts. |
| `hawkins_civil` | `hawkins-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `hawkins_combat` | `hawkins-combat` | PNG fixe du concept · ailleurs | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `hawkins_pursue` | `hawkins-combat` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `hawkins_radio` | `hawkins-combat` | Composant intégré | Radio portée avec la tenue de Hawkins ; pas de prop radio séparé ni d’animation de transmission. |
| `headsets` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `healing_tool` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `helicopter_cockpit_view` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `helicopter_open_door` | `huey-bell212` | Composant intégré | Ouverture visible dans le fuselage ; pas de pièce mobile de porte ni d’animation embarquement. |
| `helicopter_wreck_hanging` | `crashed-helicopter` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Suspension/placement en hauteur et extrémités occultées demandent validation ; un PNG ne certifie pas le raccord de canopée. |
| `heliport_pad` | `heliport-ground` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `huey_cabin_interior` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `huey_cabin_interior_day` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `huey_cockpit` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hunter_biomask_detached` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hunter_face` | `jungle-hunter-unmasked` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Mandibules sans cycle facial animé. |
| `hunter_grounded` | `jungle-hunter-unmasked` | Substitut partiel | Une pose entière démasquée ; coups, chute, immobilisation sous le tronc et agonie restent non dessinés. |
| `hunter_masked_combat` | `jungle-hunter` | Substitut partiel | Une pose du sprite existant est sélectionnée par bounds ; aucun jeu de frames de combat n’est activé. |
| `hunter_perch` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hunter_plasmacaster` | `jungle-hunter` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Détachement, visée et animation de l’arme restent distincts. |
| `hunter_trophy_skull` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `hunter_unmasked_melee` | `jungle-hunter-unmasked` | Substitut partiel | Une pose entière démasquée ; coups, chute, immobilisation sous le tronc et agonie restent non dessinés. |
| `improvised_bow` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `jungle_canopy` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `jungle_departure` | `jungle-background` | Substitut partiel | Fond jungle générique et Huey en extérieur ; envol final, cockpit et mouvement aérien restent à réaliser. |
| `jungle_hunter_canopy` | `jungle-hunter` | Substitut partiel · ailleurs | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Le déplacement en hauteur est une transformation de coordonnées, pas un cycle d’escalade. |
| `jungle_hunter_cloak_observation` | `jungle-hunter` | Procédural partiel | Sprite du Hunter avec alpha 0,28 ; la réfraction optique, la distorsion et la pose d’attaque filmées restent à produire. |
| `jungle_hunter_cloaked_melee` | `jungle-hunter` | Procédural partiel | Sprite du Hunter avec alpha 0,28 ; la réfraction optique, la distorsion et la pose d’attaque filmées restent à produire. |
| `jungle_hunter_net` | `jungle-hunter` | Substitut partiel | Pose standard du Hunter ; l’état blessé, emprisonné ou mouillé demandé reste non produit. |
| `jungle_hunter_wet` | `jungle-hunter` | Substitut partiel | Pose standard du Hunter ; l’état blessé, emprisonné ou mouillé demandé reste non produit. |
| `jungle_hunter_wounded` | `jungle-hunter` | Substitut partiel · ailleurs | Pose standard du Hunter ; l’état blessé, emprisonné ou mouillé demandé reste non produit. |
| `jungle_night_layers` | `night-jungle-background` | Substitut partiel | Un fond opaque nocturne unique existe ; il ne constitue pas plusieurs calques indépendants de parallaxe. |
| `jungle_trunk_moss` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `leaf_cover` | `jungle-background`, `trap-net` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. Déclencheur dissimulé et déplacement des feuilles manquent. |
| `leaf_occluder` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `log_trap_final` | `counterweight-log` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `mac_civil` | `mac-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `mac_combat` | `mac-combat` | PNG fixe du concept · ailleurs | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `mac_crouch_hunt` | `mac-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Variante crâne nu et M60E3 ; ce n’est pas Mac portant la M134. |
| `mac_minigun` | `mac-combat`, `mac-hunt`, `blain-combat`, `blain-hunt` | Substitut partiel | Mac porte la M60E3 dans ses PNG de combat/chasse. La M134 peinte avec Blain ne réalise pas Mac utilisant la minigun après la mort de Blain. |
| `mac_pursue` | `mac-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Variante crâne nu et M60E3 ; ce n’est pas Mac portant la M134. |
| `mac_razor` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `mac_watch` | `mac-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Variante crâne nu et M60E3 ; ce n’est pas Mac portant la M134. |
| `mandibles` | `jungle-hunter-unmasked` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Mandibules sans cycle facial animé. |
| `medical_kit_open` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `medical_tools` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `military_ground_crew` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `military_jeep` | `military-jeep` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Millésime et petits marquages non certifiés. |
| `mud_bank` | `mud-bank` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `mud_tracks` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `muzzle_flashes` | — | Procédural partiel | Cercle jaune dans drawEffects ; flash non différencié selon arme, sans séquence de frames. |
| `net_ropes` | `trap-net` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `net_torn` | `trap-net` | Substitut partiel | Un seul filet entier ; état déchiré et transition d’évasion non produits. |
| `net_trap` | `trap-net` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Un seul filet entier, sans états occupé, déchiré et mouvement de maille. |
| `nuclear_flash` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `ocean_background` | `beach-coast` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Pas de parallaxe autonome de mer/côte. |
| `pad_floodlight` | `heliport-ground` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `pad_red_beacon` | `heliport-ground` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `pad_steps` | `heliport-ground` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `palm_screens` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `palm_thatch_roof` | `palapa-command-post` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `phillips` | `phillips` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `phillips_command_post` | `palapa-command-post`, `briefing-interior-background` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Extérieur partiellement reconstruit, intérieur redessiné pour caméra latérale. |
| `pickup_belt_drive` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `pilot` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `plasma_bolt` | — | Procédural partiel | Cercle cyan avec glow dans drawEffects ; pas de sprites de projectile/impact film-guidés. |
| `plasma_impact` | — | Procédural partiel | Cercle cyan avec glow dans drawEffects ; pas de sprites de projectile/impact film-guidés. |
| `poncho_civil` | `poncho-civilian` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Descente, marche, attente et poses dans la Jeep restent distinctes. |
| `poncho_combat` | `poncho-combat` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. Les variations de tenue/armement selon la séquence doivent rester distinctes. |
| `poncho_down` | `poncho-combat`, `poncho-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Blessure, transport et mort ne sont pas dessinés dans les PNG neutres, y compris la variante avec lanceur. |
| `poncho_wounded` | `poncho-combat`, `poncho-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Blessure, transport et mort ne sont pas dessinés dans les PNG neutres, y compris la variante avec lanceur. |
| `pool_water` | `waterfall-background`, `river-background` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Aucun cycle animé d’eau dans les PNG. |
| `prisoner_body` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `radio_documents` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `ravine_log_bridge` | `log-bridge` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `ravine_walls` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `recon_photographs` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `red_glyph_countdown` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `river_depth_layer` | `river-background` | Substitut partiel · ailleurs | Rivière peinte dans un fond ; pas de calque de profondeur propre au ravin de Billy. |
| `riverbank_night` | `night-jungle-background` | Substitut partiel | Fond nocturne générique ; abri rocheux, rive de duel et lianes de chaque plan ne sont pas des props distincts. |
| `riverbank_rocks` | `river-background` | Substitut partiel · ailleurs | Fond de rivière après la cascade réutilisable ; lit peu profond et géographie de la marche initiale ne sont pas certifiés identiques. |
| `riverbed_shallow` | `river-background` | Substitut partiel · ailleurs | Fond de rivière après la cascade réutilisable ; lit peu profond et géographie de la marche initiale ne sont pas certifiés identiques. |
| `rock_shelter` | `night-jungle-background` | Substitut partiel | Fond nocturne générique ; abri rocheux, rive de duel et lianes de chaque plan ne sont pas des props distincts. |
| `root_tunnel` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `rope_bindings` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `rope_descent` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `rotor_dust` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `sandbag_emplacement` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `sentry_post` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `shockwave` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `shore_water` | `beach-coast` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Pas de parallaxe autonome de mer/côte. |
| `slatted_chair` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `smoke_plumes` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `spark_impacts` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `spear` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `spent_cases` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `stacked_masonry_blocks` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `sunglasses` | `dutch-civilian`, `mac-civilian`, `blain-civilian`, `hawkins-civilian`, `poncho-civilian` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `swinging_log` | `counterweight-log` | Substitut partiel · ailleurs | Le PNG représente le contrepoids vertical du duel final. Il ne valide ni le mécanisme ni le tronc qui blesse Poncho au piège collectif ; il n’est pas raccordé à H09/P06. |
| `team_fire` | `dutch-hunt`, `mac-combat`, `mac-hunt`, `blain-combat`, `blain-hunt`, `billy-hunt`, `poncho-combat`, `poncho-hunt`, `hawkins-combat`, `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Les effets de tir du moteur sont encore procéduraux. |
| `team_preparing` | `dutch-hunt`, `mac-hunt`, `billy-hunt`, `poncho-hunt`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `team_reaction` | `dutch-combat`, `dillon-combat`, `mac-combat`, `blain-combat`, `billy-combat`, `poncho-combat`, `hawkins-combat` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. |
| `team_suppression` | `dutch-hunt`, `mac-combat`, `mac-hunt`, `blain-combat`, `blain-hunt`, `billy-hunt`, `poncho-combat`, `poncho-hunt`, `hawkins-combat`, `dillon-combat`, `dillon-hunt` | Substitut partiel | La tenue ou silhouette existe, mais la pose/action demandée reste à produire et à raccorder. Les effets de tir du moteur sont encore procéduraux. |
| `terre_limb` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `thermal_fire` | — | Procédural partiel | Surimpression thermique générique dans drawThermalOverlay ; pas de silhouettes ni textures thermiques fidèles au plan du film. |
| `thermal_mud_hidden` | `dutch-mud-vest` | Procédural partiel | P10 masque Dutch quand le mode thermique est actif. Ce comportement existe ; la vision thermique fidèle et l’application progressive de boue ne sont pas des animations produites. |
| `thermal_team_silhouettes` | — | Procédural partiel | Surimpression thermique générique dans drawThermalOverlay ; pas de silhouettes ni textures thermiques fidèles au plan du film. |
| `three_dot_laser` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `trainee_entree_atmosphere` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `tripwire` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `tripwire_stakes` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `trophy_branch` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `trophy_taken` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `vaisseau_jungle_hunter_exterieur` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `vine_binding` | `counterweight-log`, `trap-net` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Liens de pièges visibles, pas un ensemble de liens séparés pour arc/flèches/lance. |
| `vines_heavy` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `wall_blinds` | `palapa-command-post` | Substitut partiel · ailleurs | Store peint sur l’extérieur ; disposition des stores du briefing non reproduite comme élément autonome. |
| `wall_map` | `briefing-interior-background` | Substitut partiel | Feuilles murales esquissées dans le fond ; cartographie et graphisme exacts non validés. |
| `water_pump` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `water_splash` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `waterfall` | `waterfall-background` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `wet_ground` | `jungle-background` | Substitut partiel | Végétation intégrée à un fond générique ; géométrie locale et calque/prop interactif spécifiques non réalisés. |
| `willys_pickup_pump` | `guerrilla-pickup` | Substitut partiel | Pickup peint seul ; la pompe et la courroie d’entraînement ne sont pas des props réalisés/raccordés. |
| `wood_arrows` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `wood_bridge` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `wood_crates` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `wood_debris` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `wood_posts` | `palapa-command-post` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. |
| `wood_table` | `command-desk` | PNG fixe du concept | PNG fixe candidat ; validation artistique 1:1 et états animés non réalisés par ce fichier. |
| `wood_watchpost` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |
| `wreck_cabin` | `crashed-helicopter` | Composant intégré | Détail peint dans une ressource composite ; pas de PNG autonome ni d’état interactif distinct. Certaines parties de l’épave sont occultées dans le plan source. |
| `wrist_device_open` | — | À produire/raccorder | Aucun PNG dédié ni alias suffisant constaté dans ce lot ; référence détaillée, production et raccord restent à faire. |

## Limites de cet état

- Vérification statique du code et des fichiers locaux. Les exports sceneArtPlan/characterArtId ont été exécutés, sans simulation du navigateur ni certification de chargement image.
- Les requêtes d’acteurs reflètent les branches de drawActors et les décès imposés par les étapes ; leur présence à l’écran dépend aussi du cadrage, de la caméra et de l’état vivant. Un ID sélectionné ne prouve pas sa visibilité dans une capture particulière.
- Les 246 candidats décrivent des concepts, composants et états. Les alias ne créent aucun fichier supplémentaire et ne signifient pas que chaque candidat est terminé.
- Les PNG sont des poses/plans fixes. Déplacer, retourner, masquer, faire tourner ou changer de PNG dans le Canvas ne produit pas des frames dessinées de marche, nage, tir, blessure ou duel.
- Le sprite existant jungle-hunter reste une image composite dont le runtime sélectionne un rectangle de pose ; les autres silhouettes de l’image ne deviennent pas des frames animées déclarées.
- Aucune fidélité 1:1 certifiée : perspective latérale reconstruite, parties hors champ extrapolées et validation humaine artistique toujours à faire.
- Les 38 panoramas du carnet sont des vues de revue sans mission, acteurs ni progression. Leur existence ne signifie pas que 38 séquences sont jouables.
- Les effets muzzle/plasma/blast/hit, le camouflage par alpha et la surimpression thermique restent des approximations procédurales. Ils ne sont pas comptés comme PNG/VFX fidèles terminés.
- Les civils de la côte sont des props non ciblables soumis au drapeau onscreenVerified ; leur présence ne certifie pas chaque détail du costume.

## Données détaillées

- [Audit du film et références](FILM_SCENE_AUDIT_20261205.json) : noms/URLs/hashes des captures, 26 séquences, 246 candidats.
- [Couverture et raccords](SCENE_COVERAGE_20261205.json) : fichiers, alias, étapes, revues et source SHA-256.

Aucun fichier de jeu, manifeste, PNG ou sauvegarde n’est modifié par ce rapport.
