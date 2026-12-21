# SPEE V11.1 · A01 — Actualisation de G00 sur les deux `main`

**21 décembre 2026 · M0 / P0 · A01 PARTIEL, non clos.** Les trois jobs historiques publiés par GitHub Actions passent. Ils ne rejouent pas les 97 tests et 9 contrôles de G00, ni les sept suites de clôture. Deux entrées du témoin ont changé ; un contrôle attend encore 102 zones au lieu des 107 présentes. Les droits de réemploi des médias P0 ne sont pas acquis. **Préparation d'A02 : oui. Activation, intégration de contenu, fusion ou publication : non.** Le défaut de validation de Base est corrigé en amont ; **H01 reste ouvert côté jeu**.

**Nature de la preuve : CI consultée, pas d'exécution locale.** Lecture des objets Git épinglés et de l'API GitHub en GET uniquement. Aucun lancement de test, installation, génération, rejeu navigateur, modification de dépôt, de données ou de profil par l'auditeur. Les deux livrables sont hors dépôt. Les constats de source, les résultats de CI et les prévisions de panne sont distingués ci-dessous.

## 1. Révisions et portée

| Dépôt | Référence du 20 décembre (`docs/spee/SPEE_G00.md`) | Départ confirmé par `commits/main` et la CI |
|---|---|---|
| `darknigthmare/yautja-la-longue-chasse` | `7cf808603b674328b0146d313f4cbb0ee981ba26` | [e359ed285e22efe118dd542f857918ee31de9d0c](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/e359ed285e22efe118dd542f857918ee31de9d0c) · fusion #418 |
| `darknigthmare/Yautja_Base` | `77621eb9bcbe4db638edba7af91d1156cb71c1f1` | [12c352a9cbdfd5dd89429d3df9f97200d11ca1ba](https://github.com/darknigthmare/Yautja_Base/commit/12c352a9cbdfd5dd89429d3df9f97200d11ca1ba) · fusion #14 |

- [Comparaison jeu](https://github.com/darknigthmare/yautja-la-longue-chasse/compare/7cf808603b674328b0146d313f4cbb0ee981ba26...e359ed285e22efe118dd542f857918ee31de9d0c) : +133 commits, 0 en retard. La liste REST des fichiers s'arrête à 300 ; ce n'est pas la taille du diff. Complément par sous-arbres et blobs. #414 apporte le dossier SPEE, #415 notamment les Îles, #416 les optiques et le support du canon, #417 les sons, voyages et suivi. Par rapport au premier parent `87a2ef2d`, #418 ne touche que `scripts/qa-isles-multiclient-v272.mjs` et `docs/qa/current-integration-20261208/runtime-inputs.json` (+16/−10). Il ne s'agit pas d'une mise en service de SPEE.
- `app/game/buildInfo.ts:2-6` : contenu **V112**, distribution **1.6.1** inchangés ; ne pas les confondre avec V113 de l'inventaire ou V11.1 de cet audit. Blobs inchangés : `package.json` `5d235029e05e58648c973ded74e7a4bf3d7201eb`, `package-lock.json` `7f2e99740b4466cd8494d48c5457d92cccd5d0c2`. `engines.node=24.x`, React 19.2.8, Next 16.3.5, Three 0.186.1. Pas de migration.
- [Comparaison Base](https://github.com/darknigthmare/Yautja_Base/compare/77621eb9bcbe4db638edba7af91d1156cb71c1f1...12c352a9cbdfd5dd89429d3df9f97200d11ca1ba) : +3 commits, 0 en retard, 24 fichiers. Le repli G00 `f25ac689b62e9188aec6c489f7aac46fa9195203` est un troisième point de comparaison, pas le nouveau `main`. Les repères `d9d23e0e` / `32018b8d` des annexes plus anciennes ne sont pas la baseline retenue.
- Lecture ciblée : `AGENTS.md` des deux dépôts, guide `docs/GAMEDEV_AGENT_GUIDE.md`, Bible native et suivi §3, mises à jour finales V11 de `SPEE_Bible.md` et `SPEE_Prompt_Astra.md`, `SPEE_Consolidation_V110.md`, `SPEE_G00.md`, `SPEE_Ordonnancement_V109.md` §1–3 et annexes citées. Priorité au comportement natif, aux identités distinctes par œuvre, au jeu historique et aux sauvegardes isolées. Pas de données privées, jamais de cible mineure. Guides externes du manifeste et guides locaux Next sous `node_modules` non vérifiés ici ; à lire avant code. Les noms de fichiers SPEE ci-dessous sont relatifs à [docs/spee/](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/e359ed285e22efe118dd542f857918ee31de9d0c/docs/spee).

## 2. PR ouvertes et écarts de branches

GET `repos/darknigthmare/<dépôt>/pulls?state=open&per_page=100` relu le **21/12 à 13:05:28 UTC**, brouillons inclus ; comparaison par numéro, tête et cible avec G00 et `branches.csv`. Une page suffit par liste. Les PR restent mobiles, contrairement aux deux SHA de l'audit.

### Jeu : 9 → 8 ouvertes ; 5 → 8 vers `main`

**Quatre conservées** à branche, SHA complet et cible inchangés ; **quatre nouvelles**, **cinq sorties**. Toutes les ouvertes ci-dessous ciblent `main`. Les fichiers indiqués sont des recoupements, pas des verdicts de conflit.

| PR | Branche et tête | Écart / secteur à coordonner |
|---|---|---|
| #422 | `claude/reprise-331-apparence-1221` · `fb94c850e6119d07d0278123f99c15ca464d9ecb` | Nouvelle · reprise #331, apparence, `GameClient.tsx`, `save.ts` ; V14 proposée, pas acquise |
| #421 | `claude/reprise-330-plasmacasters-1221` · `e27b7f3fff8feb059b94ece41f8906583634462b` | Nouvelle · reprise partielle #330, arsenal, `package.json` |
| #420 | `claude/isles-lot-as-perchoirs-plan-ilot-1221` · `ce653ff4a898593dc82da5c325cd07ff2be35638` | Nouvelle · perchoirs et plan, `IslesModeV1.tsx` |
| #419 | `claude/isles-lot-ar-arene-entrainement-1221` · `2123acc87843a8cf89eaa1d4effc1c3443018662` | Nouvelle · entraînement, `IslesModeV1.tsx` |
| #331 | `feature/jh87-shared-appearance-v4-20261211` · `3f132911b587346c148174a20d2a79a1cf47dc45` | Conservée · brouillon · apparence, `GameClient.tsx`, `save.ts` |
| #330 | `feat/plasmacaster-articulation-20261211` · `49a6733e11155d0ae594ad9444ca34349ef499c6` | Conservée · canon, atelier, `package.json` |
| #323 | `feature/fps-continuation-20261210` · `8514df207b70322758e99a7c1e5422982b70aa2a` | Conservée · brouillon · FPS, `GameClient.tsx`, `IslesModeV1.tsx` |
| #319 | `feature/biomask-lifecycle-v1-20261210` · `d30d20b3003cce3eb67387a4041019618ee1e897` | Conservée · masque, persistance, `GameClient.tsx`, `IslesModeV1.tsx`, `save.ts` |

`pulls?state=closed&per_page=100` : les cinq suivantes sont fermées le 20/12, **`merged_at=null` pour ces PR**. Têtes et cibles à la fermeture conformes au CSV : #412 `8df0e656` → `codex/retour-du-chasseur-20261215`, #327 `67a26f2a` et #326 `8782a989` → `codex/bible-continuation-phase2-20261210`, #324 `d514a787` → `integration/resume-github-3-20261210`, #318 `b8d8109c` → `main`. Cela ne prouve pas l'absence du code : **`8df0e656e04c` apparaît dans le comparatif de commits jusqu'à `e359ed28`**, malgré la fermeture de #412. Ne pas réappliquer aveuglément un lot.

GET `pulls/<n>/files?per_page=100` : listes lues pour #419–422, #330–331 (page 2 incluse si nécessaire), première page seulement pour #319 et #323. Pas de modification directe de `CampaignMainMenu.tsx` ou `CampaignFrontEnd.tsx` repérée dans ces extraits. Les `base.sha` des PR ne sont pas toutes les têtes actuelles de `main`. Actualiser les diffs complets avant la branche A02 ; coordonner aussi les reprises #421/#422 avec leurs originales.

### Base : 2 → 2 ouvertes, toutes deux brouillons vers `main`

| PR | Branche et tête actuelles | Rapprochement |
|---|---|---|
| #13 | `audit/phg-lots-31-40` · `f7e6d5029de29522e47027bcf93be820ae65ebb5` | Candidats PHG et structure |
| #12 | `audit/customisation-consolidation-20261218` · `7cf78b4d765399e2c775dac5f813b342a80b2a7a` | Revue de personnalisation |

G00 donne le nombre, `SPEE_Correspondances_Base_V105.md:59` confirme les numéros et sujets ; `branches.csv` ne liste que le jeu. Pas de comparaison de SHA Base antérieurs non consignés. #14 est **fusionnée**, hors liste ouverte.

Repère de volumétrie `branches?per_page=100` : jeu **1 073 entrées déduites** de la pagination (page 11 : 73, page 12 : 0), contre 1 016 noms relevés ; pas de nouveau dédoublonnage ni de comparaison des contenus de toutes les branches. Base **48** contre 47, dont 41 `rebuild/` et la branche `claude/catalogue-130-erreurs-1221`. Les 72 220 chemins de G00 ne sont pas un décompte actuel vérifié.

## 3. Bible, PROGRESSION et matrice

- [Bible de campagne](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e359ed285e22efe118dd542f857918ee31de9d0c/docs/campagne/BIBLE_DE_CAMPAGNE.md), blob `e66fec9466a835546cb69620db54d853466cc9b1` inchangé. L5–13 : 92 corps, 40 reconnaissances, huit chasses historiques et carrière PIT distinctes. L214, 1106–1108, 3497, 3521 : mode Îles depuis le menu, Verdant libre, plan d'archipel, sessions de test temporaires. Ne pas prendre le premier plan de 12 × 12 km pour le repère courant. L312 et 479 s. : règles d'honneur du clan ; L2307, 2318, 2329 : acquisition de la coque, huit salles puis trajet. Le hangar n'établit pas la possession d'un appareil.
- [PROGRESSION.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e359ed285e22efe118dd542f857918ee31de9d0c/production/progression-20261214/PROGRESSION.xlsx) : binaire ZIP, **lecture ciblée du XML non compressé** (`docProps/app.xml`, cellules `Exigences R7` ci-dessous), pas une validation complète sous Excel. Blob `48934a5c373340851419aa592b7ff7c2ee16c7df` → `09fe4fc1e7ce2b0c28632bacd4016b3b2951b25f`, **47 → 48 feuilles**. Les huit autres blobs de `provenance_excel.json`, dont `docs/YAUTJA_V99_SUIVI.xlsx`, concordent par `blob_sha`. Les 2 683 lignes et les 239 feuilles globales de G00 restent des mesures datées. Ne pas déclarer `qa/verifier_excel.py` conforme sur le nouveau blob.
- `production/progression-20261214/{README.md,BILAN.md,references.json,rebuild.mjs}` : bilan du 20/12, référence `3c9430ee`, essais `5665b98f`, 52 indicateurs, voyages 119 → 126/146. R7 : 246 exigences, 29 partielles. Ce n'est pas une mesure SPEE. #414 est citée dans `references.json:28-30` en tant que **dossier**. Recoupement des cellules avec `registre_r7.csv` et la source du générateur `docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv`.
- **`SPEE_Matrice_V11.xlsx` est binaire, XML compressé** (blob `3af6984030d0bdae079b21987da4b53d4c7a6175`). Pas d'interprétation des cellules/formules. Lecture de `SPEE_Tracabilite_V101.md`, `tracabilite.csv`, `tickets.csv`, `scenarios.csv`, `registre_r7.csv`, `modeles.csv`, `systemes.csv` et des registres de preuves. État CSV : **150 ouverts dont 64 P0**, 65 scénarios ; aucun critère validé par cet audit.

| Critère / ticket | Ligne native `Exigences R7` et état observé | Résultat à reporter sur copie de suivi |
|---|---|---|
| ARM94-03, TRP98-03 · A01 | 219 · `SYS08-R6-11`, P2 natif, à démarrer | QA-040 : inventaire et liens partiels §6 ; P0 d'audit SPEE ≠ production artistique terminée |
| HON99-01 · A01 | 29 · `SYS06-R1-01`, partiel | QA-061/064 : règles repérées, événements et destinataires à éprouver |
| COM93-01 · A02 | 113 · `SYS14-R4-01`, partiel | QA-002/003/010 : frontières PIT et campagne, aucun gain par le mode local |
| INT100-01 · A02 | 181 · `SYS18-R5-09`, à démarrer | QA-002/003/004 : retour sans import implicite d'acteur, résultat ou terrain |
| INT100-03 · H01 | 5 · `SYS03-R1-01`, à démarrer | QA-001/012 notamment : révision productrice identifiée, contrôle consommateur manquant |

`tickets.csv:2-6` : A01 couvre QA-001, 002, 012, 040, 061, 064. Lecture et comparaison ne ferment aucun essai en situation. Conserver ces références, les SHA et les liens de preuve avec les états ouverts ; ne pas écraser le relevé V11.

## 4. Témoin historique — ce qui a réellement tourné

### 4.1 Référence locale archivée, uniquement sur `7cf80860`

`SPEE_Baseline_Historique.md`, `qa/rejouer.sh`, `qa/sources.sha256`, `qa/historique.tap:585-592`, `qa/controles.tap:57-64`. Linux x64, Node **24.24.0**, sortie 0 selon le rapport : 97/97 (122,497528 ms) et 9/9 (15,912959 ms), aucun échec, saut, abandon ou TODO. Ces temps TAP ne mesurent pas le jeu.

| `tests/` du témoin | Cas réussis alors | Sur `e359ed28`, CI du `main` |
|---|---:|---|
| `isles-archipelago-v1.test.mjs` | 4 | Non exécuté par le workflow observé |
| `isles-living-world-v1.test.mjs` | 8 | Idem |
| `isles-qa-flash-yield-v277.test.mjs` | 4 | Idem |
| `campaign-resume-priority-v94.test.mjs` | 30 | Idem |
| `held-direction-v94.test.mjs` | 11 | Idem |
| `native-image-preload-v94.test.mjs` | 17 | Idem |
| `phase-clock-v94.test.mjs` | 15 | Idem |
| `page-activity-v94.test.mjs` | 2 | Idem |
| `audit-wiring-v94.test.mjs` | 6 | Idem |

Les neuf contrôles hors `tests/` (`docs/spee/qa/controles.mjs:37-149`) portent sur centres/échelle, contours, réseaux souterrains, accessibilité, météo, temps actif, orbites, retour vaisseau et camouflage V14. **Pas de nouveau TAP pour ces contrôles.** Les six fichiers V94 ci-dessus ne constituent pas `test:audit:v94` entier : celui-ci inclut `production-pipeline-v94.test.mjs`.

### 4.2 Rejeu disponible : workflow historique sur les deux SHA

GET `repos/darknigthmare/yautja-la-longue-chasse/commits/e359ed285e22efe118dd542f857918ee31de9d0c/check-runs?per_page=100&filter=latest` : **3 checks, 3 `completed/success`, 0 échec Actions** à 13:05:10 UTC. Un seul run pour ce SHA : [#254 · 50797818530](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50797818530), tentative 1, `push` `main`, terminé en succès à 13:04:41 UTC. Les statuts en attente de la première lecture ont été recontrôlés. Même workflow que [#231 · 50520998121](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50520998121) du 19/12, également trois succès : `.github/workflows/badlands-prime-20261209.yml` blob `2a2f4c7fd4fe096eb2c54acb019a71de911dbcee` identique.

| Parcours | Job #231 → job #254 (UTC, durée murale) | Preuve sur `e359ed28` ; ID d'artefact |
|---|---|---|
| Badlands Prime | `155886357281` → [156764040271](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50797818530/job/156764040271) · 12:50:10–12:57:14, 7 min 04 | Succès : tests Node ciblés, exports et HTML, visuel PIT indisponible puis réessai, Amengi et refus d'écriture simulés, 3 campagnes/9 identités disque, expédition ordinateur et 390 px, guide et intégrité ; `17439302463` |
| Amengi natif P01 | `155886357102` → [156764039708](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50797818530/job/156764039708) · 12:40:47–12:48:40, 7 min 53 | Succès : `P01 real`, objectifs par commandes réelles, rapport durable, tête/arbre et octets suivis contrôlés ; `17437878591` |
| Amengi natif A01 | `155886357305` → [156764040348](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50797818530/job/156764040348) · 12:57:17–13:04:40, 7 min 23 | Succès : `A01 real`, même périmètre pour cette route ; `17440129063`. **Ce n'est pas le ticket SPEE A01.** |

Recoupement `actions/runs/50797818530/jobs?per_page=100`, `actions/jobs/<id>/logs` pour les trois jobs, étapes, annotations et `actions/runs/50797818530/artifacts`. Les journaux confirment le checkout de `e359ed28`, Ubuntu 24.04.5, Node **22.23.5** et npm 10.9.9. `npm ci --ignore-scripts --no-audit --no-fund`. Dans Badlands à 12:50:50Z : `node --test --test-concurrency=1` (liste L149–159 du workflow), puis TAP dont `ok 12` conservation à l'installation, `ok 31` transitions, `ok 35` migration/rejet et `ok 41` arrivée cockpit. Autres sélections L161–175 ; contrôles navigateur L195–210 ; routes isolées L289–301 `node scripts/qa-amengi-native-v1.mjs`, `QA_AMENGI_GROUP=route`, `QA_AMENGI_ONLY=<route> real`. Les étapes de parcours et de conservation sont confirmées `success` dans les métadonnées.

**Limites :** extraits bruts des logs jeu plafonnés à 50 000 caractères par l'outil, pas de total TAP déduit des premières lignes. Checkout partiel et propriétaire synthétique pour les routes, pas de parcours Next complet. Archives rattachées au SHA, expiration annoncée le 20/01/2027, captures non examinées ; 390 px n'est pas un téléphone physique. Aucun résultat SPEE, GPU ou artistique.

### 4.3 Attribution des défauts préexistants et écarts de reproduction

| Constat | Attribution et conséquence |
|---|---|
| **Échec observé : Vercel** | `commits/<sha>/status` et `/statuses`, statut `62168150943`, 21/12 12:11:55Z, `failure` : « Deployment rate limited — retry in 24 hours. » Succès à G00. **Quota d'infrastructure de déploiement**, pas un test du jeu, ni un échec Base ou SPEE. Réessai après levée du quota ; déploiement non vérifié. |
| Avertissements du workflow | `npm warn EBADENGINE` dans les trois logs (12:41:22, 12:50:42, 12:57:46) : `setup-node` du workflow demande 22, jeu 24.x. L'annotation Node 20 → 24 concerne les actions GitHub elles-mêmes. Ce ne sont pas des échecs. Refaire le témoin avec Node 24, même environnement de part et d'autre. |
| **Garde d'intégrité obsolète pour ce SHA** | Comparaison des 33 chemins de `qa/sources.sha256` par arbres Git : 9 tests, 3 documents/PNG, `package.json` et 18/20 entrées `app/` sans écart relevé. Deux blobs différents, ci-dessous. Avec `set -eu`, `sha256sum -c` L7 du script arrêterait le rejeu avant Node. Déduction de source, pas un code de sortie observé. |
| **Assertion de référence datée** | `qa/controles.mjs:32,37-42` inclut les îlots et exige deux fois 102. Comptage REST des tableaux `zones` des îles, de `chain` et de `islets` : 102/102 uniques → **107/107 uniques**. L'assertion L41 est incompatible, même si l'on lance le contrôle à part. Ce n'est pas un échec mesuré des 97 tests. `tests/isles-archipelago-v1.test.mjs:31-34` limite sa liste de zones aux îles principales et à la chaîne. |
| Registres anciens | Écart Excel §3 et écarts V103 §6 à qualifier sur la révision candidate, pas des tests de gameplay rouges. Échec amont historique de Base détaillé §5, résolu sur le nouveau SHA. Aucun autre échec de job du jeu à attribuer sur ce SHA. |

Les deux entrées modifiées sont `app/game/data/islesArchipelagoV1.json` (`e7b92211b58c` → `34efa097a105`, 20 527 → 21 040 octets) : lot AH `26363b2b2f8d`, ajout de `NV.1`, `BR.1`, `GR.1`, `CE.1`, `PE.1` L362–402 ; et `app/game/data/islesLivingWorldV1.json` (`aee38af736b2` → `0cb806d76007`, 100 688 → 101 306 octets), lots AC/AQ `042660f33900` / `71a2116f91ec`, point `8.3` et `roadEndsAt`. **Ne pas remplacer 102 par 107 sans vérifier les cinq identités, coordonnées et collisions d'ID.** Conserver l'ancien témoin et ses empreintes.

### 4.4 Suites qui manquent pour fermer A01

Toutes **non vérifiées sur ce SHA** : absentes du seul run publié. `audit-v94.yml:4-6,458` vise les PR ; `space-map-v4.yml:4-6,23-25,42,97` ne vise pas le push `main`. Un test PIT Badlands ne vaut pas `qa:pit:v34`.

| `npm run …` à rejouer séparément | Déclaration sur `main` (`package.json`) |
|---|---|
| `qa:release` | L50 : lint, types, audit décors, `test` (build vinext puis `node:test` global) |
| `qa:production` | L70–71 : lint, types, V94 complet, Next production et QA HTTP |
| `qa:desktop` | L51–53 : cible desktop distincte, `scripts/verify-desktop.mjs` |
| `qa:pit:v34` | L67 : `scripts/verify-pit-v34.mjs` |
| `qa:menu-controls:v94` | L77 : `scripts/qa-menu-controls-browser-v94.mjs` |
| `test:space:v14` | L86 : suites vaisseau, stations, abordage et évacuation |
| `test:space-map:v14` | L88 : radar, échelle, atlas, trafic et interception |

**Procédure restante, non exécutée ici.** Sur copie propre du `7cf80860`, utiliser le script V11 externe `sh /chemin/qa/rejouer.sh`. Sur copie jetable complète du `e359ed28`, enregistrer les écarts d'empreinte, lancer indépendamment les deux commandes Node L8–18 du script, sans modifier les anciens TAP. Établir en parallèle une référence candidate revue. Sous Node 24.x et verrou inchangé, `npm ci` puis les sept suites (copies séparées si génération). Garder SHA, versions, options, chronométrages, codes, TAP, fichiers modifiés, profils synthétiques, menu/campagne/chasse et toute panne antérieure. Aucun report de succès d'un autre SHA.

## 5. Catalogue Base — validation rétablie, consommation non établie

**Réponse à la question d'épinglage : aucune révision de Yautja_Base n'est démontrée comme épinglée, chargée ou validée par les contrôles du jeu.** Le candidat vérifié **par Base** pour le profil du jeu est `12c352a9…`.

- Jeu : aucune dépendance ou installation trouvée dans `.gitmodules`, `package.json`, `package-lock.json`, `scripts/`, les workflows ou les chemins applicatifs examinés (recherches `Yautja_Base`, `yautja-base`, `yautjaBase`, `yautja-la-longue-chasse.v1.json`, `dataset_sha256`, références des instantanés). `app/game/data/islesLevelDesign{,Play}V1.json:5`, `app/game/isles/islesLevelDesign{,Play}V1.ts:4` et `tests/isles-level-design-v1.test.mjs:2` citent la Bible/COVERAGE pour le level design, pas un chargeur. `tests/badlands-base-integration-v1.test.mjs` teste `systems/badlandsBaseIntegrationV1.ts`, pas Yautja_Base.
- Base : `data/consumers.v1.json:4-12`, `README.md:63`, `docs/INTEGRATION.md`, `exports/stats.v1.json` : `export_ready_not_installed`, IDs locaux préservés, réseau runtime et statistiques partagées faux, **0** consommateur installé. L'exemple de `vendor/` n'est pas une installation. `base.csv` est un rapprochement documentaire de V105, pas un snapshot runtime.

| Révision | Preuve et décision |
|---|---|
| `77621eb9…` | [CI main 50320118568 / 155220456973](https://github.com/darknigthmare/Yautja_Base/actions/runs/50320118568/job/155220456973) : `npm run check` en échec. Même SHA sur `design/weapon-production-2d-3d` : `50377088073 / 155418874921`, même étape en échec. V105 §1 et [PR #14](https://github.com/darknigthmare/Yautja_Base/pull/14) : 130 erreurs de **données productrices** (50 types de source refusés, 78 années absentes, 2 catégories). Export manuel refusé par `scripts/export.mjs:16-17` selon V105 ; l'ancien fichier versionné ne validait pas ce corpus. |
| `f25ac689…` | V105, mesure historique seulement : 12/12, repli isolé reproductible de 1 113 148 octets. Corpus `5b7f2d65cea9503b6704b4a1a970629bdf2114500ad09d6e7d8008b42a531123`, fichier `8c5dc9adcf71c5641217568ef6fa28c290f810aff63d75df81820df1003b9170`. Ni substitution ni production. |
| `12c352a9…` | #14 : données corrigées puis exports régénérés (`bdba4794`, `0de34d14`), sans changement du validateur. 49 sources reclassées `official`, une `secondary`, 78 dates inconnues `null`, deux composants de statuette en `equipment`. Dernière CI `main` du 21/12 : **2/2 succès** ci-dessous. |

GET `Yautja_Base/actions/runs?branch=main`, `commits/12c352a9cbdfd5dd89429d3df9f97200d11ca1ba/check-runs?per_page=100&filter=latest` et logs :

- [Validate reference data · 50797825870 / 156764064561](https://github.com/darknigthmare/Yautja_Base/actions/runs/50797825870/job/156764064561) : Node 22.24.0, `npm run check` = validation + `npm test` + `node scripts/build.mjs --check` ; **1 473 entités, 261 œuvres, 360 sources, 130 correspondances**, TAP 12/12, 0 échec, 27 fichiers vérifiés. Ces 130 liens ne sont pas les 130 erreurs.
- [Rebuild generated exports · 50797825734 / 156764064275](https://github.com/darknigthmare/Yautja_Base/actions/runs/50797825734/job/156764064275) : `npm run build` produit 27 fichiers, puis `npm run check`, mêmes 12/12 et même corpus. `scripts/build.mjs:30-33,95-108` émet et compare les exports par consommateur. Ce contrôle est plus précis qu'un simple statut de build, mais ne teste pas le jeu.

**Couple candidat H01** (`exports/manifest.v1.json`, `exports/consumers/yautja-la-longue-chasse.v1.json`, lecture du blob `5e76f2f9785436be000e133baf42b822a040011c`) :

| Objet | Valeur observée |
|---|---|
| Profil | `yautja-base/snapshot-v1`, version `0.1.0`, `as_of=2026-11-06`, `consumer=yautja-la-longue-chasse`, `include_fan=false`, `verified_only=false` |
| `dataset_sha256` du corpus, logs + manifeste + profil | `e99d69dde4ccca5e564392160503160c3c7a95f21110c750613f322b35181f35` |
| SHA-256 du **fichier** selon le manifeste, 1 359 520 octets | `67f4dfe79dc00ba613f77ec9fdfe3a3a0c9c795344f08800dcaef3cfd6f6563c` |
| Comptage du profil filtré | 1 269 entités, 257 œuvres, 342 sources, 36 liens directs (14 `verified`, 22 `partial`), 13 relations |

B07 : 35 clés locales distinctes liées sur les 53 `long-hunters`, 18 non résolues (`data/research/{project-intake,unresolved-bindings}.v1.json`). La source de ces liens est le jeu historique `23b48e12`, pas la preuve d'un import inverse. `jungle-hunter` → `yautja-film-jungle-hunter` partiel, **une** cible directe (`binding-676eb4a2ec03cc0b`) ; PHG 87 est une relation (`relation-5a5a6ccecec05a9e`). `broken-tusk` a **deux** cibles, `yautja-print-broken-tusk` et `yautja-print-dachande` ; `temple-guard` est non résolu.

**H01 : lever le motif « export courant invalide » de `tickets.csv:4`, pas déclarer le ticket validé.** Pas de promotion. Refaire sur copie isolée `node scripts/export.mjs --consumer yautja-la-longue-chasse --out <fichier-neuf>` ; vérifier les deux empreintes indépendamment, les options, le schéma et les différences de liens. Éprouver l'adaptateur hors ligne en lecture seule, les refus (altération, version, doublon), l'ambiguïté, l'inconnu conservé et le repli sur le dernier lot approuvé sans écraser les IDs, statistiques ou saves (QA-012). CLI isolée sur cette révision et contrôle consommateur **non vérifiés**. Ni H01 ni ses fichiers ne sont nécessaires pour préparer le menu seul.

## 6. Ressources P0, preuve d'usage et exclusions

Sources : `SPEE_Inventaire_Physique_V103.md`, V104, V107, `modeles.csv` M3D-01 à 33, `assets.csv` **A** (chemin, blob, octets, usage, droits), `preuves_assets.csv` **P** (SHA-256, décodage), `fichiers_3d.csv`. A/P se joignent par chemin. Les lignes et préfixes de blobs permettent de retrouver la preuve intégrale. **Référencé dans le jeu ≠ vu dans cette CI ≠ autorisé pour SPEE.** Les mesures de géométrie et d'image sont celles de V103, non redécodées ici.

**B06.** Sur les 322 chemins historiques, **86** libellés explicitement P0 (91 459 189 octets, sources incluses), **86 `À vérifier` pour les droits**. Pas de changement de leurs sous-arbres pertinents entre les deux SHA : sources clan, `public/assets`, `public/game/{biomasks-dual-20261113,biomasks-neutral-20261113,clan-ship,ship-interior,ships,sprites}`, sous-dossiers PIT V23 et DLC Jungle Hunter. Blobs témoins contrôlés séparément. Aucune règle `filter=lfs` trouvée dans les `.gitattributes` recherchés ; les 322 sans pointeur sont le relevé G00, pas une inspection binaire exhaustive actuelle.

| ID / provenance | Usage établi ou limite | Preuve sur le jeu, numéros A/P |
|---|---|---|
| `avp-clan-mothership` / `hangar` · `art-source/clan-ship-v1/generation.json`, `hangar-v1.png` → `public/game/clan-ship/interiors/hangar-v1.webp` | Hub du clan, 7 fonds + 8 accessoires dont `berth-console` et 15 PNG sources. Adaptation originale inspirée AVP, pas une coque pilotable ni une reproduction certifiée. | `systems/clanShipDocking.ts:4,77,100`, `systems/clanShipInterior.ts:46-47,80-82`, `ClanShipInterior.tsx:902`, manifeste clan L26–28. A/P 16–32 et 174–190 hors manifestes, hangar L178 `327c4c3702ae`, 244 498 o, 1 440 × 800. |
| `personalShipId` / `galaxy-map` / `launch-airlock` · modules V20/21/22/23 | 22 éléments de décor d'intérieur. Huit salles personnelles, deux ponts. `doorFrame` 2D : ouverture déclarée 536 × 1 316 px, pas un gabarit de collision. `classic-predator-spaceship` V12 et vue `-top` V13 : 2 références distinctes, **aucun appareil individuel choisi**. | `GameClient.tsx:9369,9482` distingue `ClanShipHub` et `ShipInterior25D`. `systems/shipLevelLayout.ts:38-46`, `shipInteriorKit.ts:11,91`, `shipInteriorV22.ts:2,23`, `shipInterior25dArt.ts:3,110`. A/P 255–278 ; cadre L257 `4b08e3d6bf8d`, 72 468 o. |
| `jungle-hunter` · PIT, key art V23, DLC, planches V32/34/93 | 17 fichiers dont 14 planches, 2 JSON et une illustration. Référence de poses et d'identité. Ni avatar 3D ni licence de réutilisation ; variantes film/PHG séparées. | A/P 164, 191–192, 281–294 ; `pitSpriteSheetRegistry.ts:741`, `data/pitPresentationPlansV93.json:110`. Repos V32 `3b6e05b398c4`, 1 895 251 o. |
| `mk-01-jungle` · `biomasks-dual-20261113/{originals,phg}`, `biomasks-neutral-20261113/neutral` | 3 images distinctes, 1 254². Présence établie, **utilisation directe de ces PNG non vérifiée**. Ne pas confondre pièce, vision et rendu. | A/P 171–173, blobs `1b8a159c`, `9e578736`, `20bf6dfb`. Contrats séparés `biomaskFitProfilesV1.ts:42` et `isles/islesVisionV268.ts:7-51`. |
| `jungle-articulated-arm`, `jungle-plasmacaster-barrel` (modèle `jungle-plasmacaster`), `jungle-wrist-blades`, `jungle-wrist-gauntlet` | 10 PNG modulaires depuis les masters `/assets/produced-arsenal/`, 3+2+3+2 ; pièces et poses 2D, pas d'axes 3D validés. | A/P 80–89 ; `data/modularWeaponKits.json:5-79,106-152,1202-1277,6518-6564`, `modularWeapons.ts:1,81` `solveModularWeapon`. Canon `b7e931073ae3`, lame haute `53897efa6ece`. |
| `cloak_off`, `cloak_on` · `sprites/hunter-support-actions/v1/atlases` | 2 planches de référence ; aucun branchement direct de ces deux images prouvé. Les règles de camouflage restent natives. | A/P 279–280 `6b7e572b`, `ea38a178` ; `systemes.csv:7-9`. |

Chemins de code de ce tableau sous `app/game/`. Le dispositif `createMimicryTrapV275` est une logique utilisée (`systems/mimicryTrapsV275.ts:133,244`, `HuntCanvas.tsx:12010,12256`) ; cela ne prouve pas de modèle disponible ou autorisé. QA-040 reste ouvert.

**Complément du trajet, hors étiquette littérale P0 de A.** L'archipel `verdant` L206–219 de `app/game/data/islesArchipelagoV1.json` est le repère local ; `9.1` = [8,013 ; 10,804] × 4 000 → (32 052 ; 43 216) m. Emprise 48 000 × 49 200 m, tuiles 2 m. Ni site de pose ni ancre terrestre. Ne pas transposer `isles-verdant-free-v1` (graine 20261128) ou `isles-verdant-reverse-v1` (7). `9.2` repaire ≠ camps `9.4`/`9.6` ; `9.7` Port-Tahren et `9.8` canopée sont à éprouver.

`art-source/isles-meshy-20261128/README.md` : Meshy CLI 0.4.0, conditions du plan à vérifier avant diffusion. Les trois répertoires Meshy et `public/game/isles` ont les mêmes arbres Git qu'à G00. `public/game/isles/models/manifest.json` (`34db183d`) : **36 fichiers, 30 ID, 24 362 708 o** ; les six courses ne sont pas six personnages. `app/game/data/islesModelsV1.json` (`f2eb9790`) est consommé par `IslesModeV1.tsx:95,440,1304,3040`. Liens de faune `data/islesLivingWorldV1.json:366,399-421` → `isles/islesSessionSubjectsV268.ts:39` ; chargement par `isles/islesSceneV1.ts:1465-1466,1501-1503` et `loadIslesModelV270`. Pas de constat de rendu de ces animaux dans la CI Badlands.

| ID · origine Meshy → fichier public sous `public/game/isles/models/` | Statut et preuve |
|---|---|
| `jaguar` · `20261128_121355_jaguar_01a22213/model.glb` → `jaguar.glb` | Candidat d'observation M3D-28, pas de crédit de chasse. A/P 42 et 241, blob `de6784296157980edcb02ceff2a3a0bc00c3ad95`, 655 620 o, SHA-256 `42e77e200c932439cd5d80c81ab8377b6c0b778516f035d2739a44698adbab47`. 8 205 triangles, ni skin ni clip. Présence en situation, appuis et droits non qualifiés. |
| `sanglier` → `sanglier.glb` ; `crocodile` → `crocodile.glb` | Modèles homonymes référencés, sans skin ni clip. A/P 43→249 `a76ab544`, 41→234 `4ce84cb4`. Exclure comme fidélité les substitutions `tapir` → sanglier et `anaconda` → crocodile. |
| `autel` → `autel.glb` | Décor statique, `IslesModeV1.tsx:5270`, A/P 36→219 `36aeaf2d`, pas une collision ni un placement orbital acquis. |
| `archeologue`, `braconnier` et sa course, `pickup`, `bateau`, `avion-brousse` | Autres références du lot Verdant V103, A/P 218, 225–226, 247, 222, 220 ; ajout au trajet et diffusion exclus de ce lot. |

**Écarts d'inventaire** repérés par chemins, arbres et blobs, pas par un nouveau décodage des 322 fichiers : A4 `islesLivingWorldV1.json` ci-dessus, A6 `islesFaunaV1.ts` `789c7c0c` → `d2682d86` (mémoire/perception), A8 `islesRenderResourcesV270.ts` `e32def79` → `4cae4de8` (lecture des octets avant décodage L123–136), A9 `islesSceneV1.ts` `9d6fcb54` → `c62046cc` et A104 `public/audio/manifest.json` `cec683ea` → `26c665bb`. Refaire `python3 docs/spee/qa/verifier_assets.py . --revision HEAD --inventaire` sur copie isolée ; sans `--revision` il cible `7cf80860`.

**Audio** : 81 entrées à chaque SHA, mais **67 → 81 avec source**, 14 anciens replis désormais dotés de `signal.wav` (ex. `pod-arm`, `galaxy`, `exploration`), `docs/audio/SIGNAUX-20261220.md`. `menu` → `public/audio/music/menu/mus-01.ogg`, composition originale déclarée, A107, `public/audio/CREDITS.md:24`. `ui` → `sfx/ui/v54.wav`, A139, `provenance-v54.json:30 s.` : adaptation Kenney `Audio/click_001.ogg`, CC0-1.0 déclaré, `CREDITS.md:9-10`. Les 19 déclarations Kenney ne couvrent pas les autres médias. Aucune redistribution approuvée ici. **A02 n'a besoin d'aucun nouvel actif.**

## 7. Décision de sortie et premier changement

| Points G00 | Suite à conserver |
|---|---|
| B01 suivi, B05 Îles, B06 ressources, B07 lore | Deltas §3–6. Revoir le suivi par ID, garder la référence historique, qualifier les droits par fichier, œuvre et territoire d'usage ; exclure le reste. |
| B02 Terre, B03 moteur, B04 géographie | Pas d'ébauche de globe SPEE localisée dans les chemins Base examinés (`src/`, `data/entities.v1.json`, `data/research/`, notamment lots 45–47). Branches et archives non exhaustives. Aucune validation WebGL2/WebGPU comparable, licence géographique globale ou autorisation d'import déduite. |
| B08 performance, B09 sauvegardes | Courants CI limités au §4 ; performances réelles, interruption, repli et empreintes avant/après non vérifiés. `save.ts:260-261,1817` : **V13** et ordre de `honorSourcesV169` à la relecture modifié. `IslesModeV1.tsx` change de blob `4da1b0fd` → `6bbf8af6` ; appel de sortie `persist()` désormais L6403 et non L6223, sauf abandon. Figer les octets **après** la sortie normale, puis comparer avant toute reprise. |

QA-061/064 : `data/islesLivingWorldV1.json:434,501 s.` et `isles/islesPeopleV1.ts:1099-1102,1369,1407-1412,1500-1501`, `IslesModeV1.tsx:4033,5210` : l'arme seule ne suffit pas, `provokedStruckHonor=0`, faute −100/alerte +2, niveau 5 persistant, mort 5→3 et aucun renfort sans service. Distinguer ces règles de `honorRules.ts:68` et de la réputation transmise entre clans. Les scénarios complets, la reddition, les témoins et le second clan restent **non vérifiés**.

**Pour solder A01** : faire revoir les écarts du témoin, produire les deux TAP et les sept exécutions manquantes sur le SHA retenu, attribuer les défauts, qualifier ou exclure chaque ressource réellement retenue et joindre les preuves au suivi. La correction productrice Base est acquise ; l'essai d'adoption hors ligne est distinct. Pas de validation de M1 par anticipation.

**Périmètre A02 proposé après revue** — [plan détaillé](SPEE_A02_Plan.md). `git_grep` dans `app/` : `Home` (`app/page.tsx:4`) → `GameClient` (`app/game/GameClient.tsx:1326-1327`) → **`CampaignFrontEnd`** (choix exclusif, L60–81,94–97) → **`CampaignMainMenu`** (quatre sections, *Modes de jeu*, L212,224–230). Ajouter `onOpenSpee?` comme le bouton indépendant `onOpenIsles`, pas un nouveau `MainMenuGameModeV81` campagne/bonus. Les deux TSX de menu n'ont pas changé de blob depuis G00. Aucune raison de modifier `GameClient` ou les Îles.

Proposition : `NEXT_PUBLIC_YAUTJA_SPEE === '1'` uniquement, selon les conventions `buildInfo.ts:12`, `IslesModeV1.tsx:6057` et les trois configurations de build. Pas d'option par défaut, ni import du moteur, requête SPEE, objet ou clé de sauvegarde SPEE. Après choix : fermeture immédiate disponible, contrôle de capacité, façade différée `app/game/spee/core/entryA02.ts`, profil temporaire en mémoire, **aucun monde**. Annuler par signal et génération, nettoyer, rendre le focus via `initialEntry`. Comparer notamment `yautja-long-hunt.save`, `yautja.isles.profile.v1`, slots, PIT et RTS. Tests `node:test` **à créer**, non exécutés :

| Cas | Fichier sous `tests/` et arrêt |
|---|---|
| Absent/inactif | `spee-menu-a02.test.mjs` + `spee-isolation-a02.test.mjs` : arrêt sur régression, import, requête ou clé |
| Interruption puis réponse tardive | `spee-lifecycle-a02.test.mjs` : arrêt sur relance, action, son ou perte de focus |
| Initialisation impossible | Même suite + isolation : arrêt sur blocage, ressource non libérée ou écriture historique |
| 20 alternances | Cycle de vie + isolation, puis instrumentation J01 : arrêt sur accumulation ou commande doublée |

Conserver le moteur historique par défaut. H01 et A02 sont séparés ; H02 attend les deux. Une revue n'est pas une autorisation de fusion.