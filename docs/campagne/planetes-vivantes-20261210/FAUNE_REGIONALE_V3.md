# Faune régionale — identités, rendu et preuves V3

Mise à jour : 11 décembre 2026. Cette fiche décrit le raccord V3 et ses preuves propres. La [reprise datée](v3/reprise-20261211/README.md) sépare les nouveaux résultats des rapports historiques V1, V2 et du premier passage V3 du 10 décembre.

## Deux espèces existantes, 120 individus régionaux

Les quarante destinations de reconnaissance possèdent chacune trois régions. La V3 leur attribue un individu persistant par région, soit **120 identités d’individus**, réparties entre **deux espèces déjà présentes dans le catalogue V8**. Les voies basse et haute d’une même région rencontrent le même individu. Une nouvelle voie, une nouvelle visite ou une variation de palette ne crée aucune espèce ni aucun modèle supplémentaire.

| Identité exacte | Nom affiché | Origine conservée | Corps natif |
| --- | --- | --- | --- |
| `common--interplanetary-scavenger` | Charognard interplanétaire | Opportuniste voyageur associé aux cargos dans le catalogue existant | 98 × 82 |
| `common--spore-tick` | Tique à spores voyageuse | Parasite de cargaison dans le catalogue existant | 90 × 75 |

Le choix déterministe de l’espèce dépend de l’identifiant régional. L’individu porte l’identifiant `<regionId>-fauna`. Ces deux provenances permettent leur présence autour des implantations et des cargaisons de la campagne. Aucune faune endémique d’Oseris, de Serekh ou d’un autre monde n’a été déplacée sous une nouvelle étiquette. Les formulations antérieures sur les pollinisateurs, troupeaux ou traces dans les descriptions de régions ne deviennent pas autant d’acteurs supplémentaires.

Sources : [catalogue V8](../../../app/game/ecologyV8.ts), [contrat régional V3](../../../app/game/systems/planetaryFaunaV3.ts), [régions V2 conservées](../../../app/game/systems/planetaryRegionsV2.ts).

## Ce qui se passe sur le terrain

L’animal est un véritable acteur du moteur natif : il possède un corps, une santé, une activation, une orientation, une patrouille, une perception et une attaque de contact. Son identité de catalogue reste celle de la faune choisie ; le moteur réutilise son contrôleur de bête existant.

Le contact se tient sur le support du sol, près de la partie éloignée du trajet. Sa patrouille et sa poursuite restent bornées autour de cette zone. En surface, l’objectif réel de halte au camp précède son activation. Dans un intérieur, c’est le franchissement réel du seuil qui l’active. L’arrivée, le camp et l’extraction gardent ainsi leur fonction d’accès au terrain. Les petits corps choisis passent sous les plafonds V2 ; aucune nouvelle géométrie de caverne n’est nécessaire.

Observer et combattre restent facultatifs pour accomplir la reconnaissance et revenir à la navette. L’animal peut infliger des dégâts et recevoir ceux du système de combat. Le relevé du site, la cache, le kit et la progression régionale conservent leurs propres conditions : rencontrer un animal ne valide pas une extraction et ne fabrique pas une cache.

L’observation vivante passe par le vrai scan de l’équipement moderne. Le chasseur et l’animal doivent être vivants ; l’animal doit être actif. Le contrôle applique la distance de 230 unités entre les centres, un écart vertical maximal de 160 unités et une ligne de vue dans la géométrie effective du monde. Les plateformes solides et les obstacles non détruits peuvent donc bloquer le relevé. La touche `V` consomme l’énergie du scan et respecte sa récupération. Un décor, un cadavre, une silhouette distante ou une identification sans le temps natif d’observation ne remplace pas ce relevé.

Les comportements narratifs du catalogue — suivre des cargos ou diffuser une marque odorante — indiquent l’origine et le caractère de l’espèce. La V3 ne prétend pas simuler un trafic de cargos, des essaims, une reproduction, un attachement à l’armure ou une chaîne alimentaire. Elle raccorde deux rencontres physiques, leur observation et leurs conséquences persistantes.

## Blessures, observation et retour

Le checkpoint garde le véritable corps natif. Lors d’un départ ultérieur, le journal transmet le rapport de santé conservé, l’identité de l’individu et son observation déjà acquise. Le carnet mémorise aussi la première date d’observation dans le temps de jeu. Le validateur refuse notamment un autre individu, une espèce différente, une santé qui remonte, une observation incohérente ou un recul temporel. Un individu mort demeure mort lors de la revisite.

Une suspension confirmée, un rechargement de page, une reprise et un retrait passent par les réducteurs et le writer réels. Le rapport de rencontre est lu sur l’acteur natif ; aucun compteur visuel ne sert de source de vérité. Les identités de run, de région et de voie, ainsi que l’empreinte de la scène, relient le rapport au départ accepté.

La mort de cette faune ne donne pas automatiquement les trophées, rites ou gains d’honneur des anciennes chasses. Les retours V1 et V2 restent pris en charge par leur constructeur et leur contrat. Une ancienne expédition active n’est pas convertie au milieu de sa scène ; une migration du journal n’invente aucune observation antérieure.

Sources : [domaine d’expédition V3](../../../app/game/systems/planetaryExpeditionV3.ts), [checkpoint V3](../../../app/game/systems/planetarySceneCheckpointV3.ts), [writer confirmé](../../../app/game/systems/planetaryPersistenceV1.ts).

## Planches réutilisées sans modification

Les deux PNG sont les originaux déjà présents au commit S2 distant `70d8f6f58d964b885b858bd61bc6a830b9ae7904`. Leurs octets ont été récupérés et vérifiés par SHA Git puis SHA-256. Aucune génération, retouche, recoloration ou reconstruction d’image n’a été effectuée pour ce raccord.

| Espèce | Chemin public | Taille | Objet Git |
| --- | --- | --- | --- |
| Charognard | `public/game/sprites/v8/ecology/common/interplanetary-scavenger-sheet.png` | 221 990 octets | `d5ff834fb2add9b4ebaafecc4d7aecc664944b64` |
| Tique | `public/game/sprites/v8/ecology/common/spore-tick-sheet.png` | 244 065 octets | `74341e553192f6c8b7a0cea2711e9dad56087ef3` |

Chaque planche mesure **1536 × 192**, en RGBA, et contient six cellules de **256 × 192**. L’orientation source est vers la droite. L’origine du charognard dans le manifeste V8 est la planche V7 `bonecrest-ravager-sheet.png` ; celle de la tique est `amber-mire-lurker-sheet.png`. Le pipeline historique a produit ses dérivés V8 par morphologie, marquage et palette. Ce raccord conserve les deux identités déjà écrites au catalogue ; il ne compte pas leurs transformations historiques comme de nouvelles créations V3.

Le [manifeste source V8 au commit S2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/70d8f6f58d964b885b858bd61bc6a830b9ae7904/art-source/v8/ecology/manifest.json) ne porte pas de certification canonique ni d’approbation humaine enregistrée pour ces modèles. La validation présente est technique et comprend une inspection visuelle par l’assistant. Elle ne constitue pas une approbation artistique humaine ni une conformité à un modèle officiel image pour image.

### Contrat de cadrage et d’animation

| Cellule | Rectangle source `(x, y, largeur, hauteur)` | État consommé |
| --- | --- | --- |
| 0 | `(0, 0, 256, 192)` | Repos |
| 1 | `(256, 0, 256, 192)` | Déplacement A |
| 2 | `(512, 0, 256, 192)` | Déplacement B |
| 3 | `(768, 0, 256, 192)` | Préparation ou impact de l’attaque native |
| 4 | `(1024, 0, 256, 192)` | Blessure native |
| 5 | `(1280, 0, 256, 192)` | Mort |

Le pivot local reste `(128, 185)` dans chaque cellule, avec une hauteur de référence de 185. Le renderer emploie la même échelle pour toutes les poses d’un individu et l’ancre à ses pieds natifs ; l’orientation gauche est le miroir du même sprite. Les zones transparentes ne provoquent aucun redimensionnement indépendant d’une pose. Les contours visibles finissent au plus à un pixel source au-dessus de l’appui.

La priorité est mort, blessure, attaque, déplacement, repos. Le déplacement alterne les deux poses existantes à huit changements par seconde pour le charognard, sept pour la tique. Le mode de mouvement réduit fige cette alternance ; les états significatifs de blessure et de mort restent représentés. Ces six poses ne sont pas six séquences d’animation complètes : la locomotion contient deux images et les autres états une pose chacun.

Le [helper de rendu](../../../app/game/huntPlanetaryFaunaSpriteV3.ts) conserve les douze limites alpha exactes, les SHA-256 et les pivots. Le chargement exige la véritable image et ses dimensions. Une identité inconnue ou une image invalide ne déclenche aucun remplacement par un humain ni par une autre espèce. Le composant ne crée pas une seconde simulation d’acteur : il lit l’état du moteur.

## Preuves sur le candidat V3

| Contrôle | Résultat | Ce qu’il couvre |
| --- | --- | --- |
| [Tests du pont graphique](../../../tests/planetary-fauna-sprites-v3.test.mjs) | 7/7 | Deux sources exactes, octets et alpha, ordre des poses, miroir, pivot, échelle constante, mouvement réduit, refus des images invalides |
| [Tests du domaine](../../../tests/planetary-fauna-v3.test.mjs) | 9/9 | Identités et rapports, persistance et validation des 240 niveaux du catalogue |
| [Scénarios natifs V3](v3/reprise-20261211/planetary-native-fauna-v3.native.json) | 9/9 | Sept extractions physiques représentatives, trois régions, deux voies, camp, scan, combat, blessure, mort, revisite et obstacle de ligne de vue |
| [Banc navigateur V3](art-verification/v3/fauna-ui-reprise-20261211/report.json) | 56/56 | Deux parcours avec les vrais composants, actions clavier, dessins Canvas, checkpoints et stockage local |
| Chargement du nouveau banc | 0 échec | Aucune ressource demandée manquante et aucune erreur JavaScript ; faunes, accessoires et chasseur visibles |

Les [52 tests ciblés du 11 décembre](v3/reprise-20261211/tests-summary.json) disposent de journaux bruts distincts. Les scénarios natifs V3 sont représentatifs ; ils ne signifient pas que les 240 voies ont toutes été rejouées avec la faune. La validation structurelle couvre les 240 niveaux. Les preuves de traversée exhaustive V2 restent distinctes.

Le banc navigateur ouvre le vrai dossier `PlanetaryDestinationDossierV1`, puis `PlanetaryExpeditionV1` et `HuntCanvas`. Il utilise `begin/checkpoint/settlePlanetaryExpeditionV3`, `commitPlanetaryWriteV1`, `writeSaveWithStatus`, leur réconciliation et la relecture de sauvegarde. Il compile React en mode production et utilise Chromium `158.0.8127.0`, avec un rendu Canvas 2D logiciel et deux contextes exécutés successivement.

### Préparation déclarée et actions réellement jouées

Le rang Blooded et l’honneur initial constituent une fixture déclarée. L’acquisition du vaisseau et le scan orbital passent par leurs réducteurs réels. Les deux campagnes locales sont séparées : Oseris-VI pour le charognard, Oseris-II pour la tique. Aucun retour préalable synthétique n’est préparé dans ce banc V3.

La marche jusqu’au camp et sa tenue de position sont jouées au clavier. Pour isoler les distances, la ligne de vue, les deux orientations et le contact de combat, le banc déplace ensuite explicitement le corps du joueur avec `__huntQaState` et ajoute temporairement un mur solide de 32 × 210. Le mur est retiré avant le relevé accepté et avant le checkpoint. Ces placements sont inscrits dans `geometrySetups` du rapport. Le banc ne modifie jamais la santé de l’animal, son observation, son activation, les objectifs, le temps de simulation ou les résultats.

Les pressions `V` derrière le mur puis à vue, la consommation d’énergie, le coup léger `J`, la blessure, la pose de choc, la pause, la suspension, le rechargement complet, la reprise, le retrait et le bouton de rapport sont réels. Le départ par la voie haute réinstancie ensuite le même individu avec la santé conservée. Le contrôle de dessin intercepte `drawImage` pour enregistrer les cadres et transformations, puis appelle toujours le dessin d’origine.

| Individu du banc | Santé native maximale | Après le coup réel | Après rechargement et reprise |
| --- | --- | --- | --- |
| Charognard d’Oseris-VI, région 1 | 71,28 | 49,28 | 49,28 / 71,28 ; observation conservée |
| Tique d’Oseris-II, région 1 | 38,28 | 16,28 | 16,28 / 38,28 ; observation conservée |

Ces valeurs incluent les modificateurs du profil natif. Ce ne sont pas des constantes universelles de difficulté. Les deux rapports du navigateur sont des **retraits** : le carnet reste à zéro extraction réussie et zéro cache rapportée, tout en conservant l’observation et la blessure. Les extractions physiques sont établies séparément par le banc natif.

### Revue des dix captures

Les dix fichiers du nouveau dossier [fauna-ui-reprise-20261211](art-verification/v3/fauna-ui-reprise-20261211/) ont été inspectés individuellement, sans problème visuel bloquant. Les vues `01-obstacle` montrent le chasseur, le mur et l’animal. Les vues `02-observation` montrent les silhouettes intégrales, distinctes et posées sur leur support, ainsi que l’annonce d’observation vivante. Les vues `03-blessure` montrent la pose de choc et la baisse de santé. Les vues `04-reprise` montrent la pause de l’hôte réouvert ; les valeurs restaurées sont vérifiées dans le rapport. Les vues `05-carnet` montrent l’espèce, l’observation inscrite, la blessure conservée et le caractère facultatif de la rencontre.

Les deux vues `01-obstacle` de l’[ancien passage du 10 décembre](art-verification/v3/fauna-ui/report.json), prises avant le rattrapage de la caméra, ne montraient pas le mur. Elles sont conservées inchangées. Dans les deux passages, le refus de scan est mesuré par les actions natives, la géométrie enregistrée et le calcul réel de ligne de vue ; les nouvelles captures rendent également visible la situation testée.

## Limites et reproduction

La reprise a restauré **136 images, soit 34 006 781 octets**, après vérification exacte de leurs objets Git contre la base publiée D. Le [manifeste de restauration](v3/reprise-20261211/resources-restored.json) documente cette opération sans création ni retouche d’image de production. Les deux anciens fichiers de gauntlet non retrouvés ne sont plus demandés pendant le parcours exécuté. Le nouveau rapport contient donc **zéro ressource manquante**, avec le chasseur complet visible. L’ancien rapport conserve ses 138 chemins manquants ; cette limitation historique n’est pas attribuée au nouveau passage.

L’absence de ressource manquante décrit les requêtes effectivement exécutées. Elle ne certifie pas tous les équipements, l’ensemble du parcours de `GameClient`, des périphériques physiques ou une validation artistique humaine. Le typage global et le build V3 restent ouverts selon la [note de reprise](v3/reprise-20261211/README.md).

Les sources contrôlées n’ont pas changé pendant le passage. Le rapport contient les 17 empreintes SHA-256 du jeu, du writer, de la fixture et du script. L’empreinte du `HuntCanvas.tsx` effectivement exécuté est :

```text
c54c4741ac189e08a231c5d8fcf32318bf62a1cee059196c00d4b25607e00f61
```

Commandes ciblées, depuis la racine du projet :

```sh
node --experimental-strip-types --test tests/planetary-fauna-sprites-v3.test.mjs
node --experimental-strip-types --test tests/planetary-fauna-v3.test.mjs
YAUTJA_PLANETARY_NATIVE_REPORT=outputs/planetary-v3/native-fauna.json \
node --experimental-strip-types --test tests/planetary-native-fauna-v3.test.mjs
PLANETARY_FAUNA_UI_QA_OUT=outputs/planetary-v3/fauna-ui \
node --max-old-space-size=768 scripts/qa-planetary-fauna-browser-v3.mjs
```

Le navigateur peut être désigné par `PLANETARY_UI_QA_CHROMIUM` ou `PLANETARY_QA_CHROMIUM_PATH`. Le script essaie ensuite `/tmp/chromium`, puis l’installation Chromium de Playwright. `PLANETARY_FAUNA_UI_QA_OUT` permet d’écrire un nouveau rapport sans écraser la preuve publiée. Les tests natifs et Chromium doivent être exécutés successivement sur un hôte à mémoire limitée. Aucun nouveau PNG n’est indispensable pour ce premier raccord ; enrichir le roster demandera un choix explicite d’identités, de références et de comportements, suivi d’une nouvelle validation.
