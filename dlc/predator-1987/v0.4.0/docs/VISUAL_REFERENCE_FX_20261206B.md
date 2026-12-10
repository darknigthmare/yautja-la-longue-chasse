# Predator 1987 — effets et cadrage final, lot B du 6 décembre 2026

Six ressources natives supplémentaires guidées par les captures du film. Aucune validation humaine ou fidélité 1:1 n’est déclarée. Les copies PNG restent identiques aux sorties du générateur.

## Ressources

| Ressource | Références | Dimensions | Utilisation prévue et limites |
|---|---|---|
| [cloak-malfunction-arcs](../assets/cloak-malfunction-arcs.png) · [provenance](../art-source/cloak-malfunction-arcs.json) | [506](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-506.jpg), [507](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-507.jpg) | 1024 × 1536 | Effet isolé adapté depuis les arcs bleus visibles sur le Hunter ; le dessin et la succession temporelle ne sont pas une extraction image par image du film. Un seul patch fixe réutilisé à plusieurs points d’attache. Le scintillement calculé par le moteur ne constitue pas un cycle dessiné. Aucun nouveau corps du Hunter n’est généré : sa silhouette existante reste inchangée. |
| [rotor-dust](../assets/rotor-dust.png) · [provenance](../art-source/rotor-dust.json) | [008](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-008.jpg), [009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg) | 2172 × 724 | Texture guidée par la brume grise basse sous le Huey des captures008/009 ; contours complets reconstruits. La sortie native est plus dense que le voile du film : l’opacité d’affichage doit rester faible. Aucun pixel natif n’est retouché. Un seul dessin fixe ; sa dérive ou variation d’opacité ne constitue pas un cycle dessiné de poussière. |
| [waterfall-spray](../assets/waterfall-spray.png) · [provenance](../art-source/waterfall-spray.json) | [489](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-489.jpg) | 2172 × 724 | La capture489 atteste l’écume et les embruns au pied de la cascade ; elle ne permet pas d’isoler exactement la couronne produite par la chute de Dutch. Forme isolée reconstruite pour masquer le raccord de la silhouette avec la surface. Le plan du film n’est pas reproduit au pixel près. Un seul dessin fixe ; apparition, fondu et déplacement éventuels calculés par le moteur. |
| [extraction-cockpit-overlay](../assets/extraction-cockpit-overlay.png) · [provenance](../art-source/extraction-cockpit-overlay.json) | [635](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-635.jpg) | 1672 × 941 | Cadre de pare-brise guidé par635 ; épaisseur, texture et perspective adaptées au panorama du jeu, sans métrique de cockpit certifiée. La fenêtre centrale est transparente pour conserver le panorama existant. Aucun nouveau paysage ni effet d’explosion n’est peint dans cette ressource. Un seul état fixe de premier plan ; aucune trajectoire aérienne ou animation du cockpit. |
| [impact-sparks](../assets/impact-sparks.png) · [provenance](../art-source/impact-sparks.json) | [560](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-560.jpg) | 1024 × 1536 | La capture560 guide couleur, taille relative et pluie de fragments ; le nuage isolé et ses positions sont reconstruits. La sortie présente un léger halo chaud plus visible que les fragments lointains du film. Affichage bref à faible échelle, avec fondu. Un seul dessin fixe déclenché par un impact réel dans le jeu ; aucun cycle dessiné ou physique de fragments. |
| [night-impact-fire](../assets/night-impact-fire.png) · [provenance](../art-source/night-impact-fire.json) | [556](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-556.jpg) | 1774 × 887 | Flammes d’impact guidées par556, avec cœur jaune clair et fumée chaude. L’effet est isolé et sa silhouette complète reconstruite. Cette ressource représente un impact de la chasse nocturne ; elle ne prouve pas l’existence du grand feu de préparation répertorié dans l’ancien inventaire. Un seul dessin fixe ; apparition et extinction calculées par le moteur, sans cycle de combustion dessiné. |

## Décisions de fidélité

- Ne pas générer de nouveau corps du Hunter : conserver la silhouette déjà présente et ajouter seulement un petit effet électrique autonome.
- Ne pas transformer le concept ancien bonfire en une fausse preuve : les nouveaux feux nocturnes viennent de l’impact556 et ne sont pas déclarés comme un grand feu de préparation.
- Ne pas inventer d’anneau d’onde de choc à partir d’un plan de fumée fixe ; shockwave et nuclear_flash restent des concepts ouverts.
- Le cadre de cockpit est un premier plan transparent sur le panorama existant ; aucun fond en double.
- Les six sorties sont des dessins fixes, même lorsque le moteur les fait apparaître, s’estomper ou suivre un point d’attache.

## Captures inspectées

| Capture | Observation |
|---|---|
| [008](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-008.jpg) | Huey en approche basse ; voile gris de rotor au ras du sol, sans mur de poussière brun. |
| [009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg) | Base côtière, plusieurs appareils et silhouettes ; la traînée pâle suit le niveau du sol. |
| [488](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-488.jpg) | Dutch tombe devant la cascade ; cette image guide la chronologie, pas la forme du nouvel embrun. |
| [489](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-489.jpg) | Bassin au pied de la cascade : eau blanche et brume, sans couronne d’impact de Dutch isolable. |
| [490](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-490.jpg) | Dutch est vu sous l’eau ; ce plan ne justifie pas un sprite de chute debout dans le bassin. |
| [504](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-504.jpg) | Silhouette du Hunter partiellement camouflée derrière les racines, avec plusieurs petits éclats bleus. |
| [505](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-505.jpg) | Hunter rapproché avec arcs bleus sur l’armure et le masque ; les arcs varient entre plans. |
| [506](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-506.jpg) | Plusieurs filaments bleus brillants sur le masque, le torse et le bras. |
| [507](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-507.jpg) | Autre phase de la défaillance : petites taches bleues dispersées et affichage rouge du poignet. |
| [536](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-536.jpg) | Dutch prépare un petit foyer partiellement masqué près des racines ; aucune géométrie complète de grand bûcher. |
| [542](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-542.jpg) | Dutch éclairé par une flamme proche du bas du cadre ; plan insuffisant pour mesurer un feu autonome. |
| [543](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-543.jpg) | Dutch brandit une torche en hauteur ; ce plan ne prouve pas un grand feu de camp au sol. |
| [546](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-546.jpg) | Points rouges et faisceaux de visée dans la brume ; aucun nouveau dessin n’est produit ici. |
| [556](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-556.jpg) | Impact nocturne avec flammes claires, braises et fumée autour de troncs. |
| [557](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-557.jpg) | Hunter devant les flammes et arcs de camouflage ; non utilisé pour régénérer son corps. |
| [558](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-558.jpg) | Éclairage très intense de la végétation durant un tir ; ce n’est pas le flash de l’autodestruction. |
| [559](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-559.jpg) | Éclat au niveau du canon d’épaule ; ne pas assimiler ce gros plan aux débris près des troncs. |
| [560](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-560.jpg) | Étincelles chaudes descendant près de troncs de la jungle nocturne. |
| [630](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-630.jpg) | Gros plan du compteur rouge du poignet ; déjà couvert par une ressource existante. |
| [631](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-631.jpg) | Gros plan de la face du Hunter ; non utilisé pour cette série d’effets. |
| [632](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-632.jpg) | Dutch s’éloigne dans la jungle tandis que la zone arrière s’illumine en bleu. |
| [633](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-633.jpg) | Pilote de l’extraction vu en cabine ; ne pas confondre avec le pilote vu de dos lors de l’insertion. |
| [634](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-634.jpg) | Gros plan de Phillips en cabine. |
| [635](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-635.jpg) | Panorama du champignon de fumée vu à travers le pare-brise : montant supérieur, droit et bas visibles. |
| [636](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-636.jpg) | Dutch devant la zone dévastée, couvert de poussière. |
| [637](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-637.jpg) | Zone dévastée avec fumée ; ce plan fixe ne permet pas de mesurer une onde de choc en propagation. |

## Contrôle des sorties

Les PNG possèdent un canal alpha comprenant des pixels totalement transparents et des pixels visibles. Les coordonnées de découpe sont mesurées sans modifier les pixels. Les effets de poussière et de lumière sont affichés à une échelle et une opacité adaptées : leurs halos générés ne sont pas une extraction métrique du film.

Les tests de routage, captures en navigateur et empreintes de build sont documentés séparément dans le rapport de livraison du lot B. Ce document décrit la provenance visuelle, pas un certificat d’animation ou de reproduction exacte.

[Données complètes et SHA-256](VISUAL_REFERENCE_FX_20261206B.json).
