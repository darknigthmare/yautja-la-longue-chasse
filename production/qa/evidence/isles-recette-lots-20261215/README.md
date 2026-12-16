# Recette navigateur des lots A, F, H, K, L, M, N et rumeurs — The Isles (15 décembre 2026)

- **Story** : ISLES-RECETTE-LOTS-20261215 · **Type** : Integration (multi-systèmes) · **Gate** : BLOCKING (preuve navigateur des lots fusionnés)
- **Branche testée** : `codex/retour-du-chasseur-20261215` à `1b678c02db` (fusions #360, #361, #362, #364, #365, #366, #367, #368).
- **Script** : `scripts/qa-isles-recette-lots-20261215.mjs` (même montage que `qa-isles-lot-d-20261215.mjs` : le vrai `IslesModeV1` empaqueté par esbuild via `tests/browser/isles-hud-aaa.fixture.tsx`, Chromium headless, WebGL logiciel SwiftShader, 960×540, deviceScaleFactor 1). Mesures lues : `verification.json`.
- **Pilotage** : uniquement les crochets QA existants `window.__islesV1` (`travel`, `place`, `doorway`, `inside`, `entrances`, `facades`, `souterrains`, `supportCommand`, `vie`, `fauna`, `people`, `alert`, `calm`, `setHour`) et les touches du joueur (F5, X, Q) ; aucun crochet ajouté.
- **Écart avec la consigne** : pas de serveur `npm run dev` (vinext). Le worktree est partiel (sparse, sans `public/`, 13 Go) et le disque n'avait que 1,3 Go libre ; le cache de dev se serait écrit dans `node_modules` partagé avec le dépôt principal. Les ressources `/game` et `/audio` sont servies en lecture seule depuis le `public/` du dépôt principal (autre branche : quelques ressources peuvent différer). Aucune sortie de build sur disque (esbuild en mémoire).
- Aucune mesure de performance (rendu logiciel). Aucun enfant n'a été ciblé ni blessé ; les captures n'en montrent aucun blessé.

## Captures

| Fichier | Lot | Ce que montre la capture (vue par le testeur) |
|---|---|---|
| `01-lot-n-fil-de-chasse.png` | N | Tiroir « Fil de chasse » (F5) ouvert à l'autel de Verdant : trois boucles (La traque, Les contrats du clan, Le bac à sable · active) ; le texte lu dans le DOM contient aussi « Campagne · Chapitre 1/9 · L'arrivée · fil ARGOS » et « Arcs ouverts : aucun ». |
| `02-lot-l-armurerie.png` | L | Panneau « Armurerie et échanges » : matériaux (os 0 · cuir 0 · composants 3), « Aucune monnaie », rappel que forge/soute/émissaires sont au repaire, pièces portées (brassard, ceinture, épaulière, cape : rien). Le DOM liste l'armurerie du clan (Brassard de prise remis au rang 2, rang actuel 1). |
| `03-lot-k-chien-pister.png` | K | Après `convoquer · pister` : le chien du chenil (Kreth Corne-Fendue) est à côté du chasseur, message « Kreth Corne-Fendue : pister une odeur. » |
| `04-lot-k-clan-couvrir.png` | K | Après `convoquer · couvrir` à l'alerte 0 : refus attendu « Le clan ne se déplace que pour une proie légendaire ou une alerte 3 et plus. » (le membre du clan n'apparaît pas). |
| `05-lot-a-interieur-fait-main-chutes.png` | A | Intérieur « Derrière le rideau d'eau » (verdant-chutes), entré par G ; lieu fait main, pas un intérieur généré. |
| `05b-lot-a-interieur-genere-bourg.png` | A | Intérieur du lycée de Hollowpine entré par la porte d'une façade (`interieur-lycee-hollowpine`) : salles meublées (tables, cartons, armoires), « G sortir ». |
| `06-lot-a-affut-vision-normale.png` | A | Ashgrove (Grayhaven, ville abandonnée) en vision naturelle. |
| `07-lot-a-affut-vision-biomask.png` | A | Même endroit en vision thermique Bio-mask (touche X) : aucune entaille d'affût visible ici (ce n'est pas un affût ni un perchoir). |
| `08-lot-m-acces-souterrain.png` | M | Porche des grottes de Verdant en vision Bio-mask ; `souterrains()` : 90 accès V2 ; journal « Passage vers le dessous noté sur la carte ». |
| `09-lot-m-sous-terre.png` | M | Sous terre dans le réseau `verdant-karst-1` : ligne HUD « Sous terre · Grottes karstiques · conseil : vision thermique · fuite : porche — La canopée · 134 m » et « G sortir par la fuite » (alerte 4 → sortie de fuite). |
| `10-lot-h-ecosysteme.png` | H | Ashgrove (vue de surface) ; aucun animal à l'écran. `vie()` lu : jour des populations 0, rats au repos à proximité. |
| `11-lot-f-civils-bourg.png` | F | Maple Hollow, zone résidentielle, en plein jour, alerte 0 : 13 civils dans la zone (9 au repos, 4 en marche), aucun dans le cadre. |
| `12-lot-f-rumeurs-reactions.png` | F + rumeurs | Après 20 s sur place : seuls les états `idle` et `walk` ont été lus ; aucune fuite, appel, tournage ni sidération. Types présents : commerçant, enfant, villageois, facteur (aucun curieux ni chasseur de primes). |

## Statut par lot

| Lot | Statut | Preuve | Raison exacte |
|---|---|---|---|
| A — habitat, intérieurs générés, entailles d'affût Bio-mask, repères contextuels | **Partiellement** | 05, 05b, 06, 07 | Les intérieurs s'ouvrent et sont meublés (05b). Je n'ai pas pu établir qu'un intérieur précis est *généré* plutôt que fait main : aucun crochet n'expose l'origine de l'aménagement. Les entailles d'affût n'ont pas été vues : aucun crochet ne donne la position d'un affût ou d'un perchoir, et le site essayé (Ashgrove) n'en est pas un. Les repères contextuels n'ont été observés qu'à travers la marque d'accès souterrain du lot M (journal). La répartition de l'habitat (LD1) n'a pas été évaluée visuellement. |
| F — quatre réactions des civils, mémoire par zone | **Partiellement** | 11, 12 | Des civils peuplent le bourg de jour. Aucune des quatre réactions n'a été déclenchée : aucun crochet ne force la détection du chasseur (camouflé par défaut) ou un incident. La mémoire par zone n'est pas observable sans incident. |
| H — écosystème autour du joueur | **Partiellement** | 10 | Les données `vie()`/`fauna()` répondent (populations, animaux proches). Je n'ai observé ni chaîne alimentaire, ni migration, ni oiseaux qui trahissent : aucun crochet n'avance les jours de jeu de l'écosystème, et l'écran ne montre aucun animal. |
| K — compagnons convocables | **Vérifié** (chien) / **partiellement** (clan) | 03, 04 | Le chien vient et s'affiche. Le membre du clan est refusé à l'alerte 0, comme le veut la règle. Il n'a pas été convoqué à l'alerte ≥ 3 ni près d'un légendaire. |
| L — équipement et économie | **Partiellement** | 02 | Le panneau, les matériaux, les emplacements et l'absence de monnaie sont visibles. Les actions (équiper, fabriquer, échanger, entretenir) exigent d'être à un repaire découvert ; elles n'ont pas été jouées. |
| M — souterrains approfondis | **Vérifié** | 08, 09 | L'entrée par G, la ligne HUD sous terre (réseau, vision conseillée, fuite) et la sortie de fuite proposée à l'alerte 4 ont été observées. Les raccourcis entre accès et les crues n'ont pas été testés. |
| N — boucles, durée, campagne, arcs | **Partiellement** | 01 | Les trois boucles, le chapitre 1/9 et la zone des arcs sont visibles. La durée selon la cible (chasse engagée) et l'ouverture d'un arc n'ont pas été déclenchées. |
| Rumeurs — civils qui filment, curieux et chasseurs de primes | **Non observable** | 12 | Aucun civil n'a filmé : le tournage suppose que le chasseur soit vu, et aucun crochet ne le permet. Sans vidéo, il n'y a pas de rumeur ni de visiteurs. |

## Défauts et remarques vus

1. **01 (UI, mineur)** : le tiroir « Fil de chasse » recouvre la moitié droite de la boîte de dialogue de scène (I-SC-01) ; le texte de la scène est coupé derrière le panneau. Le panneau d'armurerie (02) fait de même.
2. **05b (à vérifier)** : dans l'intérieur du lycée de Hollowpine, le bandeau de lieu affiche « Hollowpine · souterrain · 2.5 Zone du lycée ». « souterrain » pour un bâtiment en surface semble être le libellé générique de `inside`.
3. **Armurerie (test)** : le clic Playwright sur le bouton « Armurerie » attend en vain que l'élément soit « visible, enabled and stable ». Un `dispatchEvent('click')` l'ouvre. Le bouton est peut-être recouvert ou en mouvement (animation). La cause n'a pas été établie.
4. Aucune erreur de page (`pageerror`/`console.error`) pendant la recette.
