# V252 — Fourreau dorsal Golden Angel

## État du chantier après récupération de l’environnement

Les trois fichiers runtime spécialisés, la suite de tests et la fixture ont été reconstruits depuis les patches de travail après la disparition de `/tmp`. Les cinq tests ciblés ont ensuite été réexécutés sur cette copie et passent. Les images sont relues à partir des blobs Git conservés, sans extraction massive. Les anciens rapports disparus ne sont pas présentés comme des preuves conservées.

Le raccord central aux trois renderers, au préchargement monté et au catalogue est maintenant écrit. **14 tests spécialisés passent**, ainsi que deux contrôles historiques ciblés du port monté. La recette navigateur a été réexécutée après reconstruction : **5 scénarios complets et 24 contrôles de pixels passent**. Les huit captures ont été inspectées ; elles occupent ensemble 1 483 157 octets. Les preuves ci-dessous proviennent de ces nouvelles exécutions, pas d’anciens rapports récupérés.

## Objet du raccord

La référence `v182-golden-dos-ornement-golden-angel-fourreau-dorsal` avait une image locale exacte et un rôle `sheath` dans le modèle `golden-angel-sword`, mais aucun montage dessiné en jeu. Le port générique utilisait uniquement l’épée principale, sans fourreau ni coordination de rangement.

Le module V252 conserve le rôle et les identifiants historiques. Le fourreau accompagne le modèle Golden Angel **uniquement lorsque la famille `sword` est effectivement portée**. Une sélection cosmétique du catalogue ne donne pas cette famille et ne contourne pas `equipProducedArsenal`.

La [publication NECA du 18 février 2018](https://store.necaonline.com/blogs/toy-fair/toy-fair-2018-day-2-reveals-action-figures-from-aliens-series-13-alien-vs-predator-arcade-more), déjà enregistrée comme source du projet, décrit explicitement l’épée et son fourreau dorsal. Cette provenance établit leur association ; elle ne certifie pas la fidélité des PNG générés du projet.

## Ressources et repères

Le [manifeste de registration](../app/game/data/goldenAngelScabbardV252.json) conserve les identités, empreintes et coordonnées source. Le [rapport de revalidation](../production/freeroam-continuation-v252/golden-angel-scabbard/reconstruction-check.json) consigne les contrôles réellement réexécutés après récupération.

| Ressource | Repères natifs, en pixels | Fonction |
|---|---|---|
| `golden-angel-back-scabbard.png`, 1 024 × 1 536 | Bouche `(495, 219)` ; extrémité intérieure `(535, 1413)` | Montage rigide au torse |
| `golden-angel-sword-r2.png`, 1 024 × 1 536 | Départ de lame `(697, 449)` ; pointe `(169, 1478)` | Axe et profondeur de rangement |
| Poignée et garde de l’épée | 30 832 pixels d’alpha ≥ 128 au-dessus du plan de départ de lame | Unique partie visible de l’épée rangée |

Les quatre repères se trouvent sur des pixels d’alpha ≥ 128, vérifiés après reconstruction. L’inspection antérieure des mêmes PNG identifiés par SHA-256 mesurait un alpha ≥ 250 à ces quatre points. L’épée conserve exactement son échelle uniforme d’arsenal, `160 / 1411`. L’échelle uniforme du fourreau est calculée depuis sa profondeur intérieure pour contenir cette lame avec **4 % de marge axiale**. Aucune largeur n’est étirée séparément.

La bouche source est alignée sur l’origine de l’épaule arrière dans le repère du torse, décalée de `(-10, -12)` pixels du rig. L’ensemble suit le torse, y compris les silhouettes modulaires retargetées, les changements de direction et l’échelle de la scène. Les rotations propres des bras ne déplacent pas cette attache. L’axe local du fourreau vaut 76°.

Les zones faiblement opaques autour du fourreau sont limitées par une fenêtre source mesurée, avec marge autour des pixels d’alpha ≥ 128. Le PNG original reste intact. Le clip de la poignée coupe uniquement la partie de lame située à l’intérieur du fourreau ; il ne crée ni poignée, ni attache, ni surface cachée.

## États et occultation

| Situation réelle | Fourreau dorsal | Épée |
|---|---|---|
| `sword` non porté, même si son apparence est mémorisée | Absent | Aucun ajout implicite |
| Modèle d’épée autre que Golden Angel | Absent | Rendu habituel du modèle sélectionné |
| Golden Angel porté, épée active, mains disponibles | Présent et vide | Modèle principal dans la main |
| Autre arme active | Présent | Golden rangée ; l’autre arme conserve son rendu en main |
| Mains occupées par le travail de terrain | Présent | Garde et poignée exactes au-dessus de la bouche, mains libérées |
| Escalade ou extraction | Présent | Golden rangée, sa copie en main retirée |
| Traversal ou monture | Présent | Rangée, port générique de cette épée supprimé |

Les calques dorsaux ont les profondeurs `-5` et `-4`, avant les dreadlocks, le torse, les membres et l’armure. Les rendus DOM et Canvas doivent utiliser les mêmes matrices et polygones de clip. Le fourreau n’est pas repeint au-dessus du torse et sa silhouette n’est pas remplacée par un rectangle de collision. La lame rangée ne doit pas exister simultanément dans la main ou dans le port dorsal générique.

L’état est dérivé du slot actif et de l’occupation réelle des mains. La suppression de la copie en main concerne seulement `sword` : une autre arme active conserve son contrat de pose existant. Il n’ajoute aucun champ de sauvegarde ni minuteur. Il ne prétend pas ajouter une animation de dégainage intermédiaire : le changement d’état existant décide du rendu.

## Points d’intégration

- **DOM — `HunterRigPreview`** : calcul après retargetage du frame, rendu du composant `GoldenAngelScabbardLayersV252` dans la caméra commune et la passe du torse. Les bornes source visibles participent au cadrage. Le port générique de `sword` et sa copie en main sont exclus selon le résultat du helper.
- **Chasse — `HuntCanvas`** : chargement des deux images exactes seulement pour le modèle réellement porté ; calques dorsaux avant les dreads dans le chemin natif et aux mêmes profondeurs dans les événements modulaires. Les travaux de terrain, l’escalade et l’extraction imposent le rangement.
- **Homeworld — `homeworldTraversalAvatarV246`** : état mains libres, calques sources au torse, clip polygonal de la poignée et suppression du seul doublon de port générique concerné.
- **Catalogue** : exception source explicite pour cette référence `sheath` effectivement raccordée. Elle choisit le modèle `golden-angel-sword` existant ; les autres fourreaux, effets, vues alternatives ou composants ne deviennent pas sélectionnables par cette exception.

Le helper spécialisé est [hunterGoldenAngelScabbardV252.ts](../app/game/hunterGoldenAngelScabbardV252.ts). Le composant DOM est [GoldenAngelScabbardLayersV252.tsx](../app/game/GoldenAngelScabbardLayersV252.tsx). Les modifications des renderers et du catalogue sont intégrées centralement pour éviter les conflits avec les autres chantiers V252.

## Contrôles

La suite [golden-angel-scabbard-v252.test.mjs](../tests/golden-angel-scabbard-v252.test.mjs) passe **5 tests réexécutés après reconstruction**, sans échec ni test ignoré :

- Empreintes des PNG, dimensions, pixels des quatre repères et conservation de toute la garde/poignée opaque.
- Modèle réellement porté, slot actif, mains occupées et absence d’équipement fantôme.
- **1 400 combinaisons** : corps natif et 49 binds modulaires × sept poses × deux directions × deux échelles. Erreur maximale de siège : `1,7288250917028502e-13` pixel. Transformations uniformes, sans cisaillement ; profondeur disponible conservée.
- Indépendance par rapport aux mouvements des bras et réflexion de la totalité des pixels source au changement de côté.
- Sélection exacte, normalisation des sauvegardes, refus d’un appel d’équipement dont l’inventaire en mémoire ne possède pas `sword`, et équipement par le chemin normal lorsque cet objet est possédé.

La suite [golden-angel-scabbard-render-v252.test.mjs](../tests/golden-angel-scabbard-render-v252.test.mjs) passe **5 autres tests**, avec un rapport séparé [runtime-render-check.json](../production/freeroam-continuation-v252/golden-angel-scabbard/runtime-render-check.json). Elle extrait les fonctions effectives de `HuntCanvas.tsx` avec l’AST TypeScript et exécute `drawHunterLayered`, `drawUserHunterInHunt`, le dessin des armes, les matrices et les clips de production. Les peintures de corps et accessoires sans rapport sont remplacées par des marqueurs de passe ; ces tests ne mesurent donc pas les pixels du corps.

- **24 cas de rendu réel** : natif, Spiked Tail, Couronne osseuse × deux côtés × idle, run, climb, extract. Le rifle actif reste dessiné ; sa matrice est identique à celle du même acteur sans l’épée. Un seul fourreau et une seule poignée clippée précèdent les passes du corps.
- Changement du slot actif : épée complète en main au repos, poignée seule à l’escalade/extraction. L’occupation des mains par le travail de terrain conserve sa garde existante pour les deux armes.
- Le loader de production ajoute uniquement ce fourreau calibré lorsque Golden est portée, sans doublon et sans charger les autres fourreaux du catalogue.
- Le composant DOM de production et les calques traversal conservent le rifle en main et empêchent le doublon de port générique de l’épée.
- Une sauvegarde possédant réellement rifle + sword, avec une capacité suffisante, conserve cet emport et ces apparences après normalisation. Il s’agit du contrat des campagnes importées/anciennes ; le bouton d’équipement courant continue de choisir wristblades + une arme secondaire.

La suite [golden-angel-mounted-preload-v252.test.mjs](../tests/golden-angel-mounted-preload-v252.test.mjs) passe **4 tests supplémentaires**. Elle extrait le composant `MountedHunterPreview` réel et contrôle uniquement ses hooks et les complétions `Image` dans une ordonnance déterministe. Une image Golden retardée maintient le statut `loading` ; une source absente ou de dimensions incorrectes passe à `error` sans exposer de composition partielle. Le bouton de reprise réel relance puis atteint `ready`. Retirer `sword` nettoie les callbacks ; même une ancienne complétion déjà mise en file ne remplace pas le nouvel état. Les changements de frame et les clones identiques de l’apparence ne réallouent aucune image.

Cette suite vérifie aussi **1 000 poses montées** : deux montures × corps natif et 49 binds modulaires × cinq poses/transitions × deux côtés. Les polygones source du fourreau et de la poignée restent à l’intérieur des caméras fixes, sans modifier les contacts de selle ou de prise. Deux contrôles ciblés de `mounted-hunter-carry.test.mjs` ont été réexécutés : leurs trois images natives conservent leurs pixels et le rendu partagé conserve tous les anciens modèles, avec une exception explicite pour l’unique assemblage Golden. Le [rapport mounted-preload-check.json](../production/freeroam-continuation-v252/golden-angel-scabbard/mounted-preload-check.json) distingue ces six contrôles sélectionnés d’une exécution complète de la suite historique.

La [recette navigateur ciblée](../scripts/qa-golden-angel-scabbard-v252.mjs) passe **5 scénarios**, sans galerie : sélection/annulation/confirmation/rechargement d’une campagne normale, refus défensif d’un inventaire amputé uniquement en mémoire, équipement normal, une seule copie main/rangement, escalade/retour au repos et vérification de pixels sur Elder, Spiked Tail et Couronne osseuse, quatre poses, deux directions. Un scénario séparé charge une campagne de fixture rifle + sword valide, vérifie la conservation de l’autre arme et passe par la sauvegarde/recharge réelles. Le [rapport navigateur](../production/freeroam-continuation-v252/golden-angel-scabbard/browser-report.json) relève **zéro erreur JavaScript et zéro ressource manquante**.

Les **24 cas de pixels Canvas** comparent le rendu complet au corps seul et au montage dorsal isolé. Chaque cas comporte au moins 3 611 pixels dorsaux occultés par une surface corporelle presque opaque et 529 pixels exposés. L’écart maximal derrière les surfaces du corps est de 2 niveaux sur 255 ; les zones exposées sont strictement identiques au montage dorsal isolé (écart 0). Les captures confirment la poignée au-dessus du dos, la réflexion aux changements de côté et la conservation du rifle en main. Le DOM peut afficher le masque retiré tandis que le traversal utilise son état de masque courant ; cette comparaison ne prétend donc pas à une égalité de tous les pixels des deux personnages.

Deux erreurs de recette antérieures sont conservées séparément : [inventaire de départ](../production/freeroam-continuation-v252/golden-angel-scabbard/browser-attempt-inventory-normalization.json) et [sélecteur de pose ambigu](../production/freeroam-continuation-v252/golden-angel-scabbard/browser-attempt-pose-selector.json). `sword` est une arme de départ : `normalizeSave` la rétablit si elle manque d’une sauvegarde. La fixture corrigée respecte cet état normal pour la persistance et isole l’entrée volontairement incomplète du test défensif. Le second correctif a ciblé le `<select>` de contrôle au lieu de confondre son attribut avec celui du rig. Aucun de ces correctifs ne modifie les règles de progression ou les renderers.

Dans le checkout sparse, les deux PNG du test Node et les images demandées par le navigateur peuvent être servis depuis les blobs Git exacts de `HEAD`. La recette limite ces lectures Git à deux processus simultanés et partage les requêtes d’une même image. Cela évite de déployer le grand répertoire `public` sur le disque limité ; il ne s’agit pas d’un changement du chargement de production.

```bash
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 node --experimental-strip-types --test --test-concurrency=1 tests/golden-angel-scabbard-v252.test.mjs tests/golden-angel-scabbard-render-v252.test.mjs tests/golden-angel-mounted-preload-v252.test.mjs
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-golden-angel-scabbard-v252.mjs
```

Dans cet environnement reconstruit, `GIT_OBJECT_DIRECTORY` est un cache temporaire préparé avec un alternate vers les objets persistants. Il reçoit uniquement les téléchargements paresseux nécessaires à la QA. Le code et les rapports restent dans le checkout ; aucune configuration Git globale n’est modifiée.

## Limites conservées

Les statuts et reprises du préchargement monté sont vérifiés par le composant réel avec un ordonnanceur contrôlé ; la recette navigateur Golden porte sur le DOM partagé et le Canvas traversal, pas sur une scène complète de monture. Il n’y a pas de mesure de performance globale ni de nouvelle validation artistique des autres corps.

La bouche du fourreau source est plus large que la garde de cette épée. Le raccord conserve les proportions de ces deux illustrations et vérifie leur alignement ainsi que la profondeur de la lame ; il ne certifie pas un ajustement mécanique ou physique 1:1. De nouvelles vues et une revue artistique restent nécessaires pour cette exigence. Les deux ressources restent `generated-unvalidated` et `not-certified-1-to-1`.

Le module ne remplace pas automatiquement les ornements propres d’un autre corps : par exemple, le fourreau Hornhead de son slot modulaire `backpack` demeure une pièce indépendante du kit. Choisir le modèle Golden Angel ne réécrit pas ce kit ni ses sauvegardes.

Les guides locaux `AGENTS.md`, `GAMEDEV_AGENT_GUIDE.md`, la carte des sources et la documentation installée Next sur les images ont été consultés. Les deux guides externes épinglés `custom-engines` et `create-game-assets` étaient inaccessibles via les URL GitHub et raw ; le raccord et ses contrôles reposent sur les contrats locaux vérifiés.
