# Recette navigateur — lot V (Story ISLES-LOT-V), 16 décembre 2026

Script : `scripts/qa-isles-lot-v-20261216.mjs` (IslesModeV1 de production empaqueté par esbuild via
`tests/browser/isles-hud-aaa.fixture.tsx`, Chromium + SwiftShader, 960×540, crochets `window.__islesV1` seuls).
Mesures brutes : `verification.json` (aucune erreur de page).

| Point | Statut | Preuve |
| --- | --- | --- |
| La chasse libre tourne avec le code du lot V (corps du chasseur, pas de manche en cours) | **Vérifié** | `01-chasse-libre-corps-du-chasseur.png` : chasseur yautja dessiné, HUD normal |
| Foyer d'Infestation forcé de nuit : événement temporaire (3 œufs, semeur en orbite, réserve coupée) | **Vérifié** | `02-foyer-de-nuit-hud.png`, `verification.json` (`eggs: 3`, `seeder.phase: orbit`) |
| Le foyer s'éteint à l'aube, sans victoire ni défaite | **Vérifié** | `03-foyer-eteint-a-l-aube.png` (« L'aube se lève : le foyer s'est éteint… »), `event: null` |
| Champ additif `asymReturnV1` relu par le profil | **Vérifié** (crochet `profilePatch`, puis retiré) | `verification.json` |
| Crânes d'un foyer **purgé** rangés pour le vaisseau et le carnet | **Non observable** seul (il faut tuer toutes les créatures du foyer) ; couvert par `tests/isles-lot-v-outbreak-v1.test.mjs` | — |
| Mort dans le monde pendant une manche, marques de retour, avatar ARGOS du joueur humain | **Non observable** (une manche demande deux clients en salle) ; logique couverte par `tests/isles-lot-v-asym-v1.test.mjs` | — |

**Défaut vu, antérieur au lot V** : sur la capture 02, le panneau « Infestation » recouvre les onglets de droite
(ÉTAT, CONTRATS, CLAN, FIL, AIDE) et le bouton « Bible ». À traiter dans le lot « Lisibilité HUD ».
