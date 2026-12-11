# Qualification V10 — La signature dans Saal

## Résultat livré

La continuation de la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315) rend jouable la recherche orbitale qui suit OR-7 : choix du canal de recherche, faux écho, récupération d'une balise, recoupement d'une source mobile, approche tenue, retour physique et rapport. Le [bilan de gameplay](../../gameplay/life-paths-v10-20261210.md) détaille l'accès ; le [domaine](../../gameplay/prototype-search-v10.md) décrit les règles et les limites du journal.

Le départ exige la coque réellement acquise, le rapport OR-7 de ce propriétaire et une position Oseris confirmée par le registre V159. Les autres sorties ne peuvent occuper le personnage en parallèle. Le canal du conseil dépend des droits sociaux actuels ; une détention bloque les deux intentions. Une recherche indépendante n'accorde aucune affiliation.

La branche part du head V9 `768d181085e2994785bda3c1940d8f994da8e996`, arbre `c647b13760979d0723d170a2b45a3eeaa6761084`. La base `main` examinée reste `47e43fe35612d761af98f25980b3b424db43290c`. La composition V9 avec cette base conserve ses parents et son propre reçu historique.

## Preuves locales du code et de la présentation

| Ensemble | Résultat local établi | Portée |
| --- | --- | --- |
| Domaine V10 final | **20/20** | Rejeu natif, deux intentions, retour, réserve d'historique, archives, mutations et droits du conseil. |
| TypeScript ciblé du domaine | **Code 0** | Domaine et imports natifs directs ; `skipLibCheck`, distinct du contrôle global. |
| ESLint du domaine et de ses tests | **Code 0** | Deux fichiers, aucun diagnostic. |
| Chromium final | **94/94**, quatre captures | Scène réelle, clavier/tactile, erreurs d'écriture, archives alternatives et véritable panneau Warp. |
| ESLint scène, fixture et recette | **Code 0** | Trois fichiers ; empreintes avant/après identiques. |
| Ressources natives | **58 fichiers**, **6 759 845 octets** | Empreintes et blobs Git vérifiés ; aucune requête manquante observée dans le navigateur. |
| Transactions campagne avant correction sociale | **21/21** | Preuve antérieure conservée, sans la présenter comme un résultat du code final. |
| Transactions campagne après correction sociale | **24 cas présents, exécution locale interrompue** | `SIGKILL` avant résultats individuels ; résultat à établir par le workflow du commit publié. |
| ESLint des tests campagne finaux | **Code 0** | Deux fichiers, aucun avertissement. |

Les [20 tests de domaine](prototype-search-domain/tests.log), leur [reçu](prototype-search-domain/verification.json), les [94 contrôles navigateur](prototype-browser/report.json) et la [note de présentation](prototype-browser/qualification.md) conservent leurs commandes et leurs périmètres. Les 979 entrées source de la recette navigateur sont inchangées pendant la passe et lors de leur relecture après copie.

La suite campagne utilise le véritable `save.ts`, son export/import et sa réconciliation. Son stockage en mémoire provoque les pannes de quota et de relecture. La [preuve 21/21](prototype-campaign/warp-prototype-search-campaign-v10-pre-social-verification.json) et la [tentative des 24 cas](prototype-campaign/warp-prototype-search-campaign-v10-social-sigkill-verification.json) sont conservées séparément. Le [rapport transactionnel](prototype-campaign/warp-prototype-search-campaign-v10.md) ne déduit aucune réussite de l'interruption.

## Régressions et contrôle global en CI

Le workflow [Life paths V10](../../../.github/workflows/life-paths-v3.yml) garde le contrôle **TypeScript complet**, `npx tsc --noEmit --incremental false`, avec une limite de tas de 4 096 Mio. Il exécute également le lint des fichiers applicatifs modifiés, les 24 cas de campagne, les 20 cas de domaine, la recette Chromium finale et les anciennes suites du parcours de vie. Les régressions du moteur de vol et du premier voyage interstellaire font partie de la recette V10.

Les gros contrôles locaux n'ont pas tous pu terminer. Un premier lint à 640 Mio a atteint la limite du tas ; un essai isolé de GameClient à 2 048 Mio a reçu `SIGKILL`. La passe locale de régression V9 a elle aussi reçu ce signal avant de produire ses 19 résultats. Les journaux vides ne valent pas une réussite. Les reçus restent dans [integration](integration/), avec les premiers résultats de régression distincts des vérifications finales.

Cette fiche conserve l'état des preuves locales au moment de la préparation. **Le résultat distant du commit publié est indiqué dans la description de la PR #315, avec son run GitHub et son SHA.** Le workflow n'a été ni réduit ni désactivé pour contourner les limites de cet environnement. Aucun build de production Next ni déploiement ne se déduit de ces recettes.

### Incertitude V9 désormais résolue

Le [run V9 48582156001](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48582156001) est terminé avec succès : **29 étapes réussies**, dont le TypeScript complet et les 45 contrôles de l'enquête OR-7. Le checkout réel du merge de PR, `addc6a3f4865b4abaa38b0defe31ef4d770af0a7`, possède exactement l'arbre du head V9 publié. Le [reçu](integration/v9-ci-success.json) et les [extraits de log](integration/v9-ci-success-excerpts.log) confirment ce lien. Ce succès ne qualifie pas automatiquement les changements V10 ; les essais locaux V9 interrompus ne sont pas réécrits.

## Défauts trouvés et corrigés

| Défaut | Correction et preuve |
| --- | --- |
| OR-7 pouvait démarrer pendant le premier voyage V173. | Le contexte partagé consulte `firstInterstellarInFlightV173`. Le voyage est préparé et lancé par ses commandes natives ; la reproduction avant correction est conservée. |
| Un titre Adjutant historique donnait encore l'aide du conseil à un exilé. | Les droits actuels de charge sont exigés. Une sortie conseil active incompatible est refusée à l'import ; la voie indépendante reste distincte. |
| Une détention native permettait encore un départ. | Le contexte V9/V10 refuse de partir jusqu'à sa résolution. Le dossier déjà rapporté reste historique. |
| Le checkpoint périodique pouvait mettre le vol en pause toutes les trente secondes. | Les commandes sont déjà confirmées dans la campagne ; la rotation automatique attend la fin de la sortie. Les sauvegardes manuelles sont conservées. Le chemin parent a été relu, sans exécution de GameClient complet. |
| Deux trajectoires valides au même compteur pouvaient partager un ordre en attente. | Session et tentative sont liées au journal normalisé entier. Le navigateur vérifie le refus du rejeu sur une autre trajectoire et l'acceptation d'une simple permutation des clés JSON. |
| Le changement de présentation au départ pouvait remonter la scène. | La scène garde sa place dans le panneau. Onze contrôles du véritable parent couvrent départ, mouvement, suspension, retour, rapport et nouvelle sortie après retrait. |

Les nouveaux cas sociaux sont écrits avec les actes de justice natifs, sans drapeau de détention ou d'exil injecté. Leur exécution locale interrompue reste explicitement séparée des reproductions antérieures et des tests purs du domaine. La [preuve du compteur égal](prototype-browser/diagnostics/same-revision-before.json) décrit les reducers et l'ancienne expression de garde réellement examinés ; elle n'est pas présentée comme une exécution de l'ancienne interface.

## Persistance et portée narrative

Le rapport OR-7 source, son propriétaire, la coque et son empreinte sont contrôlés. Un seul ordre fait avancer la révision. Le retour est parcouru avant le rapport ; un retrait conserve les indices statiques et ouvre une nouvelle tentative. Une commande confirmée n'est pas rejouée. Pendant une sortie, les autres faits de campagne sont conservés ; les réglages et le compteur de temps restent disponibles.

La recette native antérieure joue Tantalus, choisit Echo-8 et revient avant OR-7 puis Saal. Elle conserve ce voyage et exerce la migration atomique d'un registre V164 vide sans inventer un ancien trajet. La sortie locale n'ajoute ni arrivée intersystème ni saut d'année.

Les prérequis de la recette campagne gardent leurs admissions documentées : seuil d'honneur et missions principales historiques. Le Temple, la remise de coque et la nomination proviennent de la recette native réutilisée. Le navigateur monte la scène et le panneau avec des callbacks de test ; il ne monte pas GameClient et ne qualifie pas l'annexe `activeHunt` d'une archive complète. Les services de sauvegarde relèvent de la suite transactionnelle distincte.

La signature, la balise et les étapes sont des créations pour **La Longue Chasse**. Les images natives restent intactes ; aucune nouvelle validation artistique humaine 1:1 n'est revendiquée. Le contact du prototype reste un relevé de capteur, avec réacquisition nécessaire pour la suite. **L'abordage, les rencontres de la Rogue Space Tribe et BB-E2 restent à développer**, avec leurs résultats et leurs conséquences de succession.

## Inventaire officiel

L'inventaire V113 a été écrit puis reproduit après les deux lots de corrections d'intégration et leur étape CI, avec le fallback Git du commit `6ef66104d6279cc4418a977a94777d188edc17b6`. Il couvre **6 793 entrées**, soit **2 762 318 445 octets** de sources et ressources. Le fichier généré mesure **1 314 909 octets** et porte le SHA-256 `1bcc5480b1d2eeec6af5a96027d5541f1f596ac7108926306891108039b06aae`.

Les nouvelles recettes, les tests réellement exécutés par le workflow et leurs helpers sont déclarés dans `runtime-v113-inputs.json`. Les ressources absentes du checkout partiel sont lues depuis les blobs suivis ; les quatre nouveaux fichiers applicatifs sont inclus par l'énumération de `app/`. Les rapports générés restent exclus de leurs propres entrées. Les [journaux d'écriture et de contrôle](integration/inventory-verification.json) conservent les commandes et leurs résultats.

## Corrections d'intégration révélées par la première CI V10

Le premier commit V10 publié, `c442d2d31b25d524d18fec97f795254a6fa7a916`, a permis d'identifier quatre échecs d'intégration. Le [reçu détaillé](integration/ci-harness-corrections.json) relie chaque correction à son job et aux extraits conservés.

- Le job V94 compte 203 succès sur 204 tests : son environnement VM n'avait pas reçu le nouveau helper natif `activeWarpPrototypeSearchV10`, évalué au début de `go()`. Le correctif raccorde le vrai helper dans quatre harnais : trophées, routage Réserve, capture Réserve et Amengi, en conservant leurs assertions.
- L'ancien workflow V2 attendait un libellé dépassé dans le panneau de vie. La confiance du nouvel accord reste 50 et celle du parcours de cadet reste 60 ; seules les paroles attendues par le test sont alignées avec le rendu historique déjà présent en V9.
- Le checkout sélectif médical omettait `homeworld-scene-ssr-v78.mjs`. Le workflow des prothèses inclut maintenant ce helper dans son checkout, ses déclencheurs et son relevé des sources.
- Le test de découpage JavaScript exigeait une forme textuelle unique de `React.lazy`. L'analyse AST accepte le wrapper asynchrone existant, vérifie que le module réellement importé est retourné et conserve les contrôles contre les imports immédiats.

Aucun fichier applicatif n'est modifié par ce lot correctif. Les trois derniers défauts étaient déjà présents à la tête V9. Leurs corrections n'ajoutent pas de progression ni de récompense à la campagne.

Après le retour de l'environnement local, les sept suites ciblées ont réussi **125 tests sur 125**, sans échec ni test ignoré : parcours de vie 15, trophées 55, routage Réserve 16, Amengi 10, captures Réserve 15, retour après soin 10 et chargement différé 4. Les [six parcours](integration/corrections-tests/verification.json) et le [contrôle de chargement](integration/code-splitting-correction/receipt.json) conservent leurs logs et empreintes. Le lint commun des sept fichiers a également réussi.

Le workflow V10 exécute désormais ces sept suites séquentiellement avec le plafond de 3 072 Mio, en complément du TypeScript global, des suites V10 et des recettes navigateur. Tous leurs fichiers et le helper SSR sont pris en compte par les déclencheurs ; le test de chargement différé rejoint l'inventaire des sources.

Le premier run V10 est désormais terminé : **32 étapes sur 32 réussies**, avec TypeScript global, lint, domaine **20/20**, transactions de campagne **24/24**, vol **14/14**, premier trajet V173 **8/8** et recette Saal **94 contrôles / 4 captures**. La [preuve CI relue](integration/v10-first-ci-success.json) conserve les conclusions d'étapes et les extraits TAP. Ce résultat porte sur `c442d2d3` ; le résultat du dernier commit correctif est suivi dans la PR.

## Complément — hydratation et reprise native

La lecture de tous les workflows du premier lot a ensuite révélé deux autres compatibilités de test à rétablir. Les scénarios d'hydratation V70 et V90 n'injectaient pas encore le helper réel de la sortie Saal dans leur chargeur existant. Le test de soutien natif cherchait une déclaration `const invalidResume` alors que le composant utilisait déjà `let invalidResume` en V9.

Les deux VM chargent maintenant le module de campagne réel. L'extraction du contrôle natif accepte les deux déclarations et conserve toute la tranche de reprise. Elle exécute aussi la déclaration native du contrôle d'épreuve et reçoit les références hôtes explicites de sa fixture de soutien au sol sans décès enregistré. Les règles de reprise, d'insertion, de rite, d'épreuve et de compagnons ne sont pas supprimées.

Les trois suites réussissent **25/25 tests** : V70 **6**, V90 **4**, soutien natif **15**. Leur lint réussit ; **238 assertions métier ont été comparées et conservées textuellement**. La [preuve ciblée](integration/remaining-harnesses/targeted.json), la [reproduction avant correction](integration/remaining-harnesses/baseline.json) et la [note de périmètre](integration/remaining-harnesses/README.md) restent séparées. Avant correction, l'erreur de chargement empêchait les quinze scénarios natifs de s'enregistrer : le runner rapportait huit succès et trois échecs sur onze résultats, sans avoir joué ces quinze scénarios.

Le lot cumulé qualifie donc **150 tests locaux dans dix suites ciblées**, sans compter deux fois une suite. Le workflow V10 exécute maintenant ces dix suites en plus des contrôles de campagne et navigateur déjà présents. Les trois fichiers figuraient déjà dans l'inventaire officiel, qui a été reproduit après mise à jour de leurs empreintes. Aucun fichier applicatif ni ressource artistique n'est modifié par ces deux lots correctifs.
