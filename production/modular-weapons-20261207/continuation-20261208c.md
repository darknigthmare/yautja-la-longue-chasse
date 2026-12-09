# Arsenal — reprise des 63 kits et coups articulés synchronisés

## Point repris

Cette livraison reprend le point d’arrêt de « Reprise du chantier d’armes 2 ».
La PR #268 était encore au commit `bf2f02d3065eff26a3b18f3d08935a9fa339530e`,
alors que le checkout précédent conservait trois commits supplémentaires :
`dc36ec900b0ef1ae359c0617e4886a0e20d67950`,
`323d2eb3274b0840d5c93d44b2d01614076ccdd6` et
`5d78e6aca80488fe974664f5ca56e79dcc61de91`.

Leur arbre récupéré est `5f950878856ac6449dc04ad4d2a9482ac224a08c`.
Le [bilan précédent](continuation-20261208b.md) et ses preuves historiques restent
conservés. Les contrôles de cette reprise sont dans
[le nouveau registre](qa/continuation-20261208c/verification.json).

| Contenu conservé | Quantité |
| --- | ---: |
| Kits de vues modulaires | 63 |
| Modèles distincts associés à ces kits | 62 |
| Pièces PNG natives des armes portées | 233 |
| Maîtres, compagnons et pièces de l’export porté | 303 PNG |
| Capture Jaw, dossier véhicule séparé | 1 maître et 4 pièces |

Le catalogue général conserve 220 entrées, dont 218 modèles d’armes et deux
équipements, avec 241 images de catalogue. Ces nombres ne doivent pas être
confondus avec les modèles possédant déjà un kit modulaire.

## Correction visible dans le jeu

Le fouet Wolf et le tentacule Clan Leader possédaient déjà des pièces articulées.
Leur animation interne était toutefois pilotée par deux règles différentes :
la vitesse de déplacement dans `HunterRigPreview`, et une amplitude binaire
avec le temps global dans `HuntCanvas`. Marcher pouvait donc lancer une
oscillation d’attaque dans l’aperçu ; deux coups identiques pouvaient afficher
une phase de chaîne différente selon l’instant de la partie.

Le nouvel échantillonneur `modularWeaponMeleePose` lit l’état de mêlée existant
et les durées données par `currentHuntMeleeAttack`. Il produit une amplitude
lissée pendant la préparation, une frappe, puis un retour progressif au repos.
Les deux rendus emploient la même fonction. La progression d’une action reste
indépendante de l’horloge de scène, de la vitesse de marche et de la fréquence
d’affichage.

L’application du mouvement exige la même famille d’arme et, lorsqu’il est
présent dans le profil, le même identifiant de modèle. Une attaque de lames
ou d’un autre fouet n’anime pas la chaîne portée. L’escalade et l’extraction
gardent l’arme rangée. Sans action, les articulations internes restent dans
la pose de leur maître.

Le mouvement suit un cycle visuel local borné et les limites articulaires
déjà inscrites dans les kits. Les proportions de ce cycle sont un réglage
d’animation du jeu. Ce changement n’ajoute ni simulation de corde, ni
enroulement, ni collision supplémentaire, ni impact par maillon.

## Examiner un coup dans l’arsenal

Les deux kits articulés disposent d’un bouton **Aperçu du coup**. Il ouvre :

- le choix **Coup simple / Coup lourd** ;
- la lecture, la pause et la reprise jusqu’à la fin du coup ;
- un curseur pour examiner une pose dans les deux sens ;
- les étapes **Préparation / Frappe / Retour / Repos**, avec leurs durées ;
- les valeurs du niveau d’amélioration déjà sélectionné.

La prévisualisation crée une requête locale avec les mêmes profils, requêtes
et pas de simulation que le combat. Elle ne dépense aucune ressource de
campagne et n’écrit aucune sauvegarde. Un déplacement du curseur repart du
même état initial ; les lectures ne cumulent donc pas de dérive. Les actions
dépassant la limite d’un pas du moteur sont parcourues en plusieurs pas.

Le cadre inclut l’enveloppe complète des pièces et reste stable pendant
l’action, la pause et le déplacement du curseur. La réduction des animations
et le masquage de l’onglet arrêtent la lecture. Le retour à l’onglet ne la
relance pas automatiquement. Les contrôles historiques d’assemblage,
d’écartement, de pivots, de déploiement et de cycle mécanique sont conservés.

## Contrats d’intégration

| Contrat | Propriétaire et raccord |
| --- | --- |
| Durée, action et progression | `HuntMeleeState` et `currentHuntMeleeAttack` ; aucun nouveau temps enregistré. |
| Courbe visuelle | `systems/modularWeaponMeleePose.ts`, fonction pure et commune. |
| Profil d’inspection | `systems/modularWeaponActionPreview.ts`, profils d’arsenal et moteur de mêlée existants. |
| Rendu de chasse | `HuntCanvas.drawHunterHandWeapon`, avec contrôle famille/modèle et rangement. |
| Aperçu du chasseur | `HunterRigPreview.weaponMeleeState`, facultatif ; un aperçu de marche seul reste neutre. |
| Inspection des pièces | `ModularWeaponInspector`, mêmes PNG et même solveur de matrices. |
| Sauvegarde/reprise | État de mêlée existant ; aucune migration ni deuxième propriétaire. |
| Ressources, contacts et dégâts | Systèmes antérieurs conservés ; les courbes n’en modifient aucune valeur. |

## Vérification et portée

Le [registre de vérification](qa/continuation-20261208c/verification.json) sépare
les tests du moteur, la comparaison des rendus, les interactions navigateur,
le typage et les essais interrompus. Les résultats historiques de la passe B
ne sont pas réétiquetés comme des exécutions nouvelles.

| Contrôle exécuté dans cette reprise | Résultat |
| --- | --- |
| Suite consolidée, 22 fichiers | **240/240 tests réussis**, aucun échec ni cas ignoré ; une exécution finale complète. |
| Comparaison des rendus de pièces | 28 cas d’action et d’orientation, 182 matrices DOM/Canvas. |
| Secours aux pièces manquantes | 44 suppressions testées dans Canvas et deux véritables événements `onError` dans le navigateur. |
| Interactions Chromium 158, React production | Six groupes réussis, quatre coups complets, 67 ressources natives servies. |
| Affichage mobile | Largeur de 390 px, aucun débordement horizontal et pièces entièrement cadrées. |
| ESLint, 11 fichiers | Analyse terminée : zéro erreur, deux avertissements préexistants de variables inutilisées dans un test récupéré. Le seuil strict de zéro avertissement n’est pas franchi. |
| TypeScript | Graphe du module de pose réussi ; diagnostics des deux racines inspecteur/prévisualisation réussis. Les graphes complets chasse/interface n’ont pas terminé localement. |

Le commit distant de récupération est
[`623a1640`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/623a1640b10b20f90adc3b0b4826040b7bffba50),
avec exactement l’arbre récupéré indiqué plus haut. La validation complète du
typage est exécutée séparément dans le workflow GitHub ; aucun build Next complet
n’est annoncé.

### Contrôle distant après publication

Le [run GitHub 48108015960](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48108015960)
porte sur le commit publié `2052b1fc53f1c22f1623e21d5c65b00719bab2e6`.
Il a réussi les deux graphes TypeScript complets, chasse puis interface,
les aperçus du catalogue, les **227 tests de sa sélection CI** et la concordance
du registre de gameplay. Les 240 tests locaux portent sur une sélection plus
large ; les deux nombres restent distincts.

Le job a ensuite échoué à l’export du paquet : un rapport historique renvoie
à `scripts/qa-modular-weapons.mjs`, présent dans le dépôt mais absent du
checkout partiel du workflow. La correction ajoute cette dépendance au
checkout et à ses déclencheurs, sans retirer le contrôle des liens.
L’export embarque désormais le bilan et les reçus de la passe C et les indique
dans son guide de lecture. Les résultats des nouvelles exécutions restent
consultables dans la PR #268 ; les reçus locaux et le premier run ci-dessus
conservent leurs résultats d’origine.

Le contrôle de visibilité du navigateur injecte explicitement `document.hidden`
et l’événement `visibilitychange` dans la fixture : le gestionnaire de production
est réel, mais l’occultation native par le système n’est pas certifiée. La
réduction des animations utilise la préférence native émulée par Chromium.
Le cadre complet reste conservateur ; l’arme apparaît petite sur mobile.

Les premiers essais de navigateur ont été interrompus pendant l’attente d’un
sélecteur de liste déroulante trop strict dans la recette. Le sélecteur a été
corrigé ; la recette finale est passée sans modification de production. Les
causes exactes des arrêts de renderer précédents ne sont pas présentées comme
établies. Une première exécution de la suite Node a également échoué au niveau
d’un processus de fichier ; la relance complète réussie et le premier journal
sont conservés séparément. Les contrôles de graphe TypeScript interrompus
restent identifiés dans le registre, sans diagnostic complet attribué après coup.

La comparaison de rendu utilise les vraies fonctions de peinture de la chasse
et le composant React de production : 28 cas d’action et d’orientation,
182 matrices de pièces comparées, puis 44 suppressions indépendantes de pièce
pour vérifier le retour à un seul maître complet dans Canvas. Les tests de
courbe couvrent les transitions de phases, les combos, l’annulation, la pause,
la restauration d’un état et un temps simulé identique à 30, 60 et 144 Hz.
Ces fréquences sont des entrées de simulation, pas une mesure de FPS.

La recette navigateur dédiée s’exécute avec :

```bash
YAUTJA_WEAPON_CHROMIUM=/chemin/vers/chromium node scripts/qa-modular-weapon-melee.mjs
```

La suite de régression et ses commandes exactes sont enregistrées dans
[tests.json](qa/continuation-20261208c/tests.json). Le workflow
`modular-weapons-gameplay.yml` prend les nouveaux modules et tests en compte.
Il conserve la génération du paquet autonome des PNG natifs.

## État artistique et travaux encore ouverts

Les pixels, les découpes, les repères et les statuts artistiques de tous les
kits sont conservés. Aucun nouveau dessin n’est ajouté dans la passe C.
Les références conservent `generated-unvalidated` et
`not-certified-1-to-1` ; la vérification des matrices ne certifie pas la
fidélité canonique ni les surfaces encore absentes du dessin.

Le canon de poignet Assassin reste composé de trois pièces fixes et le fléau
Warrior de six pièces fixes. Leur découpe actuelle ne suffit pas à définir
des charnières ou une chaîne mécanique sans exposer des surfaces manquantes.
Leurs attaques existantes et leurs identités d’inventaire sont conservées.

La Capture Jaw conserve son [dossier de montage et de gameplay](continuation-20261208/capture-jaw/GAMEPLAY.md).
Le catalogue de mobilité n’offre pas encore de châssis Blade Fighter jouable
ni de fixation frontale calibrée. La mâchoire n’est donc pas déclarée utilisable
sur véhicule dans cette livraison. Les soutiens et la mallette Wolf déjà
travaillés dans #287 demeurent dans ce chantier distinct.

Cette livraison vise la PR #268 en brouillon. Son envoi ne constitue pas une
fusion dans `main`, une mise à jour du site public ni une recette de campagne
complète.
