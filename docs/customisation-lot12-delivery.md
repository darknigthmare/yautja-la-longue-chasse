# LOT12 — Tenues Yautja et raccord des fusils

Date : 2026-12-04. Projet : **Yautja — La Longue Chasse**.

Ce lot poursuit la branche `feat/customisation-arsenal-lot08` et la PR brouillon #257, depuis le commit `51e5bed1471a7146a91556999534c06c7056f65e`.

## Pourquoi le Yautja portait un pull

Les lots précédents avaient introduit six gabarits d’entraînement avec un haut anthracite à manches longues et un pantalon. Cette tenue était une création du processus de production, pas un costume établi par les références Yautja. Les générations suivantes l’avaient conservée comme invariant. Le résolveur de personnalisation donnait ensuite priorité à ces gabarits sur les études équipées : l’écart artistique devenait donc le choix proposé à l’écran.

LOT12 retire les **six études et leurs vingt vues** de la sélection habituelle. La politique `archived-noncanonical-clothing` conserve les PNG, les identifiants, les prompts et les preuves antérieures. Les anciennes lignes d’assets restent identiques ; leur disposition est définie séparément dans le catalogue. Le résolveur exclut les archives avant toute sélection et privilégie les études équipées actives.

Cette correction concerne les études fixes de la personnalisation. Elle ne transforme pas ces illustrations en nouveaux rigs animés.

## Greyback équipé et identités précises

La nouvelle étude **Greyback équipée, vue de face** suit la photographie complète NECA Ultimate Elder : filet, armure asymétrique, canon d’épaule, brassards distincts, accessoires de ceinture et protections de jambes. Aucun ancien gabarit en pull n’a servi de référence de costume.

Elle est disponible pour le profil **« Ancien • Greyback (Predator 2) »**, morphologie `elder`, corpulence **Athlétique** (`balanced`). Les autres corpulences et les références Hunting Grounds ne reçoivent pas cette image par défaut. Le nouveau profil est une identité de référence ; les pièces indépendantes et le rig directionnel Greyback restent à produire.

Les choix explicites de profil film/figurine et de référence PHG sont maintenant exclusifs. Choisir l’un retire l’ancienne identité concurrente, tout en préservant les cosmétiques et les choix d’arsenal. Les sauvegardes existantes restent compatibles. Les dix-neuf profils précédents sont contrôlés nominalement ; Greyback porte le catalogue à vingt profils.

La revue indépendante retient cette étude, avec limites : tête et torse légèrement amplifiés, orientation redressée, petits trophées et gravures réinterprétés, résidus alpha faibles aux marges. La fidélité exacte 1:1 n’est pas certifiée et aucune validation artistique humaine n’est déclarée.

## Résultats de production

| Sujet | Résultat LOT12 | Présentation dans le jeu |
|---|---|---|
| Greyback équipé | Un PNG natif 1024 × 1536 retenu après revue indépendante | Actif, profil et corpulence dédiés, une vue de face |
| Berserker équipé | Un PNG natif 1024 × 1536 conservé comme tentative ; proportions et implantation de lame non conformes à la référence | Archivé sous `archived-reference-mismatch`, exclu de la sélection |
| Scar équipé | Demande bloquée par le service de génération à la sortie, aucun PNG reçu | Aucune entrée d’asset ni nouveau profil livré |
| Valkyrie équipée | Références officielles accessibles tronquées ; absence de vue complète exploitable des jambes et des pieds | Génération différée, aucune entrée fictive |

**Trois demandes distinctes**, deux PNG natifs conservés, dont un seul devient actif ; une demande bloquée. Les deux fichiers représentent **4 388 674 octets**. Aucun nouvel essai après refus, aucune correction logicielle de pixels, aucun recadrage, miroir ou réencodage des fichiers natifs.

Les sources primaires du studio ayant produit Valkyrie et les boutiques officielles consultées sont consignées pour une reprise documentaire. Un concept ne remplace pas automatiquement le modèle final de PHG.

## Couverture actuelle des études de corps

| Mesure | État après LOT12 |
|---|---:|
| PNG conservés | 25 |
| Études conservées | 11 |
| PNG et études actifs | 4 / 4 |
| PNG et études archivés | 21 / 7 |
| Couples morphologie/corpulence avec une étude active | 3 / 17 |
| Profils nommés servis | 2 |
| Références PHG avec une étude dédiée active | 0 |
| Études actives disposant de face, deux profils et dos | 0 |

Les trois anciens équipés gardent leurs associations historiques. La nouvelle image Greyback a une association exclusivement nommée. Les vingt anciennes vues en pull ne comptent plus comme couverture active ; la tentative Berserker LOT12 ajoute la vingt-et-unième image archivée. Le rapport distingue systématiquement la production conservée de ce que l’interface propose réellement.

## Arsenal : terminer le raccord des modèles produits

Le catalogue conserve **38 équipements : 37 modèles d’armes et le lance-filet**, répartis sur **57 PNG natifs**, dont 48 visuels/composants liés et neuf ressources auxiliaires. Les 60 935 732 octets d’images précédents sont inchangés.

L’audit a identifié un défaut réel : les six fusils produits émettaient leurs projectiles depuis l’ancrage de la main. Le canon visible pouvait être décalé de plusieurs dizaines de pixels. Dans le cas reproduit avec le fusil d’Ahab, l’écart horizontal atteignait **25,88 pixels**.

Chaque modèle dispose maintenant d’un point de sortie dans son PNG natif. Le moteur le projette avec les transformations de placement, de main et de visée utilisées par le rendu.

La revue croisée a également reproduit un second défaut : l’ancienne position du canon servait à calculer la visée, puis le tir utilisait la position du canon après rotation. Sur 96 scénarios de changement d’angle et de côté, l’écart transversal atteignait 49,77 pixels. Une résolution bornée de ce couplage est maintenant exécutée pour les six fusils en visée, avant le tir. La même batterie mesure un écart maximal inférieur à 0,001 pixel ; cette mesure établit la cohérence mathématique du tir avec la cible, pas la fidélité artistique de l’arme. Les 144 configurations de sortie native restent contrôlées séparément.

| Modèle | Famille du jeu | Point natif `(x, y)` |
|---|---|---:|
| Fusil d’ingénieur d’Ahab | `energy-rifle` | (480, 60) |
| Fusil de Broken Tusk | `rifle` | (1335, 255) |
| Fusil d’Emissary | `rifle` | (364, 24) |
| Fusil-lance de Feral | `spear-gun` | (561, 115) |
| Fusil de laboratoire de Fugitive | `rifle` | (116, 355) |
| Fusil-lance de Scarface | `spear-gun` | (455, 30) |

Une revue indépendante des six images confirme le côté de sortie et l’absence de confusion avec la poignée. Ces points sont des calibrations de travail. Ahab utilise l’extrémité antérieure visible ; Scarface utilise la pointe du trait chargé visible. Aucune bouche interne cachée ni mécanique de tir triple n’est déduite.

Les identifiants, sélections, modèles par défaut, images, pivots, échelles et valeurs d’équilibrage existants sont conservés. Le canon de poignet Assassin garde son montage d’avant-bras et ses restrictions d’action. Les modèles sans point de sortie valide sont rejetés avant tir par les contrôles de catalogue et de données.

La hache Viking et le marteau nordique restent différés : les sources officielles récupérables cachent encore des portions utiles de leur géométrie. Aucune nouvelle arme n’a été inventée pour augmenter le compteur. Le pistolet Golden Angel n’a pas fait l’objet d’une nouvelle demande.

## Vérification et limites

Les rapports distinguent tests de comportement, contrôle des données natives, revue visuelle interne et validation humaine.

La passe commune finale réussit **219 tests sur 219**, dans **22 suites**, avec 0 échec, 0 test ignoré et 0 annulation, en **42,42 s**. Les **50 fichiers suivis** restent identiques pendant la passe et à sa clôture. Les contrôles TypeScript ciblés des corps et de l’arsenal comptent zéro diagnostic ; les contrôles ESLint ciblés réussissent. Les tests spécialisés recoupent la passe commune et ne s’ajoutent pas à son total. Les résultats de la passe commune sont détaillés dans `production/customisation-lot12/verification.json` et son journal, avec les empreintes des fichiers suivis pendant les tests.

Les contrôles de préservation établissent que les **23 anciennes lignes de corps, 23 PNG de corps, 38 identités d’équipement et 57 PNG d’arsenal** sont conservés. Les seules additions aux anciennes lignes des visuels d’arsenal sont les six coordonnées de sortie. Les preuves historiques des lots précédents restent intactes.

Le lanceur Chromium présent pointe vers un binaire absent ; aucun parcours interactif local n’est déclaré validé. Le build global de production n’a pas été requalifié. Les résultats GitHub doivent être lus sur le commit publié, séparément des résultats locaux.

La PR demeure en brouillon. Toutes les images restent `generated-unvalidated` et `not-certified-1-to-1`, avec `humanArtValidated: false`.

## Preuves et fichiers

- [Rapport commun](../production/customisation-lot12/verification.json)
- [Bilan de génération](../production/customisation-lot12/generation-summary.json)
- [Prompts et résultats Greyback/Scar](../production/customisation-lot12/body-generation-greyback-scar.json)
- [Tentative Berserker](../production/customisation-lot12/body-generation-berserker.json)
- [Revue indépendante Greyback/Scar](../production/customisation-lot12/greyback-scar-cross-review.json)
- [Décision d’archivage Berserker](../production/customisation-lot12/berserker-cross-review.json)
- [Sources manquantes Valkyrie](../production/customisation-lot12/body-valkyrie-source-deferral.json)
- [Couverture réellement résolue](../production/customisation-lot12/body-runtime-coverage.json)
- [Intégration et tests des corps](../production/customisation-lot12/body-runtime-verification.json)
- [Revue indépendante du résolveur](../production/customisation-lot12/body-runtime-cross-review.json)
- [Audit des six fusils et des 38 équipements](../production/produced-arsenal/lot12-integration-audit.json)
- [Revue indépendante des six points natifs](../production/customisation-lot12/arsenal-muzzle-art-review.json)
- [Revue indépendante du rendu et de la visée](../production/customisation-lot12/arsenal-runtime-cross-review.json)
- [Tests spécialisés de l’arsenal](../production/produced-arsenal/lot12-pipeline-verification.json)
- [Recherche des armes différées](../production/produced-arsenal/lot12-source-review.json)
- [Préservation des 80 PNG historiques](../production/customisation-lot12/preservation-audit.json)
