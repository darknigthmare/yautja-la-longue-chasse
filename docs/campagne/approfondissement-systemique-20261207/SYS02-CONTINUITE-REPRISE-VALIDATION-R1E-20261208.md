# SYS-02 R1E — Continuité des coques et validation du secours tactique

**8 décembre 2026 — complément de la PR #278, conservée en brouillon.**

Ce lot réunit les corrections de continuité et d’interface avec la reprise du retour guidé déjà publiée dans `da0aa57b` et documentée dans `10219e71`. Les changements distants ont été intégrés avant la dernière validation. Le [bilan précédent](SYS02-RETOUR-SECOURS-REPRISE-R1E-20261208.md) reste une preuve datée ; le présent bilan décrit le code réuni et le parcours Chromium désormais exécuté.

Le secours reste un **prototype tactique original** : même cotre, même reçu de mobilisation, même propriétaire de sauvegarde. L’ouverture du sas n’emporte encore ni joueur, ni compagnon, ni cargaison. Les formes vectorielles sont une interface provisoire, sans certification de sprite canonique.

## 1. Corrections de continuité

### Réparer après un SOS conserve une sauvegarde valide

Le contrôle de chargement exigeait que la coque reste sous le seuil critique après l’émission du signal. Une réparation payée pouvait donc rendre la campagne illisible. Le signal est désormais reconnu comme un événement historique lorsque le journal des kits prouve une réparation après une intégrité critique, sur **le même voyage et la même instance de coque**.

Le scénario vérifié passe de **10 à 35 puis 60 points de coque**, avec export/import après chaque installation. Les deux kits sont consommés ; le signal et le solde issu de leurs achats restent conservés. Retirer le reçu de réparation, changer le voyage, changer la coque ou retirer le signal du journal fait échouer la validation. Le changement de seuil n’accorde aucune réparation supplémentaire.

Sources : [validation V159](../../../app/game/systems/spaceRoutesV159.ts), [régression des kits](../../../tests/space-hull-supply-r1d.test.mjs).

### Une ancienne balise ne crée pas un faux rendez-vous

Si le vaisseau personnel a repris sa route depuis l’émission du SOS, réserver un nouveau cotre vers cette ancienne position est refusé **avant tout débit**. Un ancien reçu de sortie reste lisible et son cotre peut revenir ; les nouvelles étapes d’établissement de contact avec une coque qui n’est plus là sont refusées. La fermeture, la séparation et le retour restent accessibles.

Ce contrôle conserve l’ancien signal. Déplacer ou remplacer volontairement une balise par un nouveau rendez-vous reste un raccord à produire.

Sources : [actions V159](../../../app/game/systems/spaceRoutesV159.ts), [tests de sortie](../../../tests/space-rescue-sortie-r1eb.test.mjs).

### Un trajet et une nouvelle escale ne peuvent pas occuper la même coque

Un trajet V159 actif refuse une nouvelle approche du Clan Ship. La frontière d’écriture de campagne refuse également la combinaison inverse : démarrer une route depuis une escale encore occupée. Le contrôle porte sur les propriétaires existants `spaceRoutesV159` et `clanShipDocking` ; il ne crée pas un nouveau registre de localisation.

Les anciennes sauvegardes contradictoires restent importables. Elles présentent une reprise explicite : annuler une approche, ou clore la présence à bord puis confirmer le désamarrage. **Chaque sortie emploie le réducteur d’amarrage existant et se sauvegarde séparément.** Le trajet, le SOS et le journal complet du cotre doivent rester identiques pendant cette reprise. Effacer l’un des deux états, sauter une étape ou déplacer simultanément le cotre est refusé.

Le panneau de reprise masque les services du clan et conserve l’écran jusqu’à la fin des étapes nécessaires. Ce traitement clôt une ancienne escale incohérente ; il ne simule pas une évacuation du joueur.

Sources : [garde de continuité](../../../app/game/systems/spaceRescueContinuityR1E.ts), [écriture de campagne](../../../app/game/save.ts), [raccord GameClient](../../../app/game/GameClient.tsx), [panneau Clan Ship](../../../app/game/ClanShipHub.tsx), [10 tests de continuité](../../../tests/space-rescue-continuity-r1e.test.mjs).

## 2. Un seul planificateur de retour

Le mécanisme distant est conservé : `nextRescueSafeReturnR1E` choisit la prochaine manœuvre, et **une commande persistée `safe-return-step` exécute une seule étape réelle**. Il n’existe pas deux algorithmes concurrents derrière les consoles.

Les limites ordinaires restent de 80 actions de pilotage, 32 opérations du sas et 96 ordres de sortie. Une réserve bornée de 32 ordres permet de fermer les trappes, dépressuriser, libérer les pinces, s’écarter, freiner et effectuer le retour. Le journal complet reste limité à 128 ordres. Les commandes libres sont verrouillées une fois le retour engagé ; les dégâts et le carburant restent ceux du même appareil.

Le verrou de contact hostile intégré depuis la branche distante est conservé : un rapport en attente empêche une nouvelle réservation ou un déploiement, même si un incident masque le contact. Un ancien cotre déjà sorti peut accomplir son retour sans déplacer le chasseur ni effacer le rapport.

Sources : [planificateur central](../../../app/game/systems/spaceRescueSafeReturnR1E.ts), [journal de sortie](../../../app/game/systems/spaceRescueSortieR1EB.ts), [contacts](../../../app/game/systems/spaceTravelBoardingV1.ts), [tests historiques de reprise](../../../tests/space-rescue-safe-return-r1e.test.mjs), [tests de contact](../../../tests/space-rescue-contact-lock-r1e.test.mjs), [tests complémentaires des budgets](../../../tests/space-rescue-return-budget-r1e.test.mjs).

## 3. Interface observée dans Chromium

Le cotre se rapproche visuellement du collier de la coque : la séparation mesurée passe de **240,8 à 120,4 puis 0 pixel**. Les deux pinces sont ancrées dans un repère commun. L’axe cible et l’état du joint restent cachés avant l’analyse.

Le clavier agit seulement sur la console qui possède le focus. Les répétitions et les dépassements de limites n’ajoutent aucun ordre ; Espace sur un bouton enfant émet une seule commande. Les gradients SVG ont des identifiants propres à chaque instance. À une largeur de **320 pixels**, le panneau de route complet ne déborde pas horizontalement ; les boutons de secours mesurés dans ce rendu ont une hauteur minimale de **66,8 pixels**.

Le [script de parcours](../../../scripts/qa-space-rescue-browser-r1e.mjs) monte le vrai `SpaceRoutesPanelV159`, ses consoles et les réducteurs de production dans un [harness isolé](../../../tests/browser/space-rescue-r1e/fixture.tsx). Les campagnes de test utilisent les recrutements, les affectations et l’acquisition existants, puis les vrais export/import. Les résultats de missions préparatoires sont des entrées contrôlées de test ; ils ne constituent pas une chasse jouée dans le navigateur.

**Portée exacte :** le refus d’écriture est injecté dans le harness ; ce parcours n’est pas une exécution complète de `GameClient`. Les tests de continuité appellent séparément le véritable `writeSaveWithStatus`. La vue mobile vérifie la disposition, pas un appareil tactile physique. Manette, lecteur d’écran, navigation intégrale de campagne et validation artistique restent à effectuer.

## 4. Résultats et reproduction

| Contrôle exécuté sur le code réuni | Résultat local |
| --- | --- |
| Suites de régression et SYS-02, 20 fichiers | **204 tests réussis**, zéro échec, zéro test ignoré ; 116,6 s |
| Génération des types Next | Réussie |
| TypeScript sur le projet complet | Réussi, zéro diagnostic |
| ESLint, 28 fichiers | Réussi, zéro erreur et zéro avertissement |
| Chromium, composants et réducteurs de production | **8 groupes réussis**, zéro erreur de page |
| Empreintes des sources utilisées par Chromium | Les 20 empreintes correspondent au code final |

Une première compilation parallèle a été interrompue par l’environnement avec le code 137. Le contrôle TypeScript complet a ensuite été rejoué seul et a terminé avec le code 0. La note Babel sur la taille de GameClient est informative ; ESLint reste sans avertissement.

Les [résultats, commandes et empreintes](preuves-r1e-20261208/validation.json), le [journal des 204 tests](preuves-r1e-20261208/tests.txt) et le [rapport navigateur](preuves-r1e-20261208/report.json) sont conservés avec les captures : [avant analyse](preuves-r1e-20261208/01-sas-avant-scan.png), [sas ouvert](preuves-r1e-20261208/02-sas-ouvert.png), [retour sans extraction](preuves-r1e-20261208/03-retour-sans-extraction.png), [vue de 320 pixels](preuves-r1e-20261208/04-mobile-320px.png). Le champ `commit` du rapport navigateur désigne sa base Git `10219e71`, avec un worktree modifié explicitement déclaré. Les empreintes SHA-256 identifient les sources réellement exécutées, sans présenter cette base comme le commit qui contenait déjà les modifications.

La CI [SYS-02](../../../.github/workflows/sys02-route-return.yml) conserve les tests distants, ajoute les tests de continuité et les régressions d’amarrage/sauvegarde, puis génère les types Next et vérifie TypeScript et ESLint. Elle installe Chromium avec la version verrouillée de Playwright et archive le rapport et les captures pendant 14 jours, y compris si un contrôle navigateur échoue. Les imports JSON nécessaires sont inclus dans le checkout partiel.

Commandes de compilation et de parcours, depuis la racine du dépôt :

```bash
node node_modules/next/dist/bin/next typegen
node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/playwright-core/cli.js install --with-deps chromium
node scripts/qa-space-rescue-browser-r1e.mjs
```

Pour un Chromium déjà disponible, le script accepte `CHROMIUM_EXECUTABLE`. La recette locale a utilisé Chromium **158.0.8127.0** avec Node **24.22.3**, depuis un binaire temporaire `@sparticuz/chromium@158.0.1`. La CI utilise Node **22**. Aucun paquet ni lockfile du projet n’a été modifié pour ce binaire. Les suites exactes de tests et les fichiers lint sont ceux du workflow et sont repris dans le manifeste de preuves.

Les résultats locaux ne sont pas un résultat GitHub Actions et ne prouvent ni fusion, ni déploiement. Le contrôle distant doit être lu sur le SHA publié.

## 5. Raccord nécessaire avant une vraie évacuation

L’audit de D2/E a identifié un obstacle de modèle : l’amarrage actuel associe la présence du joueur **et** sa coque personnelle. Le réutiliser directement pour un joueur ramené par le cotre ferait aussi apparaître son vaisseau abandonné au Clan Ship. La position dans l’intérieur personnel est encore un état local de scène, sans checkpoint de traversée persistant.

| Étape suivante | Contrat à assurer dans les propriétaires existants |
| --- | --- |
| Gagner son sas à pied | Conserver la position du même joueur dans le même intérieur, y compris après fermeture du jeu |
| Passer entre les deux appareils | Vérifier le rendez-vous courant, le sas ouvert, l’alignement et les pinces avant toute traversée |
| Occuper le cotre | Une seule présence du joueur ; aucun transfert implicite de sa coque ou de ses biens |
| Rappeler le cotre | Vérifier que le passage est libre avant la fermeture du sas et étendre le plan de retour à cette condition |
| Rentrer au clan | Distinguer une arrivée par transport tiers de l’amarrage de la coque personnelle |
| Affecter les trois secouristes | Rendre leur indisponibilité visible dans leurs postes habituels pendant la mission, sans doubles PNJ |

La première verticale cohérente devra couvrir **le joueur seul**, de son intérieur au cotre puis à une réception au clan, tandis que sa coque demeure sur sa route. Le transfert des blessés, compagnons et caisses demandera ensuite leurs propres instances et capacités vérifiées. `playerAnchorage` désigne un autre système de projet de quai ; il ne constitue pas un raccourci de localisation du joueur.

Restent également ouverts : vraie navigation orbitale et position du Clan Ship, stock partagé de carburant, horloge de campagne et rites, pression/oxygène issus de pièces physiques, épaves visitables, remorquage, intégration des branches parallèles #269/#270, art et animations évalués. Le cotre conserve une capacité de remorquage de **zéro**.

**Statut du lot : corrections du prototype et preuves locales ; SYS-02 global toujours partiel.**
