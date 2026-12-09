# Badlands — périmètre du lot de captures finales du 9 décembre 2026

## État de ce lot

Le lot ajoute **huit créations : sept sprites et un décor de cockpit**, produits à partir des captures finales fournies. Le lecteur Badlands les utilise pour la faune, le skiff, le bouclier, l’épreuve, les ancrages et l’événement de vaisseau. Le Codex conserve **26 demandes** et documente séparément les références établies, les adaptations de gameplay et les réalisations encore manquantes.

Les tests de gameplay de ce lot passent **118/118**, complétés par **6/6 tests sparse** et **5/5 tests fingerprint** séparés. La recette Chromium est terminée : **76/76 contrôles, 17 captures, aucune erreur JavaScript ou HTTP**, consignés dans le [rapport de ce build](qa/badlands-screen-20261209/report.json). Ces tests vérifient des comportements du jeu. Ils ne certifient ni la fidélité visuelle 1:1, ni une animation articulée complète, ni tous les modes de l’application native. Les huit créations portent `generated-review-pending` et aucune ne porte `validated`.

Le présent document complète les rapports du premier lot, conservés sans modification. Les références et les empreintes des 20 captures sont dans [BADLANDS_SCREEN_REFERENCES_20261209.md](BADLANDS_SCREEN_REFERENCES_20261209.md). Les captures de film ne sont pas copiées dans les ressources publiques.

## Huit créations et leur utilisation

| ID | Type | Captures de référence | Usage dans le lecteur |
|---|---|---|---|
| `prime_scorpion` | Sprite | `badlands-screen-01` | Deuxième acteur de la chaîne de prédation ; déplacement et attaque du sprite entier. |
| `prime_skiff` | Sprite | `badlands-screen-06`, `badlands-screen-07` | Véhicule pilotable dans `bl_coast` ; pilote composé depuis la base de personnage existante. |
| `red_shield` | Sprite | `badlands-screen-20` | Couche du bouclier frontal avec pulsation ; silhouette ailée finale. |
| `prime_lizard_screen` | Sprite | `badlands-screen-03` | Troisième acteur de la chaîne ; remplace la variante de concept dans cette présentation. |
| `trial_cylinder` | Sprite | `badlands-screen-14` | Appareil visible au lieu de l’épreuve de trois parades. |
| `grapple_anchor` | Sprite | `badlands-screen-09` | Ancrages du grappin aux points de traction existants. |
| `kwei_ship_front_screen` | Sprite | `badlands-screen-17`, `badlands-screen-16` | Contact holographique de l’événement d’approche ; distinct du skiff pilotable. |
| `kwei-cockpit-screen` | Décor | `badlands-screen-15` | Nouveau fond du cockpit à verrière, avec interfaces jouables superposées. |

Les originaux générés sont dans `public/game/badlands-screen-20261209/`. Le lecteur utilise les exports WebP déclarés dans [screen-sprites-20261209.json](../dlc/predator-badlands/runtime/screen-sprites-20261209.json) et [screen-backdrops-20261209.json](../dlc/predator-badlands/runtime/screen-backdrops-20261209.json). Les prompts, références et empreintes de génération sont conservés dans [generation.json](../art-source/predator-badlands/screen-20261209/generation.json).

**Lame isolée non livrée.** La tentative de génération `wristblade_dart` n’a pas abouti. Les captures 12–13 et 19 enrichissent la documentation de sa forme, mais le rendu existant de lame demeure utilisé ; cet élément ne fait pas partie des huit créations.

**Scarabée conservé.** La capture 02 concorde avec le volume global du sprite `prime_beetle`. Elle est trop sombre pour justifier une nouvelle reconstruction des petits détails. Le nouveau reptile répond en revanche à un écart visible entre le concept à grandes crêtes et le profil final bas de la capture 03. L’ancien `prime_lizard` n’est pas effacé de l’historique.

## Périmètre des 26 demandes

« Intégré » désigne seulement le comportement et le contexte décrits. La provenance concerne la référence ; elle ne rend pas les durées, dégâts, ressources ou objectifs canoniques. Les détails de sources de chaque entrée sont dans le [Codex courant](../dlc/predator-badlands/runtime/codex-data.js).

| Demande / ID | Réalisation actuelle | Limite principale |
|---|---|---|
| Codex yautja — `codex_yautja` | Catalogue consultable de 26 entrées ; 21 sources web et 20 captures identifiées. | Catalogue du jeu, sans nouvelles maximes ni numérotation officielle. |
| Yautja Prime — `yautja_prime` | Nom et région côtière référencés ; distinction avec les autres biomes du monde natal. | Pas de géographie totale ni d’échelle métrique déduite. |
| Littoral aride de Yautja Prime — `coastal_badlands` | Carte du littoral en quatre plans, strates et passages ; ancien fond conservé. | Projection adaptée ; statues/squelette ne sont pas des props séparés. |
| Scarabée → scorpion → reptile — `food_chain` | Trois acteurs, approche, deux attaques au contact, morts et restes persistants ; observation ou scan requis. | Sprites entiers déplacés ; pas de cycles articulés ni mise à mort image par image. |
| Skiff / hoverbike de surface — `skiff` | Montée, accélération, freinage, changement entre deux plans, collisions et descente ; sauvegarde de l’état. | Seulement `bl_coast` ; conduite latérale adaptée, sans pose assise articulée ni vol spatial. |
| Squelette côtier allongé — `serpent_skeleton` | Ossement intégré à l’image côtière et aux relevés. | Pas d’os indépendants, de squelette manipulable ou d’espèce vivante confirmée. |
| Serpent côtier vivant — `living_serpent` | Créature originale jouable en fin alternative `bl_serpent`. | Peau, tête et comportements inventés pour le jeu. |
| Deux statues monumentales Amengi — `entrance_statues` | Statues Amengi monumentales présentes dans le décor côtier. | Deux silhouettes peintes, sans modèles volumétriques indépendants. |
| Grappin énergétique — `grapple` | Ancre reconstruite et fil rouge ; traction progressive vers des points accessibles. | Pas de balancier libre, de corde physique ni de rappel vertical complet. |
| Tunique noire modulaire — `tunic` | Pièce modulaire du premier lot, option de superposition sur Dek. | Overlay statique ; pas de simulation textile ou de catégorie native de vêtements ajoutée. |
| Épée repliable et tranchant rouge — `plasma_sword` | Port à la hanche, ouverture/fermeture progressives, verrouillage des attaques pendant transition. | Deux segments du prop interpolés ; main/bras sans nouvelle animation complète, mode tonfa absent. |
| Astre proche dans le ciel — `nearby_planet` | Demande et capture de ciel inventoriées ; aucun nouvel astre affirmé. | Disque trop peu lisible ; nom, distance et statut planète/lune inconnus. |
| Grotte de cristaux ambrés — `cave` | Parcours ambre, obstacles, ancrages, cristaux destructibles et chutes dans le lecteur. | Seuls les éléments de gameplay désignés sont destructibles. |
| The PIT — arène de cristaux — `pit_cave` | Arène native ambrée du premier lot pour Dek/Kwei, fond et bande de sol. | Aucun nouveau plan de parallaxe ; dangers du lecteur absents du duel natif. |
| Biomask — détection triangulaire — `biomask_triangle` | Scan jouable avec repères triangulaires. | Géométrie et timing exacts du HUD du film non établis par le lot. |
| Dreadlocks — mouvement et inertie — `dreadlocks` | Inertie améliorée sur personnages déjà articulés dans HuntCanvas et HomeworldHub. | Le sprite Dek du lecteur reste à chevelure peinte statique. |
| Wristblade — détachement et recharge — `wrist_release` | Coincement dans un pilier, détachement, récupération et recharge sur réserve finie. | Pas de nouveau sprite isolé ; mécanisme exact et animation de recharge non reconstitués. |
| Wristblade — lancer et récupération — `wrist_launch` | Lancer, consommation de lame et récupération unique. | Mécanique adaptée ; pas de nouvelle balistique de film certifiée. |
| Vaisseau — salle des trophées — `trophy_room` | Salle, relevés et râtelier ; références de production ajoutées. | Composition du premier lot conservée ; espèces de certains crânes non identifiées. |
| Objet de Dek et Kwei — épreuve de réflexes — `dangerous_toy` | Nouveau cylindre final au lieu d’épreuve ; trois parades au signal visuel et son original. | Exercice original, sans rite universel ni enfant jouable ; animation mécanique incomplète. |
| Cockpit holographique — `cockpit` | Fond à grande verrière reconstruit depuis le plan final, console et passage jouables. | Angle élargi et zones cachées adaptées ; pas de cockpit 3D pilotable. |
| Sélection holographique de proie — `prey_hologram` | Trois routes sauvegardées : serpent, Bone Bison et observation/retraite du Kalisk. | Menu et routes originaux ; pas de traduction inventée des glyphes. |
| The PIT — introduction inspirée du geste de Dek — `dek_ritual_intro` | Geste documenté par la capture finale ; introduction complète à produire. | Référence acquise seulement ; aucun nouveau clip The PIT ni timing complet livré. |
| Piège énergétique — Energy Snare — `triangle_trap` | Piège rouge à délai et dégâts, stock limité ; référence licenciée de l’objet fermé acquise. | Aucun nouveau sprite de piège ; champ final, immobilisation et désarmement non réalisés. |
| Bouclier de bras — version finale rouge — `energy_shield` | Nouvelle silhouette rouge finale ; défense frontale et consommation d’énergie. | Attache exacte et déploiement complet non animés ; art à revoir. |
| Annonces et événements du vaisseau — `ship_events` | Bandeau, contact holographique et signal d’approche ; déclenchement mémorisé et pause respectée. | Événement original, sans débarquement, doublage du film ni système général d’avaries. |

## Parcours et noms de scènes

Les noms ci-dessous appartiennent à l’expédition originale **Héritages de Prime**. Ce sont des noms de scènes de jeu, pas des titres de chapitres affirmés pour le long métrage. Les 69 définitions de scènes historiques des campagnes Dek et Weyland-Yutani ne sont pas réécrites par ce lot.

| Scène | Titre du jeu | Interaction concernée |
|---|---|---|
| `bl_coast` | Le rivage des anciens | Skiff pilotable et relevés à pied sur le littoral. |
| `bl_fauna` | Une proie en cache une autre | Observer les deux prédations, ou relever les deux restes au scanner, puis gagner l’abri. |
| `bl_cave` | La faille ambrée | Traversée, grappin, piliers et cristaux destructibles. |
| `bl_trial` | La main et le tranchant | Cylindre, trois parades de réflexe et signal original. |
| `bl_ship` | Ce que les chasses laissent | Trophées, relevés et râtelier. |
| `bl_cockpit` | Choisir sa chasse | Console, proie choisie et événement d’approche. |
| `bl_serpent` | Sous les strates | Boss vivant original. |
| `bl_bison` | La charge du troupeau | Affrontement du Bone Bison. |
| `bl_kalisk` | Respecter l’invincible | Observation et retrait ; Kalisk invulnérable dans cet exercice. |

### Faune et observation

La simulation conserve trois acteurs distincts. Le prédateur approche à portée de perception, prépare son attaque puis frappe au contact. La mort et les restes restent dans l’état sauvegardable. L’objectif de `bl_fauna` dépend d’une observation proche des deux attaques ou du scan de leurs traces au bon plan : regarder une animation depuis l’autre bout de la carte ne suffit pas. L’ordre et les règles de déclenchement sont une adaptation jouable de la chaîne d’ouverture ; aucune espèce officielle n’est baptisée par le code.

### Skiff et épée

Le skiff est limité au littoral de `bl_coast` et à ses deux plans centraux. L’accélération, le freinage, les collisions et la descente sur appui libre sont des contraintes du jeu. Le pilote reste composé depuis le personnage existant ; cette présentation ne constitue pas un rig de conduite complet.

L’épée s’ouvre en **0,55 seconde** et se ferme en **0,40 seconde**, valeurs de gameplay. Les attaques attendent la fin de la transition, la lumière du tranchant s’éteint pendant le pliage et l’arme repliée reste à la hanche. Le rendu articule des segments du prop ; il ne crée pas une nouvelle séquence corporelle complète de Dek. Le pliage réel et la possibilité de conversion en tonfa sont documentés par [Adam Anderson](https://atanderson.artstation.com/projects/rzRBoL), mais le mode tonfa n’est pas ajouté.

### Cockpit, hologrammes et son

Le nouveau décor conserve la grande verrière, les nervures obliques et le siège central du plan final. Son cadre est élargi et son sol dégagé pour la scène latérale du lecteur ; les parties masquées sont interprétées. L’ancien cockpit de concept demeure disponible dans l’historique des sources. Le vaisseau frontal sert à représenter le contact d’approche, séparément du skiff. Les signaux numériques du jeu sont des créations sonores originales et ne reproduisent pas une voix ou un extrait du film.

## Intégration native et consultation

Les huit créations sont enregistrées dans [badlandsScreenAssets20261209.json](../app/game/data/badlandsScreenAssets20261209.json) pour la consultation native via l’inventaire récent. Leur politique reste une source provisoire à revoir : `runtimeUse: source-library-review`, `rigReady: false`, `animationReady: false`, `humanArtValidated: false`.

Cette présence dans le catalogue ne signifie pas que les sept sprites sont raccordés aux rigs de combat, au vestiaire, au véhicule ou aux mondes de l’application native. Le **gameplay nouveau décrit ici fonctionne dans le lecteur autonome Badlands**. L’arène ambrée The PIT et l’inertie native des dreadlocks appartiennent à l’intégration précédente ; elles ne sont pas comptées comme de nouveaux rigs de ce lot. Aucun nouveau plan de parallaxe natif n’est annoncé.

## Validation et limites de preuve

- **Métadonnées des sources :** les 20 captures ont été lues visuellement et identifiées par SHA-256 et dimensions. Le Codex et les manifestes doivent référencer les mêmes identifiants ; les fichiers bruts restent hors des assets publics.
- **Assets exportés :** huit créations présentes ; sept sprites avec transparence, un fond. Les manifestes conservent les empreintes des PNG et WebP, les prompts et les observations techniques. La présence d’alpha ne valide pas les proportions artistiques.
- **Gameplay :** 118 tests réussis, notamment sur la chaîne de prédation, le skiff, la transition d’épée, la sauvegarde, les mécaniques antérieures et l’absence d’ancrages dans les scènes intérieures. Les 6 tests sparse passent également ; les 5 tests fingerprint forment une suite distincte. Ces nombres ne prétendent pas mesurer une couverture exhaustive.
- **Rendu navigateur :** recette Chromium terminée avec 76 contrôles réussis sur 76, 17 captures, aucune erreur JavaScript et aucune réponse HTTP en échec. Le [rapport local](qa/badlands-screen-20261209/report.json) porte sur les dimensions 1440 × 960 et 390 × 844 et sur le SHA-256 HTML `971964bf0e214b84222da40e26238ea1581fb325b530b9237cf8087a79a525d6`. Ce sont les preuves de ce build, distinctes du lot historique ; elles ne constituent pas une partie complète de toute la campagne ni un essai sur appareil mobile ou manette physique.
- **Catalogue natif :** le contrôle TypeScript des huit sources passe. Il valide leur enregistrement, sans les raccorder à de nouveaux rigs natifs.
- **Art :** revue humaine toujours en attente. Aucun asset n’est décrit comme approuvé, riggé ou fidèle 1:1 au seul motif qu’un export ou un test est réussi.

Les preuves finales sont rattachées au build identifié par le rapport. Les comportements fonctionnels vérifiés et les limites artistiques restantes gardent des états distincts dans le Codex.

### Complément de référence : Energy Snare

La [fiche Hot Toys / Sideshow de Njohrr](https://www.sideshow.com/collectibles/predator-njohrr-hot-toys-915273) et sa galerie de prototype donnent désormais une base pour l’objet fermé : petit centre circulaire, quatre lobes courbes, teintes dorées et argentées, porté à la taille. Ce complément est une référence de produit licencié, sans nouveau screencap ni nouvelle création ajoutée au lot. Le champ de contention final reste à observer ; le piège jouable conserve ses règles actuelles.

## Références encore nécessaires

| Élément | Information manquante | Conséquence actuelle |
|---|---|---|
| Astre proche | Plan net du disque, position et teinte. | Aucun astre reconstruit à partir du ciel brumeux seul. |
| Biomask | Scan final lisible, apparition et suivi du triangle. | HUD fonctionnel adapté. |
| Piège triangulaire | Objet fermé documenté par Hot Toys ; déploiement, champ final, sortie ou destruction à voir. | Dégâts implémentés, contention absente ; aucun nouveau sprite dans ce lot. |
| Geste de Dek | Corps entier et séquence avant/après le gros plan. | Introduction The PIT documentaire, non animée. |
| Wristblade | Déverrouillage, chargeur, lancer et récupération en mouvement. | Mécanique jouable et rendu existant, nouveau sprite isolé manquant. |
| Faune et skiff | Vues cachées, profils et séquences mécaniques/locomotrices. | Silhouettes mieux documentées, animation complète absente. |
| Tunique | Arrière, couture sous armure et mouvement du tissu. | Overlay statique. |

Le serpent vivant, les objectifs d’expédition, les réserves de lames, les durées d’épée, le signal sonore et l’exercice de réflexe restent explicitement des créations ou adaptations du jeu.
