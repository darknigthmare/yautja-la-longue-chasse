# Revue des PR sources — 8 décembre 2026

## Périmètre et limites de preuve

Relevé en lecture seule des reviews, fils de review, statuts de commit et workflows `pull_request` / `push` pour les 20 PR sources listées ci-dessous. Les SHAs publiés ont été interrogés individuellement. La PR #290, apparue ensuite, est traitée séparément par l’intégration et ne figure pas dans cette matrice.

**Ce document ne déclare aucune fusion, publication ou mise en production.** Les résultats Actions ci-dessous décrivent les anciens commits sources publiés ; ils ne sont ni transférés automatiquement au code consolidé, ni annulés par la réussite d’autres PR. Les vérifications locales de la consolidation sont séparées en section 4.

Les logs ont été lus par sondage sur les jobs en échec pour identifier des causes prouvées. Les logs non lus ne sont pas classés arbitrairement en erreur de code ou d’infrastructure. Un check vert ne constitue pas une certification artistique 1:1.

**Évolution après le relevé :** le responsable de l’intégration a constaté que #267 a avancé vers [1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f) et #288 vers [364e21fa65ea3c738f3219e7df5773260cd69c5a](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/364e21fa65ea3c738f3219e7df5773260cd69c5a). Les lignes de matrice correspondantes restent les observations des SHAs explicitement indiqués ; elles ne qualifient pas ces deux nouveaux commits. Leurs deltas sont contrôlés séparément par l’intégration.

## 1. Matrice des commits publiés

V = workflow réussi ; E = workflow en échec ; A = annulé ; C = encore en cours au dernier relevé. Les nombres sont ceux des **runs**, pas des jobs individuels. « Aucun run » signifie aucun résultat retourné pour ces deux événements sur le SHA interrogé.

« Limite de builds » repose sur l’URL Vercel explicite `upgradeToPro=build-rate-limit`. Un autre déploiement Vercel en échec reste de cause non inspectée ; il n’est pas assimilé à cette limite.

| PR | Commit interrogé | Actions | Statut Vercel | Cause ou limite observée |
| --- | --- | --- | --- | --- |
| [#231](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/231) | [332343cb](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/332343cb2fac64a05a6748e1fa418efc5a5f0008) | 39 V / 1 E | [Réussi](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/99KFXms3VYdtn2E1pa9TNGFX3cmC) | Preuve navigateur refusée : les sources suivies ont changé pendant la qualification ; 12 contrôles et 14 captures avaient été exécutés. |
| [#252](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252) | [e509330c](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/e509330c016fe38ff6dff4f32bc380632f25e6c1) | Aucun run | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Aucun run push/PR retourné pour ce SHA ; ne vaut pas validation. |
| [#264](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/264) | [e9adfef5](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/e9adfef579b2b290d6e709976b3ee1d231e473d5) | 6 V / 1 E | [Échec, cause non inspectée](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/EEgVMZWU3UY33DZh4wynqCFjdQTF) | Assertion de texte V182 : phrase attendue « Aucun changement d’arme ou de gameplay » absente du composant. |
| [#265](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265) | [35fe86b1](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/35fe86b1b28f458b3d086fe79f97b704bade1ddc) | 8 V | [Réussi](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/KuW97fSZFQLpKdXxEL6pwTNgrwAA) | Aucun échec Actions retourné. |
| [#266](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266) | [c082a3b5](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/c082a3b50d151f07856d4307a94f8ec6cbf89892) | 6 V / 2 E | [Échec, cause non inspectée](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/9LsEo9mSvQHxEqdv5KjzQDeJPdjq) | TS2739 dans userHunterColors.ts ; catalogue de pigments périmé. |
| [#267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267) | [0c41709e](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/0c41709e384a198e4083f3bf564b17630d9d6bcc) | 7 V / 2 E | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | ReferenceError registeredHunterVisionPartV269 dans les harnais de peinture ; vérification héritée V243 en échec. |
| [#268](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/268) | [bf2f02d3](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/bf2f02d3065eff26a3b18f3d08935a9fa339530e) | 8 V | [Échec, cause non inspectée](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/DfTjBh2zs74p1Jbnz5aH9jfzKkAN) | Actions vertes ; cause du déploiement Vercel non inspectée. |
| [#269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | [9aa0c4a1](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4) | 3 V / 3 E | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Assertions compagnons/héritiers, panneau de témoignage et rejet des transactions d’honneur. |
| [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | [1b3e33bd](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/1b3e33bdbf5eb41005ea03489dae8cef4325253b) | 19 V / 13 E / 1 A | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Plusieurs qualifications en échec ; exemples lus : ancienne assertion gauntlet et TS2307 sur scripts/native-asset-origin-v1.mjs. |
| [#278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) | [2401e5de](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc) | Aucun run | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Aucun run push/PR retourné pour ce SHA ; ne vaut pas validation. |
| [#279](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279) | [88ca2a3e](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/88ca2a3e0a5b97cfd90353a9450bde44624602d1) | 1 E | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Test résidence et TS18046 sur action.expectedConditionV25 de type unknown. |
| [#280](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/280) | [1d0f2145](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/1d0f21456add215cf3b14cbb1df7a263b02a633a) | 1 E | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Assertions de catalogue / état de l’art : pred-jungle-memory et contrat des 22 classes. |
| [#281](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/281) | [d24c1e4d](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d24c1e4dfabac3243a5ab9a28b30413cb7b5180d) | 4 E | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Tests maîtrise/résidence et interfaces : valeurs inattendues, membre absent, assertion d’identité visuelle. |
| [#282](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/282) | [ed96b2ab](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/ed96b2ab1039013e0119c39b58b4b91dc519e3d2) | Aucun run | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Aucun run push/PR retourné pour ce SHA ; ne vaut pas validation. |
| [#283](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/283) | [33220c20](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/33220c2076147dc45b5c0e594bf39873a42279b7) | 2 E / 2 A | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Erreur de syntaxe companionMasteryV22.ts : Expected « ; » but found « => ». |
| [#284](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/284) | [83f9fdc2](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/83f9fdc2942f3b44ffd5a0e81fd0e04698851519) | 2 E / 3 A | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | ReferenceError state is not defined au chargement de modules. |
| [#285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) | [d9ec4fa3](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d9ec4fa3a23149bab47498bc272b4db9bdbc8b55) | 6 V | [Limite de builds](https://vercel.com/darknigthmares-projects?upgradeToPro=build-rate-limit) | Actions vertes sur cette évolution plus récente des compagnons. |
| [#287](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) | [069056e2](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/069056e2215eb1cc529bd4b9c7820bfde98aa6d5) | 5 V / 2 E | [Échec, cause non inspectée](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/5xY7xnLpkqVXQCHmT8hk9KJLGzm8) | Manifest runtime de l’arsenal périmé ; vérification des aperçus du catalogue en échec. |
| [#288](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288) | [8b8362a0](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/8b8362a0464cfb83f1721b5906069a2a9aab630c) | 8 V | [Réussi](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/5BvyfrfA75ctqNoaGSkGTM6K8DMG) | Aucun échec Actions retourné. |
| [#289](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/289) | [2f659024](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/2f659024b833d994e42acabacdb21b84a876d1d2) | 12 V / 9 E / 1 C | [Réussi (actualisé)](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/BJZecoDUQbpb2gfAzqMbmGVWj9JW) | Harnais huntCargoWasExtractedV1 absent, autres échecs de tests et arrêt runner prouvé sur le job inventaire ; V94 encore en cours. |

### Journaux exacts consultés : exemples probants

| Source | Job / preuve | Qualification |
| --- | --- | --- |
| #231 | [Raccords assets, job 146366887584](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47739402752/job/146366887584) | `FAILED_ATTEMPT` : sources suivies modifiées pendant la qualification navigateur. Les étapes antérieures de typecheck, lint, tests, build et HTTP avaient réussi ; ce résultat ne certifie pas la qualification finale. |
| #264 | [V182, job 146515924068](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47785902436/job/146515924068) | Assertion sur la présence d’un texte de composant, pas arrêt runner. |
| #266 | [Mobilité, job 146612196767](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47814237583/job/146612196767) | TS2739 : bindings de couleurs incomplets pour le type des slots. |
| #266 | [Pigments, job 146612196906](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47814237586/job/146612196906) | `Arsenal pigments or receipt are stale` pour yautjaArsenalColorPalettes.json. |
| #267 | [Pigments, job 147515703563](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48077340795/job/147515703563) | `registeredHunterVisionPartV269 is not defined` dans les harnais de rendu extraits. |
| #267 | [RTS/lateral, job 147515697911](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48077340842/job/147515697911) | Étape héritée V243 exitCode 1 ; les 9 tests V244 du même run réussissent. Pas de cause profonde déduite sans log hérité. |
| #269 | [QA historique, job 147403111960](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48044265737/job/147403111960) | Assertion du panneau de témoignage des compagnons. |
| #269 | [Mobilité/honneur, job 147448368193](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48044265682/job/147448368193) | Assertion des refus de transaction (fraude, armure, marques, propriétaire, révision, station). |
| #269 | [Héros/héritiers, job 147486492992](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48044265818/job/147486492992) | Tests de sources narratives, chronologie et panneau de témoignage. |
| #270 | [V136, job 147481994707](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48067709338/job/147481994707) | Ancienne assertion de source gauntlet limitée à 1 200 caractères ; une évolution ultérieure #289 la traite. |
| #270 | [Abordage, job 147482004276](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48067709999/job/147482004276) | TS2307 : fichier importé scripts/native-asset-origin-v1.mjs introuvable. Cause du défaut de disponibilité non extrapolée. |
| #279 | [Typecheck, job 147355365247](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48030907000/job/147355365247) | TS18046 sur expectedConditionV25 ; distinct du job de test résidence également rouge. |
| #280 | [Art readiness, job 147328327897](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48022941389/job/147328327897) | Assertions de catalogue/état de l’art, dont pred-jungle-memory. |
| #281 | [Maîtrise, job 147334790892](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48024834258/job/147334790892) | Assertions des fixtures de résidence et apparence, pas un arrêt runner. |
| #283 | [Accessoires, job 147346038047](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48028171331/job/147346038047) | Erreur de syntaxe companionMasteryV22.ts, puis échecs d’import en cascade. |
| #284 | [Mobilité, job 147352795323](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48030154477/job/147352795323) | ReferenceError state is not defined. |
| #287 | [Couverture arsenal, job 147513850599](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48076802580/job/147513850599) | `Runtime catalogue is stale; run scripts/build-produced-arsenal-manifest.py`. |
| #289 | [Vaisseau/campagne, job 147583544757](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48096388557/job/147583544757) | `huntCargoWasExtractedV1 is not defined` dans les scénarios du harnais. |
| #289 | [Inventaire, job 147583547702](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48096389283/job/147583547702) | **Infrastructure prouvée** : « The runner has received a shutdown signal », puis opération annulée. Le nom de l’étape inventaire ne prouve pas un catalogue invalide. |

## 2. Reviews et résolution matérielle des P2

Aucune review `CHANGES_REQUESTED` retournée pour les 20 PR. #231, #252 et #269 ont chacune une review `COMMENTED`. Leurs six fils P2 sont restés ouverts dans GitHub lors du relevé ; aucun commentaire externe ou changement de résolution n’a été effectué pendant cet audit.

| Fil source | Contrôle de la consolidation |
| --- | --- |
| [#231 : admission distante](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/231#discussion_r4819711006) | Correctif présent dans campaignCoopLobbyBrowser.ts et le panneau : candidats distants authentifiés conservés pour affichage et admission. Tests dédiés réussis. |
| [#231 : première capture sauvage](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/231#discussion_r4819711009) | Correction déjà tracée par le rapport d’intégration (révision 6faa77982). Ne pas redéclarer le problème à partir de l’ancienne version. Le harnais open-travel a reçu la dépendance réelle galacticChronologyV1 ; 9/9 tests réussissent. |
| [#252 : répétition Warp](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252#discussion_r4819719544) | useWarpPlayableV206.ts supprime event.repeat en capture lorsque le hook gère la répétition ; tests dédiés réussis. |
| [#252 : admission locale d’un invité distant](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252#discussion_r4819719552) | Même correctif d’autorité/candidats que le fil #231 ; tests dédiés réussis. |
| [#252 : usurpation de preuve hôte](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252#discussion_r4819719558) | L’hôte attribue la preuve du pair, rejette les preuves locales/hôte revendiquées et les commandes réservées à l’hôte ; tests dédiés réussis. |
| [#269 : ordres signature déjà implémentés](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269#discussion_r4826746515) | Deux mentions obsolètes corrigées dans docs/gameplay/ecosysteme-propriete-recrutement-personnalisation-v1.md. houndOrdersV147/issueHoundOrderV147/stepHoundFieldV147 et les tests hunting-hounds-v147 sont cités. Seules les anciennes entrées sans aptitude identifiée restent sans signature ; la qualification artistique reste indépendante. |

## 3. État de fusion exposé lors du relevé

16 PR étaient encore en draft. Les quatre PR non draft étaient #231, #252, #264 et #269. `mergeable:false` était retourné pour #231, #252, #269, #278, #279, #280 et #283 ; ce résultat décrit les branches publiées avant publication de la consolidation et ne préjuge pas du résultat après intégration des ancêtres.

Les appels de checks utilisés n’exposent pas de liste fiable des validations obligatoires de protection. Aucun bypass n’a été exécuté ou recommandé. L’intégration prévoit l’API de fusion standard, qui doit appliquer les protections réellement en vigueur.

## 4. Vérifications ciblées sur la consolidation

Cette section concerne les fichiers effectivement présents dans /tmp/yautja-integration-20261208 et doit être lue séparément de la matrice des anciens SHA.

### Vérifications achevées

- Coop distante (autorité et session) + répétition Warp : **14/14 scénarios réussis**.
- Open-travel : dépendance réelle `galacticChronologyV1.ts` chargée dans le harnais ; **9/9 scénarios réussis**. Aucun mock de confirmedMainlineYearV1 ni changement de logique jeu.
- `git diff --check` réussi pour cette correction.
- Le texte des signatures distingue désormais les aptitudes catalogue effectivement implémentées du repli des entrées anciennes ; aucun ajout de gameplay ou certificat d’art.

Commandes exécutées :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/campaign-coop-remote-authority-v223.test.mjs tests/campaign-coop-remote-session-v223.test.mjs tests/warp-playable-repeat-v206.test.mjs tests/open-travel-settlement-v229.test.mjs
node --experimental-strip-types --test tests/open-travel-settlement-v229.test.mjs
```

La première exécution combinée avait 14 contrôles coop/Warp et 3 contrôles open-travel réussis, avec 6 erreurs de dépendance open-travel. La seconde, après correction de la dépendance, a donné 9/9 pour open-travel. Le total 23/23 décrit donc ces deux preuves complémentaires, pas une exécution groupée inventée.

### Anciennes erreurs : résultats ciblés actuels

| Risque des anciens commits | Résultat dans la consolidation contrôlée |
| --- | --- |
| userHunterColors.ts : slots manquants | Les 57 slots déclarés possèdent un binding. **12/12 tests user-hunter-colors** réussis, notamment héritage/local/original, matières, canaux et maintien de l’alpha. Le typecheck strict relève du lot d’intégration. |
| Vision V269 | **6/6 tests hunter-vision-v269** réussis. |
| companionMasteryV22.ts : syntaxe et référence state | **3/3 tests V22** de companion-residence réussis : reçus d’extraction réels, rejet des reçus dupliqués/étrangers et bornes du niveau 50. La précédente erreur d’import ne se reproduit pas. |
| expectedConditionV25 : garde TypeScript | La garde était encore insuffisante au début du contrôle ; le responsable de l’intégration a ajouté `typeof ... === 'number'`. Le scénario **V25 repairs** réussit et conserve la transaction atomique au véritable atelier. Aucun succès de typecheck global n’est déduit de ce seul test. |
| Harnais peinture #267 : vision / peintres internes absents | Trois harnais chargent désormais les vrais modules hunterVisionV269, visionCanvas et modularWeapons, ainsi que les vrais peintres internes du Canvas. L’arc extrait le vrai clamp et déclare son état idle de mêlée. Aucun substitut ne neutralise ces chemins. |
| Pigments des kits modulaires dans le DOM | **Régression réelle trouvée puis corrigée** dans HunterRigPreview.tsx : chaque part passe maintenant dans HunterEquipmentColorLayer, comme le chemin monobloc et le rendu Canvas. Le test vérifie les pigments, le canal, les dimensions natives et l’identité de matrice, profondeur et opacité avec la base. |
| Contrats LOT14 / LOT16 | **7/7 LOT14**, **5/5 LOT16**, **4/4 equipment-colors** réussis après correction. LOT14 vérifie les sources des parts modulaires et les supports réellement inclus ; le test équipement choisit explicitement la visée pour contrôler le modèle par défaut déployé du bouclier. |

Les 34 scénarios distincts couleurs/vision/arc ont été couverts par exécutions complémentaires : première passe de cinq fichiers (18 tests user-colors/vision verts et erreurs ciblées dans les trois autres), puis 12 tests LOT14/LOT16 verts et rerun final equipment-colors **4/4**. Il ne s’agit pas d’une exécution groupée 34/34 inventée. Les 4 scénarios maîtrise/réparation ont ensuite réussi dans une exécution séparée. Le contrôle SSR intercepte les entrées du compositeur réel ; il ne remplace pas une inspection artistique ou une preuve navigateur de tous les modèles.

Commandes ciblées :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/user-hunter-colors.test.mjs tests/hunter-vision-v269.test.mjs tests/hunter-caster-colors-lot14.test.mjs tests/hunter-equipment-colors.test.mjs tests/produced-bow-nocking-lot16.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-caster-colors-lot14.test.mjs tests/hunter-equipment-colors.test.mjs tests/produced-bow-nocking-lot16.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-equipment-colors.test.mjs
node --experimental-strip-types --test --test-name-pattern='^V22 |^V25 repairs' tests/companion-residence.test.mjs
```

Les journaux locaux de qualification sont `/tmp/yautja-review-paint-20261208.log`, `/tmp/yautja-review-paint-fixed-20261208.log`, `/tmp/yautja-review-paint-geometry-20261208.log` et `/tmp/yautja-review-mastery-20261208.log`. Les résultats pérennes et leurs limites sont consignés ici ; les chemins temporaires ne constituent pas une publication.

CAN-005 du plan de production est passé de « créer/terminer la signature » à **A_AUDITER : qualifier animations, VFX/SFX, coûts et limites des ordres existants**. Le critère conserve seuils, effets et persistance ; il ne déclare pas les assets artistiquement terminés.

### Limite restante du contrôle natif de l’arsenal

`python3 scripts/build-produced-arsenal-manifest.py --check` a été exécuté. Après restauration des deux inventaires et de 188 JSON de production suivis manquants du checkout partiel, il manque encore le kit PNG source series02-radiant-dreads-equipment-kit.png. Le checkout contient zéro PNG dans public/assets/produced-arsenal alors que la vérification exige les assets natifs. **Ce résultat est une limite de disponibilité locale, pas une preuve de fraîcheur du catalogue ni une récidive démontrée du catalogue périmé #287.** Aucune génération écrasante, nouvelle image ou mise à jour artificielle de reçu n’a été effectuée.

Les preuves historiques ne sont pas reprises comme actuelles sans équivalence de sources établie. Les contrôles complets, le typecheck strict et le bundle de la consolidation sont tracés par le rapport d’intégration ; ce sous-audit n’exécute pas de typecheck global concurrent.


## 5. Empreintes des sources contrôlées

SHA-256 relevés pendant les contrôles ci-dessus, **avant l’intégration des derniers deltas #267 et #288** (base locale c81dd0bdafa16cb1952bbb564f79a8708e49854b plus les corrections de ce sous-audit). Ces empreintes ne certifient pas à elles seules toutes les dépendances transitives ; un delta ultérieur doit être évalué avant réutilisation des résultats. Les fichiers temporairement en conflit pendant une fusion ultérieure ne sont pas assimilés aux sources testées.

| Fichier | SHA-256 |
| --- | --- |
| `app/game/HunterRigPreview.tsx` | `0c8190353e48214f5bb329a4c85eb910c1a46ca7c6f53ae035a1e5b6c986fcbe` |
| `app/game/HuntCanvas.tsx` | `82f1d70c9cffa624d8c494ab27d4f83ffea77feb24801526d0c63faf5909652b` |
| `app/game/hunterVisionV269.ts` | `3686b9bf29cbca97d01a9794588497b5edbefc7591e3f31990322aad74469dde` |
| `app/game/userHunterColors.ts` | `3532651b80f788cb3f42b486a5773b6963f29c9b2614ee24497f3805b9d56376` |
| `app/game/systems/companionMasteryV22.ts` | `7eea877ed665f16370f8ef4f05c52f4000b030ef12a09f5cd2a965d3ebb22ed5` |
| `app/game/systems/companionResidence.ts` | `8cd3ab2b33a9b49a77f160fdc0098aa963fe730348406d44abdc13b6a6e04642` |
| `tests/hunter-caster-colors-lot14.test.mjs` | `288b47c22c43b03b50e5c36503079955a462204d2317bc0d0387a3bfc3249cc9` |
| `tests/hunter-equipment-colors.test.mjs` | `e8a301547f23f819abaa3d569fae7d20e567f7cd98259dd8c0b8102f3a6415cf` |
| `tests/produced-bow-nocking-lot16.test.mjs` | `bc09973581d39130b1765b139aa24a3360cd2f1fe1d9a080f442dda0951a67f1` |
| `tests/user-hunter-colors.test.mjs` | `b770000de65b9de97b407695b6b70a8fd86a358849c27fd5a68657c43a06c965` |
| `tests/hunter-vision-v269.test.mjs` | `a4f74113fd9444ae4621f8799cb41fa5326d569fce904af429ec8c7ed5cbb2f9` |
| `tests/companion-residence.test.mjs` | `47ae795f427f227cf296e89d751406ba3d5a4d635bbd2f79b07305e4dcc9b761` |
| `scripts/build-produced-arsenal-manifest.py` | `a080d39c402015683c37e34a7cbdd9f1ea90df0af6b1aa72da544429b7606e5b` |
| `app/game/data/producedArsenal.json` | `340c21b6326000d7e21b074290aa7a9608cfe048024dbedab8dee50d6937ad7c` |
