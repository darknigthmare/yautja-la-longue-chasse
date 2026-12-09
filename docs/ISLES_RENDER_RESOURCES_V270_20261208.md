# The Isles — ownership des ressources de rendu V270

Date : 8 décembre 2026. Base examinée : `0c41709e384a198e4083f3bf564b17630d9d6bcc`, PR267.

## Défauts vérifiés

Le nettoyage précédent de `islesSceneV1.ts` limitait la libération des géométries et matériaux à certains types de slots. Les volumes de remplacement des PNJ, animaux, véhicules, décors, humains, proies et avions pouvaient quitter la scène sans libération explicite. Les matériaux clonés des GLTF, leurs squelettes et leurs actions d'animation n'étaient pas tous libérés au retrait de leur entité.

Le déchargement d'une zone excluait quatre géométries communes de son nettoyage, mais oubliait `unitBox`, `unitCylinder`, `unitCone` et `unitRock`. Il pouvait donc disposer une forme de prop encore utilisée par d'autres zones. Une traversée de la seule scène visible ne pouvait par ailleurs pas retrouver les templates GLTF, les GLTF de course, les formes partagées momentanément inutilisées, ni toutes les textures.

Enfin, la continuation asynchrone d'un GLTF vérifiait la fermeture de la scène, sans vérifier le retrait du slot auquel le modèle devait être attaché. Un chargement terminé après ce retrait pouvait encore créer des clones inutiles et incrémenter `modelsReady`.

Ces défauts ont été constatés dans le code. Aucune causalité n'est établie avec les fermetures antérieures de Chromium ; cette modification ne prétend pas en expliquer la cause.

## Ownership appliqué

`islesRenderResourcesV270.ts` maintient des références par portée. Une ressource commune est disposée à la fermeture de son dernier propriétaire. Une portée retient une même ressource une seule fois, même si plusieurs meshes, cartes ou uniforms l'utilisent.

| Portée | Ressources conservées | Fin de vie |
| --- | --- | --- |
| Scène | Mer, formes communes des zones, matériaux de terrain et de props, matériaux communs, lumières, cible de réfraction, peintre et texture du chasseur local | Fermeture de la scène |
| Zone | Géométrie du terrain de cette zone, objets instanciés et références aux formes/matériaux communs | Sortie du rayon de streaming ou fermeture de la scène |
| Cache GLTF | Tous les graphes `scene`/`scenes` chargés pour le modèle principal et les animations de course, leurs géométries, matériaux, textures et squelettes | Fermeture du cache ; les instances actives gardent leurs références communes |
| Entité | Volume de remplacement, graphes clonés, matériaux privés, squelette privé, références aux ressources du template | Retrait, remplacement du type d'entité ou fermeture de la scène |
| Sprite natif attaché | Plan, matériau et texture Canvas ; la texture locale reste également détenue par la scène | Détachement, changement d'apparence, retrait ou fermeture de la scène |

Les peintres des partenaires restent possédés par `islesNativePoolV269`, qui conserve ses limites et son nettoyage asynchrone. Les textures et plans qui les affichent sont possédés par la portée de l'attachement. Aucun second propriétaire ne dispose directement ces peintres.

Le graphe est enregistré avant les remplacements temporaires de matériaux, notamment pour le camouflage. Les matériaux d'origine des silhouettes restent ainsi libérables même lorsqu'ils ne figurent plus dans `mesh.material`. Les matériaux clonés d'un GLTF sont enregistrés séparément ; leurs textures restent partagées avec le template.

### Ressources composées Three

Le comportement a été vérifié dans la version installée et verrouillée de Three, `0.186.1` :

- `Object3D.dispose()` émet l'événement de libération des ressources de l'objet. `InstancedMesh.dispose()` assure aussi la libération de sa texture de morphing ; le renderer reçoit l'événement de l'instance pour ses attributs propres.
- `DirectionalLight.dispose()` et `PointLight.dispose()` appellent déjà le nettoyage de leur `shadow`. Les lumières sont enregistrées comme objets ; leurs cibles d'ombre ne sont pas enregistrées une deuxième fois. Les deux lumières souterraines sont détenues même avant leur première insertion dans la scène.
- `Skeleton.dispose()` libère sa texture d'os. La texture d'os n'est pas enregistrée indépendamment du squelette.
- Disposer un matériau ne dispose pas ses textures. Les cartes de matériau et les textures contenues dans les uniforms sont donc référencées explicitement.
- Les `ImageBitmap` des textures GLTF sont fermés une seule fois après le dernier propriétaire, y compris si plusieurs wrappers `Texture` partagent le bitmap. Si le cache global Three est activé, ses bitmaps restent sous son ownership. Les images HTML et les canvases ne sont pas fermés comme des bitmaps.

Sources installées examinées : `three/src/core/Object3D.js`, `three/src/objects/InstancedMesh.js`, `three/src/renderers/webgl/WebGLObjects.js`, `three/src/objects/Skeleton.js`, `three/src/lights/DirectionalLight.js`, `three/src/lights/PointLight.js`, `three/src/lights/LightShadow.js`, `three/src/loaders/LoadingManager.js`, et `three/examples/jsm/utils/SkeletonUtils.js`.

## Chargements et fermeture

Le cache de modèles n'autorise l'attachement qu'après résolution du modèle et du fichier de course, et seulement si la portée de l'entité est toujours ouverte. Un slot retiré ne clone plus un modèle tardif. Le même chargement peut toujours servir une autre entité présente. Un cache fermé avant le début d'un chargement différé ne lance pas ce chargement.

La scène utilise son propre `LoadingManager`. Sa fermeture interrompt ce manager sans interrompre le manager global Three. Un décodage qui termine malgré l'interruption est capturé puis libéré par la portée déjà fermée ; aucun modèle tardif ne peut alors réapparaître.

Au retrait d'un slot, son mixer arrête ses actions et libère ses bindings avec `uncacheRoot`. La scène retire ensuite ses entités, ses zones, son cache de modèles, puis ses ressources communes, avant de disposer le renderer. `dispose()` est idempotent. Les appels ultérieurs à `render()` et `resize()` ne réactivent pas la scène.

## Télémétrie disponible

`scene.stats().resources` expose :

| Champ | Sens |
| --- | --- |
| `closed` | Le gestionnaire de ressources de la scène est fermé |
| `scopes` | Nombre de portées encore ouvertes |
| `resources` | Nombre de ressources uniques actuellement retenues |
| `liveByKind` | Répartition des ressources retenues par type |
| `disposedByKind` | Nombre cumulatif de libérations par type |

Les catégories sont `geometry`, `material`, `texture`, `skeleton`, `object`, `shadow`, `target`, `image` et `other`. Une catégorie absente vaut zéro. Les ressources internes d'une ressource composée ne sont pas comptées une seconde fois : les ombres appartiennent aux lumières, les textures d'os aux squelettes. Les peintres distants et leurs décodages ont la télémétrie distincte `stats().nativePool`.

Après fermeture, `closed === true`, `scopes === 0`, `resources === 0` et `liveByKind` est vide. Un chargement tardif peut faire augmenter `disposedByKind`, tout en laissant les compteurs vivants à zéro. Ces compteurs décrivent l'ownership applicatif ; ils ne mesurent ni octets GPU, ni heap, ni FPS.

Pour le contrôle du raccord vocal, `hunterVisuals()` expose aussi `vocalCue` et `vocalAge`, lus depuis le reçu transmis au frame du peintre. Ce contrôle confirme le passage de la donnée au compositeur, sans certifier à lui seul un résultat audible ou artistique.

## Vérification ciblée

Commande exécutée :

```bash
node --test tests/isles-render-resources-v270.test.mjs tests/isles-native-pool-v269.test.ts
```

Résultat : **17 tests PASS**, dont **14 nouveaux tests de ressources** et les **3 tests existants du pool natif**. Aucun échec, aucun test ignoré. Durée observée de cette exécution : environ 2 secondes.

Les tests utilisent de vrais objets Three et leurs événements `dispose`. Six tests exécutent la fonction de production `createIslesSceneV1` avec un renderer sans GPU et un loader réseau contrôlé. Le mixer d'animation conserve son implémentation réelle et ses compteurs de bindings.

Les comportements contrôlés comprennent : partage des huit formes entre zones ; douze cycles réels de streaming revenant au même nombre de ressources ; retrait de chacun des douze types de volumes de remplacement ; matériaux masqués par le camouflage ; tableaux de matériaux GLTF ; squelettes et textures d'os ; arrêt et décache des actions/bindings du mixer ; textures partagées et uniforms ; bitmaps communs ; modèle principal et course tardifs ; rejet d'un chargement ; interruption du manager privé ; cibles d'ombre disposées une seule fois ; conservation de la texture du chasseur local lors d'un retrait temporaire ; libération des textures et peintres distants ; peintre local terminé après fermeture ; fermeture répétée sans deuxième libération.

`git diff --check` ne signale pas d'erreur sur les modifications de scène. Cette passe n'a lancé ni navigateur, ni compilation TypeScript globale, ni build de production. Les preuves navigateur et les contrôles d'ensemble sont recueillis séparément par la tâche principale. La revue ne modifie ni IDs d'art, ni assets, ni règles de gameplay, ni versions de dépendances.

### Contrôle central dans Chromium

Le rapport final `production/continuity-20261208-v270/isles/verification.json` passe les treize contrôles avec un récepteur Isles complet et un émetteur protocolaire léger. Après la sortie de la scène, `closed: true`, `scopes: 0`, `resources: 0` et `liveByKind: {}` sont observés. Les canaux audio et slots distants sont également à zéro. Cette preuve complète les tests de ressources ; elle ne mesure ni les octets GPU libérés, ni les performances de deux scènes complètes simultanées.

## Références de travail

Les consignes locales `AGENTS.md` et `docs/GAMEDEV_AGENT_GUIDE.md`, le manifeste de guides épinglés et la documentation Next installée sur la mémoire ont été consultés. L'ouverture des guides externes épinglés `custom-engines` / `performance-optimization` et de la page web Three sur le nettoyage a échoué pendant cette passe. Les détails d'API ci-dessus ont donc été vérifiés dans le code installé, sans supposer un comportement d'une autre version.
