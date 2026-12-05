# Predator (1987) — couverture de la continuation du 5 décembre 2026

**Instantané : 2026-12-05T11:19:30+01:00 — Europe/Paris.**

Le lot contient **101 PNG**, dont **46 nouveaux fichiers** depuis le rapport historique de 55 PNG. **99** fichiers sont actifs, conformes à leur manifeste et utilisables en scène ; **99** sont effectivement demandés par les sélecteurs de chapitre ou de cinématique. Ces chiffres décrivent des fichiers et des raccords de source. **Aucune animation dessinée ni fidélité 1:1 n’est certifiée.**

La continuation ajoute **45 sorties de génération** et **1 réemploi de source existante**. Les sorties remplacées sont conservées et identifiées dans le tableau de vérification.

**2 étude(s) PNG supplémentaire(s)** sont conservées hors manifeste sous `art-source/archived-studies/`. Elles ne sont ni chargées par le jeu ni ajoutées au total des sprites actifs.

Les quatre audits historiques sont conservés sans modification. Ce document les complète ; il n’écrase pas leur instantané antérieur.

## Vérification de l’état courant

Les fonctions du jeu ont été évaluées sur **30 chapitres**, **98 étapes** (**100 états avec les variantes du filet occupé**) et **38 panoramas de revue**. Les **4 cinématiques** ont **5 déclencheurs par chapitre**, examinés sur **15 échantillons temporels**. Les chapitres sélectionnent 93 PNG, les cinématiques 7 ; l’union contient 99 fichiers distincts. La revue ne donne pas une mission supplémentaire. Le navigateur n’est pas piloté par ce rapport ; les preuves QA doivent être lues dans leurs reçus séparés.

| Contrôle | Résultat |
|---|---|
| PNG sans entrée manifeste | — |
| Hashes non conformes | — |
| Dimensions non conformes | — |
| Nouveaux PNG sans provenance | — |
| IDs demandés mais indisponibles/bloqués au rendu | — |
| Fichiers réservés à la galerie | `dillon-wounded`, `hunter-wristbomb-open` |
| PNG non sélectionnés en chapitre ou cinématique | `dillon-wounded`, `hunter-wristbomb-open` |

## Nouveaux fichiers et raccords

Les liens pointent vers les PNG natifs. La provenance contient les références, le prompt et les limites de reconstruction. Un ID sélectionné peut être hors caméra ou soumis à une condition de vie.

| PNG | Pixels | Raccord par chapitre ou cinématique | Limites |
|---|---|---|---|
| [anna-extraction-seated](../assets/anna-extraction-seated.png) · [provenance](../art-source/anna-extraction-seated.json) | 1024 × 1536 RGBA | `H16` | Le plan 639 documente le visage et l’expression, pas les jambes; la pose assise utilise la tenue tardive du sprite déjà présent. Pose fixe; les gestes et l’embarquement restent à dessiner. |
| [blast-aftermath-background](../assets/blast-aftermath-background.png) · [provenance](../art-source/blast-aftermath-background.json) | 1672 × 941 RGB | `H16` | Fond statique reconstruit, correspondant au cadrage du plan 637; le personnage est rendu séparément. La géométrie des zones hors champ et la fumée animée ne sont pas couvertes. |
| [blast-mushroom-background](../assets/blast-mushroom-background.png) · [provenance](../art-source/blast-mushroom-background.json) | 1672 × 941 RGB | cinématique : `blast-panorama` | The film view is framed by a helicopter window; the removed frame margins are reconstructed as continuous distant landscape. Cloud silhouette, haze and ridge relationships are reference-guided, but individual smoke curls and landscape geometry are not measured 1:1. One static distant aftermath panorama; the flash, expanding shockwave and growth of the cloud are not animated by this image. |
| [boar](../assets/boar.png) · [provenance](../art-source/boar.json) | 1774 × 887 RGBA | `H09` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [camp-metal-drum](../assets/camp-metal-drum.png) · [provenance](../art-source/camp-metal-drum.json) | 1024 × 1536 RGBA | `H05`, `P02` | The source shows partly obscured cylindrical storage drums near a camp hut; the unobstructed silhouette, top surface and seam details are reconstructed. The material is interpreted from its appearance; the precise barrel type, capacity and contents are not verifiable. Replaces the proposed camp-fuel-can because an identifiable jerrycan was not established in the inspected stills. Do not label its contents as fuel. |
| [camp-office-background](../assets/camp-office-background.png) · [provenance](../art-source/camp-office-background.json) | 1672 × 941 RGB | cinématique : `camp-office-insert` | Le plan185 montre la pièce en partie cachée par des personnages; le volume dégagé et le sol sont une reconstruction conservatrice. Les papiers sont un composant du fond; ce panorama ne produit ni document lisible autonome ni animation de fouille. |
| [camp-palm-screen](../assets/camp-palm-screen.png) · [provenance](../art-source/camp-palm-screen.json) | 1536 × 1024 RGBA | `H05`, `P02` | The screen is partly obscured by actors and hut framing in the source; unobstructed leaf overlap, complete panel dimensions and supports are reconstructed. Single static environment prop, not an animated or destructible state. The screen is a palm-leaf panel; it must not be presented as a verified standalone fence measured 1:1. |
| [camp-satchel](../assets/camp-satchel.png) · [provenance](../art-source/camp-satchel.json) | 1706 × 922 RGBA | `H05`, `P02` | Projection et parties derrière les mains reconstruites depuis une capture partielle. Le marquage de l’indicateur et l’intérieur du sac ne sont pas certifiés; une pose fixe seule est produite. |
| [camp-water-pump](../assets/camp-water-pump.png) · [provenance](../art-source/camp-water-pump.json) | 1536 × 1024 RGBA | `H05`, `P02` | Vue adaptée au sprite à partir du photogramme 133 ; dessous et faces masquées reconstruits avec retenue. État statique inactif : écoulement, tuyau prolongé et courroie externe demandent des couches ou états distincts. Fidélité visuelle guidée par la référence, sans validation artistique humaine ni certification 1:1. |
| [camp-wood-crate](../assets/camp-wood-crate.png) · [provenance](../art-source/camp-wood-crate.json) | 1923 × 818 RGBA | `H05` | The source confirms several olive-gray storage crates in the camp office; construction joins, lid closure and hidden faces are reconstructed. Film stenciling is too small to transcribe reliably and is deliberately omitted. Contents and exact ammunition designation are unverified; use as a generic camp storage crate. |
| [coastal-rowboat](../assets/coastal-rowboat.png) · [provenance](../art-source/coastal-rowboat.json) | 2172 × 724 RGBA | `A01` | The distant arrival still verifies the coastal boat silhouette and muted colors; complete empty interior, benches, underside and unseen structure are reconstructed. The asset identifier is coastal-rowboat, but propulsion, boat maker and exact hull construction are unverified; no oars or outboard have been invented. Use as a background coastal prop with a scene water mask; the film does not show the entire dry hull. |
| [command-chair](../assets/command-chair.png) · [provenance](../art-source/command-chair.json) | 1199 × 1312 RGBA | `H01` | The foreground chair back is directly visible; the seat underside, full legs, stretchers and isolated right-facing orientation are reconstructed from its partially cropped film view. The chair's precise hidden construction and physical measurements are unverified. Single static chair prop; no sitting or breakage animation. |
| [commando-rappel](../assets/commando-rappel.png) · [provenance](../art-source/commando-rappel.json) | 1060 × 1484 RGBA | cinématique : `insertion-rappel` | Le plan060 ne permet pas d’identifier le commando ni les détails de sa tenue; la silhouette suspendue est adaptée sans nom d’acteur. Une pose fixe seulement : la descente est un déplacement de cette image dans le moteur, pas un cycle de gestes dessiné. |
| [dillon-wounded](../assets/dillon-wounded.png) · [provenance](../art-source/dillon-wounded.json) | 1024 × 1536 RGBA | Galerie uniquement | Premier rendu incorrect : bras droit intact tenant le MP5; exclu des scènes et remplacé par r2. Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [dillon-wounded-r2](../assets/dillon-wounded-r2.png) · [provenance](../art-source/dillon-wounded-r2.json) | 1024 × 1536 RGBA | `P07` | Silhouette corrigée pour le bras droit; occultation et absence de détail de blessure sont une adaptation non graphique, pas une copie 1:1 du plan. Bas du corps reconstruit, pose fixe et cadrage miroir éventuel à contrôler en scène. |
| [dog-tags-hopper](../assets/dog-tags-hopper.png) · [provenance](../art-source/dog-tags-hopper.json) | 1774 × 887 RGBA | `H03` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [duffel-bag](../assets/duffel-bag.png) · [provenance](../art-source/duffel-bag.json) | 1145 × 1374 RGBA | `A01` | Mac's arms and the crop hide the bottom and much of the carrying straps; full closed sack silhouette and resting pose are reconstructed. No exact manufacturer, capacity or canvas seam count can be established from the frame. One static dropped/placed bag prop; carried states need separate animation attachment. |
| [dutch-binoculars](../assets/dutch-binoculars.png) · [provenance](../art-source/dutch-binoculars.json) | 1536 × 1024 RGBA | `H04` | Parties masquées par les mains de Dutch et dessous du boîtier reconstruits avec retenue depuis les photogrammes 118/122/124. Objet statique indépendant, sans animation de prise en main. Modèle fabricant exact non attribué faute de marquage lisible ; silhouette et matériaux seuls sont ancrés aux références. |
| [dutch-explosive-arrow](../assets/dutch-explosive-arrow.png) · [provenance](../art-source/dutch-explosive-arrow.json) | 2172 × 724 RGBA | `H14`, `H15`, `P12` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [dutch-extraction-seated](../assets/dutch-extraction-seated.png) · [provenance](../art-source/dutch-extraction-seated.json) | 1024 × 1536 RGBA | `H16` | Pose assise entière et position des mains/jambes reconstruites depuis le gros plan final; le visage et l’état sali suivent le plan 640. Une seule pose fixe; ni animation de montée à bord ni validation artistique humaine 1:1. |
| [dutch-improvised-spear](../assets/dutch-improvised-spear.png) · [provenance](../art-source/dutch-improvised-spear.json) | 1774 × 887 RGBA | `H14`, `H15`, `P12` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [dutch-torch](../assets/dutch-torch.png) · [provenance](../art-source/dutch-torch.json) | 1024 × 1536 RGBA | `H14`, `H15`, `P12` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [extraction-pilot](../assets/extraction-pilot.png) · [provenance](../art-source/extraction-pilot.json) | 1024 × 1536 RGBA | `H16` | Film frame 633 only shows the head and upper torso: seated legs, trousers, boots and relaxed hands are conservative reconstructions. Helmet, sunglasses, microphone and face are reference-guided; likeness and canonical 1:1 fidelity have not been human validated. Single static seated candidate only; no speech, head-turn or piloting animation is supplied. |
| [fern-cluster](../assets/fern-cluster.png) · [provenance](../art-source/fern-cluster.json) | 1774 × 887 RGBA | `H02`, `H03`, `H04`, `H06`, `H07`, `H08`, `H10`, `H11`, `H12`, `P01`, `P03`, `P04`, `P05`, `P07`, `P08`, `P09`, `P11` | The reference confirms long feather-like fronds in the jungle understory, but their botanical species is not established; fern-cluster is a gameplay asset identifier. The isolated root crown, number and full arrangement of fronds are reconstructed because the plants overlap the wider set. Single still vegetation cluster; wind and collision states remain runtime adaptations. |
| [final-rock-shelter](../assets/final-rock-shelter.png) · [provenance](../art-source/final-rock-shelter.json) | 2172 × 724 RGBA | `H14`, `H15`, `P12` | Projection latérale et extrémités du rocher/racines reconstruites depuis vues rapprochées; le passage reprend le motif naturel observé. Support visuel du piège; son image ne crée pas implicitement une nouvelle collision ni une mécanique. |
| [green-blood-leaf](../assets/green-blood-leaf.png) · [provenance](../art-source/green-blood-leaf.json) | 1774 × 887 RGBA | `H08` | The source directly shows fluorescent yellow-green fluid on a large broad leaf after the barrage, with Anna and Dillon behind it. The full lower leaf contour and stem are outside or obscured in the shot and reconstructed for the isolated prop. The blood pattern is a drawn adaptation of the observed smear, not a pixel-identical film frame or an animated fluid simulation. |
| [guerrilla-hut-burned](../assets/guerrilla-hut-burned.png) · [provenance](../art-source/guerrilla-hut-burned.json) | 1774 × 887 RGBA | `H05`, `H06`, `P02` | État de dégâts jouable dérivé de la hutte existante ; répartition précise des brûlures et ouvertures reconstruite, non transcrite depuis un seul plan. Les photogrammes 145/147 confirment les incendies du camp, mais ne documentent pas toutes les faces de cette hutte. Image statique sans flammes ni fumée ; ces effets restent des couches séparées. |
| [hanging-vines](../assets/hanging-vines.png) · [provenance](../art-source/hanging-vines.json) | 1024 × 1536 RGBA | `H02`, `H03`, `H04`, `H06`, `H07`, `H08`, `H10`, `H11`, `H12`, `P01`, `P03`, `P04`, `P05`, `P07`, `P08`, `P09`, `P11` | Thin hanging lianas are directly visible on and around the tree in the film frame. Number, grouping, complete lengths and unseen ends are reconstructed to make one independent environment prop. The static prop is not evidence that these exact four vines occur together in the film; sway is a runtime adaptation. |
| [helicopter-bench-seat](../assets/helicopter-bench-seat.png) · [provenance](../art-source/helicopter-bench-seat.json) | 2172 × 724 RGBA | `H16` | Support d’assise reconstitué pour la composition de la cabine; sa structure complète n’est pas visible dans les références du film. Accessoire du jeu compatible avec les matériaux observés, sans certification de géométrie Bell 212 ni 1:1. |
| [helicopter-cabin-background](../assets/helicopter-cabin-background.png) · [provenance](../art-source/helicopter-cabin-background.json) | 1672 × 941 RGB | `H16` | Wide empty cabin is reconstructed from three close-up film frames; hidden geometry, floor and seat extents are inferred. Film materials and palette guide this static candidate; geometric and canonical 1:1 fidelity has not been validated. Background is a single opaque painted frame; no cabin motion or parallax layers are supplied. |
| [helicopter-insertion-background](../assets/helicopter-insertion-background.png) · [provenance](../art-source/helicopter-insertion-background.json) | 1672 × 941 RGB | `H01` | Cabine latérale entière reconstruite depuis un plan partiel à éclairage rouge; la topologie complète du Bell 212 n’est pas attestée par ce plan. Décor statique de vol avec bench pour poses séparées; pas de capture officielle embarquée dans le jeu. |
| [hunter-biomask-existing-v62](../assets/hunter-biomask-existing-v62.png) · [provenance](../art-source/hunter-biomask-existing-v62.json) | 1254 × 1254 RGBA | `H15`, `P12` | Reused V62 source is an existing project reference reconstruction, not an official extracted Predator: Hunting Grounds asset and not a newly certified film original. Recognizable Jungle Hunter mask silhouette, round crown, dark eye mesh and three lateral lenses; product-like three-quarter view and material grain are reconstructed. No back surface, detached breathing tubes or film-accurate removal motion is supplied. This is only a static prop candidate after the mask is removed. The separately attempted new hunter-biomask-detached generation produced no PNG after a tool block. Reuse of this pre-existing asset does not assert that the blocked generation succeeded. |
| [hunter-trophy-skulls](../assets/hunter-trophy-skulls.png) · [provenance](../art-source/hunter-trophy-skulls.json) | 1754 × 897 RGBA | `P11` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [hunter-wristbomb-open](../assets/hunter-wristbomb-open.png) · [provenance](../art-source/hunter-wristbomb-open.json) | 1402 × 1122 RGBA | Galerie uniquement | Charnière du couvercle trop près du bord supérieur; remplacé au rendu par hunter-wristbomb-open-r2. Conservé pour provenance; aucune seconde pièce d’équipement ni animation. |
| [hunter-wristbomb-open-r2](../assets/hunter-wristbomb-open-r2.png) · [provenance](../art-source/hunter-wristbomb-open-r2.json) | 1402 × 1122 RGBA | `H15`, `P12` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [insertion-canopy-background](../assets/insertion-canopy-background.png) · [provenance](../art-source/insertion-canopy-background.json) | 1672 × 941 RGB | cinématique : `insertion-rappel` | Le fond reprend le cadrage vers le ciel du plan060; les surfaces masquées par l’hélicoptère et les cordes sont reconstruites. Plan fixe indépendant; vent et évolution d’éclairage ne sont pas dessinés image par image. |
| [mac-minigun](../assets/mac-minigun.png) · [provenance](../art-source/mac-minigun.json) | 1024 × 1536 RGBA | `H08`, `P05` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [mac-razor](../assets/mac-razor.png) · [provenance](../art-source/mac-razor.json) | 1024 × 1536 RGBA | `H09` | The close-up directly verifies a dark blue disposable T-shaped razor with a ribbed plastic handle and the back of a rectangular head. Mac's hand hides the handle end; complete handle length and hidden molded details are reconstructed. Brand, exact manufacturer, blade count and internal blade geometry are not established. Independent prop only; no artificial hand attachment or shaving animation. |
| [medical-kit-open](../assets/medical-kit-open.png) · [provenance](../art-source/medical-kit-open.json) | 1713 × 918 RGBA | `P05` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [orbital-earth-background](../assets/orbital-earth-background.png) · [provenance](../art-source/orbital-earth-background.json) | 1672 × 941 RGB | cinématique : `orbital-prologue` | The original film framing is adapted to a continuous empty game background; fine cloud formations and individual star positions are not pixel-identical. The spacecraft and luminous descending object are deliberately absent from this background so the runtime can layer them separately. Frames004–005 do not establish a detailed capsule hull. No orbital-entry-capsule PNG is generated; the descending light remains a procedural screen effect. |
| [orbital-hunter-ship](../assets/orbital-hunter-ship.png) · [provenance](../art-source/orbital-hunter-ship.json) | 1713 × 918 RGBA | cinématique : `orbital-prologue` | The film vessel is moving and softened by motion/optical effects; cleaned outer edges and fine hull markings are reconstructed. Only the observed screen projection is represented. Hidden faces, internal layout, dimensional measurements and front/rear conventions are not validated. The sprite is a static candidate; flight and capsule/light release are runtime movement/effect work. |
| [poncho-wounded](../assets/poncho-wounded.png) · [provenance](../art-source/poncho-wounded.json) | 1024 × 1536 RGBA | `H09`, `H10`, `H11`, `H12`, `P09` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [sandbag-barricade](../assets/sandbag-barricade.png) · [provenance](../art-source/sandbag-barricade.json) | 2172 × 724 RGBA | `H05`, `P02` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [spike-trap](../assets/spike-trap.png) · [provenance](../art-source/spike-trap.json) | 2172 × 724 RGBA | `H14`, `H15`, `P12` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |
| [trap-net-occupied](../assets/trap-net-occupied.png) · [provenance](../art-source/trap-net-occupied.json) | 1312 × 1199 RGBA | `H09`, `P06` | Les plans432–433 montrent une masse camouflée déformant le filet; le contour complet et ses points de suspension sont adaptés pour le jeu. Le scintillement de camouflage, la déformation et la rupture restent des transitions moteur; cette image fournit un état fixe supplémentaire. |
| [trap-net-torn](../assets/trap-net-torn.png) · [provenance](../art-source/trap-net-torn.json) | 1839 × 855 RGBA | `H09`, `P06` | Projection de jeu reconstruite; détails hors champ et disposition complète non certifiés 1:1. Pose fixe; aucun mouvement dessiné image par image. |

## Les 26 séquences

Les raccords complets, étapes indexées à zéro et alias des 246 concepts sont dans le JSON compagnon. Le tableau montre les ajouts sélectionnés depuis le précédent instantané et le travail qui reste.

| Séquence | Chapitres et cinématiques | Ajouts sélectionnés | État et limites |
|---|---|---|---|
| 01. Prologue orbital | cinématique : `orbital-prologue` | `orbital-earth-background`, `orbital-hunter-ship` | **cinematic-partial** — Un fond Terre/étoiles et un vaisseau isolé sont raccordés au prologue orbital. La coque est reconstituée depuis des plans flous ; capsule et traînée sont des effets procéduraux, sans sprite de capsule détaillée ni animation dessinée. |
| 02. Approche de la baie et atterrissage | `A01`, `A02` | `coastal-rowboat`, `duffel-bag` | **partial** — Le Bell 212 et la côte ont des sprites candidats ; une barque est indépendante si présente. Rotor, pilotage, embarquement et dimensions métriques de la baie restent à réaliser ou confirmer. |
| 03. Civils et abri côtier | `A02` | — | **partial** — Un adulte et un jeune dans le poste côtier ; autres figurants, pose assise et abri côtier exact restent à produire. |
| 04. Équipe civile et transfert en jeep | `A01`, `A02` | `coastal-rowboat`, `duffel-bag` | **partial** — Les tenues civiles et le transfert ont des poses fixes. Un sac indépendant peut accompagner la scène ; marches, gestes, portage et entrée dans la jeep restent incomplets. |
| 05. Poste de Phillips et briefing | `H01` | `command-chair` | **partial** — Le poste a un fond, une table et une chaise si sélectionnée. Carte, photos, ventilateur et échanges animés restent distincts. |
| 06. Vol nocturne et insertion | `H01`; cinématique : `insertion-rappel`; revue : `L02` | `commando-rappel`, `helicopter-insertion-background`, `insertion-canopy-background` | **condensed** — Le vol dispose d’un fond de cabine rouge, puis d’un insert de rappel avec un fond de canopée et une silhouette indépendante. Le déplacement est calculé par le moteur ; équipage assis, mitrailleur de porte, poses articulées et séries dédiées à chaque commando restent absents. |
| 07. Épave suspendue dans la canopée | `H02` | `fern-cluster`, `hanging-vines` | **partial** — Épave dédiée et équipe de combat. Placement dans la canopée, fouille et poses d’inspection restent à valider. |
| 08. Découverte de l'équipe précédente | `H03` | `dog-tags-hopper`, `fern-cluster`, `hanging-vines` | **partial** — Les plaques de Hopper sont maintenant un prop distinct si sélectionnées ci-dessous. Corps suspendus, réaction et pose d’inspection restent absents ou partiels. |
| 09. Observation du camp de guérilla | `H04`; revue : `L08` | `dutch-binoculars`, `fern-cluster`, `hanging-vines` | **partial** — Les jumelles sont un détail dédié de reconnaissance. La pose d’observation, les photographies et la vue exacte du camp depuis la crête restent à compléter. |
| 10. Assaut du camp | `H05`, `P02`; revue : `L09`, `L11` | `camp-metal-drum`, `camp-palm-screen`, `camp-satchel`, `camp-water-pump`, `camp-wood-crate`, `guerrilla-hut-burned`, `sandbag-barricade` | **partial** — Pompe, sacs, sacoche, caisses et écran végétal complètent le camp selon les fichiers disponibles. La courroie est une liaison procédurale attachée au pickup et à la pompe ; elle ne fournit pas une transmission simulée. Intérieurs, otages et variantes de figurants restent incomplets. |
| 11. Dillon, documents et capture d'Anna | `H06`, `P02`; cinématique : `camp-office-insert` | `camp-metal-drum`, `camp-office-background`, `camp-palm-screen`, `camp-satchel`, `camp-water-pump`, `fern-cluster`, `guerrilla-hut-burned`, `hanging-vines`, `sandbag-barricade` | **condensed** — Une hutte brûlée fixe et un insert de bureau sont disponibles. Les papiers font partie du fond et ne sont pas lisibles ou manipulables. État en flammes, fumées, fouille et comportements thermiques ne sont pas des animations réalisées. |
| 12. Marche et progression vers l'extraction | `H06`, `H07`; revue : `L04`, `L13` | `fern-cluster`, `guerrilla-hut-burned`, `hanging-vines` | **condensed** — Progression en jungle et personnages ; rivière initiale en revue seulement, sans pose de marche ni relief spécifique continu. |
| 13. Fuite d'Anna et embuscade Hawkins | `H07`, `P03` | `fern-cluster`, `hanging-vines` | **partial** — Objectifs poursuite/attaque et Anna/Hawkins raccordés ; course, chute, enlèvement et réfraction du Hunter restent à réaliser. |
| 14. Attaque de Blain et tir de suppression | `H08`, `P04`, `P05`; revue : `L15` | `fern-cluster`, `green-blood-leaf`, `hanging-vines`, `mac-minigun`, `medical-kit-open` | **partial** — Mac dispose d’une pose de M134 si demandée dans les étapes ci-dessous. Mort de Blain, corps couvert, feu animé et végétation pulvérisée restent à réaliser. |
| 15. Soins du Jungle Hunter | `P05`; revue : `L19` | `anna-captured`, `dutch-hunt`, `fern-cluster`, `hanging-vines`, `jungle-background`, `jungle-hunter`, `mac-minigun`, `medical-kit-open` | **partial** — Le kit ouvert est un prop et une interaction de soins facultative raccordés à P05 après l’étape initiale. Il ne reproduit pas toute la séquence filmée de traitement ni une animation de soin. |
| 16. Bivouac et défense nocturne | `H09`; revue : `L17` | `boar` | **condensed** — Un sanglier couché fixe représente l’animal après l’incident. Garde animée, mouvement d’alarme, périmètre et prélèvement du corps restent incomplets. |
| 17. Construction du piège | `H09` | — | **partial** — Le filet collectif reste un prop fixe. La construction au jour, les nœuds, le déclencheur caché et le mécanisme collectif ne sont pas animés. Le piège à pieux final reste un autre objet. |
| 18. Déclenchement et évasion | `H09`, `P06` | `mac-razor`, `poncho-wounded`, `trap-net-occupied`, `trap-net-torn` | **partial** — Les états de filet occupé et déchiré, ainsi que Poncho blessé, ajoutent des poses fixes distinctes. La capture et la libération changent d’état dans le moteur ; mouvement des mailles, tronc collectif, impact et soutien physique de Poncho restent incomplets. |
| 19. Poursuite de Mac et Dillon | `H10`, `P07`; revue : `L21`, `L22` | `dillon-wounded-r2`, `fern-cluster`, `hanging-vines`, `poncho-wounded` | **partial** — Une pose de Dillon blessé peut suivre le plasma. La poursuite accroupie, les tirs/gestes successifs, le laser et les couverts exacts ne deviennent pas des animations. |
| 20. Tronc au-dessus du ravin et dernier combat Billy | `H11`, `P08`, `H12`, `P09`; revue : `L24` | `fern-cluster`, `hanging-vines`, `poncho-wounded` | **partial** — Le tronc de ravin et Billy défi sont présents ; Poncho blessé ajoute un état fixe. Le soutien par Dutch/Anna, le transport, le corps à terre et la profondeur précise du ravin restent à compléter. |
| 21. Chute, eau et camouflage défaillant | `H13`, `P10`; revue : `L27` | — | **partial** — Cascade, rive, boue et tenue mouillée/gilet sélectionnés ; chute, nage, éclaboussures et panne électrique du camouflage restent à faire. |
| 22. Préparation des pièges de Dutch | `H14`, `P11`; revue : `L29`, `L30` | `dutch-explosive-arrow`, `dutch-improvised-spear`, `dutch-torch`, `fern-cluster`, `final-rock-shelter`, `hanging-vines`, `hunter-trophy-skulls`, `spike-trap` | **partial** — Torche, flèche, lance, rack à pieux et trophées ajoutent des props selon les fichiers réellement disponibles ci-dessous. Arc absent après blocage de génération ; fabrication, liens et poses d’usage restent incomplets. |
| 23. Chasse nocturne finale | `H15`, `P12`; revue : `L31`, `L32` | `dutch-explosive-arrow`, `dutch-improvised-spear`, `dutch-torch`, `final-rock-shelter`, `spike-trap` | **partial** — Les armes improvisées et l’abri rocheux disponibles sont des images fixes. Aucun cycle d’attaque, projectile animé fidèle ou feu/plasma dessiné n’est réalisé par leur présence. |
| 24. Démasquage et corps-à-corps | `H15`, `P12`; revue : `L34` | `dutch-explosive-arrow`, `dutch-improvised-spear`, `dutch-torch`, `final-rock-shelter`, `hunter-biomask-existing-v62`, `spike-trap` | **partial** — La pose du Hunter démasqué et le contrepoids restent fixes. Un masque V62 existant est réemployé comme prop posé, sans nouvelle génération ; retrait du masque/tubes, mêlée, chute et immobilisation restent incomplets. |
| 25. Compte à rebours et explosion | `H15`, `P12`; cinématique : `blast-panorama`; revue : `L35` | `blast-mushroom-background`, `dutch-explosive-arrow`, `dutch-improvised-spear`, `dutch-torch`, `final-rock-shelter`, `hunter-biomask-existing-v62`, `hunter-wristbomb-open-r2`, `spike-trap` | **partial** — Le bracelet ouvert r2 est un prop fixe ; la première sortie est conservée en galerie. Ses glyphes ne constituent pas un décompte animé. Un panorama fixe du champignon suit la fin de H15 ou P12 ; expansion de l’explosion, onde volumétrique et point de vue du cockpit ne sont pas réalisés par ce fond. |
| 26. Extraction finale | `H16` | `anna-extraction-seated`, `blast-aftermath-background`, `dutch-extraction-seated`, `extraction-pilot`, `helicopter-bench-seat`, `helicopter-cabin-background` | **partial** — Cabine diurne, pilote, Dutch et Anna assis, banquette et fond après explosion complètent l’extraction selon le routage présent. Les parties masquées sont reconstruites ; ces poses ne réalisent pas l’embarquement ou l’envol animés. |

## Concepts : évolution sans pourcentage de complétion

Les 246 identifiants sont des concepts, composants et états, avec recoupements entre scènes. Une image peut servir plusieurs concepts et un concept peut demander plusieurs images. Les catégories ci-dessous ne s’additionnent donc pas en un taux de fidélité.

| Relation | Avant | Maintenant |
|---|---:|---:|
| PNG fixe dédié | 39 | 75 |
| Composant peint | 26 | 33 |
| Substitut partiel | 76 | 69 |
| Procédural partiel | 12 | 15 |
| Pas de ressource spécifique | 93 | 54 |

### Correspondances mises à jour

| Concept | Fichiers associés | Relation / limites |
|---|---|---|
| `anna_survivor` | `anna-extraction-seated` | PNG fixe dédié — Anna assise dans un état fixe d’extraction ; pose et proportions masquées restent reconstituées. |
| `barques_cotieres` | `coastal-rowboat` | PNG fixe dédié — Une barque côtière isolée ; flotte complète, flottaison et transport non animés. |
| `boar` | `boar` | PNG fixe dédié — Sanglier couché fixe après l’incident ; aucun cycle de déplacement. |
| `boar_disturbance` | `boar` | Substitut partiel — L’animal couché ne réalise pas son mouvement dans le périmètre ni la réaction du groupe. |
| `burned_camp` | `guerrilla-hut-burned` | Substitut partiel — Une hutte brûlée ne représente pas tout le camp détruit ni sa fumée. |
| `cabin_red_light` | `helicopter-insertion-background` | Composant peint — Éclairage rouge peint dans le fond ; lampe autonome et cycle lumineux absents. |
| `camp_palapa_burning` | `guerrilla-hut-burned` | Substitut partiel — État brûlé disponible ; ni flammes ni combustion animée dans cette image. |
| `camp_palapa_damaged` | `guerrilla-hut-burned` | PNG fixe dédié — Hutte abîmée/brûlée fixe dérivée du modèle existant ; dommages hors champ reconstruits. |
| `capsule_descente` | — | Procédural partiel — Point lumineux lointain tracé par le moteur pendant le prologue. Aucun PNG de capsule, aucune coque détaillée ou géométrie interne inventée ; silhouette physique non vérifiable dans les captures. |
| `dillon_last_stand` | `dillon-hunt`, `dillon-wounded-r2` | Substitut partiel — Deux états fixes disponibles ; dernier tir, mêlée et chute ne sont pas dessinés image par image. |
| `dillon_wounded` | `dillon-wounded-r2` | PNG fixe dédié — Pose blessée distincte après plasma ; transition, mouvement du bras et attaque finale ne sont pas animés. |
| `distant_mushroom_cloud` | `blast-mushroom-background` | PNG fixe dédié — Fond fixe du champignon lointain guidé par la référence 635 ; le raccord temporel du moteur ne produit ni expansion volumétrique ni dynamique physique fidèle. |
| `documents` | `camp-office-background` | Composant peint — Papiers peints dans le bureau, visibles dans l’insert de H06. Ils ne constituent pas des documents autonomes, lisibles ou manipulables, ni une scène intérieure de caserne distincte. |
| `dog_tags` | `dog-tags-hopper` | PNG fixe dédié — Plaques distinctes guidées par le gros plan ; marquages secondaires peu lisibles non certifiés. |
| `duffel_bags` | `duffel-bag` | PNG fixe dédié — Un sac de voyage autonome ; gestes de portage, nombre et répartition exacte du film non validés. |
| `dutch_exhausted` | `dutch-extraction-seated` | PNG fixe dédié — Dutch assis dans un état fixe d’extraction ; bas du corps reconstitué et aucun cycle d’embarquement. |
| `etoiles` | `orbital-earth-background` | Composant peint — Étoiles peintes dans le fond orbital ; aucune couche stellaire indépendante ni astrométrie filmée vérifiée. |
| `explosive_arrow` | `dutch-explosive-arrow` | PNG fixe dédié — Flèche isolée fixe guidée par capture. Prop extérieur, sans trajectoire/impact animé. |
| `explosive_satchel` | `camp-satchel` | PNG fixe dédié — Prop de sacoche extérieur attaché au plateau du pickup avant assaut ; aucun mécanisme réel ou cycle de manipulation. |
| `fern_cluster` | `fern-cluster` | PNG fixe dédié — Touffe de fougères reconstituée ; espèce botanique et copie métrique d’une plante non confirmées. |
| `fire_arrow` | `dutch-explosive-arrow` | Substitut partiel — Flèche éteinte disponible ; variante enflammée et cycle de tir restent distincts. |
| `fire_torch` | `dutch-torch` | PNG fixe dédié — Torche isolée fixe ; feu peint, aucun cycle de flamme ou pose de portage animée. |
| `green_blood_leaf` | `green-blood-leaf` | PNG fixe dédié — Feuille portant du sang vert, image fixe guidée par capture ; écoulement et gouttes non animés. |
| `hanging_lianas` | `hanging-vines` | PNG fixe dédié — Lianes pendantes isolées ; mouvement et positions exactes de chaque scène non validés. |
| `hanging_vines` | `hanging-vines` | Substitut partiel — Lianes réutilisables depuis un autre plan de jungle ; raccord précis de la chasse nocturne non certifié. |
| `healing_tool` | `medical-kit-open` | Composant peint — Outil visible dans le plateau ; prise en main, application et état séparé non réalisés. |
| `huey_cabin_interior` | `helicopter-insertion-background` | PNG fixe dédié — Panorama rouge de l’insertion, distinct de la cabine finale ; autres angles, occupants et géométrie métrique à compléter. |
| `huey_cabin_interior_day` | `helicopter-cabin-background` | PNG fixe dédié — Cabine vide reconstruite à partir de trois gros plans finaux. Géométrie complète, sièges et sol ne sont pas attestés 1:1. |
| `hunter_biomask_detached` | `hunter-biomask-existing-v62` | PNG fixe dédié — PNG V62 préexistant réemployé comme masque posé ; reconstruction du projet en vue trois quarts, non extraite de PHG, sans dos/tubes ni retrait animé. La tentative de nouvelle génération est restée bloquée sans sortie. |
| `hunter_trophy_skull` | `hunter-trophy-skulls` | PNG fixe dédié — Ensemble de trois crânes proprement exposés ; pose de prise, nettoyage et faces masquées non validées. |
| `jungle_departure` | `jungle-background` | Substitut partiel — Fond jungle générique et Huey en extérieur ; envol final, cockpit et mouvement aérien restent à réaliser. |
| `jungle_hunter_net` | `trap-net-occupied` | PNG fixe dédié — Hunter et mailles composés dans une image fixe de filet occupé. La capture, la déchirure et la sortie restent des transitions du moteur, sans animation dessinée image par image. |
| `jungle_hunter_wounded` | `jungle-hunter` | Substitut partiel — Pose standard du Hunter ; l’état blessé, emprisonné ou mouillé demandé reste non produit. |
| `mac_minigun` | `mac-minigun` | PNG fixe dédié — Mac avec M134 dans une pose fixe dédiée. Rotation des canons, recul et tir image par image restent à produire. |
| `mac_razor` | `mac-razor` | PNG fixe dédié — Rasoir de Mac indépendant ; main, passage sur la joue et mouvement non animés. |
| `medical_kit_open` | `medical-kit-open` | PNG fixe dédié — Kit ouvert fixe. Interaction de soin raccordée ; gestes et fermeture/ouverture animés non réalisés. |
| `medical_tools` | `medical-kit-open` | Composant peint — Outils peints dans le kit ; pas de sprites autonomes ni manipulation animée. |
| `net_ropes` | `trap-net`, `trap-net-torn` | Composant peint — Cordages peints dans les deux états de filet, sans composant autonome ni simulation de maille. |
| `net_torn` | `trap-net-torn` | PNG fixe dédié — Filet déchiré distinct ; occupation du filet, déchirure et transition restent non animées. |
| `net_trap` | `trap-net` | PNG fixe dédié — Filet entier fixe ; un état déchiré séparé existe désormais, sans cycle de capture/évasion. |
| `palm_screens` | `camp-palm-screen` | PNG fixe dédié — Écran végétal isolé ; une façade partielle ne valide pas tout le bâtiment. |
| `pickup_belt_drive` | `guerrilla-pickup`, `camp-water-pump` | Procédural partiel — Deux brins sont dessinés entre les ancrages du pickup et de la pompe. Liaison visuelle calculée, sans sprite indépendant, rotation ni transmission simulée. |
| `pilot` | `extraction-pilot` | PNG fixe dédié — Pilote final assis guidé par frame633. Jambes, mains et bottes reconstruites hors champ ; pose fixe. |
| `poncho_down` | `poncho-wounded` | Substitut partiel — Pose blessée disponible ; elle ne réalise pas la chute finale ni un corps mort au sol. |
| `poncho_wounded` | `poncho-wounded` | PNG fixe dédié — Pose de blessure distincte. Soutien coordonné par Dutch/Anna, déplacement et mort restent des états séparés. |
| `radio_documents` | `camp-office-background` | Composant peint — Papiers peints dans le bureau de l’après-assaut ; ni radio indépendante attestée par ce fond ni documents lisibles/manipulation animée. |
| `red_glyph_countdown` | `hunter-wristbomb-open-r2` | Composant peint — Glyphes peints dans le bracelet ; aucune suite de glyphes temporellement exacte ni animation du décompte. |
| `rock_shelter` | `final-rock-shelter` | PNG fixe dédié — Abri rocheux indépendant guidé par référence ; volumes hors champ et collision métrique non validés. |
| `rope_descent` | `commando-rappel` | PNG fixe dédié — Un commando anonyme dans une pose fixe de rappel ; corde et déplacement raccordés par le moteur, sans cycle articulé ni série dédiée à chaque membre de l’équipe. |
| `sandbag_emplacement` | `sandbag-barricade` | PNG fixe dédié — Barricade fixe guidée par capture ; organisation exacte de tous les sacs et destruction non validées. |
| `slatted_chair` | `command-chair` | PNG fixe dédié — Chaise de commandement isolée ; géométrie cachée reconstruite et usage assis non animé. |
| `spear` | `dutch-improvised-spear` | PNG fixe dédié — Lance distincte guidée par le plan filmé ; portage, attaque et fabrication restent à animer. |
| `terre_limb` | `orbital-earth-background` | PNG fixe dédié — Terre et limbe peints depuis la référence orbitale ; planète statique, projection globale et géométrie hors champ reconstituées. |
| `trainee_entree_atmosphere` | — | Procédural partiel — Court trait lumineux calculé par le moteur avec le point de descente. Ce rendu est un effet procédural et ne fournit pas une série dessinée de rentrée atmosphérique. |
| `vaisseau_jungle_hunter_exterieur` | `orbital-hunter-ship` | PNG fixe dédié — Silhouette extérieure isolée depuis deux plans flous ; détails de coque et faces cachées reconstitués. Le mouvement de cinématique ne crée pas des images d’animation dessinées. |
| `water_pump` | `camp-water-pump` | PNG fixe dédié — Pompe autonome fixe. Courroie externe dessinée par le moteur à partir des deux ancrages ; faces cachées, rotation, transmission et eau restent à réaliser ou valider. |
| `willys_pickup_pump` | `guerrilla-pickup`, `camp-water-pump` | Substitut partiel — Pickup et pompe séparés et liaison de courroie procédurale disponibles ; transmission, animation et disposition filmée métrique non validées. |
| `wood_arrows` | `dutch-explosive-arrow` | Substitut partiel — Une flèche précise est disponible ; faisceau, autres variantes et fabrication ne sont pas produits. |
| `wood_crates` | `camp-wood-crate` | PNG fixe dédié — Une caisse en bois distincte ; elle ne valide pas toutes les caisses ni leur contenu. |
| `wrist_device_open` | `hunter-wristbomb-open-r2` | PNG fixe dédié — Bracelet ouvert r2 fixe. Première sortie conservée en galerie en raison du cadrage ; pas de séquence d’ouverture. |

### Ressources hors des alias originels

`blast-aftermath-background`, `camp-metal-drum`, `dillon-wounded`, `dutch-binoculars`, `helicopter-bench-seat`, `hunter-wristbomb-open`, `insertion-canopy-background`, `spike-trap`.

Les ressources sans alias exact restent listées séparément : les jumelles ne clôturent pas les photographies, le rack du duel ne clôture pas les piquets du piège collectif, un fût ne clôture pas un jerrican, et un fond après explosion ne réalise pas l’onde de choc animée.

## Générations sans fichier

Le registre [GENERATION_BLOCKS_CONTINUATION_20261205.json](GENERATION_BLOCKS_CONTINUATION_20261205.json) conserve les demandes de cette continuation qui n’ont produit aucun fichier. `claymore-prop` reste absent ; il n’est pas assimilé à un autre accessoire.

- `dutch-improvised-bow` : demande bloquée par le générateur, aucun PNG produit. Le candidat `improvised_bow` reste ouvert.
- `hunter-biomask-detached` : sortie bloquée par le générateur, aucun PNG produit. Le fichier distinct `hunter-biomask-existing-v62` reprend ensuite un masque déjà présent dans le dépôt, avec origine et hash conservés ; ce réemploi fixe ne constitue pas une réussite de la génération bloquée.

Ces tentatives historiques et celles du registre courant ne sont pas comptées comme des images produites. Les ressources absentes restent à compléter.

## Limites

- Ce rapport exécute les sélecteurs de source et inspecte fichiers/manifeste. Il ne pilote pas le navigateur ; les vérifications de jeu sont conservées dans les reçus QA séparés.
- Les requêtes d’acteurs reflètent les branches de drawActors et les décès imposés par les étapes ; leur présence à l’écran dépend aussi du cadrage, de la caméra et de l’état vivant. Un ID sélectionné ne prouve pas sa visibilité dans une capture particulière.
- Les 246 candidats décrivent des concepts, composants et états. Les alias ne créent aucun fichier supplémentaire et ne signifient pas que chaque candidat est terminé.
- Les PNG sont des poses/plans fixes. Déplacer, retourner, masquer, faire tourner ou changer de PNG dans le Canvas ne produit pas des frames dessinées de marche, nage, tir, blessure ou duel.
- Le sprite existant jungle-hunter reste une image composite dont le runtime sélectionne un rectangle de pose ; les autres silhouettes de l’image ne deviennent pas des frames animées déclarées.
- Aucune fidélité 1:1 certifiée : perspective latérale reconstruite, parties hors champ extrapolées et validation humaine artistique toujours à faire.
- Les 38 panoramas du carnet sont des vues de revue sans mission, acteurs ni progression. Leur existence ne signifie pas que 38 séquences sont jouables.
- Les effets muzzle/plasma/blast/hit, le camouflage par alpha et la surimpression thermique restent des approximations procédurales. Ils ne sont pas comptés comme PNG/VFX fidèles terminés.
- Les civils de la côte sont des props non ciblables soumis au drapeau onscreenVerified ; leur présence ne certifie pas chaque détail du costume.
- Les cabines d’insertion et d’extraction, la banquette et les poses assises sont des reconstructions guidées par des angles partiels. Leurs géométries masquées ne sont pas certifiées.
- Un objet de la préparation finale ne clôt pas le candidat homonyme d’une autre scène : les pieux du duel ne sont pas les piquets du piège collectif ; le pilote final ne remplace pas l’équipage de l’insertion.
- Le premier bracelet ouvert reste conservé mais gallery-only. Il ne constitue pas un second équipement actif ni une seconde animation.
- La première sortie Dillon blessé reste également conservée en galerie ; Dillon blessé r2 est la variante raccordée. Les deux fichiers ne constituent pas une animation.
- Le masque V62 provient d’une reconstruction déjà présente dans le projet. Sa copie exacte préserve la source ; elle ne certifie pas une provenance officielle PHG ou une conformité 1:1 au film.
- Les quatre cinématiques sont des raccords courts utilisant des images fixes, des déplacements calculés et un point/trait lumineux orbital. Elles ne constituent pas une copie animée du montage du film.

## Empreintes du code inspecté

| Source | SHA-256 |
|---|---|
| `src/art-runtime.mjs` | `8ee4dbc27d350d813f89a16fbb3ee4388cd016e9b30557088a7662369d399002` |
| `src/art-manifest.json` | `46e84168e6f38b43928125ac9f33e06db7cdae45bade30977747177c4bf7c396` |
| `src/game-data.json` | `fbb66b22b143c030df669cc1326f96e5f88b2e2783dabc9fadc2b5f5e256c81f` |
| `src/browser-engine.js` | `826bebab82dd04148f3c124ec037d1df77aff31e2a0708e20c0cc5c0a3dbcf1b` |

### Audits historiques préservés

| Document | SHA-256 inchangé |
|---|---|
| [FILM_SCENE_AUDIT_20261205.md](FILM_SCENE_AUDIT_20261205.md) | `29c543013216ec46014c8cfb712ce3da656ef444fd48ce60b0012a2736bac180` |
| [FILM_SCENE_AUDIT_20261205.json](FILM_SCENE_AUDIT_20261205.json) | `c16518259d71d02ac6496f6a2dd6a847d859ab74fa4125c90bceb990dc1a8c75` |
| [SCENE_COVERAGE_20261205.md](SCENE_COVERAGE_20261205.md) | `8fff0a734e67783d123c3eaea4292366a7050cbb35ea6ffc01c52a08df23572a` |
| [SCENE_COVERAGE_20261205.json](SCENE_COVERAGE_20261205.json) | `1ea83987485a7ddba3700b11fb77a06e6e91dd0eda1a6dfd1456a900d205bcec` |

## Données détaillées

- [Continuation : inventaire, 26 séquences, 246 concepts et toutes les étapes](SCENE_COVERAGE_CONTINUATION_20261205.json).
- [Audit des références et séquences du film](FILM_SCENE_AUDIT_20261205.md).
- [Complément de références visuelles, URLs et empreintes](VISUAL_REFERENCE_ADDENDUM_20261205.md).
- [Couverture historique du premier lot de 55 PNG](SCENE_COVERAGE_20261205.md).

Reproduction depuis la racine du dépôt : `python3 dlc/predator-1987/tools/build-continuation-coverage.py` (Python/Pillow et Node disponibles).

Ce rapport ne modifie aucun fichier de gameplay, manifeste, PNG ou sauvegarde.
