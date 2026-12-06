# Jotun PHG — notice d’identité et audit des références

**État du 5 décembre 2026.** Notice d’identité et de comparaison des sources. La tentative de nouveau candidat a été refusée par le service de génération (`output / moderation_blocked / other`, requête `7ce93ed5-87f3-4226-a9c4-b454052425bc`) sans produire aucune image ; aucune nouvelle tentative n’a été faite. Aucun candidat Jotun nouveau n’est donc livré, validé, admis au combat ou certifié 1:1. Les comparaisons ci-dessous décrivent des références effectivement inspectées.

## Identité à conserver

L’identité visée par la tentative était **Jotun, adaptation de Grendel dans Predator: Hunting Grounds**, dans l’apparence masquée présentée par IllFonic sur le PlayStation Store. Le communiqué officiel associe le nom Grendel au surnom donné par les Scandinaves et décrit le remplacement cybernétique de sa main perdue ainsi que le Shock Gauntlet. Cette identité commune n’établit pas l’identité de toutes les proportions, pièces ou finitions entre le film et le jeu.

- [Annonce officielle IllFonic — Jotun et Shock Gauntlet](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412).
- [Produit officiel PlayStation — Predator: Hunting Grounds / Jotun](https://store.playstation.com/en-us/product/UP3095-PPSA24179_00-PHGDLCJOUTON0001).
- [Produit éditeur sur Steam](https://store.steampowered.com/app/4146790/Predator_Hunting_Grounds_Predator_Jotun/).
- [Galerie officielle du film — 20th Century Studios](https://www.20thcenturystudios.com/movies/predator-killer-of-killers).

## Comparaison des sources

| Source inspectée | Ce qu’elle établit visuellement | Conséquence pour le candidat |
| --- | --- | --- |
| PlayStation `psn-jotun-4.jpg` — corps entier | Jotun masqué, musculature athlétique, taille plus étroite et jambes longues ; pieds nus ; large ceinture et tablier métallique segmenté ; émetteur à droite du personnage. | Prendre cette silhouette comme référence PHG. Garder les pieds entiers et la prothèse du côté droit anatomique, à gauche pour un spectateur de face. |
| PlayStation `psn-jotun-3.jpg` — buste et équipement | Deux grandes crêtes latérales du masque autour d’un dôme central sombre ; ouverture inférieure sur les défenses ; dreadlocks ; sangle diagonale ; pièces métalliques sur l’épaule gauche et caster derrière cette épaule. | Conserver ces signes PHG. La présence visible du caster est une donnée de cette version du jeu ; elle ne certifie pas son usage ou sa configuration dans le film. |
| PlayStation `psn-jotun-0.jpg` — gros plan du Shock Gauntlet | Manchon métallique à lumière rouge, tige/axe apparent, bras mécaniques et large terminaison bombée circulaire avec marques radiales lumineuses. Aucune paume ni aucun doigt organique à cette terminaison. | Le membre doit finir par l’émetteur ; ne pas dessiner une main tenant un accessoire. Ne pas étendre sans preuve le remplacement mécanique à l’épaule ou au bras entier. |
| 20th Century Studios `studio-kok-still-5.jpeg` — tête et haut du corps du film | Grendel découvert, tête et épaules très massives, reliefs lourds, rendu stylisé du film. Le cadrage ne donne ni le corps entier ni tout l’équipement. | Documenter le lien d’identité seulement. Ne pas mêler cette masse corporelle aux proportions PHG ni inférer le contenu des zones hors cadre. Le candidat PHG ne ferme pas la reconstruction du Grendel du film. |

La lumière rouge des images promotionnelles colore aussi la peau et le métal. Ce reflet ne suffit pas à définir leur couleur intrinsèque. Les surfaces sont gris/brun et métalliques, avec des reliefs irréguliers ; un quadrillage uniforme de grosses alvéoles organiques serait une interprétation supplémentaire.

### Images primaires exactes

- Corps entier : https://image.api.playstation.com/vulcan/ap/rnd/202512/1820/a078a2a6cbdff3057e6f4108870d33054ee3ae2a179b5d6d.jpg
- Masque, buste et caster : https://image.api.playstation.com/vulcan/ap/rnd/202512/1820/8a48396b1420db8e3384b83b9b279ab45df8cb70a28123e8.jpg
- Prothèse et émetteur : https://image.api.playstation.com/vulcan/ap/rnd/202512/1820/0b5706beb00927c2a8da221f5e0b95f19f0588764e199d52.jpg
- Photogramme officiel du film : https://lumiere-a.akamaihd.net/v1/images/g_20cs_predator_killerofkillers_still_5_0d32c0e0.jpeg?region=0%2C0%2C1300%2C730

Les dimensions, SHA-256 et rôles des fichiers PlayStation sont consignés dans `psn-jotun-reference-inspection.json`. Ces images sont des références de comparaison, pas des sprites originaux du projet.

## Ancien fichier `kok-jotun` : conserver l’historique, corriger la qualification

| Champ | Valeur |
| --- | --- |
| Chemin Git | `public/game/sprites/v5/film-plates/kok-jotun.png` |
| Taille | 1 698 350 octets ; 1002 × 1568 |
| Blob Git | `3bf1ed5430da2a60a50cd4e4be10f8dd04daa83e` |
| SHA-256 | `b0a537c4b0dfcfe32be67d5faa03dee41c2fb9ec00c5b01378877bb6c8c9a997` |
| Source historique | `art-source/v5/film-plates/sources/kok-jotun-chroma.png` |
| Manifeste historique | `public/game/sprites/v5/film-plates/manifest.json`, entrée `kok-jotun` / `Viking Segment Hunter` |

**Défaut observé :** le dessin historique garde une main droite organique avec doigts sous le gantelet rouge. Cela contredit la terminaison mécanique sans main visible dans les références PHG retenues. Son ancienne combinaison de références film/PHG est une décision de production passée, pas une source canonique et pas une preuve de conformité au film. La nouvelle source doit recevoir une identité PHG explicite, sans écraser les octets historiques ni transformer rétrospectivement cette hypothèse en référence officielle.

## Critères conservés pour une éventuelle production ultérieure

Vérifier sur les références 4, 3 et 0 : silhouette entière ; proportions PHG ; deux pieds et bords complets ; deux crêtes du masque ; caster du côté gauche du personnage ; sangle et tablier ; **absence de paume et de doigts à droite** ; axe mécanique et émetteur circulaire ; main naturelle à gauche. Consigner séparément les écarts de géométrie ou de finition. Une pose statique transparente reste une source graphique : elle ne constitue ni une animation, ni un rig, ni une validation visuelle humaine.

## Raccord avec le draft V182 existant

Le Shock Gauntlet a déjà une étude autonome : `public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png` (384 × 256). Elle est affichée dans le panneau PHG de `app/game/HunterPieceForgeV146.tsx`, sous le marqueur `data-phg-v182-shock-gauntlet-candidate`, comme concept non validé et non équipable. Son SHA-256 est `f09b24dcdb3b76dbc0122afc6088b37e3f2118778fe793c1f237ecdb967df1b7` ; blob Git `056c687914e8f0c3ff3c006e41a5aec4770783f6`.

Le README et `CONTINUATION_STATE.json` de `docs/customization/phg-v182/` documentent **10 PNG : un concept source et neuf dérivés**, dont aperçus, masques et découpes. Ils ne constituent pas dix armes indépendantes, une animation ultrasonique ou une correspondance PHG 1:1. L’archive est conservée en six segments dans `art-source/phg-v182/archive/`, SHA-256 global `f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3`.

La recherche dans `app/game/data/*.json` n’a trouvé aucune entrée nommée V182 / Shock Gauntlet, aucun `sourcePath` vers l’aperçu, ni son SHA-256. Le ZIP a également été reconstitué en mémoire : taille, SHA-256 et CRC conformes ; aucune des empreintes de ses dix PNG ne figure dans ces catalogues. L’affichage attesté est donc celui de la forge ; aucun `id` / `identityId` de carte de la galerie récente n’a été trouvé pour ce lot. Le contrôle complémentaire est consigné dans `jotun-v182-archive-gallery-audit.json`. Aucun raccord V182 supplémentaire n’est effectué dans cette passe.

L’ancien texte de continuation demandant une « main cybernétique » isolée doit rester qualifié d’objectif de production historique : les références primaires inspectées montrent la terminaison émettrice, pas une main articulée cachée démontrée.
