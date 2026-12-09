# Revue de fusion V273/V277 et lecture séparée V274

## Sources et résultat

Le **9 décembre 2026**, la combinaison locale
`94bd52a57dbb571f6382a68923d9041c64fff967`, arbre
`f84add1fdf4b8b0118d24533be87af6395fb7322`, réussit **69 tests sur 69** dans dix
fichiers. L’exécution dure **18,2 secondes**, sans échec, annulation ni test
ignoré. Le journal est [conservé sans réécriture](tests.log) ; la commande,
les résultats et 27 empreintes de sources sélectionnées figurent dans
[verification.json](verification.json).

Cette tête possède le même arbre que `b499a033`. Elle combine notamment le
candidat complet V272/V273 de #267, `140c0a8873b95b6241c02d0fb33c09c3d48b7599`,
et V277 de #290, `8d82b8977787bfda693502f35849f412cec5a3fe`.
La tête partiellement publiée #267 `df102694` contenait déjà les dix fichiers
de production de ce candidat, mais pas toutes ses suites et recettes. Leur
intégration complète évite de qualifier cette publication partielle à la place
du candidat préparé.

Les suites existantes ont été exécutées en série dans **un seul processus
Node**, avec `--test-isolation=none`, `--test-concurrency=1` et un plafond de
768 Mio. Aucune assertion, fixture ou source de production n’a été modifiée
par cette revue.

| Contrôle | Tests réussis | Portée |
| --- | ---: | --- |
| Horloges optiques et présentation Isles | 24 | Séquences, regroupement des paquets, vieillissement, pause, identité et véritable liaison du renderer. |
| Début vocal et réception audio Isles | 15 | Pose publiée avant la voix, réception immédiate, arrêt, refus, pause, départ et arrivée d’un pair. |
| Corps distant Isles | 9 | Identité, ancrages, invalidation, mort et retour, masque équipé. |
| Vision dans la scène Isles | 5 | Marqueurs technologiques, véhicule mobile/arrêté, décor et raccord du composite natif. |
| Portage V277 | 4 | Même acteur, mouvement borné, synchronisation unique, obstacles, saut et reprise. |
| Visibilité et sang V277 | 9 | Ordre de dessin, gestes, bornes du câble, préférence de mouvement et véritables pas de simulation. |
| Signatures physiques conservées | 3 | Sac Feral natif/modulaire, pose captive V17 et repli V16, dans les quatre visions. |

## Résolutions de fusion examinées

Dans `HuntCanvas`, l’union des imports conserve l’abordage V17 et les nouvelles
fonctions V277. Les deux appels du sac Feral restent dans leur signature
`backpack/device`, avec l’alpha environnant préservé. La pose captive V17 garde
sa signature de créature vivante ; les acteurs morts et les images absentes
reviennent aux dessins V16. Les trois tests de signatures exécutent ces vrais
dessins et contrôlent également le retour du contexte.

La liaison V273 du masque conserve le `performanceOwner` de l’intégration.
Elle lit `maskOpticsNow` sur ce même propriétaire, sans remplacer cette identité
par une copie de l’état dessinée. L’horloge optique distante reste distincte
du temps de simulation et des reçus vocaux. Le test du véritable wrapper
vérifie que sa seconde liaison n’efface pas l’horloge optique.

Dans `IslesModeV1`, le filtre horaire du trafic et le choix du modèle réel
d’hélicoptère restent présents. Le champ `moving` ajouté par V273 alimente la
signature technologique sans supprimer ces règles.

V277 fait progresser la carcasse existante une seule fois par pas de simulation.
Les synchronisations sans temps ne la déplacent plus ; les contrôles de la
destination et des dimensions intermédiaires restent appliqués. La carcasse
suspendue utilise toujours la signature de son véritable acteur mort, même
dans le passage devant le chasseur. Les opérations de coupe restent derrière
les mains et outils du composite existant.

La conservation des états audio terminés dans `EarthCongoVoiceBank` est un
changement distinct de la publication des voix distantes Isles : elle ne
modifie ni leurs séquences, ni leur horloge, ni leur canal. Ce raccord a été
relu ; aucune nouvelle recette navigateur de cette banque vocale n’a été
exécutée ici.

**Aucun défaut bloquant n’a été identifié dans les raccords examinés.** Les
fixtures de transport et de raster restent des dispositifs contrôlés ; ces
résultats ne sont ni un trajet complet de campagne, ni une qualification
GPU/audio acoustique, ni un build de production ou un examen artistique.

## Évolution V274 arrivée après les tests

La tête locale `45568dbefd633b69b86dc290e1411f4ad8187819` apporte ensuite un
changement de production supplémentaire dans `islesSceneV1.ts` : réutiliser
les ombres de la passe de fond du camouflage pour la passe finale lorsque les
groupes momentanément masqués ne contiennent aucun objet visible qui projette
une ombre.

Les **69 réussites précédentes ne sont pas attribuées à V274**. Le journal
termine sa dernière écriture à `10:42:14 UTC` ; le fichier de scène V274 est
matérialisé à `10:43:03 UTC`. Le JSON sépare les empreintes exactes du commit
testé et celle du fichier V274 relu ensuite.

La lecture du delta ne révèle pas de défaut bloquant :

- la scène utilise explicitement `PCFShadowMap` et les plans natifs ont
  `castShadow=false` ; le parcours des nœuds visibles vérifie la condition
  avant de masquer les groupes ;
- un accessoire visible avec `castShadow=true` conserve le comportement de
  mise à jour ordinaire des deux passes ;
- le `finally` interne rétablit la cible par défaut, le sampler de fond et la
  visibilité si la passe de fond échoue ; le `finally` externe rétablit
  `autoUpdate` après l’une ou l’autre passe ;
- le patch n’assigne ni ne remet à zéro les demandes explicites `needsUpdate`,
  et ne conserve pas sa décision d’optimisation pour l’image suivante.

Cette lecture reste **sans nouvelle exécution des tests propres V274**. Les
contrôles utiles à conserver dans sa publication sont : un seul recalcul
automatique dans le cas admissible ; deux avec un accessoire projetant une
ombre ; restauration après une exception dans chaque passe ; comportement
inchangé sans réfraction et dans les visions spectrales ; maintien des
demandes explicites et du fonctionnement de l’image suivante.

Aucun navigateur, typage global ni inventaire V113 complet n’a été lancé par
cette revue. Le rapport d’empreintes sélectionnées ne remplace pas le candidat
officiel et n’en admet aucun.

Une [qualification ciblée V274 ajoutée ensuite](../v274-shadow-review/README.md)
exécute le véritable bloc de rendu avec un renderer d’observation : sept
nouveaux tests et cinq régressions existantes rejouées. Elle reste distincte
des 69 résultats et de la lecture initiale consignés dans ce dossier.
