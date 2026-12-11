# Jungle Hunter V5 — audit du raccord des gabarits

**Date :** 11 décembre 2026. **Périmètre :** lecture seule du code et des registres, sans génération, test, build ou revue artistique supplémentaire. **Base :** `2eebb3f1a552f362518156d08e7e567914708660`, branche `feature/jh87-shared-appearance-v4-20261211`, avec les changements V5 présents dans l’arbre de travail. Cet audit ne vaut pas attestation de publication.

## État réel et décision pour le masque Jungle Hunter sur Super Predator

Le contrat V5 permet deux solutions : **un dessin dédié au corps cible**, prioritaire, ou **le réemploi des pixels d’un dessin existant sur une preuve explicite et revue**. Le modèle logique et les choix de couleur restent identiques ; un dessin adapté reçoit un autre `assetId`, pas un autre choix d’équipement. `resolveHunterAppearanceFitViewV5` conserve le même objet `choices`, donc aussi les skins d’armes déjà sélectionnés. [S4, S5]

La production artistique n’a pas encore franchi ce contrat : les **13 masters Jungle Hunter** sont des `flattened-study`, tous `unreviewed`, `tintable:false`, `visualCertified1to1:false` et **`bodyRegistration:null`**. Aucun de ces masters n’est enregistré comme corps exact pour un calque détachable. Aucun asset dédié « masque Jungle Hunter sur corps Super » ni certificat réel `unchanged-pixels-fit` n’est enregistré dans les modules de production inspectés. Les exemples Classic/Super des tests sont des **fixtures synthétiques** et ne sont pas des PNG livrés. [S4, S5, S7]

Pour l’UI actuelle, le diagnostic honnête est donc **« Corps de référence à enregistrer ; raccord non établi »**. Le libellé `body-registration-required` existe pour cette situation, mais le résolveur exige un vrai corps : lui transmettre `body:null` produit `incompatible / invalid-fit-request`. Il faut afficher ce préalable avant de l’appeler, sans inventer d’ID ou de hash. « Adaptation nécessaire » devient le résultat pertinent après l’enregistrement du corps et l’examen des assets disponibles. [S4, S5]

## Profils existants : identité documentée, art non certifié

| Profil réel | Gabarit | État du registre | Pièces explicitement manquantes |
| --- | --- | --- | --- |
| `classic-jungle-screen` | `classic` | `reference-only-no-certified-1to1-rig` | `head-front-back`, `dreads-rear`, `backpack-film` |
| `super-berserker-screen` | `super` | `reference-only-no-certified-1to1-rig` | `cranial-volume`, `mandibles`, `armor` |

Les deux profils sont des `screen-family` reliés respectivement aux références des films de 1987 et 2010. Le registre précise que le gabarit lourd n’établit pas à lui seul l’identité Super Predator. Les préfixes de `hunterPartMatchesMorphologyV185` relient des pièces à leur source connue ; ils ne contrôlent ni les contours alpha, ni le volume crânien, ni le raccord au pixel. [S3]

## Ce que fait encore le chemin legacy

`hunterMaskRigPath(maskId)` choisit l’image avec **l’ID du masque seul**. Pour `jungle`, le chemin de référence est `/game/sprites/v62/masks/jungle.png`. La fonction ne sélectionne aucun dessin en fonction du corps, de la vue, de la pose ou de la frame. [S1]

`hunterMaskRigPlacement(maskId,morphId,headStyleId)` adapte un rectangle de placement à des sockets. Il multiplie sa largeur et sa hauteur par un facteur commun au gabarit : pour `super`, **1,035** en tête `reference`, **1,2** en tête `legacy-clan`. Cette opération repositionne et redimensionne l’image existante ; elle ne redessine pas une coque adaptée au crâne. [S1]

`hunterMaskFitV1` ajoute une correction locale enregistrable par clé `native|masque|morph|style`. Elle accepte translations, échelles X/Y séparées, rotation, pivot et profondeur 2D ; ses états sont `inherited`, `catalogue` ou `adjusted`. Le catalogue partagé contient actuellement `profiles:{}`. Le module rappelle lui-même qu’un profil de coque différent demande un dessin dédié et qu’un ajustement n’est pas une validation artistique. [S2]

Ces fonctions restent utilisées par le preview, Homeworld, HuntCanvas et le rendu PIT personnalisé. Le module V5 ne les remplace pas automatiquement. Une visualisation legacy peut donc montrer le masque Jungle sur Super sans que le raccord remplisse le contrat V5. Les règles d’assemblage V188 vérifient notamment sockets d’ornements et obstruction du laser ; elles ne certifient pas un raccord de coque entre deux crânes. [S1, S2, S6]

## Matrice exacte des priorités V5

Le tableau suit `resolveHunterPieceFitV5` dans son ordre effectif. Un résultat non `ready` ne fournit jamais d’`asset` utilisable au compositeur ; `candidate` sert à la revue. [S5]

| Priorité | Situation | Résultat et décision |
| --- | --- | --- |
| 0 | Requête invalide : corps/hash absent ou invalide, vue/frame invalide, etc. | `incompatible / invalid-fit-request` ; aucune tentative de réemploi. |
| 1 | Un dessin exact est valide, revu, et satisfait la demande de teinte. | `ready`, stratégie `dedicated` ; il prime sur tout certificat. |
| 2 | Un candidat exact existe mais attend sa revue. | `unreviewed / art-review-required`, stratégie `dedicated` ; aucun repli sur un autre dessin. |
| 3 | Candidat exact invalide, masque matériel manquant pour une teinte, conflit de pièce/slot, ambiguïté ou autre erreur bloquante V3. | Le diagnostic V3 est conservé ; aucun réemploi ne contourne l’erreur. Une pièce logique absente reste `missing / piece-not-registered`. |
| 4 | Aucun exact utilisable, uniquement pour les motifs `morph-not-declared`, `body-morph-or-anatomical-side-mismatch` ou `view-pose-state-frame-not-produced`. | Examen des seules preuves dont la cible correspond exactement à la requête. |
| 5 | Plusieurs preuves correspondantes aboutissent à `ready`. | `incompatible / ambiguous-reviewed-reuse` ; aucune sélection arbitraire. |
| 6 | Une seule preuve aboutit à `ready`. | `ready`, stratégie `reused` ; elle prime sur les autres preuves obsolètes ou brouillons. |
| 7 | Aucune prête, plusieurs tentatives non revues. | `incompatible / ambiguous-reuse-candidate`. |
| 8 | Aucune prête, une seule tentative non revue. | `unreviewed` ; motif de revue de la source, ou `reuse-proof-not-reviewed` pour une preuve brouillon avec source déjà prête. |
| 9 | Tentatives correspondantes présentes mais toutes en échec. | Premier diagnostic d’échec conservé dans l’ordre fourni ; aucune image équipée. |
| 10 | Aucune preuve correspondante et cadrage/pose/état/frame non produit. | `missing / view-pose-state-frame-not-produced`. |
| 11 | Aucune preuve correspondante et raccord corps/morphologie/côté absent. | `adaptation-required / adaptation-or-reviewed-reuse-required`. |

### Ce qu’une preuve doit réellement verrouiller

Une preuve lie l’asset source à sa version, son chemin, son SHA-256, ses dimensions, son offset, son éventuelle provenance miroir et son masque de matière exact. Elle lie les corps source et cible à leurs **ID, version, SHA-256 et dimensions**. Elle conserve pièce, slot, vue, pose, état, frame, côté anatomique et couche. La morphologie cible doit être déclarée par la pièce. Une déclaration générale dans `compatibleMorphs` ne suffit jamais. [S4, S5]

Le seul placement autorisé est une **translation entière**, sans débordement de la toile cible. Aucun miroir, rotation, étirement ou redimensionnement n’est admis par le certificat. La source doit elle-même être `ready` selon V3. Pour une recoloration, son masque RGB de matériaux doit viser exactement la révision du dessin. Une révision de source, de corps ou de masque rend la preuve obsolète ou non correspondante. [S4, S5]

Le statut `art-reviewed` exige une identité de relecteur, une trace de revue et six contrôles positifs : silhouette, ancres, dégagement des articulations, occultations, alignement des matières et échelle native. Ces champs enregistrent une revue ; le résolveur ne regarde pas les pixels à la place du relecteur et ne certifie pas la fidélité au lore. L’objet source n’est pas réécrit : le compositeur doit utiliser le `placement` cible retourné pour un réemploi. [S5]

## Production et vérifications encore nécessaires

1. **Fixer les corps de référence** Classic et Super, à la perspective et à la pose retenues, puis enregistrer leurs dimensions, versions et hashes réels. Un master équipé aplati ne doit pas être promu silencieusement en corps nu d’alignement.
2. **Dessiner le masque sur chaque corps concerné**, en conservant le modèle Jungle Hunter, puis exporter son calque transparent sans changement d’échelle et avec l’offset exact. Si le dessin original épouse réellement le second corps, documenter sa revue de réemploi au lieu de créer un doublon.
3. **Produire les masques de matière** pour ces révisions précises et vérifier alpha, bords occupés, yeux, mandibules, dreads, émetteurs, occultations et articulations aux poses concernées.
4. **Revoir et enregistrer chaque contexte** utile : vue, pose, état, frame, côté et couche. Une validation frontale ne couvre pas automatiquement les profils, le dos, la plongée ou les contextes FPS.
5. **Raccorder les renderers au choix validé** quand les assets existent, puis vérifier les vues en jeu. Préserver les IDs logiques, les couleurs et les skins ; réserver les IDs d’assets aux dessins et à leurs révisions.

À ce stade, ne pas annoncer : « masque Super produit », « compatible tous gabarits », « calque détachable validé », « fidélité 1:1 », « tous les renderers migrés V5 » ou « certificat de réemploi réel ». Les résultats des tests de contrat ne changent aucun de ces états artistiques.

## Sources de code relues

- **[S1]** `app/game/hunterVisuals.ts` : `hunterMaskRigPath`, `hunterMaskRigPlacement`, `hunterMaskFitV1`, `hunterMaskMatrixV1` ; `app/game/biomaskCatalogueV62.ts` ; `app/game/data/biomaskSocket.json` ; recherche des appels dans `HunterRigPreview.tsx`, `HomeworldModularHunter.tsx`, `homeworldTraversalAvatarV246.ts`, `HuntCanvas.tsx`, `pitPersonalFighterArt.ts`.
- **[S2]** `app/game/biomaskFitProfilesV1.ts` ; `app/game/data/biomaskFitCatalogueV1.json`.
- **[S3]** `app/game/hunterMorphologyProfilesV185.ts` : profils, préfixes et `hunterPartMatchesMorphologyV185`.
- **[S4]** `app/game/hunterAppearanceViewsV3.ts` : enregistrement des corps, masque matériel, résolution stricte et `JUNGLE_HUNTER_MASTERS_V3` ; fichiers de `public/game/assets/jh87-standard-v3/masters`.
- **[S5]** `app/game/hunterAppearanceFitV5.ts` : contrat de preuve, validation, priorités et conservation de `choices`.
- **[S6]** `app/game/hunterAssembliesV188.ts` : contrats d’assemblage et validation des ajouts de masque.
- **[S7]** `tests/hunter-appearance-fit-v5.test.mjs` : assets et certificats préfixés `fixture`, sans ressource de production enregistrée.
