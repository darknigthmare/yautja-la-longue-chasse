# V246 / V249 / V250 — Présence modulaire, compagnons et atelier de personnalisation

## État de livraison — 8 décembre 2026

Ce lot corrige la présence du personnage équipé dans la traversée libre, le suivi des compagnons et les animations de base de Homeworld. Il rend également accessibles, dans un même brouillon de personnalisation, des réglages et des références déjà présents dans les données du jeu. Le travail part de la PR 252, révision `e509330c`.

Les corrections de déplacement des compagnons s'appliquent aux **nouvelles sorties enregistrées avec `companionMotionVersion: 246`**. Les sorties historiques gardent leur simulation d'origine afin que leurs commandes enregistrées puissent être rejouées à l'identique. Le rendu modulaire et les réglages de l'atelier ne constituent pas une certification artistique 1:1 : les vues manquantes, les anatomies propres à certains profils et les pièces encore au stade de référence sont détaillées ci-dessous.

Les recettes isolées de l'atelier et du cavalier Canvas disposent de résultats enregistrés. Le complément V250 ajoute les trois corps précisés par les images de l'utilisateur ; leur production et leurs limites sont détaillées dans le [rapport des références fournies](corps-reference-v250.md). La branche n'est ni fusionnée ni déployée.

## 1. Personnage équipé à pied et sur son transport

Le hangar transmet désormais au rendu de la traversée l'apparence enregistrée, l'armure, les armes, les équipements et l'identité du gantelet. Le joueur à pied utilise son corps modulaire sélectionné. Sur une monture ou un véhicule disposant d'une image, le même personnage est composé avec les points de contact de la selle, des mains et des pieds.

| Élément | Comportement livré |
|---|---|
| Corps natifs | Les six corps conservent leurs propres découpes anatomiques et leur placement enregistré. |
| Variantes utilisateur | Les parties sélectionnées, les remplacements compatibles et le retrait du masque suivent la sélection existante. |
| Armure et accessoires | Masque, plaques, gantelet, armes sélectionnées, équipements et trophée `skull-spine` sont repris par le rendu Canvas. Les plaques de membre utilisent leur silhouette de raccord. |
| Armes portées | Les armes sélectionnées pouvant être rangées sont disposées au dos ou à la ceinture pendant la traversée, afin de laisser les mains disponibles pour les commandes et les rênes. |
| Cavalier | Le solveur monté existant ajuste les membres aux contacts. Les parties éloignées, proches et les mains sont réparties en passes de profondeur autour du transport. |
| Transport stationné | La même identité de transport reste visible sans cavalier. |
| Images indisponibles | Une identité sans illustration adaptée n'est pas remplacée par une autre monture ou un autre véhicule. Le repli existant reste un indicateur. |

Le skimmer et Kha-rha utilisent des points observés sur leurs images de traversée. Les autres montures réutilisent les calibrages de selle disponibles. Les véhicules ne disposant que d'une image de catalogue gardent un placement de présentation explicitement classé `catalogue-preview` ; cette classe n'est pas une validation de cockpit.

L'échelle de morphologie s'applique à l'ensemble enregistré : corps, armure et accessoires. Pour le cavalier, les cibles de contact sont ajustées avant l'application de la largeur afin de conserver les points d'appui. Le contrôle automatisé vérifie ces contacts ; il ne valide pas, à lui seul, l'occlusion de chaque pixel ou la perspective du dessin.

Sources de mise en œuvre : [adaptateur Canvas](../app/game/homeworldTraversalAvatarV246.ts), [contacts des transports](../app/game/homeworldTraversalRiderV246.ts), [rendu de traversée](../app/game/homeworldTraversalRendererV231.ts), [raccord du hangar](../app/game/MobilityGarage.tsx).

## 2. Compagnons : déplacement autonome et compatibilité des sauvegardes

L'ancien suivi recalculait une position derrière le joueur à partir de son orientation. Un demi-tour déplaçait donc immédiatement la cible du compagnon autour du joueur. Une récupération au-delà de 1 500 unités pouvait également repositionner directement le compagnon.

Pour les nouvelles sorties V246, chaque compagnon possède sa position, sa vitesse, son orientation et sa distance parcourue. Il suit une trace des positions réellement parcourues par le joueur, avec du retard et une anticipation locale. Tourner sur place ne déplace pas cette trace et ne fait pas tourner la formation autour du joueur.

Le déplacement accélère et freine progressivement. Le moteur de collision et de terrain existant accepte, dévie ou refuse chaque pas ; l'animation et la distance du compagnon utilisent ensuite le déplacement effectivement accepté. Un compagnon arrêté contre un obstacle n'avance donc pas artificiellement son cycle de marche. Les ordres de piste, rabattage, attaque et rappel du chien restent raccordés au système existant.

La nouvelle branche ne contient pas la récupération par téléportation de l'ancien suivi. Le rattrapage reste un déplacement physique borné. La trace conserve au plus 384 points : cette limite borne la mémoire, elle ne garantit pas une navigation globale dans toutes les configurations du monde. Les tests de collision et de contournement décrits plus bas ne remplacent pas une recette de tous les passages étroits et de toutes les poursuites.

### Reprise d'une sortie existante

`companionMotionVersion` fait partie de la configuration de départ enregistrée et de la reconstruction du checkpoint. Une ancienne sortie sans ce champ conserve l'algorithme historique ; elle n'est pas migrée silencieusement vers des résultats de combat ou des positions différents. Les empreintes de l'état complet des replays V225 et V231 historiques restent identiques dans les tests de régression.

Pour observer le nouveau suivi sur une sauvegarde existante, il faut terminer ou quitter la sortie historique puis commencer une **nouvelle sortie**. La sélection du chien et son identifiant de catalogue sont alors capturés pour son rendu.

Sources : [locomotion V246](../app/game/systems/homeworldCompanionMotionV246.ts), [simulation de traversée](../app/game/systems/homeworldOpenWorldV225.ts), [checkpoints](../app/game/systems/homeworldTraversalCheckpointV236.ts).

## 3. Poses des chiens et provenance des images

Huit PNG déjà produits sont réutilisés à l'identique depuis la **PR 287**, commit **`98c4ded4426766ce5d55783409084cbf946b7b24`**. Il ne s'agit pas de nouvelles illustrations réalisées dans ce lot.

| Identité de catalogue | Famille d'images | Poses disponibles |
|---|---|---|
| `tracker-hound-2010` | `tracker-hound-2010-*` | `idle-right`, `stride-a-right`, `stride-b-right`, `bite-right` |
| `user-preddog-2018` | `assassin-hound-2018-*` | `idle-right`, `stride-a-right`, `stride-b-right`, `bite-right` |

Les poses de déplacement dépendent de la distance propre au chien. L'arrêt sélectionne sa pose de repos, et l'attaque dispose d'une pose de morsure. Le cycle conserve une échelle commune et un ancrage au sol. Les autres identités de compagnons gardent leur propre image : un chien original n'est pas remplacé par un chien de film pour lui attribuer artificiellement ce cycle.

Le [manifeste de provenance](../app/game/data/homeworldCompanionArtV246.json) conserve dimensions, bornes alpha, pivots, références et SHA-256. Les fichiers se trouvent dans `public/assets/hunt-support-v1/`. Le test d'art vérifie les huit empreintes, les dimensions et la transparence.

Chaque image est une vue latérale orientée à droite. Son affichage réfléchi vers la gauche ne crée pas une nouvelle vue dessinée. Les statuts d'origine restent `generated-unvalidated` et `not-certified-1-to-1`.

## 4. Animations Homeworld : trois niveaux de représentation

Les acteurs ne disposent pas tous du même matériau graphique. Le lot conserve cette distinction au lieu d'attribuer un cycle complet à un dessin unique.

| Représentation | Animation et ancrage |
|---|---|
| Corps modulaire articulé | Pose de repos avec respiration et mouvements d'attention discrets ; marche distincte de la course ; articulation des membres avec le même rig que l'équipement. |
| Jeune joueur avec atlas natif | Poses natives par direction ; progression des images liée à la distance réellement parcourue ; orientation retenue à l'arrêt ; respiration légère sur la pose de repos. |
| PNJ ou civil à dessin unique | Respiration verticale légère, limitée à ±0,3 %, autour du support mesuré au sol. Ce traitement ne fournit ni pas dessinés supplémentaires ni articulations absentes du dessin. |

Les marcheurs possédant déjà un cycle natif conservent leur source de mouvement. Les recrues de traversée utilisent leur orientation et leur distance propres ; leur animation n'emprunte plus la vitesse et les pas du joueur.

Les animations s'appuient sur l'horloge de simulation de leur scène. Aucun timer par figurant n'est ajouté. La pause immobilise cette horloge. Les chemins raccordés prennent en compte la réduction des animations : poses stables et suppression des mouvements secondaires. Les identifiants des acteurs permettent de décaler les repos lorsque l'appelant les fournit.

Un défaut de pivot découvert pendant la revue a été corrigé : lorsque la stature change, le `transformOrigin` exprimé en pixels est redimensionné avec le placement. Le retournement horizontal d'un jeune ou d'un grand corps conserve ainsi son support mesuré au lieu de le déplacer latéralement.

Sources : [mouvement du rig](../app/game/homeworldRigMotionV1.ts), [personnage Homeworld](../app/game/HomeworldModularHunter.tsx), [jeune joueur](../app/game/HomeworldYouthMotionV74.tsx), [PNJ à dessin unique](../app/game/HomeworldNpcSpriteV84.tsx).

## 5. Morphologies : six corps natifs, 25 profils et 49 variantes modulaires

Les catégories correspondent à des niveaux différents de représentation :

- **Six corps natifs** : `classic`, `elder`, `super`, `feral`, `huntress`, `young`, avec leurs propres découpes existantes.
- **25 profils de référence** : aux 20 profils initiaux s’ajoutent City Hunter, Falconer, Tracker, Assassin / Upgrade et Couronne osseuse, cette dernière classée comme dessin fourni sans identité canonique confirmée. Un profil seul ne prouve pas qu’un corps dédié est produit.
- **49 variantes modulaires utilisateur** : les 46 corps antérieurs sont conservés ; Spiked Tail, Hornhead et Couronne osseuse ajoutent 45 segments anatomiques et 47 éléments d’équipement. Le manifeste comprend 1 446 parties et deux collections d’accessoires. Ces variantes restent `generated-unvalidated`.

Ces inventaires se recouvrent et ne doivent pas être additionnés comme un nombre de races ou de personnages certifiés.

### Stature en jeu

Les coefficients sont des **choix artistiques de mise en scène**, sans unité. Ils ne représentent pas des tailles canoniques en mètres.

| Corps ou profil | Coefficient de stature avant corpulence |
|---|---:|
| Classic | 1,00 |
| Elder | 1,04 |
| Super Predator | 1,18 |
| Feral | 1,06 |
| Huntress | 0,98 |
| Young | 0,76 |
| Assassin / Upgrade, sur proxy Super | 1,46 |

Les quatre corpulences conservent leur matrice de compatibilité : 17 couples corps/corpulence sont autorisés. Leurs coefficients de largeur et de hauteur s'appliquent au groupe complet. Assassin ajoute une largeur relative de 1,08 à sa stature avant le coefficient de corpulence.

Le corps Super dispose donc de ses propres éléments et d'une stature distincte de Classic. **Assassin demeure un proxy** : agrandir Super ne produit pas son articulation de jambe, son exopeau, ses états d'armure ou ses volumes de tête. Une anatomie dédiée et ses vues restent à réaliser. La tentative de génération de ce kit a été refusée par le service ; aucun nouveau dessin Assassin n’est livré.

La photographie précisée par l’utilisateur pour « Spiked One » est associée à Spiked Tail et a servi à son nouveau corps. Hornhead dispose aussi de ses propres segments. Le deuxième dessin est nommé « Couronne osseuse — référence fournie » ; aucun auteur ou nom canonique n’est inventé. Les profils chargent leurs vrais corps dédiés ; choisir ensuite un corps natif retire l’ancienne sélection modulaire. Le [rapport V250](corps-reference-v250.md) contient les sources, les planches de comparaison et les limites.

Source des coefficients : [morphologie en monde](../app/game/hunterWorldMorphologyV1.ts).

## 6. Atelier V249 et couverture des personnalisations

La forge réunit désormais dans le même brouillon les corps et profils, les réglages avancés du visage et du dos, les six sélections indépendantes de reconstruction cybernétique, les variantes modulaires, les équipements composés et l'archive des pièces. Confirmer enregistre l'ensemble ; annuler restaure l'apparence enregistrée.

Les réglages fins ajoutés ou restaurés concernent notamment les trois points du laser, les couleurs et délais des lames, les compartiments du sac, les accroches du masque, les deux objets par emplacement de ceinture, leurs couleurs et celles des pointes des dreadlocks. Les modifications de sacs et de ceinture sont cosmétiques et ne distribuent pas d'objets de gameplay.

L'audit V249 couvre les **34 catégories source** et **406 références** :

| État du catalogue | Nombre de références |
|---|---:|
| Réutilisation d'un module existant | 67 |
| Teinte interprétée | 13 |
| Étude locale de matériau | 15 |
| Référence liée à un nouveau module V250 | 6 |
| Référence sans module articulé lié | 305 |
| Dont étude fixe reliée par identifiant source | 6 |
| Référence sans module ni étude liée | **299** |

Les **299 références sur 406 « à illustrer / relier »** n’ont pas de liaison exacte vers une étude ou un module dans le catalogue examiné. Ce décompte ne prouve pas l'absence de toute image apparentée ailleurs dans le projet. Une étude fixe, une teinte interprétée ou un réglage mémorisé ne deviennent pas automatiquement une pièce articulée équipée.

La livraison rend les réglages et leur état réel accessibles. Elle ne livre pas 406 nouveaux jeux de sprites ni une fusion 1:1 achevée pour toutes les combinaisons. Le détail par catégorie, les sources et les fonctions couvertes figurent dans le [rapport de l'atelier](customisation-yautja-v249-atelier-et-morphologies.md) et le [CSV de couverture](customisation-yautja-v249-coverage.csv).

## 7. Contrôles effectués et portée des résultats

Les résultats ci-dessous correspondent aux passes effectivement réalisées pendant le lot ; ils ne sont pas un bilan de l'ensemble des tests du dépôt.

| Contrôle | Résultat observé | Portée |
|---|---|---|
| Locomotion V246, checkpoints V236 et simulation V225 | **24/24** | Suivi indépendant, demi-tour, limites de mouvement, collisions, arrêt, reprise et replays historiques. |
| Art des compagnons V246 | **5/5** | Huit fichiers, empreintes et transparence ; sélection des poses ; préservation des identités originales. |
| Présence modulaire et avatar de traversée V246 | **17/17** | Rendu SSR, six corps, pivot au retournement, équipements et trophée, variantes, contacts montés, réduction des animations. |
| Personnalisation V180/V185/V186/V188/V249 | **39/39**, consignés dans le rapport V249 | Persistance, incompatibilités, couverture des catégories, contenus cosmétiques et réglages fins. |
| Audit du catalogue V249 | **Conforme** | Concordance du CSV avec les 34 catégories et les décomptes de références. |
| TypeScript strict ciblé | **Passe intermédiaire réussie ; contrôle final non achevé** | `tsconfig.freeroam-v246.json` : 39 entrées lors de la passe intermédiaire, étendu à 47 après V250, toujours hors `GameClient.tsx`. La passe intermédiaire avait réussi ; les relances avaient été interrompues par la limite mémoire (code 137). La configuration étendue n’a pas été relancée ; le typage de la révision finale reste à revalider. |
| TypeScript global | **Non validé** | Limite mémoire sur le lancement initial ; relance à 4 Gio terminée avec le code 137. Aucun succès global ne peut en être déduit. |
| Navigateur — atelier | **PASS, dix scénarios** | Composants de production dans la campagne isolée ; sauvegarde/rechargement, annulation, sacs/ceinture, reconstruction, variantes et catalogue. Aucune erreur JavaScript de page ni ressource demandée manquante dans le rapport enregistré. |
| Navigateur — cavalier Canvas | **PASS, 18 cas** | Vrais peintres Canvas et vrais fichiers : 17 avatars et une monture stationnée, tous les calques sélectionnés chargés, zéro ressource manquante et zéro erreur JavaScript. Les pixels changent avec l’idle et les pigments et restent stables avec la réduction des animations. |
| Trois corps V250 | **19/19** avec V185 et LOT13 | Corps propres, transparence, sélection, sauvegarde et 288 configurations de contacts montés. |
| Navigateur — trois corps V250 | **PASS, 12 cas** | Trois corps équipés, sans armure, sur Kha-rha et sur le skimmer ; tous les calques chargés, zéro ressource manquante et zéro erreur JavaScript. |
| Couleurs des modules V250 | **3/3, dont navigateur réel** | Pixels de peau et plastron modifiés par une couleur explicite, parité DOM/Canvas et conservation du dessin sans personnalisation. |
| Références officielles V250 | **15 nouveaux tests + six actions navigateur réussies** | Application réelle et restauration des six liaisons exactes Spiked Tail/Hornhead ; inventaire intact. |
| Animations existantes et villages | **24/24** | Suites Civilian V74, Youth V74 et Village V69, avec vérification des images, SHA, alpha, fenêtres et pivots réels. Dix tests existants du rig ont aussi réussi. |
| Première passe V246/V249 | **38/38** | Cinq suites avant le complément des trois corps. |
| Dernière passe de régression et d’intégration V250 | **85/85, aucun test ignoré** | Personnalisation V180/V185/V186/V188/V249, sélection LOT13, présence/avatars V246 et trois suites V250, dont la couleur en vrai Chromium. Ce nombre recoupe les groupes détaillés plus haut et ne doit pas leur être additionné. |
| ESLint ciblé | **Partiel** | Les nouveaux modules et les petits composants modifiés passent. Douze diagnostics `react-hooks/refs` de `MobilityGarage` sont strictement identiques à HEAD ; un groupe de gros composants et le lancement large ont rencontré la limite mémoire. Aucun succès global annoncé. |

Une revue supplémentaire en lecture seule a parcouru 46 variantes, trois transports, 16 caps et trois vitesses. Elle n'a pas relevé de divergence du solveur. L'écart maximal observé sur une main était de 3,184 pixels à zoom 1 pour `ref10-heavy-cannon-statue` sur le skimmer ; le bassin restait fixé à la selle. Pour les six corps natifs, les seuils vérifiés sont de 0,4 pixel pour les pieds et de 2,1 pixels pour les mains, à zoom 1. La tolérance de 2,1 pixels testée pour les six corps natifs ne constitue donc pas une tolérance universelle de toutes les variantes.

Six trajets synthétiques contournant un obstacle, avec 11 à 65 unités de dégagement et le steering angulaire de la simulation, ont atteint leur point de suivi puis l'arrêt. Ce contrôle supplémentaire est local ; il ne certifie pas tous les itinéraires du monde.

### Preuves disponibles dans le dépôt

- [Rapport navigateur de l'atelier](../production/freeroam-modular-presence-20261208/workshop/interaction-report.json).
- [Capture du catalogue et de ses contrôles](../production/freeroam-modular-presence-20261208/workshop/catalogue-controls.png).
- [Script de recette navigateur de l'atelier](../scripts/qa-hunter-workshop-v249.mjs).
- [Script de recette Canvas du cavalier](../scripts/qa-freeroam-modular-v246.mjs).
- [Rapport des 18 cas Canvas](qa/freeroam-modular-20261208/canvas-report.json) et [capture du rendu](qa/freeroam-modular-20261208/canvas-contact-sheet.png).
- [Trois corps : production, sources et contrôle V250](corps-reference-v250.md).
- [Bilan structuré des vérifications](../production/freeroam-modular-presence-20261208/verification.json).

La capture de l'atelier ne prouve pas le rendu du personnage dans toutes les scènes. Les contrôles SSR ne mesurent ni l'hydratation, ni les pixels du navigateur, ni sa fluidité.

### Commandes de reproduction

Depuis la racine du dépôt, avec les dépendances et les assets locaux disponibles :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-companion-motion-v246.test.mjs \
  tests/homeworld-checkpoint-v236.test.mjs \
  tests/homeworld-open-world-v225.test.mjs \
  tests/homeworld-companion-art-v246.test.mjs \
  tests/homeworld-modular-presence-v246.test.mjs \
  tests/homeworld-traversal-avatar-v246.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/hunter-customization-v180.test.mjs \
  tests/hunter-morphology-v185.test.mjs \
  tests/hunter-morphology-v186.test.mjs \
  tests/hunter-assemblies-v188.test.mjs \
  tests/hunter-customization-v249.test.mjs

node scripts/audit-hunter-workshop-v249.mjs --check
node_modules/.bin/tsc --noEmit --project tsconfig.freeroam-v246.json

node scripts/qa-hunter-workshop-v249.mjs
node scripts/qa-freeroam-modular-v246.mjs
```

Les deux dernières commandes lancent des recettes navigateur et écrivent leurs propres rapports. Leur présence dans cette liste n'implique pas que leurs résultats soient tous validés ; le tableau précédent fait foi pour cette livraison.

## 8. Travail artistique et recette restant ouverts

Le personnage utilise encore des dessins frontaux ou en trois quarts, alors que le skimmer et Kha-rha de traversée sont représentés du dessus. L'ajustement des contacts corrige l'installation du cavalier mais ne crée pas une anatomie dessinée sous cette nouvelle caméra. Des vues cohérentes du personnage, des mains, de l'équipement et des transports restent nécessaires pour obtenir une perspective unifiée dans toutes les directions.

Les anatomies dédiées des profils non produits, en particulier Assassin / Upgrade, restent à construire. Les 299 références à illustrer ou relier doivent être rapprochées des fonds existants, puis produire leurs calques manquants et leurs raccords au corps approprié. Les vues opposées, transitions, occlusions, emboîtements d'armure et contacts doivent ensuite être revus dans le rendu réel.

Les recettes des 18 cas Canvas initiaux et des 12 cas des nouveaux corps sont terminées et leurs captures ont été examinées. Une recette des scènes complètes et une revue artistique humaine restent nécessaires pour qualifier la fidélité visuelle demandée. Les guides externes épinglés pour les assets et les moteurs personnalisés n’étaient pas accessibles lors de la dernière lecture web ; le guide local du projet et la documentation Client Components installée ont été utilisés. Les contrôles techniques livrés établissent la cohérence des sélections, des sauvegardes, des ancrages et des transformations testées ; ils ne remplacent pas cette validation visuelle.
