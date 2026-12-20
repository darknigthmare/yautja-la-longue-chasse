# The Isles — lot AP : la lame et le tir contre Hale, le plan de chasse des îlots, l'invite d'épreuve (20 décembre 2026)

Story : ISLES-LOT-AP. Branche `claude/isles-lot-ap-lame-plan-ilots-1220`. Suite directe de
`ISLES_LOT_AO_HALE_TOUCHES_20261220.md` (décisions ouvertes 3, 6 et 7, et « tir F : cause non établie »).

## Note d'avancement

| Objectif | État | Preuve |
|---|---|---|
| 1a. Lame à 22 ou 30 | **cause prouvée, règle écrite, rien changé** | `huntSystems.ts:347`, `data.ts:31` et `:53` ; test « lame 22 ou 30 » ; `fight.lame` |
| 1b. Tir F à 0–1 touche sur 8 | **cause prouvée (ce n'était pas un tir), rien changé** | `islesEquipmentV268.ts:360`, `data.ts:60` ; test « tir F, lance en main » ; `fight.lancer` |
| 1c. Tir du canon plasma contre Hale | **mesuré** ; pas de défaut net trouvé, rien changé | `fight.tir` |
| 1d. Dégâts reçus non attribués | **attribués par source et par auteur** (lecture seule) | `fight.degatsRecus` : 0 point non attribué |
| 2. Plan de chasse sur un îlot | **défaut reproduit, corrigé** ; dépend du lot AN, absent de cette branche (voir réserve) | tests « terre d'une zone », « plan d'un îlot », « hôte » ; `ilot.plan` avant/après |
| 3. Invite d'épreuve pendant un combat de boss | **défaut reproduit, corrigé** | tests « invite d'épreuve » ; `fight.invite` avant/après |

## 1. Le combat de Hale

### 1a. La lame à 22 ou 30 : deux armes, pas un hasard

**Cause prouvée.** Le chasseur de la recette tient le combistick (lance). La frappe (E) part de l'arme de mêlée de l'arme
tenue (`islesMeleeWeaponForV283`, `islesEquipmentV268.ts:173`) ; pour la lance, `hunterMeleeWeaponFor`
(`app/game/systems/huntSystems.ts:347`) rend les lames de poignet dès que la lance n'est plus en main (`ammo` à 0). La
lance vaut 30 (`app/game/data.ts:53`), les lames de poignet 22 (`data.ts:31`), l'armure de la recette multiplie par 1.
Une lance lancée reste au sol (`recovery: "pickup"`, `huntSystems.ts:276`) et se ramasse en passant à moins de 1,6 m
(`islesEquipmentV268.ts:448`). La recette du lot AO lançait la lance avec F, puis frappait Hale à 1,1 m : tant que la
lance gisait à plus de 1,6 m, 22 ; dès que le placement le faisait passer dessus, 30. D'où « 22, 22, puis 30 » et
l'absence de lien avec la phase ou la pièce.

**Mesure (recette, coup par coup, avec l'arme lue dans l'équipement au moment de la touche).** Lance au sol, chasseur
tenu à plus de 3 m d'elle : 6 coups sur 6 à 22, arme `wristblades`, 0 lance. Chasseur posé sur la lance : 1 lance en
main. Puis 30 à chaque coup, arme `combistick` (un coup à 18 : le reste de l'arme d'épaule de Hale). Même résultat au
passage « avant » (22 ×5 et un reste de 10, puis 30 ×5). Tous les coups sont des coups légers de rang 0 : les coefficients
d'enchaînement (`huntMeleeCombat.ts:137`, ×1, ×1,12, ×1,38) ne jouent pas à la cadence de la recette.

**Rien n'est changé** : c'est une règle voulue (« une arme rituelle précise qui doit être récupérée », `data.ts:48`).
**Lisibilité** : le compteur de l'arme en bas à droite passe de « COMBISTICK 1 » à 0 quand la lance est lancée (vu à 1
sur `3-combat-invite.jpg`, lance ramassée) ; il ne dit pas que la frappe passe aux lames de poignet, et les mains
gardent l'identité « combistick » (`firstPerson().hands.weaponId`). Aucun retour existant ne nomme l'arme de frappe :
consigné, décision ouverte 1.

### 1b. « Le tir F touche 0 à 1 fois sur 8 » : un seul lancer, sept refus

**Cause prouvée.** Avec la lance en main, F la lance. Il n'y en a qu'une (`ammo: 1`, `data.ts:60`). Les F suivants sont
refusés par `islesEquipmentV268.ts:360` (« Énergie, endurance ou munitions insuffisantes. ») : aucun projectile ne
part. Les variantes B, C et D du lot AO (visée K, 5 m, cap suivi) ont toutes été jouées sans lance : elles ne pouvaient
pas toucher. Ce n'est ni la hauteur, ni l'emprise de Hale, ni une esquive.

**Mesure.** Cinq F à 12 m : lance 1 → 0 au premier, puis 0 → 0 avec le message de refus aux quatre suivants, la lance
« au sol » dans la liste des projectiles. Passage « après » : le lancer manque (0 touche, lance tombée à 13,9 m du
chasseur, derrière Hale). Passage « avant » : il touche (30 sur l'arme d'épaule). Soit 0 ou 1 touche, comme au lot AO.
Test sans navigateur : 8 F sur une cible immobile à 12 m, un lancer, une touche à 30, sept refus.

### 1c. Le vrai tir : le canon plasma (touche U, puis F)

Mesuré pour la première fois (les lots AM et AO n'ont jamais changé d'arme). Dénivelé chasseur–Hale : 0 m à chaque tir.

| Réglage | Passage « après » | Passage « avant » (mêmes sources pour le tir) |
|---|---|---|
| Cap réglé sur Hale avant F (maintenu 450 ms), 8 pressions | 6 partis, **0 touche directe** (une éclaboussure à 4,3) ; 2 refus faute d'énergie | 6 partis, **3 touches** (67,3 ; 61,7 ; 65,4) |
| K maintenu (verrouillage du masque), 8 pressions | 5 partis, **2 touches** (60,8 ; 59) ; 3 refus | 4 partis, **2 touches** (60,8 ; 44,8) ; 4 refus |

**Lu dans le code, sans défaut net.** L'emprise de Hale est bien celle de ses données (`hitRadius` 0,9 m, passé à la
cible par `islesSessionSubjectsV268.ts:45`, utilisé par `islesEquipmentV268.ts:474`). Sans visée, le tir part à plat
dans l'axe du chasseur (`islesEquipmentV268.ts:370`, direction `y: 0`) ; ici le dénivelé est nul, la hauteur n'est pas
en cause. Hale se déplace de 1,4 à 4,6 m entre le cap et l'arrivée du tir : il tourne autour du chasseur et fait un pas
de côté quand le chasseur tire (`threatened`, `islesBossV1.ts:389`, règle écrite du lot ISLES-IA-ANIM). Le tir chargé
coûte assez d'énergie pour être refusé après 4 à 6 tirs. **Rien n'est changé.** *Hypothèse, non prouvée* : les ratés sans
visée viennent du délai entre le cap posé par la recette et le départ du tir (450 ms de charge, puis environ 0,5 s de
vol), pas du jeu ; la recette ne suit pas Hale pendant la charge. *Non vérifié* : le tir à plat sur un terrain en pente
(le glacier est plat là où Hale combat).

### 1d. Les dégâts reçus : tout est attribué

**Avant** : le registre du lot AO ne recevait que Hale et le froid ; 77 à 79 % restaient sous « autre ».
**Lot AP** : chaque ligne `living.health -=` du mode passe par `recordIslesDamageV1` (17 lignes, dont les 2 du lot AO ; test « branchement »),
avec sa source et, quand elle est connue, son auteur (`detail` : espèce de la bête, type de la personne, boss). Sources
(`islesInteractPriorityV1.json`, `damageSources`) : boss, froid, bete, humain, chasseur, chute, eau, infestation,
evenement, suite, autre. La valeur retirée est celle d'avant : le registre compte, il ne change aucune règle.

| Source (combat, chasseur à 160 points) | Après (55,6 s, 11 soins) | Avant (49,7 s, 8 soins) |
|---|---|---|
| Hale (`boss:hale`) | 362 en 25 coups (37 %) | 328 en 21 coups (35 %) |
| Ours polaire (`bete:ours-polaire`) | **611 en 13 coups (63 %)**, 47 par coup | **611 en 13 coups (65 %)** |
| Froid | 0 | 0 |
| Non attribué | **0** (961 vus par la recette, 973 inscrits) | **0** (939 / 939) |

**Cause prouvée** du « reste » du lot AO : un ours polaire (le journal : « Roi-des-Glaces », « Un ours polaire a flairé le
sang et remonte votre piste »). Il donne près des deux tiers des points reçus. L'équilibrage n'est pas touché (décision
ouverte 2). L'écart de 12 points au passage « après » (le registre compte plus que la recette n'a vu) : *supposé*, un coup
tombé entre deux lectures de la recette autour d'un soin par crochet ; non vérifié. La recette borne le non-attribué à 5 %.

## 2. Le plan de chasse sur un îlot

**Défaut reproduit** (passage « avant », grille du lot AN en place) : sur l'Îlot du Navigateur, la ligne de contexte lit
« Perchoir · Statue du Navigateur · 18 m · vue sur Îlot du Navigateur · embuscade prête », mais la touche M n'ouvre aucun
plan (`ilot.plan` : `null`). Cause : `islandOfZone` de `islesLevelDesignPlayHostV1.ts` ne listait que les zones des
quinze îles ; la zone « NV.1 » n'avait pas de terre, `carte()` rendait `null` et `marques()` une liste vide.

**Correction.** `islesLevelDesignPlayLandOfZoneV1(inputs, points)` : les quinze îles, puis toute terre sur laquelle un
point de la grille est posé, avec toutes ses zones. `islesLevelDesignPlayLandAtV1` : la terre sous un point du monde
(même règle qu'avant : l'ancre la plus proche). L'hôte s'en sert pour `carte()` et `marques()`. Aucune liste d'îlots
n'est écrite dans le code : ce sont les points de la grille qui font foi (donc `ilots.roles` du lot AN). Une terre sans
point posé garde « pas de plan ».

**Mesure « après »** : plan dessiné, terre `navigator`, dans l'écran ; marques « 1 Perchoir · Statue du Navigateur · 4 m
NO » et « 2 Extraction · Débarcadère · 593 m O », légende « Perchoirs 1 · Extractions 1 », chasseur dans le cadre.

**Réserve (à lire).** Le lot AN (`islesLevelDesignPlayLandsV1`, `ilots.roles`) n'est **pas** dans cette branche : il
est arrivé sur codex (#411) pendant le lot, et rien n'a été fusionné ici. Sans lui, l'hôte ne pose aucun point sur les
îlots et le plan n'y est pas dessiné (comportement inchangé). La recette lit donc, à la construction du bundle
seulement, les cinq fichiers sources du lot AN dans git (commit `b9b72b0a9b`, fichiers que ni AO ni AP ne touchent) ;
rien n'est écrit sur disque, et le rapport le dit (`lotAN`). Une fois AN dans l'arbre, la recette n'y recourt plus.
Les tests du lot construisent les points des îlots par la règle de la grille (`islesLevelDesignPlayIslandPointsV1`) et
passent avec ou sans AN ; le test « hôte » exige des îlots dans l'hôte dès que `ilots.roles` est dans les données.
**Non vérifié** : la suite de tests et la recette sur l'arbre réellement fusionné avec AN.

## 3. L'invite d'épreuve pendant un combat de boss

**Défaut reproduit** (« avant ») : « G : commencer l'épreuve … » lue à l'écran 99 fois sur 437 lectures pendant que Hale
combat, alors que G ne lance plus d'épreuve (lot AO).

**Correction.** Entrée `trialOffered` de l'hôte de la suite (`islesBibleSuiteHostV1.ts`) : à `false`, l'invite n'est pas
écrite et G ne lance rien ; l'anneau de départ reste dessiné, une épreuve déjà lancée continue. Le mode passe la même
valeur que pour la touche (`gTrial`, `islesInteractAmbientV1`, règle `trialDuringBossFight`) : l'invite et la touche ne
peuvent plus diverger. Absente, l'entrée vaut « offerte » (règle d'avant). L'ennemi de la traque (`ISLES_HUNTER_ENFORCER`)
n'est pas un combat de boss au sens de cette règle (inchangé, lot AO).

**Mesure « après »** : 0 lecture sur 473 pendant le combat.

## Mesures du navigateur

Recette `scripts/qa-isles-lot-ap-20261220.mjs`, 960×540, SwiftShader. Deux passages : `QA_AVANT=1` (corrections 2 et 3
défaites à la construction, rien écrit sur disque) et la branche. Preuves :
`production/qa/evidence/isles-lot-ap-20261220/` (`verification-avant.json`, `verification.json`, captures ; « avant »
préfixées `avant-`). La recette sort en code 1 si une vérification échoue ou si la page lève une erreur.

- « après » : **14 vérifications, 14 réussies, 0 échec**, aucune erreur de page, code 0.
- « avant » : **11 vérifications, 11 réussies, 0 échec** (dont `defautPlanReproduit`, `defautInviteReproduit`), code 0.

**Joué par des touches du jeu** : M, G (registre, lu au premier G), F, U, K maintenu, E. **Assisté par crochets** :
missions précédentes marquées faites, déplacements et distance tenue à Hale, pose du chasseur sur la lance tombée, cap
du chasseur, soin sous 60 % de vie (11 et 8 fois), toutes les lectures. Ce n'est pas un combat joué à la main.

**Captures regardées** : `1-plan-ilot-navigateur.jpg` (carte ouverte ; à gauche le panneau « PLAN DE CHASSE » avec le
perchoir nᵒ 1 et l'extraction nᵒ 2, la légende et les deux lignes proches ; le plan lui-même est presque vide de
relief, l'îlot tenant dans un coin du cadre de 600 m que l'extraction impose). `3-combat-invite.jpg` (Frost Isle, Hale
« L'armure brisée 59 % », cinq lignes de contexte en bas à gauche, **aucune ligne « G : commencer l'épreuve »**,
compteur « COMBISTICK 1 »). `avant-3-combat-invite.jpg` (à cet instant Hale est déjà à terre et l'invite n'est pas à
l'image : la preuve du défaut est le compte 99/437, pas cette capture ; un ours est visible en bas à droite). Les
autres captures n'ont pas été regardées.

## Fichiers

- Nouveaux : `tests/isles-lot-ap-lame-plan-ilots.test.mjs` (12 tests), `scripts/qa-isles-lot-ap-20261220.mjs`,
  `production/qa/evidence/isles-lot-ap-20261220/`, ce document.
- Modifiés : `app/game/IslesModeV1.tsx` (17 pertes de vie inscrites au registre avec leur source, dont 15 nouvelles, `trialOffered`),
  `app/game/isles/islesInteractPriorityV1.ts` (`detail` du registre, paramètre `who`),
  `app/game/data/islesInteractPriorityV1.json` (`damageSources`), `app/game/isles/islesBibleSuiteHostV1.ts`
  (`trialOffered`), `app/game/isles/islesLevelDesignPlayHostV1.ts` (terres de la grille),
  `tests/isles-lot-ao-hale-touches.test.mjs` (deux assertions suivent le lot : la liste des sources s'allonge, la ligne
  du mode porte `trialOffered` ; aucun test retiré ni sauté).
- Non touchés : valeurs de Hale (`islesBossesV1.json`), armes et tir (`islesEquipmentV268.ts`, `huntSystems.ts`,
  `data.ts`), bêtes et froid, `islesReverseHuntV1.json`, seuils et budgets V277, fichiers du lot AN.

## Vérifications

- **Tests** : `node --test tests/isles-*.test.mjs` : 2 468 tests, 2 460 réussis, 8 échecs, ceux de la base connue
  (fichiers absents de l'extraction partielle). Les tests des sujets 2 et 3 et du registre ont été écrits avant le code
  et ont échoué d'abord (7 échecs sur 12) ; les deux tests des armes (1a, 1b) décrivent une règle en place et passaient
  d'emblée.
- **Source** : `npx eslint --max-warnings=0` sur les fichiers du lot : aucun message. **Types** : `tsc` non lancé.
- **Navigateur** : voir ci-dessus. **Performance**, **revue artistique**, **mobile** : non faites.

## À trancher (décisions de l'utilisateur)

1. **Dire quelle arme frappe** : lance lancée, la frappe passe aux lames de poignet (22 au lieu de 30) sans qu'aucun
   texte le dise ; seul le compteur de la lance tombe à 0. Possibilités : une ligne d'équipement au lancer, ou le nom de
   l'arme de frappe dans le cartouche d'arme. Non fait (aucun retour existant à réutiliser tel quel).
2. **L'ours polaire pendant le combat de Hale** : 63 à 65 % des points reçus (47 par coup, 13 coups en 50 s). L'écarter
   pendant le combat, baisser sa part, ou le garder : équilibrage, non touché.
3. **Le canon plasma contre Hale** : 0 à 3 touches sur 6 sans visée, 2 sur 4 ou 5 avec K, et l'énergie manque après 4 à
   6 tirs. Règles écrites (pas de côté de Hale, coût du tir chargé) ; à rejouer à la main avant tout réglage.
4. **Le cadre du plan sur un îlot** : il s'étend jusqu'au débarcadère (593 m), l'îlot n'occupe qu'un coin. Réglage de
   `islesLevelDesignPlayMapV1.json` (`cadre`), non touché.
5. **Recettes des lots AM et AO** : leurs mesures « tir F » sont des lancers de lance ; à relire à cette lumière.
6. **Valeurs de Hale, `islesReverseHuntV1.json`, seuils V277** : non touchés.

## Après la fusion du lot AN dans la branche

La réserve du sujet 2 est levée : le lot AN (#411) est dans codex et codex est fusionné dans cette branche.
Sur cet arbre, sans aucune source lue dans git (`report.lotAN` : « dans l’arbre ») :

- `node --test tests/isles-*.test.mjs` : 2 474 tests, 2 466 réussis, les 8 échecs connus de l'extraction partielle ;
- recette `scripts/qa-isles-lot-ap-20261220.mjs` : 14 vérifications sur 14, code 0, aucune erreur de page ;
- `tsc --noEmit` : aucune erreur dans les fichiers Isles ; eslint sans message sur les fichiers du lot.

Captures relues après ce passage : `1-plan-ilot-navigateur.jpg` (panneau « Plan de chasse », perchoir 1 et extraction 2 ;
l'îlot occupe peu de place dans le cadre, étiré jusqu'au débarcadère à 593 m) et `3-combat-invite.jpg` (Hale à 54 %,
aucune invite d'épreuve).
