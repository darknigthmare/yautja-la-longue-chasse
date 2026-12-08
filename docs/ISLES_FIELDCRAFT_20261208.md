# The Isles : pistes, rites et terrain — 8 décembre 2026

## Objet

`app/game/isles/islesFieldcraftV268.ts` adapte les règles de chasse déjà présentes à un monde avec deux axes au sol (`x`, `z`) et une hauteur (`y`). Il complète le raccord d’arsenal et d’apparence. Il ne distribue pas de Flaying Tool, ne débloque pas de contenu et n’écrit pas de campagne.

Le propriétaire de la scène fournit des individus réels : identité, espèce, santé, état vaincu, position, dignité et protection. Une coordonnée de décor ou un bouton d’interface ne peut pas fabriquer un cadavre. Les données inconnues ne reçoivent pas de table anatomique universelle.

## Règles partagées

| Système existant | Raccord aux Îles |
| --- | --- |
| `huntWristcomp.ts` | Coûts et récupérations du scan et du relevé de piste, journal borné à 12 observations, épingle conservant sa position au moment du relevé. |
| `huntSystems.ts` | Empreintes issues du déplacement réel, durée et vieillissement, boue, lavage dans l’eau et visibilité thermique. |
| `worldBlueprints.ts` | Même table `surfaceBehavior` pour sol, boue, eau, sable et autres matériaux ; export ajouté sans changer les valeurs existantes. |
| `ritesOfHuntV77.ts` | Analyse, marque, préparation, transport, suspension, prélèvements, effacement ; opérations interruptibles et identité unique de chaque mort. |
| `anatomyHarvestV112.ts` | Intégrité affectée par chaque vrai impact, dégâts excédentaires, qualité et pièces spécifiques à une espèce. Entrées `isles:*` explicites pour les espèces déjà présentes aux Îles. |
| `harvestInventoryV112.ts` | Masse, volume, pénalités d’emport, limite du dépôt, usure et ralentissement du Flaying Tool. |
| `fieldStashV112.ts` | Même séparation entre stock unique et prise posée ; portée de reprise commune. Géométrie et chute adaptées aux trois coordonnées des Îles. |

Les pièces anatomiques sont secondaires : peau, tissu, os secondaire. Elles ne donnent pas une seconde récompense du trophée principal obtenu avec T. Leur livraison dans le dépôt du mode ne crée ni honneur positif, ni monnaie, ni rang. Les infractions au Code transmettent seulement la pénalité effective du reducer, une fois à la fin de l’action confirmée.

Les kg et volumes restent ceux de `fieldLoadV112(armorId)`. `carryingCapacity` améliorée correspond aux emplacements de trophées dans l’arsenal existant ; elle est copiée et exposée séparément sous `trophyCapacity`, pour la commande T. Aucun multiplicateur inédit de kg n’est inventé.

## Contrat d’intégration

1. `createIslesFieldcraftSnapshot(save)` copie les outils réellement possédés, leur condition, la qualité renforcée, l’armure et la capacité effective. Le snapshot ne conserve pas de référence mutable vers la campagne.
2. `createIslesFieldcraftV268({runId, modeId, kit, persisted})` crée une sortie. Son identité ajoute le compteur du profil local afin de ne pas réutiliser les reçus d’une autre sortie.
3. La scène appelle `stepIslesFieldcraftV268(session, input)` pendant sa simulation. Une pause conserve exactement les opérations et les pistes ; elle n’ajoute pas du temps simulé.
4. Les boutons du menu de terrain appellent `commandIslesFieldcraftV268`. La scène applique le `energyCost` et le `honorDelta` retournés une seule fois. La lecture de l’interface ne consomme aucune ressource.
5. Avant chaque vrai impact, `recordIslesFieldcraftDamageV268` reçoit la santé avant impact, le dommage et sa source. Un simple clic qui ne touche personne ne dégrade aucune anatomie.
6. `islesFieldcraftViewV268` fournit le menu, les refus précis, l’avancement du geste, les traces, le journal, le repère, les corps à déplacer ou masquer, les prises au sol, les pénalités d’emport et la boue. Le propriétaire de la scène relie ces positions aux individus réellement présents.
7. `exportIslesFieldcraftV268` fournit uniquement le champ durable `fieldcraftV268` du profil des Îles. Le stockage existant continue d’en être le seul propriétaire.

### Entrée de simulation

Les coordonnées sont en mètres. `seconds` est l’horloge de la sortie et `dt` reste compris entre 0 et 0,1 seconde. `actor.busy` décrit une autre action réellement engagée — soin, combat, transport — et doit exclure le rite que ce module est en train d’avancer.

`clear(a,b)` utilise les obstacles réels. `groundHeight(x,z)` désigne l’appui physique concerné, y compris un toit ou une plateforme, et non le sommet d’une canopée lorsque le chasseur est dessous. `surfaceAt(x,z)` fournit le matériau de cet appui.

Les sujets vivants produisent des empreintes seulement après un déplacement effectivement observé. Un nouveau spawn immobile ne crée pas de piste. L’eau ne reçoit pas une empreinte de sol ; la lecture exclut les pistes expirées, inaccessibles ou à un autre étage.

### Suspension d’une carcasse

Une suspension demande un corps préparé, porté, de masse admissible et un ancrage réel indiqué dans `supports`. Sa hauteur `y`, sa capacité, sa disponibilité et la visibilité sont contrôlées. Le reducer d’origine travaille dans une coupe verticale locale temporaire ; après l’action, les coordonnées sont rétablies dans le monde 3D. Une branche située au nord, avec un `z` plus petit, n’est jamais interprétée comme une branche élevée.

Si l’ancrage disparaît ou n’est plus assez haut pendant le travail, l’action est interrompue. Il ne se crée ni seconde carcasse, ni reçu de suspension. Le module ne transforme pas arbitrairement un arbre décoratif en crochet : la scène doit fournir ses ancrages physiques valides.

### Témoins

Chaque découverte produit un reçu ciblé avec l’identité du témoin, l’identité et la position de la carcasse, les deltas de peur et d’attention du reducer partagé et une investigation de six secondes. Au-delà de 2,25 mètres, l’orientation du témoin doit regarder le site ; une ligne de vue bloquée refuse la découverte. Un témoin ne redécouvre pas indéfiniment le même rite. La scène doit appliquer ces reçus aux seuls individus concernés, sans convertir la peur agrégée en fuite de toute la population.

### Pertes et dépôts

Déposer une prise ne supprime pas son extraction du registre : on peut la reprendre une fois, pas prélever la même partie une seconde fois. Une reprise demande la bonne hauteur, une portée réelle, une ligne libre, un appui stable et un sac disponible. Si le support disparaît, la prise tombe vers l’appui fourni par la scène.

La mort laisse les prises portées sur place. Un second tick de mort ne les duplique pas. La livraison est une commande explicite disponible au repaire. L’affûtage y est également explicite, gratuit comme dans le système existant, et réservé à un outil déjà acquis.

## Persistance honnête

Le champ additif `IslesProfileV1.fieldcraftV268` contient :

- `version`, pour reconnaître le contrat ;
- `nextRun`, pour différencier les sorties ;
- `toolCondition`, pour conserver l’usure effective ;
- `depot`, pour les pièces réellement livrées.

Les corps de la sortie, le travail interrompu, les prises laissées au sol et les observations du Wristcomp ne sont pas restaurés sur une population que The Isles reconstruit au chargement. L’interface l’indique. Les anciens profils sans ce champ conservent leur forme. Le normaliseur refuse les pièces inconnues, les identités dupliquées et les caractéristiques contradictoires avec le catalogue anatomique.

La conservation en atelier de campagne, ses marques de clan et ses travaux payés ne sont pas invoqués depuis le dépôt des Îles : le mode n’a pas cette monnaie ni le même propriétaire de progression. Le dépôt garde donc les pièces brutes sans fabriquer une économie parallèle.

## Validation

Les 18 scénarios de `tests/isles-fieldcraft-v268.test.mjs` exercent le reducer effectif et ses dépendances, notamment une sortie complète de prélèvement, dépôt, reprise, livraison et restauration du profil. Ils couvrent aussi l’absence d’outil, les morts réelles, le retour d’un individu vivant, la portée en hauteur, la saturation du sac, le changement d’ancrage, les témoins, leur orientation réelle et la confirmation de déshonneur. Le test d’armure compare explicitement les niveaux 0 et 2 : deux emplacements de trophées supplémentaires, avec une limite de masse et de volume identique comme le prévoit la règle partagée.

```sh
node --experimental-strip-types --test tests/isles-fieldcraft-v268.test.mjs tests/hunt-rites-v77.test.mjs tests/field-tools-rites-v111.test.mjs tests/carcass-anatomy-v112.test.mjs tests/harvest-inventory-v112.test.mjs tests/field-stash-v112.test.mjs
```

La suite consolidée de ce module et de ses cinq dépendances de terrain compte **109 tests réussis, aucun échec ni test sauté**. La sortie est conservée dans `production/facial-performance-20261208/review/fieldcraft-node-tests.txt`. `fieldcraft-node-verification.json` conserve les empreintes des sources prises avant cette exécution ; elles sont restées identiques après les 109 tests.

Ces tests de règles n’établissent pas, à eux seuls, que tous les boutons et toutes les scènes The Isles utilisent les bons callbacks. La recette navigateur de l’intégration vérifie ces raccords séparément.
