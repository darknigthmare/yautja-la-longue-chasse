# Succession V6 — revue, création et activation réelles

## Résultat

Le 10 décembre 2026, la recette navigateur finale passe **57 contrôles**, sur les sources identifiées dans [browser/report.json](browser/report.json), avec **0 erreur JavaScript, 0 ressource manquante et 0 source modifiée pendant l’exécution**. Douze captures brutes montrent la revue, ses refus et les sauvegardes effectivement activées. Les captures ont également été relues visuellement.

Le parcours utilise les composants courants `CampaignFrontEnd`, `CampaignMainMenu`, `SuccessionReviewPanelV6`, les services de campagne actuels, le vrai `localStorage` de Chromium et les verrous navigateur. Le menu et la revue conservent leurs CSS de production, y compris `app/globals.css` compilé par PostCSS/Tailwind. Aucun retour de service n’est substitué.

La session de destination est une **fixture de lecture** : elle affiche le propriétaire, le nom, l’origine, le corps, l’honneur, le testament et l’état du prologue provenant de la vraie sauvegarde activée. Elle ne joue ni une traversée de nurserie, ni l’enfance, ni la carrière du nouveau personnage. Cette limite est inscrite dans les captures et dans le rapport.

## Conditions de départ

Le helper `tests/helpers/succession-v6-fixture.mjs` admet un chasseur Elder comme précondition. Son honneur vient de `RANK_THRESHOLDS.elder`, soit 8 000 dans la version qualifiée. Le passage par le parseur et la persistance doit conserver le rang Elder. La recette vérifie cette propriété pour le vivant et pour le retraité.

Le scellement du legs utilise `sealHeritageTestamentV152`. La retraite utilise `actLifePathV1` avec confirmation et révision attendue. La partie d’origine est créée par la persistance et la migration de campagne réelles. Aucun rite Blooded, trophée, retour de chasse, récompense de mission ou achèvement d’enfance n’est injecté. Les dates de scellement et de retraite sont des dates de fixture, affichées en Europe/Paris.

## Parcours vérifiés

| Cas | Observation confirmée | Preuve principale |
| --- | --- | --- |
| Elder vivant, legs scellé | Offre désactivée ; la raison explique que la vie est encore active | `01-living-sealed-disabled.png` |
| Choix du nouvel héritier | Nom, origine et gabarit sont saisis dans le formulaire courant | Revue `02`, puis sauvegardes `05` et `10` |
| Revue avant création | Parties 1 et 2 clairement séparées ; testament, clôture, origine, corps et honneur lisibles | `02-desktop-review.png` |
| Consentement | Confirmation désactivée jusqu’à la case explicite ; nouvelle revue avec case remise à zéro | Contrôles du rapport ; `09-mobile-explicit-consent.png` |
| Annuler et Échap | Aucun changement de stockage ; retour au bouton exact qui a ouvert la revue | Contrôles du rapport |
| Navigation clavier | Tab et Maj+Tab restent dans la fenêtre ; l’arrière-plan est inerte | Contrôles du rapport |
| Aucune écriture de prévisualisation | Égalité des octets et compteur `Storage.setItem` à zéro pendant navigation, choix, revue et annulations | Contrôles desktop et mobile du rapport |
| Modification dans un second onglet | Une modification autorisée des réglages, puis une vraie sauvegarde de checkpoint, invalident la revue initiale | `03-other-tab-invalidated-review.png` |
| Quota refusé | Une exception de quota à l’écriture de la partie 2 laisse tous les octets antérieurs intacts ; message et bouton de nouvelle tentative disponibles | `04-quota-refusal-retry.png` |
| Nouvelle tentative | Une seule écriture réussie de la partie 2 ; un seul nouvel héritier ; bonus appliqué une fois | `05-desktop-real-session-arrival.png` et observations du rapport |
| Retour au menu | L’héritier est la partie courante et « Continuer » désigne la partie 2 | `06-heir-returned-to-menu.png` |
| Ancienne chronique | Chargement réel de la partie 1 ; même propriétaire, même profil, même testament et même journal de retraite | `07-source-chronicle-preserved.png` |
| Mobile tactile | Largeur 390 px, défilement interne de la revue, aucune largeur débordante, acceptation et confirmation par `tap` | `08`, `09` et `10` |
| Création conservée, activation refusée | Une partie 2 existe déjà, l’ancien propriétaire reste actif, nouvelle confirmation interdite ; indication de reprise exacte | `11-creation-saved-activation-refused.png` |
| Reprise après ce refus | « Charger une partie », partie 2, premier checkpoint : le même propriétaire enregistré est activé, toujours avec 100 honneur | `12-recovered-existing-heir.png` |

Les vues desktop utilisent un viewport de 1 440 × 1 000 px. La revue peut défiler verticalement lorsque l’ensemble du contenu dépasse sa hauteur. Les captures `02` et `04` en montrent différentes positions. Le mobile utilise 390 × 844 px avec `isMobile`, `hasTouch` et le mouvement réduit. Les captures d’arrivée sont des captures pleine page de la fixture de session.

## Sauvegardes obtenues

| Champ | Desktop | Mobile |
| --- | --- | --- |
| Nom | Sha’ren | Dha’khor |
| Partie | 2 | 2 |
| Origine | O3 — Porteur des derniers noms | O5 — Dette envers l’Étranger |
| Gabarit | `feral-powerful` | `super-colossal` |
| Honneur | 100 | 100 |
| Destination réelle | `prologue` | `prologue` |
| Prologue | `active / loading` | `active / loading` |
| Preuves et rites du prologue | Listes vides | Listes vides |
| Legs | Testament de `2026-12-01T10:00:00.000Z` | Même testament, dans un contexte navigateur indépendant |

Chaque contexte crée son propre propriétaire, distinct de celui de l’ancêtre. Le combistick transmis est enregistré aux `archives-des-lignees` avec le nouveau propriétaire. Le rang et les preuves de l’ancêtre ne deviennent pas des acquis du nouveau personnage.

## Deux constats résolus pendant la recette

**Conseil de reprise après perte d’activation.** L’ancien texte recommandait « Continuer » alors que l’ancêtre restait la partie active. La recette a reproduit la création durable de l’héritier suivie d’un refus de journal d’activation. Le texte de `CampaignFrontEnd` a été corrigé pour diriger vers « Charger une partie », la partie 2 et son premier checkpoint. La recette finale vérifie le nouveau texte et suit ce chemin jusqu’à l’activation du propriétaire déjà enregistré. La capture antérieure et son observation sont conservées dans [diagnostic/activation-guidance-before.json](diagnostic/activation-guidance-before.json) et [diagnostic/activation-guidance-before.png](diagnostic/activation-guidance-before.png).

**Précondition Elder de la fixture.** La première valeur 1 900 d’honneur était normalisée en Blooded avant affichage, malgré `rankId: elder` dans l’objet initial. Le helper emploie désormais le seuil Elder courant et vérifie le résultat après parse. La preuve finale montre « Elder · Aîné du clan » pour la source. Aucun seuil ni règle du jeu n’a changé pour satisfaire la recette. Le diagnostic historique ci-dessus conserve cette ancienne précondition et ne constitue pas la validation finale d’un Elder.

Un essai exploratoire a aussi rencontré un arrêt du renderer Chromium pendant le chargement du bundle monolithique. La recette finale conserve les frontières lazy de production via le découpage ESM : les modules Canvas et modes non visités sont compilés intacts, puis chargés seulement si leur branche est appelée. Aucun module runtime n’a été remplacé par une doublure.

## Images exactes

Les sept images utilisées totalisent **6 273 119 octets**. [browser/selected-assets.json](browser/selected-assets.json) donne pour chacune le chemin, l’OID Git et le SHA-256. Les octets locaux sont comparés à leur blob Git avant le lancement ; aucune image modifiée ou recréée n’est utilisée.

- `public/game/prologue/v47/village.png`
- `public/game/prologue/v47/arena.png`
- `public/game/training/v214/classic-balanced/portrait-right.png`
- `public/game/training/v214/feral-balanced/portrait-right.png`
- `public/game/training/v214/feral-powerful/portrait-right.png`
- `public/game/training/v214/super-balanced/portrait-right.png`
- `public/game/training/v214/super-colossal/portrait-right.png`

Pour les lieux visités, les décors multicouches du catalogue courant ne sont pas déclarés livrés ; le sélecteur de production emploie donc son image de secours `village.png`. La fixture laisse ce comportement intact. Aucun checkout global des assets n’est nécessaire.

## Reproduction

Depuis la racine du dépôt, avec Node, les dépendances du projet et Chromium :

```bash
SUCCESSION_QA_OUTPUT=outputs/qa-current/succession-v6-fresh node scripts/qa-succession-v6.mjs
```

Le dossier de sortie doit être vide. `SUCCESSION_QA_BROWSER` peut désigner le binaire ; sinon la recette utilise `/tmp/chromium` lorsqu’il existe, puis le navigateur Playwright installé. `--check` compile sans exécuter Chromium. Si des images exactes manquent, `SUCCESSION_QA_FETCH_ASSETS=1` autorise leur lecture Git bornée ; la CI les inclut déjà dans son sparse-checkout.

Validation de la recette et de la fixture :

```bash
npx eslint scripts/qa-succession-v6.mjs tests/browser/succession-v6.fixture.tsx
```

ESLint termine avec le code 0 sur ces deux fichiers. Le rapport final contient les hashes SHA-256 du script, de la fixture et des sources principales réellement compilées.

## Portée restante

Cette preuve porte sur la transmission depuis une retraite Elder et sur les frontières de stockage/activation du menu. La traversée physique d’enfance, une campagne Elder gagnée depuis son départ, les autres fins de vie, les manettes et les autres navigateurs relèvent de leurs recettes dédiées. Les deux refus de stockage sont des pannes ciblées de `Storage.setItem`, pas une saturation réelle du disque. Le contenu normal des services et leur gestion de ces refus sont exécutés sans substitution.

## Domaine, mémoire et régressions

Les preuves ci-dessus sont complétées par les suites de domaine et de stockage :

| Suite | Résultat et journal | Portée |
| --- | --- | --- |
| Domaine et reçus, passe finale avec précondition Elder corrigée | **25/25**, zéro échec et zéro test ignoré, dans [domain-claims-tests.log](domain-claims-tests.log) | 12 cas de domaine et de mémoire, puis 13 cas de réclamations, remplacements, imports et récupérations |
| Parcours V1 et mémoire des cadets | **15/15**, zéro échec et zéro test ignoré, dans [memory-regressions.log](memory-regressions.log) | Compatibilité des anciens parcours et de leur projection dans `LifeMemoryV2` |
| Intégration de succession et régressions historiques | **120/120**, dans [succession-regressions.log](../integration/succession-regressions.log) | Les 25 cas ci-dessus, 11 cas d’emplacements et 84 cas historiques |

Ces niveaux de qualification se recoupent : les 25 cas ciblés sont compris dans les 120 de la passe globale. Les nombres ne doivent pas être additionnés comme des preuves indépendantes. Les 57 contrôles navigateur décrits au début de ce rapport qualifient leurs propres interactions.

Les anciens journaux [domain-tests.log](domain-tests.log) et [claims-tests.log](claims-tests.log) précèdent la correction de la précondition Elder. Ils restent conservés comme historique de diagnostic ; le journal conjoint de 25 tests et la passe globale constituent les résultats finaux. Le contrôle ESLint ciblé du domaine, du panneau, de la mémoire, des deux suites et de leur helper termine avec le code 0, voir [lint.log](lint.log).

### Ce que les suites ciblées exercent

| Cas | Preuve exercée |
| --- | --- |
| Sceau d’un Elder encore vivant | La lecture refuse une transmission ; la campagne source reste inchangée. |
| Trois clôtures | Les vrais réducteurs produisent une retraite, une mort Hardcore explicitement close et un sacrifice Black God. Leur export/import conserve la clôture causale et le rang de carrière de la fixture. |
| Testament préparé avant la fin | Une clôture Hardcore ou un sacrifice conserve exactement le testament Elder préexistant ; la légende n’est pas réécrite avec les chiffres ultérieurs. |
| Données incompatibles | Registres futurs ou invalides, fins contradictoires, mauvais testament et chronologie inversée refusés. Une inscription Bad Blood seule ne remplace pas un parcours terminal jouable. |
| Héritage déjà reçu | L’identité, les 100 points d’honneur existants et l’emplacement unique de l’arme restent inchangés. |
| Vingt apprentis | Leurs formations et propositions réelles donnent une intention mémorisée, sans inventer un retour ou une reconnaissance personnelle. |
| Preuve native et rite | Un combat natif Narek, son témoin et son extraction produisent une preuve ; seule la reconnaissance explicite la fait apparaître comme Blooded dans le mémorial. |
| Rendu de revue | Le rendu serveur montre les emplacements, les options et le legs exact. Il ne prouve pas les gestes de navigateur, couverts séparément plus haut. |

Le rang Elder de carrière et la victoire préalable de l’épreuve Black God sont des préconditions admises du helper. Les suites n’affirment pas avoir joué toute la progression permettant de les obtenir et ne fabriquent aucun rite narratif pour satisfaire ces conditions. Le cas natif d’apprenti admet une arène dégagée et les autres objectifs de mission à la frontière d’extraction ; les déplacements, les frappes du joueur, le témoin, l’extraction et le règlement utilisent ensuite le moteur réel.

`successionSourceGateV6` ne remplace pas la validation d’une sauvegarde complète. Le service d’emplacements lui transmet une campagne validée et lie la revue aux données exactes du stockage. Le readout et son champ `allowed` ne sont pas des autorisations sérialisables. Une scène terminale Hardcore peut rester enregistrée au moment de la mort : la garde demande sa clôture réelle, sans rejeter indistinctement tous les journaux historiques d’opération.

## Reçus et archives de secours

La suite `succession-claims-v6.test.mjs` utilise les vrais services d’emplacements, avec un stockage en mémoire exposant `length` et `key` comme le stockage local du navigateur. Son verrou est un adaptateur de test. Ses assertions portent sur les documents, les refus et les octets conservés ; la concurrence entre onglets et le verrou navigateur sont qualifiés dans la recette réelle ci-dessus.

### Conservation dans les documents courants

Le champ optionnel `inheritedTestamentsV6` appartient au document d’emplacement, sans ajouter un deuxième testament au chasseur. Le premier document d’un descendant le renseigne. Les écritures suivantes réunissent les reçus du document courant, de sa copie de secours et de leurs points de reprise. Les deux copies conservent cet ensemble, y compris après plusieurs remplacements ou la récupération explicite d’une copie. Une liste malformée ou contenant des doublons demeure protégée.

La copie de travail et sa sauvegarde sont également vérifiées. Une réclamation présente seulement dans la sauvegarde suffit à réserver le legs ; une copie future ou illisible ne peut pas être ignorée au profit du seul document principal. La préparation n’écrit aucun reçu et ne supprime aucune donnée pour rendre la transmission possible.

### Lecture des secours historiques

Les anciennes archives reconnues de remplacement, de migration et de récupération sont énumérées à partir des clés réellement présentes, puis relues sans écriture. Un legs effectivement reçu réserve sa transmission même lorsque les points de reprise visibles ne contiennent plus son descendant. La revue retient les valeurs et l’inventaire des clés historiques : l’ajout ou le retrait d’une archive reconnue après sa préparation invalide la confirmation.

La suite exerce notamment deux remplacements d’un ancien descendant sans index V6, un reçu présent uniquement dans une sauvegarde, sa conservation après rotation ordinaire, la récupération d’un espace de travail invalide et la récupération de dernier recours suivie d’un réimport de l’ancêtre. Les archives de remplacement futures ou endommagées sont refusées sans effacement.

Un propriétaire différent dans le fichier importé ne permet pas de recevoir une seconde fois le même testament déjà réservé. Un héritage provenant d’un autre testament reste importable lorsque les autres gardes sont satisfaites. Un import qui ne porte aucun héritage n’ajoute pas ce contrôle historique sans rapport avec son contenu.

### Limites exactes de reconnaissance

- La découverte des anciennes archives exige un stockage capable d’énumérer ses clés. Le navigateur le permet. Un adaptateur minimal sans `length` et `key` ne peut pas découvrir des secours antérieurs dépourvus de l’index V6 ; les reçus des documents actuels continuent d’être vérifiés.
- Une archive de récupération peut intentionnellement conserver des octets endommagés. Si le JSON imbriqué de la copie de travail est lisible et contient un reçu reconnaissable, celui-ci reste réservé même si la campagne complète est invalide. S’il est totalement illisible, aucun reçu ne peut être déduit de ces seuls octets. Ils restent conservés ; la qualification ne revendique pas de reconstruire une réclamation impossible à reconnaître.
- Une enveloppe de secours illisible, une version future reconnue ou un document d’emplacement incompatible bloque la transmission. La limite du JSON imbriqué irrécupérable ne permet pas de normaliser silencieusement ces documents protégés.

La protection porte donc sur les reçus conservés et reconnaissables. Elle ne prétend pas retrouver une transmission dont toutes les données auraient disparu. Aucun compagnon, titre, trophée ou mérite du précédent chasseur ne devient un acquis du descendant à travers ces reçus.

## Sources et reproduction du domaine

Le [manifeste ciblé](source-manifest-sha256.json) identifie les sept fichiers du lot domaine : module de succession, panneau, style, mémoire, deux suites et helper. Les sept empreintes correspondent aux sources gelées lors de la restauration de cette documentation. Les sources du menu et du service compilées pour le navigateur figurent dans son [rapport final](browser/report.json).

Les contrats relus sont ceux de [successionV6.ts](../../../../app/game/systems/successionV6.ts), [campaignSlots.ts](../../../../app/game/systems/campaignSlots.ts), [heritageV152.ts](../../../../app/game/systems/heritageV152.ts) et du [helper de scénario](../../../../tests/helpers/succession-v6-fixture.mjs). La transmission et ses lieux suivent la [bible du projet](../../../campagne/BIBLE_DE_CAMPAGNE.md) et les principes de [parenté et transmission](../../../campagne/culture-yautja/PARENTE_ET_TRANSMISSION.md). La retraite et les scènes Black God restent attribuées à cette campagne ; ces preuves ne les présentent pas comme des coutumes universelles de la franchise.

Depuis la racine du dépôt :

```bash
node --max-old-space-size=1500 --experimental-strip-types --test --test-concurrency=1 \
  tests/succession-v6.test.mjs tests/succession-claims-v6.test.mjs

node --max-old-space-size=1500 --experimental-strip-types --test --test-concurrency=1 \
  tests/life-paths-v1.test.mjs

node --max-old-space-size=1500 node_modules/eslint/bin/eslint.js \
  app/game/systems/successionV6.ts app/game/SuccessionReviewPanelV6.tsx \
  app/game/LifeMemoryV2.tsx tests/succession-v6.test.mjs \
  tests/succession-claims-v6.test.mjs tests/helpers/succession-v6-fixture.mjs
```
