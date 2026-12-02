# Homeworld — Raccords au sol et perspective du 2 décembre 2026

La correction part de main `a33d891e63d66c5b61fa9f9d85beb7fd7d695235`. Les PR #231, #234, #235, #236 et #237 ont été examinées pour leurs changements Homeworld. Les branches homeworld-dressing-v113 et homeworld-props-v113 sont déjà des ancêtres de cette base.

Le compilateur de parois suit les arêtes exposées du sol et coupe chaque face au premier pavage rencontré. Les dénivelés suivent les écarts entre les étages. Les petits raccords de sol conservent leurs segments.

Depuis le palier haut, un bord d’occlusion commun aux deux sources natives de l’ascenseur place le puits sous la terrasse. Le rendu pendant le trajet passager suit l’élévation réelle. Cette même élévation anime progressivement l’horizon. Les bords des plans lointains se fondent dans l’atmosphère.

Douze objets de décor ont reçu des emplacements vérifiés sur leur sol, avec la marge native des résidents, les portes et les arrivées. Le solveur de visibilité tient compte de l’élévation des façades. La recette de cargaison rejoint le point final avec des micro-pas du moteur, puis vérifie toujours le blocage, le refus de descente et le repli sûr.

La géométrie est celle d’une capitale originale du projet. Les références du dépôt concernent la pierre sombre, le métal, les volumes monumentaux, les terrasses et le spatioport. La Bible et les catalogues V77/V81 qualifient ces plans d’adaptations compatibles avec le lore. [Guide du projet](../GAMEDEV_AGENT_GUIDE.md)

Les essais de rendu utilisent le Homeworld natif dans son enveloppe desktop. Les positions initiales sont des checkpoints déclarés. Les trajets d’ascenseur, sorties de cabine, déplacements et reprises utilisent les commandes de jeu. Le format tactile est émulé dans Chromium. La recette et le résultat précisent les scènes capturées. [Pilote](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/8f44699accd997365b04ef0f334b73c91159aa1f/scripts/qa-homeworld-geometry-20261202.mjs)

La qualification de livraison vérifie l’inventaire courant avec son générateur officiel, les tests de géométrie, de placement et de sauvegarde, puis le build Next de production. Les références des captures et de la recette de livraison sont fournies dans la PR associée.
