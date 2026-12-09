# V281 — Vérification et provenance

La branche reprend les correctifs V278–V280 et ajoute les méthodes de prise
rapide/soignée. Elle intègre `main` au commit
`0165053d205959a1992e29d0fce58ea30dd5cf54` (PR Réserve #305).

Les détails de fonctionnalité sont dans
[la documentation V281](../../docs/hunt-feedback-v281.md).
Le [bilan structuré](../../docs/hunt-feedback-v281-verification.json) et
[les empreintes de sources](source-sha256.json) délimitent les vérifications.

## Tests de code

| Campagne | Résultat | Portée |
| --- | --- | --- |
| `native-tests.tap` | 184 tests réussis, deux fichiers interrompus avant leurs assertions | Première campagne, avant intégration de `main` et ajout du dernier test de hauteur |
| `post-merge-tests.tap` | **71/71 réussis** | Code intégré : flux V281 natif, anatomies et contact en hauteur, inventaire/sauvegarde, transport de carcasse, capture vivante |
| `native-handler-post-merge.tap` | **36/36 réussis** | Code intégré : handler natif, prévisualisation, admission, livraison et interruptions |

Les deux fichiers interrompus pendant la première campagne étaient
`harvest-inventory-v112.test.mjs` (SIGKILL) et
`hunt-carcass-transport-v277.test.mjs` (service esbuild arrêté).
Ils passent tous deux dans la campagne après fusion. Le premier essai du
handler, archivé dans `harvest-handler-final-attempt.tap`, avait également
été interrompu ; son rejeu final passe. Les commandes finales limitent les
workers Go d'esbuild à `GOMAXPROCS=2` et exécutent les fichiers en série.

Les deux campagnes finales portent sur six fichiers distincts : **107 tests
réussis, aucun échec**. Ne pas additionner ces résultats aux 184 précédents,
car plusieurs tests se recoupent.

## Navigateur et images

- `browser-preliminary/` : sept contrôles réussis, avec quatre captures.
  Ce sont les sources exactes dont les empreintes figurent dans ce rapport
  antérieur, et non une certification de toute la branche finale.
- `browser-latest-attempt/` : trois contrôles réussis (textures, sélection de
  méthode, interface mobile), puis arrêt du processus Chromium pendant le
  dépôt de la tête. Le rapport conserve son statut d'échec.
- `native-visual-attempt/` : chargement du bundle et des assets, puis arrêt
  de Chromium pendant la composition des poses. Aucune planche native
  complète n'a été produite ni approuvée.

Les captures de pièces illustrent les textures existantes réutilisées.
Elles ne constituent pas une approbation artistique 1:1 de 32 nouveaux sprites.
Les 32 variations sont des chorégraphies paramétrées du rig existant.

## Vérifications encore ouvertes

Le lint des modules d'anatomie, inventaire, rites, présentation et UI modifiés
a réussi par groupes ciblés. Le lint complet de `HuntCanvas.tsx` et la
vérification TypeScript n'ont pas abouti dans cet environnement (arrêt du
processus ou épuisement du tas). Le build complet n'a pas été exécuté.
Le workflow de campagne conserve ses vérifications statiques complètes et
inclut désormais les nouveaux tests V281 pour une validation distante.

Deux assertions historiques de `hunt-fieldwork-presentation-v272.test.mjs`
échouent aussi avec le solveur de la base initiale, sur la main d'appui de
`series03-green-axe-warrior`. Elles sont laissées visibles : le solveur conserve
son repli vers une main libre lorsqu'une prise est inaccessible, sans étirer
les membres pour satisfaire le test. Les tests V281 des semelles, longueurs
et contacts restent stricts et passent.
