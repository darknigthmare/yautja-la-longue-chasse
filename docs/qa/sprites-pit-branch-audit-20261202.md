# Audit de réserve PIT — 2 décembre 2026

Les **99 images de poses** de la PR #236 constituent une réserve utile pour **16 nouvelles identités originales**, encore incomplètes. Elles ne peuvent pas devenir les skins de combattants existants. Cette livraison conserve les preuves et les limites ; elle ne copie aucun sprite, n'ajoute aucun combattant et ne modifie aucun fichier runtime.

Le relevé reproductible des 99 chemins, identifiants, tailles et SHA de blobs est dans [CLAN_WAR_SPRITES_20261202.pit-audit.json](../../production/CLAN_WAR_SPRITES_20261202.pit-audit.json). Malgré le préfixe du fichier de suivi, ces images appartiennent au **PIT / Les Masques Brisés** : elles ne sont pas des unités de guerre de clans intégrées.

## Révisions et sources

- Dépôt : `darknigthmare/yautja-la-longue-chasse`.
- Main audité : `0a56eb56ed0a59a531c86ce228523ef9488e6b88`.
- Source auditée : PR [#236](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/236), commit `9b4927bfa0a4da636adf79023100ee296b6ad967`.
- Le head observé pendant l'audit était `7382256e7e5d8f2580f4f36dbd16b80003d18568` ; ses arbres `public` et `content` étaient identiques à ceux de la source auditée. Cette observation ne qualifie pas les révisions suivantes.
- [Manifeste des poses](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9b4927bfa0a4da636adf79023100ee296b6ad967/content/the-pit/les-masques-brises/poses.v209.json) : blob `67bb85fde48a8753b24f52d2b6470472a2a27140`.
- [Design et contrat artistique](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9b4927bfa0a4da636adf79023100ee296b6ad967/content/the-pit/les-masques-brises/extension.v1.json) : blob `70fd21041f9eb40b94a99606a4ec65f3eb1d9d6b`.
- Arbre `public/game/review/the-pit/les-masques-brises-v1/animations` : `c70cd5aa3481c1d123b7acea8d557cf72a3adbf9`.

Le lot comprend **48 familles de deux dessins** (repos, marche, garde pour chacune des 16 identités) et **une action de trois phases** pour Silex. La description de la PR distingue 75 ajouts de cette passe et 24 poses de boss antérieures dans sa branche empilée. Aucun des 99 fichiers n'est présent dans le main audité ; les 99 SHA sont distincts. Il ne s'agit pas de 99 animations complètes.

## Destination des identités

Le chemin commun est `public/game/review/the-pit/les-masques-brises-v1/animations/<id>/`. Chaque dossier contient `idle_00/01.png`, `walk_00/01.png` et `guard_00/01.png`.

| Identité source | Destination cohérente | Images |
| --- | --- | ---: |
| `lmb-silex` — Silex | Nouveau chasseur PIT ; aucune identité commune avec le chien Silex | 9 |
| `lmb-cendre` — Cendre | Nouveau chasseur PIT | 6 |
| `lmb-brisecroc` — Brisecroc | Nouveau chasseur PIT | 6 |
| `lmb-vigie` — Vigie | Nouveau chasseur PIT | 6 |
| `lmb-eclat` — Éclat | Nouveau chasseur PIT | 6 |
| `lmb-rempart` — Rempart | Nouveau chasseur PIT | 6 |
| `lmb-suture` — Suture | Nouveau chasseur PIT | 6 |
| `lmb-sillage` — Sillage | Nouveau chasseur PIT | 6 |
| `lmb-balafre` — Balafre | Nouveau chasseur PIT | 6 |
| `lmb-herse` — Herse | Nouveau chasseur PIT | 6 |
| `lmb-boss-02` — Le Scelleur | Nouveau boss PIT | 6 |
| `lmb-boss-06` — La Maîtresse des Cendres | Nouveau boss PIT | 6 |
| `lmb-boss-13` — Le Ravisseur | Nouveau boss PIT | 6 |
| `lmb-boss-17` — Le Porte-Masques | Nouveau boss PIT | 6 |
| `lmb-boss-04` — Treuil-Récolteur | Boss machine sur quatre appuis | 6 |
| `lmb-enemy-15` — Brouteur d'écaille | Rencontre de faune quadrupède | 6 |

Ces créations sont décrites comme originales et compatibles avec la continuité du projet. Cet audit ne les certifie pas officielles ou canoniques.

## Correspondance possible, encore conditionnelle

Cette table ne constitue pas un registre runtime. Elle s'applique sous le propre identifiant de chaque nouveau sujet, après qualification des dessins et implémentation du comportement.

| Source | Clip moteur candidat | Limite |
| --- | --- | --- |
| `idle_00/01.png` | `idle`, profil droit | Repos uniquement |
| `walk_00/01.png` | `walk`, profil droit | Marche avant ; ne certifie pas une marche arrière |
| `guard_00/01.png` | `high-guard`, profil droit | Garde debout à qualifier par identité ; aucune garde accroupie ou réaction d'impact certifiée |
| Silex `special_1_00.png` | `pit.stand.technique.lmb-silex-special-1.startup` | Armement de « Pointe de garde » |
| Silex `special_1_01.png` | `pit.stand.technique.lmb-silex-special-1.active` | Estoc |
| Silex `special_1_02.png` | `pit.stand.technique.lmb-silex-special-1.recovery` | Rappel |

Le moteur sait admettre un dessin tenu par phase lorsque le groupe startup/active/recovery est complet et comporte au moins trois dessins distincts préparés. Cette capacité ne crée ni technique ni qualification artistique. La portée, les dégâts et les timings de l'estoc sont encore `to_tune_in_runtime` dans le design.

## Pourquoi aucun raccordement en combat n'est déclaré

1. **Identités absentes.** Aucun des 16 identifiants `lmb-*` n'appartient au `PitFighterId` / `PIT_FIGHTERS` de main. Le prologue actuel ouvre expressément un exercice avec `jungle-hunter` ([source, ligne 50](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/0a56eb56ed0a59a531c86ce228523ef9488e6b88/app/game/PitMasksBrokenPrologue.tsx#L50)). Lui attribuer Silex remplacerait son identité.
2. **Admission inexistante.** Les cinq modules moteur, registre et combat comparés sont byte-identiques entre main et source PR236 ; leurs SHA figurent dans le JSON. Les images sont présentées dans `/pit-lab/expansion`. Une vue de fiche n'établit pas une intégration dans un combat.
3. **Atlas et métriques manquants.** Le manifeste décrit des images 256×384, un sol à `y=366` et un estoc 384×384. Il ne fournit pas un `HunterSpriteAtlas` admissible, des pivots X mesurés, une hauteur de référence du corps ou des durées de lecture. Le corps n'occupe pas toute la hauteur du canevas. Une mise à l'échelle indépendante par pose ferait varier sa taille.
4. **Chemin et statuts distincts.** [Le chargeur](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/0a56eb56ed0a59a531c86ce228523ef9488e6b88/app/game/pitSpriteSheetAnimation.ts#L141) exige une identité enregistrée, des pages admises sous `/game/sprites/` et les statuts appropriés. Les sources sont sous `/game/review/`. [Le contrat d'atlas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/0a56eb56ed0a59a531c86ce228523ef9488e6b88/app/game/hunterSpriteAtlas.ts#L1) réserve `validated` à la revue artistique humaine, distincte du décodage. Aucun statut de cette nature n'est accordé par cet audit.
5. **Orientations et actions incomplètes.** Aucun dessin gauche n'est livré. Le contrat demande de conserver les côtés d'équipement et de produire l'orientation opposée lorsque le miroir fausse les attaches. Le lot ne couvre pas la marche arrière, les sauts, les attaques communes, les impacts, les captures, la chute, le KO et les autres états requis. Le contrat commun comporte 38 actions.
6. **Morphologies à respecter.** Treuil est une machine et Brouteur une faune quadrupède. Leur garde ou leur marche ne justifient pas de les greffer sur les comportements d'un chasseur bipède.

## Preuves et portée de la vérification

L'audit a examiné les arbres et fichiers GitHub aux SHA ci-dessus. Il a vérifié la résolution des 16 identités, les 99 chemins et SHA distincts, l'absence des poses sur main et l'égalité des cinq modules moteur.

Dix images ont été inspectées individuellement : Silex (`idle_00`, `walk_00`, `guard_00`, `special_1_01`), Treuil et Brouteur (`idle_00`, `walk_00`, `guard_00` chacun). La [planche des dix chasseurs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9b4927bfa0a4da636adf79023100ee296b6ad967/docs/art/qa/masques-brises-v209-poses.webp), blob `1df422b7974d49273995fb1df80f8324d456de1b`, a également été inspectée. Les dessins montrent de vraies différences de posture et les identités décrites. Les 89 autres images n'ont pas fait l'objet d'une inspection individuelle par cet audit.

L'environnement d'exécution sélectionné a échoué. Aucun test runtime, parcours de combat en navigateur, contrôle alpha exhaustif ou mesure de performance n'a été exécuté ici. Les 66 tests et 99 décodages Chromium rapportés par la description de PR236 restent des résultats de sa branche ; ils ne sont pas présentés comme une validation reproduite sur main.

Le JSON sépare `artReview.agent=true`, `humanValidated=false`, `canon=false` et `runtimeIntegrated=false`. Les valeurs par défaut des images sont regroupées dans `imageStatusDefaults`. Chaque référence se vérifie dans un clone disposant des objets source avec `git ls-tree -r <sourceSha> -- <chemin>` puis `git cat-file -s <gitBlobSha>`. Aucune image n'a besoin d'être téléchargée pour reproduire le relevé de métadonnées.

## Suite technique

Silex est le premier candidat cohérent pour une tranche de combat : créer son identité originale et sa technique d'estoc, mesurer les ancrages, compléter les orientations et états nécessaires, puis qualifier et raccorder les dessins admissibles dans un combat vérifié. Les autres sujets doivent conserver leur identité et leur contexte propres.

Cette livraison est limitée à ce rapport et au JSON. **0 sprite copié, 0 fichier runtime modifié, 0 identité rendue jouable, 0 validation humaine ou certification canonique.** La réserve reste ouverte ; elle n'est pas comptée parmi les intégrations de guerre de clans achevées.
