# Art V238 — soutien et objets de mission

Lot créé à partir du dépôt `47f2f37b5788bf85224c5b490851732c7072664a`. Il contient **25 PNG runtime indépendants : 16 poses de soutien et 9 objets**, issus de **7 originaux** conservés sans modification. Les originaux ne font pas partie du comptage runtime. Ce document porte uniquement sur l’art ; le raccordement, les règles de jeu et leur validation sont suivis séparément.

## Livrables et usage

| Unité | Mouvement | Sémantique | Poses | Cadence | Présentation |
|---|---|---|---:|---:|---|
| W3-U17 — Équipe d’extraction | `carry` | `carry-wounded` | 4 droite + 4 gauche | 6 images/s, boucle | Deux porteurs autour d’une civière et un patient entièrement couvert |
| W3-U18 — Soigneur de terrain | `stabilize` | `field-stabilize` | 4 droite + 4 gauche | 4 images/s, sans boucle | Un soigneur orienté vers un patient hors du sprite |

Ces poses sont des actions de soutien, et ne sont comptées ni comme attaques ni comme nouvelles marches. La famille visuelle des deux rôles reste `generated-v236` ; la provenance de ces nouveaux fichiers est `generated-v238`. Les orientations sont dessinées séparément, sans retournement automatique.

Le patient de la civière est une présentation générique : visage, peau et armure sont cachés. Son identité réelle doit venir de l’état du jeu et d’un libellé séparé. La formation de deux porteurs ne prétend pas afficher les trois membres théoriques de W3-U17. Le portage doit s’animer uniquement quand un patient est effectivement porté et que la formation se déplace ; une pose doit être tenue à l’arrêt. Le geste U18 correspond à un soin actif et reste sans cible incorporée, sans blessure graphique ni effet de guérison dessiné.

| Objet (`visualId`) | Hauteur de référence | Usage prévu |
|---|---:|---|
| `mission-relay-box-intact` | 403 | Boîtier portable récupérable RTS07 |
| `mission-relay-box-broken` | 403 | Même boîtier détruit, non assimilable à une récupération intacte |
| `mission-relay-panel-intact` | 476 | Panneau opaque destructible RTS07 |
| `mission-relay-panel-broken` | 476 | Panneau effondré, plus bas que son état intact |
| `mission-lock-active` | 384 | Verrou fermé, deux instances possibles en assaut OR-004 |
| `mission-lock-inactive` | 384 | Verrou ouvert, pêne rétracté |
| `mission-root-bridge` | 815 | Passage léger en racines et bois, RTS12 |
| `mission-collapse-rubble` | 714 | Décombres RTS08 et obstacle opaque d’assaut |
| `mission-coastal-transport` | 825 | Transport côtier RTS16, une vue fixe |

`referenceHeight` est exprimé en pixels source. Les états intact/détruit ou actif/inactif d’une même famille partagent la valeur de l’état de référence : le panneau détruit de 354 pixels ne doit pas être agrandi jusqu’à la hauteur du panneau intact de 476 pixels. Les pivots sont des ancrages de présentation ; ils ne définissent ni collisions ni volumes de visibilité.

Les balises V235 `beacon-active`/`beacon-disabled`, les relais fixes V235 `relay-active`/`relay-disabled` et la passerelle en pierre V234 `bridge` sont réutilisables. Ils ne sont ni recopiés ni ajoutés aux 25 nouveaux PNG. Le nouveau pont en racines répond à un passage différent du pont en pierre existant.

## Sources et provenance

- Génération et édition : outil intégré `image_gen.imagegen`, exclusivement. Les prompts exacts, chemins des références inspectées, sorties du générateur et SHA-256 sont conservés dans `unit-generation-prompts.json` et `mission-generation-prompts.json`.
- Références de personnages : poses V236 droite et gauche de U17 et U18. Le harnais, les couleurs, l’anatomie adulte et les accessoires structurants sont repris ; pour U18, injecteur à gauche et ordinateur à droite. Les références d’objets viennent des packs V234 à V237 du projet.
- Exigences de jeu utilisées : W3-U17 (ligne 22), W3-U18 (ligne 23), W3-RTS07 (E/I/K/L12) et W3-MAP04 (H/I9), W3-RTS08 (I/L13), W3-RTS12 (I/L17) et W3-MAP06 (G11), W3-RTS16 (E/I/L21), ainsi que les cartes d’assaut CW120-A-OR-004, OR-010 et OR-019. Les identifiants précis associés à chaque source sont également conservés dans les configurations et l’audit.
- Aucune génération refusée ou supersédée sur cette vague. U01 et U15, refusés lors de vagues antérieures, n’ont pas été relancés.

Les noms, équipements et silhouettes sont des interprétations du projet. `humanArtValidated` et `canonCertified` restent à `false`. Aucune fidélité humaine ou canonique « 1:1 » n’est déclarée.

## Extraction et vérification

Depuis la racine du dépôt :

```sh
node art-source/clan-war-v238/extract-art.mjs
```

L’extracteur utilise des limites adaptées aux espaces entre silhouettes, puis une marge autour de leur boîte visible. Il effectue uniquement des découpes géométriques avec Sharp : pas de redimensionnement, de miroir, de correction de couleur ou de reconstruction d’alpha. Les originaux ont été comparés octet par octet aux sorties locales du générateur ; les 25 PNG runtime ont été décodés et comparés pixel par pixel à leur rectangle source, pour les quatre canaux RGBA. **Aucune différence n’a été relevée.** Les 25 empreintes de pixels sont distinctes.

Le seuil `alpha > 16` sert uniquement à repérer les silhouettes et les espacements. Il ne supprime aucun pixel. La borne acceptée aux bords des découpes est `alpha ≤ 16` ; le maximum effectivement mesuré est **2/255**. Toutes les sources possèdent un vrai canal alpha et une large zone totalement transparente. Les pixels rouges saturés, définis par `R > 200`, `G < 45`, `B < 45`, ont eux aussi un alpha maximal de **2/255** sur les sources et les découpes. Les couleurs RGB de ces pixels presque transparents restent intactes, même si certains aperçus les rendent visibles. L’aperçu brun de certains objets n’est pas un fond opaque.

L’audit `art-extraction-audit.json` conserve les clés de contrôle V237 : `sources`, `references`, `frames`, `sourceRect`, `rawPixelSha256`, `borderMaxAlpha`, `pixelMismatches`, SHA-256 de fichiers et SHA Git. Il ajoute les sémantiques de soutien, les présentations génériques, les hauteurs de référence communes et les mesures de franges rouges. Il distingue explicitement 7 sources de 25 fichiers runtime.

Tailles mesurées : **12 068 447 octets d’originaux** et **13 297 532 octets runtime**. Les manifestes consommables sont `app/game/data/clanWarSupportArtV238.json` et `app/game/data/clanWarMissionArtV238.json`. Les fichiers indépendants sont sous `public/game/clan-war/v238/units/` et `public/game/clan-war/v238/terrain/`.

## Limites de revue artistique

La revue a contrôlé les silhouettes entières, les objets tenus, les différences de poses, les états d’objets et les découpes finales représentatives. Elle ne constitue pas une validation humaine de continuité parfaite des pas, de poids de la civière ou de conformité canonique. Le transport côtier et les objets de mission n’ont qu’une vue fixe en 2.5D ; ils ne forment pas des animations directionnelles. Les gestes de soutien ne doivent être affichés que pour leur action réelle. Les règles de soin, les identités de patients, les collisions, les avertissements d’effondrement et les arrivées de transport restent pilotés par le gameplay.
