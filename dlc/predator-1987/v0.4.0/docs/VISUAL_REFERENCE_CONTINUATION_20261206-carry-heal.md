# Predator (1987) — soutien de Poncho et soin du Hunter

**Continuation du 6 décembre 2026 — Europe/Paris.** Base inspectée : `1f63c62a46f0260fb73c4bbc48701d58b4ed770c`, PR #259. Le complément produit **quatre PNG natifs** : un trio de soutien de Poncho pendant la retraite initiale, un duo Dutch/Poncho pour le passage de Billy et la retraite tardive, puis deux états de soin en gros plan. Il ne certifie pas une fidélité 1:1 ni un cycle continu de marche ou de soin.

## Références réellement inspectées

Les captures ont été téléchargées et regardées avant génération. Les [données détaillées](VISUAL_REFERENCE_CONTINUATION_20261206-carry-heal.json) conservent les URLs, tailles et SHA-256 de 45 photogrammes inspectés, y compris les plans aquatiques transmis au chantier correspondant et les plans supplémentaires vérifiant la chronologie du soutien. Les fichiers du film restent dans la recherche temporaire ; ils ne sont pas ajoutés aux images du jeu.

| Plan | Observation utilisable | Conséquence pour le sprite |
|---|---|---|
| [442](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-442.jpg) | Dutch et Anna soutiennent ensemble Poncho. Ses bras reposent sur leurs épaules ; le haut olive est remonté, laissant le dos exposé. La végétation cache une partie des corps. | Trio lié pendant la retraite initiale `H10` ; les jambes masquées sont reconstruites. |
| [469](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-469.jpg) | Plan large du tronc : Billy en arrière, Dutch soutenant Poncho au milieu, Anna séparée en avant. | Le passage de Billy exige le duo et une Anna indépendante. |
| [470](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-470.jpg) | Poncho a la tête baissée et prend appui sur Dutch ; Anna progresse distinctement en avant, sans le toucher. | Référence principale du duo tardif, de la fatigue et du contact bras/épaule. |
| [471](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-471.jpg) | Progression sur le tronc : Billy reste en arrière ; Dutch soutient Poncho seul ; Anna est plus bas en avant. | Confirme la séparation d’Anna et le raccord `H11`. |
| [478](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-478.jpg) | Anna seule dans la végétation, après les gros plans de Billy des plans 473–477. | Aucune preuve qu’elle ait repris le soutien de Poncho. |
| [479–480](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-480.jpg) | Sentier étroit puis gros plan de Poncho à l’arrivée du projectile bleu. | Ces cadrages ne justifient ni un trio réuni ni une pose complète de victime ; le duo est conservé jusqu’au tir, avec les limites de reconstruction indiquées. |
| [342](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-342.jpg) | Trace jaune-verte sur un tronc incliné. | Contexte du soin ; aucune ressource de tronc spécifique n’est produite dans ce sous-lot. |
| [343](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-343.jpg) | Gros plan du membre du Hunter, de l’armure, du filet et d’une main. | Les matériaux et le site du soin sont documentés, mais pas une posture entière. |
| [344–345](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-345.jpg) | Boîtier puis kit ouvert, avec les outils visibles. | Le kit ouvert existe déjà ; ne pas le compter comme nouveau PNG. L’ouverture animée reste absente. |
| [346](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-346.jpg) | Prise de l’instrument par la main du Hunter. | Guider la forme de la main et sa prise. |
| [348](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-348.jpg) | Instrument métallique appliqué au site du soin, autre main en appui. | Guider les deux états proches : préparation, puis contact. La trace verte est adaptée sans détail de blessure graphique. |
| [349](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-349.jpg) | Les doigts pressent le site du soin. | Ce geste supplémentaire n’est pas réalisé par les deux images produites. |
| [350](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-350.jpg) | Hunter perché/accroupi largement masqué par un gros tronc. | Retenir un insert en gros plan ; une silhouette entière aurait exigé une reconstruction importante. |

### Correction de l’attribution du plan 340

Le plan [340](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-340.jpg) montre **Mac tenant une flasque au-dessus de Blain**. Il ne documente pas le soin du Hunter. L’audit historique `FILM_SCENE_AUDIT_20261205.json` est conservé ; cette note corrige explicitement l’usage de ce plan dans la liste des références de `p87_14_hunter_treatment`. Les nouveaux prompts ne l’utilisent pas.

## Quatre fichiers produits

| PNG natif | Dimensions / alpha | Rôle | Provenance et prompt intégral |
|---|---|---|---|
| [poncho-carried-trio.png](../assets/poncho-carried-trio.png) | 1412 × 1114 RGBA, alpha 0–255 | Dutch et Anna portent une partie du poids de Poncho dans la retraite initiale `H10`. | [poncho-carried-trio.json](../art-source/poncho-carried-trio.json) |
| [dutch-supporting-poncho-duo.png](../assets/dutch-supporting-poncho-duo.png) | 1199 × 1312 RGBA, alpha 0–255 | Dutch soutient Poncho seul ; Anna garde son acteur indépendant dans `H11`, le début de `H12` et `P09`. | [dutch-supporting-poncho-duo.json](../art-source/dutch-supporting-poncho-duo.json) |
| [hunter-healing-prep.png](../assets/hunter-healing-prep.png) | 1713 × 918 RGBA, alpha 0–255 | Instrument tenu juste au-dessus de la trace verte, main d’appui sur le membre. | [hunter-healing-prep.json](../art-source/hunter-healing-prep.json) |
| [hunter-healing-apply.png](../assets/hunter-healing-apply.png) | 1713 × 918 RGBA, alpha 0–255 | Édition de la préparation : instrument abaissé jusqu’au contact. | [hunter-healing-apply.json](../art-source/hunter-healing-apply.json) |

Les fichiers ont été produits par le générateur d’images intégré. Ils ont été copiés **octet pour octet** dans `assets/`. Aucun recadrage, détourage, redimensionnement ou dessin de pixels par script n’a modifié ces PNG. Les lectures Pillow servent uniquement au contrôle des métadonnées et de l’alpha. La seconde image de soin est une édition native de la première. Le duo est une édition native du trio, guidée par le plan 470 : Anna est retirée et le bras libre de Poncho est reconstruit, baissé le long du corps.

| Fichier | SHA-256 du PNG natif |
|---|---|
| `poncho-carried-trio` | `e80524b035290eb4557b73da7af753c5d950e9a218fa73c6ec61a02ab11bded7` |
| `dutch-supporting-poncho-duo` | `379b27e51d24d92020cc5a03322b0f3929713602029bf369bc45662c18f433f4` |
| `hunter-healing-prep` | `8e8be22a4e3d926e99bcb5f176cbf5986075686b8c4689e792a7a5f4011b2ede` |
| `hunter-healing-apply` | `19695824b128c528dd24e314eb72d64dae5380fa7de016e9cd5767a6dbd5ea22` |

## Raccord attendu et limites de composition

### Soutien de Poncho

La revue chronologique a corrigé une première attribution trop large du trio aux scènes tardives. Le plan 442 montre les deux aides ensemble, avant la chasse de Mac et Dillon ; les plans 469–471 montrent ensuite Anna en avant au passage du tronc. **Le trio est donc raccordé à `H10`. Le duo remplace Dutch et Poncho dans `H11`, les étapes 0–1 de `H12` et l’étape 0 de `P09` tant que Poncho est vivant.** Anna demeure indépendante et en avant dans ces scènes tardives. Le prompt et les octets du trio initial sont conservés ; la correction de son usage est explicitée dans sa provenance.

Le moteur doit conserver les contrôles, cibles et collisions de la scène, aligner Poncho avec sa cible dans la campagne Hunter et masquer les silhouettes isolées remplacées **uniquement si l’image correspondante est disponible**. Le duo ne doit jamais masquer Anna. La disparition de Poncho met fin au rendu du composite tardif.

Les ancres proposées sont normalisées dans le fichier entier. Pour le trio : Dutch `(0,31 ; 0,989)`, Poncho `(0,49 ; 0,989)`, Anna `(0,68 ; 0,989)`. Pour le duo : Dutch `(0,39 ; 0,991)`, Poncho `(0,67 ; 0,991)`. Ce sont des repères de raccord au sol, à contrôler au rendu, pas des coordonnées mesurées dans le film. Le torse penché de Poncho se trouve plus à droite que ses pieds ; une cible de tir doit rester cohérente avec sa silhouette visible.

Les bboxes à alpha non nul atteignent certains bords en raison de franges extrêmement faibles. À alpha ≥ 128, les limites visibles sont `[103, 12, 1246, 1107]` pour le trio et `[100, 16, 1081, 1304]` pour le duo ; aucun pixel d’un bord n’atteint ce seuil. Les silhouettes restent donc entières sans retouche. La marge de 5 % demandée au générateur pour le duo n’a pas été entièrement respectée, ce qui est consigné sans retouche corrective. Chaque groupe fournit **une pose de soutien fixe** : son déplacement éventuel n’ajoute pas des dessins de marche.

### Soin en gros plan

Les deux états sont prévus pour un insert transitoire déclenché par l’interaction facultative avec le kit de `P05`, après le barrage. Les avant-bras et le membre sont coupés volontairement par les bords du cadrage, comme dans le plan rapproché. Ces images ne doivent pas être utilisées comme un acteur entier debout dans le niveau.

Le changement de pose rend la préparation puis le contact visibles. Deux arrêts d’environ 1,5 seconde chacun peuvent servir la lecture dans le jeu ; ce choix **n’est pas une mesure du montage du film**. L’insert doit rendre la main au même chapitre, à la même étape et à la même position. Les règles exactes et leurs vérifications sont documentées par le code et les reçus QA du lot.

Des différences fines de texture et de contour subsistent entre les deux générations. Le passage entre ces deux images ne constitue ni une préhension continue, ni l’ouverture du kit, ni la pression des doigts du plan 349. Le soin en corps entier, le cri, la posture sur le tronc et le rangement restent à réaliser.

## État de validation

La revue de production constate les personnages, les contacts de soutien, les matériaux, les deux états de contact et l’alpha. Elle ne remplace pas une validation artistique humaine. Les champs `humanValidated` et `canonical1to1Validated` restent **false** pour les quatre images. Les perspectives adaptées, parties masquées reconstruites et atténuations du détail de blessure sont consignées dans chaque provenance.

Ce complément décrit les références et les sorties natives. Il ne revendique pas les tests navigateur, l’absence de régression ou la visibilité définitive dans le DLC : ces preuves doivent être lues dans les rapports QA de la continuation courante.
