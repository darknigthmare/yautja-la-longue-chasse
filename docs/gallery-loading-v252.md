# V252 — pages bornées des galeries de personnalisation

## État de la reprise

Le travail non commité du premier environnement, ses rapports comparatifs et ses captures ont disparu lors de la perte de `/tmp`. Les fichiers de code et les recettes ont été reconstruits depuis l’historique de travail sur la base `8cf71f8a` dans le checkout persistant. **Aucun rapport PASS/FAIL ni aucune capture de la première tentative n’a été recréé.**

La première tentative n’avait pas établi un parcours navigateur complet réussi. Une erreur de normalisation dans sa fixture a été corrigée ; une tentative suivante avait rencontré la fermeture de Chromium lors d’un parcours cumulé des modèles. L’indisponibilité ultérieure de l’exec-server était un constat distinct. Aucune cause système ni correction complète de la mémoire n’est attribuée à ces événements.

Les mesures et images perdues ne constituent pas une attestation locale de cette reconstruction. Les résultats ci-dessous proviennent de nouvelles exécutions et leurs rapports datés sont conservés.

Contrôles réexécutés après reconstruction : lint ciblé sans erreur, syntaxe des trois scripts, `git diff --check` et **10/10 tests SSR**, également réussis après le raccord du fourreau Golden Angel. Le lecteur sparse a été vérifié sur l’image Ahab Engineer Gun : SHA-256 identique au manifeste, chemins de traversée rejetés, aucun fichier extrait.

## Problème et modification

Sur la base V251, `ProducedArsenalSection.tsx` monte toutes les fiches et leurs images à l’ouverture. `loading="lazy"` délègue au navigateur la distance de préchargement, sans borner le nombre de fiches conservées. Les archives commencent avec 18 références, puis en ajoutent 24 à chaque demande sans retirer les précédentes.

Les deux composants affichent désormais des pages de **12 fiches**. Précédent et suivant remplacent la page ; les anciennes cartes, leurs images et les aperçus imbriqués quittent le DOM. Recherche et filtres portent sur l’ensemble du catalogue et repartent à la première page.

Lorsque « Pièces du profil » est actif, un changement de profil effectif remet également **l’état de page mémorisé** à zéro. Borner seulement la page affichée était insuffisant : Feral page 2 → Assassin (une seule page) → Feral pouvait ressusciter la page 2. Le reset conditionnel conserve les autres filtres et ne change pas une page sans filtre de profil actif.

Les choix d’équipement et le brouillon de l’atelier conservent leurs propriétaires existants. La pagination n’écrit pas de sauvegarde. Dans l’arsenal, une vue secondaire examinée est conservée comme un identifiant ; un retour après filtrage retrouve cette vue sans conserver une image masquée dans le composant.

Une référence d’archive peut contenir plusieurs modèles ou des pièces appariées. La limite porte sur les références, et tous leurs choix restent accessibles. Les recettes relèvent séparément le maximum de références, modèles et images.

Les contrôles de page existent au-dessus et au-dessous des résultats. Leur activation replace le focus sur le compteur annoncé, sans défilement animé. Les styles préservent les petits écrans et le focus visible au clavier.

## Recettes reconstruites

`scripts/qa-bounded-gallery-v252.mjs` compare les TSX/CSS historiques de `8cf71f8a` avec les composants courants, en utilisant les mêmes catalogues, images et aides de sauvegarde. Il distingue le nombre de nœuds et d’images montés, les dimensions des sources réellement décodées, une estimation RGBA, les réponses d’images servies et la RSS du navigateur relevée dans `/proc`.

La recette distingue quatre séries : comparaison, interactions, inventaire exhaustif et changement de profil. Arsenal et archives démarrent chacun dans un navigateur neuf pour la comparaison ; l’ouverture des archives ne précharge pas l’arsenal. Les interactions des deux composants sont isolées l’une de l’autre. Le parcours des identités d’arsenal est réparti par filtre réel de famille, avec fermeture du navigateur entre familles. Cela vérifie l’accès exhaustif sans reproduire une accumulation de caches pendant une seule session de stress.

Les interactions couvrent la disparition des anciennes cartes, les filtres, les vues d’inspection, la sélection, l’annulation, le rechargement après écriture réelle, une largeur de 390 px et le clavier. Elles utilisent des composants réels isolés, sans scène ni rig pour confondre la mesure de galerie.

`scripts/qa-official-arsenal-v251.mjs` conserve en complément la Forge et le rig équipé réels. Son ancien décodage global est remplacé par le parcours de pages. Les identités attendues proviennent des aides métier ; seules les sources de la page actuelle sont explicitement décodées avant la suivante. Ses nouvelles attestations vont dans le lot V252.

Les rapports sont écrits après chaque phase et chaque mesure, avec empreintes SHA-256 des fichiers concernés. Un résultat `RUNNING` n’atteste pas une réussite ; les erreurs gardent leur rapport daté, même après une reprise réussie.

`scripts/lib/read-public-asset-v252.mjs` permet aux deux serveurs de lire les octets publics manquants dans le checkout sparse directement depuis Git. Il n’extrait aucun fichier, ne transforme aucun pixel et ne maintient aucun cache de sources. Le cache d’objets Git de cette exécution se trouve en tmpfs ; les captures et rapports restent dans le checkout persistant.

`tests/produced-arsenal-render.test.mjs` garde les vérifications des modèles réellement portés et de leurs états. L’assertion SSR de galerie vérifie désormais la première page et l’absence de cartes cachées ; elle ne prétend pas démontrer une interaction navigateur.

## Nouvelles mesures comparatives

Exécution finale du 8 décembre 2026 à **19:11 (Paris ; 18:11 UTC)** : **PASS**, quatre processus Chromium successifs, tous fermés, avec les empreintes du composant incluant le reset de profil. Fenêtre de 1 440 × 900 ; même catalogue courant et mêmes PNG pour les composants historiques et les composants modifiés. Les sources demandées sont les douze premières, puis les douze suivantes. Le préchargement natif du navigateur peut en décoder davantage dans les galeries historiques.

| Observation | V251 | V252 |
| --- | ---: | ---: |
| Arsenal, ouverture : cartes / images montées | 121 / 121 | 12 / 12 |
| Arsenal, ouverture : nœuds de galerie | 1 440 | 187 |
| Arsenal, ouverture : sources décodées montées | 35 | 12 |
| Arsenal, ouverture : estimation RGBA des sources montées | 220,2 Mo | 75,5 Mo |
| Arsenal, deuxième lot : images montées / sources décodées | 121 / 35 | 12 / 12 |
| Archives, deuxième lot : cartes / images montées | 42 / 44 | 12 / 12 |
| Archives, deuxième lot : nœuds de galerie | 957 | 347 |
| Archives, deuxième lot : sources décodées montées | 37 | 12 |
| Archives, deuxième lot : estimation RGBA des sources montées | 232,8 Mo | 75,5 Mo |

Les octets sont exprimés ici en Mo décimaux. **L’estimation RGBA n’est pas la RAM du navigateur.** La RSS observée à la deuxième mesure de l’arsenal passe de **514,7 à 500,2 Mo** ; celle des archives passe de **556,7 à 548,1 Mo**. La baisse de RAM est donc faible dans ce relevé, même si les sources montées sont nettement moins nombreuses. Les caches peuvent garder un poids significatif après retrait des anciens nœuds. Ces mesures ne démontrent ni une restitution durable de mémoire ni une borne de RAM.

Les corps de réponses d’images comptés par le serveur atteignent 33,08 contre 21,47 Mo après le deuxième lot de l’arsenal, et 36,52 contre 26,25 Mo pour les archives. Ce compteur distingue la charge de sources servies de la surface décodée et de la RSS ; il ne mesure pas les octets réellement transférés sur le fil ni les frais du protocole.

Rapport final : `production/freeroam-continuation-v252/bounded-galleries/comparison-report-2026-12-08T18-11-40-656Z.json`. Le premier rapport comparatif `comparison-report-2026-12-08T17-59-08-735Z.json` reste conservé ; ses comptes de nœuds, sources décodées et octets serveur sont identiques, avec des relevés RSS différents. Aucune moyenne ni garantie de mémoire n’est déduite de ces deux passages.

## Parcours et traces de reprise

- **Interactions isolées PASS**, rapport `interactions-report-2026-12-08T18-01-09-248Z.json` : brouillon, filtres, annulation et écriture/rechargement ; vues d’inspection retrouvées après filtrage ; aucune image conservée en cas de recherche vide ; équipement sauvegardé ; focus clavier et compteur de page ; absence de débordement à 390 px. Capture mobile inspectée dans `bounded-galleries/arsenal-mobile.png`.
- **Inventaire PASS**, rapport `inventory-report-2026-12-08T18-01-38-230Z.json` : les **121 modèles** sont atteints exactement une fois via **17 familles**, toutes les sources principales sont réellement décodées aux dimensions déclarées ; au plus 12 cartes par page. Les 18 processus successifs de cette série sont fermés. Cette partition ne constitue pas un test de stress continu du cache.
- **Profil PASS**, rapport `profile-report-2026-12-08T18-09-20-956Z.json` : Feral (**22 références**) page 2 → Assassin (**9**) → Feral revient à la première page. Recherche et filtre de partie non vides restent conservés ; la sauvegarde reste inchangée. Sans filtre de profil actif, changer de corps conserve la page consultée.
- **Forge complète PASS**, rapport `official-arsenal/2026-12-08T18-10-58-954Z-interaction-report.json` : **huit groupes de scénarios**, **44 références exactes**, toutes leurs images décodées aux dimensions déclarées ; maximum **12 références, 13 modèles et 13 images** simultanés. Choix hache/fléau, annulation et confirmation/rechargement, familles non portées, vue repliée de City Hunter, Golden Angel épée/fourreau, six raccords modulaires V250 conservés, Emissary #2 choisi puis équipé et visé dans les deux sens, retour annulable puis enregistré au modèle #1. Les captures Warrior et Emissary droite/gauche ont été inspectées ; les sources et états sélectionnés sont visibles.
- **Échec de sélecteur conservé**, `interactions-report-2026-12-08T17-59-33-731Z.json` : `getByLabel("Famille", { exact: true })` ne trouvait pas le libellé englobant les options du select. La recette utilise maintenant le rôle `combobox` et le nom commençant par « Famille », comme la recette Forge existante. Les composants n’ont pas été modifiés pour contourner ce test.
- **Premier lancement Forge conservé**, `official-arsenal/2026-12-08T18-02-27-951Z-interaction-report.json` : navigation initiale dépassant le délai de 20 s, zéro 404 et zéro erreur JS. La capture d’échec montre la Forge et le rig affichés. Le délai de recette est porté à 60 s ; les lectures d’assets lentes sont désormais journalisées. Le rapport ne prouve pas une cause système.
- **Deux reprises Forge conservées**, `official-arsenal/2026-12-08T18-04-08-103Z-interaction-report.json` et `official-arsenal/2026-12-08T18-09-35-664Z-interaction-report.json` : chacune passe les 44 références et atteint cinq groupes d’assertions réussis au total, puis échoue sur une mauvaise attente de catégorie pour Hornhead. L’hypothèse initiale d’une carte hors page était incorrecte ; ajouter le filtre de partie ne suffisait pas. **Le fourreau Hornhead dispose déjà du raccord modulaire V250 `observations-hornhead-backpack`** et n’appartient donc pas au filtre « Sprite spécifique manquant ». La recette finale vérifie ce raccord V250 existant et l’absence de modèle d’arsenal autonome. Aucun raccord métier n’a été supprimé ou renommé pour satisfaire le test.

Les séries réussies ne comportent aucune erreur JavaScript ni ressource manquante. Tous leurs navigateurs sont fermés. Les rapports d’échec et leur portée restent distincts des reprises.

## Reproduction après coordination du navigateur

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/produced-arsenal-render.test.mjs
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-bounded-gallery-v252.mjs --measure-only
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-bounded-gallery-v252.mjs --interactions-only
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-bounded-gallery-v252.mjs --inventory-only
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-bounded-gallery-v252.mjs --profile-only
GIT_OBJECT_DIRECTORY=/tmp/yautja-qa-git-objects-v252 CHROMIUM_PATH=/tmp/chromium node scripts/qa-official-arsenal-v251.mjs
```

Ces commandes de navigateur sont à exécuter séquentiellement. Les chemins de Chromium et du cache Git correspondent à cette exécution ; un checkout complet n’a pas besoin du cache Git externe. Le cache sparse doit disposer d’un alternate vers les objets du dépôt. Les rapports sont écrits dans `production/freeroam-continuation-v252/bounded-galleries/` et `production/freeroam-continuation-v252/official-arsenal/` ; leur présence et leur statut doivent être vérifiés après exécution.

## Limites de conclusion

Retirer des images du DOM ne force pas le navigateur à restituer immédiatement ses caches au système. Une estimation de surface RGBA n’est pas une mesure de RAM. Aucune promesse de FPS, de restitution durable de mémoire, de stabilité de toute une partie ou de fidélité artistique 1:1 ne découle de cette pagination.

Aucune nouvelle dépendance, gestion Blob URL, modification des PNG ou modification des règles de progression et d’emport n’est incluse.
