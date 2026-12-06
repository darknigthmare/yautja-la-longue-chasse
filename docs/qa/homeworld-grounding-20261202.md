# Homeworld — Raccords au sol et perspective du 2 décembre 2026

La correction part de main `a33d891e63d66c5b61fa9f9d85beb7fd7d695235`. Les PR #231, #234, #235, #236 et #237 ont été examinées pour leurs changements Homeworld. Les branches homeworld-dressing-v113 et homeworld-props-v113 sont déjà des ancêtres de cette base.

Le compilateur de parois suit les arêtes exposées du sol et coupe chaque face au premier pavage rencontré. Les dénivelés suivent les écarts entre les étages. Les petits raccords de sol conservent leurs segments.

Le support des parois bâties et naturelles compose un motif de basalte extrait de la source native V81 sur un fond minéral opaque. Une répétition miroir raccorde les bords de ce motif à échelle uniforme. Ce support remplit les pentes et les grandes hauteurs sous la corniche d’origine. Les tests contrôlent les pixels natifs et rastérisent les raccords réels.

Au seuil d’embarquement disponible, la cabine laisse le passager visible. Pendant la traversée, les façades couvrantes s’atténuent selon la projection physique du chasseur et leurs pixels natifs. Les autres façades conservent leur opacité.

Depuis le palier haut, un bord d’occlusion commun aux deux sources natives de l’ascenseur place le puits sous la terrasse. L’élévation réelle anime progressivement l’horizon pendant le trajet. Les bords des plans lointains se fondent dans l’atmosphère.

Douze objets de décor ont reçu des emplacements vérifiés sur leur sol, avec la marge native des résidents, les portes et les arrivées. Le solveur de visibilité tient compte de l’élévation des façades. La recette de cargaison rejoint le point final avec des micro-pas du moteur, puis vérifie le blocage, le refus de descente et le repli sûr. Les commandes de déplacement et d’interaction de la barre tactile mesurent au moins 44 pixels.

La géométrie est celle d’une capitale originale du projet. Les références du dépôt concernent la pierre sombre, le métal, les volumes monumentaux, les terrasses et le spatioport. La Bible et les catalogues V77/V81 qualifient ces plans d’adaptations compatibles avec le lore. Un plan canonique reproduit à l’identique n’est pas attesté. [Guide du projet](../GAMEDEV_AGENT_GUIDE.md)

Les essais de rendu utilisent le Homeworld natif dans son enveloppe desktop. Les positions initiales sont des checkpoints déclarés. Les trajets d’ascenseur, sorties de cabine, déplacements, enregistrement et reprises utilisent les commandes de jeu. Le format tactile est émulé dans Chromium. La recette archive séparément une préparation de peinture, attend la stabilisation du rendu puis compare le DOM avant et après chaque capture validée. [Pilote](../../scripts/qa-homeworld-geometry-20261202.mjs)

La qualification de livraison vérifie l’inventaire courant avec son générateur officiel, les tests de géométrie, de placement et de sauvegarde, le lint de tous les fichiers modifiés et le build Next de production. Les références des captures et de la recette de livraison sont fournies dans la PR associée.

## Validation de livraison

| Contrôle | Résultat et preuve |
| --- | --- |
| Régressions | 94/94 tests dans 18 fichiers, aucun ignoré — [job de livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46856026046/job/143372674025), source `c5d918290fe1caca33c11bb43794e0f5802b44cb` |
| Code et compilation | ESLint sur 25 fichiers modifiés, TypeScript, build Next 16.3.5 et 12 pages réussis dans le même job |
| Sources natives | 798 références immuables vérifiées ; inventaire officiel courant de 3 014 fichiers |
| Accès et circulation | [71/71 ancres, 7/7 raccords](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46843054249), 98 circuits résidents, 43 portes et 10 arrivées régionales ; aucune nouvelle poche enclavée |
| Placements | [42 tests](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46842942283), 12 accessoires corrigés ; aucun objet masqué à plus de 60 % dans l’audit |
| Recette native ciblée | [95/95 contrôles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/3a2a21b90e57e8b22ea99c81ceb2b2872330c21b/outputs/qa-homeworld-geometry-20261202/after/result.json), deux trajets complets desktop et tactile, enregistrement et Continuer vérifiés |
| Visibilité du passager | [4/4 gardes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/abc2aa9efc7ece96f3253e8fa41556445782d4d7/outputs/qa-homeworld-geometry-20261202/after/occlusion-checks.json), retour au seuil et façade couvrante dans les deux formats |

Les deux contrôles propres au chemin de construction Vercel restent distincts du build GitHub Actions et sont appliqués par le build sur cette plateforme.

## Captures et périmètre

Les [22 vues initiales](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/0d680305ba9a074d2fe58f5ec61d98b96f934818/outputs/qa-homeworld-geometry-20261202/before) de main `a33d891` servent à comparer les 11 caméras déclarées.

Les [quatre vues corrigées du marché et du palier haut](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/9ea7b44043dbd05671a2af703e245cb8cea2921a/outputs/qa-homeworld-geometry-20261202/after) et les [deux vues du palier +2](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/314c505ebe70d01a5ef312960868999ad76d8fd2/outputs/qa-homeworld-geometry-20261202/after) ont été ouvertes et examinées. Les parois sont identiques dans la livraison ; les ajustements ultérieurs concernent la visibilité du passager.

Les [14 captures finales des trajets](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/3a2a21b90e57e8b22ea99c81ceb2b2872330c21b/outputs/qa-homeworld-geometry-20261202/after) ont toutes été ouvertes et relues. Elles utilisent directement l’application `d285ce1c0dc559d0b14f62ac377e940dabee5bba` et le pilote final, sans superposition de code. Les 14 préparations de peinture sont archivées séparément comme non qualifiées. Le rapport distingue 14 captures validées et 28 PNG brutes.

Le maintien tactile réel déplace le chasseur de y2350 à y2396 puis le ramène à y2350. Le bouton natif enregistre la position après la marche ; Continuer restaure y2392. Le retour au seuil supérieur garde le héros de profondeur1439 devant la cabine1438. Pendant la descente, la façade couvrante s’atténue aux élévations304.765 et308.383 des deux recettes.

Après ces captures, seuls l’inventaire officiel, ce rapport et une attente de test concernant le bord transparent d’une résidence ont été ajustés. Aucun fichier applicatif ni PNG n’a changé. Les SHA et empreintes réels restent ceux de chaque preuve.

La recette est ciblée sur ces trajets et cadrages, avec une campagne initiale déclarée comme fixture. Le tactile est une émulation Chromium390×844, le desktop1440×1050. Elle complète les tests des six niveaux ; elle ne constitue pas une certification de toute la campagne ou du canon.
