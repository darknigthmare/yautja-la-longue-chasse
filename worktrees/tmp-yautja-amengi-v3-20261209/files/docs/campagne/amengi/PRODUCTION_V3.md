# Production Amengi V3 — conduite et assemblage ancestral

Cette passe précise deux séquences de la [bible Amengi](BIBLE_AMENGI.md) : la conduite du skiff repris dans **P04 — Le skiff volé**, puis l’acquisition progressive du matériel d’Alpha dans **A10 — Le Premier Chasseur**. Les identifiants des missions et de leurs objectifs terminaux sont conservés. Les autres chapitres de la bible gardent leur portée propre.

**État de cette note : les contrôleurs, données et raccords natifs sont implémentés. Le lot d’art comprend treize PNG sources et treize WebP, inspectés par l’agent d’art ; la validation artistique humaine reste en attente. La qualification navigateur distante V3 de P04 et A10 est en cours, sans succès anticipé.** Les preuves de l’[intégration V2](INTEGRATION_NATIVE_V2.md) portent sur son état de code. Ses mentions « P04 à pied » et « kit final déjà présent au lancement d’A10 » décrivent les simplifications que cette passe remplace ; elles ne qualifient pas les nouveaux mécanismes. Le [manifeste V3](../../../public/game/amengi-v1/production-v3/manifest.json) consigne les fichiers, leurs empreintes et leurs limites.

## 1. P04 — reprendre puis piloter le skiff

Les parias utilisent un skiff détourné pour déplacer des pièces. Le joueur inspecte son arrimage, retire le verrou ajouté et sécurise le chargement. Cette dernière opération autorise la prise des commandes **pour cette mission seulement**. Le journal n’ajoute ni véhicule au garage, ni permis, ni amélioration, ni récompense de mobilité au présent. Le motif du vol, les lieux, les adversaires et cette autorisation locale sont des créations de *La Longue Chasse*. Sources : [plan P04](../../../app/game/systems/amengiNativeHuntV1.ts), [contrôleur de conduite en chasse](../../../app/game/systems/mobility/huntSkiffV1.ts).

| Objectif conservé | Action de cette passe |
| --- | --- |
| `AME-P-M04-step-01` | Inspecter le poste d’arrimage du skiff. |
| `AME-P-M04-step-02` | Retirer le verrou ajouté et ouvrir le passage associé. |
| `AME-P-M04-step-03` | Sécuriser le chargement de mission ; cet accomplissement autorise ensuite la montée. |
| `AME-P-M04-step-04` | Monter à bord, franchir les quatre balises dans l’ordre avec la coque occupée, puis immobiliser le skiff dans la zone de débarquement. |
| `AME-P-M04-step-05` | Descendre sur un emplacement sûr et décharger les pièces au repère. |
| `AME-P-M04-step-06` | Dégager le débarquement des adversaires désignés. |
| `AME-P-M04-extract` | Terminer le parcours et rejoindre la sortie après les actions requises. |

Le contrôleur de conduite mesure le déplacement de la coque pilotée. Atteindre la destination à pied ne valide pas les balises. Un retour en arrière ne les crédite pas une seconde fois. L’arrivée exige toutes les balises, la distance parcourue et un arrêt dans la zone ; traverser cette zone à grande vitesse ne termine pas le transport. Le joueur doit ensuite quitter le véhicule pour effectuer les interactions au sol. Sources : [règles de conduite et d’arrivée](../../../app/game/systems/mobility/huntSkiffV1.ts), [règles des objectifs](../../../app/game/systems/huntAuthoredObjectivesV1.ts).

### Commandes et contraintes physiques

Les commandes réutilisent les actions remappables de la chasse. Les libellés ci-dessous désignent des actions ; aucune touche de clavier particulière n’est imposée par le scénario.

| Action de chasse | Fonction aux commandes |
| --- | --- |
| Gauche / Droite | Reculer ou accélérer dans le corridor. |
| Sauter | Freiner. |
| Viser | Utiliser le boost lorsque la réserve et la température le permettent. |
| Interagir | Monter à proximité après sécurisation, ou descendre lorsque le skiff est immobilisé et qu’un passage sûr existe. |

La montée demande un personnage vivant, en appui et hors camouflage. Les transitions de montée et de descente prennent un temps simulé. La coque et le corps du pilote subissent les collisions du parcours ; les portes fermées, les couverts intacts et les bords du corridor ne disparaissent pas au passage. La sortie vérifie le passage à pied, les surfaces et les zones dangereuses avant de déposer le personnage. Le skiff garé conserve sa position, sa charge et sa réserve durant la session. Sources : [entrée, sortie et collisions](../../../app/game/systems/mobility/huntSkiffV1.ts), [solveur des plateformes](../../../app/game/systems/platformCollision.ts).

L’accélération, le recul, le freinage, le poids transporté, la réserve, la chaleur et les chocs s’appuient sur le modèle de mobilité déjà présent. Les dimensions de collision et leur adaptation à la vue latérale sont des paramètres de jeu, sans prétention de mesure du véhicule du film. Le corridor actuel ne simule pas un vol libre ni un franchissement aérien de fossé. Une coque détruite ou une réserve épuisée déclenche un échec de transport, sans arrivée réussie, sans mise à zéro artificielle des points de vie et sans passage inventé par la mort du pilote en mode Hardcore. Sources : [modèle de mobilité](../../../app/game/systems/mobility/catalogue.ts), [raccord du skiff Badlands](../../../app/game/systems/mobility/badlandsCoastalSkiffV1.ts), [état de session](../../../app/game/systems/mobility/huntSkiffV1.ts), [fin de parcours dans HuntCanvas](../../../app/game/HuntCanvas.tsx).

## 2. A10 — faire le matériel avant de le porter

A10 commence avec le bâton et le crochet de la révolte, sans le masque final ni les sélections d’armes Alpha. Après l’observation des traces du combat collectif, le récit attribue les matériaux à une grande dépouille anonyme de la famille visuelle `alpha-neca-remains`. **Les objets effectivement produits pour la V3 sont des plaques thoraciques isolées à trois états, un brassard et un masque ; aucun sprite de carcasse complète n’est livré.** Le choix de provenance n’attribue pas automatiquement cette dépouille au Régent I10 vaincu dans le chapitre précédent. I07 et I08 donnent des exemples de cette famille graphique ; ils ne deviennent pas les propriétaires attestés des restes. Sources : [bible, A09 et A10](BIBLE_AMENGI.md), [revue des apparences](REVUE_APPARENCES_20261209.md), [kit de départ](../../../app/game/systems/amengiPlayerKitV1.ts), [manifeste des objets](../../../public/game/amengi-v1/production-v3/manifest.json).

| Geste ordonné | Poste conservé | Durée simulée | Conséquence de session |
| --- | --- | ---: | --- |
| Prélever la carapace anonyme | `AME-A-M10-step-02-site-1` | 1,6 s | Les matériaux sont disponibles. |
| Découper et ajuster les pièces | `AME-A-M10-step-03-site-1` | 2,4 s | Les pièces peuvent être liées. |
| Lier la carapace au harnais | `AME-A-M10-step-03-site-2` | 2 s | L’état `armorAssembled` devient vrai. |
| Monter les lames et la hampe | `AME-A-M10-step-03-site-3` | 2 s | Les familles d’armes deviennent `polearm` et `wristblades`, avec les modèles Alpha correspondants. |
| Ajuster le masque de carapace | `AME-A-M10-step-03-site-4` | 1,6 s | Le masque final est équipé ; l’assemblage est complet. |

Ces durées sont des réglages de jouabilité. La notice NECA ne fournit pas une recette de fabrication, un nombre de postes ou un chronométrage. La découpe, les ligatures, l’ordre des gestes et leur répartition dans l’atelier sont notre mise en scène interactive. Sources : [opérations d’assemblage](../../../app/game/systems/amengiAncestralAssemblyV1.ts), [notice NECA numérisée](https://www.oafe.net/blog/wp-content/uploads/2020/12/necapredalpha9.jpg).

### Travail local, interruptions et ordre

Interagir commence un geste ; les mises à jour normales de la simulation le font avancer. Le personnage doit rester sur l’appui du poste, à sa hauteur et à portée. Le contrôleur vérifie l’étape précédente, la préparation déjà achevée, l’absence d’adversaire actif menaçant le poste et l’occlusion réelle fournie par le monde. Une attaque, des mains occupées, des dégâts, un déplacement ou la perte d’appui interrompent le travail en cours. Les pièces déjà préparées ou montées restent acquises pour cette session ; le geste interrompu recommence depuis son début. La pause suspend le chronomètre. Des interactions répétées ou un delta de temps artificiellement grand ne terminent pas une opération instantanément. Source : [contrôleur d’assemblage](../../../app/game/systems/amengiAncestralAssemblyV1.ts).

Les postes sont réservés au contrôleur d’assemblage. La voie d’interaction générique ne peut pas les compléter à sa place. L’objectif `step-02` attend le prélèvement réel ; `step-03` attend les quatre opérations suivantes. La suite conserve l’affrontement contre le détachement encore armé, l’arrêt du rappel, le retour vers la communauté, le scellement du fragment et la sortie mémoire. Les huit identifiants terminaux restent compatibles avec le journal existant. Sources : [sites A10](../../../app/game/systems/amengiNativeHuntV1.ts), [contrôleur générique](../../../app/game/systems/huntAuthoredObjectivesV1.ts), [catalogue](../../../app/game/systems/amengiCampaignV1.ts).

### Équipement gagné sans transférer le présent

L’acquisition change les éléments de présentation et les familles d’armes de la session en cours. Elle ne soigne pas Kaail, ne remplit pas sa réserve d’énergie, ne redémarre pas la simulation et ne reconstruit pas l’inventaire du joueur. L’armure `scout` reste la base d’équilibrage ; `armorAssembled` représente l’acquisition de la carapace sans bonus caché de santé. Les armes Alpha concernées sont des armes de mêlée sans stock consommable de munitions : leur état ne doit pas hériter du compteur fini d’une ancienne arme occupant le même emplacement. Sources : [projection du kit](../../../app/game/systems/amengiPlayerKitV1.ts), [définitions d’armes](../../../app/game/data.ts), [capacités des modèles](../../../app/game/systems/weaponModelGameplay.ts).

Le masque n’accorde aucune vision moderne. Les restrictions de mémoire — camouflage, visions équipées, grappin et Medicomp modernes indisponibles — restent celles du parcours ancestral. Les réglages du joueur restent utilisables. À la fin du souvenir, le journal reçoit un rapport de mission ; aucun masque, arme, amélioration, blessure ou consommation de cette reconstitution ne devient une possession du présent. Sources : [restrictions natives](../../../app/game/systems/amengiNativeHuntV1.ts), [hôte de la campagne](../../../app/game/AmengiCampaignV1.tsx), [journal de progression](../../../app/game/systems/amengiCampaignV1.ts).

## 3. Origine des références et part inventée

| Appui | Portée conservée pour cette passe |
| --- | --- |
| **Notice de l’Alpha Predator de NECA** | Kaail, la domination des Amengi, les alliances entre captifs, la révolte et la carapace portée ensuite appartiennent à l’histoire de ce produit sous licence. L’atelier jouable, ses outils et la séquence locale ne sont pas décrits par cette notice. [Document original numérisé, hébergé par OAFE](https://www.oafe.net/blog/wp-content/uploads/2020/12/necapredalpha9.jpg). |
| **Figurine et galerie officielle NECA** | Le masque et les plaques portées fournissent des références de forme et de matière. Le corps pâle, les mains et les dreadlocks sont ceux du Yautja Alpha, pas une anatomie Amengi révélée. [Fiche officielle](https://necaonline.com/2020/01/predator-7-scale-action-figure-ultimate-alpha-predator-100th-edition-figure/) · [accessoires séparés](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2020/01/515752.jpg). |
| **Statues de Badlands** | L’identification Amengi par Dan Trachtenberg soutient le raccord des monuments et de leur héritage. Une statue ne prouve ni la taille d’un individu vivant, ni une caste biologique, ni l’identité du donateur de la carapace d’A10. [AMA vérifié](https://www.reddit.com/r/movies/comments/1op4y4q/hey_rmovies_dan_trachtenberg_here_my_new_film/) · [provenance détaillée](REVUE_APPARENCES_20261209.md). |
| **Costume abandonné de Predator (1987)** | Sa filiation graphique éclaire certaines silhouettes du projet. Il ne faut pas le présenter comme le Predator du montage final de 1987. Cette référence ne remplace pas les restes du modèle Alpha pour l’objet porté en A10. [Entretien de Steve Johnson et documents de fabrication](https://www.stanwinstonschool.com/blog/the-original-predator-suit-jean-claude-van-damme). |
| **La Longue Chasse** | Les camps présents, les individus de la campagne, le skiff volé de P04, l’autorisation temporaire, la reconstruction par le reliquaire, les postes et les gestes d’A10 sont des créations du jeu. Le récit reste attaché à ces lieux et à ces personnages ; il n’invente pas une règle universelle applicable à tous les clans. [Référentiel culturel](../culture-yautja/README.md) · [Kaail et les Amengi](../culture-yautja/ALPHA_ET_AMENGI.md). |

L’emploi du nom Hish dans la notice NECA ne fusionne pas automatiquement cette histoire avec la biologie, les coutumes ou la chronologie de *Forever Midnight*. La révolte conserve sa dimension collective ; le fait de porter une carapace ne réécrit pas le rôle des autres captifs dans la victoire. La mémoire n’impose aucune mise à mort de témoins désarmés pour achever l’assemblage. Source : [relecture culturelle de l’histoire d’Alpha](../culture-yautja/ALPHA_ET_AMENGI.md).

## 4. Visuels, animation et preuve à conserver

Le [lot V3](../../../public/game/amengi-v1/production-v3/manifest.json) contient **huit images d’un cycle de marche P01 et cinq objets A10** : plaque thoracique brute, plaque découpée, carapace liée, brassard d’os et masque séparé. Les PNG sources exacts sont conservés ; les WebP destinés au rendu ont leur propre calibration. Un essai de marche rejeté reste archivé hors du chargement runtime. Le manifeste porte `humanArtValidated: false`.

La [galerie autonome V3](../../../public/game/amengi-v1/production-v3/index.html) a passé son contrôle navigateur propre : lecture de la boucle, pause, ordre des images, retour de 08 à 01, affichage des objets et largeur mobile de 390 pixels. Le [rapport d’art](../../../art-source/amengi/20261209/production-v3/review/review.json) relève zéro erreur JavaScript et zéro requête échouée. Cette preuve porte sur la galerie ; elle ne qualifie ni le déplacement, ni les collisions, ni les parcours P04/A10 dans HuntCanvas. De petites variations entre les dessins demeurent et l’approbation artistique humaine reste en attente.

Le raccord natif fait suivre la visibilité des pièces et les attaches gagnées aux opérations réellement achevées. La carapace liée peut être portée sur le torse du rig existant ; cela ne transforme pas les trois plaques de décor en corps Amengi complet. Le contrôle final de leur chargement, de leur lisibilité et des recouvrements reste distinct de l’inspection des fichiers sources. La marche P01 utilise le déplacement réel du corps ; la pause, les attaques et l’absence de déplacement n’avancent pas le cycle. Sources : [placements natifs](../../../app/game/systems/amengiNativeHuntV1.ts), [renderer](../../../app/game/huntAuthoredSceneV1.ts), [contrôleur de marche](../../../app/game/systems/huntAuthoredLocomotionV3.ts).

Le porteur utilise encore le corps modulaire du jeu. L’acquisition d’une couche de carapace, d’un modèle d’arme ou d’un masque ne constitue pas un rig complet d’Alpha conforme à la figurine. Les mains, les attaches, les appuis et les recouvrements demandent une relecture dans les poses effectivement rendues. Les objets isolés ne fournissent pas, à eux seuls, les animations détaillées de découpe, de ligature ou de manipulation. La locomotion Amengi en production doit également être évaluée sur son cycle, ses pivots et ses contacts au sol ; aucune validation artistique humaine « 1:1 » n’est déclarée dans cette note. Sources : [limites du kit](../../../app/game/systems/amengiPlayerKitV1.ts), [direction des apparences](REVUE_APPARENCES_20261209.md).

Les [tests d’assemblage](../../../tests/amengi-ancestral-assembly-v1.test.mjs) exercent le contrôleur réel, ses bindings natifs et les prérequis, avec des observations physiques contrôlées. Les [tests du kit](../../../tests/amengi-player-kit-v1.test.mjs) vérifient l’isolation du présent, les acquisitions progressives et les familles d’armes. Ces vérifications doivent être distinguées d’un parcours au clavier ou à la manette, d’une inspection visuelle et d’une recette navigateur. Le raccord final doit conserver des preuves de montée, de conduite, d’arrêt et de descente pour P04, puis d’acquisition successive et de poursuite de la même simulation pour A10.

Enfin, les mécanismes de cette passe restent des états de session. Une fermeture ou un rechargement reprend le départ enregistré à l’insertion : le skiff et l’atelier sont réinitialisés comme les ennemis et les sites du parcours. Aucun checkpoint physique partiel n’est annoncé. La réception des rapports, la protection des prérequis, la conservation de `secondWindUsed` et les règles de sauvegarde existantes ne sont pas modifiées par la synchronisation des libellés P04/A10. Source : [progression et reprise](../../../app/game/systems/amengiCampaignV1.ts).
