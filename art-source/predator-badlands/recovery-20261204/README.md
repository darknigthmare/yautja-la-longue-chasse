# Badlands — reprise de cinq sources, 4 décembre 2026

Ce dossier documente cinq nouvelles sorties natives réalisées à partir de références identifiées. Les conversations de novembre annonçaient ces images ou, pour les jambières de Njohrr, une correction encore à terminer. Aucun fichier historique vérifiable correspondant à ces cinq livraisons n’a été retrouvé. Les nouvelles images portent donc le namespace `badlands-recovery-20261204:` ; aucun numéro V15 de 168 à 173 ne leur est attribué.

| Source | Référence réellement utilisée | Usage raccordé |
| --- | --- | --- |
| Socle de la salle des trophées | Photographie du décor, Ra Vincent : `references/trophy-room.png` | Consultation dans la galerie |
| Grande grille externe alvéolée du vaisseau | Photographie de plateau, Ra Vincent : `references/set-extra1.jpg` | Consultation dans la galerie |
| Afficheur noir à glyphes rouges | Photographie du décor, Ra Vincent : `references/set-extra3.jpg` ; afficheur de droite | Consultation dans la galerie |
| Puffer Plant en décharge | Source existante `badlands-108`, SHA256 `03869cbd6d906cb7a4b2ac1d51f44801cc1f36f3582f4266f1436bd90a34ee25` | État statique indépendant dans la galerie |
| Jambières de Njohrr à trois sections | Photographies officielles Hot Toys MMS863 : `references/njohrr-hot-toys-up2.jpg` et `references/njohrr-hot-toys-up5.jpg` | Étude d’armure détachée dans la galerie |

Les trois photographies du décor proviennent de la [publication de Ra Vincent](https://www.ravincentworkshop.com/predator-badlands/). Les photographies de Njohrr proviennent de la [fiche Hot Toys MMS863](https://www.hottoys.jp/item/view/4570191994663.php). Les URL exactes des images, les dimensions, les empreintes, les prompts complets et les observations de revue figurent dans `provenance.json`.

Les cinq photographies sont conservées sans transformation dans `references/`. Les mêmes octets sont exposés dans `public/game/assets/badlands/recovery-20261204/references/` pour la comparaison dans la galerie. La base Puffer108 réutilise son chemin existant ; aucune nouvelle copie n’est enregistrée pour cette source.

## Portée de la revue

Les sorties ont été comparées à leurs références par deux revues assistant. Elles restent des reconstructions non validées par une personne et non certifiées fidèles 1:1. Les angles cachés, les microdétails et certaines proportions sont interprétés. Les photographies Hot Toys montrent un prototype de figurine sous licence, pas une mesure du costume du film.

Les PNG natifs sont conservés sans recadrage, redimensionnement, détourage, recolorisation ni autre retouche. Leurs métadonnées alpha et leurs marges sont consignées dans le reçu. Les contrôles navigateur portent sur le chargement, la consultation des références et le compositing sur fonds clair, sombre et damier ; ils ne constituent pas une certification artistique.

Les trois éléments de vaisseau sont classés `decor`, la Puffer `flora`, les jambières `equipment`. Aucun ne devient un corps de personnage, un adversaire, une armure équipée, un projectile ou une animation. Les sources Puffer108/141, les jambières Dek/Kwei, la ceinture Njohrr167 et les éléments WY conservent leurs identités.

## Éléments encore non identifiés

Le panneau ou pupitre WY annoncé dans la conversation ne peut pas être distingué de manière certaine des éléments 118/120/121 et de l’écran145 déjà livrés. L’autre équipement de Njohrr n’est pas nommé précisément. Aucun nouvel objet n’est inventé pour satisfaire ces deux annonces ambiguës.

Le reçu de production est `production/lost-assets-recovery-20261204/badlands.json`. Le manifeste de consultation est `app/game/data/badlandsSourceRecovery20261204.json`.

## Raccord distinct des originaux V15

Les deux PNG 167 (ceinture de Njohrr) et 172 (plafonnier hexagonal WY) existaient déjà dans `art-source/predator-badlands/v15/`, publiés dans la PR146. Ils sont désormais consultables au moyen d’un pack V15 distinct, sans régénération ni modification des sources historiques. Leurs deux blobs natifs sont simplement exposés sous des chemins publics ; aucun autre chemin public ne les contenait auparavant.

Ce raccord est documenté séparément dans `production/lost-assets-recovery-20261204/badlands-v15-native.json` et `app/game/data/badlandsNativeV15Sources20261204.json`. Il ne s’ajoute ni au compteur de cinq reconstructions ni à celui des fichiers nouvellement récupérés d’archives.

La QA finale compte 14 contrôles de galerie réussis, avec les sept sources Badlands, les références anciennes du pupitre WY120, les références Xeno et les compteurs LOT07/08/09. Le banc Xeno dédié a aussi été relancé : 12 contrôles réussis. Les deux rapports conservent les empreintes des fichiers exécutés et celles des bundles navigateur. Ils se trouvent dans `production/lost-assets-recovery-20261204/qa/`.
