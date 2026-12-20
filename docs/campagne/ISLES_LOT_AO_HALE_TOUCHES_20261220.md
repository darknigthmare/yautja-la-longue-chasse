# The Isles — lot AO : le combat de Hale, la touche G, le choix final (20 décembre 2026)

Story : ISLES-LOT-AO. Branche `claude/isles-lot-ao-hale-touches-1220`. Suite directe de
`ISLES_LOT_AM_CARTE_HALE_20261220.md` (section 2, « Combat de Hale »), qui a joué I-MP-08 et relevé des défauts sans les
corriger.

## Note d'avancement (tenue à jour pendant le lot)

| Objectif | État | Preuve |
|---|---|---|
| 1. Choix final / mission close sans choix | **cause établie, reproduite (test et navigateur), corrigée** | tests « défaut 1 » ; `verification-avant.json` (`defautReproduit`) ; `verification.json` (`releveLoinSansChoix`, `choixLu`, `missionCloseApresLeChoix`) |
| 2. Priorité de la touche G | **règle établie, défaut reproduit, corrigé** (véhicule, épreuve) ; la ligne d'invite de l'épreuve reste affichée | tests « salle radio », « priorité », « combat de boss » ; `radio.essais` avant/après |
| 3. Écart de la lame, tir F qui manque | **mesurés** ; lame : cause non établie, rien changé ; tir : voir section 3 | `fight.lame`, `fight.tirs` |
| 4. Part des dégâts reçus par source | **mesurée** (Hale, froid, reste) ; le reste n'est pas attribué bête par bête | `fight.degatsRecus` |

## 1. Le choix final

**Code lu.** Hale à 25 % de vie passe en `awaitingChoice` (`islesBossV1.ts`, phase `disarmed`) ; le pas `boss` de I-MP-08
se clôt alors et la mission passe à son pas `choice`, qui ne se clôt que lorsque le monde rapporte un choix
(`islesMissionsV1.ts`). Trois façons de choisir : G (ARGOS, `IslesModeV1.tsx`), un coup porté (achever), s'éloigner de
`leaveMeters` = 80 m (le froid).

**Cause établie (lecture du code, reproduite par test).** La troisième façon ne regardait que la distance. Quand le
chasseur tombe alors que Hale attend le choix, le combat n'est pas remis à zéro (la remise à zéro ne vaut que pour un Hale
`fighting`) ; le chasseur se relève à sa dernière tanière ou au point d'arrivée (`islesSuite2RespawnV1`), à plus de 80 m :
au pas suivant, la distance vaut « le laisser au froid », le choix est rendu et la mission se clôt, sans que le joueur ait
rien choisi. Pendant la chute, G ne fait rien (le bloc du boss ne tourne que chasseur debout) : c'est voulu.
C'est cohérent avec le dernier passage du lot AM (G sans effet, I-MP-08 « done ») : pendant le combat le chasseur recevait
32 points par seconde et la recette ne le soignait plus une fois Hale à terre. **Supposé, non vérifié** : que ce soit bien
ce chemin-là qui a joué au lot AM (ses fichiers de preuve ne sont pas dans cette extraction).

**Deuxième chemin possible, règle écrite, non changé** : un coup porté à Hale à terre l'achève aussitôt
(`stepIslesBossV1`). Une recette qui frappe encore après la chute de Hale fait le choix « achever » (faute, tribunal).
La recette du lot AO ne presse plus aucune touche une fois Hale à terre.

**Correction.** `IslesBossInputV1.carriedAway` : porté loin de Hale (chute puis relèvement), le chasseur n'a pas « quitté »
Hale ; le choix reste ouvert. Le mode pose le drapeau au relèvement et `islesBossChoiceCarriedAwayV1` le lève dès que le
chasseur est revenu à moins de `leaveMeters` : repartir à pied redevient alors son choix. Aucune valeur de Hale changée.

**Aussi lu, non changé** : le crochet de recette `boss()` rend `null` dès que la mission est close (le boss est retiré) :
la recette du lot AM ne pouvait donc pas lire le choix après coup. Nouveau crochet `bossChoice()`.

## 2. La priorité de la touche G

**Règle avant le lot** (`IslesModeV1.tsx`, dans cet ordre) : (0) reprendre le masque tombé, gestes de l'infestation ;
(1) lâcher le véhicule auquel on est agrippé ; (2) franchir une porte à moins de 4 m ; (3) s'agripper à un véhicule à
portée (demi-longueur + 6 m), sauf au départ d'une épreuve de la suite ou au repère d'une mission à trouver ; (4) ramasser
un fragment de l'autel ; (5) sinon le G « libre », lu dans l'ordre par : le choix final du boss (qui le consomme), les
acteurs des missions annexes, le pas de la mission, le tableau de chasse, la Bible, les épreuves de la suite.
La motoneige garée à la salle radio prenait donc le G du registre ; et pendant le combat, G au départ de l'épreuve « Le
glacier » lançait l'épreuve.

**Règle du lot** (`app/game/isles/islesInteractPriorityV1.ts`, valeurs `app/game/data/islesInteractPriorityV1.json`) :
quand la mission en cours a une action pour G à portée — le choix final d'un boss à terre, un indice à lire dans son rayon,
une cible à épargner, un point à tenir — le véhicule cède (`ambientYields.vehicle`). Tant qu'un boss de mission combat ou
attend son choix, aucune épreuve de la suite ne démarre (`trialDuringBossFight: false`). Les portes et « lâcher le
véhicule » gardent leur rang. `missionBeforeAmbient: false` rend la règle d'avant.

**Réserve.** La ligne « G : commencer l'épreuve … » est écrite par l'hôte de la suite (`islesBibleSuiteHostV1.ts`) : elle
peut encore s'afficher pendant le combat, mais G ne lance plus l'épreuve. La retirer demande de toucher l'hôte de la suite
(non fait dans ce lot).

## 3. Lame et tir F

Mesures : voir « Mesures du navigateur » ci-dessous (à compléter).
Lu dans le code : le coup de lame vaut `attack.damage × armor.meleeDamageMultiplier` (`islesEquipmentV268.ts`), l'attaque
dépendant de l'arme de mêlée de l'arme tenue ; en phase « Le chasseur » le coup va entier à l'arme d'épaule
(`damageTaken.blade` = 1 sur la pièce), le corps ne prend rien tant qu'elle tient (données de Hale, non changées).

## 4. Dégâts reçus par source

Registre `damageBy` (boss, froid, autre) : le mode y inscrit ce que Hale et le froid ôtent ; « autre » reçoit le reste de la
vie perdue vue par la recette (bêtes, chutes…). Mesures ci-dessous.

## Mesures du navigateur

Recette `scripts/qa-isles-lot-ao-20261220.mjs`, 960×540, SwiftShader. Deux passages : `QA_AVANT=1` (bundle où les deux
corrections sont défaites à la construction : `missionBeforeAmbient` à `false`, `carriedAway` ignoré ; rien n'est écrit sur
disque) et le passage de la branche. Preuves : `production/qa/evidence/isles-lot-ao-20261220/` (`verification-avant.json`,
`verification.json`, captures ; celles du passage « avant » sont préfixées `avant-`).

**Joué par des touches du jeu** : G (registre), F (tir), K maintenu (une variante), E (lame), clic « se relever » de la vue
de chute, G (ARGOS). **Assisté par crochets** : missions précédentes marquées faites, déplacements et distance tenue à Hale
(`place`), cap du chasseur, soin sous 60 % de vie (`calm`, 17 à 18 fois par combat), le coup qui laisse 1 point de vie avant
la chute (`hurtHunter` ; la chute elle-même vient du jeu), le retour auprès de Hale après le relèvement (`place`), et
toutes les lectures. Ce n'est pas un combat joué à la main.

| Mesure | Avant (corrections défaites) | Après (branche) |
|---|---|---|
| Salle radio, motoneige à 0,8–0,9 m (portée 7,5 m) | G nᵒ 1 à 4 : « Agrippé : le flanc » ; le 5ᵉ lit le registre | **le 1ᵉʳ G lit le registre** |
| Hale à terre, 2 s sans touche | `awaitingChoice`, aucun choix, mission ouverte | idem |
| Chute près de Hale, G pressé à terre | sans effet | sans effet |
| Relèvement (au point d'arrivée, à 43 965 m de Hale) | **choix « cold », I-MP-08 « done », + 6 000 honneur, « Les trois fins — Le froid »** | Hale attend toujours, aucun choix, mission ouverte |
| Retour à 1,5 m de Hale, G | — | **« argos »**, cordon qui recule, I-MP-08 « done » **après** le choix, « Les trois fins — ARGOS » |
| Épreuve « Le glacier » | journal : « Épreuve abandonnée : Le glacier » (une épreuve a été lancée par un G de la recette) | aucune ligne d'épreuve au journal |
| Invite « G : commencer l'épreuve » lue à l'écran pendant le combat | 171 lectures sur 306 | 175 sur 312 (**toujours affichée**) |

**Lame (défaut 3).** Mesuré coup par coup (lecture toutes les 16 ms) : 19 coups sur 19 et 20 sur 20 touchent. Passage
« avant » : 30 à chaque coup. Passage « après » : **22, 22, puis 30, 30**, puis 16 (le reste de l'arme d'épaule), puis 30
sur le corps. L'écart 22/30 du lot AM est donc retrouvé **à l'intérieur d'un même combat**, sur les premiers coups. Ce
n'est pas la règle de Hale (la pièce prend la lame à 1, test du lot). Le coup vaut `attack.damage ×
armor.meleeDamageMultiplier` selon l'arme de mêlée et son modèle (`islesEquipmentV268.ts`) : *supposé*, les premiers coups
partent d'une autre attaque ou d'une autre arme de mêlée (l'arme tenue était le combistick) ; **cause non établie, rien
changé**. « La lame ne touche que l'arme d'épaule en phase 0 » est la donnée de Hale (`until.part`, `holdHealth`), pas un
défaut.

**Tir F (défaut 3).** Vue isométrique. Par réglage, 8 tirs : A (12 m, cap réglé une fois, la recette du lot AM) **1 touche**
(le premier tir, 30 sur l'arme d'épaule) ; B (12 m, K maintenu) 0 ; C (5 m) 0. La distance et la visée K ne changent rien.
Troisième passage (celui que garde `verification.json`), variante D (12 m, cap recalé sur Hale toutes les 16 ms pendant le
tir) : **0 touche sur 8** ; A 1 sur 8 (le premier tir), B 0, C 0. Hale se déplace de 0,9 à 1,7 m pendant chaque tir (`haleBouge`),
pour un rayon de touche de 0,9 m. Ni la distance, ni K, ni le suivi du cap ne font toucher : **cause non établie, rien
changé**, ni dans le code ni dans la recette. *Supposé* : le tir part vers une cible ou une hauteur que le cap ne règle pas,
ou Hale esquive (`threatened`). À diagnostiquer dans le code du tir (non lu dans ce lot).

Au troisième passage la lame donne 22 cinq fois sur l'arme d'épaule, 22 deux fois sur le corps, puis 30 treize fois : le
passage de 22 à 30 n'est lié ni à la phase ni à la pièce.

**Dégâts reçus (défaut 4)** (troisième passage, 53,2 s : Hale 428, soit 22 % ; froid 0 ; reste 1 504, soit 78 % ; total
1 932, 36 par seconde ; 21 soins). Deux premiers passages :, combat de 44,7 s (47 s « avant »), chasseur à 160 points, soigné 17 fois (18) :

| Source | Après | Avant |
|---|---|---|
| Hale (registre du mode) | 340 (21 %) | 382 (23 %) |
| Froid (registre du mode) | 0 (chaleur encore à 43 % en fin de combat) | 0 (40 %) |
| Reste (vie perdue vue par la recette, moins le registre) | 1 269 (79 %) | 1 266 (77 %) |
| Total | 1 609 (36 par seconde) | 1 648 |

Le reste n'est pas attribué bête par bête : le journal nomme « Roi-des-Glaces » (« une présence rôde », « piste avec
patience dans la neige »), et la capture du lot AM montrait un ours au contact. *Supposé* : ce reste vient des bêtes.
Le froid ne compte que dans un combat plus long (la jauge se vide en 83 s dehors, puis 4 points par seconde).

**Captures regardées** : `avant-1-radio-apres-g.jpg` (registre lu au 5ᵉ essai, motoneige à 2 m dans la ligne « Arrêt »).
`avant-5-releve.jpg` (chasseur relevé à l'autel de Verdant, « Mission accomplie », « Les trois fins — Le froid », « Épreuve
abandonnée : Le glacier »). `7-choix-argos.jpg` (au glacier, « Les trois fins — ARGOS », « Mission accomplie », cordon qui
recule ; l'invite « G : commencer l'épreuve “Le glacier” » est encore à l'écran, et « Arrêt Le glacier · 2 m · motoneige »).
Les autres captures n'ont pas été regardées. `verification.json` est celui du troisième passage ; les chiffres « après » du
tableau ci-dessus sont ceux du deuxième (fichier écrasé), relevés à la lecture. Une clé d'assertion toujours vraie
(`epreuveNonProposeePendantLeCombat`) a été retirée de la recette et des deux rapports après coup (champ `retouche`).

## Fichiers

- Nouveaux : `app/game/isles/islesInteractPriorityV1.ts`, `app/game/data/islesInteractPriorityV1.json`,
  `tests/isles-lot-ao-hale-touches.test.mjs` (12 tests), `scripts/qa-isles-lot-ao-20261220.mjs`,
  `production/qa/evidence/isles-lot-ao-20261220/`, ce document.
- Modifiés : `app/game/IslesModeV1.tsx` (imports, règles et registre, priorité de G devant le véhicule, G de la suite,
  `carriedAway`, registre des dégâts du boss et du froid, drapeau au relèvement, crochets `bossChoice` et `damageBy`),
  `app/game/isles/islesBossV1.ts` (`carriedAway`, optionnel).
- Non touchés : valeurs de Hale (`islesBossesV1.json`), remise à zéro du combat, bêtes et froid, `islesReverseHuntV1.json`,
  seuils et budgets V277, fichiers du monde et de la grille écrite.

## Vérifications

- **Tests** : `node --test tests/isles-*.test.mjs` : 2 456 tests, 2 448 réussis, 8 échecs, ceux de la base connue.
  `tests/isles-lot-ao-hale-touches.test.mjs` : 12 tests. Écrits avec les corrections, pas avant ; les tests « défaut 1 » et
  « priorité » portent chacun l'ancienne règle (entrée sans `carriedAway`, `missionBeforeAmbient: false`) et la nouvelle, et
  le test « branchement dans le mode » échoue sur le mode d'avant.
- **Source** : `npx eslint --max-warnings=0` sur les fichiers du lot : aucun message. **Types** : `tsc` non lancé.
- **Navigateur** : voir ci-dessus. Aucune erreur de page. **Performance**, **revue artistique**, **mobile** : non faites.

## À trancher (décisions de l'utilisateur)

1. **Hale à terre et chasseur tombé** : choisi ici, Hale attend (le choix reste ouvert, le chasseur doit revenir de son
   point de relèvement, à 44 km dans la recette). Autres possibilités : reprendre le combat à zéro comme pour un Hale
   debout, ou relever le chasseur près de Hale.
2. **Un coup porté à Hale à terre l'achève aussitôt** (faute, tribunal), sans délai : un coup déjà lancé au moment où il
   tombe ferait le choix. Non observé dans ces passages ; règle écrite, non changée.
3. **Les bêtes pendant le combat** : 77 à 79 % des points reçus ne viennent ni de Hale ni du froid ; le chasseur reçoit 36
   points par seconde pour 160 points de vie, Hale n'en donnant que 7 à 8 par seconde.
4. **Le froid** : nul dans un combat de 45 s ; il ne pèse qu'au-delà de 83 s dehors.
5. **La remise à zéro du combat à chaque chute** (règle écrite, gardée) : non rencontrée ici (soin par crochet à 60 %).
6. **La lame à 22 puis 30** : écart mesuré, cause non établie.
7. **L'invite « G : commencer l'épreuve »** pendant le combat : toujours affichée (hôte de la suite non touché) ; G ne
   lance plus l'épreuve.
8. **Valeurs de Hale, `islesReverseHuntV1.json`, seuils V277** : non touchés.
