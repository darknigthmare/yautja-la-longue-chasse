# V9 — morts historiques et progression du calendrier

## Défaut constaté dans les sources V8

Le moteur de mortalité V4 s'applique aux membres de toute triade native éligible. Après douze secondes continues dans la lave active, un compagnon à terre peut donc recevoir un reçu terminal, y compris un personnage historique. Le registre conserve ensuite `availability: "dead"` et ce reçu.

La projection historique précédente traitait pourtant tout état différent de `ready` comme une disparition ou une récupération à résoudre. L'alerte de départ ne reconnaissait que `missing` et `recovering`, puis l'arrivée au seuil refusait le personnage mort. Le retirer simplement du registre aurait également été incorrect : le garde de campagne V4 impose la conservation de chaque reçu de décès.

Les vues d'échéance pouvaient encore proposer une prochaine chasse, des adieux ou un départ historique au compagnon décédé. La liste générale annonçait sa présence vivante sans rapprocher le relevé de terrain.

## Correction préparée

- L'alerte et la projection d'arrivée excluent uniquement les morts établies par un registre d'expédition compatible et validé.
- Le passage d'une époque ne modifie ni le reçu de décès, ni le contrat, ni le quartier, ni les archives antérieures du défunt. Les décisions de libération des quartiers restent à leur système existant.
- Le dossier d'échéance prend l'état `deceased`, sans compte à rebours utile, prochain départ, chasse personnelle ni nouvel entretien. Son historique de loyauté reste consultable.
- Les panneaux de chronologie et de résidence montrent la mort de campagne et cessent d'annoncer ce chasseur vivant ou tenu de repartir.
- Le garde de mortalité, les règles de sauvetage et les refus pour `missing` ou `recovering` restent inchangés. Un registre étranger, futur ou incomplet n'apporte aucune preuve de décès et continue de bloquer la transition historique.
- Aucune nouvelle mort, résurrection, fin de campagne ou fidélité graphique n'est ajoutée. Les événements des films restent des références ; un décès de la partie conserve sa provenance propre.

## Recette ajoutée, à exécuter

`tests/chronology-deceased-v9.test.mjs` contient sept cas, portant sur :

1. Une mort native de Jungle Hunter, City Hunter et Scar, avant et après leurs seuils respectifs.
2. Cinq routes réelles exécutées par les callbacks de production, puis rechargement et export/import, sans seconde disparition.
3. Le maintien des refus de suppression du reçu et de résurrection.
4. Le maintien des blocages de disparition et de récupération.
5. Le départ historique ordinaire d'un compagnon vivant.
6. La protection des registres futurs, étrangers ou incomplets.
7. Le rendu serveur du composant de chronologie réel, qui présente la mort sans tâche de départ.

La préparation reprend le recrutement et la coque admis de V8. Le placement initial en lave et la mise à terre sont admis, comme dans la recette V4 ; le moteur possède les douze secondes suivantes et le reçu. La campagne après cette chasse constitue une frontière admise. La recette ne prétend pas rejouer le recrutement, toute la carte du volcan ni le callback complet de déclaration du décès. Les voyages suivants utilisent les callbacks et écritures de production.

Le rendu serveur vérifie le texte et les attributs du composant ; il ne remplace ni une interaction Chromium, ni une revue visuelle des deux panneaux.

## État de validation au 10 décembre 2026

**Aucun passage de ces sept tests n'est déclaré réussi à cette étape.** La première tentative locale de diagnostic, limitée à 384 Mo, a été tuée avec le code 137 avant de produire un résultat. Le service d'exécution est ensuite devenu indisponible. Le correctif et sa recette ont été préparés depuis les fichiers GitHub du commit V8 `f24ccb7398c66593f54a0d544f36fe1d0ad04fee`, avec remplacements uniques contrôlés, puis relus dans leur contexte.

Le typage, ESLint, les sept tests, les régressions V8 et les interactions navigateur restent à exécuter sur le commit composé par l'agent principal. Cette note conserve l'état initial de préparation ; un rapport d'exécution ultérieur doit identifier sa propre tête, ses commandes et ses résultats sans réécrire cette tentative interrompue.

## Reprise locale après rétablissement du service

Le service d'exécution est revenu. Les sept fichiers préparés ont été matérialisés avec une précondition vérifiant les cinq sources V8, sans toucher les autres travaux. La recette a alors terminé : **7 tests sur 7 réussis**, code 0. Une passe TAP a été conservée après la mise à jour de la base locale vers la fusion `6b7c9e08` : [journal des sept cas](historical-casualties-tests.log). Elle s'exécute avec `NODE_OPTIONS=--max-old-space-size=384 node --test --test-reporter=tap --test-concurrency=1 tests/chronology-deceased-v9.test.mjs`.

ESLint a ensuite terminé avec le code 0 pour les cinq sources de production modifiées et la nouvelle recette : [journal](historical-casualties-lint.log). Le journal vide correspond à cette absence de diagnostic ; le code de sortie est consigné dans [le reçu des contrôles](historical-casualties-verification.json). `git diff --check` et `node --check tests/chronology-deceased-v9.test.mjs` ont également terminé sans erreur.

Ces passages établissent le comportement ciblé et le rendu serveur annoncés ci-dessus. Ils ne constituent pas une exécution Chromium ni un contrôle TypeScript complet. L'agent principal compose en parallèle les autres changements V9 ; les contrôles d'intégration de cette tête finale demeurent distincts.
