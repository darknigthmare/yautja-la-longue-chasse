# Revue indépendante — Renegade et Golden Angel, 7 décembre 2026

Revue effectuée après le signal de stabilité de l’intégrateur sur `next-wave-spec-second.json`, les trois natives et les douze PNG actifs. Elle complète la compilation, sans modifier les découpes, les registres ou le gameplay.

## Résultat

Les trois kits se réassemblent pixel pour pixel depuis les PNG actifs. Le contrôle indépendant reconstruit les fichiers à partir de leurs `sourceRect` : aucun pixel visible perdu, aucun pixel attribué deux fois, erreur d’alpha nulle et erreur RGB nulle sur tous les pixels d’alpha positif. Les empreintes des trois masters et des douze pièces correspondent au manifeste compilé.

Chaque pivot de pièce appartient à sa propre pièce et se trouve sur un pixel d’alpha au moins 128. À ce seuil et en connexité 8, chaque pièce ne possède qu’une seule composante de plus de huit pixels. Les petites îles précédemment signalées sur le corps de la lame Renegade et le moyeu Golden ont été réattribuées par l’intégrateur. Les bandes de la poignée du fusil sont désormais réunies dans la pièce de prise. La séparation reste une interprétation des raccords visibles ; elle ne prouve pas une construction ou un démontage mécanique réel.

## Renegade — lame de combat

Édition contrôlée : NECA Toys R Us 2015, peinture brune, à partir des [photos de première main Toyark](https://www.toyark.com/2015/08/25/toyark-first-look-alien-vs-predator-toys-r-us-exclusive-kenner-style-2-pack-by-neca-174021), notamment 039 et 044. Les deux pointes opposées, le tube annelé, le corps brun et la grande lame courbe restent reconnaissables. La projection générée ne permet pas de mesurer des proportions canoniques exactes.

Le pivot général `(810,296)` tombe sur le tube annelé. La photo 044 montre une prise à deux mains dont une sur ce tube : le choix est étayé pour cette pose. La photo 039 montre aussi une prise plus proche de la grande lame ; cette autre pose n’est pas le montage courant. La partie masquée par les doigts, l’autre face et l’épaisseur ne sont pas certifiées. Les cinq pièces restent fixes ; aucune articulation, rétraction ou transformation n’est déduite des séparations.

## Renegade — fusil

La silhouette et la finition brune/argent reprennent la photo 046 du même reportage : plaque supérieure, corps compact, prise arrière inclinée et grande boucle inférieure. La prise partiellement masquée et certains petits reliefs sont reconstruits par la génération. La boucle et les trois reliefs argentés avant ne sont pas traités comme un chargeur.

Le pivot général `(277,611)` est dans la poignée. Le repère de tir `(1726,343)` est situé à l’extrémité droite du bloc avant de la native. La poignée, la boucle, le corps et le bloc avant ont été inspectés séparément ; aucune grande île de voisin ne subsiste. Les quatre joints restent fixes. La force, l’énergie, la cadence et le rechargement éventuel sont des choix du jeu, pas des faits établis par ces photos.

## Golden Angel — disque V2 ouvert

Édition contrôlée : NECA Ultimate Elder The Golden Angel, sortie 2019, avec les [photos Toyark 034 et 035](https://www.toyark.com/2019/01/30/elder-predator-the-golden-angel-ultimate-figure-by-neca-exclusive-1st-look-photo-shoot-330751). La photo 034 documente l’accessoire ouvert ; 035 aide à comparer les reliefs et les découpes. Les formes sont observées sous perspective et ne donnent pas un scan orthographique calibré.

Les quatre ajours du moyeu ont bien un alpha nul à leurs centres, ainsi que les trous de couronne contrôlés. Le brun visible dans certains aperçus est du RGB stocké sous alpha 0, y compris dans le halo extérieur ; il ne constitue pas un fond visible. Le JSON joint donne les huit échantillons exacts contrôlés.

Le pivot `(769,507)` tombe au centre du moyeu. Les repères `(591,425)` et `(950,438)` sont placés sur les rivets visibles des demi-couronnes et restent fixes : ils ne prétendent pas démontrer des charnières. La bande de 274 pixels précédemment portée par le moyeu n’y subsiste plus. Les trois pièces ne simulent aucun repli ; les photos montrent deux accessoires et ne prouvent pas la cinématique qui relierait leurs états.

## Portée de la revue

Ce contrôle couvre l’intégrité des découpes, les repères et les grandes silhouettes. Il ne valide pas les faces cachées, les états fermés manquants, les dimensions fictives, ni la lisibilité et le placement en combat. Aucun parcours navigateur ou test de combat n’a été réalisé dans cette revue. Les statuts artistiques restent `generated-unvalidated` et `not-certified-1-to-1`.

Les empreintes, reconstructions et composantes vérifiées figurent dans `independent-art-review.json`, attachées au SHA-256 exact de la spec contrôlée.
