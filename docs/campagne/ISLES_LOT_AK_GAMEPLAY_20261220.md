# The Isles — lot AK : ce que le lot AI a vu en jouant (20 décembre 2026)

Story : ISLES-LOT-AK. Branche `claude/isles-lot-ak-gameplay-1220`. Suite de
`ISLES_LOT_AI_ENTRAINEMENT_RECETTES_20261219.md` (§ 4, défauts vus et laissés).

Fait : la ligne d'extraction (point 3), l'embuscade jouée aux touches (point 1), le chasseur d'entraînement (point 4).
**Non fait** : les marques de la grille sur la carte (point 2) et le combat de Hale (point 5). Rien n'a été commencé
pour ces deux points ; le défaut 1 du lot AI (marques illisibles) reste entier.

## 1. Ligne d'extraction et touche du vaisseau (point 3)

**Constat.** Vaisseau appelé ou posé, la ligne de contexte disait encore « Y : appeler le vaisseau ». En cherchant, un
second défaut : le journal annonce « Le vaisseau est posé : Y pour monter à bord », mais Y, vaisseau posé, renvoyait
« Le vaisseau est déjà en route. ». On n'embarquait que par le panneau du vaisseau (le lot AI passait par le crochet
`bibleCommand`).

**Correction.**

- La ligne suit la phase du vaisseau (`extraction.vaisseau` dans `islesLevelDesignPlayV1.json`) : « le vaisseau arrive ·
  45 s », « vaisseau posé à 40 m · rejoignez-le », « vaisseau posé · Y : monter à bord pour (repaire) », « vaisseau posé ·
  choisissez le repaire dans son panneau », « en vol ». La ligne d'alarme passe toujours avant.
- La touche Y, vaisseau posé : embarque quand **un seul** repaire est ouvert au vaisseau ; avec plusieurs, elle ne choisit
  pas à la place du chasseur et le journal renvoie au panneau. Les règles d'embarquement ne changent pas (portée
  `call.boardMeters`, repaire découvert). Vaisseau absent, appelé ou en vol : Y fait ce qu'il faisait.
- Code : `islesLevelDesignPlayShipKeyV1` et le texte dans `islesLevelDesignPlayV1.ts`, deux méthodes de l'hôte
  (`ligne` reçoit le vaisseau, `toucheVaisseau`). Neuf tests (`tests/isles-lot-ak-vaisseau-ligne.test.mjs`), écrits avant.

**Joué au navigateur** (scène `vaisseau`, `verification-vaisseau.json`) : ligne « …· le vaisseau arrive · 45 s », puis
« …· vaisseau posé · Y : monter à bord pour La grotte derrière les chutes » ; Y : « Cap sur La grotte derrière les
chutes. », vol, arrivée à 6,4 km. Capture `3-vaisseau-pose.jpg` : la ligne se lit en bas à gauche ; le panneau du
vaisseau couvre une partie de la ligne du journal. Une première passe a échoué pour une raison étrangère au correctif :
un soldat a vu le chasseur pendant l'attente et le vaisseau est reparti ; la recette calme l'attente (crochet `calm`).

**À valider** : le choix « Y embarque quand il n'y a qu'un repaire » (comportement nouveau de la touche), et les textes.

## 2. Embuscade jouée pour de vrai (point 1)

**Séquence jouée, sans crochet de placement sur la proie** (scène `embuscade`) : dépose au pied du manoir (crochet
`place`), **montée aux touches** jusqu'aux toits (15 m), camouflage (C), choix d'un garde armé qui ne voit pas le
chasseur, **bond** (B tenu pour la charge, touches de direction, B relâché), course (Maj) et lame (E). Les directions
des touches sont mesurées en jeu, pas supposées.

**Ce qui empêchait de la jouer** (scène `reperage`, `verification-reperage.json`) :

| Perchoir de Halcyon Cay | Adultes armés chargés autour (distance au centre) |
|---|---|
| Belvédère, passerelle de la fosse, corniche nord, toits des pavillons | aucun |
| Fanal de l'embarcadère | un garde à 62–76 m, le suivant à 138 m |
| Toits du manoir | gardes à 41–47 m, la prime à 36–48 m |

Un bond à pleine charge porte 29 m depuis 9 m de haut, 33 m depuis 15 m. Au fanal, l'embuscade ne se joue que si une
patrouille passe (une fois sur deux passages : un soldat à 31,7 m après 72 s d'attente). Les toits du manoir, seul
perchoir avec des gardes à portée, n'étaient pas tenus : le manoir est un lieu « marker » de 8 m au plan, son ancre est
sous un porche à 3 m, et le disque de 12 m ne prenait que quelques mètres de toit.

**Corrections par la donnée** (`islesLevelDesignPlayV1.json`) :

- `perchoir.emprises["hc-toits"].taille: [36, 120]` : l'emprise du corps de bâtiment mesuré (relief tous les 4 m). Champ
  facultatif nouveau, lu par `islesLevelDesignPlayPointsV1` ; sans lui, rien ne change. Cinq tests
  (`tests/isles-lot-ak-embuscade-emprise.test.mjs`).
- `perchoir.frappe.delaiSecondes` : **4 → 5**. Mesuré : à 35–37 m, la lame porte 4,0 s après le dernier pas sur le
  perchoir dans un passage (embuscade) et 4,2 s dans un autre (coup ordinaire). À 4 s la règle tenait à 0,2 s près.

**Mesure** (dernier passage, `verification-embuscade_embuscadeTemoin.json`) :

| Coup | Proie | Vie | Dégâts |
|---|---|---|---|
| Embuscade, depuis les toits du manoir | garde de sécurité privée, vie pleine | 110 → 65 | 45 |
| Ordinaire, monde neuf, aucun perchoir tenu | garde de sécurité privée, vie pleine | 110 → 80 | 30 |

Rapport 1,5 pour 1,5 écrit. Ce sont deux gardes du même type et de même vie, **pas la même personne**, dans deux mondes.

Réserves : le coup témoin est approché par le crochet `place` (dépose à 12 m), puis aux touches. Dans les passages, le
chasseur est vu avant le coup (« Caméras du portail… · alerte 1 ») : l'embuscade tient par `vueAuDepart` (lot AI). Un
passage intermédiaire de la recette a touché un jardinier (personne sans arme) à côté du garde : la recette retient
maintenant la lame dès qu'une personne sans arme ou un enfant est à 4 m. Captures : `2-embuscade-perchoir.jpg` montre
les toits, le chasseur camouflé ne s'y voit pas et la ligne affichée est celle de l'alarme, pas celle du perchoir ;
`2-embuscade-frappe.jpg` montre le chasseur au sol, « garde de sécurité privée touché », la ligne d'embuscade déjà sortie
du journal, le garde hors cadre.

## 3. Chasseur d'entraînement (point 4)

**Causes lues dans la règle** (21 parties simulées avant correction, Verdant, 7 graines × 3 niveaux : 42 à 120 s) :

1. Le Jeune-sang avait `cloak: false` : il ne pouvait pas se camoufler.
2. Le trophée ne regardait que les humains armés à `trophyClearMeters` du corps (6 m pour le Jeune-sang), jamais les
   coups reçus : prélèvement sous le feu à **tous** les niveaux (jusqu'à 565 pas dans une partie de l'Ancien).
3. Le tour des repères commençait par le mât, où l'escouade se tient au départ : mêlée générale vers 20 s.
4. Le chasseur chargeait l'humain armé le plus proche même au milieu du groupe, et acceptait tout duel.

**Réglages** (`islesReverseHuntTrainingV1.json`, `noteLotAK`) : `trophyCalmSeconds` 4 (aucun trophée moins de 4 s après
un coup reçu, prélèvement en cours lâché) ; `standoffMeters` 16 ; par niveau `uncloakMeters`, `mastFirst`, `packMax`,
`packMeters`, `patienceSeconds`, `duelAbove`. Tous facultatifs dans le code : un niveau écrit sans eux joue comme avant.

| | Jeune-sang | Chasseur | Ancien |
|---|---|---|---|
| Camouflage | oui (avant : non) | oui | oui |
| Quitte le camouflage à | 16 m (trop tôt) | 5,2 m | 5,2 m |
| Commence par le mât | oui | non | non |
| Autres armés tolérés près de la cible | 99 (charge le groupe) | 1 | 0 |
| Patience à distance d'un groupe | 0 s | 60 s | 120 s |
| Accepte un duel au-dessus de | 0 % de vie | 50 % | 90 % |
| Délai de réaction | 1,8 s (avant : 1,2) | 0,6 s | 0,25 s |
| Rayon libre pour un trophée | 14 m (avant : 6) | 12 m | 18 m |

Le délai du Jeune-sang et le seuil de duel de l'Ancien ont été réglés pour garder l'échelle du lot AF (test « le
jeune-sang se bat et tombe, l'ancien gagne le plus souvent ») : une fois le trophée sous le feu interdit, le Jeune-sang
ne tombait plus.

**Tests** : `tests/isles-lot-ak-entrainement.test.mjs` (8 tests, 18 parties entières) : aucun trophée sous le feu ni
avec un armé près du corps, à aucun niveau.

**Joué au navigateur** (Verdant, nuit et pluie, `verification-entrainement.json`) :

| Niveau | Durée | Issue | Coups / tirs | Fautes | Camouflage | Trophée sous le feu |
|---|---|---|---|---|---|---|
| Jeune-sang | 42 s | abattu, 5 humains vivants | 9 / 0 | 0 | 28 lectures sur 37 en patrouille, 1 sur 4 à l'approche | aucun trophée tenté |
| Chasseur | 77 s | abattu, 3 humains vivants, 2 trophées | 5 / 8 | 0 | 28 sur 51, 5 sur 12 | **1 lecture sur 13** |
| Ancien | 324 s | victoire par autodestruction, 5 trophées | 3 / 8 | 0 | 39 sur 56, 11 sur 44 | 0 sur 10 |

Réserves, sans les arrondir :

- **Les parties restent courtes** : 42 s, 77 s et 5 min 24 s pour 15 min prévues. L'attente à distance allonge l'Ancien ;
  elle ne change presque rien au Chasseur. La cause de fond est la létalité du moteur (chasseur 320 de vie, lame 45,
  plasma 55, humains 100) : `islesReverseHuntV1.json` sert aussi au multijoueur, il n'a pas été touché.
- **La vérification `chasseur:aucunTropheeSousLeFeu` échoue** au navigateur : une lecture sur 13 (toutes les 350 ms)
  donne « prélève un trophée » moins de 4 s après un coup. La règle lâche le trophée au pas qui suit le coup ; la lecture
  est probablement tombée sur ce pas, mais la recette ne le prouve pas. Les tests pas à pas donnent zéro.
- L'Ancien « gagne » par autodestruction après être tombé : c'est une issue du moteur, à juger en jeu.
- Captures : image très sombre (nuit, pluie) ; `5-entrainement-jeune-sang-approche.jpg` montre la ligne « Entraînement ·
  Jeune-sang · approche un humain armé », l'énergie à 30 % (le camouflage a servi), quatre humains étiquetés ; le
  chasseur lui-même se distingue à peine.

## 4. Valeurs et textes à valider

- `islesLevelDesignPlayV1.json` : `perchoir.frappe.delaiSecondes` 5 ; `perchoir.emprises["hc-toits"]` ; les six textes de
  `extraction.vaisseau`.
- `islesReverseHuntTrainingV1.json` : tout le tableau du § 3, `trophyCalmSeconds`, `standoffMeters`.
- Culture yautja : aucun texte nouveau ne prête d'intention ni de formule à un Yautja ; les textes du vaisseau sont des
  faits de HUD. Non passés rubrique par rubrique à `RELECTURE_DES_CREATIONS.md`.

## 5. Fichiers

- Nouveaux : `tests/isles-lot-ak-vaisseau-ligne.test.mjs` (9), `tests/isles-lot-ak-embuscade-emprise.test.mjs` (5),
  `tests/isles-lot-ak-entrainement.test.mjs` (8), `scripts/qa-isles-lot-ak-20261220.mjs`,
  `production/qa/evidence/isles-lot-ak-20261220/`, ce document.
- Modifiés : `app/game/IslesModeV1.tsx` (7 lignes ajoutées, 3 remplacées : la lecture du vaisseau, la touche Y, la
  ligne du HUD, le crochet `grille`), `islesLevelDesignPlayV1.ts`, `islesLevelDesignPlayHostV1.ts`,
  `islesReverseHuntTrainingV1.ts`, `islesLevelDesignPlayV1.json`, `islesReverseHuntTrainingV1.json`.
- Sauvegarde, multijoueur, voix, seuils et budgets des recettes V277 : non touchés.

## 6. Vérifications

- **Tests** : `node --test tests/isles-*.test.mjs` : 2417 tests, 2409 réussis, 8 échecs, ceux de la base connue.
- **Source** : `npx eslint --max-warnings=0` sur les fichiers touchés : aucun message.
- **Types** : `tsc` non lancé dans ce lot.
- **Navigateur** : scènes `vaisseau`, `embuscade`, `embuscadeTemoin`, `reperage`, `entrainement`, chacune dans son
  `verification-<scènes>.json`. Il n'y a **pas** de `verification.json` d'un passage complet ; les scènes `alarme` et
  `carte`, copiées du lot AI, n'ont pas été rejouées. Aucune erreur de page ni de console dans les passages faits.
- **Performance** : non mesurée (rendu logiciel). **Revue artistique** : non faite.
