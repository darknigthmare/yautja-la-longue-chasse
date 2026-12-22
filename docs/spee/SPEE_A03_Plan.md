# SPEE · A03 — Vérifier les références ou les montrer en 2D

> **Reprise du 22 décembre 2026.** Seul ce banc est repris de la PR #424, à partir du jeu actuel. L’écran d’entrée A02 décrit plus bas (PR #423) n’est pas installé : le SPEE du menu actuel le remplace. Les fichiers et suites `*-a02` cités ne font donc pas partie du dépôt.

> **Décision du 21 décembre 2026 : lot A seul.** Banc hors ligne réalisé en copie de travail, sans installation dans le jeu. Les §1–5 conservent le cadrage initial ; voir le **journal A03 (§6)** pour les exécutions et l’écart de schéma.

**Recommandation : A, éprouver le profil Yautja_Base hors ligne, sans l’installer.** Le producteur a corrigé son export ; il reste à savoir si le jeu sait refuser un lot altéré et distinguer une identité, une variante et une correspondance incertaine. A répond à cette question sans toucher au menu de la PR #423. B donne plus vite quelque chose à lire au joueur, mais engage déjà l’affichage, la provenance des textes et la frontière de chargement d’A02. **Choisir un seul lot.**

| Candidat | Résultat pour le joueur | Taille estimée, tests ciblés compris |
|---|---|---|
| **A · Préparation H01** | Pas de nouvel écran. Éviter qu’une future fiche attribue au joueur la mauvaise variante ou remplace un identifiant inconnu. | 4 créations, 0 modification · 2–3 jours-personne |
| **B · Repères de lieux** | Dans la session temporaire, distinguer deux milieux de films et les limites de ce qu’on sait d’eux. | 3 créations, 4 modifications · 3–4 jours-personne |

Estimations de cadrage, hors clôture d’A01, qualification complète et délais de revue. Les chemins proposés ci-dessous sont dans le **jeu** ; aucun changement de Base. Toutes les recettes sont **à faire**.

## 1. Point de départ et limites

- **Jeu lu** : `1acbd68d44bb84d9445ee1e096fe68ae876e0b1a`, tête de `claude/spee-a02-entree-1221`. [PR #423](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/423) ouverte, non fusionnée au relevé ; cible `main` à `e359ed285e22efe118dd542f857918ee31de9d0c`. Les deux documents A01/A02 sont lus sur la **tête**, pas sur la cible.
- **Bible documentaire** : [Yautja_Base](https://github.com/darknigthmare/Yautja_Base/tree/12c352a9cbdfd5dd89429d3df9f97200d11ca1ba), `BASE_SHA = 12c352a9cbdfd5dd89429d3df9f97200d11ca1ba`. Toutes les lignes « Base » renvoient à ce SHA. `docs/SOURCE_POLICY.md:5–27,39–49,67–79` : origine, vérification et continuité sont distinctes. `licensed` ne signifie pas canon universel ; `verified` ne couvre que l’assertion sourcée. Pas de promotion de `partial` ou `to_verify`, ni de droits sur les médias déduits d’une URL.
- **A01 rendu, pas clos.** Avant réalisation, faire revoir les écarts du témoin, notamment 102/107 zones, reprendre les deux séries historiques (97 tests et 9 contrôles) et les sept suites sur copie complète, attribuer les échecs et exclure les médias non qualifiés. Pas de modification des témoins pour les faire passer. Voir `docs/spee/SPEE_A01_Audit_V111.md:3,104–130,205,218`.
- **A03 est ici un nom de travail**, pas un nouveau jalon acquis. Dans `docs/spee/`, `SPEE_Bible.md:477–481`, `SPEE_Prompt_Astra.md:422–426`, `SPEE_Consolidation_V110.md:19–29,34–39`, `SPEE_G00.md:5–15,35–49`, `SPEE_Ordonnancement_V109.md:7–12,24–31` et `tickets.csv:2–6` placent A02 et H01 en parallèle après A01, H02 après les deux, puis J01. L’échec de l’ancien export n’est plus le motif bloquant ; **H01 côté jeu et M1 restent ouverts**. Aucune autorisation d’intégrer du contenu, de fusionner ou de publier.

### Contrat A02 à conserver dans les deux cas

`app/game/CampaignMainMenu.tsx:216,235` → `app/game/CampaignFrontEnd.tsx:28–31,50–82,97–119,177–183,195–241` → `app/game/spee/core/entryA02.ts:2–33`.

- Par défaut, jeu historique. Seule la chaîne exacte `1` de `NEXT_PUBLIC_YAUTJA_SPEE` à la construction **propose** l’entrée. Ni visite de *Modes de jeu* ni survol ne déclenchent import, préchargement, sonde ou session. Choix explicite du bouton indépendant, pas de route ni de mode campagne supplémentaire.
- `openSpee` affiche d’abord `SpeeGate` avec sortie focalisée. Conserver la génération, l’annulation, le délai de 15 s, les réponses périmées ignorées et la libération unique par `closeSpee` / `dispose`. La sonde WebGL2 détachée 1 × 1 **existe en A02** ; elle ne dessine pas de scène. Aucun autre contexte, aucun vol, aucune 3D, aucun monde, moteur, modèle, son ou média ajouté.
- Essai en mémoire seulement. Aucun accès au profil de campagne par le lot, aucune écriture même transitoire, clé SPEE, sauvegarde, copie de personnage, migration, synchronisation, récompense ou déblocage. Hors diff : `GameClient.tsx`, `CampaignMainMenu.tsx`, `IslesModeV1.tsx`, `save.ts`, les slots, PIT/RTS, `public/`, dépendances et configurations de construction.

## 2. A — Épreuve du catalogue hors ligne · recommandé

**Ce qu’on livre.** Un banc de vérification et un adaptateur de lecture pur, non importé par l’application. Le joueur retrouve exactement A02, même si Base est absente. Le bénéfice est préventif : le jeu garde ses identifiants et ses règles. Cible : part exécutable de QA-012, pas une installation (`docs/spee/SPEE_A01_Audit_V111.md:132–161`, `SPEE_Raccordement_Base_V84.md:8–17`, `scenarios.csv:13`).

### Sources Base et résultats attendus

`data/consumers.v1.json:4–13` indique `export_ready_not_installed`, conservation des ID locaux, sans réseau d’exécution ni partage de statistiques. `docs/INTEGRATION.md:5–8,17–19,47–49,62–73` exige un export épinglé et une preuve en jeu avant de parler d’intégration. `exports/consumers/yautja-la-longue-chasse.v1.json:2–15` : `yautja-base/snapshot-v1`, version `0.1.0`, consommateur `yautja-la-longue-chasse`, `include_fan` et `verified_only` faux. **Ce profil n’est pas limité aux notices vérifiées.**

| Clé locale dans `long-hunters` | Attendu du banc, sans réécriture | Base · preuves |
|---|---|---|
| `temple-guard` | 0 cible : conserver la clé, signaler « non raccordé », aucun substitut | `docs/PROJECT_LINKS.md:201` ; `data/research/unresolved-bindings.v1.json:311–318` |
| `jungle-hunter` | 1 cible directe `yautja-film-jungle-hunter`, partielle. La classe PHG 87 est une **relation**, pas une seconde réponse directe. | `docs/PROJECT_LINKS.md:26` ; `data/relations.v1.json:17–26` ; `exports/consumers/yautja-la-longue-chasse.v1.json:37130–37137` |
| `broken-tusk` | 2 cibles : `yautja-print-broken-tusk` vérifiée et `yautja-print-dachande` partielle. Signaler l’ambiguïté, ne pas choisir la première ni fusionner BD et roman. | `docs/PROJECT_LINKS.md:19–20` ; `data/relations.v1.json:5–14` |

**Empreintes attendues, lues et non recalculées** (`exports/manifest.v1.json:4,27–29`) :

| Objet | SHA-256 |
|---|---|
| Corpus complet `dataset_sha256` | `e99d69dde4ccca5e564392160503160c3c7a95f21110c750613f322b35181f35` |
| Fichier consommateur brut, 1 359 520 octets | `67f4dfe79dc00ba613f77ec9fdfe3a3a0c9c795344f08800dcaef3cfd6f6563c` |

### Fichiers à créer

| Chemin proposé | Responsabilité |
|---|---|
| `tests/fixtures/spee-base-a03.lock.json` | Révision, options, deux empreintes, taille et trois attentes ci-dessus ; pas de copie complète de la Bible. |
| `scripts/qa-spee-base-a03.mjs` | Vérifier la copie Base épinglée, l’export neuf hors dépôt et le différentiel des liens. Fournir le registre au banc uniquement. |
| `app/game/spee/adapters/base/readOnlyA03.ts` | Résoudre par consommateur, collection et ID local. Retourner les candidats avec provenance et statut, relations séparées. Aucune entrée/sortie ni dépendance directe à un autre dépôt. |
| `tests/spee-base-a03.test.mjs` | Cas positifs et négatifs autonomes sur données de test ; ne pas imposer un second dépôt à la suite ordinaire du jeu. |

**Tests prévus.** Sur copie isolée de Base, contrôle producteur puis nouvel export du profil. Recalculer le corpus selon `scripts/lib.mjs:7–20`, puis hacher séparément les octets produits par `scripts/export.mjs:16–20`. Comparer aux valeurs épinglées, pas au seul en-tête du fichier. Avant `createRegistry` / `resolveLocal` / `relations` (`src/index.mjs:6–18,33–45`), contrôler le schéma, les options, les doublons et les références orphelines : une cible manquante ne doit pas passer pour un ID simplement inconnu. Tester fichier tronqué ou altéré, mauvaise version ou collection, ordre inversé des deux cibles, absence de mutation et les trois cas réels. Un jeu d’essai synthétique seul ne valide pas l’export réel.

**Recette navigateur A.** Dans un banc Chromium en mémoire, réseau coupé, injecter le lot vérifié puis une copie invalide : retrouver les trois résultats et conserver le dernier lot approuvé du banc. Sans lot approuvé, rester non raccordé. Sur le jeu, appliquer la recette commune ci-dessous : même avec le drapeau actif et après clic, **ni adaptateur ni fichier Base dans le graphe chargé**, aucun appel à GitHub, écran A02 inchangé.

**Risques et repli.** Faux positif si l’on confond les empreintes, une relation et un lien direct, ou une validation productrice et une installation. À la première divergence, refuser le lot entier, conserver le rapport d’écarts et jeter la copie. Aucun lot de production antérieur démontré ; pas de substitution automatique par l’ancien repli de G00.

## 3. B — Deux repères de lieux en texte 2D

**Ce que voit le joueur dans la copie d’essai.** Une fois `ready`, sous « Session temporaire · aucun monde chargé », deux notices courtes, œuvre et année visibles, sans action de voyage. Les formulations ci-dessous sont des **synthèses proposées**, pas des citations ni des faits nouveaux. Pas de carte, de coordonnées, d’assimilation à Verdant ou au mode *Game Reserve Planet*.

| Repère proposé et limite à montrer | Base · notice et données | Base · œuvre et portée de la source |
|---|---|---|
| **Predator (1987)** · La traque se déroule en forêt tropicale. La fiche ne confirme pas Val Verde. | `yautja-film-jungle-1987` · `catalog/location.md:53–64` ; `data/entities.v1.json:1298–1315` | `docs/WORKS.md:134` ; `docs/SOURCES.md:30` (`src-film-p87`) |
| **Predators (2010)** · Le groupe est traqué sur une planète extraterrestre. La fiche n’impose pas de nom propre. | `yautja-film-game-preserve-planet` · `catalog/location.md:18–29` ; `data/entities.v1.json:1068–1085` | `docs/WORKS.md:136` ; `docs/SOURCES.md:32` (`src-film-predators`) |

Les deux notices sont `licensed` et `verified` dans leur continuité respective ; les œuvres ont des métadonnées vérifiées, pas un audit de chaque scène. Recoupement dans `exports/consumers/yautja-la-longue-chasse.v1.json:1021–1038,1231–1248`. Maquette éditoriale isolée, sans installation de Base, sans récupération distante. Elle ne contourne ni la revue A01 ni la qualification H01 avant intégration.

### Fichiers proposés

| Action | Chemins et périmètre |
|---|---|
| Créer | `app/game/spee/data/lieuxA03.ts` : uniquement les deux synthèses relues, leurs ID, œuvres, sources, statuts, limites et SHA. `app/game/spee/entryA03.ts` : façade différée réunissant ce petit lot et le noyau A02 inchangé. |
| Modifier | `app/game/CampaignFrontEnd.tsx` : remplacer l’unique cible différée d’`openSpee` par cette façade, **sans ajouter un second import**. Transmettre les notices à `SpeeGate` uniquement après démarrage et dernier contrôle de génération ; les retirer à la fermeture. Réutiliser le dialogue existant. |
| Créer | `tests/spee-lieux-a03.test.mjs` : correspondance exacte des deux notices, limites, absence de publication prématurée ou tardive. |
| Modifier | `tests/helpers/spee-a02.mjs:19,135`, `tests/spee-isolation-a02.test.mjs:19–39`, `scripts/qa-spee-menu-a02.mjs:12,32–45` : suivre la nouvelle cible dans le banc, l’analyse des imports et le graphe navigateur. Garder l’exigence d’une seule entrée différée et le contrôle du noyau sans import. |

**Tests prévus.** Comparer les deux couples œuvre/source et les textes au relevé Base. Refuser une fiche non sourcée, rétrogradée ou d’une autre œuvre ; si le lot manque de preuves, conserver le simple état prêt d’A02. Aucun texte dans le chargement initial, pendant l’attente, après annulation ou dans une autre tentative. Aucun bouton de destination, lien externe, import de moteur ou d’export complet.

**Recette navigateur B.** En plus du protocole commun, vérifier les deux textes et leurs limites uniquement à l’état prêt, l’annonce du statut, l’absence de débordement et l’accès permanent à la sortie, y compris à 390 px et avec zoom. Fermer pendant l’attente, rouvrir avant la réponse précédente, vérifier que les notices n’apparaissent qu’une fois dans la bonne session. Sans WebGL2, conserver le retour sûr d’A02 : cette proposition n’ajoute pas d’accès parallèle.

**Risques et repli.** Le dialogue intercepte Tab (`CampaignFrontEnd.tsx:67–80`) : garder une seule action, sans onglets ni carrousel. Risques de déplacement du bouton, de texte interprété comme une destination et de chargement anticipé. Si l’un subsiste, revenir à la façade et au dialogue A02 seuls.

## 4. Recette commune et décision d’arrêt

Protocole futur sur copies propres témoin/candidate, même verrou, Node **24.x**, profils synthétiques hors compte. Relever à nouveau les SHA et les différences de PR s’ils changent. Références : `docs/spee/SPEE_A02_Plan.md:55–73,75–91`, `scenarios.csv:3–7,11,13` ; ne jouer que la part applicable, sans déclarer les scénarios complets acquis.

1. **Automatique.** Rejouer `tests/spee-menu-a02.test.mjs`, `tests/spee-lifecycle-a02.test.mjs`, `tests/spee-isolation-a02.test.mjs`, la nouvelle suite du candidat et les témoins de navigation du menu. Vérifier lint, types, sorties distinctes vinext, Next et desktop (`package.json:6–17,50–53,69–70`), graphe initial et inventaire V113 candidat séparé. Aucun ajustement manuel du gel.
2. **À froid.** `scripts/qa-spee-menu-a02.mjs` sur `tests/browser/campaign-menu-navigation.fixture.tsx?frontend`, puis vraie page `/` et contrôle `/dev`–F8. Drapeau absent, `0`, valeur invalide : quatre sections historiques, pas d’entrée SPEE. Avec `1` avant clic : entrée seule, zéro requête ou exécution SPEE. Vérifier la reprise historique sur le jeu complet, pas seulement sur la fixture.
3. **Annulation et panne.** Import retardé, rejeté, expiration, sonde refusée, double clic et démontage. Tester bouton, Échap, B, Entrée et toucher à 390 × 844 et 1 440 × 900. Sortie utilisable avant réponse ; aucun effet tardif. Retour au bouton SPEE dans *Modes*, ou première action disponible si libération non confirmée et entrée retirée ; alerte d’archives préservée.
4. **Intégrité.** Vingt alternances dans le même hôte. T0 après arrêt normal de l’historique et stabilisation du menu ; T1 après fermeture SPEE **avant** reprise historique. Comparer présence, taille et SHA-256 des valeurs brutes de toutes les clés, dont `yautja-long-hunt.save`, slots, transfert, `yautja.isles.profile.v1`, PIT, bonus, clans et inconnues. Tracer aussi les écritures transitoires, stockage local/de session, IndexedDB et trafic cloud, jamais les contenus. Distinguer l’activité native du témoin. Exiger zéro écriture imputable à SPEE et aucun gain transféré.
5. **Preuves et arrêt.** Journal par cycle, réseau expurgé, focus, commandes/sons natifs, tâches, écouteurs, contextes acquis/libérés, captures 1 et 20. Toute dérive, écriture, régression non attribuée ou mesure manquante bloque la qualification. Fermer l’essai, retirer le drapeau et reconstruire ou revenir au témoin ; jamais de nettoyage des sauvegardes.

## 5. Preuves disponibles et non vérifié

**Lecture de sources et preuve CI, pas d’exécution locale.** GET GitHub `commits/<SHA>/check-runs` : Base `validate` et `rebuild` en succès (jobs `156764064561`, `156764064275`), pas une preuve de consommation. Sur `1acbd68`, contrôles encore en cours ou en attente au relevé ; `commits/<SHA>/status` : Vercel `62176913452`, quota de déploiement, limite d’infrastructure et non échec de gameplay.

Le **journal A02**, `docs/spee/SPEE_A02_Plan.md:101–133`, rapporte 21/21 tests SPEE et 20/20 retours sur fixture sous environnement Node 22.23.5, pas une qualification du jeu complet. Deux chargements de tests Îles et le typage étendu aux TSX étaient incomplets sur cette copie (fichiers absents, diagnostics PIT). **Non vérifiés ici** : rejeu des tests, export neuf et empreintes recalculées, branchement consommateur, builds et inventaire, navigateur réel, matériel, profils et cloud, suites A01, issue finale de la CI. Lecture ciblée de la Bible ; œuvres et sites externes non revus, droits de réemploi non établis. Aucun critère clos, aucun code écrit ni dépôt modifié.

## 6. Journal A03 — lot A · banc hors ligne

**Socle indiqué :** `claude/spee-a03-base-1221` sur `1acbd68d44bb84d9445ee1e096fe68ae876e0b1a`. Les quatre fichiers du §2 ont été créés. `app/game/spee/adapters/base/readOnlyA03.ts` expose `openBaseA03` : contrôle des octets puis de toutes les tables avant `createRegistry`. Le banc seul fournit le registre. `resolve` exige le consommateur, la collection et l’ID local exact ; il sépare les liens directs des relations et ne choisit pas parmi plusieurs candidats. Aucun changement du menu, aucune installation de Base ni écriture de sauvegarde par le banc.

### Exécutions et résultats

| Contrôle ciblé · Node 22.23.5 | Résultat observé |
|---|---|
| `run_tests` · `strip-types` · `tests/spee-base-a03.test.mjs` et `tests/spee-{isolation,lifecycle,menu}-a02.test.mjs` | Dernier passage : **55/55**, 34 A03 + 21 A02, 0 échec, 0 ignoré. Données A03 synthétiques : refus avant construction du registre, ID inconnu distinct d’une cible orpheline, ordre inversé, absence de mutation. Aucun import de `readOnlyA03` détecté dans les sources JS/TS de `app/` hors `app/game/spee/adapters/`. Sans `YAUTJA_BASE_DIR` : diagnostic JSON et sortie 1 vérifiés. |
| `run_eslint` · `--max-warnings=0` | **Sans diagnostic** sur l’adaptateur, la suite et le script. Passage séparé sur `tests/fixtures/spee-base-a03.lock.json` : **sortie 1**, 0 erreur, 1 avertissement (JSON ignoré, aucune configuration applicable). Le banc lit et compare le verrou. |
| `run_tsc_files` · `tsc --noEmit` | Sans diagnostic sur `readOnlyA03.ts` seul. |
| `run_qa_script` · `node scripts/qa-spee-base-a03.mjs` | Dernier rapport JSON : **`ok: true`** pour le profil du banc. Export neuf identique à l’octet près au fichier versionné dans Base. Trois attentes conformes sous Node et dans Chromium. |

**Reproduction.** Définir `YAUTJA_BASE_DIR` vers l’extraction en lecture seule de `12c352a9cbdfd5dd89429d3df9f97200d11ca1ba`. Le banc utilise TypeScript et Playwright côté jeu. Extraction sans `.git` : comparaison des quatre identifiants de blobs épinglés (`scripts/{lib,validate,export}.mjs`, `src/index.mjs`), pas de lecture d’un `HEAD` local. `validateLocal()` n’a remonté aucune erreur. `node scripts/export.mjs --consumer yautja-la-longue-chasse --out <temp>/snapshot.json` a écrit dans un dossier de `os.tmpdir()`, supprimé dans `finally`.

| Empreinte recalculée et comparée au verrou | SHA-256 observé |
|---|---|
| Corpus complet avant ajout de `dataset_sha256`, sérialisation de `scripts/lib.mjs` avec LF final | `e99d69dde4ccca5e564392160503160c3c7a95f21110c750613f322b35181f35` |
| Octets bruts de l’export consommateur, **1 359 520 octets** | `67f4dfe79dc00ba613f77ec9fdfe3a3a0c9c795344f08800dcaef3cfd6f6563c` |

**Écart producteur.** Le premier contrôle strict a refusé `src-secondary-avpc-novel-hunters`. Dans l’export, **9 sources sur 342** n’ont pas de `publisher` (`exports/consumers/yautja-la-longue-chasse.v1.json`, ID aux lignes 32894–32958). `schema/snapshot.schema.json` le requiert dans `$defs.source`, contrairement au contrôle exécuté par `scripts/validate.mjs`. Le verrou du banc énumère ces neuf ID dans `source_ids_without_publisher`. Tout écart à cette liste est refusé ; aucune valeur ajoutée ni notice corrigée. **Ce résultat n’établit pas la conformité au schéma JSON intégral.** Écart à traiter côté producteur avant intégration.

Profil `yautja-base/snapshot-v1` · `0.1.0` · `include_fan=false` · `verified_only=false` : 1 269 entités, 257 œuvres, 342 sources, 36 liens pour 35 clés locales, 13 relations. Comparaison des trois clés `long-hunters`, statuts, provenances et relations avec le verrou :

| ID local conservé | Résultat de `resolve` |
|---|---|
| `temple-guard` | `unmapped` · 0 candidat, aucune substitution |
| `jungle-hunter` | `unique` · `yautja-film-jungle-hunter` (`partial`) ; PHG 87 uniquement en relation `game_variant_of` |
| `broken-tusk` | `ambiguous` · `yautja-print-broken-tusk` (`verified`) et `yautja-print-dachande` (`partial`) ; une relation `adaptation_counterpart`, aucun choix automatique |

**Repli en mémoire.** Remplacer le premier LF par une espace conserve la taille et le JSON mais change le SHA-256 : copie refusée. Chromium **157.0.8103.78**, hors ligne, origine servie en mémoire, 0 requête hors navigation interceptée. Copie invalide à froid : trois résultats non raccordés. Après le lot valide puis un nouveau refus : même lecteur `0.1.0`, mêmes trois résultats.

**Portée :** part hors ligne de QA-012 uniquement. Non vérifiés ici : graphe du jeu après clic, parcours navigateur du jeu, builds, sauvegardes réelles, cloud et clôture A01. H01 et M1 restent ouverts ; aucune qualification de production.
