# The Isles — lot V : foyer d'Infestation et mode « Humains contre yautja » (lot O)

*16 décembre 2026 · Story ISLES-LOT-V.* Suite de [Infestation](ISLES_INFESTATION_20261213.md) (sections 3.1 et 6.1) et du
lot O (`app/game/isles/islesRoomModesV1.ts`, `app/game/data/islesRoomModesV1.json`).

## 1. Audit des décisions de l'utilisateur (étape 1)

État relevé dans le code de la branche `codex/retour-du-chasseur-20261215` (commit 9c31e19759), avant le lot V.

| # | Décision (contraignante) | État avant le lot V | Où |
| --- | --- | --- | --- |
| I1 | L'Infestation dans The Isles est **temporaire** (un foyer) | **Fait** : un foyer par nuit au plus, une capsule, un passage, pas de défaite par la résine, disparu à l'aube | `islesInfestationKitChronologyV1.ts` (`infestationOutbreak*V1`), `IslesModeV1.tsx` |
| I2 | Le mode Infestation à part ne touche **pas** l'écosystème des Îles | **Fait** : `countsInEcosystem: false` du mode à part, `true` du foyer | `islesInfestationKitV1.json` (`chronology`), `infestationCountsInEcosystemV1` |
| I3 | Récompenses : **profil des Îles et vaisseau** | **Partiel** : le rite du menu crédite l'honneur au profil et range les crânes dans la salle des trophées du vaisseau ; le **foyer purgé** ne crédite que l'honneur (aucun crâne pour le vaisseau, aucun palier « crâne » au carnet) | `closeInfestationRite` / branche `infestationEvent` de `IslesModeV1.tsx` |
| I4 | Bestiaire : **carnet du masque**, parures portables **partout** | **Fait** (logique et panneaux) : carnet dans le panneau Bio-mask, parures portées dans tous les modes ; les parures ne sont pas dessinées sur le modèle (hors périmètre) | `islesInfestationRiteV1.ts`, `IslesInfestationCarnetPanelV1` |
| I5 | « Nuit du Semis » **validée telle quelle** | **Partiel** : code complet, mais la fiche la présente encore comme « proposition à valider » | `ISLES_INFESTATION_20261213.md`, section 2 |
| I6 | Enfants jamais cibles, blessés ni hôtes ; créatures originales | **Fait** : liste unique `exclusions.words.enfant`, cible `protected`, refus de l'hôte de salle ; `islesAsymWorldTargetV1` côté lot O | `islesInfestationDnaV1.json`, `islesInfestationPlayV1.ts`, `islesRoomModesV1.ts` |
| O1 | Le yautja gagne **aussi si l'humain meurt** | **Partiel** : gagné si l'humain tombe sous les coups d'un yautja (trophée ou plus aucun humain debout) ; une **mort dans le monde** (chute, noyade, bête, armée) d'un joueur de la manche n'est pas transmise au doyen : la manche l'ignore | `islesAsymOutcomeV1`, `asymSync` |
| O2 | L'humain gagne **si le yautja est tué** | **Partiel** : vrai sous les coups d'un humain (`yautja-abattus`) ; même trou pour une mort du yautja dans le monde | idem |
| O3 | L'avatar humain utilise le **modèle ARGOS** | **Partiel** : les autres joueurs voient l'humain en « unité tactique » ARGOS ; le joueur humain se voit encore lui-même en yautja | `IslesModeV1.tsx`, entité `me` |
| O4 | Reddition avec **couteau caché** | **Fait** : tirage du doyen, secret envoyé au seul humain, dégainer, bonus au couteau, faute si un rendu est abattu | `islesAsymSurrenderV1`, `islesAsymKnifeDrawV1` |
| O5 | L'humain rendu peut **revenir plus tard pour une plus grosse récompense** | **Manquant** : un rendu épargné rapporte `spareHonor` aux yautja, rien n'est gardé pour l'humain | — |
| O6 | Si l'hôte part, **le suivant reprend** | **Fait** pour la manche (`islesAsymTakeoverV1`, reprise si le dernier instantané a moins de 3 s, sinon manche annulée) et pour la salle d'attente (`islesAsymLobbyFollowV1`) ; le couteau caché connu du seul doyen parti est perdu | `asymSync` |

Tests existants relus : `tests/isles-infestation-*.test.mjs` (16 fichiers), `tests/isles-room-modes-v1.test.mjs`,
`tests/isles-room-modes-asym-match-v1.test.mjs`.

## 2. Ce que le lot V ajoute

*(rempli aux étapes suivantes)*
