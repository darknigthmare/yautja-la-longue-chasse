# The Isles — lot AM : la carte de l'île, le combat de Hale, le trophée « sous le feu » (20 décembre 2026)

Story : ISLES-LOT-AM. Branche `claude/isles-lot-am-carte-hale-1220`. Suite de `ISLES_LOT_AK_GAMEPLAY_20261220.md`
(points 2 et 5 non commencés) et de `ISLES_LOT_AI_ENTRAINEMENT_RECETTES_20261219.md`.

## Note d'avancement (tenue à jour pendant le lot)

| Objectif | État | Preuve |
|---|---|---|
| 1. Marques de la grille lisibles sur la carte (M) | **fait**, joué au navigateur | 15 tests ; scène `carte` : 17 assertions tenues ; captures `1-carte-*` |
| 2. Combat de Hale | **joué de bout en bout et décrit** ; aucun correctif (rien de petit et clair) ; 5 assertions sur 8 tenues | `verification-hale.json`, captures `2-hale-*` |
| 3. `chasseur:aucunTropheeSousLeFeu` | **cause trouvée**, reproduite par test et confirmée au navigateur ; l’assertion d’origine, inchangée, échoue toujours | `tests/isles-lot-am-entrainement-lecture.test.mjs`, `verification-entrainement.json` |
| 4. Perchoirs des îlots dans la grille | **non commencé** | — |

## 1. Le plan de l'île dans la carte

**Constat (lots AI, AK).** La carte (M) montre tout l'archipel : les marques d'une île y tiennent dans 50 px, sous les
primes et le cordon.

**Fait.** Carte ouverte, un panneau « Plan de chasse » à gauche de la carte de l'archipel montre l'île où se tient le
chasseur : un glyphe par marque connue (perchoir, alarme, traversée, extraction), le chasseur, une légende (rubrique et
nombre) et les quatre marques les plus proches, numérotées sur le plan, avec distance et cap.

- Sélection et mise en page : `app/game/isles/islesLevelDesignPlayMapV1.ts` (pur). Valeurs, tracés des glyphes et textes :
  `app/game/data/islesLevelDesignPlayMapV1.json`. Dessin : `app/game/IslesLevelDesignPlayMapV1.tsx` et son CSS (jetons
  `--ih-*` du HUD Bio-mask). L'hôte de la grille reçoit une méthode `carte(maskWorn)`.
- **Règle de connaissance, lue dans la grille et non inventée** : perchoirs posés sur un lieu et extractions sont écrits
  pour l'île (exactement l'ensemble de `islesLevelDesignPlayMarksV1`, vérifié par test sur les quinze îles) ; alarmes et
  traversées sont des lectures du Bio-mask (`islesLevelDesignPlayLineV1` ne les montre que masque porté) : elles
  n'entrent au plan qu'une fois lues par le masque porté (alarme annoncée à 110 m, traversée tenue).
- **Nouveau, à valider** : `connaissance.memoire: true`. Une marque lue reste au plan jusqu'à la fin de la session (rien
  dans la sauvegarde). À `false`, le plan ne montre que la lecture de l'instant.
- Une alarme sabotée, ou « de nuit seulement » en plein jour, reste au plan, estompée, avec son état dans la légende.
- Les anciennes étiquettes « Perchoir · … » / « Extraction · … » de la carte de l'archipel (fragments illisibles) ne sont
  plus posées : le plan les porte. `islesLevelDesignPlayMarksV1` et `marques()` sont gardés (plus appelés par le mode).

**Joué au navigateur** (scène `carte`, 960×540) : Halcyon Cay, neuf marques écrites au plan plus la traversée que le
masque lisait ; glyphes de 18 px, écart minimal entre deux glyphes 20 px ; l'alarme du chenil absente, puis présente
après l'annonce du masque à 70 m, puis gardée de retour à l'embarcadère ; à Verdant, le plan de Verdant seulement.
Défauts vus sur les premières captures et corrigés : panneau placé à droite sous le rail des tiroirs du HUD (déplacé à
gauche) ; glyphe du bord coupé sur une île de 4 km (marge proportionnelle, `margePart`, `bordMin`).

**Réserves.** Le fond du plan est la carte de l'archipel agrandie (un pixel pour 80 m) : il donne la côte, pas le relief.
Mise en page étroite (portrait, mobile) écrite en CSS mais non regardée. Glyphes dessinés en tracés SVG : revue
artistique et relecture « culture yautja » non faites (aucun texte ne prête d'intention à un Yautja).

## 2. Combat de Hale

Quatre passages de la scène `hale`. Le premier et le troisième ont été faussés par la recette elle-même (lecture de la
salle radio, puis gestion de la chute) ; leurs fichiers ont été écrasés. Les chiffres ci-dessous sont ceux du **dernier
passage** (`verification-hale.json`, 78,6 s de combat) ; ceux du deuxième passage (133 s, fichier écrasé) sont cités de
mes relevés quand ils diffèrent.

**Déclenchement (données et code).** `islesMissionsV1.json`, I-MP-08 : rejoindre la station polaire (13.2), lire le
registre de la salle radio (G), puis pas `boss` au glacier (13.3). `IslesModeV1.tsx` pose Hale (`createIslesBossV1`) quand
le pas en cours est ce pas `boss` et que le chasseur est à moins de 200 m du point. Mesuré : Hale est en combat
(`fighting`, phase 0, 600 PV, arme d'épaule 150) dès la dépose à 150 m.

**Ce qui est joué par des entrées du jeu** : G (registre), F (tir), E (lame), G (choix). **Par crochets** : missions
précédentes marquées faites (`profilePatch`), déplacements et distance tenue à Hale (`place`), visée (`actor().facing`),
soin et relève (`calm`). Ce n'est donc pas un combat joué « à la main » : placement et survie sont assistés.

| Fait mesuré | Valeur |
|---|---|
| Salle radio : G au point du pas | 5 essais prennent la motoneige (« Agrippé : le flanc »), le 6ᵉ lit le registre (2ᵉ passage : 4 puis 1) |
| Phase 0, tir F à 12 m | 24 tirs, **1 touche** (30 sur l'arme d'épaule) |
| Phase 0, lame E au contact | 30 par coup, **toujours sur l'arme d'épaule**, jamais sur le corps (600 PV intacts) ; 5 coups la détruisent |
| Phase 1 (« L'armure brisée ») | 30 par coup sur le corps, de 600 à 150 PV (25 %) |
| Phase 2 (« Le vieil homme ») | atteinte ; état `awaitingChoice` ; ligne « E l'achever · G appeler ARGOS · s'éloigner… » |
| Dégâts reçus par le chasseur (160 PV) | **2 543 en 78,6 s** ; 19 soins par crochet |
| Combat reparti de zéro (Hale neuf : 600 PV, arme 150) | **au moins 6 fois**, dont deux en phase 1 (Hale à 540 puis à 270 PV) |
| Coups de lame portés / qui touchent | 54 / 42 |
| Choix par G | dernier passage : **rien** dans les 2,5 s ; 2ᵉ passage : « Les trois fins — ARGOS », cordon qui recule, honneur + 6000 |

Au 2ᵉ passage la lame ôtait 22 par coup (30 au dernier) : écart non expliqué.

**Ce que cela dit, et ce qui reste supposé.**

- *Mesuré* : chaque chute du chasseur remet le combat à zéro (`IslesModeV1.tsx`, « A boss fight lost starts again from its
  first phase »). Sans le crochet `calm`, le combat n'aurait pas été fini dans ces passages.
- *Mesuré* : le combat n'est pas un duel. La capture `2-hale-phase-1.jpg` montre un ours (le journal nomme
  « Roi-des-Glaces », bête légendaire de l'île, puis « un ours polaire a flairé le sang ») au contact, « ENGAGÉ ×2 » ;
  le froid joue aussi (« Gelé : le froid blesse », chaleur à 2 % en fin de combat).
- *Non mesuré* : la part de Hale, des bêtes et du froid dans les 2 543 points. Les attaques de Hale écrites donnent au
  plus 5,6 par seconde en phase 0 et 18 en phase 1 ; la moyenne reçue est de 32 par seconde : le reste vient d'ailleurs.
- *Supposé* : le tir F manque parce que la recette ne règle que le cap, pas la hauteur de visée ; le lot AD dit avoir
  corrigé la géométrie de touche. Non diagnostiqué.
- *Supposé* : au dernier passage, G n'a pas appelé ARGOS parce que la vue de chute était ouverte ou parce qu'une autre
  action de G passait avant (la capture montre « G : commencer l'épreuve “Le glacier” » pendant le combat).
- *Observé, non vérifié* : au dernier passage, I-MP-08 est « done » au profil alors qu'aucun choix n'a été lu.

**Rien n'a été corrigé** : aucun de ces points n'est petit et clair, et les valeurs de Hale n'ont pas été touchées.
Voir « À trancher ».

**Captures regardées** : `2-hale-phase-1.jpg` (Hale et l'ours au contact, lignes « Détruite : l'arme yautja d'épaule »,
« L'armure brisée · 100 % »). Les autres captures `2-hale-*` n'ont pas été regardées une à une.

## 3. `chasseur:aucunTropheeSousLeFeu`

**Cause (reproduite sans navigateur).** La recette du lot AK lit, toutes les 350 ms et après le pas du moteur,
l'intention du chasseur (décidée avant le pas) et sa vie (après le pas), et date le coup à l'instant de sa propre
lecture. `tests/isles-lot-am-entrainement-lecture.test.mjs` rejoue cette lecture sur 18 parties × 7 décalages :

| Niveau | Lectures « trophée » | Signalées par la recette | Coup tombé dans le même pas | Coup daté en retard | Règle enfreinte à sa propre horloge |
|---|---|---|---|---|---|
| Jeune-sang | 0 | 0 | 0 | 0 | 0 |
| Chasseur | 234 | 14 (6 %) | 4 | 10 | 0 |
| Ancien | 1501 | 96 (6 %) | 31 | 65 | 0 |

Deux écarts de mesure, aucun défaut de la règle : (a) le coup tombe dans le pas dont l'intention venait d'être décidée ;
elle est lâchée au pas suivant (vérifié : chaque cas) ; (b) la recette date le coup jusqu'à 350 ms après la règle, et le
chasseur reprend le trophée exactement `trophyCalmSeconds` après le coup : la recette le croit encore sous le feu.
Le taux simulé (6 %) est de l'ordre du 1 sur 13 vu au lot AK.

**Fait.** La vue d'entraînement expose `hurtAt` (l'instant du dernier coup vu par la règle). La recette du lot AM garde
l'assertion du lot AK telle quelle et classe chaque lecture signalée (`regleSavait`, `memePas`, `retardDeLecture`), avec
une assertion distincte `aucunTropheeQueLaRegleSavaitSousLeFeu`. L'assertion d'origine n'est ni modifiée ni retirée.

## 4. Fichiers

- Nouveaux : `app/game/isles/islesLevelDesignPlayMapV1.ts`, `app/game/data/islesLevelDesignPlayMapV1.json`,
  `app/game/IslesLevelDesignPlayMapV1.tsx`, `app/game/IslesLevelDesignPlayMapV1.module.css`,
  `tests/isles-lot-am-carte-marques.test.mjs` (11), `tests/isles-lot-am-entrainement-lecture.test.mjs` (4),
  `scripts/qa-isles-lot-am-20261220.mjs`, `production/qa/evidence/isles-lot-am-20261220/`, ce document.
- Modifiés : `app/game/IslesModeV1.tsx` (import, champ du HUD, lecture du plan, panneau dans la carte, retrait des
  anciennes étiquettes), `app/game/isles/islesLevelDesignPlayHostV1.ts` (`carte`), `app/game/isles/islesReverseTrainingHostV1.ts`
  (`hurtAt` dans la vue).
- Non touchés : `islesReverseHuntV1.json`, valeurs de Hale, seuils et budgets V277, fichiers du monde et de la grille écrite.

## 5. Vérifications

- **Tests** : `node --test tests/isles-*.test.mjs` : 2 439 tests, 2 431 réussis, 8 échecs, ceux de la base connue. Les
  tests du lot ont été écrits en même temps que le module de la carte, pas strictement avant.
- **Source** : `npx eslint --max-warnings=0` sur les fichiers du lot : aucun message. **Types** : `tsc` non lancé.
- **Navigateur** (960×540, SwiftShader) : `carte` 17 assertions sur 17 ; `hale` 5 sur 8 (`tirsTouchent` tient par une
  seule touche ; échouent `sansReprise` et `choixFait`) ; `entrainement` (Chasseur, Ancien) 7 sur 8 : seule échoue
  l'assertion d'origine `chasseur:aucunTropheeSousLeFeu` (2 lectures « trophée » sur 16, toutes deux classées « coup
  daté en retard » : la règle avait vu le coup 4,15 s et 4,08 s plus tôt, la recette le datait 0,40 s et 0,08 s après
  elle). L'Ancien n'a tenté aucun trophée en 400 s : rien n'y est vérifié. Jeune-sang non rejoué. Aucune erreur de page.
  `verification.json` réunit le dernier passage de chaque scène (trois passages séparés, pas un passage complet).
- **Performance** : non mesurée. **Revue artistique**, **mobile** : non faites.

## 6. À trancher

1. `connaissance.memoire` : une alarme ou une traversée lue par le masque reste-t-elle au plan pour la session
   (choisi), seulement à l'instant, ou dans la sauvegarde ?
2. Retrait des étiquettes « Perchoir · / Extraction · » de la carte de l'archipel (une ligne de `IslesModeV1.tsx`).
3. Les glyphes (tracés du JSON) et leurs couleurs.
4. L'assertion `aucunTropheeSousLeFeu` : la garder telle quelle (elle échoue par construction dans environ 6 % des
   lectures « trophée ») ou la lire à l'horloge de la règle (`hurtAt`), comme la nouvelle assertion.
5. Hale : la touche G à la salle radio passe après « s'agripper à la motoneige » ; les bêtes et le froid pendant le
   combat ; la remise à zéro complète à chaque chute ; la lame qui ne touche que l'arme d'épaule en phase 0.

## 7. Non fait

- Objectif 4 (perchoirs des îlots dans la grille) : non commencé.
- Diagnostic du tir F sur Hale ; partage des dégâts reçus par source ; les fins « achever » et « froid ».
- `RELECTURE_DES_CREATIONS.md` non passée rubrique par rubrique.
