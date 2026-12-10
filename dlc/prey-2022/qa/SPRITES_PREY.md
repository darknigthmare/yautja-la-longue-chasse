# Identité visuelle de PREY — La chasse de 1719

[Planche des 33 sprites](PLANCHE_SPRITES_PREY.webp) · [Dimensions, images par cycle et empreintes SHA-256](SPRITES_PREY.json)

Le moteur historique compte douze types d’entités. Les deux campagnes utilisent également Sarii, le cheval et deux indices de pistage. La distribution jouable ajoute leurs silhouettes et les poses déclenchées par la sélection d’arme, les attaques, le passage en posture basse, la monte et les événements de perte du biomask et de l’avant-bras. Les silhouettes s’alignent sur les coordonnées de collision du jeu. Les pieds restent sur le même plan lorsque le joueur s’accroupit.

| Origine des dessins | Usage dans la campagne |
| --- | --- |
| Planches Feral de The Pit V34 | Repos et marche avec quatre images par cycle, garde, frappe et posture basse. Les rectangles, le pivot et le fond magenta viennent de l’atlas de la version V34. Les exports WebP convertissent la couleur de détourage en alpha et réduisent la définition. |
| Dessins originaux des acteurs | Naru au repos, en pistage, au tomahawk, à l’arc et au pistolet. Taabe debout, accroupi ou à cheval. Éclaireur comanche, trappeur, Big Beard et Raphael. |
| Variantes originales du Feral | Postures debout et basse après la perte du biomask. Une troisième silhouette représente la perte de l’avant-bras. Le camouflage et les signaux thermiques conservent les effets du moteur. |
| Dessins originaux de la faune et des indices | Sarii, cheval, cerf, cougar, ours, loup, crotale, empreinte de cougar au H02 et restes de crotale au H06. |

La marche de Naru et la course de Sarii disposent chacune de quatre images à pivot constant. Le moteur choisit leur cycle à partir du déplacement réel, y compris au bord d'une zone. La frappe du Feral traverse la préparation, le contact et la récupération. Sa réaction à un coup utilise une autre séquence de quatre images. L’inventaire totalise 51 images dans les 33 fichiers des personnages, de la faune et du pistage.

Le tomahawk dessiné de Naru tourne au bout de sa corde. La flèche s'oriente dans le sens du tir puis reste visible au sol. Le masque en os détaché apparaît dans les scènes de chute et de piège. Le [dossier des neuf accessoires](../runtime/assets/props/) réunit également le carreau du Feral, le piège en fer, la cage, la loge comanche, la tente des voyageurs et la fleur orange. Les six nouveaux sprites viennent de la [planche de dessin transparente](../art-source/accessoires-1719.png). La fleur apparaît au premier objectif de H16, lorsque Naru soigne Raphael. Les [captures de contrôle](ACCESSOIRES_EN_JEU.jpg) montrent leur échelle dans le jeu.

Les images complémentaires sont des interprétations graphiques destinées au jeu. Leur validation couvre l’occupation des cellules, la lisibilité sur fond sombre, le détourage, les pivots à l’écran et le branchement sur les états du moteur. La comparaison pixel par pixel avec les silhouettes de chaque plan du film reste ouverte.

Les images d’origine du Feral masqué et leur description machine se trouvent dans [les planches V34](../../../public/game/sprites/v34/pit/feral-hunter/) et [leur atlas](../../../art-source/v34/pit/feral-hunter/feral-hunter-runtime-atlas-v34.json).

Les références visuelles comprennent la [galerie officielle du film](https://www.20thcenturystudios.com/movies/prey), les [notes de production sur les costumes](https://lumiere-a.akamaihd.net/v1/documents/prey_final_production_notes_bios_59_82be4e25.pdf) et la [figurine licenciée du Feral](https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator).

Depuis la racine du dépôt, exécuter `node --test dlc/prey-2022/tools/test-sprites.mjs` pour vérifier la résolution des images, la sélection des poses et le raccord au moteur source.

Pour reconstruire les 33 WebP dans un dossier vide, exécuter `python dlc/prey-2022/tools/export-sprites.py /tmp/prey-sprites`. La recette lit les [masters PNG](../art-source/) et les six planches V34 employées par le runtime. Elle vérifie chaque SHA-256 publié. La version livrée utilise Pillow 13.0.0, libwebp 1.6.0 et NumPy 2.3.5.
