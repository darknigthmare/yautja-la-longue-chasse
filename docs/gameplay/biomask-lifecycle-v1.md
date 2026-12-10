# Cycle physique du biomask — V1

La suite de ce travail est documentée dans [la continuité de campagne et l’atelier V2](biomask-campaign-workshop-v2.md) et [l’intégration The Isles](isles-biomask-lifecycle-v1.md). Les preuves V1 ci-dessous restent celles de leur livraison d’origine.

État de cette livraison : 10 décembre 2026. Périmètre principal : le chasseur piloté par `HuntCanvas`, son rendu natif et ses reprises de chasse.

Le biomask est désormais un objet unique, identifié, porté, rangé ou posé au sol. Retirer le masque déclenche un geste avec une déconnexion, une séparation du visage et un rangement ou un dépôt. Le remettre comporte une pose, une connexion puis une remise en route des capteurs. Son état physique et son fonctionnement électronique sont distincts : une coque peut encore couvrir le visage alors que ses capteurs sont déjà coupés.

Cette livraison traduit les références en comportements jouables. Les gestes sont procéduraux, les temps sont réglés pour le jeu et les sons ajoutés sont synthétiques. Elle ne constitue pas une reproduction certifiée image par image ou son pour son des films. La vérification artistique des contacts, de chaque anatomie et des détails du matériel reste distincte des tests de logique.

## Commandes en chasse

Les touches ci-dessous sont les associations par défaut ; le jeu conserve les réglages de commandes du joueur.

| Action | Commande | Résultat |
| --- | --- | --- |
| Retirer le masque porté | **M** ou bouton **Retirer et ranger** | Déconnecte, retire puis range le même objet. |
| Remettre le masque rangé | **M** ou bouton **Remettre le masque** | Pose la coque, reconnecte puis rétablit les capteurs si son état est supérieur à zéro. |
| Déposer le masque | Bouton **Déposer le masque** du panneau Biomask | Retire le masque porté et le dépose ; un masque déjà rangé part de sa position de rangement. |
| Récupérer le masque au sol | **E** à proximité, **M** ou bouton **Récupérer le masque** | Prend puis range cet objet. Il faut ensuite le remettre pour réactiver les capteurs. |

Le panneau indique l'intégrité sur 100, la phase du geste, la position du masque et la vision actuellement rendue. Il distingue notamment **ACTIF**, **DÉCONNECTÉ**, **RETIRÉ**, **AU SOL** et **AUCUN**. La coque encore sur le visage, entre déconnexion et séparation, apparaît déconnectée.

Une manipulation demande un appui et des mains disponibles. Elle est refusée pendant une escalade, un saut ou une autre action qui occupe les mains, notamment un soin, une extraction, le transport d'une carcasse, certaines opérations d'équipement ou un embarquement. Les commandes de mouvement, d'attaque ou d'esquive peuvent interrompre une manipulation ; l'état obtenu respecte les transferts déjà réalisés. Une pause fige le temps du geste et ne répète pas ses sons.

## Objet, sol et récupération

`BiomaskLifecycleV1` conserve l'identité du masque, son intégrité, sa position et l'opération en cours. Les trois positions sont `worn`, `stowed` et `ground`. Un objet au sol n'existe pas simultanément dans les mains. La récupération ne crée pas une récompense, une entrée supplémentaire d'inventaire ou un second masque.

Le dépôt utilise un point du terrain fourni par la chasse. Le masque posé reste à ce point ; il ne se retourne pas et ne suit pas la marche du propriétaire. La récupération exige la proximité effective du chasseur et un trajet dégagé par la géométrie du niveau. Son admission est contrôlée avant le geste et au moment de la prise. Un objet inaccessible n'est pas téléporté dans la main.

Le rendu réutilise la pièce sélectionnée, son placement, son réglage d'ajustement à la tête, ses couleurs et ses marques. Les masques modulaires gardent l'identité de leur pièce effective ; le champ historique `biomaskId` ne peut pas fabriquer un autre masque derrière un choix modulaire explicitement absent. La transformation d'un masque tenu ou au sol contient déjà son ajustement : ses marques reçoivent cette transformation une seule fois.

Si le chargement des éléments graphiques obligerait à remplacer le masque sélectionné par un autre, le chargement signale les éléments manquants et suspend la chasse. Le repli graphique ne change pas silencieusement l'identité ni l'intégrité de l'objet.

### Pièces des bras contrôlées sans armure

La revue du geste dans le navigateur a révélé des fragments d'autres membres dans plusieurs atlas natifs de main et d'avant-bras. En position debout, ces fragments se superposaient au corps ; en tournant le poignet, ils devenaient visibles à distance du membre. Le contrôle porte sur les 36 pièces de bras et de main des six gabarits, dont les empreintes et les mesures sont conservées dans `production/biomask-lifecycle-v1/browser/limb-alpha-evidence.json`.

`biomaskLimbClipV1` conserve la composante rattachée au pivot prévu, les petits doigts ou griffes proches et la frange transparente. Son découpage est intersecté avec les découpes existantes puis réutilisé pour la peau, la peinture et le filet. Il reste limité aux six pièces de bras et de main des atlas natifs de 256 × 384 pixels ; une source ambiguë conserve sa découpe précédente. Les images du dépôt, leurs couleurs et leur enregistrement sur le squelette ne sont pas modifiés. Ce correctif est utilisé dans le rendu réel de la chasse et dans l'atelier.

## Déconnexion, branchement et sons

Les valeurs suivantes sont des secondes de simulation, mesurées depuis le début de l'opération correspondante. Elles sont des choix de conception de **La Longue Chasse**, pas des mesures des films.

| Repère | Profil standard / Jungle / Classic | Profil Feral |
| --- | ---: | ---: |
| Retrait : coupure électronique | 0,42 s | 0,28 s |
| Retrait : coque séparée du visage | 0,94 s | 0,62 s |
| Retrait : rangement ou contact au sol | 1,42 s | 0,96 s |
| Retrait : fin du geste | 1,75 s | 1,20 s |
| Pose : coque placée sur le visage | 0,72 s | 0,55 s |
| Pose : connexion | 1,08 s | 0,72 s |
| Pose : capteurs disponibles | 1,40 s | 1,05 s |
| Pose : fin du geste | 1,65 s | 1,30 s |
| Récupération : prise effective | 0,48 s | 0,48 s |
| Récupération : fin du geste | 0,85 s | 0,85 s |

Les masques identifiés `jungle` et `classic` utilisent le profil avec raccords : la déconnexion produit un bref rejet localisé et un souffle. Le profil `feral` représente un masque osseux partiel et n'ajoute pas ces durites. Un identifiant non reconnu utilise le profil standard sans durites : la forme d'une coque ne suffit pas à lui attribuer cette plomberie.

Le son suit les événements du geste : ouverture, souffle éventuel, manipulation, pose, connexion, démarrage, contact au sol, impact et panne. Chaque repère franchi produit son événement une fois ; le rendu n'avançant pas la simulation, dessiner plusieurs fois une même image ne rejoue pas le son. Le souffle et le contact au sol émettent aussi un faible événement de bruit dans la chasse.

Les nouvelles recettes audio mélangent des bruits filtrés et des tonalités dans le moteur sonore existant. Elles passent par son volume et son nettoyage habituels. Le moteur peut utiliser un fichier sonore enregistré pour l'identifiant correspondant, mais cette livraison ne fournit pas d'échantillonnage authentifié des bandes sonores des films. La durée du souffle, son filtrage et les sons de connexion sont des créations pour le jeu.

## Vision et assistance électronique

Le mode choisi par le joueur et le mode effectivement rendu sont séparés. Les quatre choix existants — naturel, thermique, électro et technologie Predator — restent les quatre modes sélectionnables. Le retrait ne change pas ce choix mémorisé. La pose rétablit exactement ce mode au repère de remise en route, sans imposer automatiquement la vision thermique.

Pour le profil Jungle / Classic inspiré de **Predator (1987)**, la déconnexion donne une vision native rouge et orange. Le traitement utilise les signatures de chaleur des matières et des sprites du moteur ; il prend en compte les règles existantes de boue et de refroidissement. Les couleurs, les images et les primitives sont traitées dans le pipeline de vision. Il ne s'agit pas d'un filtre CSS rouge appliqué par-dessus une scène inchangée.

`jungle-1987` est une interprétation visuelle explicite. Une identité de personnage connue prend priorité. Pour le chasseur original de la campagne, sélectionner un masque Jungle / Classic sert de choix de présentation documenté. Cela ne signifie pas que le masque transforme la biologie du porteur. Les profils Feral et les autres identités ne reçoivent pas arbitrairement la même vision native : ils utilisent une vue naturelle sans assistance, faute de modèle spécifique validé. Ce choix lisible n'affirme pas que tous ces personnages partagent un spectre canonique identique.

| Fonction | Masque connecté et fonctionnel | Masque déconnecté, retiré, au sol ou cassé |
| --- | --- | --- |
| Modes de vision électroniques | Mode choisi disponible | Vision native du profil ; sélection électronique indisponible |
| Scanner | Fonctionnement habituel | Refus et aucune consommation de scan |
| Verrouillage plasma | Selon arme, cible et ligne de vue | Verrouillage effacé ; visée manuelle conservée |
| Acquisition automatique hors plasma | Cible proche visible, selon les règles de visée | Aucune acquisition automatique ; pointeur manuel conservé |
| Faisceaux de visée et flash des lentilles | Selon le matériel équipé | Coupés |
| Traces et révélations dépendant du masque | Selon les règles de vision | Aides électroniques coupées |

Une exception étroite est conservée pour les souvenirs écrits qui possèdent une `authoredScene` et déclarent explicitement `equippedVision: false` : leur action d'observation locale à l'œil nu demeure accessible. Elle ne devient pas un scanner électronique gratuit. Une carte personnalisée sans scène écrite ne bénéficie pas de cette exception en ajoutant simplement la restriction.

Le camouflage et les fonctions indépendantes de l'équipement suivent leurs propres règles. La V1 n'invente pas de contrôle à distance d'un masque posé au sol, ni une reproduction du piège de visée détachée de **Prey**.

## Impacts, dégâts et panne

L'intégrité du biomask est distincte de la santé et de l'armure du joueur. La chasse ne retire pas des points au masque à chaque perte de santé. Elle exige un impact localisé sur la zone supérieure de la tête et une coque physiquement portée à cet instant. Un tir au torse, un projectile arrêté par la couverture ou un dégât sans impact de tête ne réduit pas son intégrité.

Dans cette adaptation, la zone de tête va jusqu'à 34 % de la hauteur du personnage depuis son sommet, avec la petite marge supérieure utilisée par la collision. Un impact admis retire `min(60, dégâts × 2,5)` points d'intégrité. Ces valeurs sont des paramètres de jeu. Le masque peut encore subir un impact entre sa déconnexion électronique et sa séparation physique du visage.

Une coque marquée ou fissurée reste utilisable tant que son intégrité est supérieure à zéro. Des marques de casse procédurales apparaissent sous 75 points. Sous 60 points, le masque encore connecté peut montrer des fissures optiques et de petits défauts de bord ; le centre de la vue reste libre. Le réglage de mouvements réduits fige les fragments animés. Les seuils et les formes de fissure ne prétendent pas reproduire une résistance ou une pièce précise des films.

À zéro, les capteurs s'arrêtent immédiatement et un retrait d'urgence vers le sol est engagé. Si une situation empêche le geste, la panne électronique reste effective. Une interruption règle le transfert du même objet ; elle ne reconnecte pas un masque cassé. Le masque ou ses pièces restent récupérables, mais récupérer un objet à zéro le conserve à zéro et ne permet pas de le remettre en service.

Il n'y a pas de réparation de terrain dans cette livraison. Le fait qu'un masque présente des dommages visibles ne justifie pas, à lui seul, une panne immédiate : le Classic de **Predators** constitue justement une référence de masque endommagé remis en place.

## Sauvegarde et portée de la persistance

Les captures de la chasse conservent l'identité, l'intégrité et la position du biomask dans une structure indépendante. Les lecteurs vérifient la cohérence entre la coque, l'opération et la disponibilité électronique. Une donnée invalide ou appartenant à un autre masque n'est pas remplacée par un objet intact.

La reprise conserve le masque enregistré. Réessayer depuis un ancien point de contrôle conserve l'état du masque de la tentative courante, y compris sa panne et sa position au sol ; ce parcours ne sert pas à le réparer ou à le dupliquer. Une opération en cours est réglée par la logique d'interruption lors des reprises qui l'exigent, sans rejouer artificiellement toute sa bande sonore.

**Cette persistance concerne la chasse active, ses reprises et ses essais.** La V1 n'instaure pas un inventaire de durabilité de campagne commun à toutes les missions. Le démarrage d'une nouvelle chasse initialise encore le masque choisi par l'apparence. L'abandon d'un masque ne doit donc pas être présenté comme une perte matérielle définitive entre missions. Les systèmes et modes séparés qui n'utilisent pas ces parcours demandent une intégration et une validation propres.

Les compagnons utilisent leur propre état visuel : ils ne reprennent pas le masque cassé, le geste ou l'objet posé du joueur.

## Références et niveau de preuve

Les références suivantes ont servi à distinguer le matériel attesté, les différences de conception et les adaptations du jeu. Les métadonnées des extraits sous licence et les textes accessibles ont été consultés. Cette recherche ne constitue pas un visionnage minuté image par image des vidéos ni une analyse de leurs pistes audio.

| Source | Apport vérifiable et usage dans cette version |
| --- | --- |
| [Predator — extrait Movieclips sous licence, retrait face à Dutch](https://www.youtube.com/watch?v=80EaBRgGylo) | Référence de la scène de retrait volontaire. Sert à orienter le profil Jungle de 1987 ; ne fournit pas les temps exacts du tableau ni des sons extraits. |
| [Predator 2 — extrait Movieclips sous licence](https://www.youtube.com/watch?v=nzz_3bQHyiY) | Référence d'un retrait du masque dans un autre contexte, par Harrigan. Cette V1 n'ajoute pas une mécanique universelle d'arrachement par tout adversaire. |
| [Greg Nicotero, entretien de tournage de Predators](https://www.comingsoon.net/horror/news/718246-a-set-visit-to-predators-part-1-page-2) | Témoignage direct sur Classic, son équipement dispersé et sa remise en équipement. Soutient l'objet récupérable et réutilisable ; les détails des commandes sont une adaptation. |
| [Propstore — biomask et costume de Classic identifiés à l'écran](https://propstore.com/product/predators/lot-274-classic-predators-derek-mears-screen-matched-bio-mask-and-distressed-costume-with-decapitated-head/) | Description de l'accessoire de production et de ses dommages correspondant au masque ramassé après la libération de Classic. Confirme l'intérêt de distinguer dommages visibles et destruction fonctionnelle. |
| [Prey — notes officielles de production, 20th Century Studios](https://lumiere-a.akamaihd.net/v1/documents/prey_final_production_notes_bios_59_82be4e25.pdf) | Description du masque osseux de StudioADI, de son apparence ancienne et de son matériel de visée. Justifie de distinguer Feral du masque fermé Jungle, sans lui attribuer les mêmes raccords. |
| [Dan Trachtenberg — entretien direct](https://www.avpgalaxy.net/website/interviews/dan-trachtenberg-2/) | Discussion des variations de la vision Predator selon les films. Sert à éviter d'ériger la présentation native de 1987 en règle biologique universelle. |
| [Predator: Hunting Grounds — notes officielles du correctif 2.50](https://predator.illfonic.com/news/patch-notes-2-50/) | Mention d'une correction empêchant certains masques détruits de réapparaître. Précédent de jeu pour l'absence de réparation ou de duplication automatique ; ce n'est pas une règle universelle des films. |
| [Stan Winston School — fabrication des costumes de Predator 2](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits) | Témoignages de l'équipe de fabrication sur les différences de tête du City Hunter. Appuie la nécessité d'un ajustement propre à la tête et au masque, plutôt qu'une silhouette supposée commune. |

Les durées, points d'intégrité, zones de dégâts, commandes, synthèses sonores, défauts optiques et seuils de panne sont des règles originales de cette version. Les médias existants restent les médias existants ; le geste procédural et les fissures ne valent pas création ou validation artistique d'un nouveau masque cassé.

## Organisation et vérification

| Élément | Rôle |
| --- | --- |
| `app/game/systems/biomaskLifecycleV1.ts` | Identité, positions, phases, interruptions, dégâts et validation sérialisée |
| `app/game/biomaskPresentationV1.ts` | Gestes, contacts des mains, objet tenu ou au sol, souffle, fissures et recettes sonores |
| `app/game/biomaskLimbClipV1.ts` | Découpe en mémoire des fragments étrangers aux mains et bras natifs |
| `app/game/biomaskVisionV1.ts` | Choix du profil natif et transition entre capteurs disponibles et vision sans assistance |
| `app/game/visionMaterials.ts`, `visionCanvas.ts`, `visionPaintV271.ts` | Transformation des signatures thermiques, sprites et primitives dans le pipeline existant |
| `app/game/HuntCanvas.tsx` | Commandes, collisions, assistants électroniques, sauvegardes et rendu en chasse |
| `app/dev/biomask-lifecycle/` | Atelier de revue du compositeur réel et des étapes du geste |

La route de développement `/dev/biomask-lifecycle` expose le compositeur réel du chasseur, les phases, les états, la vue des matières et des commandes d'inspection. Elle sert à revoir les contacts, orientations et adaptations d'anatomie. Ses échantillons de matières ne constituent pas une nouvelle scène de chasse ni une preuve de couverture de tous les modes.

Les tests d'intégration compilent la fermeture réelle de `HuntCanvas` en mémoire et lui ajoutent des exports de test. Ils utilisent ses commandes, collisions, scans, clones et lecteurs de sauvegarde. Ils vérifient notamment la déconnexion avant séparation, la récupération d'un seul objet, les tirs tête/torse et la couverture, les dégâts entre déconnexion et séparation, la panne, les reprises sans réparation, le refus des aides hors ligne, l'exception d'observation écrite, l'indépendance des compagnons et l'ajustement unique des marques.

La commande ciblée suivante a passé **17 tests sur 17** pendant cette livraison, sans test ignoré :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/biomask-hunt-integration-v1.test.mjs \
  tests/user-hunter-mask-runtime.test.mjs
```

Les suites `biomask-lifecycle-v1`, `biomask-presentation-v1`, `biomask-native-vision-v1` et `biomask-capture-checkpoint-v1` complètent la vérification des modules. Les tests de vision couvrent aussi la boue, le refroidissement, le traitement des styles et l'absence de mutation des images sources. Les résultats automatisés ne certifient pas les pixels, le timbre acoustique ou la fidélité artistique de chaque paire tête/masque : ces points demandent la revue visuelle et sonore des assets effectivement chargés.

La configuration `tsconfig.biomask-lifecycle-v1.json` étend les options strictes du projet et limite les points d'entrée au périmètre modifié, avec leurs dépendances réelles. Elle permet de reproduire la compilation sur un environnement disposant de moins de mémoire que celle nécessaire à tout le dépôt :

```bash
node --max-old-space-size=3072 node_modules/typescript/bin/tsc \
  --noEmit --project tsconfig.biomask-lifecycle-v1.json
node scripts/qa-biomask-lifecycle-v1.mjs
```

Le script navigateur utilise Chromium (`CHROMIUM_EXECUTABLE` permet d'indiquer son chemin), le composant de l'atelier, le compositeur du jeu et les blobs graphiques exacts de `HEAD`. Il refuse les images manquantes et vérifie que les sources exécutées n'ont pas changé pendant la mesure. Les captures et le résultat détaillé sont dans `production/biomask-lifecycle-v1/browser/`.

### Résultats finaux

La suite ciblée unifiée a réussi **136 tests sur 136** répartis dans 16 fichiers, sans test ignoré. ESLint a vérifié 24 fichiers sans erreur ni avertissement. La compilation ciblée avec la configuration portable a terminé avec un code de sortie 0 et aucun diagnostic. Les commandes et les empreintes des fichiers vérifiés figurent dans `production/biomask-lifecycle-v1/verification.json`.

La vérification navigateur finale a réussi **22 contrôles**, produit **12 captures** et chargé **113 ressources graphiques exactes du dépôt**, sans ressource manquante ni erreur JavaScript. Les six gabarits ont été observés avec l'équipement masqué pour contrôler les appuis. Le moteur sonore a effectivement démarré 44 sources Web Audio pendant le parcours ; ce résultat constate l'exécution audio et ne mesure pas sa ressemblance acoustique avec les films.

Le typecheck global du dépôt n'est pas déclaré validé : une tentative avec 6 Go a été interrompue par le système avant tout diagnostic. Le build et le déploiement de production complets ne font pas partie des résultats ci-dessus.
