# V16 — preuves du lot intégré

La qualification locale du lot V16 est réussie sur les sources identifiées dans [validation.json](validation.json). Les preuves historiques V12 à V15 restent inchangées. Ce dossier complète les preuves de navigation et de réparation des fixtures avec les contrôles du lot final.

## Résultats

| Contrôle exécuté | Résultat | Pièce |
|---|---:|---|
| Ensemble intégré de 28 fichiers de tests | 376/376, aucun échec ni test ignoré | [Journal Node](integrated-node.log) |
| ESLint strict sur les 14 fichiers ciblés | Code de sortie 0, aucune alerte | [Journal ESLint](eslint-14.log) |
| Observateur de transport terminal natif | 2/2 : succès et repli, 471 images par cas | [Instrumentation](native-instrumentation.log) |
| Navigation et art dans le vrai Canvas | 4/4 groupes, huit captures | [Rapport V16](browser-v16/result.json) |
| Régression de clôture de campagne avec le script V15 inchangé | 4/4 groupes, trois scénarios et dix captures | [Rapport campagne](campaign-regression/result.json) |
| Revue des images natives | Huit captures examinées, aucun défaut bloquant observé | [Revue visuelle](visual-review.md) |

Les 12 nouveaux tests de navigation, 75 tests voisins et huit tests d’art sont compris dans l’ensemble intégré ; leurs totaux ne doivent pas être additionnés aux 376. Les commandes exactes, leurs codes de sortie, leurs dates UTC et les 83 empreintes de sources vérifiées avant/après les derniers contrôles sont dans [commands.json](commands.json).

## Ce que montre le navigateur V16

Le captif est libéré par la commande réelle. Depuis des positions initiales contrôlées, le captif et un équipier descendent de la première passerelle, traversent le plancher inférieur puis remontent une autre échelle. Le captif conserve son identité et les dégâts des avaries restent actifs. La capture de navigation ne simule pas un téléportage entre les deux supports.

Le maintien natif arme le réacteur, puis le désarme après 5,5 secondes de simulation. Une blessure provoquée par le vrai helper de dégâts met le même captif au sol. La commande de portage attache son corps au chasseur ; il est dessiné au premier plan. La fermeture maintenue du sas embarque le passager et pilote le panneau de porte jusqu’à l’état scellé.

Les quatorze textures du catalogue ont toutes été dessinées dans le Canvas réel **avant** la galerie isolée. Le rapport sépare `nativeArtDrawsBeforeGallery` des compteurs globaux. Aucun message d’erreur JavaScript/console, échec de requête ou asset manquant n’a été observé. Les 36 empreintes du rapport V16 correspondent aux fichiers conservés.

Les huit captures sont disponibles dans [browser-v16](browser-v16/). Les octets de ces captures et du rapport ont été copiés sans modification ; [copy-receipts.json](browser-v16/copy-receipts.json) conserve leurs empreintes.

## Ce que couvre la régression de campagne

Le script V15 inchangé vérifie l’embarquement natif et la poussée, puis le règlement conjoint du trajet, des marques, du journal, des compagnons et du checkpoint. Deux écritures refusées préservent les octets antérieurs. Une écriture faite mais dont la confirmation échoue est réconciliée par son reçu exact, sans second paiement. Un résultat répété et un rechargement ne règlent pas l’abordage deux fois.

Deux pages de même origine chargent des propriétaires indépendants. La seconde valide le reçu natif et avance la route ; les nouvelles tentatives de la première sont refusées sans écraser cette progression. Un autre scénario utilise le projectile terminal réel, après consommation du Second souffle, et conserve les pertes de passagers au rechargement.

Ce contrôle exerce deux propriétaires ordonnés et un Canvas joué. Il ne prouve pas une opération atomique simultanée entre deux campagnes entières. Le fixture réutilise les vrais systèmes de campagne et reflète l’adaptateur pertinent de GameClient ; les closures exactes de GameClient sont couvertes séparément par les tests de propriétaire. Le [complément de sources V16](campaign-regression/v16-source-supplement.json) identifie les nouvelles dépendances absentes de la liste de 28 sources historique du script V15.

## Diagnostics conservés

Le [dossier diagnostics](diagnostics/README.md) conserve les deux tentatives V16 antérieures et le premier test d’art interrompu par une porte réutilisée absente du checkout local. La première tentative navigateur plaçait le joueur au-delà d’une limite de mission encore active. La deuxième expirait sur un délai mural de 45 secondes ; sa collecte après relâchement ne permettait pas de connaître la progression du maintien. La troisième conserve la durée native, porte seulement le délai QA à 120 secondes et observe le compteur avant relâchement.

Les [réparations de fixtures](fixture-repairs/README.md) documentent aussi les tentatives canopée non qualifiées. Le succès de son mode Node d’instrumentation n’est pas transformé en succès navigateur.

## Portée et limites

- Rendu logiciel déclaré, Chromium 158, viewport 1440 × 1100, captures pleine page : aucune mesure de performance GPU ni qualification mobile/manette.
- Positions et objectifs préparés, ennemis désactivés pour la navigation visuelle, avaries actives ; il ne s’agit pas d’une campagne entière jouée depuis son début.
- Blessure par appel au helper natif et positions proches du sas préparées pour le rendu. Le [sous-lot navigation](navigation/README.md) couvre distinctement le retour physique complet jusqu’au sas et la reprise d’une archive sur échelle pendant 420 images.
- Les images fixes ne certifient pas un cycle d’animation complet. La revue conserve notamment le libellé partiellement rogné de la vignette de portage dans la galerie ; le sprite entier et la capture native de portage restent lisibles.
- Les douze PNG sont des créations originales documentées, avec deux portes existantes réutilisées. Leur statut reste `pending-human-review` ; aucune fidélité canonique 1:1 n’est certifiée.

Le [rapport du lot](../../../docs/ship-boarding-v16-validation-20261208.md) et le [dossier art](../art-v16/README.md) donnent les choix d’intégration et les éléments encore partiels. La CI complète du commit publié reste une qualification distincte, consultable dans la PR #270 ; ce lot ne fusionne ni ne déploie le jeu.
