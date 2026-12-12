# V285 — correctifs complémentaires après lecture de la CI

Base de ce complément : `b0e1d1af03a3f3b27cba692e41832bb583cad14f`.
Les preuves initiales V285 restent conservées à leurs emplacements d’origine.
Le [registre final de ce complément](verification.json) et la recette
`conservation/attempt05` décrivent le contenu après le correctif ci-dessous.

## Résultats distants de la première publication

Sur `b0e1d1af`, le [job dev-travel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48792238819/job/150008062485)
réussit son typecheck, ses tests, son build de production et sa recette réelle :
**20 contrôles, aucun échec et aucune ressource manquante**. Les quatre PNG
V284 en erreur 404 à la publication précédente sont désormais présents sans
désactiver leur contrôle. Le [relevé du job](dev-travel-b0e1d1af.json) conserve
les résultats observés sur ce commit précis.

Le [job gameplay](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48792239023/job/150008063337)
réussit les étapes TypeScript, V282, V283, V284 et V285. Deux anciens fichiers
de test restent en échec. La comparaison avec la base V284 `5b7d112` retrouve
exactement les mêmes 23 erreurs de raccord et deux refus de décodage ; la
[comparaison](baseline-comparison.json) identifie les jobs et fichiers concernés.
Ce constat ne suffisait pas à déclarer ces échecs sans importance : le cas de
reprise révélait un véritable défaut du parcours de chasse.

## Prélèvement V111 : raccorder la vraie fonction de victoire

Le test extrait le vrai callback du menu de prélèvement depuis `HuntCanvas`.
Celui-ci appelle désormais `cancelFieldTrophyVictoryV282`, mais le bundle du
test n’exportait pas cette fonction. Les 23 erreurs étaient des `ReferenceError`
du montage du test, avant les assertions de comportement.

Le correctif ajoute le nom manquant aux exports du bundle mémoire. Il garde
la fonction native et sa fermeture, dont la libération de la voix ; aucun
stub, aucune suppression d’assertion et aucun changement produit ne sont
nécessaires pour ce premier problème. Le fichier isolé passe **36/36 tests** :
[journal V111](harvest-runtime-v111.tap).

## Dépôt terrain pendant une victoire suspendue

La pause conserve correctement la présentation de victoire. Le joueur peut
ensuite déposer le spécimen via son paquetage. Avant ce correctif, le dépôt
réussi retirait la pièce de la liste des objets portés, puis enregistrait la
chasse tout en gardant la victoire attachée à cette pièce. Le décodeur refusait
alors la sauvegarde, car l’objet présenté n’était plus porté.

Le callback termine maintenant cette présentation lorsque **le dépôt est
accepté et concerne son propre spécimen**, avant la photographie de l’interface
et l’appel de persistance. Il utilise la fonction native d’annulation et de
libération de voix. Un dépôt refusé conserve sa présentation ; une autre
pièce ou une récupération ne déclenche pas cette annulation.

Le validateur, le stock canonique, les reçus et l’usure restent inchangés.
Cette correction concerne un dépôt dans le monde pendant la chasse, distinct
du rangement en réserve permanente après préparation à l’atelier.

### Preuve de reprise renforcée

Le test emploie l’entrée native de pause via `stepGame`, puis le callback
réel du paquetage extrait par l’AST. Son service de persistance de test
photographie le vrai état **au moment où ce callback demande son enregistrement**.
Une annulation effectuée après la sauvegarde ne pourrait donc pas satisfaire
le contrôle.

L’archive est décodée et restaurée sur une corniche du monde canonique, avec
exactement les mêmes spécimens et reçus, et sans la présentation terminée.
Le cas d’identité forgée commence par une restauration positive de l’archive
intacte, puis vérifie les refus de doublon, d’identité étrangère et de position
hors monde. Les dépôts refusés doivent préserver la victoire existante.
Le fichier isolé passe **10/10 tests** : [journal V112](field-stash-v112.tap).

## Vérification finale

| Contrôle sur le contenu corrigé | Résultat |
| --- | --- |
| Suite Node complète | **168/168**, 13 fichiers, aucun échec ni test omis |
| TypeScript strict de `HuntCanvas` | **1 cible**, 1 125 sources chargées, aucun diagnostic |
| ESLint du moteur et des deux tests | **3 fichiers**, aucune erreur ni avertissement |
| Navigateur `attempt05` | **22/22 contrôles + 4/4 sous-contrôles Hell Hound**, 10 captures |
| Sources et images pendant le navigateur | **885 sources et 11 PNG inchangés**, aucune erreur de ressource |

Les contrôles TypeScript initiaux des huit autres fichiers restent conservés
dans le registre de première publication. Cette ligne supplémentaire vise
le seul fichier produit changé par le complément.

Les deux fichiers sont ajoutés aux onze fichiers de la suite V285. Cette
suite complète est relancée sur le correctif, suivie du contrôle TypeScript
strict de `HuntCanvas`, puis du navigateur V285, séquentiellement. Les
commandes, résultats, empreintes et liens vers les dix captures finales
figurent dans [verification.json](verification.json).

Les images générées sont inchangées. Le navigateur reprend la même recette
d’atelier et le même prélèvement Hell Hound ; le nouveau défaut de reprise
est couvert séparément par les dix tests natifs ci-dessus. Il ne faut pas
attribuer au navigateur une nouvelle campagne complète ou une nouvelle scène
de dépôt qu’il ne joue pas.

La reconnexion de l’environnement a temporairement laissé le navigateur
indisponible. `attempt04` s’est arrêté avant ouverture de la page : le binaire
était absent derrière le lanceur système. Ce rapport reste un diagnostic
d’infrastructure. Après retour de `/tmp/chromium` en version 158.0.8127.0,
la même version que la recette initiale, seul le navigateur a été relancé
dans `attempt05` ; les tests et le compilateur avaient déjà réussi.
