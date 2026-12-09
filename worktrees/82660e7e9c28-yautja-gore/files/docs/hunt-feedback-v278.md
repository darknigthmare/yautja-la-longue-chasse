# V278 — prise du portage et visibilité des trophées

Cette suite reprend la V277 `c0f430ad20ea52e8b129e6b4346ca1380c60497b`.
Elle remplace la traction dessinée depuis le milieu du chasseur par une prise
à deux mains et dégage le repère de la plaque d'unité autour du corps suspendu.
La carcasse reste l'acteur transporté par la simulation existante.

## Portage relié aux deux mains

Le solveur mesure les bras après adaptation à l'anatomie sélectionnée. Il ne
modifie que les rotations des six os des bras et mains : torse, tête, jambes,
appuis et phase de marche restent ceux du personnage natif. Les deux paumes
tiennent une section proche de la sangle ; le déplacement de la charge et son
passage d'un côté à l'autre pendant le demi-tour ne rallongent pas les membres.

La sangle rejoint l'origine réellement dessinée de la carcasse. Le corps humain
préparé utilise l'origine de son sprite tourné ; le gore réduit ou une ressource
indisponible utilisent celle du rendu de remplacement. Les mains sont redessinées
devant la sangle. Armes tenues, bouclier et trophée tenu sont rangés pendant ce
geste, pour les pièces natives comme pour les variantes modulaires. Les acolytes
ne peuvent pas hériter du corps porté par le joueur.

La sangle suit la signature de sa matière dans les visions et participe au
composite de camouflage. Elle n'ajoute pas d'horloge autonome : pause et mouvements
réduits conservent le même instant. Les priorités des rites, du médicomp et des
actions de déplacement restent celles de la simulation.

Deux transitions méritent une distinction précise :

- Après interruption du hissage, le registre conserve le corps porté. Le chasseur
  garde donc la prise et ses accessoires restent rangés. Le vrai geste `drop`
  libère ensuite les mains, sans créer de reçu de suspension.
- L'activation du camouflage pendant le portage dépose d'abord le corps. La recette
  vérifie ce dépôt natif, réadmet le portage par son handler existant, puis observe
  la sangle pendant la transition réelle de camouflage. Elle ne modifie pas la
  garde qui libère les mains.

## Repère secondaire à côté du corps suspendu

Le repère compact, son libellé et sa ligne de liaison se placent hors de l'enveloppe
du corps et du câble. Cette enveloppe tient compte du balancement ; le flanc retenu
reste stable lorsque la caméra ou la place disponible évoluent. Le libellé peut
réduire sa largeur, et une position au-dessus ou au-dessous est utilisée si aucun
flanc ne peut accueillir l'anneau.

La revue a trouvé puis fait corriger une régression : un corps entièrement hors
champ ramenait son repère au bord de l'écran. Les quatre bords, y compris le
contact exact, conservent désormais la position d'origine pour laisser le canvas
la masquer naturellement. Les corps encore partiellement visibles conservent le
placement protégé.

Seule l'annotation change de position. La collecte, sa portée, les obstacles, les
reçus, l'honneur et l'identité du trophée utilisent toujours les données natives.
La mémoire du flanc est une donnée temporaire de présentation, sans modification
du contrat de sauvegarde. Le pulse du repère est fixe en mouvements réduits.

## Vérification

| Contrôle | Résultat et portée |
| --- | --- |
| Tests natifs | **169 cas distincts couverts**. Première suite : 168/169 ; reprise finale des deux fichiers affectés : **30/30**. Aucun unique passage final 169/169 n'est revendiqué. |
| Anatomies | Géométrie du natif et de **76 anatomies adaptées**, dans les deux orientations ; conservation de la locomotion et des longueurs de segments. |
| TypeScript strict ciblé | **3 fichiers de production**, **865 sources résolues**, zéro diagnostic, cible omise ou mutation pendant le contrôle final. |
| ESLint | **10 fichiers distincts**, zéro erreur ou avertissement sur leurs versions finales contrôlées. |
| Comparaison native dans Chromium | **12/12 contrôles** dans `visual/attempt05`, **96 ressources**, **24 captures et une planche**, aucune erreur de page ou ressource manquante. |

La comparaison couvre droite, gauche, demi-tour avec inertie réelle, mouvements
réduits, gore réduit, une variante modulaire chargée, camouflage, les trois visions
spéciales et les deux suspensions. Elle compare l'état physique, le point de collecte,
les os de locomotion et l'image après pause entre V277 et V278. Les instantanés
référencent 621 sources côté V277 et 623 côté V278.

La suite initiale de tests a chevauché une modification du helper de repère et de
son test ; son rapport ne prouve donc pas un instantané uniforme. Son échec V270
attendait des accessoires disponibles après interruption du hissage alors que la
carcasse reste portée. Le test corrigé contrôle ce maintien, puis le dépôt natif.
Les deux fichiers affectés ont ensuite réussi leurs 30 cas avec empreintes stables.
Les résultats ne s'additionnent pas en 199 tests.

### Parcours du composant monté

**En cours à la rédaction :** la recette V277 est rejouée sur les sources V278
dans `production/hunt-feedback-v278/mounted/attempt01`. Aucun succès de ce parcours
n'est encore déclaré dans ce document ; son résultat doit être rapproché de ses
sources avant mise à jour de ce bloc.

### Essais de navigateur conservés

L'essai 01 échouait parce que la recette attendait encore un portage après
activation du camouflage. La correction suit maintenant le dépôt et la réadmission
natifs décrits plus haut. Les essais 02, 03 et 04 conservent des arrêts de Chromium,
dont la cause n'est pas établie.

L'essai 05 réussit en isolant V277, V278 et la comparaison des PNG dans trois
processus de navigateur distincts, avec `--disable-accelerated-2d-canvas`. Ce
changement appartient à la recette ; aucun cache ni paramètre de contexte Canvas
n'est ajouté à la production. Les rapports précédents restent disponibles avec
leur statut d'échec.

## Limites et état d'intégration

Les scènes de comparaison sont contrôlées. Les déplacements et demi-tours utilisent
la simulation native ; les exemples suspendus hydratent un acteur vaincu sur un
socket valide et ne constituent pas, à eux seuls, un hissage joué de bout en bout.
Une capture de variante modulaire et 76 contrôles géométriques ne certifient pas
l'apparence artistique de toutes les anatomies ni une fidélité film image par image.
Aucun build complet, parcours intégral de campagne, benchmark ou déploiement n'est
déclaré par cette passe.

Le guide local de développement et la documentation Next présente dans le dépôt
ont été lus. Les guides externes épinglés `game-feel` et `custom-engines` étaient
inaccessibles via la recherche ; les contrats vérifiés du projet ont guidé le travail.

La destination prévue reste la [PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290),
base `main`, en brouillon avec un conflit d'intégration connu. Cette documentation
ne confirme aucune publication ni fusion ; la tête distante doit être vérifiée
après l'envoi autorisé.

- [Commandes, captures et rapports](../production/hunt-feedback-v278/README.md).
- [Notes détaillées de validation](../production/hunt-feedback-v278/checks/notes-validation.md).
- [Revue du portage](../production/hunt-feedback-v278/checks/review-carry.md).
- [Revue et correction du repère](../production/hunt-feedback-v278/checks/review-trophy-cue.md).
