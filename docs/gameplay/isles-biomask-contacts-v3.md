# The Isles — contacts de tirs localisés V3

État de la tranche : 10 décembre 2026. Base comparée : `338ffbe9115c41ee667c5ebb62f08b7e0ca78757`.

Cette tranche donne aux tirs humains un point de contact dans le monde avant d'appliquer les dégâts. Le biomask peut ainsi recevoir un impact parce que la trajectoire atteint sa région frontale, y compris pendant une déconnexion où la coque est encore portée. Une baisse globale de santé ne fournit jamais, à elle seule, une localisation de blessure.

Le cycle de la pièce, les commandes, les sons et les limites de fidélité des profils restent décrits dans [le cycle Isles V1](isles-biomask-lifecycle-v1.md) et [le cycle commun V1](biomask-lifecycle-v1.md). Cette tranche ajoute la cause géométrique des impacts ; elle n'introduit aucun nouvel asset ni son tiré d'un film.

## Chemins réellement raccordés

| Producteur | Émission localisée | Conséquence pour le masque |
| --- | --- | --- |
| People : humains armés de l'archipel | Rayon depuis la position du tireur et une bouche d'arme à 1,35 m au-dessus de son appui ; cible fournie par l'hôte | Le contact accompagne l'événement `shot` jusqu'au joueur local. |
| People : police et autres tireurs de Calder/Dustwater | Même producteur ; la Chasse inversée lui fournit la pose du chasseur | Le contact est transmis par le callback de dégâts de Reverse. |
| Free : humains armés, dont le chasseur de prime existant | Rayon produit dans la vraie boucle des PNJ, après leur perception et leur délai de tir | Le callback existant reçoit le contact en troisième argument. |
| Reverse : fusils de l'équipe humaine | Rayon depuis le terrain sous le tireur + 1,35 m | Mêmes règles de santé, défense, montant brut et cadence ; usure possible sur une surface de tête admissible. |
| Reverse : pistolet d'un humain à terre | Émission à 0,45 m du sol, portée et cadence du pistolet conservées | La trajectoire montante détermine elle-même la surface atteinte. |
| Tirs dirigés vers un compagnon | Destinataire et calcul existants conservés | Aucun contact de masque n'est attribué au joueur local. |
| Mêlée, chiens, morsures, faune, duel, pièges, gaz, risques de terrain et attaques de boss sans émission définie | Dégâts existants, sans nouvelle localisation | Aucun dégât de biomask inventé à partir du total de santé. |

Les producteurs modifiés sont [`islesPeopleV1.ts`](../../app/game/isles/islesPeopleV1.ts), [`islesFreeHuntV1.ts`](../../app/game/isles/islesFreeHuntV1.ts) et [`islesReverseHuntV1.ts`](../../app/game/isles/islesReverseHuntV1.ts). Le résolveur sans dépendance de rendu est [`islesShotContactV3.ts`](../../app/game/isles/islesShotContactV3.ts).

## Unités et volume cible

Les coordonnées `x` et `z` sont celles du sol, `y` monte verticalement. Toutes les distances, hauteurs, rayons et portées du contact sont exprimés en **mètres**. Les durées et cadences de combat restent exprimées en secondes. Le contact ne mélange pas ces unités avec les pixels du cycle commun du biomask ; l'adaptateur Isles s'occupe déjà de cette conversion.

La texture native de 512 pixels est dessinée sur un plan de 3,2 m, soit **160 pixels par mètre**. Le centre vertical utilisé pour la région de tête reprend le rig existant : appui `groundY = 366`, ancre de tête `y = 95`, puis décalage de `maskCenter` de −34 pixels. Sa hauteur par rapport aux pieds est donc `(366 − 95 + 34) / 160 = 1,90625 m`. Le décalage global du peintre et son ancre de sol s'annulent dans cette mesure. Les sources sont [`hunterRig.ts`](../../app/game/hunterRig.ts), le peintre modulaire de [`HuntCanvas.tsx`](../../app/game/HuntCanvas.tsx) et son plan dans [`islesSceneV1.ts`](../../app/game/isles/islesSceneV1.ts).

Le profil debout comporte trois ellipsoïdes. Les dimensions horizontales et leur recouvrement sont des **enveloppes de gameplay**, pas une extraction des meshes de chaque apparence.

| Région | Centre au-dessus des pieds | Rayons droite / haut / avant | Décalage vers l'avant |
| --- | --- | --- | --- |
| Tête | 1,90625 m | 0,25 / 0,27 / 0,25 m | 0,12 m |
| Torse | 1,25 m | 0,37 / 0,55 / 0,30 m | 0 m |
| Jambes | 0,50 m | 0,30 / 0,50 / 0,28 m | 0 m |

Le yaw du chasseur oriente les axes droite/avant ; le haut reste vertical. La première surface rencontrée est choisie parmi les trois volumes. Une trajectoire qui entre dans le torse avant d'atteindre l'ellipsoïde de tête reste un contact de torse. La hauteur totale enregistrée est de 2,17625 m. Le résolveur accepte un facteur d'échelle explicite entre 0,5 et 2, mais les hôtes de cette tranche utilisent le profil de référence à l'échelle 1. Aucun réglage automatique par morphologie n'est revendiqué.

Seuls les acteurs explicitement au sol, sans escalade ni nage, reçoivent ce profil `registered-native-upright-v3`. Les poses aériennes, la nage, l'escalade et les appels sans métadonnées de pose utilisent un volume `unresolved-body-v3`. Il permet une atteinte corporelle sans affirmer une position de tête non enregistrée. Un instantané dont les pieds ne correspondent plus à la position actuelle est également remplacé par ce profil non localisé.

## Dispersion, portée et couverture

La perception existante continue de décider si le PNJ voit sa cible et peut tirer. Le délai de tir est consommé au même endroit et les montants de dégâts restent ceux des règles en vigueur.

Chaque décharge utilise **un seul tirage du générateur déterministe déjà présent**. Ses deux moitiés de 16 bits produisent une erreur horizontale et verticale autour du centre du torse. Le paramètre `accuracy`, déjà ajusté par la portée et le camouflage, contrôle la dispersion de cette ellipse. À 1, la visée atteint le centre du torse ; à 0, le tir rate. Aucun second tirage ne transforme ensuite une blessure en tir à la tête.

Cette nouvelle dispersion ne promet pas le même pourcentage de réussite que l'ancien test scalaire `random < chance`. C'est un changement volontaire de résolution : les positions, les hauteurs, la silhouette et la couverture peuvent changer l'issue du tir. Les tirages supplémentaires, les multiplicateurs de dégâts à la tête et les nouvelles cadences ne font pas partie de cette tranche.

La portée est contrôlée sur la distance **3D entre l'origine et la première surface du corps**. La couverture est ensuite vérifiée sur tout ce segment, dans chaque intervalle de tuile traversé, y compris les tuiles d'origine et de destination. Ce parcours analytique évite qu'un échantillonnage tous les quelques mètres laisse passer un coin de mur. La hauteur de la trajectoire est comparée à la hauteur réelle de chaque colonne du moteur. Les buissons et plantes reprennent les hauteurs prévues par les règles du mode ; Reverse conserve ses règles de végétation révélée à courte distance ou pendant la course.

Un muret peut donc bloquer le torse tout en laissant passer un tir vers la tête. Inversement, les yeux d'un tireur peuvent voir au-dessus d'un obstacle tandis que sa bouche d'arme, plus basse, reste masquée. Les colonnes de terrain ne sont pas présentées comme des meshes détaillés : aucun ricochet, percement de couverture, temps de vol ou volume mobile de véhicule n'est ajouté ici.

## Contrat de contact et application

`IslesShotContactV3` contient l'identité de la source, le destinataire éventuel, la région rencontrée, l'origine, le point de contact, la direction normalisée, la normale de surface, la distance parcourue et la portée. Il conserve aussi les pieds, la hauteur, le nom du profil et une copie du volume exact utilisés au moment du tir. Ces données restent indépendantes des mutations suivantes de l'acteur.

Le callback compatible des modes Free et Reverse est :

```ts
mitigateDamageV268?: (
  amount: number,
  attackerId?: string,
  contactV3?: IslesShotContactV3,
) => number;
```

`amount` est le dégât brut de la décharge. Le retour reste exclusivement le dégât de santé à débiter par le moteur propriétaire. Les anciens producteurs sans géométrie continuent de l'appeler sans troisième argument. People transmet le même contact facultatif dans l'événement `shot` ; l'hôte distingue toujours le joueur de ses soutiens.

[`islesBiomaskCombatV3.ts`](../../app/game/isles/islesBiomaskCombatV3.ts) conserve la décision de défense avant de consommer une parade. Une esquive invulnérable ou une parade intercepte aussi l'atteinte du masque : le résidu de santé de la parade ne devient pas un deuxième impact sur la coque. Les autres impacts admissibles utilisent le montant brut pour l'usure, indépendamment du retour de santé.

Pour toucher le biomask, le contact doit désigner le joueur local, une tête du profil debout, la source attendue et les pieds actuels. La normale doit être unitaire. Le critère frontal est :

```ts
normal.x * Math.sin(targetVolume.yaw)
  + normal.z * Math.cos(targetVolume.yaw) > 0
```

Il utilise l'orientation enregistrée à l'impact, même si le chasseur tourne ensuite. L'arrière du crâne conserve ses dégâts de santé sans usure de masque. Le test représente la moitié antérieure d'une enveloppe de tête ; il n'épouse pas les ouvertures ou la découpe propre à chaque biomask.

L'adaptateur vérifie la **présence physique** de la pièce. Une déconnexion électrique à mi-retrait ne la rend pas intangible. Une pièce rangée ou au sol ne reçoit pas les tirs destinés à la tête du porteur. Les règles d'usure V1 restent `min(60, montant brut × 2,5)` points d'intégrité. À zéro, le même cycle de panne, de retrait forcé et de récupération s'applique ; un ramassage ne répare rien.

Le tir qui provoque la panne laisse commencer le retrait forcé. Un autre impact de santé, même dans le même pas de simulation, rétablit l'interruption habituelle ; la mort interrompt également le geste. Une fois le chasseur mort ou la partie terminée, les événements déjà émis ne consomment plus de fenêtre de défense et ne modifient plus son équipement. Ces gardes précèdent le callback dans Reverse et la réception commune de l'hôte.

## Scénarios reproductibles avec un PNJ réel

La fixture [`isles-shot-runtime-v3.mjs`](../../tests/helpers/isles-shot-runtime-v3.mjs) génère le monde Verdant depuis ses données du dépôt et utilise le chasseur de prime humain déjà créé par `createFreeHuntV1`. Elle l'isole et le place ; `stepFreeHuntV1` conserve la décision, la décharge et le callback de production.

Sur le terrain libre autour des pieds `(1121, 0, 785)`, le tireur se place en `(1121, 793)`, huit mètres vers l'avant. Les graines 29, 1 et 20 donnent respectivement des contacts de tête, de torse et de jambes. La graine 52 donne un contact de tête devant ou derrière lorsque seule l'orientation du chasseur change de 0 à π. Le chasseur de prime utilise son montant existant de **14**, son délai de **1,4 s** et sa portée de **24 m**.

Le cas de couverture utilise aussi le monde réel, sans modifier une tuile : pieds du chasseur `(1119, 1, 760)`, tireur `(1109, 779)`, graine 1. Le chasseur se tient sur une marche de ruine de 1 m. Les yeux du PNJ le voient, le PNJ consomme son délai de tir, mais le rayon de bouche rencontre la ruine de la tuile `(557, 382)`, haute de **2 m**, avant le corps. Aucun callback de contact ni perte de santé n'est produit.

Le harness navigateur V3 prépare ce même chemin vivant de Free. La dernière tentative de cette tranche n'est toutefois **pas validée en Chromium** : le renderer s'est arrêté avant que le jeu soit prêt. Son [rapport conservé](../../production/biomask-lifecycle-v3/isles/combat/verification.json) reste distinct des tirs réellement exécutés en Node. Les réussites du résolveur, des producteurs et du callback ne sont pas présentées comme une validation du rendu ou du ressenti artistique de cette scène.

## Vérification et migration des replays gelés

La suite [`isles-shot-contact-v3.test.mjs`](../../tests/isles-shot-contact-v3.test.mjs) couvre les surfaces, la portée 3D, la couverture basse/haute, les coins de tuiles, les poses inconnues, les instantanés périmés, les tirs People, les compagnons, les tirs Free réels et les deux émissions Reverse. Un scénario de salve vérifie aussi qu'un tir fatal ne laisse pas les tirs déjà émis ensuite consommer une nouvelle défense ou user encore l'équipement du mort.

La migration du test historique des villes conserve les quatre cartes, les trois graines et les 4 800 pas de 0,05 s par replay. Le script [`qa-isles-contact-digests-v3.mjs`](../../scripts/qa-isles-contact-digests-v3.mjs) charge la base V2 par **SHA épinglé**, vérifie que les cartes et leurs règles n'ont pas changé, reproduit les douze anciens digests, puis rejoue deux fois le courant. Il enregistre les empreintes des modules exécutés et le premier écart de chaque scénario.

Le [rapport de comparaison](../../production/biomask-lifecycle-v3/isles/contact-digests/comparison.json) montre six digests inchangés et six modifiés. Dans les six cas modifiés, le premier écart porte uniquement sur `yautja.health` ; le générateur et les délais de tir des humains sont alors identiques. Les digests courants restent gelés dans le test, avec une égalité complète entre deux replays de la même graine et les anciennes assertions d'absence de ville/entrée sur ces cartes. Les anciennes valeurs restent dans le script et le rapport, au lieu de disparaître silencieusement.

Commandes ciblées, à exécuter séquentiellement :

```sh
NODE_OPTIONS=--max-old-space-size=512 GOMEMLIMIT=128MiB node scripts/qa-isles-contact-digests-v3.mjs
NODE_OPTIONS=--max-old-space-size=512 GOMEMLIMIT=128MiB node --test --test-concurrency=1 tests/isles-shot-contact-v3.test.mjs tests/isles-people-v1.test.mjs tests/isles-free-hunt-v1.test.mjs tests/isles-reverse-hunt-v1.test.mjs tests/isles-reverse-hunt-cities-v1.test.mjs tests/isles-reverse-hunt-maps-v1.test.mjs
```

Résultat final de ces six suites : **111 tests réussis, zéro échec**, dont **17** dans la nouvelle suite de contacts. L'audit comparatif est terminé avec le statut `DETERMINISTIC_GEOMETRIC_COMBAT_CHANGE`, douze scénarios rejoués, sans changement des sources pendant l'exécution. Les [sorties de tests](../../production/biomask-lifecycle-v3/isles/contact-digests/regression.log), la [sortie d'audit](../../production/biomask-lifecycle-v3/isles/contact-digests/audit.log) et le [manifeste](../../production/biomask-lifecycle-v3/isles/contact-digests/verification.json) sont archivés. Le bilan global V3 distingue ce contrôle des tests du host, du réseau et des reprises spécialisées de campagne.

## Limites de fidélité et de portée

Cette résolution améliore la cause physique d'un impact dans les unités du moteur. Elle ne constitue pas une reproduction balistique ou artistique « 1:1 » de tous les films. Les hauteurs de bouche, la dispersion, les ellipsoïdes, la moitié frontale et l'usure chiffrée sont des décisions de gameplay documentées. Le profil de tête partagé ne certifie pas la collision exacte de chaque casque, de Feral, de chaque taille ou de chaque animation.

La vision native, la connectique et les sons continuent de dépendre du profil V1 choisi : ce document n'étend pas les durites classiques à Feral et ne transforme pas une apparence en règle biologique universelle. Les sources primaires de ces profils et leurs limites d'accès figurent dans [le dossier V1](biomask-lifecycle-v1.md#références-et-niveau-de-preuve).

Les dégâts de la pièce dans The Isles restent enregistrés dans son profil propre. Les contacts ne transfèrent pas un masque vers la campagne, ne réparent aucune pièce et n'ajoutent pas de collision projectile contre un objet déjà déposé. Le protocole visuel des pairs est documenté séparément dans [le dossier réseau V3](isles-biomask-network-v3.md) ; ce rayon local ne crée pas une nouvelle autorité de combat multijoueur.

Méthode suivie : séparation de la simulation et des retours perceptibles selon [game-feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md), et contrats/unités du moteur existant selon [custom-engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md). Ces références sont épinglées par le guide du dépôt ; elles ne sont pas des preuves de lore.
