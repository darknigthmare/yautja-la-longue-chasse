# Reconstruction clinique des jambes — 11 décembre 2026

## Comportement livré

Le dossier clinique du joueur pilote maintenant aussi ses deux jambes dans les trois compositeurs de production : `HunterRigPreview`, `traversalAvatarLayersV246` et le rendu modulaire de `HuntCanvas`. L'apparence équipée ne remplace jamais ce dossier.

| État enregistré | Présentation |
| --- | --- |
| Jambe saine ou seulement déficiente | Anatomie naturelle conservée. |
| Jambe absente, sans reconstruction | Cuisse, tibia, pied et équipement fixé à ces os omis. Les pièces possédées restent dans l'équipement du joueur. |
| Reconstruction `clan-leg` fonctionnelle | Trois segments mécaniques remplacent la peau et le filet du côté concerné. Les protections équipées restent présentes et utilisent la silhouette mécanique pour leur masque. |
| Reconstruction abîmée | Les mêmes segments restent présents avec un assombrissement et une désaturation. Le panneau indique une prothèse à réparer. La réparation gratuite retire cet effet. |

La jambe gauche est raccordée à `legFrontUpper`, `legFrontLower` et `footFront`, la droite aux trois os arrière correspondants. Retourner le personnage reflète le même corps ; cela ne transfère pas une blessure au côté opposé. Le raccord des segments suit les articulations proximale et distale du corps receveur.

Le chargeur Canvas demande les trois sources réellement nécessaires à la reconstruction. Une source manquante reste une erreur de chargement explicite. Ni la peau supprimée, ni un corps complet de secours ne peuvent remplacer silencieusement le membre clinique. Les protections arrière et avant sont également retirées lorsque la jambe correspondante manque.

## Propriété et persistance

Cette modification ne crée aucun champ de sauvegarde. Les tableaux de présentation `legs` et `missingLegs` sont dérivés à nouveau du dossier `prostheticsV1`, inspecté pour le propriétaire de la campagne. Un dossier étranger, invalide ou d'une version future ne fournit aucune reconstruction visuelle. Un personnage voisin sans ce dossier garde son anatomie.

La condition naturelle reste `missing` après une pose. Le changement de tenue, la pause, le rendu et la relecture d'une sauvegarde ne font pas repousser le membre. Le prix, les conséquences sociales, les commandes d'intervention et les protections du writer restent ceux du système clinique existant. Une écriture refusée conserve l'ancien dossier durable, ses marques et la présentation confirmée.

## Sources graphiques et limite des yeux

Les six PNG de jambes existants de `ref12-crowned-cyber-hunter` sont réutilisés sous leur identité et leur placement d'origine : `thigh-back`, `shin-back`, `foot-back`, `thigh-front`, `shin-front`, `foot-front`. Ils constituent une adaptation originale de reconstruction du clan. Leur statut reste **`generated-unvalidated`**. Ce raccord fonctionnel ne vaut ni validation artistique humaine, ni reproduction Bionic/Jotun à l'échelle 1:1.

Aucun capteur oculaire clinique dédié n'a été identifié dans les sources examinées. Les atteintes, soins et implants oculaires restent enregistrés par le système existant, mais le visage ne change pas encore. Le diagnostic d'un œil affiche maintenant cette limite avant les offres et le consentement volontaire. Un effet lumineux de biomask n'est pas présenté comme un implant oculaire.

## Qualification et limites explicites

La suite `tests/player-prosthetics-legs-v1.test.mjs` exerce les vraies transactions et le writer de campagne, les composants DOM, la préparation des calques de traversée et les points d'entrée du chargeur et du dessin Canvas. Elle couvre les deux côtés, les six gabarits natifs, trois variantes retargetées dont `observations-upgraded` pour les articulations et l’absence anatomique, les poses de locomotion et de monte, les deux orientations, la réutilisation d'une image figée, les dommages, le refus d'écriture et la relecture après réparation. La suite existante `player-prosthetics-visual-v1.test.mjs` couvre les régressions des bras.

```sh
node --test tests/player-prosthetics-visual-v1.test.mjs tests/player-prosthetics-legs-v1.test.mjs
node scripts/qa-player-prosthetics-legs-v1.mjs
```

La recette navigateur utilise le vrai panneau clinique, le vrai writer et les trois rendus. La blessure initiale et la présence au poste de soins sont des préconditions déclarées de la fixture. Elle vérifie aussi le blocage des commandes, le refus d'écriture, la pose gratuite, la réparation, la relecture et l'avertissement oculaire. Elle exige Chromium et les assets du dépôt ; elle produit un reçu JSON et des captures seulement après exécution réelle.

**Cette livraison n'ajoute pas un déclencheur natif d'amputation de jambe en combat.** Le détecteur anatomique de l'affrontement natif déjà qualifié demeure limité aux bras. Les tests de jambes créent un traumatisme déclaré via l'API clinique ; ils ne prouvent pas qu'une attaque de jeu réellement jouée a arraché une jambe. La pose volontaire existante reste un parcours utilisable pour obtenir une reconstruction de jambe dans l'atelier du clan. La pose montée de la recette est une inspection des contacts, pas une preuve d'une nouvelle activité de transport jouée.

Qualification préparatoire sur la base `821a91f9801583955348a1dfeef1d238adf35dc6` avec les sources cliniques appliquées en overlay : **9 tests de jambes et 13 tests de régression des bras réussis**. Le bundle de la recette navigateur compile. L'exécution locale a été bloquée avant la première page : `/usr/bin/chromium` existe comme lanceur, mais son exécutable cible est absent ; aucun binaire alternatif n'a été trouvé dans le runtime ou les caches existants. Aucune nouvelle capture navigateur ni validation visuelle humaine n'est revendiquée par ce résultat préparatoire. La qualification de la tête consolidée doit être enregistrée séparément après les fusions.

## Intégration du 11 décembre 2026

Le raccord a été réappliqué à trois voies sur l’arbre consolidé après la fusion324, pendant l’intégration323. Il conserve les quatre fixations d’armes, les gestes de capture, Crossbolt, la projection faciale et le cycle physique du biomask. Sur cet arbre de travail, les **69 tests séquentiels réussissent** : 9 jambes, 13 bras, 11 Crossbolt, 23 vue subjective native et 13 biomask au sol. Les douze images mécaniques de bras et de jambes sont les blobs exacts du dépôt. Ce résultat porte sur l’arbre de travail vérifié ; il ne remplace pas le reçu CI attaché au futur commit publié.

La vue subjective actuelle possède ses propres images de bras et ne représente pas encore un bras clinique absent ou reconstruit. Dans ce cas, le choix reste sur la vue classique avec une explication visible. Une atteinte ou une reconstruction de jambe seule ne restreint pas ce choix. Le dossier, l’équipement et les capacités ne sont pas modifiés par cette protection de présentation.

La recette navigateur compile aussi sur cet arbre consolidé. Son lancement local reste bloqué avant la première page par l’absence du binaire Chromium cible : **aucune observation navigateur et aucune capture** ne sont donc attribuées à cette exécution.

Le job `medical-legs` du workflow `player-prosthetics-v1.yml` complète les contrôles historiques sans en changer les assertions. Il exige les neuf tests, dix-neuf observations de la fixture navigateur et quatre captures réellement produites. Le reçu associe le SHA demandé, les empreintes des sources, celles des six PNG de jambes et les fichiers observés. Le navigateur provient de la version Playwright verrouillée par le dépôt ; un résultat incomplet reste un échec. La recette inspecte six gabarits natifs ; Upgraded est couvert ici par les tests de projection et d’absence, sans revendication d’une inspection navigateur de cette variante.
