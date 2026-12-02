# Homeworld — Raccords au sol et perspective du 2 décembre 2026

La correction part de main `a33d891e63d66c5b61fa9f9d85beb7fd7d695235`. Les PR #231, #234, #235, #236 et #237 ont été examinées pour leurs changements Homeworld. Les branches homeworld-dressing-v113 et homeworld-props-v113 sont déjà des ancêtres de cette base.

Le compilateur de parois suit les arêtes exposées du sol et coupe chaque face au premier pavage rencontré. Les dénivelés suivent les écarts entre les étages. Les petits raccords de sol conservent leurs segments.

Le support des parois bâties et naturelles compose un motif de basalte extrait de la source native V81 sur un fond minéral opaque. Une répétition miroir raccorde les bords de ce motif à échelle uniforme. Ce support remplit les pentes et les grandes hauteurs sous la corniche d’origine. Les tests contrôlent les pixels natifs et rastérisent les raccords réels.

Au seuil d’embarquement disponible, la cabine laisse le passager visible. Pendant la traversée, les façades couvrantes s’atténuent selon la projection physique du chasseur et leurs pixels natifs. Les autres façades conservent leur opacité.

Depuis le palier haut, un bord d’occlusion commun aux deux sources natives de l’ascenseur place le puits sous la terrasse. L’élévation réelle anime progressivement l’horizon pendant le trajet. Les bords des plans lointains se fondent dans l’atmosphère.

Douze objets de décor ont reçu des emplacements vérifiés sur leur sol, avec la marge native des résidents, les portes et les arrivées. Le solveur de visibilité tient compte de l’élévation des façades. La recette de cargaison rejoint le point final avec des micro-pas du moteur, puis vérifie le blocage, le refus de descente et le repli sûr. Les commandes de déplacement et d’interaction de la barre tactile mesurent au moins 44 pixels.

La géométrie est celle d’une capitale originale du projet. Les références du dépôt concernent la pierre sombre, le métal, les volumes monumentaux, les terrasses et le spatioport. La Bible et les catalogues V77/V81 qualifient ces plans d’adaptations compatibles avec le lore. Un plan canonique reproduit à l’identique n’est pas attesté. [Guide du projet](../GAMEDEV_AGENT_GUIDE.md)

Les essais de rendu utilisent le Homeworld natif dans son enveloppe desktop. Les positions initiales sont des checkpoints déclarés. Les trajets d’ascenseur, sorties de cabine, déplacements, enregistrement et reprises utilisent les commandes de jeu. Le format tactile est émulé dans Chromium. La recette archive séparément une préparation de peinture, attend la stabilisation du rendu puis compare le DOM avant et après chaque capture validée. [Pilote](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d285ce1c0dc559d0b14f62ac377e940dabee5bba/scripts/qa-homeworld-geometry-20261202.mjs)

La qualification de livraison vérifie l’inventaire courant avec son générateur officiel, les tests de géométrie, de placement et de sauvegarde, le lint de tous les fichiers modifiés et le build Next de production. Les références des captures et de la recette de livraison sont fournies dans la PR associée.
