# The Isles — lot AI : chasseur d'entraînement branché, recettes jouées des lots AE, AF et AG (19 décembre 2026)

Story : ISLES-LOT-AI. Branche `claude/isles-lot-ai-entrainement-recettes-1219`.

## 1. Le chasseur d'entraînement (I-IA-15) dans le jeu

### D'où l'on part

Le lot AF a écrit le chasseur d'entraînement (`islesReverseHuntTrainingV1.ts`, trois niveaux dans
`islesReverseHuntTrainingV1.json`) sans le brancher : le moteur local de la Chasse inversée ne reçoit aucune entrée
pour un humain (`ISLES_LOT_AF_BOUCHER_IA_20261219.md`, « Limite importante »). Cette limite tient toujours.

### Ce qui est branché

Une **partie d'observation** dans la Chasse inversée locale : sous « Lancer la chasse », trois boutons « Observer ·
Jeune-sang / Chasseur / Ancien ». Le chasseur du niveau choisi joue contre l'escouade du moteur, sur la carte et la
graine choisies ; la vue suit le chasseur.

- **Hôte** : `app/game/isles/islesReverseTrainingHostV1.ts`, textes et réglages dans
  `app/game/data/islesReverseTrainingHostV1.json`. `IslesModeV1.tsx` l'appelle en quelques points (liste au § 6).
- **Le pas** : `(trainer?.step ?? stepReverseHuntV1)(…)`. L'hôte ignore les entrées du joueur, demande sa décision au
  module du lot AF, puis laisse le moteur jouer. Un test compare 800 pas par niveau avec `stepReverseTrainingV1` : même
  partie, à l'identique, alors que le « joueur » martèle toutes ses touches.
- **Les touches** : seules R (tourner la vue) et V (zoom) passent (`observerKeys`) ; Échap ouvre toujours la pause. Les
  actions du HUD sont verrouillées (`actionLocked`), la vue reste au-dessus du chasseur (une autre vue imposerait son
  cap au chasseur).
- **HUD** : une ligne « Entraînement · (niveau) · (ce qu'il fait) · (n) à portée de masque (x m) »
  (`data-isles-training`). Elle dit le fait, pas une intention prêtée : ce que le chasseur fait et ce que son niveau lui
  donne à percevoir.
- **Sans niveau, rien ne change** : `createIslesReverseTrainingHostV1(undefined)` rend `null`, la Chasse inversée
  ordinaire appelle `stepReverseHuntV1` comme avant (rejoué au navigateur : W déplace le chasseur de 4,4 m).
- **Sauvegarde** : rien n'est écrit. `islesSaveV1.ts` n'est pas touché.

### Le code en ville (ajout de ce lot)

À la lecture du moteur : un coup de lame qui ne trouve aucun humain de l'escouade, ou un tir dont la cible est
masquée, retombe sur une personne de la ville (`cityTargetAhead`). Le module du lot AF ne regarde que l'escouade.
L'hôte retient donc la lame et le canon tant qu'une personne **sans arme** de la ville, ou un **enfant** quoi que dise
la donnée, est dans la portée (× 1,15) et le cône de l'arme (`islesReverseTrainingCityGuardV1`, `cityGuard` dans le
JSON). Test : une partie entière à Calder par niveau, aucune faute de ville, aucun enfant touché à aucun pas. Ces
parties ne disent pas si la garde a servi : le nombre de coups retenus (`retenus`) n'y est pas relevé.

### Ce que ce branchement n'est pas

Ce n'est **pas** le « côté humain » jouable de la Bible : le joueur regarde, il ne tient pas un humain. Le rendre
jouable demande une entrée humaine dans `islesReverseHuntV1` (`stepHumans`), une vue et un HUD d'humain : hors de ce
lot. À valider : garder cette partie d'observation comme première marche, ou attendre l'humain jouable.

## 2. Embuscade : cause trouvée au navigateur, règle corrigée

**Constat joué.** Descendu du perchoir, à 0,2 s, embuscade encore armée, un coup de lame sur un soldat qui ne voyait pas
le chasseur : dégâts ordinaires (30), aucune ligne « Embuscade d'en haut ».

**Cause.** `perceives` (`islesPeopleV1.ts`) : à moins de `nearMeters` (3 m), une personne voit le chasseur sans cône de
vue. Une lame porte en deçà : au pas suivant l'arrivée du chasseur, la proie le « voit », et la règle du lot AE (« sur
une personne qui ne voit pas le chasseur », lue à l'impact) ne tient jamais pour une lame.

**Correction** (petite, réversible par la donnée) : `perchoir.frappe.vueAuDepart: true` dans
`islesLevelDesignPlayV1.json`. Une fois le perchoir quitté, le regard qui compte est celui du **dernier pas passé sur
le perchoir** (l'hôte garde qui le voyait). Tirée du perchoir, la frappe garde le regard du moment. À `false`, la règle
du lot AE revient telle quelle. Le module pur n'est pas changé ; l'hôte reçoit l'identité de la proie (un argument de
plus, facultatif). Six tests.

**Conséquence à valider** : une proie qui voit le chasseur arriver pendant les 4 s du bond est tout de même surprise,
si elle ne le voyait pas en haut.

## 3. Ce qui a été joué dans le navigateur

Recette : `scripts/qa-isles-lot-ai-20261219.mjs` (esbuild, Chromium sans écran, rendu logiciel). Preuves :
`production/qa/evidence/isles-lot-ai-20261219/` (`verification.json`, 19 captures ; `verification-alarme.json` pour
l'alarme, voir ci-dessous). Aucune erreur de page ni de console.

| Cas | Résultat | Ce que l'état dit | Ce que la capture montre |
|---|---|---|---|
| Alarme d'un lieu | **joué** | Caméras du portail de Halcyon Cay : alerte 0 → 1, ligne « Caméras du portail… · alerte 1 » ; deuxième sonnerie 12,2 s de jeu plus tard (alerte 3) | la ligne au journal, « Alerte 1 », « Renforts : 3 (armée) », la carte du Bio-mask ; aucun garde dans le cadre |
| Frappe d'embuscade | **joué après correction** | Fanal de l'embarcadère (9 m), garde de sécurité privée qui ne voyait pas le chasseur : ligne « Embuscade d'en haut · Fanal de l'embarcadère », vie 110 → 65 (45 = 30 × 1,5) | le chasseur dans les arbres, « garde de sécurité privée touché » ; la ligne d'embuscade a déjà quitté le journal à l'image, le garde est caché par les arbres |
| Appel du vaisseau | **joué** | sortie « Bateau privé vers Verdant », touche Y : refus sans repaire, puis « Vaisseau appelé : il se pose dans 45 s », posé sur place, embarquement, arrivée à la grotte de Verdant (6,4 km) | le panneau « Vaisseau du chasseur » et sa destination ; le vaisseau lui-même n'est pas visible (panneau devant) |
| Marques sur la carte | **joué, lisibilité insuffisante** | les neuf marques attendues de Halcyon Cay sont dans la carte, bons tons ; à Verdant, celles de Verdant seulement | sur la carte de tout l'archipel, elles tiennent dans 50 px et passent sous les primes et le cordon : on lit des fragments (« Ex », « …privée, vers Verdant ») |
| Chasseur d'entraînement | **joué** | Jeune-sang : patrouille, approche, trophée, lame ; abattu à 42 s. Chasseur : patrouille, approche, plasma, lame, duel ; victoire à 65 s, 7 coups, 5 tirs. Aucune faute. touches du joueur pressées deux fois (dont C) : le Jeune-sang ne se camoufle jamais | menu avec les trois boutons ; ligne d'entraînement sous la barre ; humains étiquetés ; écran d'issue. Nuit et pluie : image sombre, le Chasseur camouflé se devine à peine |

Précisions honnêtes :

- **Alarme.** Le chenil (`hc-chenil`) n'a personne à 70 m dans cette partie : la recette passe aux caméras du portail.
  Le passage complet a mesuré 10,5 s entre deux sonneries parce que la première heure était lue après la capture ; la
  mesure corrigée (`verification-alarme.json`) donne 12,2 s pour 12 s écrits. `verification.json` garde l'échec de la
  première mesure (`delaiTenu: false`).
- **Embuscade.** Le facteur 1,5 n'est pas mesuré sur la même personne : le second coup n'a pas porté. Il se déduit du
  coup ordinaire de la même arme mesuré avant correction (30). Le chasseur est porté derrière la proie par le crochet
  `place` : le bond du perchoir n'est pas joué. Sur les six perchoirs de Halcyon Cay, cinq sont tenus, un seul a des
  gens armés chargés autour ; les toits du manoir (`hc-toits`) ne sont pas tenus par un largage à 80 m.
- **Vaisseau.** Le repaire de Verdant est donné comme découvert par `profilePatch` ; l'embarquement passe par le crochet
  `bibleCommand`, pas par un clic. L'aven de Halcyon Cay n'est pas une destination (`ship: false`).
- **Entraînement.** Deux niveaux joués sur trois (l'Ancien ne l'est que par les tests), sur Verdant, graine 61330.

## 4. Défauts vus et laissés

1. **Marques de la grille illisibles** sur la carte de l'archipel (voir tableau). Piste : une carte de l'île, ou un
   tri des étiquettes. Non fait : c'est un choix d'affichage.
2. **Ligne d'extraction figée** : vaisseau posé, la carte de contexte dit encore « Y : appeler le vaisseau » alors que
   le journal dit « Y pour monter à bord ».
3. **Parties d'entraînement très courtes** : environ une minute sur Verdant pour une partie prévue sur quinze. Le
   Jeune-sang prélève un trophée avec deux humains armés à portée, et tombe. Réglages du lot AF, non touchés.
4. **Alerte en tombant sur un perchoir** : le largage de la recette est vu (« Signalé : alerte 1 ») sur le fanal.

## 5. Valeurs et textes nouveaux à valider

- `islesReverseTrainingHostV1.json` : `observerKeys` (R, V) ; `cityGuard.margin` 1,15 ; textes du menu et du HUD ;
  libellés des neuf intentions (« fait le tour des repères », « approche un humain armé », « aux lames », « au canon »,
  « prélève un trophée », « rompt le contact », « en duel », « arme sa charge », « attend »).
- `islesLevelDesignPlayV1.json` : `perchoir.frappe.vueAuDepart: true`.
- **Culture yautja** : les textes ont été écrits sobres, bornés au fait (ligne 27 de la fiche) et sans formule
  d'honneur. Ils n'ont pas été passés rubrique par rubrique à `RELECTURE_DES_CREATIONS.md`. Le chasseur d'entraînement
  n'a ni nom ni clan : la première question de la fiche (« Qui est ce Yautja ? ») reste sans réponse.

## 6. Fichiers

- Nouveaux : `app/game/isles/islesReverseTrainingHostV1.ts`, `app/game/data/islesReverseTrainingHostV1.json`,
  `tests/isles-lot-ai-entrainement-hote.test.mjs` (9 tests), `tests/isles-lot-ai-embuscade-depart.test.mjs` (6 tests),
  `scripts/qa-isles-lot-ai-20261219.mjs`, `production/qa/evidence/isles-lot-ai-20261219/`, ce document.
- Modifiés : `app/game/IslesModeV1.tsx` (25 lignes ajoutées, 9 remplacées), `islesLevelDesignPlayHostV1.ts`,
  `islesLevelDesignPlayV1.ts` (un champ facultatif), `islesLevelDesignPlayV1.json`.
- `IslesModeV1.tsx` : un import ; le champ `training` du HUD ; la propriété `training` passée du menu au jeu (six
  lignes longues retouchées) ; la création de l'hôte ; la garde des touches ; la garde de la vue ; le verrou des
  actions ; le pas ; la ligne du HUD ; le crochet de recette `training` ; le menu ; l'identité de la proie à la frappe.

## 7. Vérifications

- **Tests** : `node --test tests/isles-*.test.mjs` : 2388 tests, 2380 réussis, 8 échecs : le nombre de la base connue, aucun dans les fichiers de ce lot.
  Les tests du branchement ont été écrits avant le code.
- **Source** : `npx eslint --max-warnings=0` sur les fichiers touchés : aucun message.
- **Types** : `tsc` non lancé dans ce lot (lancé à part).
- **Navigateur** : § 3. **Performance** : non mesurée (rendu logiciel). **Revue artistique** : non faite.
- Multijoueur, voix, seuils et budgets des recettes V277 : non touchés.
