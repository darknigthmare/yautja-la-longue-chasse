# Premier sang : la chasse sur les exoplanètes, partie simulation

Ce lot contient les règles, sans écran ni commande. Le jeu ne les appelle pas
encore : le branchement (touches, masque, dessin, mur de trophées, sauvegarde)
fait l'objet du lot suivant. Seule la faune des exoplanètes est concernée,
jamais la Terre ni le Système solaire.

## Modules

| Fichier | Rôle |
|---|---|
| `exoBestiary.ts` | Quatre espèces par monde (brouteur, coureur, rôdeur, alpha), reconstruites depuis l'identifiant du monde ; analyses et carottes profondes |
| `exoHunt.ts` | Combat à 40 pas par seconde : lame, plasma, esquive, soin, camouflage, analyse, réactions des proies et des prédateurs |
| `exoTrophies.ts` | Jugement de la mise à mort, prélèvement maintenu, honneur |
| `exoHuntState.ts` | Registre à part, clé `spee.exo.hunt`, version 1 |
| `data/exoHuntTuning.json` | Tous les réglages |
| `biosphere.ts` | Troisième argument facultatif de `stepBiosphere` : la rencontre dirige elle-même les bêtes engagées |

## Le code du chasseur

| Situation | Honneur |
|---|---|
| Jeune, femelle gestante ou allaitante, bête sans défense | Aucun |
| Herbivores | Aucun |
| Quatrième mise à mort en moins de 90 s | Massacre, aucun |
| Prédateur affronté au contact, sans camouflage, après sa charge | × 1,4 |
| Prédateur approché sans être perçu | × 1,2 |
| Lame / plasma | × 1,25 / × 0,7 |

L'honneur n'est versé qu'au prélèvement réussi : 96 pas immobiles auprès du
corps. Un jugement est figé au coup fatal et ne se recalcule pas.

## Affrontement

Le prédateur encercle, annonce sa charge, puis fonce sur un axe fixe : esquiver
ou sortir de l'axe suffit. Le vent, le bruit, le forage et le relief comptent
dans la détection. Le point faible ne compte qu'une fois l'espèce analysée.
À zéro de santé, le chasseur est ramené à son vaisseau avec 55 de santé ; le
registre et les trophées sont conservés.

## Registre

Lecture stricte : provenance, dates, doublons et total d'honneur sont vérifiés.
Un registre plus récent ou abîmé n'est jamais réécrit. Limites : 128 mondes,
512 mises à mort, 360 000 caractères.

## Contrôles

`tests/spee-exo-bestiary.test.mjs`, `tests/spee-exo-hunt.test.mjs` et
`tests/spee-exo-trophies.test.mjs`. Non vérifié : ressenti du combat et
équilibrage, qui demandent le branchement à l'écran.
