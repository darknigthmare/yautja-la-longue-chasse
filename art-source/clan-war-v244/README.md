# ClanWars V244 — gestes des armes, gardes et marche RTS

## État du lot

**128 nouveaux PNG indépendants sont extraits et enregistrés**, répartis en 32 séquences de quatre poses : 64 poses latérales et 64 poses de marche RTS. Les 128 comparaisons RGBA avec leur source sélectionnée donnent zéro écart. La revue des appuis a conduit à neuf corrections RTS retenues ; leurs reçus et les tentatives écartées sont conservés.

Le registre du jeu passe de **693 à 821 PNG distincts**. Les nouveaux sprites représentent 43 585 112 octets. Leur sélection utilise **33 PNG sources** : 32 feuilles de quatre poses et une correction autonome d’une pose. Au total, 44 sources distinctes sont conservées dans 45 fichiers, dont une copie historique explicitement documentée et 11 versions remplacées ou écartées. Seules les configurations d’extraction font autorité pour la sélection de jeu.

Référence du travail : dépôt `darknigthmare/yautja-la-longue-chasse`, branche `feat/clan-war-rts25d-assault-art`, commit de départ `70b4e090de362eb6f095ec24734d670243bc932e`. Ces changements sont préparés dans un worktree isolé. Ce document ne constitue pas un reçu de publication.

| Famille produite | Rôles | Couverture | Séquences | PNG |
| --- | --- | --- | ---: | ---: |
| Attaques latérales | U11, U13, U15, U26 | Gauche et droite, 4 poses chacune | 8 | 32 |
| Gardes avec respiration | U11, U13, U15, U26 | Gauche et droite, 4 poses chacune | 8 | 32 |
| Marche RTS | U07, U14 | E, SE, S, SW, W, NW, N, NE, 4 poses chacune | 16 | 64 |
| **Total produit** | **6 rôles** | | **32** | **128** |

L’inventaire réel est `runtime-inventory.json`, produit à partir des résolveurs du jeu. Il distingue les images enregistrées, les animations réellement résolues, les sources retenues et les manquants. Il compte 18 liaisons d’attaque ordinaire, deux liaisons propres au filet et 16 cycles de marche RTS. Les deux profils latéraux de marche restent disponibles pour les 30 rôles.

## Périmètre des modes et de RTS02

`LateralWave` n’est pas un identifiant littéral du code TypeScript. Le champ correspondant est l’assaut latéral, rendu par `ClanWarAssaultStageV234`. Sa réserve initiale contient U01 à U08, mais le recrutement accepte les 30 formations du catalogue ; n’importe quel rôle disponible peut ensuite faire partie des une à quatre équipes réservées pour un assaut. Les formations adverses sont également choisies dans ce catalogue.

`RTS 2` peut désigner le mode RTS en 2,5D ou la mission source `W3-RTS02`. L’état de cette mission a été instancié avec le moteur courant et les règles réelles :

| W3-RTS02 — « Le sommet change de mains » | Membres au départ |
| --- | --- |
| Alliés | 3 lanciers U07, 1 éclaireur U02, 2 messagers U28 |
| Rivaux | 2 grimpeurs U12, 3 lanciers U07, 1 éclaireur U02 |
| Recrutement | Les 30 rôles sont proposés et disponibles à l’initialisation, avec 7/12 PC engagés et 32 RAV |

Le relevé reproductible est `scope-audit.json`. Couvrir les six rôles traités ici n’équivaut donc pas à couvrir tous les personnages accessibles dans les deux modes, ni tous les états visuels de RTS02. U14 ne figure pas au déploiement initial de RTS02, mais reste recrutable.

## Identités et actions

Les personnages reprennent les identités originales du projet présentes dans V236, avec leurs références séparées par côté et par angle. Ils ne sont pas déclarés répliques officielles de personnages de films. L’identité de rendu reste `generated-v236` ; la provenance de chaque nouvelle séquence est `generated-v244`.

| Rôle | Geste | Sémantique utilisée | Équipement conservé |
| --- | --- | --- | --- |
| U11 — chasseurs au combistick | Préparation, poussée, retrait, garde | `spear-thrust` | Un combistick à deux pointes, prise cohérente |
| U13 — tireurs au speargun | Visée, tir, récupération, garde | `ranged-shot` | Main droite à la détente, main gauche en soutien |
| U15 — poseurs de filets | Déploiement propre au lance-filet | `net-launch` | Lance-filet à gauche, ordinateur au poignet droit, corde et poids |
| U26 — briseurs de blocus | Engagement et retrait des lames | `wrist-slash` | Biomasque fermé, armure lourde, lames aux deux poignets |
| U07 — lanciers de seuil | Marche sous huit vues RTS | `walk` | Lance tenue de la main droite anatomique |
| U14 — tireur de plasma mesuré | Marche sous huit vues RTS | `walk` | Canon fixé au-dessus de l’épaule gauche anatomique |

U15 possède une action spéciale de filet. Un tir ordinaire continue de demander `ranged-shot` et n’emprunte pas ce geste : il revient à sa garde réelle. Les deux cases d’attaque ordinaire U15 restent donc à produire dans la couverture. Les six nouvelles liaisons ordinaires sont celles de U11, U13 et U26 ; les deux liaisons de filet sont décomptées séparément.

Les attaques sont des séquences finies à 8 images/seconde. Les gardes sont des boucles discrètes à 5 images/seconde. La marche RTS se cale sur la distance effectivement parcourue, avec un cycle pour 36 unités de déplacement ; le chiffre de 8 images/seconde sert notamment à l’aperçu en galerie. Une unité bloquée ou immobile ne défile pas sur place. La pause et le mode de mouvement réduit conservent leurs traitements de présentation. Aucun coût, dommage, ordre ou règle de combat n’est modifié par ce lot.

## Fichiers et reproductibilité

- `sources/` : PNG originaux de génération, conservés sans retouche, y compris les versions remplacées.
- `jobs/` et `*generation-receipts.json` : prompts, références, reçus et sorties des générateurs.
- `extraction-config.json` : sélection latérale, sémantiques, hauteurs et pivots inspectés.
- `rts-extraction-config.json` : sélection directionnelle, caméra élevée orthographique d’environ 30 degrés et appuis inspectés.
- `extract-art.mjs` : extraction rectangulaire et contrôle de chaque composante RGBA.
- `art-extraction-audit.json` et `directional-extraction-audit.json` : sources, rectangles, dimensions, pivots, SHA-256 et résultats des comparaisons.
- `review/history/` : anciens relevés de toute extraction remplacée après revue ; les images sources d’origine restent disponibles.
- `build-runtime-inventory.mjs` : inventaire exhaustif du rendu et des actions résolues.
- `build-contact-sheet.mjs` : planche de contrôle des 128 PNG finaux, à échelle constante à l’intérieur de chaque séquence.
- `review/clanwars-v244-contact-sheet.png` : planche finale des 32 séquences, en 2656 × 1844 pixels.
- `independent-art-review.json` : décisions de revue des appuis, des corrections, des identités et des asymétries.

Les PNG de jeu sont placés sous `public/game/clan-war/v244/units/` et `public/game/clan-war/v244/directions/`. Ils sont enregistrés dans `app/game/data/clanWarUnitArtV244.json` et `app/game/data/clanWarDirectionalMotionV244.json`. La galerie ajoute les gestes des armes, les cycles RTS et les gardes à sa couverture.

Depuis la racine du dépôt :

```sh
node art-source/clan-war-v244/extract-art.mjs
node art-source/clan-war-v244/extract-art.mjs art-source/clan-war-v244/rts-extraction-config.json
node art-source/clan-war-v244/build-runtime-inventory.mjs
node art-source/clan-war-v244/build-contact-sheet.mjs
node --test tests/clan-war-art-weapons-v244.test.mjs tests/clan-war-art-directions-v244.test.mjs tests/clan-war-combat-presentation-v237.test.mjs
```

Le générateur d’extraction trouve les gouttières réellement transparentes des planches 2 × 2. Il ne suppose pas qu’une lance étendue s’arrête exactement au milieu géométrique de la feuille. Les silhouettes visibles sont détectées avec un seuil alpha de 16/255, puis entourées d’une marge de 8 pixels. Les pixels retenus, y compris leurs très faibles opacités et leurs couleurs cachées, sont copiés exactement. Il n’y a ni miroir, ni redimensionnement, ni nettoyage d’alpha, ni recoloration du PNG de jeu.

La hauteur de référence décrit le corps, sans inclure le dépassement d’une lance ou d’un canon. Le pivot est l’appui au sol dans le rectangle extrait. Ces métadonnées permettent au moteur et à la galerie d’afficher des feuilles de tailles différentes à une échelle cohérente. La planche récapitulative réduit les images uniquement pour l’inspection ; elle ne remplace pas les sprites livrés.

Une pose isolée peut être remplacée avec `frameOverrides` dans la configuration. Son PNG source, son SHA, son reçu, son rectangle facultatif, son appui et sa hauteur de corps sont propres à cette image. La pose 02 de U07-SE suit cette méthode : elle provient d’un PNG autonome de 1086 × 1448 pixels, avec une hauteur de corps de référence de 1200 pixels ; les poses 00, 01 et 03 restent les extractions exactes de la feuille initiale. La galerie et le rendu RTS utilisent cette hauteur par frame. La sélection comporte donc davantage de fichiers sources que de séquences, sans ajouter de frame au cycle ni redimensionner son raster.

Un remplacement requiert un nouveau PNG de génération, son reçu, le SHA de la source remplacée et un fichier dérivé encore identique au SHA enregistré dans l’audit précédent. Une modification inattendue d’un PNG dérivé bloque son écrasement. Cette vérification protège les travaux concurrents et conserve la provenance des corrections.

## Ce qui reste à produire après ce lot

La présence des nouvelles images ne ferme pas la production de tous les rôles. Après les huit nouvelles gardes et les six nouvelles attaques ordinaires, il reste **39 cycles de garde** et **42 cycles d’attaque ordinaire** latéraux, soit **81 séquences**, listées par rôle et côté dans l’inventaire.

Le geste de lecture/inspection U05 (`work` / `track-read`) est également demandé par le renderer d’assaut, mais reste sans séquence propre dans les deux sens. Il est consigné séparément dans `knownMissingSupportActions` et indiqué « À produire » dans la galerie ; il ne fait pas partie des 81 cycles de garde/attaque.

Les 30 rôles possèdent déjà une marche latérale à gauche et à droite. Les huit vues fixes RTS historiques de U02, U07 et U14 ne sont pas des animations. La cible V244 ajoute la marche aux huit directions de U07 et U14 ; les 28 autres rôles gardent donc leurs 224 liaisons de marche directionnelle à produire. Les attaques, blessures et chutes RTS complètes ne sont pas créées par ce lot.

Les transitions de blessure et de mort restent absentes pour les 30 rôles. Les quatre poses historiques du patient U19 sont des états fixes au sol ou porté, pas une transition de blessure. La transition de prise U01, les montures et chiens indépendants des rôles de meneurs ne sont pas ajoutés.

## Portée de la vérification

La comparaison RGBA prouve une extraction fidèle aux PNG générés. Elle ne prouve pas une fidélité artistique canonique à 1:1, un cycle anatomiquement parfait ou une validation humaine. Les indicateurs `humanArtValidated` et `canonCertified` restent à `false`.

La revue des cycles vérifie séparément les changements d’appui, la conservation de la caméra et les côtés anatomiques. Des images différentes par leur hash peuvent néanmoins représenter deux fois le même appui : ces défauts ont déclenché des générations de correction. La sélection retient U07-S/NW/N/NE et U14-NW/N/NE en v2, U07-W en v3, et uniquement la pose 02 autonome v3 pour U07-SE. Les autres vues retenues conservent leurs sources initiales. Le rapport de revue consigne les décisions et SHA correspondants.

Le test `clan-war-art-weapons-v244.test.mjs` vérifie les sémantiques d’armes, les gardes et les 64 extractions latérales. `clan-war-art-directions-v244.test.mjs` vérifie les 64 extractions RTS contre la source propre à chaque frame, ses dimensions, son appui, son échelle et ses marges transparentes ; cette vérification couvre la pose autonome U07-SE. La marge de bord maximale mesurée vaut 4/255 sur le lot latéral et 3/255 sur le lot directionnel. La planche finale a été ouverte et inspectée après génération. Aucun contrôle dans un navigateur n’est revendiqué par ce document.

## Validation de l’intégration finale

Commande commune : `node scripts/verify-clan-war-v244.mjs --out=outputs/clan-war-v244`.
Le workflow de la branche appelle cette commande. Elle conserve les 57 fichiers de tests historiques et ajoute les trois fichiers V244.

| Contrôle exécuté | Résultat et portée |
| --- | --- |
| Tests communs | **491/491**, 60 fichiers, zéro échec, annulation ou test ignoré |
| TypeScript strict ciblé V243 et imports courants | **Sortie 0**, aucun diagnostic |
| ESLint | **Zéro erreur**, trois avertissements historiques sur les images natives de galerie |
| Rendu serveur React | **14 cas**, zéro avertissement |
| Rendu Canvas natif | Mission réelle W3-RTS02, commande de déplacement acceptée, 20 pas de simulation, quatre poses U07-E dessinées ; arrêt public `hold` puis vue fixe ; **zéro échec de chargement d’image** |
| Revue indépendante des appels du renderer | **9/9 cas**, Canvas factice, état de simulation conservé ; pause, blocage, reprise, priorité d’attaque, mouvement réduit, niveau et réinitialisation |
| Assemblage d’aperçu | 722 entrées source, zéro avertissement ; ce résultat n’est pas un build Next de production |

Les journaux complets et les empreintes des fichiers vérifiés sont répertoriés dans `validation.json` et `qa/validation/`. Trois assertions historiques ont été adaptées : elles continuent à vérifier l’absence des gestes dans leurs anciens manifestes, puis contrôlent leur arrivée effective dans V244. Les anciens PNG et leurs audits n’ont pas été modifiés.

`render-runtime-review.mjs` appelle les commandes, la simulation et le renderer réels avec `@napi-rs/canvas`. Pour ce décodeur de recette, les miniatures SVG du chunk auxiliaire C2PA sont omises uniquement en mémoire ; ni les fichiers ni les pixels compressés des PNG ne sont modifiés. Les captures et le reçu se trouvent dans `qa/`. La preuve indépendante sur Canvas factice possède un script distinct dans ce même dossier. Aucune interaction DOM, validation humaine, mesure de FPS, mesure mémoire du navigateur ou stabilité prolongée du navigateur n’est revendiquée.
