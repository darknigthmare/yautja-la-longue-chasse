# V265 — sept raccords de références à des équipements existants

> Ce dossier complète [Anubis et Ahab V264](official-arsenal-reference-links-v264.md). La suite [Clan Leader au poignet droit V266](clan-leader-right-wrist-v266.md) conserve ces pins bruts avant une adaptation droite distincte ; elle ne réécrit pas le master ou le montage gauche V265.

Depuis le gel `4be0d9fb080930dfab280b6789c18eec050d6f49`, ce lot reprend uniquement les sept raccords supplémentaires du manifeste de [PR318, pointe 8653b2c](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318). Il emploie de nouveaux fichiers V265 pour éviter d’écraser les V263 et V264 homonymes développés séparément. Aucun nouveau PNG, modèle, pièce, objet d’inventaire ou déblocage n’est créé.

Les trois références déjà raccordées par les couches précédentes — Anubis Eye of Ra, fouet Dek et gantelet Feral Camo — ne sont pas dupliquées. Ahab trois lames reste en V264. Les choix de la Forge passent toujours par la sélection cosmétique V251 et par la confirmation existante.

## Identité, édition et placement

Le manifeste explicite chaque identifiant de catalogue, modèle, master, source officielle et empreinte SHA256. Il conserve à l’identique les dimensions, les quatre bornes de silhouette (`bounds`), pivots source, ancrages, échelle projetée, rotations et côtés du registre produit. Les spécifications ci-dessous sont préexistantes au lot ; leur SHA Git donne la provenance de la mesure de jeu et ne constitue pas une mesure canonique.

| Master existant | Famille | Montage conservé | SHA256 du PNG | SHA Git de la spécification source |
| --- | --- | --- | --- | --- |
| witch-scout-drone-phg | recon-drone | companion | `48ef97d55742870cb66dde981d0e572d6dbd28333b59753f09432a8e72c3dd94` | `f1901c1a0ecaaa4049d3c7d795dd2bf142b58f08` |
| lasershot-wrist-shield-neca | wrist-shield | wrist-shield | `1c26a31eb6dcb0d25c18ba03412fc3e5f63d879e9aa45d6a27145cedb86f2c42` | `b51e6267d1c2d9a9eb546eaceac140d6a2bb82dc` |
| viper-wrist-gauntlet-right-neca | wristblades | wrist-blades / right | `7b8937ed679ad58b471a634a1b7619d6ed15d4f3ce1b0026576e3bb075026792` | `fa00a3de833921238fb9d52683d64adb281a658a` |
| viper-wrist-gauntlet-left-neca | wristblades | wrist-blades / left | `310d5bdfb20e3b54f203215b17347ba31800956288506eeb15f55c40283e8807` | `4d3f3cd06a9f83c6fc2d45a5f8cac43d8fd412d5` |
| kwei-shield-badlands | wrist-shield | wrist-shield | `f1a8d8bcbd2a66325b7bcdca5b415f5630ebb4177a9091345f79efe6626f799d` | `2c5d4dc2afeed65a831dc0a78bedcc6224355b5a` |
| cleopatra-ancient-disc-phg | smart-disc | hand-grip | `03755b7a390e345da9c006074ac51cb976f8ec3148f241701e0a050d0cda5bb6` | `e875d3585abdf21247d555cb15ddde1bcaa3832f` |
| clan-leader-tentacle-neca | whip | wrist-gauntlet | `f0439f8f5891f038dddb8f77846816858c795936dd75df7174415fe6526fb2ae` | `96c063c2d02aa8f6ad813c2e4e6de93b1dcad96f` |

Les URL du catalogue, du master et de la preuve primaire restent distinctes dans le JSON. Lasershot conserve ses deux pages fabricant de la même édition Ultimate. Les deux URL Kwei désignent la même fiche produit dans deux collections NECA ; cette fiche mentionne un prototype. Cleopatra conserve la fiche générique du catalogue et l’article IllFonic sur PlayStation Blog qui présente un **skin de Smart Disc**. Ce raccord d’apparence ne crée pas une seconde identité physique d’arme.

Les deux gantelets Viper Series 12 possèdent chacun leur master et leur côté de montage. Ils restent deux choix alternatifs de la famille `wristblades` : sélectionner le droit remplace le gauche dans cette famille, sans équiper automatiquement les deux. Les deux références restent visibles dans le catalogue.

Le contrat V265 du tentacule Clan Leader couvre seulement l’adaptateur de poignet gauche existant. Le [contrat V266](clan-leader-right-wrist-v266.md) ajoute le choix exclusif du poignet droit avec le même master et les mêmes sept pièces. Les deux fixations d’épaule autorisées par la documentation NECA restent sans adaptateur. Le drone Witch conserve ses six appendices et son rôle de reconnaissance ; la reprojection de face n’établit pas une vue de profil canonique.

Le résolveur réutilise les contrôles exacts V260 et le refus V264 de l’ensemble Exalted incomplet, puis exige les pins de placement. Des bornes de silhouette changées, un pivot déplacé, un autre côté, un ancrage modifié, une empreinte périmée, une édition différente, un doublon ou un contrat incomplet ne donnent pas de raccord. Les bornes sont contrôlées car leur plus grand côté détermine l’échelle effective du master dans le renderer. Renommer le modèle Exalted à lame unique dans une référence ne peut pas contourner la garde.

## Vérification reproductible

Le workflow dédié à la branche V265 effectue le typecheck complet, les régressions V251/V260/V263/V264/V265, le lint des fichiers concernés puis la recette navigateur. Les anciens négatifs V260 et V264 restent présents ; seuls les totaux globaux évoluent avec les sept liens.

La recette utilise les composants réels `HunterPieceForgeV146` et `HunterRigPreview`. Pour chacune des sept références sur Classic et Hornhead, elle exige un véritable choix dans le catalogue, un brouillon qui ne modifie pas la sauvegarde, la confirmation, une sauvegarde normalisée dans localStorage et la restauration après rechargement. Elle vérifie l’identité du kit, son propriétaire de rendu existant, la présence de pixels visibles, les images décodées, les profondeurs entières, l’absence d’erreurs HTTP, de ressources manquantes et de sources modifiées pendant le test. Les 14 scénarios conservent 28 captures et leurs empreintes dans l’artefact CI de la tête exécutée.

L’inspection sans armure est une copie de présentation V260 : la morphologie, le corps modulaire, l’inventaire et l’emport sauvegardés sont vérifiés inchangés. Les `weaponIds` de l’aperçu isolent volontairement la famille étudiée. Les boucliers utilisent la visée et les gantelets leur état déployé afin de montrer les pièces existantes. Cela vérifie le raccord dans la Forge ; cela ne valide pas l’acquisition en campagne, la coexistence avec toutes les armures, tous les états animés ou une fidélité artistique 1:1.

Commandes utilisées par le workflow :

```sh
node node_modules/next/dist/bin/next typegen
npm run typecheck
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-references-v265.test.mjs tests/hunter-official-references-v264.test.mjs tests/hunter-official-references-v263.test.mjs tests/hunter-official-arsenal-v251.test.mjs tests/hunter-official-arsenal-references-v260.test.mjs
node scripts/qa-official-arsenal-v265.mjs
```

## Travail encore ouvert

À la source isolée V265, ces sept raccords portent le total à 407 références, dont 68 couvertes par l’arsenal et 228 références sans raccord d’équipement. Ces 228 se répartissent en **4 études non raccordées et 224 illustrations manquantes**. Ce ne sont pas 68 nouveaux modèles. Les six enregistrements d’études d’origine restent inchangés et non validés. Avec le raccord droit V266, la partition devient 69 références reliées, 227 références seules dont quatre études et 223 manquantes ; ce choix de côté ne crée pas un modèle physique supplémentaire.

Les quatre études restantes, toutes `rigReady:false`, `humanArtValidated:false` et sans certification canonique :

- `v183-ahab-dos-ornement-ahab-support-dorsal-pour-engineer-gun` : prévoir un adaptateur dorsal mesuré, compatible avec le canon et le corps réellement utilisés.
- `v183-ahab-bras-droit-ahab-gauntlet-droit-ultimate` : conserver l’édition Ultimate et créer un montage du bras droit distinct des seules lames déjà raccordées.
- `v183-ahab-armure-dos-ahab-cape-textile` : il manque une pièce dorsale mesurée et ses règles d’occlusion/animation ; une étude recadrée ne les fournit pas.
- `v183-city-main-alternative-city-hunter-cinq-mains-alternatives` : le PNG existant ne représente qu’une main ouverte ; les quatre autres mains et leurs sockets ne sont pas établis par ce fichier.

Les trois études Ahab renvoient au PNG commun `public/game/customisation/parts/v215/ahab-equipment-study-native.png`. L’étude City renvoie à `public/assets/produced-customisation/city-hand-open-lot08-r2.png`. Leurs zones de recadrage et `previewPivot` du registre V215 ne sont pas des adaptateurs de corps.

Exalted reste indisponible : sa spécification de production indique `masterBladeCount:1` et `dualIdentityConfirmed:false`. Les références Armored Lost Series 11 et Renegade Series 13 ne reçoivent pas les modèles d’autres éditions. La grande tresse et la masse de Spiked Tail ne sont pas déduites des seules pièces de tête existantes.

Tous les masters et kits restent `generated-unvalidated` et `not-certified-1-to-1`. Une validation humaine des références, proportions, faces cachées et captures reste nécessaire avant toute promotion artistique.
