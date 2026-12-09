# Predator (1987) — couverture de la continuation du 7 décembre 2026

**Instantané : 2026-12-07T05:36:58+01:00 — Europe/Paris.**

Le lot contient **150 PNG indexés**, dont **11 nouveaux** depuis les 139 fichiers de candidate.6. **148** sont actifs et conformes au manifeste ; **147** sont sélectionnés dans les états normaux inspectés. Les ressources de repli sont comptées à part. **Aucune validation artistique humaine ou fidélité 1:1 n’est déclarée.**

Le contrôle porte sur 30 chapitres, 98 étapes et 184 variantes d’état, 7 cinématiques/8 déclencheurs/24 échantillons, ainsi que 38 panoramas de revue. Il exécute les branches de source et contrôle les fichiers ; les preuves navigateur restent séparées.

## Contrôles des fichiers et raccords

| Contrôle | Résultat |
|---|---|
| PNG sans manifeste | — |
| Empreintes non conformes | — |
| Dimensions non conformes | — |
| Nouveaux PNG sans provenance | — |
| Ressources demandées indisponibles | — |
| Galerie uniquement | `dillon-wounded`, `hunter-wristbomb-open` |
| Repli uniquement dans les cas inspectés | `dutch-river` |
| Non sélectionnés dans les états normaux | `dillon-wounded`, `dutch-river`, `hunter-wristbomb-open` |

## Nouveaux PNG

| Ressource et provenance | Dimensions | Sélection normale | Limites |
|---|---|---|---|
| [anna-gathered-vines](../assets/anna-gathered-vines.png) · [provenance](../art-source/anna-gathered-vines.json) | 1024 × 1536 RGBA | `H09` | La capture399 montre le geste et la gerbe de lianes ; les pieds sont hors cadre, reconstitués à partir du sprite Anna existant. La gerbe générée reste plus régulière que les lianes photographiées. Pose statique, aucune attache de piège modélisée. |
| [barrage-aftermath-background](../assets/barrage-aftermath-background.png) · [provenance](../art-source/barrage-aftermath-background.json) | 1672 × 941 RGB | `H08`, `P05` | La capture 309 atteste les troncs et palmes endommagés après le barrage ; 312 confirme la fumée résiduelle. Les distances, densité et positions sont adaptées à un décor de jeu latéral. Le sol horizontal praticable et les marges latérales sont une reconstruction compatible avec jungle-background ; le cadrage du plan du film n’est pas reproduit au pixel près. Le décor contient une faible brume lointaine. La fumée de premier plan reste une ressource distincte dont l’opacité doit être vérifiée en jeu. Un seul décor fixe d’après-barrage, sans animation de troncs qui se rompent ni validation humaine de fidélité canonique. |
| [barrage-cut-palm](../assets/barrage-cut-palm.png) · [provenance](../art-source/barrage-cut-palm.json) | 1536 × 1024 RGBA | `H08`, `P05` | La capture 309 montre des palmes affaissées, tiges rompues et feuillage endommagé derrière Dutch ; 297 apporte un contexte de végétation couchée. Le segment isolé, son extrémité et sa courbure complète sont reconstruits. La section de palme conserve une silhouette végétale précise mais ne reproduit pas une mesure ou un objet complet isolable du film à l’échelle 1:1. Un seul état fixe de végétation endommagée. Il ne prouve pas une trajectoire de chute, des éclats de bois animés ou une destruction physique. |
| [barrage-smoke-haze](../assets/barrage-smoke-haze.png) · [provenance](../art-source/barrage-smoke-haze.json) | 1774 × 887 RGBA | `H08`, `P05` | Les captures 309 et 312 attestent un voile gris bleuté dans la forêt après le barrage. La forme autonome du patch et les ouvertures de transparence sont reconstruites. La sortie est plus dense lorsqu’elle est affichée seule ; le rendu doit rester à faible opacité et ne pas doubler une brume opaque déjà peinte dans le décor. Un seul dessin fixe ; le déplacement et le fondu calculés ne constituent pas un cycle dessiné de fumée. |
| [barrage-smoke-puff](../assets/barrage-smoke-puff.png) · [provenance](../art-source/barrage-smoke-puff.json) | 1024 × 1536 RGBA | `H08`, `P05` | Les captures 301 et 304 attestent une fumée courte gris bleuté autour du tir. Son contour complet et ses volutes sont reconstruits ; la capture 304 coupe le haut du panache. Un seul dessin fixe. Apparition, dérive et fondu éventuels relèvent du moteur et ne constituent pas une animation dessinée image par image. Le panache doit rester bref et relié à un événement réel de tir ; aucun effet passif ne prouve une action d’un personnage. |
| [briefing-hanging-cable](../assets/briefing-hanging-cable.png) · [provenance](../art-source/briefing-hanging-cable.json) | 1024 × 1536 RGBA | `H01` | Le plan 010 montre un cordon/câble sombre fin descendant en courbe au haut droit du poste de commandement ; cette référence concerne le briefing, pas l'épave. Le matériau exact, les fixations et les extrémités sont masqués ou hors champ. Le sprite ne rajoute ni prise, ni connecteur, ni attache mécanique. La portion basse et la longueur totale du câble sont reconstruites ; ses extrémités doivent être masquées par l'architecture dans le rendu. L'objet est volontairement fin. Sa lisibilité dépend de l'échelle et du contraste mural ; l'inspection de la planche QA ne constitue pas un contrôle en jeu. L'alpha maximal natif vaut 254. La silhouette et ses faibles franges sont conservées sans retouche. |
| [camp-storage-crates-stack](../assets/camp-storage-crates-stack.png) · [provenance](../art-source/camp-storage-crates-stack.json) | 1774 × 887 RGBA | `H05`, `P02` | Le plan 173 montre des contenants rectangulaires olive empilés à droite de l'entrepôt du camp. Leur nombre, leurs assemblages et leur matériau exact restent difficiles à distinguer. La génération reconstruit un groupe bas à étages, son nombre de boîtes, ses couvercles, les surfaces occultées et une part de l'ordre d'empilement. Le contenu n'est pas attesté : cette ressource ne prouve ni munitions ni carburant et ne ferme pas le manque ammo_boxes. Les marquages du film ne sont pas lisibles à cette résolution et ne sont pas transcrits. L'ancienne longue caisse camp-wood-crate reste une ressource distincte. De faibles franges alpha atteignent le bord brut du canevas ; la silhouette au seuil alpha > 16 garde une marge. PNG natif conservé sans nettoyage ni rééchantillonnage. |
| [dutch-duel-wet](../assets/dutch-duel-wet.png) · [provenance](../art-source/dutch-duel-wet.json) | 1024 × 1536 RGBA | `H15`, `P12` | Les plans595/610 établissent le visage et le torse lavé, pas cette garde debout complète. La garde et les parties cachées sont une reconstruction de jeu, les détails de pantalon/bottes reprennent le sprite existant. La boue générée reste plus abondante que sur le torse du plan610. Une pose statique, pas une animation de combat. |
| [dutch-final-run](../assets/dutch-final-run.png) · [provenance](../art-source/dutch-final-run.json) | 1086 × 1448 RGBA | `H15` | Le plan632 établit la silhouette de fuite, mais il est sombre et une partie des jambes est masquée. Visage, costume et foulée complète sont reconstruits avec595/610 et le sprite existant. Une pose statique de course, pas un cycle animé. |
| [dutch-root-crawl](../assets/dutch-root-crawl.png) · [provenance](../art-source/dutch-root-crawl.json) | 2172 × 724 RGBA | `H15` | Le plan602 montre une posture basse partiellement masquée et610 le torse près des racines. Les membres cachés et leur articulation sont reconstruits ; cette pose de ramper complète ne constitue pas une copie exacte d’un photogramme. Elle est réservée à la zone du refuge et reste statique. |
| [recon-photographs](../assets/recon-photographs.png) · [provenance](../art-source/recon-photographs.json) | 1536 × 1024 RGBA | `H01` | Le plan 023 confirme des tirages aériens superposés à bord noir, une image dominante mauve/brun et de petits repères saumon ; la fonction de ces repères n'est pas identifiée. Les bords coupés, le nombre exact de tirages, les faces masquées et la géographie fine des photographies sont reconstruits. Aucun repère n'est présenté comme une punaise ou un texte transcrit. La vue du PNG reste assez plongeante : le rendu doit traiter le groupe comme une surface posée sur table ou comme un insert de consultation. Une projection de table demeure une adaptation de jeu à vérifier en contexte. Le bureau existant contient déjà des papiers à droite. Le placement proposé à gauche évite de superposer les nouveaux tirages à cette pile. L'alpha maximal natif vaut 254. De faibles franges alpha atteignent le bord brut du canevas ; la silhouette au seuil alpha > 16 garde une marge. Aucun nettoyage de pixels. |

## Raccords du 7 décembre

Les états ci-dessous sont produits par le sélecteur réel et les fonctions de rendu instrumentées. Les effets de barrage proviennent des helpers d’émission exécutés dans cet inspecteur ; les preuves de placement visuel restent celles de la QA navigateur.

| État | Nouvelles ressources sélectionnées | Émission de tir exécutée |
|---|---|---|
| `H01:0` | `briefing-hanging-cable`, `recon-photographs` | — |
| `H05:0` | `camp-storage-crates-stack` | — |
| `H05:1` | `camp-storage-crates-stack` | — |
| `H08:1@barrage-shot` | `barrage-smoke-puff` | `emitBarrageShot` |
| `H08:1@barrage-shot-left` | `barrage-smoke-puff` | `emitBarrageShot` |
| `H08:1@barrage-shot-canopy` | `barrage-smoke-puff` | `emitBarrageShot` |
| `H08:2` | `barrage-aftermath-background`, `barrage-cut-palm`, `barrage-smoke-haze` | — |
| `H09:1` | `anna-gathered-vines` | — |
| `H09:2` | `anna-gathered-vines` | — |
| `H15:2` | `dutch-duel-wet` | — |
| `H15:3` | `dutch-duel-wet` | — |
| `H15:3@crawl-inside-shelter` | `dutch-root-crawl` | — |
| `H15:3@wet-outside-shelter` | `dutch-duel-wet` | — |
| `H15:4@final-running` | `dutch-final-run` | — |
| `P02:0` | `camp-storage-crates-stack` | — |
| `P02:1` | `camp-storage-crates-stack` | — |
| `P02:2` | `camp-storage-crates-stack` | — |
| `P05:0@barrage-observer-shot` | `barrage-smoke-puff` | `updateBarrage`, `emitBarrageShot` |
| `P05:1` | `barrage-aftermath-background`, `barrage-cut-palm`, `barrage-smoke-haze` | — |
| `P12:2` | `dutch-duel-wet` | — |
| `P12:3` | `dutch-duel-wet` | — |
| `P12:4` | `dutch-duel-wet` | — |

## Chronologie du soutien de Poncho

Le trio initial est réservé à H10. Aux passages tardifs, le duo remplace Dutch et Poncho pendant qu’Anna reste indépendante. Les lignes ci-dessous proviennent des appels réels au sélecteur d’acteurs exécutés avec les PNG disponibles.

| État | Composite sélectionné | Acteurs indépendants | Anna indépendante |
|---|---|---|---|
| `H10:0` | `poncho-carried-trio` | `billy` | False |
| `H10:1` | `poncho-carried-trio` | `billy` | False |
| `H10:2` | `poncho-carried-trio` | `billy` | False |
| `H11:0` | `dutch-supporting-poncho-duo` | `billy`, `anna` | True |
| `H11:1` | `dutch-supporting-poncho-duo` | `anna`, `billy` | True |
| `H11:2` | `dutch-supporting-poncho-duo` | `anna` | True |
| `H12:0` | `dutch-supporting-poncho-duo` | `anna` | True |
| `H12:1` | `dutch-supporting-poncho-duo` | `anna` | True |
| `H12:2` | — | `anna`, `dutch` | True |
| `H12:3` | — | `anna`, `dutch` | True |
| `P09:0` | `dutch-supporting-poncho-duo` | `anna`, `jungle-hunter` | True |
| `P09:1` | — | `dutch`, `anna`, `jungle-hunter` | True |
| `P09:2` | — | `dutch`, `anna`, `jungle-hunter` | True |

Les cas de ressource manquante sont séparés dans le JSON : absence du trio H10 ou du duo H11/H12/P09. Les silhouettes indépendantes prennent alors le relais ; ces variantes ne gonflent pas la sélection normale.

## Plans de cabine et séries dessinées

### Montage de l’insertion

| Temps du pas H01:2 | Plan | Ressources sélectionnées |
|---|---:|---|
| 0 s | cockpit · None | `huey-bell212`, `insertion-cockpit-background`, `insertion-pilot-back` |
| 0.3 s | cockpit · None | `huey-bell212`, `insertion-cockpit-background`, `insertion-pilot-back` |
| 1.8 s | cabin · 0 | `dutch-insertion-seated`, `hawkins-insertion-seated`, `helicopter-insertion-background` |
| 3.3 s | cabin · 1 | `billy-insertion-seated`, `helicopter-insertion-background` |
| 4.8 s | cabin · 2 | `blain-insertion-seated`, `helicopter-insertion-background`, `insertion-cassette-player`, `mac-insertion-seated` |
| 6.3 s | cabin · 3 | `dillon-insertion-seated`, `helicopter-insertion-background`, `poncho-insertion-seated` |
| 7.8 s | door-portrait · None | `huey-bell212`, `insertion-door-background`, `insertion-door-gunner` |

Le montage combine deux portraits fixes de casque et épaules avec les quatre plans centraux des sept membres assis de l’escouade. Aucun geste de dialogue, mouvement des mains, embarquement ou déplacement articulé ne résulte de ces plans.

### Cellules de mouvement

| Série | Ressource | Cellules | Toutes atteintes par le rendu source | Chapitres |
|---|---|---:|---|---|
| `dutch-river-swim` | `dutch-river-swim-sheet` | 4 | True | `H13` |
| `dutch-combat-walk` | `dutch-combat-walk-sheet` | 8 | True | `H02`, `H03`, `H04`, `H05` |

**2 séries / 12 dessins** ont leurs rectangles, pixels visibles, ancres et sélection de source inspectés. Cela établit l’existence de dessins distincts et leur utilisation déclarée ; la fluidité artistique, le contact au sol/eau à l’écran et la performance demandent la revue navigateur. L’arrêt et la reprise sont des règles du moteur, pas une preuve de cadence exacte du film.

## Les 26 séquences

| Séquence | Chapitres et cinématiques | Ajouts depuis candidate.6 | État et limites |
|---|---|---|---|
| 01. Prologue orbital | — ; `orbital-prologue` | — | **cinematic-partial** — Un fond Terre/étoiles et un vaisseau isolé sont raccordés au prologue orbital. La coque est reconstituée depuis des plans flous ; capsule et traînée sont des effets procéduraux, sans sprite de capsule détaillée ni animation dessinée. |
| 02. Approche de la baie et atterrissage | `A01`, `A02` | — | **partial** — Le personnel au sol et un voile bas de rotor complètent l’arrivée. Identité faciale, gestes du guidage, rotation des pales et disposition métrique du terrain restent non validés. |
| 03. Civils et abri côtier | `A02` | — | **partial** — Bois, petit empilement de blocs maçonnés et feu bas rejoignent les civils de la scène côtière. Les arrangements complets et faces cachées sont reconstruits ; aucun comportement animé n’est ajouté aux habitants. |
| 04. Équipe civile et transfert en jeep | `A01`, `A02` | — | **partial** — Les tenues civiles et le transfert ont des poses fixes. Un sac indépendant peut accompagner la scène ; marches, gestes, portage et entrée dans la jeep restent incomplets. |
| 05. Poste de Phillips et briefing | `H01` | `briefing-hanging-cable`, `recon-photographs` | **partial** — Les tirages aériens de la capture 023 sont ajoutés sur la table et un câble fin de la capture 010 est raccordé au haut du poste de commandement. Les photos restent une interprétation fixe ; géographie détaillée, lecture des documents et échanges animés ne sont pas validés. |
| 06. Vol nocturne et insertion | `H01` ; `insertion-rappel` | — | **condensed** — Un plan de cockpit et pilote de dos ouvre les quatre plans de cabine assise. Le M134 de porte n’a pas été produit après refus du générateur ; la vue complète de porte reste incomplète. Le dernier plan serre uniquement la tête et les épaules de l’équipier, sans mains ni arme. Le repli cabine est conservé si ce portrait ou son fond manque. Les casques intégrés, sièges et points d’appui sont adaptés, sans gestes parlés, embarquement ou rappel articulé. |
| 07. Épave suspendue dans la canopée | `H02` | — | **partial** — Épave dédiée et équipe de combat. Placement dans la canopée, fouille et poses d’inspection restent à valider. |
| 08. Découverte de l'équipe précédente | `H03` | — | **partial** — Les plaques de Hopper sont maintenant un prop distinct si sélectionnées ci-dessous. Corps suspendus, réaction et pose d’inspection restent absents ou partiels. |
| 09. Observation du camp de guérilla | `H04` | — | **partial** — Un poste bas et une passerelle guidés par les captures remplacent ou complètent les huttes génériques. La passerelle est un décor arrière, sans surface jouable inventée. Aucun modèle précis de jerrican ou contenu de caisse à munitions n’est certifié. |
| 10. Assaut du camp | `H05`, `P02` ; `camp-rest-hut-insert` | `camp-storage-crates-stack` | **partial** — Des caisses olive empilées guidées par la capture 173 complètent le stockage du camp. Leur contenu n’est pas identifiable : elles ne constituent pas une preuve de boîtes de munitions. Architecture, rangement complet et destruction animée restent partiels. |
| 11. Dillon, documents et capture d'Anna | `H06`, `P02` ; `camp-office-insert` | `camp-storage-crates-stack` | **condensed** — Une hutte brûlée fixe et un insert de bureau sont disponibles. Les papiers font partie du fond et ne sont pas lisibles ou manipulables. État en flammes, fumées, fouille et comportements thermiques ne sont pas des animations réalisées. |
| 12. Marche et progression vers l'extraction | `H06`, `H07` | — | **condensed** — Progression en jungle et personnages ; rivière initiale en revue seulement, sans pose de marche ni relief spécifique continu. |
| 13. Fuite d'Anna et embuscade Hawkins | `H07`, `P03` | — | **partial** — Objectifs poursuite/attaque et Anna/Hawkins raccordés ; course, chute, enlèvement et réfraction du Hunter restent à réaliser. |
| 14. Attaque de Blain et tir de suppression | `H08`, `P04`, `P05` | `barrage-aftermath-background`, `barrage-cut-palm`, `barrage-smoke-haze`, `barrage-smoke-puff` | **partial** — Le fond de forêt après le barrage, une palme brisée et un voile résiduel remplacent la végétation intacte dans les états d’après-tirs de H08/P05. Un panache court est demandé par les vrais helpers de tir inspectés. Ces images fixes ne réalisent ni rupture animée des troncs, ni douilles ou éclats en vol, ni reconstitution exacte du montage. |
| 15. Soins du Jungle Hunter | `P05` ; `hunter-treatment` | `barrage-aftermath-background`, `barrage-cut-palm`, `barrage-smoke-haze` | **partial** — Le kit existant déclenche un insert facultatif à deux poses dessinées : instrument préparé puis au contact. Le personnage entier, ouverture/rangement du kit, pression des doigts et geste continu ne sont pas réalisés. Le plan340 est exclu comme preuve de soin : il montre Mac et la flasque. |
| 16. Bivouac et défense nocturne | `H09` | — | **condensed** — Un sanglier couché fixe représente l’animal après l’incident. Garde animée, mouvement d’alarme, périmètre et prélèvement du corps restent incomplets. |
| 17. Construction du piège | `H09` | `anna-gathered-vines` | **partial** — Une pose fixe d’Anna portant une gerbe de lianes, guidée par la capture 399, complète la préparation de jour. Les lianes tenues ne prouvent ni nœud, ni attache réalisée, ni corde de la scène des hommes retrouvés. Construction complète et mécanisme du filet restent partiels. |
| 18. Déclenchement et évasion | `H09`, `P06` | — | **partial** — Filet entier/occupé/déchiré et Poncho blessé restent des états distincts. Le trio de soutien intervient dans la retraite initiale H10 après cette séquence ; il ne réalise pas l’impact du tronc, la capture animée ou le transport depuis ce premier plan. |
| 19. Poursuite de Mac et Dillon | `H10`, `P07` | — | **partial** — Le trio Dutch/Poncho/Anna représente la retraite initiale de H10, guidée par le plan442. Les trois contacts restent une pose fixe. Les états de blessure de Dillon, poursuite accroupie, tirs/gestes successifs et couverts exacts ne deviennent pas des animations. |
| 20. Tronc au-dessus du ravin et dernier combat Billy | `H11`, `P08`, `H12`, `P09` | — | **partial** — Un duo lié montre Dutch soutenant Poncho seul ; Anna reste indépendante en avant, selon les plans469/470/471/478. Le trio initial est réservé à H10. Le remplacement des seuls participants dépend du chargement du PNG, la cible Poncho reste conservée. Pose fixe : marche portée, chute finale, corps à terre et géométrie métrique du ravin restent incomplets. |
| 21. Chute, eau et camouflage défaillant | `H13`, `P10` ; `waterfall-descent` | — | **partial** — La chute conserve une silhouette fixe déplacée, désormais découpée au niveau de l’eau et raccordée à un patch d’écume. La nage garde quatre cellules dessinées et la sortie une pose basse. Les petits arcs de défaillance suivent le Hunter existant en P10:2. Forme de l’impact, panne temporelle exacte et sortie progressive restent des adaptations non validées1:1. |
| 22. Préparation des pièges de Dutch | `H14`, `P11` | — | **partial** — Torche, flèche, lance, rack à pieux et trophées ajoutent des props selon les fichiers réellement disponibles ci-dessous. Arc absent après blocage de génération ; fabrication, liens et poses d’usage restent incomplets. |
| 23. Chasse nocturne finale | `H15`, `P12` | `dutch-duel-wet` | **partial** — Étincelles et flammes natives sont déclenchées par les événements d’impact de H15/P12. Dutch conserve sa survie canonique. Les effets sont des dessins fixes fondus et déplacés, sans particules dessinées image par image ni impacts filmés exactement. |
| 24. Démasquage et corps-à-corps | `H15`, `P12` | `dutch-duel-wet`, `dutch-root-crawl` | **partial** — Dutch dispose d’une garde debout au torse partiellement lavé et d’une pose basse réservée à l’abri de racines. Les plans 595/602/610 guident les parties visibles ; membres cachés, posture complète et raccord spatial sont adaptés. Ce sont deux états fixes : coups, ramper articulé, chute et réactions ne deviennent pas des cycles dessinés. |
| 25. Compte à rebours et explosion | `H15`, `P12` ; `blast-panorama` | `dutch-final-run` | **partial** — Une pose fixe de fuite de Dutch guidée par la capture 632 est sélectionnée pendant son déplacement final. La vue du champignon conserve le cadre de pare-brise existant. Course articulée, flash de détonation et onde de choc restent incomplets ; aucune animation de fuite image par image n’est déclarée. |
| 26. Extraction finale | `H16` | — | **partial** — Cabine diurne, pilote, Dutch et Anna assis, banquette et fond après explosion complètent l’extraction selon le routage présent. Les parties masquées sont reconstruites ; ces poses ne réalisent pas l’embarquement ou l’envol animés. |

## Concepts sans pourcentage de complétion

Les 246 concepts sont conservés. Les catégories qualifient leur relation aux fichiers et aux états ; elles ne mesurent pas un pourcentage de fidélité.

| Relation | Candidate.6 | Maintenant |
|---|---:|---:|
| PNG fixe dédié | 88 | 94 |
| Composant peint | 37 | 37 |
| Substitut partiel | 72 | 70 |
| Procédural partiel | 15 | 15 |
| Pas de ressource spécifique | 33 | 29 |
| Série dessinée candidate | 1 | 1 |

Les concepts sans ressource passent de **33** à **29** : **4** concepts deviennent représentés par des ressources prêtes et sélectionnées dans leur scène, et **0** nouveau manque apparaît. Ce calcul compare les identifiants des deux rapports ; le total final n’est pas fixé à l’avance.

Concepts nouvellement représentés : `cut_foliage`, `hanging_cables`, `recon_photographs`, `smoke_plumes`.

Les photographies et le câble sont rattachés au briefing. Le feuillage et les deux états de fumée sont rattachés au barrage. Les caisses de stockage ne ferment pas `ammo_boxes` ; les lianes portées par Anna ne ferment pas `rope_bindings`. Les poses fixes de Dutch améliorent des concepts déjà représentés.


### Correspondances modifiées

| Concept | Fichiers | Relation et travail restant |
|---|---|---|
| `ammo_boxes` | — | Pas de ressource spécifique — Les contenants olive de la capture 173 sont ajoutés comme camp-storage-crates-stack, mais leur contenu reste inconnu. Ils ne constituent pas une preuve de boîtes de munitions. |
| `anna_observe` | `anna`, `anna-gathered-vines` | Substitut partiel — La silhouette neutre et une pose portant une gerbe de lianes couvrent deux états de préparation. La capture 399 guide le portage, sans prouver une attache ou un cycle d’observation. Les lianes ne sont pas les rope_bindings de la scène des hommes retrouvés. |
| `cut_foliage` | `barrage-cut-palm`, `barrage-aftermath-background` | PNG fixe dédié — Palme endommagée autonome et fond de forêt abîmée guidés par 309/312 et le contexte 297. Silhouettes complètes, sol praticable et distances sont reconstruits ; aucune rupture de tronc animée ni physique de débris. |
| `dutch_injured` | `dutch-duel-wet`, `dutch-root-crawl` | PNG fixe dédié — Deux poses fixes du duel : garde debout au torse partiellement lavé et posture basse près des racines, d’après 595/602/610. Corps complet et articulations masquées reconstruits ; la boue demeure plus abondante que dans certains plans. Mêlée et ramper animés restent à faire. |
| `dutch_run` | `dutch-final-run` | PNG fixe dédié — Pose fixe de fuite guidée par la capture sombre 632 avec les références de costume 595/610. Foulée complète et parties masquées sont reconstruites ; déplacer le PNG ne constitue pas un cycle de course dessiné. |
| `hanging_cables` | `briefing-hanging-cable` | PNG fixe dédié — Câble sombre fin attesté dans le haut du poste de commandement de la capture 010. Il appartient au briefing, pas à l’épave. Matériau, longueur complète et fixations hors champ restent interprétés. |
| `recon_photographs` | `recon-photographs` | PNG fixe dédié — Tirages aériens à bord noir attestés dans le briefing par la capture 023, posés sur la table. Contenu fin, faces masquées et projection sont reconstruits ; image fixe sans lecture ni manipulation animée. |
| `rope_bindings` | — | Pas de ressource spécifique — Ce concept appartient à la découverte des hommes retrouvés, p87_07_previous_team. Les lianes portées par Anna dans la préparation du filet, capture 399, ne prouvent pas ces attaches et ne ferment pas ce manque. |
| `smoke_plumes` | `barrage-smoke-puff`, `barrage-smoke-haze` | PNG fixe dédié — Panache court guidé par 301/304 et voile résiduel guidé par 309/312. Deux dessins fixes raccordés aux tirs et à l’après-barrage ; aucun cycle dessiné de fumée ni simulation de fluide. |

### Hors alias originels

`camp-storage-crates-stack`.

La chute, la sortie de rive ou un état de soin peuvent ajouter des fichiers utiles sans créer artificiellement de nouveaux concepts dans les 246 identifiants historiques. Un objet d’une autre scène ne clôt pas un concept homonyme.

## Limites

- Ce rapport exécute les sélecteurs et branches réelles de rendu dans un contexte instrumenté. Il ne pilote pas le navigateur et ne prouve pas la visibilité à l’écran ou les performances.
- Les images sont supposées disponibles après leur vérification locale ; les appels sont enregistrés avant le culling de caméra. Des variantes de fichiers indisponibles sont inspectées séparément et exclues des totaux normaux.
- Les deux séries dessinées candidates possèdent plusieurs dessins et rectangles explicites ; la sélection du moteur est vérifiée. La continuité artistique et la cadence filmée restent à valider dans les captures QA et par un humain.
- Le trio porté initial et le duo tardif sont deux poses fixes correspondant à des étapes différentes : H10 pour le trio, H11/H12/P09 avant décès pour le duo, Anna restant alors indépendante. Les deux inserts de soin sont deux états fixes. Un déplacement, miroir ou changement d’état ne constitue pas un cycle continu de marche ou de soin.
- Les poses assises, membres hors champ, projection latérale et géométrie des cabines sont reconstruits. Aucun rendu 1:1 canonique n’est certifié.
- Les 246 concepts ne sont pas 246 fichiers ; une image peut couvrir plusieurs composants et plusieurs images peuvent être nécessaires pour un concept. Les comptes ne forment pas un pourcentage de complétion.
- Les cinématiques sont de courts raccords de jeu : images fixes, trajectoires calculées et deux états de soin. Le montage, la durée et la physique du film ne sont pas reproduits exactement.
- L’ancienne image dutch-river peut rester un repli si les nouvelles ressources aquatiques sont indisponibles. Les ressources de repli sont listées séparément de la sélection normale.
- Le masque V62 et jungle-hunter sont des sources déjà présentes ; leur réemploi ne fournit pas de nouvelle provenance officielle. Les anciennes sorties bloquées restent inscrites comme sans fichier.
- Le plan340 concerne Mac et la flasque au-dessus de Blain ; le complément de références carry-heal corrige son attribution ancienne au soin du Hunter sans réécrire l’audit historique.
- La revue chronologique corrige aussi le premier placement du trio dans les scènes tardives :442 justifie le trio initial ;469/470/471 et478 montrent Anna séparée. Le plan480 trop serré ne prouve pas un nouveau contact d’Anna au moment du tir.
- Les onze ajouts du 7 décembre sont des fichiers statiques. Les poses de Dutch debout, au sol et en fuite ne constituent pas trois cycles d’animation ; les deux séries dessinées déjà présentes restent comptées séparément.
- Le panache du barrage est inspecté après exécution des helpers réels emitBarrageShot et updateBarrage. La projection réelle est exécutée au sol et en canopée avec des positions d’état synthétiques ; l’enregistrement des appels ne prouve pas le raccord visuel au canon en navigateur.
- Le câble suspendu de cette livraison appartient au poste de commandement du briefing. Il ne valide pas les câbles de l’épave, un autre objet ou une autre scène.
- Les caisses olive du camp ont un contenu inconnu. Les lianes qu’Anna porte ne constituent pas une attache réalisée et ne correspondent pas aux liens de la scène des hommes retrouvés.

## Sources et conservation

| Source exécutée | SHA-256 |
|---|---|
| `src/art-runtime.mjs` | `8af3b341015915cd71115e980585b2f63eb5bc07f7df15003a34e855e8bc4f3c` |
| `src/art-manifest.json` | `a17cced1b9b2a74116e6a612dd67afed066aae081701c74a28437613fede68ab` |
| `src/art-sequences.json` | `aee205b6ab57785246cced7aec35035380b53120dafd99c3b32d3b602a811351` |
| `src/game-data.json` | `29116274e396125cd6d8db705b77696fde4391f0c5f115473852cbaf077a4e1b` |
| `src/browser-engine.js` | `4231107db2c1de125d6d9ebb75354a4ca042da6075f9bd0a07db96cf4a42bf56` |

### Rapports historiques préservés

| Document | SHA-256 inchangé |
|---|---|
| [FILM_SCENE_AUDIT_20261205.md](FILM_SCENE_AUDIT_20261205.md) | `29c543013216ec46014c8cfb712ce3da656ef444fd48ce60b0012a2736bac180` |
| [FILM_SCENE_AUDIT_20261205.json](FILM_SCENE_AUDIT_20261205.json) | `c16518259d71d02ac6496f6a2dd6a847d859ab74fa4125c90bceb990dc1a8c75` |
| [SCENE_COVERAGE_20261205.md](SCENE_COVERAGE_20261205.md) | `8fff0a734e67783d123c3eaea4292366a7050cbb35ea6ffc01c52a08df23572a` |
| [SCENE_COVERAGE_20261205.json](SCENE_COVERAGE_20261205.json) | `1ea83987485a7ddba3700b11fb77a06e6e91dd0eda1a6dfd1456a900d205bcec` |
| [SCENE_COVERAGE_CONTINUATION_20261205.md](SCENE_COVERAGE_CONTINUATION_20261205.md) | `055acc24da9f4ca06c0ccc6b818e0e37f4949c51140ea6a83ee08f23105caaf9` |
| [SCENE_COVERAGE_CONTINUATION_20261205.json](SCENE_COVERAGE_CONTINUATION_20261205.json) | `a509c9c673038635364524614a87cbd0d60eb36294331a2363896c93550bbc75` |
| [SCENE_COVERAGE_CONTINUATION_20261206.md](SCENE_COVERAGE_CONTINUATION_20261206.md) | `d385232e7721c69d8ff3c897b6359a8fb97486132e820b04067de052dfe545dc` |
| [SCENE_COVERAGE_CONTINUATION_20261206.json](SCENE_COVERAGE_CONTINUATION_20261206.json) | `f7671cdb15cff7025453c7b14a48a8016bebacb0b3f79d1152117dda1d15c7ab` |
| [DELIVERY_CONTINUATION_20261206.md](DELIVERY_CONTINUATION_20261206.md) | `84ebe6f0a2aa2b060ae8bc292f4d6affc1e5fec83690d4ebdbf1f031f0a852a3` |
| [SCENE_COVERAGE_CONTINUATION_20261206B.md](SCENE_COVERAGE_CONTINUATION_20261206B.md) | `3b821c1dbdaa5cdeb11e89e96f19967d0a5eb3cd77c51a0c43e6267ce735075a` |
| [SCENE_COVERAGE_CONTINUATION_20261206B.json](SCENE_COVERAGE_CONTINUATION_20261206B.json) | `4a38e3c55effd9bcb050e69dd0d5734d901e920d184b98babd7e7876b10f6253` |
| [DELIVERY_CONTINUATION_20261206B.md](DELIVERY_CONTINUATION_20261206B.md) | `a237272cb1dc15c812579baba3cfa2bded7b6104351db1e6b263648b32464d8e` |

Les anciennes générations bloquées restent décrites dans le JSON et le [registre du 5 décembre](GENERATION_BLOCKS_CONTINUATION_20261205.json). Elles ne sont pas comptées comme sorties réussies.

## Données détaillées

- [Rapport JSON : inventaire, états, cinématiques, cellules et replis](SCENE_COVERAGE_CONTINUATION_20261207.json).
- [Références de la végétation et des fumées du barrage](VISUAL_REFERENCE_BARRAGE_20261207.md).
- [Base de comparaison candidate.6](SCENE_COVERAGE_CONTINUATION_20261206B.md).

Reproduction : `python3 dlc/predator-1987/tools/build-continuation-coverage-20261207.py` (Python/Pillow et Node). Cet outil ne modifie que les deux rapports du 7 décembre ; aucun PNG, code de jeu, manifeste ou historique ne change.
