# Intégrer 29 variantes Yautja modulaires à la base LOT15

## Pourquoi

Les 19 références utilisateur représentent 29 personnages. Leur reprise doit produire des ensembles sélectionnables et des pièces réellement raccordées au rig, à la sauvegarde, au monde natal et aux armes du jeu.

## Modifications

- 29 ensembles complets, 435 segments anatomiques et 402 équipements, soit 837 pièces de personnage, avec 49 armes natives associées dans l’arsenal.
- Sélection dans Personnalisation > Variantes, retrait des équipements, échange de pièces compatibles, comparaison avec le personnage assemblé et la référence originale.
- Sauvegarde des choix et transformations communes aux portraits DOM, au Canvas et aux scènes du monde natal.
- Disponibilité du masque calculée d’après la pièce réellement sélectionnée, y compris dans l’écran principal de personnalisation.
- Correction du pantalon ref09, des dreadlocks ref19, des quatre trophées du chef de clan et des petits bords de cuisse incorrectement rattachés aux mains Elite/Ancient.
- Canons natifs fixés derrière l’épaule côté tir, sans supports historiques superposés. Rendu, visée et origine du projectile partagent la même transformation.
- Intégration de LOT15 et de son cadrage d’inspection : taille originale du grand canon ref10 conservée, Net Gun PHG préservé. Les 43 entrées et 62 images historiques restent identiques ; le catalogue combiné contient 92 entrées et 111 images.
- Générateur officiel et contrôle CI adaptés pour conserver les armes des variantes lors d’une reconstruction.

## Vérification

Les résultats, empreintes et limites des contrôles sont regroupés dans `production/user-variants-20261205/final-delivery-verification.json` et expliqués dans `docs/USER_REFERENCE_VARIANTS_20261205.md`.

- 131 tests fonctionnels réussis sur 13 fichiers ; 19 tests du catalogue et de sa reconstruction réussis.
- TypeScript : aucun diagnostic sur 2 673 fichiers, écran principal et imports inclus ; ESLint réussi sur 20 fichiers.
- Navigateur : 29 variantes chargées, 108 combinaisons de poses et d’orientations sur neuf personnages, neuf scénarios réussis, aucune erreur React ni image manquante.
- Canons équipés : dix cas réussis, vingt captures et quinze captures examinées visuellement ; aucune attache flottante, aucun visage recouvert et aucun canon coupé dans le périmètre examiné.

Ils distinguent tests runtime, vérification TypeScript/ESLint, recette navigateur de l’éditeur et des poses, contrôle des cinq canons équipés, vérification des PNG et reconstruction des corps. Les anciens diagnostics restent identifiés comme historiques.

## Portée artistique

Les sources originales, sources générées, découpes et images natives individuelles sont incluses. Le statut reste `generated-unvalidated` : cette proposition ne certifie pas une fidélité artistique 1:1 globale. Les vues cachées sont reconstruites ; le rig est frontal en 2D et certains petits détails restent groupés avec leur support.

Les armes utilisent les familles et règles de combat existantes. Choisir un ensemble ne débloque pas son armement. La recette navigateur n’est pas une campagne jouée de bout en bout ; aucun déploiement de production n’est revendiqué.

## Cible proposée

- Dépôt : `darknigthmare/yautja-la-longue-chasse` — public.
- Branche source : `feat/user-reference-variants-20261205-final`.
- Branche cible : `feat/customisation-arsenal-lot08`, base LOT15 `45845eb08af6ce519908d1ceaf51d68af15e278c`.
- Ouverture proposée : pull request en brouillon distincte de la PR #257.
- Publication de ce lot public explicitement autorisée par l’utilisateur le 5 décembre 2026, après présentation de la livraison vérifiée et de son périmètre.
