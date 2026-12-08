# V243 — Découvertes et tactiques régionales : présentation

## Portée et raccord

Cette couche affiche les enquêtes régionales et les nouveaux signes de combat.
Elle lit les états des systèmes, sans accorder de découverte, infliger de dégâts,
modifier une sauvegarde ou régler une récompense.

La présentation des sites est activée par `huntContentVersion: 243` et
`huntContentV243`. Les tactiques lisent les champs optionnels
`regionalCombatV243` produits par une scène de combat déclarée
`regionalCombatVersion: 243`. L'absence de ces champs conserve les commandes
Canvas du combat V242.

| Export | Rôle |
| --- | --- |
| `HomeworldHuntDiscoveryPanelV243` | Carnet des dix contrats, étapes, trente sites, fragments acquis, état de remise et récompenses à rapporter. |
| `HomeworldHuntDiscoveryHudV243` | Interaction proche, motif de refus, progression canonique de l'examen et commande maintenue. |
| `enqueueHuntDiscoveryV243` | Assemblages et marques au sol ajoutés à la file de profondeur de la scène élite. |
| `paintHuntDiscoveryMapMarkersV243` | Cercles d'indices sur la carte locale et la minicarte. |
| `huntDiscoveryPresentationV243` | Capture pure des positions, états, compteurs et pièces graphiques d'une zone. |
| `huntRegionalPresentationV243` | Capture pure et détachée des gardes, dangers secondaires et engagement des gestes de combat. |

Les deux composants React reçoivent leurs données du composant de traversée.
Le panneau accepte un `onGuide` dont la cible contient `zoneId`, `x`, `y` et
`label`, avec `siteId` ou `objectiveId` selon le cas. Le guidage est proposé
dans la carte locale courante. L'étape de chasse utilise le `target` du contrat :
le bouton désigne la patrouille ou le dominant réellement exigé. Le motif du
runtime explique aussi une prise trop précoce et, si nécessaire, la nouvelle
sortie requise.

Le HUD reçoit directement le résultat de `huntContentInteractionV243`.
`onExamineHeld(boolean)` transmet uniquement l'état de la commande native.
Il n'existe aucun chronomètre d'examen dans React. Le bouton conserve le
pointeur, gère les touches Espace et Entrée et relâche la commande sur
relâchement, annulation, perte de capture, perte de focus, onglet masqué,
désactivation et démontage. Le propriétaire de la simulation conserve les
entrées E du clavier, la pause et la suppression de ses autres sources.

L'examen est affiché comme 1,5 seconde à 60 étapes par seconde, soit les
90 étapes du runtime. La recette vérifie sa progression dans la simulation ;
ce nombre n'établit pas une garantie de durée murale sur un navigateur ralenti.

## Assemblages et ressources

Chaque site possède trois ou quatre pièces : détails du terrain régional V231,
borne cérémonielle V231, relais régional V232, stèle mémorielle et brasier V241.
Toutes leurs sources sont déjà présentes dans le lot élite chargé par
`eliteAssetSourcesV242`. Aucun nouveau téléchargement, chargeur, PNG, WebP,
recoloriage ou génération d'image n'est ajouté.

`huntDiscoveryAssemblyV243` retourne les placements en coordonnées de la zone.
Les pièces sont ancrées au sol avec un pivot explicite, puis triées avec le
chasseur et les autres objets. Leur implantation laisse libre le cercle
d'examen. Ces petits assemblages décoratifs ne créent aucun obstacle ou accès
supplémentaire : les collisions et conditions d'approche appartiennent au
runtime de la zone.

Les quatre rôles graphiques sont une piste, un relevé, un mécanisme et une cache.
Les indices utilisent un cercle et un signe intérieur, distincts des losanges
des ennemis. Une bordure discontinue signale une étape verrouillée ; la couleur
et le libellé distinguent un fragment relevé pendant la sortie d'un fragment
déjà consigné. L'atlas et sa sélection utilisent exactement `site.x` et
`site.y`. Un clic sur ce marqueur ne dépend pas du centre d'un sprite.

Les fragments restent cachés dans le carnet avant leur acquisition. Les noms,
descriptions et textes révélés proviennent du catalogue régional du projet.
Les assemblages et ces textes sont des adaptations originales de son contenu ;
ils n'apportent pas de certification canonique ou de validation artistique
humaine nouvelle.

## Signes de combat

Le renderer réutilise `regionalGuardShapeV243` et la propriété `shape` de chaque
danger secondaire. Ces formes sont les mêmes que celles utilisées pour les
tests de dégâts. Les parois et la ligne de vue restent contrôlées par la
simulation. L'anneau est peint avec la règle `evenodd`, qui garde son centre
vide dans le remplissage et dans les hachures.

| Mécanique | Indication visible |
| --- | --- |
| Garde frontale des Ruines et de la Réserve | Secteur plein à bord nervuré, suivant l'orientation réelle, avec le libellé « Garde frontale ». Il disparaît durant la récupération. |
| Charges prolongées | Capsule jusqu'à la destination réellement praticable du runtime ; anticipation calculée à partir de `windupTotal`. |
| Récupération régionale | Cercle vert d'ouverture et nombre de secondes restant dans la fenêtre réelle. |
| Seconde onde ou second impact | Avertissement indépendant, hachures et compteur avant le danger actif. |
| Braise, racines, vasque, vapeur ou éclats persistants | Forme complète visible pendant toute la durée active, avec son nom et son temps restant. |
| Engagement commun des lames et du plasma | Le HUD rend indisponible le geste encore engagé et affiche son attente ; il ne propose pas une action que le runtime refuse. |

Une zone dangereuse reste visible après la mort de sa source. Elle n'est jamais
effacée entre deux dommages périodiques et n'utilise pas de clignotement pour
figurer ces intervalles. Les avertissements, contours et états demeurent
visibles en mouvement réduit. Le HUD présente le contre tactique fourni par
le profil régional et le danger secondaire proche du chasseur.

Le contenu supplémentaire du journal combat et ses nouvelles indications
n'apparaissent que pour un état régional V243. Le HUD V242 conserve ses textes
et actions historiques lorsqu'il ne reçoit aucun champ régional.

## Métadonnées de recette

Après dessin de la file de profondeur, le canevas expose :

- `huntDiscoveryVisibleV243` : sites présents dans la vue ;
- `huntDiscoveryPartsV243` : pièces natives effectivement dessinées ;
- `huntDiscoveryExaminingV243` : examens affichés ;
- `huntRegionalGuardsV243` et `huntRegionalHazardsV243` : formes défensives et
  dangers secondaires affichés.

Les renderers des grottes et de la surface suppriment les métadonnées des
découvertes élites. Les compteurs de tactiques sont supprimés pour une scène
sans combat régional. Ces valeurs sont des mesures de présentation ; elles ne
deviennent pas des données de sauvegarde ou des preuves de récompense.

## Vérification

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-hunt-presentation-v243.test.mjs tests/homeworld-hunt-presentation-v242.test.mjs
```

**18 tests réussis**, aucun échec : neuf essais nouveaux et les neuf essais de
présentation V242. Ils couvrent les ressources de chacun des trente sites,
l'approche libre, les pivots, la profondeur, les coordonnées de carte, le
guidage vers la bonne rencontre, l'absence de fragment révélé prématurément,
les refus et la progression d'examen, les zones secondaires après mort de la
source, la garde orientée, l'anticipation réelle et les changements de contexte.

Les commandes Canvas de quarante cas de combat V242 — quatre rôles dans les
dix régions — conservent le digest SHA-256 suivant, relevé avec le renderer du
commit `a0e77c02ed21a599507cff53513590557b055197` :

```text
92a065d09c3276c08159f88a914fb1248ac4e249d4829bb4510040ff89cd2820
```

ESLint est passé sans erreur ni avertissement sur les sept modules TS/TSX de
présentation modifiés et le nouveau fichier d'essais. Le contrôle TypeScript
strict ciblé sur ces sept modules, avec les dépendances réelles du projet,
produit zéro diagnostic.

Ces contrôles mesurent les commandes Canvas et le HTML SSR. Ils ne constituent
pas une capture de pixels finaux, une mesure de performance ou une validation
de tous les parcours interactifs. La recette navigateur et le règlement en
campagne restent dans le lot d'intégration principal V243.
