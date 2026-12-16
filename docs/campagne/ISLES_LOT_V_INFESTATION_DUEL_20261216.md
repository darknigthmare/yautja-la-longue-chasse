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

## 2. Ce que le lot V ajoute (étape 2)

| # | Changement | Code | Données |
| --- | --- | --- | --- |
| I3 | Un **foyer purgé** donne aussi un crâne par forme tuée, rangé dans `profile.trophies` (la salle des trophées du vaisseau, provenance : l'île du foyer), et le palier « crâne » du carnet du masque. Rien pour un foyer perdu ou éteint à l'aube ; un foyer n'est payé qu'une fois (`infestationRitesClosedV1`). Pas de carrière ni de parure : elles restent au rite. L'honneur du foyer reste crédité comme avant | `islesInfestationOutbreakSpoilsV1` (`islesInfestationRiteV1.ts`), branche `infestationEvent` de `IslesModeV1.tsx` | `islesInfestationKitV1.json` (`rewards.trophy`, inchangé) |
| I5 | « Nuit du Semis » : la fiche Infestation la dit validée telle quelle (section 2) | `ISLES_INFESTATION_20261213.md` | — |
| O1, O2 | **Mort dans le monde** pendant une manche (chute, eau, bête, armée) : le client du joueur le dit une fois au doyen (`asymFall`), qui le met à terre sans trophée, sans honneur et sans faute. Un humain mort : le yautja gagne quand plus aucun humain n'est debout ; un yautja mort : les humains gagnent quand plus aucun yautja n'est debout | `islesAsymFallV1`, message `asymFall` (contrôlé, porte de débit), `asymSync` | `asymmetric.match.minIntervalMs.asymFall` |
| O3 | Le joueur humain d'une manche **se voit lui-même** en « unité tactique » ARGOS, comme les autres le voient | entité `me` de `IslesModeV1.tsx` | — |
| O5 | **Marques de retour** : un humain rendu et épargné jusqu'à la fin d'une manche (en jeu, couteau jamais dégainé) gagne une marque (au plus 3). Sa prochaine manche jouée comme humain et gagnée par les humains rapporte `returnWinHonor` (50) par marque ; perdue, les marques s'effacent ; un abandon ne change rien ; joué en yautja, elles attendent. **La récompense va aux deux camps** (décision de l'utilisateur) : le yautja qui prend le trophée d'un humain **armé** revenu avec N marques gagne `returnHuntHonor` (25) × N d'honneur en plus ; l'humain rendu et désarmé ne rapporte rien (pas de trophée sur un désarmé). Les marques sont annoncées avec le siège (`asymSeat.marks`, facultatif), plafonnées par le doyen à `returnMarkMax`, puis portées par le siège, le joueur de la manche et les instantanés | `islesAsymReturnV1`, `islesAsymMarksOfV1`, `islesAsymReturnHuntHonorV1` (appelé par `islesAsymHitV1`), `finish` et `apply` de `asymSync` | `asymmetric.match.returnMarkMax`, `returnWinHonor`, `returnHuntHonor` |

Sauvegarde : un seul champ additif, `asymReturnV1` (entier 1 à 9, absent sinon) dans `yautja.isles.profile.v1`
(`islesSaveV1.ts`). Les crânes du foyer utilisent les champs existants (`trophies`, `infestationBestiaryV1`,
`infestationRitesClosedV1`). Le protocole de salle reste au numéro 1 : un client sans le lot V ignore `asymFall`. Le champ
`marks` (siège, joueur de manche, instantané) est facultatif et absent à zéro : un ancien client l'ignore, et le doyen ne
croit jamais plus de `returnMarkMax` marques (le nombre reste déclaré par le profil du joueur, sans preuve possible côté doyen).

## 3. Vérifications

- **Tests unitaires (étape 3)** : `tests/isles-lot-v-outbreak-v1.test.mjs` (5) et `tests/isles-lot-v-asym-v1.test.mjs` (9),
  14 réussis ; existants relancés : `isles-room-modes-*`, `isles-room-v1`, `isles-infestation-*`, 230 réussis.
- **Sources** : ESLint sans avertissement sur les fichiers modifiés ; `tsc --noEmit` : aucune erreur dans les fichiers des Îles
  (les erreurs restantes viennent des fichiers absents du checkout partiel).
- **Navigateur (étape 4)** : [preuves](../../production/qa/evidence/isles-lot-v-20261216/README.md). Vérifié : chasse libre,
  foyer forcé de nuit, foyer éteint à l'aube, champ additif relu. Non observable seul : la purge d'un foyer, une manche en
  salle (deux clients). Défaut antérieur relevé : le panneau Infestation recouvre les onglets de droite.
- Aucune revue artistique ni mesure de performance n'a été faite pour ce lot.

## 4. Interprétations à valider

1. **« Le yautja gagne aussi si l'humain meurt »** est lu comme : toute mort de l'humain compte, y compris une mort dans le
   monde (chute, noyade, bête, armée), mais elle n'est **pas un trophée** (seuls les coups du yautja en donnent). Si
   plusieurs humains jouent, la manche continue tant qu'un humain reste debout (règle existante `trophiesToWin` inchangée).
   Le code du clan est gardé : abattre un humain rendu et désarmé reste une faute qui donne la victoire aux humains. **À valider.**
2. **Symétrie** : un yautja mort dans le monde compte comme « yautja tué » (victoire des humains, texte `yautja-abattus`). **À valider.**
3. **« L'humain peut revenir plus tard pour une plus grosse récompense »** : **décidé, la récompense va aux deux camps.**
   L'humain garde ses marques de retour (profil), payées à sa prochaine manche gagnée comme humain (50 d'honneur par marque,
   3 au plus), perdues s'il perd ; le yautja qui prend le trophée de cet humain armé gagne 25 d'honneur de plus par marque.
   Seules les valeurs (`returnWinHonor`, `returnHuntHonor`, `returnMarkMax`) restent à régler en jeu.
4. **Reprise par le joueur suivant** : gardée telle quelle (reprise si le dernier instantané a moins de 3 s, sinon manche
   annulée ; le couteau caché connu du seul doyen parti est perdu). Une reprise systématique ou la transmission du couteau
   demanderaient un changement de protocole. **À valider.**
5. **Récompense « profil + vaisseau » du foyer** : crânes et carnet oui ; carrière du rite et parures non (le foyer n'est pas le
   rite). **À valider.**
6. **Chasseur humain armé** : il est dessiné, comme l'agent d'ARGOS, avec le modèle ARGOS (« unité tactique »). **À valider.**
