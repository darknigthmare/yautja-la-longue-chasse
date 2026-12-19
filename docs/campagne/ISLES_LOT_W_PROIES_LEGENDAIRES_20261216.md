# The Isles — lot W : relier proies et légendaires (16 décembre 2026)

Branche `claude/isles-lot-w-proies-legendaires-1216`, sur le lot R (avec C, T, S).
Story : ISLES-LOT-W.

## 1. Une seule liste de proies signature

Avant le lot W, chaque île avait deux proies signature : celle du lot C
(`app/game/data/islesLegendaryMindV1.json`, `islands.<île>.signature`, qui pèse sur le tirage de la faune et
donne ×1,5 d'honneur à la prise) et celle que le lot R recopiait dans chaque mission (`signature`). Elles
différaient sur 10 îles sur 14 (Frost Isle : morse / ours polaire, Tallgrass : buffle / lion, Verdant :
crocodile / jaguar…).

- La liste du lot C reste **la seule source** : elle couvre les 14 îles (et Shallows), et chaque espèce vit
  dans la faune de son île (`islesLivingWorldV1.json`).
- Le champ `signature` est retiré des 32 missions de `islesMissionsIlesV1.json`. Il est rempli au chargement
  par `islesMissionsWithSignatureV1` (`app/game/isles/islesMissionsV1.ts`), appelé dans `IslesModeV1.tsx`.
- Les étapes `prey` du lot R gardent leur espèce : c'est la **proie de la mission**, qui peut être une autre
  bête de l'île que la proie signature.

## 2. Les légendaires accrochés aux missions

Nouvelle étape de mission `legendary` (`{kind, zone, legendary, text, read?}`) :

- elle se termine quand le légendaire nommé est pris, ou s'il l'a déjà été (il ne revient jamais : pas de
  mission bloquée) ;
- tant qu'elle est en cours, le légendaire se montre **à ses heures** (routine du lot T, conditions de
  `islesLegendaryV1.json`) **sans attendre son jour** de rencontre ;
- l'honneur suit les règles existantes : légendaire pris une fois, objectif « lame » perdu s'il est achevé
  au plasma, pas de bonus de signature sur un légendaire, proie décisive (Hale's Pride) laissée à sa mission
  du fil.

| Légendaire | Lot | Mission | Crochet |
|---|---|---|---|
| Cendre | T | I-IL-GH-01 La meute du mur | étape ajoutée (1N.4, nuit) |
| Le Seize-Cors | T | I-IL-HL-01 Le grand cerf de la lande | remplace la proie « grand cerf » (7.1, aube) |
| Le Solitaire des Garrigues | T | I-IL-SO-01 Le loup de la garrigue | étape ajoutée après le loup (11.3) |
| Sultane | T | I-IL-EB-01 Le fauve de l'orage | remplace la proie « fauve échappé » (6.2) |
| Le Molosse de l'abattoir | T | I-IL-SW-01 L'abattoir | étape ajoutée après la cible (5.3) |
| Le Bouc de Basalte | T | I-IL-EM-01 Les tubes de lave | étape ajoutée (3.1, de jour) |
| Dent-de-Corail | T | I-IL-HC-02 La jungle privée | étape ajoutée (8.2) |
| Fantôme-des-Canyons | ancien | I-IL-RM-01 Le puma des canyons | remplace la proie |
| Roi-des-Glaces | ancien | I-IL-FI-01 L'ours de la banquise | remplace la proie |
| Mâchoire-Noire | ancien | I-IL-SM-01 Le vieux du bayou | remplace la proie |
| Roi-de-Verdant | ancien | I-IL-VD-01 Le jaguar de la canopée | remplace la proie |

Tous sont des adultes ; aucune étape ne vise un jeune ni un enfant (testé).

## 3. Vérifications

- Tests : `tests/isles-lot-w-proies-legendaires.test.mjs` (6) et, inchangés ou adaptés,
  `isles-missions-iles-v1` (10, lit désormais la signature du lot C), `isles-missions-v1`, `isles-lot-t-*`,
  `isles-lot-c-*`, `isles-lot-s-*`, `isles-story-v2` : tous passent.
- Navigateur : `scripts/qa-isles-lot-w-20261216.mjs`, preuves et statut dans
  `production/qa/evidence/isles-lot-w-20261216/README.md` (vérifié : découverte + ligne HUD + légendaire appelé
  par l'étape pour Seize-Cors, Sultane, Solitaire ; partiel : prise signalée par crochet QA, repère pas trouvé
  à chaque passe).

## 4. Choix à valider

1. **Quelle proie signature ?** La liste du lot C a été gardée (morse, élan, buffle, crocodile…). Les choix
   du lot R étaient souvent les grands prédateurs de l'île (ours polaire, lion, jaguar, alligator), plus
   proches de « la proie digne ». Changer les valeurs du lot C est une modification d'une ligne par île.
2. **Proie de mission ≠ proie signature** : les étapes `prey` gardent l'espèce choisie par le lot R.
3. **Remplacer ou ajouter** : Seize-Cors, Sultane et les quatre anciens remplacent la proie anonyme d'une
   mission qui les décrivait déjà ; les cinq autres s'ajoutent en dernière étape. Les missions allongées
   gardent leur récompense.
4. **Légendaire déjà pris** : l'étape se valide d'elle-même (pas de mission bloquée), sans nouveau combat.
5. **Vieille-Griffe** (Hollowpine) n'est pas accrochée : I-IL-HP-01 sert de référence aux tests de l'étape
   `prey`. Hale's Pride reste la proie décisive de son fil.
6. **Contrats et Fil de chasse** : aucun modèle de contrat ne vise un légendaire (les contrats du lot S
   visent une espèce digne de l'île) ; les événements `legendarySeen` / `legendaryTaken` du Fil de chasse
   existaient déjà et s'appliquent aux missions.
7. Le crochet QA `missionKillLegendary` est ajouté à `window.__islesV1` (QA seulement).
