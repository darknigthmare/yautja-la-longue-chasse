# Recette navigateur : suite de la Bible, mode archipel des Îles (2026-12-13)

- Branche : `claude/isles-bible-suite-1797164398` (worktree `/home/user/main-wt`). La correction ci-dessous n'est pas commitée.
- Script : `scripts/qa-isles-bible-suite-v1.mjs`. Le service est celui de `qa-isles-bible-v1.mjs` : bundle esbuild, serveur HTTP node, `NEXT_PUBLIC_ISLES_V1_QA=1`.
- Navigateur : Chromium headless de playwright-core, WebGL via SwiftShader (rendu logiciel). Vue 1280×720, deviceScaleFactor 1.
- Données brutes : `report-qa.json`. Il contient les étapes, les comptes, les temps de frame, les anneaux et le sol sous chacun, ainsi que le sha256 de chaque capture.
- Relancer : `node scripts/qa-isles-bible-suite-v1.mjs`. Pour quelques étapes seulement : `--stages load,panel,a11y,quality,trial,siege,save`.

## Verdict

**6 étapes sur 7 passent. L'étape 5 (épreuve) échoue** à cause d'un défaut de contenu et d'intégration, décrit plus bas. Sur toute la session, il n'y a eu aucune erreur de page ni de console.

| # | Étape | Résultat | Preuve |
|---|---|---|---|
| 1 | Suite présente au chargement, bande HUD | **OK** : 59 routes, 134 points, 27 lieux souterrains ; objectif guidé, sous-titre et radio dans le DOM | `01-chargement-bande-hud.png` |
| 2 | Panneau Bible, 5 onglets | **OK** : chaque onglet affiche son contenu. G à l'étal de Mara (1N.4 [76,-186]) ouvre le panneau. Le marché répond « Le marché noir de Mara n'est pas ouvert. » (contexte d'histoire ou d'heure) | `02` à `06` |
| 3 | Qualité basse, moyenne, haute | **OK** : les comptes changent (voir le tableau). Les lampadaires restent à 0 partout (remarque R1) | `08`, `09` |
| 4 | Accessibilité | **OK** : en « grand », la police passe de 12 à 15 px (×1,25, encadré objectif). Les flashs sont à 0,25 dans le HUD et dans `--isles-flash` du voile météo | `07-accessibilite-texte-grand.png` |
| 5 | Épreuve chronométrée | **ÉCHEC partiel** : l'ouverture par la visite, l'indice G, le départ avec G, l'anneau 0 et le chrono fonctionnent. **Aucune course ne peut être finie**, donc aucune médaille (défaut D1) | `10-epreuve-chrono-toits-de-calder.png`, `11-epreuves-medaille-enregistree.png` (liste sans médaille), `echec-trial.png` |
| 6 | Siège d'Ironhook | **OK** : `suiteStartSiege()` passe le siège à running, étape 1 (digue). G maintenu 3 s à la digue coupe `projecteur-1` (`holds` 3,02 s). La radio de la garnison annonce « Contact sur la digue ! ». L'étape 1 n'est pas terminée : il reste 4 projecteurs et 6 gardes, non joués | `12-siege-digue-projecteur-coupe.png` |
| 7 | Sauvegarde aller-retour | **OK** : après `persist()` et un rechargement de page, `bibleSuiteV1` est identique (épreuves ouvertes, réglages dont les flashs à 0,25, siège en cours). **La médaille n'est pas vérifiée**, puisque l'étape 5 n'en produit aucune | `13-apres-rechargement-epreuves.png` |
| 8a | Aucune erreur pageerror ou console | **OK** : 0 (les 404 de ressources absentes du clone partiel sont filtrées, comme dans le script de référence) | n/a |
| 8b | Enfants jamais ciblables | **OK, mais la vérification est vide** : la suite n'a fait apparaître aucun spawn pendant la session (0 observé). Aucun `enfant` ni `lyceen` ne figure dans `subjects()` | n/a |

## Comptes de dessin du monde (Calder 4.1, 22 h, temps clair)

| Qualité | lampadaires | lumières | cheminées |
|---|---|---|---|
| basse | 0 | 0 | 3 |
| moyenne | 0 | 8 | 3 |
| haute | 0 | 13 | 3 |

Source : `suite().out.render.world.draw`, avant les plafonds de l'UI (0/0/2/4, 24/12/6/10, 80/40/12/24).

## Temps de frame (rAF, 10 s par mesure, même lieu et même heure)

| Qualité | images | médiane | p95 | ≈ fps |
|---|---|---|---|---|
| basse | 30 | 333,3 ms | 383,3 ms | 3,0 |
| haute | 31 | 316,7 ms | 383,4 ms | 3,2 |

**Réserve :** Chromium headless, WebGL rendu en logiciel par SwiftShader, CPU partagé du conteneur. La frame est limitée par le rendu logiciel. L'écart entre basse et haute est dans le bruit : la suite ne dessine que 13 volumes de plus en haute qualité. Ces chiffres ne sont pas des fps de joueur et ne permettent pas de juger le coût de la qualité. Il faut une mesure sur GPU réel.

## Correction faite (1)

**C1 : `app/game/IslesModeV1.tsx`, priorité de G au départ d'une épreuve.**
- Constat : au départ des « Toits de Calder », l'indice « G : commencer l'épreuve » s'affichait, mais G accrochait le chasseur sous le métro M1 qui passait (journal : « Agrippé : le dessous. »). La prise du véhicule passe avant `gFree`, donc l'épreuve ne pouvait pas démarrer près d'une ligne de transport.
- Correction : si le dernier pas de la suite montre un départ d'épreuve à 6 m ou moins (`ISLES_BIBLE_SUITE_HOST_V1.trialStartMeters`), la recherche de véhicule est sautée et G reste libre pour la suite. La porte (`passDoorway`) garde sa priorité. Le diff fait 5 lignes, plus l'import.
- Vérifié : en navigateur, le départ par G marche ensuite. ESLint `--max-warnings=0` : exit 0. Tests `isles-bible-suite*`, `isles-bible-save-v1`, `isles-biomask-profile-v3` : 128/128. `tsc` n'a pas été relancé.

## Défauts ouverts (non corrigés : ce n'est pas une correction locale évidente)

**D1 (S2) : les anneaux des épreuves sont placés à une hauteur absolue qui ne correspond pas au terrain.**
- Cause : `islesSuiteTrialRingsV1` (`islesBibleSuiteTrialsV1.ts`) pose `y = ring.h`, une hauteur au-dessus de 0. Or le monde a du relief et des bâtiments.
- Les toits de Calder (sol mesuré sous chaque anneau) :
  - l'anneau 0 est à 48 m au-dessus d'une voie ferrée (sol à 0), sans toit dessous ;
  - les anneaux 1, 2, 4, 6 et 7 (52, 60, 72, 96, 110 m) sont *à l'intérieur* de tours dont le toit est à 310, 252, 153, 108 et 174 m ;
  - les anneaux 3 et 5 flottent au-dessus de la rue.
  - Le chasseur posé à l'anneau 1 se retrouve sur le toit, à 310 m : l'anneau ne peut pas être franchi.
- Les ruines antiques (Solana 11.4) : tous les anneaux (4 à 22 m) sont *sous* le sol, qui est entre 78 et 89 m.
- Effet : aucune course ne peut être terminée et aucune médaille gagnée. L'aller-retour de sauvegarde d'une médaille ne peut donc pas être vérifié.
- À trancher par le concepteur et le programmeur gameplay. Soit `h` est relatif au sol, et l'hôte doit recevoir une fonction de hauteur du terrain sans bâtiments. Soit chaque anneau est ré-ancré sur de vrais toits. Les tests unitaires n'ont pas vu le défaut, parce qu'ils ne connaissent pas le terrain.

**R1 (à vérifier) :** aucun lampadaire de route n'est dessiné à Calder, quelle que soit la qualité, alors que 59 routes sont tracées. Le centre de Calder peut ne pas avoir de route de la suite assez proche. À vérifier sur un tronçon connu.

**R2 (S3, UI) :**
- La bande de sous-titres (bas, au centre) chevauche la barre du biomask et la carte de saison de droite (captures `07` et `10`).
- L'encadré objectif ou indice (haut gauche) recouvre l'en-tête « Endurance » du panneau d'état (`07`).
- À revoir par le programmeur UI.

**R3 (recette) :** le crochet `travel(x, z)` pose le chasseur sur l'ancre de la zone et ignore le décalage. Le script complète donc avec `place()` pour l'étal de Mara et la digue. Ce n'est pas un défaut joueur.

**R4 :** le siège enregistre `spotted: true` dès l'arrivée, parce que le cordon d'ARGOS met Ironhook en alerte 5. On ne peut pas jouer l'étape 1 « sans donner l'alerte » quand on arrive par le voyage rapide. À confirmer côté conception.

## Non couvert

- Une course finie et sa médaille (bloqué par D1).
- La suite de l'étape 1 du siège et les étapes 2 à 5.
- Un échange au marché : il est fermé dans ce contexte.
- Les apparitions d'enfants : aucune pendant la session.
- La revue artistique.
- Une mesure de performance sur GPU réel.
