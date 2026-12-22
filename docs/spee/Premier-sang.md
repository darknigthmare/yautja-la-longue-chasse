# Premier sang : la chasse sur les exoplanètes

Le premier lot a posé les règles, le second les a branchées au jeu : commandes,
rendu, masque, son, trophées, registre des espèces et sauvegarde. Seule la faune des exoplanètes est concernée,
jamais la Terre ni le Système solaire.

## Modules

| Fichier | Rôle |
|---|---|
| `exoBestiary.ts` | Quatre espèces par monde (brouteur, coureur, rôdeur, alpha), reconstruites depuis l'identifiant du monde ; analyses et carottes profondes |
| `exoHunt.ts` | Combat à 40 pas par seconde : lame, plasma, esquive, soin, camouflage, analyse, réactions des proies et des prédateurs |
| `exoTrophies.ts` | Jugement de la mise à mort, prélèvement maintenu, honneur |
| `exoHuntState.ts` | Registre à part, clé `spee.exo.hunt`, version 1 |
| `exoHuntSession.ts` | Raccord avec l'expédition : gestes en attente, voile, thermique, messages, sauvegarde, lecture pour l'interface |
| `ExoCombatView.ts` | Bras et lames en vue interne, armes sur le corps en vue arrière, tir, éclats, recul |
| `ExoHabitat.ts` | Postures d'annonce, de charge et d'épuisement, corps abattus, traces de sang, points faibles, chaleur |
| `ExoHuntHud.tsx`, `ExoHuntBook.tsx` | Affichage de chasse ; mur des trophées et registre des espèces |
| `data/exoHuntTuning.json` | Tous les réglages |
| `biosphere.ts` | Troisième argument facultatif de `stepBiosphere` : la rencontre dirige elle-même les bêtes engagées |

## Commandes à pied sur un monde lointain

| Action | Clavier | Manette |
|---|---|---|
| Lames / plasma | F / R | Gâchette droite / gauche |
| Esquive | Espace | X |
| Analyse | X | B |
| Voile / vision thermique | C / T | LB / RB |
| Soin | H | Croix haut |
| Trophée (maintenir), embarquer | E | A |
| Trophées et espèces | L | Back |
| Forer / percer / vue / pause | G / B / V / Échap | Bas / droite / Y / Start |

Sur écran tactile ou étroit, huit boutons remplacent les touches et le bouton
de prélèvement se maintient au doigt.

L'affichage reste vide tant que rien ne l'exige : vie, souffle et charge
n'apparaissent qu'entamés, la fiche de la bête quand elle est visée, les flèches
quand elle menace, les outils de forage hors du combat.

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

- Règles : `tests/spee-exo-bestiary.test.mjs`, `tests/spee-exo-hunt.test.mjs`,
  `tests/spee-exo-trophies.test.mjs`.
- Raccord et sauvegarde : `tests/spee-exo-session.test.mjs`.
- Navigateur : `scripts/qa-spee-exo-hunt.mjs` joue un vrai voyage et neuf
  rencontres mises en scène (analyse, charge, lames, plasma, trophée, masque,
  défaite, téléphone 390 px, 800 px) et mesure le coût par image. Le temps du jeu
  y avance d'au plus 50 ms par image, car le rendu logiciel est lent.
- Captures : `production/qa/evidence/spee-premier-sang-20261222/`.

## Reste à faire

Le mur des trophées est un écran, pas encore une pièce du vaisseau. L'équilibrage
et le ressenti demandent une partie jouée par une personne, sur une vraie carte
graphique et à la manette.
