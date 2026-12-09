# Canopy et cartes de l’atelier — reprise V258

Cette reprise reconstitue le comportement de la séquence V257 sur l’arbre actuel, après récupération de la base V254. Les anciens résultats de tests et de navigateur V255–V257 perdus ne sont pas réutilisés comme validation. Les fichiers d’origine récupérables conservent leurs octets.

## Canopy Glider

Le garage conserve sa vue fixe et propose un panneau « Déploiement des ailes · cinq poses ». Le lecteur est monté seulement à l’ouverture du panneau. Il commence sur les ailes déployées, permet le choix direct de chacune des cinq poses et avance par pas de 360 ms lors du repli ou du déploiement. La lecture s’arrête aux extrémités, sur un choix manuel, à la fermeture du panneau, quand le document est masqué et quand les mouvements réduits sont activés.

Les cinq sources doivent être décodées à leur dimension native de 1536 × 1024 avant une lecture. Une source indisponible ou de mauvaise dimension bloque la lecture et laisse les autres poses consultables. Le bouton de reprise ne recharge que les sources en échec. Chaque reprise utilise une nouvelle URL ; la dernière tentative reste conservée dans un registre limité aux cinq sources, y compris après fermeture ou changement de modèle. Les callbacks d’une tentative remplacée ne peuvent pas résoudre la suivante.

Les quatre PNG récupérés dans `public/game/mobility/v257/canopy-glider/` sont des copies exactes des originaux générés de la session précédente. La cinquième pose réutilise `public/game/mobility/v254/stations/15_canopy_glider__3q_left__controls-r2.png`. Le manifeste `app/game/data/canopyDeploymentV257.json` et le reçu `production/freeroam-recovery-v258/canopy/recovered-sources.json` portent les dimensions, tailles et SHA-256.

Ce lecteur est une étude locale sans mutation de campagne. Il n’ajoute ni vol ni nouvelle pose du pilote. Le harnais varie entre les images ; les cinq sources restent `generated-unvalidated`, sans certification 1:1 ni admission de nouveaux contacts avec le pilote.

La recette `scripts/qa-canopy-deployment-v258.mjs` utilise le véritable `MobilityGarage` et son écrivain de sauvegarde. Elle contrôle le chargement à l’ouverture, les cinq poses, les interruptions, les mouvements réduits, la vue à 390 px, les octets de sauvegarde, une panne HTTP et un PNG 1 × 1 volontairement placé dans le cache. Les résultats actuels et captures sont dans `production/freeroam-recovery-v258/canopy/browser-verification.json`.

## Alias de catalogue explicitement raccordés

| Référence historique | Référence source conservée | Modèle |
| --- | --- | --- |
| `arme-necadek-neca-dek-fouet-de-razor-grass` | `v182-dek-arme-dek-fouet-razor-grass-deploye` | `dek-whip-neca` |
| `arme-phgvalkyrie-valkyrie-norse-hammer` | `v182-illfonic-arme-valkyrie-norse-hammer` | `valkyrie-norse-hammer-phg` |

Le registre n’utilise aucun rapprochement de nom. Il refuse les alias chaînés, les identifiants déjà enregistrés, les cibles multiples et les accessoires portés. Dek reste lié à son édition NECA, Valkyrie à Predator: Hunting Grounds. Les références du fouet enroulé et déployé restent distinctes ; le choix du modèle ne force pas l’état de son rendu en jeu et ne modifie ni emport ni déblocages.

## Carte du dispositif médical Feral

La carte utilise exclusivement `v185-feral-prey-screen-gadget-feral-camo-reveal-dispositif-medical`. Elle indique la compatibilité du corps avant le choix. Un corps sans prise qualifiée peut enregistrer ce choix cosmétique ; le rendu du dispositif reste absent tant que le corps et la main visibles ne disposent pas de raccord mesuré. Le choix reste conservé lors d’un changement de corps et peut être retiré dans le brouillon de la Forge puis confirmé.

Le geste emploie les phases du Medicomp existant. La carte ne promet aucune charge, amélioration de soin ni objet visible au repos. Les détails et vérifications du rendu de soin appartiennent au module médical V257 et à sa nouvelle recette V258.

## Inventaire recompté

L’inventaire courant est produit par `scripts/audit-modular-recovery-v258.mjs`. Il lit les manifestes actuels, consulte les octets Git lorsque le checkout est partiel et conserve les empreintes des manifestes inspectés. Il ne traite pas l’absence locale d’un fichier comme une absence d’art.

Après les deux alias, le dispositif de soin et le plastron Boar, la couverture comporte 406 références : 72 modules natifs, 6 références modulaires, 46 références d’arsenal, 8 accessoires corporels ou d’action, 13 études de teinte et 15 études de matière. Les 246 références non raccordées comprennent 5 études fixes déjà disponibles, laissant 241 références classées « à illustrer / relier » par l’atelier. Ce compteur porte sur des références, et ne constitue pas un nombre d’images à générer.

Le registre d’archives fournit 88 images dans 26 groupes de customisation ; leurs 88 jeux d’octets ont été vérifiés. Trente-neuf de ces images n’ont pas d’équivalent SHA dans le catalogue d’arsenal. Cette comparaison ne mesure pas leur raccordement à un corps : le plastron Boar, par exemple, est un accessoire hors arsenal et reste inclus dans ces 39 images.

La seule référence restante dont l’ID apparaît directement sur un enregistrement image est l’effet de canon City Hunter, `v183-city-plasmacaster-city-hunter-effet-d-explosion-du-canon`. La présence d’un effet automatique dans le rendu du canon ne suffit pas à en faire un choix de modèle ou une pièce corporelle du catalogue ; la couverture doit être interprétée avec cette limite.

Les genouillères Jungle gauche et droite sont des sources indépendantes vérifiées, mais aucun identifiant de genouillère Jungle distinct n’a été trouvé dans le catalogue V181–V186. Leur raccordement ne doit pas prétendre avoir terminé une armure complète. Les mains de figurines, pièces à tenon et études de corps entier demandent une revue de composition avant toute utilisation anatomique.

Les sorties détaillées sont `production/freeroam-recovery-v258/inventory/current-remaining-inventory.json`, `archive-customisation-sources.json` et `remaining-references.csv`. La feuille de couverture existante `docs/customisation-yautja-v249-coverage.csv` est régénérée à partir du même code.


## État de vérification : Canopy PASS, Forge PARTIAL

Les 19 tests ciblés exécutés sur `canopy-deployment-v257`, `hunter-official-arsenal-v251` et `hunter-customization-v249` ont réussi après le raccord du plastron Boar. Ils couvrent notamment les octets et dimensions natifs, le registre borné des URL de reprise, les deux alias exacts, les états Dek, la normalisation des sauvegardes et le décompte courant. Le lint ciblé a terminé avec zéro erreur et trois avertissements existants sur les images natives des anciennes cartes et de la Forge.

La recette Canopy est **PASS** : cinq groupes de contrôles, quatre captures, aucune erreur JavaScript ni source absente. La recette de Forge complète est **PARTIAL**. Son dernier reçu conserve le statut **FAIL** de l’interruption ; les essais interrompus ne sont pas fusionnés en un succès.

| Essai | Étapes effectivement atteintes | Groupes terminés | Captures de cet essai | Issue |
| --- | --- | ---: | ---: | --- |
| Canopy, premier navigateur | Chargement différé, poses, lecture et interruptions, visibilité/mouvements réduits/390 px | 3 | 2 | Arrêt du contexte Chromium avant le cas de cache ; harnais ensuite corrigé |
| Canopy, recette complète | Tous les groupes, y compris PNG de mauvaise dimension en cache, reprise après remontage et panne HTTP | 5 | 4 | PASS, reçu `canopy/browser-verification.json` |
| Forge, premier navigateur | Fiche exacte Boar, brouillon, annulation, confirmation et rechargement | 1 | 1 | SIGKILL pendant le changement de corps |
| Forge, sélecteur de pose | Même parcours initial Boar | 1 | 1 | Sélecteur de recette ambigu, corrigé en `select[data-pose]` ; reçu `boar/browser-attempt-selector.json` |
| Forge, session continue | Parcours initial, trois corps/quatre poses/alpha, retrait et restitution des pièces ; arrivée à l’avertissement médical avant choix | 3 | 8 | Processus interrompu avec code 137 ; pas de reçu final complet |
| Forge, construction du harnais | Aucun navigateur, service esbuild arrêté à deux reprises | 0 | 0 | Aucune validation produit issue de ces constructions |
| Forge, dernière session fractionnée | Parcours initial Boar puis contrôle complet du corps natif ; arrêt pendant la capture Hornhead | 1 | 3 | FAIL, reçu `boar/browser-verification.json` et point de progression distinct |

Le nombre individuel d’assertions n’était pas instrumenté dans ces essais ; aucun total rétrospectif n’est inventé. Les nombres du tableau sont ceux des groupes terminés et des captures effectivement produites, relevés dans les reçus ou la sortie des commandes. Le script préparé ensuite compte les assertions réussies pour les prochains essais, mais cette nouvelle instrumentation n’a pas été exécutée dans cette reprise.

Le dernier reçu mesure le camouflage sur **37 527 pixels natifs occupés**, avec une différence alpha maximale de **1** et une différence prémultipliée maximale d’environ **1,10**. Il comporte zéro `pageerror`, zéro source introuvable et aucun fichier du bundle modifié pendant cet essai. Les captures Hornhead/Spiked et l’avertissement Feral de la session continue restent des observations consultables ; elles ne complètent pas artificiellement le reçu final interrompu. Les captures DOM/Canvas n’emploient pas toutes le même état de biomask : elles servent au contrôle de la pièce et de sa composition, pas à une affirmation d’égalité intégrale des deux images.

Les arrêts SIGKILL, code 137 et fermetures de Chromium sont compatibles avec une pression mémoire de l’environnement. Ils ne constituent pas une preuve de fuite produit, ni une preuve d’absence de fuite. La préparation a séparé la compilation du navigateur, borné le heap Node, limité le parallélisme et la mémoire Go d’esbuild, limité à six PNG le cache binaire du serveur de recette et prévu des sessions par corps conservant exactement les octets de la sauvegarde. Ces adaptations du harnais ne remplacent pas une recette d’endurance d’une session de jeu continue.

### Mode cartes préparé, non exécuté

`qa-modular-workshop-v258.mjs --cards-only --reuse-bundle` permet de reprendre seulement les cartes Feral et les deux alias à partir du bundle conservé dans `/tmp/yautja-modular-workshop-v258/`. Avant utilisation, chaque source réellement compilée doit encore correspondre à son empreinte ; une divergence impose une reconstruction. Le pilote de recette, exécuté directement, est relevé avec sa propre empreinte courante.

Ce mode écrit `cards-browser-verification.json`, distinct du reçu Boar. Il ne peut pas écraser le statut partiel de la recette complète. Il doit encore vérifier en navigateur le choix médical sur corps incompatible, sa conservation après confirmation/rechargement/changement de corps, son retrait, puis les choix exacts Dek et Valkyrie. Les contrôles runtime du geste et du canon restent à la charge de la recette médicale dédiée.

## Nouvelle étude Canopy entièrement repliée pour le transport

`production/freeroam-recovery-v258/canopy/stowed-transport-study-v258.png` est une nouvelle étude séparée, de 1536 × 1024, SHA-256 `e6d9c1159324df52b011405176b8bc465e31c9db54915a1eda3003c1edd13977`. Le relevé du producteur constate trois nervures par aile, deux prises et deux étriers, avec 1 100 374 pixels à alpha nul. Le châssis a été redessiné et aucun raccord de transport n’est mesuré. Cette image reste **generated-unvalidated** et **non admise au runtime**. Elle ne modifie ni les cinq poses du lecteur ni leurs SHA.

Le second chemin de référence du reçu de génération a été corrigé vers le fichier existant `public/game/mobility/v257/canopy-glider/folded-3q-left.png`. Cette correction de provenance ne valide pas la nouvelle étude.
