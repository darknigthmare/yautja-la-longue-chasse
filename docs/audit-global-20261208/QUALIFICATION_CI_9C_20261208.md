# Qualification intermédiaire de la consolidation 9c

Ce document conserve un point de contrôle de la reprise du 8 décembre 2026. Il ne vaut ni fusion dans `main`, ni qualification de la publication suivante.

## Version observée

- PR : [#291](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/291).
- Tête : `9c72129534e7ffa95962d8780eefa73124b8493f`.
- Arbre : `26038af09550ff54ced2bd3db308619ef57392c8`.
- Merge préparé par GitHub : `f60cf5cea4d28787dea0352e8dd517a5a75abf85`, de même arbre.
- Relevé conservé : **8 décembre, 23:46:39 UTC**, 66 contrôles réussis, 12 en échec, six en cours et un ignoré. Les contrôles encore en cours ne sont pas réattribués à ce relevé après leur achèvement.

Le [relevé JSON](RELEVE_CI_9C_20261208.json) conserve les identifiants des jobs, leur conclusion observée et la séparation entre résultats distants et corrections locales. Ses chemins `/tmp/` désignent les intermédiaires de travail ; les identifiants et URL GitHub identifient les exécutions distantes.

## Résultats techniques établis

Les contrôles TypeScript de l’application et du dépôt ont réussi. Des parcours réels ont également réussi pour les Réserves, l’arrivée de Wolf, le RTS à deux onglets, plusieurs systèmes de véhicules et le chargement audio natif V112. Le détail de chaque périmètre reste attaché à son job ; leurs décomptes ne sont pas additionnés comme un total de fonctionnalités du jeu.

Dans l’audit V94 de l’application, la compilation Next, les vérifications HTTP, le Mausolée et plusieurs parcours ont réussi. Le job était encore en cours au moment du relevé. Une compilation GitHub réussie ne constitue pas une compilation Vercel réussie.

## Masques : registre vérifié, production visuelle incomplète

Le [job V24](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48186232046) a réussi ses contrôles de catalogue. Son [artifact](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48186232046/artifacts/16228053924), dont le ZIP porte l’empreinte SHA-256 `b1d22af41ff6e6c39d57c81d407d78dfc429a7266b94a33a92bfd960d0c4a5e2`, distingue 475 entrées, 487 chemins d’images vérifiés, 45 images présentes avec alpha et 442 chemins absents. Aucun fichier présent n’est classé invalide par ce contrôle.

Les 442 éditions documentées ont chacune leurs emplacements de vignette et de rig absents. Pour chacune de ces entrées, les deux champs désignent le même chemin : il ne faut donc pas doubler le nombre de chemins manquants. Les 33 choix historiques et les éditions documentées ne sont donc pas 475 nouveaux modèles visuels livrés. La priorité 1 de l’audit reste la production, le raccordement et l’examen des ressources exactes de chaque variante. Aucune validation artistique humaine n’est ajoutée par ce succès technique.

## Corrections motivées par les échecs

Les recettes ont révélé des références devenues obsolètes : nombre de destinations du clan, portes réellement déclarées dans une salle, sélection des découpes natives ajustées au corps et attributs des composants de rendu actuels. Les corrections conservent les assertions d’identité, de présence, de placement, de propriétaire et de sauvegarde ; elles utilisent les sources de production concernées.

L’inventaire runtime présentait deux problèmes de ressources : lecture simultanée de fichiers entiers et construction d’un immense diagnostic lors de la comparaison de deux buffers différents. Le calcul des empreintes lit désormais par blocs de 256 Kio, avec quatre lectures au maximum. La comparaison reste exacte sur tous les octets et son diagnostic est borné par les tailles et SHA-256. Les 12 contrôles ciblés du correctif réussissent. Les empreintes natives et les reçus historiques restent inchangés.

Le reçu courant du 3 novembre ne décrit plus les sources de cette intégration. Un nouvel inventaire doit être produit par le programme officiel V113 sur une tête précise, reproduit à l’identique, examiné puis admis dans un dossier daté distinct. La génération seule ne vaut pas admission. Les vérifications normales de PR doivent ensuite comparer strictement le résultat au nouveau reçu ; elles ne sont pas supprimées.

## Parcours médical et compilation distante encore à confirmer

Le [job médical 9c](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48186232437) réussit les 21 contrôles ciblés, puis les deux premières étapes du navigateur : campagne réelle et déplacement vers la baie médicale. Il s’arrête avant l’intervention, sur l’approche du poste. La recette suivante emploie l’action native d’approche et conserve les coordonnées, l’état de navigation et le focus en cas d’échec. Le départ du poste et la conservation de tout le dossier après rechargement restent obligatoires ; ce document ne les déclare pas encore réussis.

Vercel a signalé un arrêt par manque de mémoire pendant webpack pour le déploiement `dpl_GWcfNEXGqX7f8decV2wMiaWNExGa`, malgré une limite de quatre tâches de modules simultanées. Aucun pic mémoire mesuré n’est disponible. La tentative suivante réduit le défaut à une tâche et mesure brièvement les limites Node avant la compilation. Un plafond de heap ne doit s’appliquer que s’il réduit effectivement le défaut mesuré ; les limites explicites restent prioritaires. Ce sont des hypothèses à éprouver dans le prochain build distant, pas des gains établis.

Le correctif `bb695e051` réussit 24 contrôles ciblés, le lint strict et la vérification de syntaxe. Un petit worker du Next installé confirme l’héritage de la limite mémoire sans lancer de compilation. Les huit étapes du pipeline sont conservées. Le contrôle ne prétend pas borner les allocations natives ni la somme des mémoires de tous les processus.

Les prothèses restent techniquement situées dans les lieux de soins, mais leur art modulaire demeure `reference-only`. La sanction de l’augmentation volontaire est une défiance locale du clan du jeu ; elle ne constitue pas une interdiction universelle attribuée au canon.
