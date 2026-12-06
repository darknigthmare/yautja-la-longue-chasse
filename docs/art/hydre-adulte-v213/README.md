# Hydre de vase adulte · Naraka-Delta

![Neuf poses du sprite adulte calculées par le jeu](neuf-mouvements.webp)

Dans la Fosse aux trois remous, la matriarche présente le même profil que sa fiche de bestiaire. Les trois gueules et leurs cous sont détourés dans la peinture V212. La mâchoire ouverte de Morsure, le profil étroit de Feinte, la goutte de Bile, les plaques perforées et les nodules turquoise proviennent directement de cette image. Le triptyque V211 fixe l’identité des gueules. [Peinture V212](../../../art-source/v212/hydre/matriarche.png) · [Triptyque V211](../../../art-source/v211/hydre/releve-matriarche.png)

Le bas du corps était immergé dans la peinture. Une illustration de production complète les pattes palmées et la queue visible pour le balayage. La consigne de génération demandait un corps frontal et bas sur fond transparent, les trois attaches au-dessus du poitrail, les écailles olive et ocre, les nodules turquoise et une queue recourbée à droite, avec les deux peintures pour références. Le poitrail recouvre les attaches pendant l’animation. Les deux maîtres antérieurs sont conservés. [Corps complémentaire](../../../art-source/v213/hydre/corps.png) · [Détourage et assemblage reproductibles](../../../scripts/build-adult-hydra.py) · [Atlas du jeu](../../../public/game/bosses/v213/hydre-adulte.webp)

La bible prescrit neuf animations, trois cous indépendants et les attaques de la mission. Les intitulés ci-dessous décrivent leur interprétation dans le moteur. [R2-M024.4](../../campagne/BIBLE_DE_CAMPAGNE.md)

| Mouvement | Déclencheur et lecture |
| --- | --- |
| Veille | La matriarche reste sur place. Les cous respirent à des rythmes décalés. |
| Nage | Le déplacement horizontal entraîne l’ondulation de la queue et le roulis du corps. |
| Émergence | L’arrivée réelle de la cible Apex redresse le poitrail et les trois cous. |
| Jaillissement | Morsure s’arme puis se projette lors de la charge du chenal. |
| Balayage | Feinte détourne l’attention pendant que la queue pivote derrière le corps. |
| Jet | Bile arme le cou pendant les 900 ms du signal. Le projectile part de sa lèvre dans les deux orientations. |
| Marée | Au passage des seuils de 60 % et 25 % de vie, le corps s’abaisse et les cous s’écartent. Cette pose se superpose à une attaque en préparation. |
| Recul | Un impact imprime un mouvement au corps et au cou touché. Chaque tête à zéro PV disparaît dès le coup correspondant. |
| Mort | Le torse et la queue retombent et restent visibles pendant le prélèvement et l’extraction. |

Le jeu applique ces mouvements en continu aux six calques de l’atlas. La planche présente neuf instants du moteur de dessin dans Chromium. Le test du terrain vérifie en plus les calques effectivement appelés par `renderGame` pour le boss vivant, une gueule sectionnée et le trophée. Le test de combat couvre les neuf déclencheurs, le projectile, les 940 PV en difficulté Hunter, la fermeture des attaques, la recharge et les anciens points de reprise. [Animations](../../../app/game/systems/adultHydraSprite.ts) · [Recette intégrée](../../../tests/hydra-heads-v211.test.mjs)
