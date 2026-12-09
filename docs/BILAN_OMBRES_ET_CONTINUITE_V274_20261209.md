# Yautja — ombres, camouflage et continuité Isles, V274

## Résultat du 9 décembre 2026

Le rendu Isles réutilise désormais les ombres calculées pour le fond réfracté pendant la passe principale de **la même image**, lorsque les personnages temporairement masqués ne projettent pas d'ombre. La première passe continue de recalculer les ombres à chaque image de surface. Les deux rendus couleur, les compositeurs natifs et les textures corporelles restent actualisés.

La recette visuelle conserve **106 empreintes RGBA sur 106**, sur **24 états**. Dans la scène complète camouflée mesurée, le travail passe de **96 à 75 appels de dessin** et de **360 144 à 272 528 triangles soumis** par image logique. La différence correspond exactement au second calcul identique des ombres. **Ces comptages ne démontrent pas un gain causal de FPS.**

Les vérifications ciblées passent : **69 tests Node**, TypeScript strict sur les **deux cibles modifiées**, sept contrôles de rendu et comparaison des quatre profils complets. Les recettes de réception vocale et de deux clients restent en échec : les événements concernés arrivent après leur fenêtre de restitution. La couverture globale reste donc **partielle**.

Le code, les recettes et les preuves V272/V273 et V274 sont maintenant réunis sur la branche de la PR. Après les dix fichiers applicatifs et les 34 recettes, tests et documents, les **724 fichiers de preuves historiques** puis les **149 ajouts initiaux V274** ont été publiés et relus. L'arbre du dépôt entier correspond exactement au point de reprise complet vérifié. Le vérificateur a ensuite été rendu indépendant de la présence locale des anciens commits préparés, grâce à une archive source dont l'empreinte est obligatoire.

## Périmètre et correction

Le point de reprise complet est `140c0a8873b95b6241c02d0fb33c09c3d48b7599`. Il conserve les corrections V272 des horloges, événements distants, reçus vocaux et signatures spectrales, ainsi que l'optimisation V273 des textures optiques inactives. Les bilans et preuves V271, V272 et V273 restent historiques et inchangés.

**Le seul fichier de production modifié par V274 est [islesSceneV1.ts](../app/game/isles/islesSceneV1.ts).** Les autres ajouts sont les recettes, mesures et documents. Les dépendances verrouillées, assets, sauvegardes et paramètres graphiques sont conservés.

En vision normale avec camouflage natif, la scène masque temporairement les personnages réfractants pour dessiner le fond dans une texture, puis les réaffiche pour le rendu principal. Auparavant, Three recalculait les ombres pendant chacune de ces deux passes. Les plans natifs portent `castShadow=false`, leurs anciens éléments de remplacement sont invisibles et les autres objets, animations, lumières et caméras ne changent pas entre les deux appels synchrones. Les ombres étaient donc calculées deux fois avec les mêmes entrées.

La correction :

1. Vérifie, avant le masquage, qu'aucun descendant visible des groupes concernés ne projette d'ombre. Un nouvel accessoire visible avec `castShadow=true` conserve les deux calculs.
2. Laisse la capture du fond produire ses ombres normalement, y compris lors de la première allocation de leur carte.
3. Suspend uniquement `renderer.shadowMap.autoUpdate` pendant le rendu principal si la première passe a réussi et si la garde l'autorise.
4. Restaure systématiquement la politique d'ombres décidée par `applyUnderground` à la fin de l'image.
5. Restaure également la cible de rendu, les samplers du fond et la visibilité des groupes si la capture du fond lève une exception.

La demande globale `renderer.shadowMap.needsUpdate` n'est pas effacée. La recette vérifie cette invalidation explicite. Elle ne prétend pas couvrir une demande par lumière seule introduite par un futur hook entre les deux passes ; aucun tel hook n'est présent dans le chemin applicatif examiné.

Il n'y a pas de cache d'ombres entre deux images. Un déplacement, un bond, une animation, un changement de lumière ou un chargement de modèle reste pris en compte au premier calcul de l'image suivante.

## Pixels, animations et restitution du rendu

La recette [qa-isles-shadow-reuse-v274.mjs](../scripts/qa-isles-shadow-reuse-v274.mjs) exécute le vrai `createIslesSceneV1`, Three installé, les compositeurs natifs et les assets épinglés du dépôt. Un observateur additif compte les appels réels de mise à jour des matrices d'ombres et les dessins effectués dans la passe d'ombres. Les pixels sont relus séparément après synchronisation WebGL.

Les 24 états comprennent deux personnages natifs — Jungle local et City distant —, leur première allocation, le remplacement du personnage de secours, les transitions de camouflage et les flashs positifs, le déplacement, la caméra, le bond en vol et à l'atterrissage, la vision thermique, la nuit, le sous-sol, le retour en surface et le départ du dernier réfractant. Un véritable objet Three animé par `AnimationMixer` projette une ombre dans la recette ; il s'agit d'une géométrie de test explicitement déclarée, pas d'un modèle GLTF remplacé silencieusement.

| Mesure sur la séquence ciblée | État V273, avant correction | Après V274 |
| --- | ---: | ---: |
| États rendus | 24 | 24 |
| Empreintes de scène | 24 | 24 identiques |
| Empreintes corporelles natives | 41 | 41 identiques |
| Empreintes optiques natives | 41 | 41 identiques |
| Mises à jour réelles des matrices d'ombres | 40 | 24 |
| Appels réels de dessin dans les passes d'ombres | 183 | 108 |
| Captures PNG conservées | 36 | 36 |
| Erreurs / avertissements navigateur | 0 / 0 | 0 / 0 |

Les sept contrôles de l'exécution après correction passent. La ligne de comparaison de la baseline sert uniquement à enregistrer une référence ; elle ne prétendait pas avoir effectué une comparaison avant l'exécution suivante.

Parmi les **638 sources**, 637 sont identiques entre les deux recettes ; seule la scène applicative diffère. L'observateur est identique. L'anticrénelage reste actif, les ombres sont de **2048 × 2048** et les canvases natifs de **384 × 512**. La carte et le cadrage de ce test sont compacts ; ils ne représentent pas la scène complète des mesures suivantes.

L'objet animé change réellement de pose et d'ombre. L'accessoire visible qui projette une ombre et l'invalidation globale conservent chacun les deux calculs nécessaires. Les exceptions injectées dans le fond et dans la passe principale sont relevées avant toute récupération du dispositif de test ; après V274, cible, visibilité, samplers et politique d'ombres sont restaurés. Le défaut de restauration du fond dans la baseline V273 reste enregistré.

À la sortie de chaque scénario, les ressources et scopes suivis sont à zéro et les canvases natifs sont ramenés à 1 × 1. L'inspection des captures est une revue technique, pas une validation artistique humaine du « 1:1 ».

Références : [baseline](../production/continuity-20261209-v274/shadow-reuse/baseline-01/verification.json), [après](../production/continuity-20261209-v274/shadow-reuse/after-01/verification.json), [comparaison détaillée](../production/continuity-20261209-v274/shadow-reuse/review-01/comparison.md).

## Mesure dans la scène complète

Le profil [qa-isles-three-cost-v274.mjs](../scripts/qa-isles-three-cost-v274.mjs) conserve la scène complète : **49 zones, 208 158 triangles de terrain chargés, 11 530 instances, 7 entités, 2 compositeurs natifs et 4 modèles prêts**. Chromium 158.0.8127.0 utilise WebGL2/SwiftShader, une vue de 1000 × 760 et DPR 1.

Chaque condition comprend trois fenêtres prédéfinies — contrôle, détail, contrôle — avec deux rendus de stabilisation puis six mesures chacune, soit **24 rendus terminés**. Le camouflage est activé par l'entrée publique `KeyC`, puis sa valeur réelle est vérifiée sur chaque rendu. Le protocole court conserve son énergie disponible sans recharge forcée. Aucune capture, lecture de pixels, attente GPU ajoutée ou modification de cadence n'intervient dans les fenêtres.

Les sondes de Three sont ajoutées seulement au bundle QA, à des ancres uniques. Leur retrait récupère les octets d'origine. Les wrappers GL transmettent les appels, arguments, contexte et exceptions réels. Les contrôles conservent le coût des appels de sondes inactives ; ils ne sont pas un témoin sans instrumentation.

| Travail par image logique | Avant | Après |
| --- | ---: | ---: |
| Visible : appels de dessin | 49 | 49 |
| Visible : triangles soumis | 180 074 | 180 074 |
| Camouflé : appels de dessin | 96 | 75 |
| Camouflé : triangles soumis | 360 144 | 272 528 |
| Camouflé : appels d'ombres | 42 | 21 |
| Camouflé : triangles d'ombres | 175 232 | 87 616 |

La passe de réfraction reste à **47 appels / 180 070 triangles**. La passe principale camouflée passe de **49 / 180 074** à **28 / 92 458**. La première passe continue de calculer les ombres sur les six images détaillées ; la seconde ne les recalcule plus. Les matrices des lumières sont identiques entre les passes sur six paires avant et six après. Les appels de dessin WebGL réels concordent avec les compteurs Three.

Ces derniers comprennent les ombres : dans la version installée de Three, `info.reset()` intervient avant `shadowMap.render()`. Les anciens totaux de passe ne doivent donc pas être présentés comme des triangles de couleur seuls.

La réduction mesurée représente **21,875 % des appels de dessin** et **24,328 % des triangles soumis** dans cette condition camouflée. Ce sont des pourcentages de travail, pas des pourcentages de temps gagné.

### Durées et limites d'attribution

Médianes du rendu de production, en millisecondes :

| Condition | Contrôle initial | Détail | Contrôle final |
| --- | ---: | ---: | ---: |
| Visible, avant | 270,15 | 296,85 | 219,30 |
| Visible, après | 208,80 | 211,40 | 203,50 |
| Camouflé, avant | 209,20 | 241,80 | 228,50 |
| Camouflé, après | 232,85 | 228,45 | 219,50 |

Le témoin visible change de durée malgré un travail dessiné inchangé. Ces relevés variables et leurs six échantillons détaillés ne suffisent donc pas à attribuer un gain de fluidité au correctif.

Les appels `texSubImage2D` des corps restent le principal point d'attente synchrone observé. Sur les six images camouflées, les six appels du fond cumulent **698,90 ms avant / 701,10 ms après**, et les six appels de la passe principale **499,90 / 499,30 ms**. Ces temps peuvent inclure l'attente de travaux GPU antérieurs ; ils n'isolent ni une copie du canvas ni la durée GPU des ombres. Les deux corps distincts sont actualisés une fois chacun par image ; aucune duplication de ces transferts n'a été démontrée.

Les quatre profils acceptés ont **718 sources épinglées**, dont 717 inchangées ; seule la scène diffère. Runtimes, configuration, graphisme et mises à jour de textures restent identiques. Les ressources et l'audio sont fermés après la sortie publique, et la sauvegarde est inchangée.

Le premier profil visible est conservé avec `DIAGNOSTIC_INCOMPLETE`. La sonde lisait un champ `cloakAmount` absent du frame local ; l'observation a été replacée sur la valeur réelle produite par `sampleYautjaCloak`. Le défaut de QA, ses sources et son rapport sont conservés. Une seule nouvelle baseline corrigée a été utilisée, sans sélection du meilleur temps.

Références : [comparaison structurée](../production/continuity-20261209-v274/three-cost-comparison-v274.json), [bilan des mesures](../production/continuity-20261209-v274/three-cost-findings-v274.md), [comparateur reproductible](../scripts/qa-isles-three-cost-compare-v274.mjs).

## Réception vocale et deux scènes complètes : deux critères encore ouverts

Chaque recette V272 est exécutée une seule fois après V274, avec son runner, ses seuils et sa qualité inchangés. Aucun échec n'est remplacé par une nouvelle tentative réussie.

### Réception vocale — 1 PASS, 1 FAIL, 11 étapes non atteintes

L'exécution dure 37,912 secondes. Le profil natif distant est présent, mais le premier cri positif ne démarre pas. L'unique `roar`, séquence 1, est envoyé environ 2,1 ms après la demande du coordinateur. L'entrée du callback observateur survient **541,3 ms après l'envoi**, avec un âge vocal mappé de **517,2 ms**, supérieur à la fenêtre de **250 ms**. La pose reste fraîche à **611,5 ms**, sous sa limite de 750 ms.

Le rafraîchissement audio suit le callback en **0,6 ms**. La voix déjà périmée est consommée avant la création d'un canal ; `started`, `active` et `channels` restent à zéro. La prochaine image achevée arrive 269,2 ms après le callback. Aucun décodage audio en attente, overflow ou défaut de trace n'explique ce rejet.

Rapport : [receiver13](../production/continuity-20261209-v274/isles-receiver13-after-01/verification.json). Chronologie : [timing-analysis.md](../production/continuity-20261209-v274/isles-receiver13-after-01/timing-analysis.md).

### Deux clients — 3 PASS, quatrième contrôle interrompu, 17 étapes suivantes non atteintes

L'exécution dure 114,078 secondes. Les profils distincts, la course et l'orientation distantes, puis la visée avec flash manuel passent. L'attente du deuxième flash, sous camouflage, expire après 45 secondes. Le rapport d'origine contient trois lignes PASS et aucune ligne FAIL ajoutée, car le contrôle s'interrompt avant son enregistrement ; son statut global est bien FAIL.

La touche `L` est une entrée réelle, non répétée, sur le canvas d'un personnage vivant à 160 PV, masqué, camouflé et en vision normale. Le premier envoi de la nouvelle séquence optique suit en **2,7 ms**. Deux images locales montrent une émission positive, d'intensités 0,76876 puis 0,27373.

L'observateur reçoit cet événement **612,3 ms après l'envoi**, avec un âge mappé de **611,5 ms**. Cette fois, la pose est encore fraîche sous 750 ms, mais l'impulsion optique a déjà dépassé ses **560 ms**. La première image distante achevée, 264,1 ms après le callback, conserve donc `maskFlashAt=-100` et une intensité optique nulle. Les paquets suivants répètent la même séquence sans lui attribuer une nouvelle ancre.

Ce cas ne montre pas une émission positive dont une texture aurait été omise. Il ne suffit pas non plus à attribuer une réduction de latence au correctif d'ombres : les traces ne séparent pas serveur, transport, file de messages du navigateur et exécution des images.

Rapport : [multiclient21](../production/continuity-20261209-v274/isles-multiclient21-after-01/verification.json). Chronologie : [flash-timing-analysis.md](../production/continuity-20261209-v274/isles-multiclient21-after-01/flash-timing-analysis.md).

Les 706 sources du receiver et les 704 sources du multiclient correspondent toujours à leurs empreintes capturées. Aucune erreur HTTP/audio, erreur navigateur, alerte console, perte de contexte ou crash n'est enregistré. Les étapes de nettoyage applicatif n'ont pas été atteintes ; la fermeture des processus de test ne les transforme pas en réussite. Le bond complet et les interactions ultérieures du scénario à deux clients restent non atteints, même si les poses de bond passent dans la recette de pixels.

## Vérification de code et intégrité des preuves

Les **69 tests Node dans dix fichiers de test ciblés** passent : instrumentation, horloges optiques, ressources, visions, pool natif, masque, camouflage, peinture et cycle de vie facial. TypeScript strict 5.9.3 passe sur `islesSceneV1.ts` et la nouvelle fixture navigateur, avec **1 403 sources résolues et zéro diagnostic**. Les recettes navigateur de ce lot étaient arrêtées pendant ce contrôle. Il ne s'agit pas d'un build de production, d'un `tsc` complet ou de tous les tests du dépôt.

Le [rapport de code](../production/continuity-20261209-v274/checks/verification.json) conserve commandes, sorties, durée et empreintes de 735 fichiers observés. L'agrégateur [verify-continuity-evidence-v274.mjs](../scripts/verify-continuity-evidence-v274.mjs) sépare intégrité, réduction de travail et couverture fonctionnelle. Les recettes réseau restent deux critères ouverts ; les pixels identiques ne les remplacent pas.

```bash
node scripts/verify-continuity-evidence-v274.mjs --check-only
```

Le code de sortie 2 signifie une intégrité valide avec une couverture partielle, 1 un problème d'intégrité et 0 la réussite de tous les critères déclarés. Le résultat de ce lot est `integrity: PASS` et `coverage: PARTIAL`, avec neuf critères réussis sur onze. Les **huit tests propres à l'agrégateur** passent séparément des 69 tests précédents.

Le vérificateur dispose d'une [archive exacte de la scène V273](../production/continuity-20261209-v274/source-baseline/islesSceneV1.v273.ts.txt), de 69 908 octets, dont le SHA-256 doit être `a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113`. Si le commit `140c` existe localement, son contenu doit également correspondre. Sinon, l'archive vérifiée suffit : un clone ordinaire n'a pas besoin de télécharger ce commit pour contrôler les preuves V274. Le mode `--check-only` reste strictement en lecture seule et ne déclenche aucun fetch.

Deux tests réels vérifient le rejet d'une archive altérée d'un octet et l'acceptation d'une archive valide dans un dépôt Git ne contenant pas le commit historique, sans mutation de ce dépôt. L'inventaire contient désormais **138 fichiers** ; les 137 précédents sont inchangés. Cette amélioration concerne la reproductibilité du contrôle, sans nouvelle exécution des pixels, profils, recettes réseau ou tests TypeScript.

## Publication et reprise

L'autorisation de publier sur la branche de la [PR en brouillon #267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267) est conservée. Le contrôle V274 a montré qu'une vraie avance de référence vers un commit déjà publié fonctionne, mais qu'une lecture API immédiate peut rester périmée. Les vérifications décisives utilisent donc aussi Git et les ressources immuables par SHA.

L'essai unique de déplacement vers le candidat complet `140c` a encore renvoyé `Action failed`, sans déplacement réel. L'API Contents a ensuite publié les dix fichiers applicatifs V272/V273 en dix commits séquentiels, vérifiés après chaque écriture. Au commit **`2eb80518ae49d7ac47dc6f885c7413e272923c1f`**, les dix blobs distants correspondent exactement au candidat testé. La preuve se trouve dans [contents-recovery.json](../production/continuity-20261209-v274/publication/contents-recovery.json).

Les 34 fichiers de recettes, tests et documentation V272/V273 puis la scène V274 ont ensuite été publiés et vérifiés au commit `85bee1344bf3c63d9c4b41519ce747ab6cfb8e39`. Leur preuve distincte est [contents-recipes-v273-and-scene-v274.json](../production/continuity-20261209-v274/publication/contents-recipes-v273-and-scene-v274.json).

La publication Git Data d'une capture isolée a fonctionné sur la branche de diagnostic. La restauration des preuves a donc poursuivi par lots bornés, avec attente explicite du HEAD et sans forçage :

| Étape auditée | Résultat |
| --- | --- |
| Preuves historiques V272/V273 | **724/724 chemins**, modes et blobs exacts, en **51 lots**. HEAD `f10d72cb06e7c9e42d7ba8edee81cf3c0d1553f8`. |
| Comparaison du dépôt entier après restauration historique | Identique à `140c`, avec uniquement la scène V274 déjà publiée comme différence. |
| Dossier V274 initial | **149/149 ajouts**, en **11 lots**. HEAD `089f652b295b6d31a51a6a0d1b3d8297b5ba5ec7`. |
| Arbre intégral après ces deux phases | **`5e4afeab32f88076b89dc6a3b2ad97d557311f6a`**, identique au point de reprise préparé `a32cc3dbdb81b87a5c4bab4a04953c0e50745760`. |

Les contrôles portent sur l'arbre Git canonique, les parents des commits et le véritable HEAD distant, puis sur l'ensemble des chemins et des fichiers applicatifs. Les journaux détaillés sont [l'audit historique](../production/continuity-20261209-v274/publication/historical-evidence-final-verification-v274.json) et [l'audit V274](../production/continuity-20261209-v274/publication/v274-core-final-verification.json). Les incidents locaux de préparation et leurs reprises sont conservés dans les journaux ; aucun lot déjà publié n'a été rejoué.

Une tentative supplémentaire de rattacher les anciens commits préparés par un commit à arbre identique a renvoyé `Action failed`. Git a confirmé l'absence de déplacement de référence. **Tous les contenus étaient déjà publiés**, mais cet essai de rattachement d'historique n'a pas abouti ; sa cause n'est pas exposée par l'API. La [trace de cette tentative](../production/continuity-20261209-v274/publication/history-attachment-v274.json) distingue ces deux faits. L'ancien historique préparé est conservé dans les références du bundle de reprise. L'archive source vérifiée décrite plus haut permet de contrôler V274 depuis la branche publiée sans dépendre de cet historique supplémentaire.

Le bilan final, les journaux de publication et le complément de reproductibilité sont publiés à la suite de ces instantanés audités. Le statut courant de la branche et les liens de reprise figurent dans la PR. Elle reste en brouillon, avec les deux critères de continuité sous charge encore ouverts.

SHA-256 du fichier de scène testé :

- Avant : `a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113`.
- Après : `97086f9af7e445b9a1f083239b2e0fc5eacf6bc50dd542cba10b070d0f909a77`.

## Travail encore nécessaire dans ce domaine

La prochaine correction doit traiter les événements frais sous charge en s'appuyant sur les frontières de temps mesurées. Les fenêtres vocales, la durée des flashs et la chronologie des séquences restent inchangées ; allonger ces limites pour faire passer la recette masquerait le problème observé.

Deux pistes de rendu supplémentaires ont été identifiées en lecture seule : une mise à jour optique positive est encore demandée quand le personnage est visible alors que cette couche séparée n'est échantillonnée que sous réfraction, et le canvas corporel final demande `willReadFrequently` sans lecture de pixels dans le chemin normal examiné. Elles ne sont pas appliquées dans V274. Leur intérêt et leurs effets sur les pixels doivent être mesurés avant toute adoption ; aucune suppression sûre des mises à jour corporelles animées n'est démontrée ici.

La fidélité artistique « 1:1 » des visages, variantes de camouflage, voix, cliquetis et growls reste un objectif de comparaison documentée. Les SFX originaux de synthèse restent provisoires. Les contrôles techniques de ce lot ne constituent ni cette validation artistique, ni la réussite des étapes multiclients restées non atteintes.
