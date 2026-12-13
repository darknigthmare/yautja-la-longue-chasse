# Réserve V7 — filet articulé, réactions des faunes et portraits des soutiens

## Résultat

Cette continuation part du commit V6 `b78edcca2fbc0340989215ac3007b51df3c0c2f2` de la PR #314. Elle traite les manques concrets laissés par V6 : le geste du filet sur le véritable chasseur modulaire, les attaques et réactions des six faunes originales, leur raccord dans les duels Endgame et les portraits des accompagnants dans les préparatifs et le retour.

Le lot contient **11 planches retenues et 102 dessins** : six planches de douze poses d'action et cinq planches de six poses de marche/contention/stase révisées. La marche et les poses vivantes du Fouisseur conservent leur atlas V6, plus cohérent que le candidat V7 rejeté. Une couleur supplémentaire ne devient ni une nouvelle espèce ni un nouvel objet de catalogue.

Les sources sont des créations originales du projet. Les empreintes et contrôles de rendu permettent de vérifier leur raccord ; leur statut artistique reste **`human-review-pending`**. Ils ne constituent pas une certification de fidélité canonique 1:1.

## Un lancer commandé par l'action confirmée

`EndgamePanelV213` transmet un témoin de la rencontre au parcours `EarthDuelSceneV208 → EarthDuelHunterV6 → HunterRigPreview`. Le témoin comprend l'identité de rencontre, sa phase, l'ouverture, l'échange et les états de santé. Le journal d'actions permet aussi de vérifier la transition précédente lorsque React regroupe un contre et une attaque dans le même rendu.

Le geste n'est déclenché que par une transition admise. Un montage initial, une recharge, un retour dans l'historique, une commande refusée ou un simple changement de tenue ne rejoue pas un lancer. La scène coupe immédiatement un geste devenu incompatible avec l'identité ou le type de capture ; les cibles civiles ne récupèrent pas un filet provenant de la rencontre précédente.

Le mouvement articule les bras, avant-bras et poignets du rig existant, avec une légère compensation du torse. Les pieds et l'ancre du chasseur restent fixes. Les mains sont celles du personnage équipé ; leur point de contact et leur fermeture suivent le mouvement. Les armes sont rangées et les lames rétractées pendant le filet.

| Partie de la présentation | Durée ou seuil |
|---|---:|
| Armement | 320 ms |
| Geste de lancer | 960 ms |
| Récupération séparée | 300 ms |
| Départ du filet dans le lancer | 44 % |
| Arrivée sur la cible | 72 % |

Le maillage et le cordon du filet suivent l'attache réelle à la main. Le filet fixé sur la proie apparaît à son arrivée, puis accompagne la contention vivante. Il s'agit d'une présentation de l'action déjà résolue : aucun projectile de gameplay, coût ou résultat de combat n'est ajouté par le renderer.

L'horloge de présentation s'arrête lorsque l'interface est bloquée ou la page cachée. Chaque avance est bornée à 50 ms : revenir d'un onglet masqué ne fait pas rattraper tout le temps écoulé. Les préférences de mouvement réduit de l'application et du navigateur sont prises en compte.

## Six identités, des actions propres

| Espèce | Identité exacte | Poses d'action | Marche et captivité |
|---|---|---:|---|
| Fouisseur des dunes | `serekh-dune-burrower` | 12 | 6 dessins V6 conservés |
| Rôdeur de canopée | `oseris-canopy-prowler` | 12 | 6 dessins V7 révisés |
| Salamandre des cendres | `cinder-ash-salamander` | 12 | 6 dessins V7 révisés |
| Jeune hydre de vase | `naraka-mire-hydra-young` | 12 | 6 dessins V7 révisés |
| Porteur de spores | `mycora-spore-bearer` | 12 | 6 dessins V7 révisés |
| Sentinelle d'obsidienne | `acheron-obsidian-sentry` | 12 | 6 dessins V7 révisés |

Chaque planche d'action fournit quatre dessins d'attaque — anticipation, extension, contact et récupération —, deux de réaction à l'impact, quatre de chute et deux de corps au sol. Les poses de contention et de stase restent vivantes et distinctes. Les liens reposent sur l'URL **et la découpe source exactes** ; une ressemblance de nom ou de famille ne peut attribuer cet art à une autre créature.

L'observateur `reserveOriginalFaunaActionTimelineV7` lit chaque véritable étape de simulation, même lorsque plusieurs étapes précèdent un rendu React. Une perte de santé, une augmentation de l'étourdissement et une transition vers la mort produisent leurs âges visuels. L'observateur n'est jamais enregistré dans la sauvegarde et ne participe ni aux décisions de combat ni à la perception.

L'attaque utilise la phase tactique et les ticks réels de préparation/résolution. Le contrôleur historique conserve un raccord limité aux augmentations de cooldown correspondant à ses véritables attaques ; sa récupération de recul de vingt ticks ne devient pas artificiellement une attaque.

La priorité d'affichage est : corps mort, contention, stase, impact, attaque, puis mouvement normal. Un captif vivant ne passe jamais par les cellules de mort. Un cadavre déjà présent à la reprise tient directement la dernière pose au sol : la mort n'est pas rejouée sans transition observée. La pause garde l'âge courant ; le mouvement réduit tient une image stable.

À trente ticks par seconde, l'impact occupe six ticks, la chute seize ticks et les deux états au sol prennent ensuite le relais. La dernière pose reste tenue. Le repli en cas d'atlas indisponible garde la source d'origine, sans modifier l'issue de la chasse.

## La même faune dans le duel et sur le terrain

Endgame utilise désormais `ReserveHuntActorArtV5` pour ces six identités. L'anticipation répond au signal de charge ou de danger. L'armement confirmé accompagne le contact puis la récupération de la proie ; un lancer non final arrivé à 72 % affiche sa réaction à l'impact. La décision finale et l'arrivée du filet conduisent à la contention vivante.

Ce raccord ne sélectionne jamais les cellules de chute ou de mort pendant une capture. Il réemploie le temps de présentation du filet et n'ajoute pas d'horloge de duel.

Une enveloppe est calculée sur les dix-neuf poses possibles avant l'affichage. La scène choisit une seule échelle pour l'identité et garde son appui à `420:150` dans le cadre `600×180`. Le filet couvre cette enveloppe fixe. Les anciennes rotations de corps entier ne sont plus appliquées aux six faunes qui possèdent maintenant des dessins d'action.

## Continuité graphique et provenance

Les PNG sélectionnés sont les octets intacts des sorties du générateur. Le script de mesure lit leurs alphas et écrit uniquement les rectangles, pivots, dimensions et empreintes. Il ne repeint pas les sprites et ne retire pas leur fond par traitement des pixels.

Les corrections ont notamment traité les barbillons du Porteur de spores qui franchissaient une cellule, une attaque du Rôdeur trop haute par rapport à sa marche corrigée et des arrière-plans peu opaques sur le Rôdeur et le Fouisseur. Ces candidats rejetés restent identifiés dans l'historique de génération. La version sélectionnée du Fouisseur passe aussi le contrôle de transparence à alpha 8.

À largeur d'affichage 180, le Rôdeur passe d'une ancienne marche haute d'environ 90–92 pixels à 71–74 pixels, pour un repos de référence d'environ 71 pixels. L'Hydre passe d'environ 114–117 à 85–92 pixels, pour un repos d'environ 89 pixels. Ces mesures décrivent la silhouette alpha ; elles ne certifient pas la constance anatomique de chaque griffe ou plaque.

Les différences restantes de hauteur, de contour et de petites articulations sont conservées dans les mesures et la revue indépendante. Les trois têtes de l'Hydre et les six membres de référence du Porteur de spores ont été examinés. Les cycles restent courts ; leur intégration n'est pas présentée comme une animation longue dessinée image par image.

## Portraits individuels et tenue du départ

Les chiens utilisent le lien entre l'individu recruté et son entrée de catalogue, avec priorité à son art natif. Le même helper sert les préparatifs, le terrain et le débrief. Il n'accorde aucun compagnon, ne change pas sa disponibilité et ne remplace pas un individu inconnu par une silhouette approchante.

Les acolytes sont affichés avec leur véritable rig modulaire et leur tenue actuelle dans la préparation. Les rigs ne sont montés que lorsque leur carte approche de la zone visible ; le catalogue complet n'anime pas simultanément tous les accompagnants hors écran.

La fonction de présentation du futur départ est partagée avec la création du manifeste de mission. Une fois la chasse engagée, les acolytes du terrain et du débrief gardent l'apparence enregistrée au départ, même si la garde-robe actuelle change ensuite. Les montures conservent leur liaison exacte à leur art de mobilité.

## Vérification et continuité de la CI

Le [dossier QA V7](../qa/reserve-continuation-v7-20261210/README.md) contient les résultats finaux, les empreintes des fichiers réellement exécutés, les captures et les limites des parcours de test.

La recette Endgame V6 avait échoué dans GitHub Actions avant de lancer son navigateur : son chemin `/tmp/chromium` n'existait que dans l'environnement local. La correction maintenue laisse Playwright sélectionner son navigateur installé, sauf si `RESERVE_QA_CHROMIUM` est explicitement fourni. La recette V7 applique le même contrat.

Le workflow remplace les recettes chasseur/faune V6 par leurs suites V7 et ajoute leurs sources, tests et ressources au checkout. Les contrôles de captivité et les contrôles globaux existants restent présents. Les échecs hérités de l'admission d'inventaire sont documentés séparément ; leurs valeurs de référence et leurs règles n'ont pas été modifiées par ce lot.

## Limites du périmètre

Les permissions de capture, la protection des personnages uniques, les règles de quête, les coûts, les reçus de sauvegarde et les statistiques de créatures restent ceux du jeu. V7 complète leur présentation et leur observation.

L'audit V5 recensait aussi 75 contours Homeworld et 81 projections admissibles des Isles à reprendre graphiquement. Ces 156 entrées ne sont pas remplacées par les onze planches de ce lot. Elles ne sont donc pas comptabilisées comme terminées.

## Fichiers de référence

- [Manifeste V7](../../app/game/data/reserveOriginalFaunaActionsV7.json)
- [Provenance complète, prompts et mesures](../art/reserve-original-fauna-v7-provenance.json)
- [Observateur des actions terrain](../../app/game/systems/reserveOriginalFaunaActionTimelineV7.ts)
- [Projection de la cible Endgame](../../app/game/earthDuelFaunaPresentationV7.ts)
- [Présentation confirmée du filet](../../app/game/earthDuelNetGestureV7.ts)
- [Liaison des portraits de soutien](../../app/game/systems/reserveHuntSupportArtV7.ts)
- [Preuves V7](../qa/reserve-continuation-v7-20261210/README.md)
