# Predator (1987) — reprise des lots D et E, candidate.11

## Résultat de la reprise

La reprise retrouve le lot D non publié depuis `d9fb475eb9c7692170e0b2576cdb1cabb45a1491`, restaure ses rapports portables et le conserve dans un commit séparé. Le lot E poursuit ensuite les manques avec **six nouveaux PNG natifs** et leurs raccordements temporels. Les deux lots représentent **douze images ajoutées** depuis la candidate.9 publiée.

Le manifeste courant compte **198 images : 190 utilisées normalement, cinq réservées aux secours et trois études désactivées**. Les 192 PNG précédents restent identiques. Les quatre atlas et leurs vingt cellules dessinées sont conservés ; l’envol des vautours ajoute un cycle de présentation à trois poses indépendantes, dont deux nouvelles. Les deux portraits de Mac sont des changements de plan, et la volée de feuilles reste un dessin animé par le moteur.

Le [bilan D](DELIVERY_FILM_INTEGRATION_20261207D.md) détaille les corrections de bureau, plafond, Médicomp, camp, supports et effets. Ses 150 tests et 36 captures restent attribués au HTML D enregistré ; ils ne sont pas rebaptisés en preuve candidate.11. Le nouveau [dossier QA E](../../qa/film-continuation-20261207E/README.md) porte sur les sources livrées ici.

## Images E et raccordements

| Image | Rendu dans le jeu | Référence et limite |
|---|---|---|
| `vulture-flight-down` | Battement descendant pendant le départ des oiseaux en H03 | Interpolation à partir du candidat existant ; vol attesté par AVPG092, ailes du film floues |
| `vulture-flight-level` | Position intermédiaire du même battement | Même corps et palette ; petites variations de plume, cou et queue restent possibles |
| `mac-night-sentry` | Insert de veille nocturne en H09:0 | Buste guidé par AVPG375 ; aucune jambe hors champ inventée |
| `mac-night-alert` | Insert suivant, lorsque Mac réagit | Buste guidé par AVPG376 ; transition de deux poses, pas animation articulée complète |
| `trap-falling-leaf-cluster` | Dispersion après la sortie du filet en H09:4 et P06:2 | Feuilles, brindilles et terre depuis AVPG432 ; pas de gros tronc autonome inventé |
| `night-moon-background` | Bref plan de ciel au début du bivouac | Lune et brume depuis AVPG374, derrière aucune couche de jungle |

Les dimensions, SHA-256, routes de provenance et références sont dans l’[inventaire E](FILM_CONTINUATION_ASSETS_20261207E.json). Les prompts exacts accompagnent chaque PNG dans `art-source/`. Production par `OpenAI image_gen builtin` ; aucune retouche de pixels, détourage externe ou modification des PNG natifs. La conversion WebP conserve les dimensions, les pixels visibles et chaque valeur alpha.

## Comportements et composition

### Oiseaux

Le départ conserve son déclenchement à l’approche du joueur, sa trajectoire et sa disparition à 2,4 secondes. Les trois positions d’ailes se succèdent selon l’horloge de simulation existante. Chaque image dispose d’un pivot à la base du cou et d’une échelle calculée pour conserver une taille anatomique comparable ; l’envergure du cadre ne détermine plus seule la taille du corps. Les deux oiseaux regardent dans leur direction de départ. Le cycle se fige en pause et repart au changement de chapitre.

### Bivouac et sentinelle

H09:0 commence par le ciel lunaire pendant 0,9 seconde, puis montre le décor nocturne. L’insert de Mac apparaît de 0,95 à 3,8 secondes : veille avant 2,2 secondes, réaction ensuite. Son buste est découpé par le cadre de l’insert, jamais posé comme un corps entier sur le sol. Le Mac entier déjà présent garde un poste fixe pendant la nuit et rejoint les compagnons à l’étape suivante. Des fougères composent ce poste. Les durées et le poste sont une adaptation jouable ; les photogrammes ne donnent pas de chronométrage ou de plan métrique complet.

### Feuillage et piège

Les fougères et lianes de H07/P03 restent enracinées et réagissent pendant 2,8 secondes autour du moment de Hawkins. La réaction est une composition de jeu guidée par la végétation visible dans les plans 250–270, et non une mesure de mouvement extraite de ces images fixes.

Le filet et la couverture de feuilles sont reliés par un cordage de présentation. Le filet occupé conserve ce lien ; le filet déchiré reçoit un brin pendant. Le moteur ne crée pas de mécanisme visible pour le déclencheur caché. À la sortie, des groupes de petites feuilles et brindilles tombent depuis la canopée, se dispersent et disparaissent en 2,4 secondes ; leurs points les plus bas restent au-dessus du sol. La revue en jeu a fait agrandir les nuages à 180, 210 et 160 pixels pour conserver des feuilles lisibles à l’échelle du filet. Les positions d’attache et les trajectoires restent adaptées à la projection du jeu.

Ces changements ne modifient ni les dégâts, ni les objectifs, ni les récompenses, ni le format des sauvegardes. Ils utilisent `stepElapsed` ou `vultureFlightElapsed`, déjà arrêtés par le pont de pause du lecteur.

## Réconciliation et références

La note P07 ne prétend plus que toutes les blessures manquent : elle reconnaît la pose dédiée de Dillon. Le manifeste `manifest.dlc.json`, resté en candidate.8, est remis à la version courante avec les données et le catalogue.

La revue E corrige les attributions de recherche sans réécrire les preuves historiques : le plan 348 montre le soin du Predator, pas le poste de veille ou le périmètre du bivouac ; les plans 355–373 montrent encore le jour, alors que 374–376 documentent la nuit ; les plans 430/432 appartiennent à l’évasion du piège et ne prouvent pas le mouvement du feuillage autour de Hawkins. Les gros plans nocturnes 378/379/382 ne donnent pas la disposition complète du groupe ni un tracé de fils. Le chef barbu du lot D est présent en H04 et comme observateur P02:0 ; la description H04 seule du registre D était incomplète.

## Vérification

Le build candidate.11 vérifie les **198 conversions sans perte**. Les **160 tests moteur et packaging réussissent**, sans échec ni test ignoré, y compris le décodage réel du dossier et du lecteur installé depuis `file://`. Les nouvelles assertions couvrent les conditions de déclenchement, l’expiration, les supports, les ressources indisponibles, les pivots, la pause et la réinitialisation de chapitre.

Les résultats navigateur, leurs captures et les empreintes des sources sont consignés dans le [reçu E](../../qa/film-continuation-20261207E/validation-receipt.json). La revue native des six nouvelles images est [documentée séparément](../../qa/film-continuation-20261207E/references/NATIVE_REVIEW_E_20261207.md). Un test de présence ou de chargement ne certifie pas la ressemblance au film.

## Besoins encore ouverts

Le [registre E](FILM_CONTINUATION_COVERAGE_20261207E.md) distingue les représentations partielles nouvellement raccordées des sujets encore sans représentation précise. Le périmètre défensif complet, l’occurrence historique du fil, les tubes détachés, les accessoires hors champ, les gestes incomplets et les refus historiques restent explicitement ouverts. Aucune nouvelle tentative des cinq sujets refusés n’a été effectuée dans cette reprise.

Les silhouettes de l’équipe de Hopper demeurent une adaptation sombre. Les pièces occultées, les perspectives et les timings reconstruits restent signalés. Pour les six nouveaux PNG, `humanValidated` et `canonical1to1Validated` restent à `false` : l’objectif de fidélité 1:1 guide le travail, il n’est pas transformé en certification par une génération ou un test technique.
