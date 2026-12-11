# Catalogue développeur — compléments du 10 décembre 2026

## Point de départ et résultat

Base inspectée : `47e43fe35612d761af98f25980b3b424db43290c` (PR #313).
Le catalogue des ajouts proposait quatorze fiches. Plusieurs accès existants
restaient seulement dans la longue liste des destinations ou dans les parcours
repliés. Le panneau compte désormais **22 accès disponibles**, avec leurs
étapes et limites, et **7 chantiers publiés sur des branches dédiées**.

Cette modification améliore la découverte des contenus. Elle ne fusionne aucun
de ces chantiers et ne modifie ni une sauvegarde de campagne, ni une mécanique
de chasse, ni le statut artistique d’un asset.

## Huit accès retrouvés

| Fiche | Accès existant |
| --- | --- |
| The Isles, archipel et Verdant | `dev-isles-world` |
| Guerre des clans, quatre modes | `dev-war-operations` |
| Carte stellaire, douze systèmes | `dev-orbital-signals` |
| Montures, vol, fouissage et escorte | `dev-mount-terrain` |
| Véhicules, apprentissage et échange | `dev-vehicles` |
| Ahab, références et pièces séparées | `dev-reference-parts` |
| Chenil, adoption, soins et ordres | `dev-kennel` |
| The Pit, atelier d’animation | `/pit-lab` |

Les points d’entrée et les documents sources ont été contrôlés dans l’arbre de
la version de référence. Les prérequis préparés sont décrits comme ceux d’un
essai temporaire. Une étude de pièce ou une animation présentée n’est pas
qualifiée de fidèle 1:1 par sa simple présence dans le panneau.

## Chantiers distincts des accès de jeu

Le second groupe est consultable avec le filtre **Chantiers en cours**.
Chaque bouton ouvre un commit GitHub précis, sans créer de destination de jeu.
Les sept commits ont été relus via l’API GitHub lors de cette reprise.

| Chantier | Commit publié inspecté |
| --- | --- |
| Cycle physique du biomask | `7871035149e067f958bbaf3872e222ba8e450644` |
| Comparateur anatomique sans armure | `9d8b524bc7e74682ea45710a1e81bbe2c05de7cd` |
| Personnage modulaire V259 | `76ded985b29cce942602337da14e3d2c520f4672` |
| Anatomies et victoires V282 | `f8e21b0206c604a9e4165e7f98dea7a1080e1186` |
| Parcours de vie V5 | `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2` |
| Arsenal PHG et audio V280 | `1b909364ba462a39eeb57b0a055b7cfd1f632f11` |
| Continuation Réserve V4 | `c1895947d6bd14afdb6126fe999bf6544f574d1d` |

Le registre porte une date de revue et le commit de référence. Une fusion
ultérieure doit conduire à relire le jalon, son accès et son statut. Le jalon
clinique local `9d7eba149…`, absent de GitHub au contrôle, n’est pas proposé
comme lien publié. Le parcours de soins déjà intégré reste dans le premier
groupe.

## Recherche et retour à la liste

Les filtres du panneau appartiennent désormais au composant parent
`DevTravelClient`. Ils survivent au démontage du panneau pendant un essai.
Le retour par **F8** ou **Lieux** retrouve donc la même recherche, le même type
d’accès et le bouton de départ pour le focus clavier. L’état reste en mémoire ;
aucun stockage de campagne n’est utilisé pour ces filtres.

La recherche des destinations utilise le même comparateur que le panneau :
accents ignorés, espaces superflus ignorés et mots cherchés indépendamment de
leur ordre. Par exemple, `RTS guerre` retrouve le poste Guerre des clans.

## Vérification

Commandes ciblées :

```sh
node --test --test-concurrency=1 tests/dev-travel-recent-additions-20261210.test.mjs tests/dev-travel-hydration.test.mjs tests/dev-travel-destinations.test.mjs
node node_modules/eslint/bin/eslint.js app/dev/client.tsx app/dev/recent-additions.ts app/dev/recent-additions-panel.tsx app/dev/search.ts app/dev/development-workstreams.ts tests/dev-travel-recent-additions-20261210.test.mjs scripts/qa-dev-catalogue-browser-20261210.mjs
node scripts/qa-dev-catalogue-browser-20261210.mjs
```

Les tests ciblés contrôlent les destinations et les documents présents dans
Git, le rendu serveur, la distinction entre chantiers et accès jouables, la
recherche, les filtres contrôlés et les contrats déjà présents des sessions
temporaires. Ils ne constituent pas une revue artistique.

Le script navigateur utilise le vrai composant `DevTravelClient`, ses CSS
Modules et la vraie scène Ahab, sans remplacer de composant ni d’action. Il
vérifie le chemin recherche → lancement → retour par F8 puis par Lieux, le
focus, l’URL, les liens de chantier et l’absence d’écriture persistante. Il
produit un rapport et deux captures dans
`outputs/qa-dev-catalogue-completion-20261210/`.

Cette fixture esbuild ne qualifie pas le routage Next, le build de production
ou l’ordre final des feuilles CSS de Next. Sur un checkout sparse, la variable
`DEV_CATALOGUE_PUBLIC_ROOT` peut désigner les fichiers publics existants du
même projet ; ces fichiers sont servis en lecture seule et ne sont pas copiés.
`CHROMIUM_PATH` permet de choisir le binaire Chromium réellement installé.

Résultats locaux : **25 tests ciblés réussis**, **lint ciblé réussi** et
**7 contrôles navigateur réussis**. Les captures de catalogue en 1440 × 1000 et
390 × 844 ont été inspectées ; aucun débordement horizontal n’est observé sur
le téléphone. Le parcours ne produit aucune erreur JavaScript non interceptée,
aucune écriture `localStorage` / `sessionStorage` et aucune ouverture IndexedDB.

Le checkout sparse ne contient pas l’atlas Ahab
`public/game/customisation/parts/v215/ahab-equipment-study-native.png`, demandé
une fois à chaque lancement. Ces deux requêtes locales retournent 404 ; le
fichier existe dans l’arbre de référence, objet Git
`095d9d544c483a4eaaf851df08a14fb02947d459`. La preuve navigateur couvre donc
le catalogue, les commandes de navigation et le montage de la vraie scène,
sans conclure à son rendu artistique complet.

## Inventaire V113 et publication

Les six sources nouvelles ou modifiées sous `app/dev/` changent l’inventaire
courant : le générateur V113 hérite du parcours de toutes les sources `app/`
par V112. Un `--check` contre l’admission de la PR #313 doit donc refuser ce
nouveau code tant qu’une nouvelle génération officielle n’a pas été relue.

Le flux à suivre reste celui de l’admission existante : publier le commit
candidat, récupérer l’inventaire entier produit par le générateur officiel sur
ce SHA, revoir les octets et les deltas, conserver l’ancienne admission avec
son historique, puis publier l’admission documentaire et rejouer le contrôle
inchangé. Aucun générateur, déclaration d’entrée, garde CI ou résultat
historique n’est assoupli par cette modification.

Le checkout local sparse ne possède pas les 2,76 Go d’entrées natives de
l’admission précédente. Le gel global ne peut donc pas être déclaré reproduit
à partir des seuls tests de cette page.
