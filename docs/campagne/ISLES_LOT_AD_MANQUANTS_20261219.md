# The Isles — lot AD : manquants de contenu et de combat (19 décembre 2026)

Story : ISLES-LOT-AD. Branche `claude/isles-lot-ad-manquants-1219`. Suite des lots X, AB, W, T.
Sept points de carnet ; les points 1 à 5 sont traités, les points 6 et 7 restent à faire (voir § 6 et § 7).
Aucun fichier du monde n'est modifié (`islesArchipelagoV1`, `islesBibleWorldV1`, `islesTerrainNatureV1`,
`islesVerticaliteV1`, `islesBuiltInteriorsV1`, `islesMissionsIlesV1`, `islesLivingWorldV1`).

## 1. Lot AB : tir F sur Hale, `damageTaken.blade`, drapeau du Caporal

Ce que disait le carnet (lot AB, § 5) : le tir F ne touche presque pas Hale ; la donnée `damageTaken.blade` de l'arme
d'épaule n'est jamais lue ; le Caporal attend `siegeDone`, que rien ne pose.

Constat : les trois défauts étaient déjà corrigés dans le code de la branche, après la rédaction du lot AB, sans que
son document soit mis à jour.

| Défaut | Correctif déjà présent | Test existant |
|---|---|---|
| Tir F sans touche | Hale porte `hitRadius: 0.9` (la sphère générique de 0,55 m manquait à 30 m) | `isles-lot-ab-hale-hit-geometry` (3) |
| Lame sans effet sur l'arme d'épaule | `islesBossHitTargetV1` : la lame vise la pièce que la donnée dit sensible | `isles-lot-ab-boss-parts-blade` (4) |
| Caporal | sa condition lit `siege-ironhook-done` ; `siegeDone` reste accepté | `isles-lot-ab-caporal-siege` (2) |

Fait dans ce lot : le combat de Hale est joué de bout en bout avec le vrai moteur, à la lame puis à l'arme
(`tests/isles-lot-ad-combats-joues.test.mjs`). Aucun code changé pour ce point.

## 2. Lot X : combats non joués, cas non couverts, « Les cages »

Ce que disait le carnet : CH-12 (cordon), le jugement de Vash'Tar, la fin de Hale et le siège d'Ironhook n'ont
jamais été joués au combat ; pas de couverture pour `blade` perdu au plasma, `hold`/`listen` en combat, `spare` ;
conflit entre I-IL-SW-01 et l'annexe « Les cages ».

Fait : chaque chaîne est jouée par les vrais moteurs sur les vraies données, geste par geste, sans poser un drapeau
à la main, jusqu'au chapitre du fil de chasse qu'elle doit clore.

| Chaîne | Ce qui est joué | Chapitre clos |
|---|---|---|
| Cordon | trois sabotages G maintenu (relâcher remet à zéro), puis I-MP-06 et I-MP-08 | CH-12 |
| Hale (I-MP-08) | station, salle radio, combat à la lame et à l'arme, les trois fins, scène « Les trois fins » | CH-07 ; CH-12 par la fin ARGOS |
| Vash'Tar | I-GH-08 (mur, départ, autel), les quatre répliques, les deux paroles × les trois fins de Hale | CH-08, CH-14 |
| Siège | digue, base, chantier, piste, labo ; Petrov à la lame ; reliques ; siège mal mené, reprise après chute | CH-09, CH-15 et le dénouement |

Cas couverts (`tests/isles-lot-ad-objectifs-combat.test.mjs`, sur toutes les missions concernées des données) :
`blade` perdu au plasma pour une cible, une proie et un légendaire ; `hold` remis à zéro quand G est relâché pour
frapper ; `listen` qui tient pendant un combat dans le rayon ; massacre, alerte, civils et signalement pendant ces
étapes ; `spare` de près, de loin, cible qui se bat, cible sans `spare`.

Résultat : aucun défaut trouvé dans les moteurs ; aucun code changé pour ce point.

« Les cages » : déjà tranché au lot AB par l'utilisateur (le Molosse est exclu de l'objectif, `objective.ignore` de
I-AN-01, côté annexe). Rien à refaire ; `islesMissionsIlesV1.json` n'a pas eu à changer.

Reste : ces chaînes ne sont pas rejouées au navigateur (voir § 8).

## 3. Valeurs des boss « pas encore jouées » (`islesStoryBossSimV2.ts`)

La simulation existait pour Kost, Hale et Hale's Pride. Elle joue maintenant aussi le major Petrov (siège, seul) et
Mara la Grise, contre trois chasseurs réglés dans la donnée, 40 combats chacun
(`tests/isles-lot-ad-boss-jouables.test.mjs`, 12 tests).

Critères (dans `islesStoryV2.json`, `bossSim.bounds`, valeurs proposées) : gagnable = le profil `adroit` gagne au
moins 80 % des combats, en 10 à 180 s en moyenne, en y laissant 15 à 85 % de sa vie ; perdable = le profil
`maladroit` (l'imprudent qui ne touche que quatre fois sur dix) perd au moins un combat sur 40.

Résultats après réglage (adroit / imprudent / maladroit : part de combats gagnés ; durée et vie perdue de l'adroit) :

| Boss | Adroit | Imprudent | Maladroit | Durée | Vie perdue |
|---|---|---|---|---|---|
| Kost | 100 % | 100 % | 95 % | 12 s | 25 % |
| Hale's Pride | 100 % | 97 % | 85 % | 12 s | 32 % |
| Petrov | 100 % | 90 % | 28 % | 26 s | 49 % |
| Mara | 100 % | 93 % | 75 % | 59 s | 20 % |
| Hale | 85 % | 80 % | 17 % | 34 s | 58 % |

Valeurs changées (deux, dans `islesBossesV1.json`, boss `hale`) :

| Valeur | Avant | Après | Raison |
|---|---|---|---|
| phase 1, `canon-epaule.accuracy` | 0,6 | 0,5 | l'adroit ne gagnait que 55 % des combats (seuil du projet : 80 %) |
| phase 2, `fusil` (fusil de chasse) `.accuracy` | 0,5 | 0,4 | même raison ; les deux ensemble donnent 85 % |

Le lot AB avait observé la même chose au navigateur (plusieurs morts, 88 soins). Aucun autre boss n'est touché.

Limites : la simulation mesure les nombres, pas le ressenti. Mara est jouée sans le compte à rebours de son
bracelet (autre moteur). L'Enforcer, Thar-Kesh et le rival Bad Blood ne sont pas simulés. À la lame seule, Hale
reste très dur (38 % pour l'adroit) : le fusil à pompe ne pardonne pas au contact.

## 4. Outils de Wolf (`islesEquipmentV268.ts`)

Ce que disait le code : « son usage n'est pas encore disponible dans les Îles ».

Fait, sur le modèle des autres équipements (une charge, une recharge, un reçu `acceptedGear`) :

- Seringue de traçage : au contact d'une trace fraîche de l'écosystème, le Bio-masque est calibré sur l'espèce
  pendant 45 s ; sans trace sous les pieds, la ligne de piste du HUD donne la piste de cette espèce (distance,
  cap, temps restant) dans un rayon de 13 m.
- Liquide dissolvant : au contact d'une dépouille humaine dont le trophée est pris (ou qui n'en donne pas), la
  dépouille disparaît ; les gens ne la remarquent plus. Jamais un vivant. Trophée en attente : refus, charge gardée.
- Sans cible : message qui dit quoi faire, charge gardée. Dans une scène qui ne fournit ni traces ni corps (autres
  modes), l'ancien message reste.

Fichiers : `islesWolfToolsV1.ts` et `islesWolfToolsV1.json` (nouveaux), `islesEquipmentV268.ts`,
`islesPeopleV1.ts` (`dissolved`, `islesPeopleDissolveBodyV1`), `IslesModeV1.tsx` (trois ajouts localisés).
Les distances et durées reprennent celles du jeu principal (`fieldGadgetsV1.ts`), converties en mètres ; le test
les compare. Rien n'est sauvegardé. Tests : `tests/isles-lot-ad-outils-wolf.test.mjs` (7).

Reste : l'usage est immédiat (le jeu principal demande 1,6 à 1,8 s de contact) ; pas d'animation ni de son
propres ; les carcasses d'animaux ne se dissolvent pas ; non vérifié au navigateur.

## 5. Vieille-Griffe (lot W)

Ce que disait le carnet : seul légendaire d'île sans crochet de mission.

Fait : `islesStoryV2.json` → `legendaryHooks`, appliqué au chargement par `islesStoryLegendaryHooksV2`
(`islesStoryHuntV2.ts`), comme la proie décisive. Une étape `legendary` s'ajoute à la fin de « L'ours de la
scierie » (I-IL-HP-01), zone 2.2. Règles du lot W conservées : récompense inchangée, légendaire appelé à ses
heures, étape validée d'elle-même s'il est déjà pris, objectif de la lame perdu au plasma. Si le fichier des
missions l'accroche un jour lui-même, le crochet ne se pose pas deux fois.
Tests : `tests/isles-lot-ad-vieille-griffe.test.mjs` (4).

À valider : le texte de l'étape ; le choix de la mission (I-IL-HP-01 plutôt qu'une annexe du barrage).

## 6. Le Boucher (lot T) — non fait

IA propre et condition radio (« trois crimes signalés ») : non commencé. Constat de lecture seulement : le Boucher
est une personne nommée mue par l'IA des personnes ; l'annexe I-AN-17 attend déjà trois événements radio
`boucher-crime`.

## 7. I-IA-14 et I-IA-15 — non fait

Aucun fichier de code ou de test ne cite ces deux identifiants ; la recherche d'un équivalent sous un autre nom
dans la Chasse inversée n'a pas été menée.

## 8. Vérifications

- Source : `npx eslint --max-warnings=0` sur les fichiers changés : aucun message.
- Types : `tsc` limité aux modules `islesWolfToolsV1`, `islesPeopleV1`, `islesStoryBossSimV2`,
  `islesEquipmentV268`, `islesStoryHuntV2` : aucune erreur dans ces fichiers. `IslesModeV1.tsx` : non vérifié
  par `tsc` dans ce lot.
- Tests : voir le rapport du lot. `tests/isles-boss-hit-feedback-v1.test.mjs` échoue dans cet arbre de travail
  parce qu'il lit `production/fps-followup-20261210/…`, absent de l'extraction partielle ; sans lien avec le lot.
- Navigateur : aucune capture. Le dossier `production/qa/evidence/` n'est pas dans l'extraction partielle de cet
  arbre et la recette n'a pas été lancée. Les points 3 (Hale), 4 (outils de Wolf) et 5 (Vieille-Griffe) sont
  visibles par le joueur et restent à observer en jeu.
- Performance : non mesurée.
