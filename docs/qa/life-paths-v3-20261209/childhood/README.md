# Enfance V3 · état de vérification

## Périmètre

Le jeu ajoute deux sorties de foyer par clan de campagne, soit douze scènes. La recette comportementale exerce les douze parcours avec les six origines familiales, soit 72 sorties. Ces nombres ne décrivent ni 72 cartes distinctes ni une nouvelle simulation complète de la vie Yautja.

`scripts/qa-childhood-chapters-v3.mjs` rend le véritable `NurseryPrologueScreen`, ses réducteurs et les atlas natifs. Son callback de sauvegarde écrit dans le `localStorage` du navigateur ; l’écrivain de campagne et l’import de sauvegarde sont vérifiés séparément dans les tests. La recette ne traverse pas tout `GameClient`.

## Résultats acquis

- Première exécution comportementale : **20/20 tests réussis** (`childhood-chapters-v3`, `birth-clans-v2`, `birth-origins-v1`), avant le raffinement de la compaction conservant aussi l’orientation et le message du dernier pas. La recette comprend désormais l’assertion de cette orientation.
- Premier lint ciblé des modules et tests : réussi. Une nouvelle exécution après les corrections de pause et de compaction a été interrompue avec le code **137**, sans diagnostic ESLint. Elle ne constitue pas un résultat de lint réussi sur les derniers octets.
- Syntaxe Node des deux recettes navigateur : vérifiée après leur mise à jour.
- `canopy-trail-return.png` provient d’un vrai parcours Chromium : passage initial V2, trois relevés de la première sortie et retour au guide. La capture a été inspectée : le fond V3, les acteurs natifs, les neuf supports et les repères sont visibles. Cette capture ne prouve pas l’exécution des onze autres scènes.

## Blocage navigateur observé

Le premier essai s’est interrompu pendant une reprise de `canopy-trail` avec **`Target crashed`**. Le log original reste dans `browser-first-attempt.log`. Aucune réussite globale n’a été enregistrée.

Une seconde tentative, un clan par processus et fermeture complète de Chromium avant reprise de son profil persistant, s’est interrompue dès le chargement natif initial. Le navigateur a été arrêté et son seul profil temporaire de recette a été supprimé ; aucun fichier de sauvegarde de joueur n’a été supprimé.

`native-atlas-dimensions.json` mesure les dimensions des 19 PNG réellement demandés par le chargeur natif pour `classic-balanced`. Leur somme représente environ **114 Mio pour un seul tampon RGBA**. Ce calcul ne mesure pas le RSS de Chromium et ne suffit pas à attribuer le crash aux images. Aucun redimensionnement de preuve ni changement du chargeur n’a été introduit sur cette hypothèse.

## Recette reproductible

```bash
CHILDHOOD_QA_CLANS=canopy \
CHILDHOOD_QA_OUTPUT=docs/qa/life-paths-v3-20261209/childhood/canopy \
node --max-old-space-size=1024 scripts/qa-childhood-chapters-v3.mjs
```

Répéter séparément pour `arid`, `basalt`, `crags`, `cavern` et `marsh`. La recette joue les objectifs réels, la récupération d’objet ou du partenaire, le retour et le compte rendu. Elle ferme entièrement Chromium et rouvre son profil persistant après la première tâche, avant le rapport et après le rapport. Elle ne remplace jamais le journal par un état complété.

Canopée inclut le refus d’écriture, le clavier natif pour l’observation et la pause de l’état logique et des poses. Marais emploie des tapotements à 390 × 844 et vérifie l’absence de débordement horizontal et des boutons de 44 pixels au moins. Les autres vues utilisent 1024 × 768. Chaque scène produit une capture de terrain et une capture de retour lorsque l’exécution les atteint.

`CHILDHOOD_QA_DIAGNOSTICS=1` ajoute une mesure périodique de la mémoire libre, du RSS Node et de l’espace libre de `/tmp` ; `DEBUG=pw:browser` expose les messages du navigateur pour établir une cause si le crash se reproduit. `CHILDHOOD_QA_BROWSER` peut désigner Chromium installé. Les ressources d’un autre checkout ne sont utilisées que si leur SHA Git correspond au `HEAD` courant.

Les rapports `report.json` ne sont écrits qu’après une recette intégralement réussie pour les clans sélectionnés. Aucun rapport de réussite n’est présent à ce stade.

## Qualification distincte

Les six fonds originaux et leurs provenances sont livrés séparément. La planche contact a été inspectée par l’assistant. Ce contrôle, les tests de logique et les captures de navigateur ne constituent pas une approbation visuelle humaine 1:1 d’un personnage ou accessoire canonique.
