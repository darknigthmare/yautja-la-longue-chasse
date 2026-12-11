# FPS — canon, acquisition et arsenal natif

Suite de `fac494d65f2b5cd768976e071ce7d97ee8b5251e`, sur `main@47e43fe3`, dans la PR323. Les bilans et recettes des deux livraisons précédentes restent inchangés.

## Comportement livré

Le canon, les trois points et le HUD consomment une seule pose calculée à partir du vrai point de tir. Recherche et acquisition ne détournent pas le tir manuel ; le triangle fermé apparaît uniquement lorsque la progression native atteint 1. Le laser retiré n'impose pas un retour artificiel à l'horizon. La visée hors cadre n'est pas recadrée vers une autre cible. Le port du canon et les pièces de son kit conservent le même pivot source.

Les deux hôtes utilisent leurs vraies commandes et ressources. Le nouveau sélecteur tient l'arme ou l'un des deux accessoires réellement équipés. Les stocks, actions acceptées et états repliés/déployés proviennent des systèmes existants. Un équipement tenu ne charge pas secrètement le plasma. La réserve du HUD permet d'empiler les alertes et le rituel sans recouvrir l'acquisition.

## Inventaires et images

- 20 familles d'armes jouables, six familles d'accessoires, 235 modèles produits, 63 kits.
- 500 sources présentes et vérifiées par empreinte, octets, dimensions et identité Git : [ledger](asset-materialization.json), [audit fermé](coverage.json), [provenance](resolver-README.md).
- 21 axes apparents inspectés : 20 des 42 modèles de canon produits, plus le canon historique. Les 22 autres sources restent non calibrées : vues arrière ambiguës, plusieurs sorties ou flash peint. [Mesures et grilles](caster-calibration-audit/README.md).
- Les portraits et cadrages sont des projections d'illustrations natives. Les ports de présentation et les coordonnées image approximatives ne sont ni des cotes physiques ni une certification de fidélité cinéma 1:1.

Les 235 identités de modèles partagent les mécaniques des familles existantes. La mine laser préparée ne possède toujours pas l'art natif requis et reste explicitement refusée. Les deux outils Wolf s'affichent dans les Îles mais leur chimie y reste indisponible, avec refus sans dépense. Les neuf assets produits sans entrée et les rôles effet/fourreau/composant sont décrits dans la [note fonctionnelle](../../docs/gameplay/fps-lock-arsenal-20261210.md).

## Vérification de source

| Vérification | Résultat et preuve |
| --- | --- |
| Régressions ciblées | 334/334, 30 fichiers, 0 échec/skip et aucun changement d'entrée : [résultat](regressions-result.json), [log](regressions-final.log), [commande](regressions-command.txt) |
| Compilation vinext | Code 0, sources stables : [résultat](source-build-result.json) |
| Génération des types | Code 0 : [résultat](typegen-result.json) |
| TypeScript | Code 0, sources stables : [résultat](typecheck-result.json) |
| ESLint source/tests/scripts | Code 0 : [résultat](lint-result.json) |

Le prébuild DLC/audio/biomes est volontairement omis dans ce checkout partiel ; ce résultat est un build de source, pas une release complète. Le lock des dépendances reste `402954cd546ed76dfb48ef1e7c41685ff882ff943cb58db45cb09a74b1dc2a87`. Les cinq attentes historiques en échec ne sont ni corrigées artificiellement ni ignorées par des skips ; leurs reproductions à la base restent dans les preuves précédentes.

Les artefacts suffixés `before-sword-final`, les dossiers `*-calibration-*` et les diagnostics sont des étapes exploratoires conservées. Ils ne sont pas la qualification finale. Le diagnostic de pixels 02 vérifie un rendu témoin identique à 0 différence après fixation du backend Canvas2D ; les anciens deltas GPU/CPU sont écartés. Les pixels d'objet ne prouvent pas à eux seuls une bonne prise ou un maniement : la revue visuelle reste distincte.

## Recettes navigateur et aperçus

Les sept rapports finaux sont réussis, avec zéro erreur JavaScript/HTTP/asset et aucune dérive de source. Le [bilan consolidé](final-checks.json) vérifie encore leurs empreintes contre les fichiers courants.

| Recette | Compte et portée |
| --- | --- |
| [Native mobile](native-mobile-final/browser-report.json), [fixe](native-fixed-final/browser-report.json), [portrait fixe](native-portrait-final/browser-report.json) | 18 contrôles techniques réellement joués : trois contextes de six contrôles |
| [Îles](isles-final/browser-report.json) | 5 contrôles UI sur le vrai composant et WebGL2 |
| [Canons mesurés](gallery-measured-final/browser-report.json) | 12 présentations statiques, bureau/portrait et visée centrale/décalée |
| [Familles](gallery-families-final/browser-report.json) | 27 entrées : 26 objets visibles et la mine explicitement sans source |
| [Modèles](gallery-models-final/browser-report.json) | 235 identités sur 248 présentations d'états ; aucun objet résolu invisible |

Ces lots produisent 86 PNG bruts finaux et trois planches dérivées. Le rendu témoin identique a zéro différence dans toutes les présentations ; la référence masquée ne retire que les images de l'objet. TypeScript a également été relancé après le gel des six fichiers QA : [résultat](typecheck-final-fixtures-result.json), [lint final de ces fichiers](lint-final-fixtures-result.json). Aucune victoire ni progression de campagne n'est revendiquée.

Aperçus : [acquisition réelle](native-mobile-final/native-acquisition-1-acquiring-canvas.png), [verrouillage réel](native-mobile-final/native-acquisition-2-locked-canvas.png), [poste en portrait](native-portrait-final/native-acquisition-2-locked-canvas.png), [armes 1](previews/gallery-families-final/families-weapons-1.png), [armes 2](previews/gallery-families-final/families-weapons-2.png), [accessoires](previews/gallery-families-final/families-gear.png). Les [références des planches](previews/gallery-families-final/contact-sheets.json) identifient les PNG bruts et leurs empreintes.

Le parcours Native est une rencontre technique authored validée avant montage du vrai HuntCanvas : source ennemie existante, placement/patrouille stationnaire déclarés, sol et objectifs éloignés. Il ne contient aucun setter de santé, cible, horloge, verrou ou résultat. Le sampler lit les vrais états et capture synchroniquement le canvas pendant recherche, acquisition puis verrouillage. Les Îles utilisent leur vrai composant et leurs commandes ; un verrou positif n'est pas inventé sur une scène vide.

La galerie est un banc de rendu séparé de toute campagne et de toute possession. Un état visuel demandé `default` ne signifie pas l'état mécanique au repos : le fouet a, par exemple, une vue `default` étendue et une vraie vue `coiled` demandée au repos par les hôtes. Les planches sont des assemblages QA référencés aux PNG bruts, sans nouvelle illustration. Les sources filmiques distantes n'ont pas pu être inspectées dans cette passe ; aucune comparaison 1:1 nouvelle n'est annoncée.
