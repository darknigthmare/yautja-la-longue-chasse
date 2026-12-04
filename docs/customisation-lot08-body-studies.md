# Personnalisation — études de corps et main City, lot 08

## Résultat

Le tiroir **Corps** de l’établi affiche les PNG plein corps correspondant au
gabarit, à la corpulence et, lorsqu’il existe, au profil anatomique choisi.
Le joueur peut comparer plusieurs études d’un même couple. Seules les vues
réellement présentes sont proposées ; une vue de trois quarts garde ce nom.

La sélection anatomique conserve le chemin de sauvegarde existant. L’étude
inspectée reste un état local d’interface : elle ne remplace ni le chasseur
équipé, ni les pièces articulées, ni les animations, ni les collisions.
Une combinaison sans illustration affiche une indication simple, sans image
empruntée à un autre corps.

## Ressources présentes

Quatre PNG natifs sont exposés : **deux nouvelles images du lot 08** et
**deux études équipées déjà produites au lot 02**, reprises de la livraison
cumulative lot 07 sans modifier leurs octets.

| Étude | Couple de travail | Vue | Nature | Production |
| --- | --- | --- | --- | --- |
| City Hunter | classic-balanced | Trois quarts | Étude équipée | Archive lot 02 |
| Berserker démasqué | super-balanced | Face | Étude équipée | Archive lot 02 |
| Greyback / Elder | elder-balanced | Face | Étude équipée | Nouvelle reprise lot 08 |
| Super Predator, tenue anthracite | super-balanced | Face | Gabarit de travail habillé | Nouveau lot 08 |

Le gabarit d’entraînement Super porte une tenue originale et une pose créée.
Il est présenté pour la combinaison générique `super-balanced`. Le profil
nommé `super-berserker-screen` ne reçoit que l’étude équipée correspondante.
L’étude City n’est pas présentée à la place du Jungle Hunter ou d’Alpha.

Les quatre images conservent `generated-unvalidated` et
`not-certified-1-to-1`. Les photographies NECA guident l’apparence ; leur
résolution et la génération ne permettent pas de certifier la géométrie
canonique. Les réserves propres à chaque image sont visibles dans sa fiche.

## Couverture des 17 couples déclarés

| Couple | Étude équipée | Gabarit de travail | Autres vues |
| --- | --- | --- | --- |
| classic-lean | Absente | Absent | À produire |
| classic-balanced | City Hunter | Absent | À produire |
| classic-powerful | Absente | Absent | À produire |
| elder-lean | Absente | Absent | À produire |
| elder-balanced | Greyback | Absent | À produire |
| elder-powerful | Absente | Absent | À produire |
| super-balanced | Berserker | Tenue d’entraînement | À produire |
| super-powerful | Absente | Absent | À produire |
| super-colossal | Absente | Absent | À produire |
| feral-lean | Absente | Absent | À produire |
| feral-balanced | Absente | Absent | À produire |
| feral-powerful | Absente | Absent | À produire |
| huntress-lean | Absente | Absent | À produire |
| huntress-balanced | Absente | Absent | À produire |
| huntress-powerful | Absente | Absent | À produire |
| young-lean | Absente | Absent | À produire |
| young-balanced | Absente | Absent | À produire |

La présence d’une étude équipée ne termine pas le gabarit neutre, les calques
du corps ou les animations. Trois couples disposent ici d’au moins une étude ;
un seul possède un gabarit de travail habillé, avec une seule vue.

## Main alternative City Hunter

La main ouverte corrigée est consultable dans la fiche existante
`v183-city-main-alternative-city-hunter-cinq-mains-alternatives`, via
`HunterOfficialPartArtPreviewV215`. Le PNG natif mesure 1199 × 1312 pixels.
Une pose parmi les cinq alternatives dispose de cette étude ; la correction
conserve un pouce et quatre doigts. La première tentative à six doigts reste
exclue des ressources du jeu.

La fiche affiche le composant sans équiper la main du chasseur. Son état
`rigReady: false` reste inchangé : côté anatomique, verso, échelle et attache
au poignet demandent encore une validation. Les données, le prompt et la revue
sont conservés dans `production/customisation-lot08/city-hand-open-r2-review.json`.

## Contrats de fichiers

- `app/game/data/producedBodyStudies.json` : catalogue des seuls PNG présents,
  dimensions natives, SHA-256, identité, rôle, angle et sources.
- `app/game/producedBodyStudies.ts` : validation, regroupement des vues,
  correspondance stricte morphologie/corpulence/profil.
- `app/game/ProducedBodyStudy.tsx` et sa feuille CSS : inspection et gestion
  des erreurs de chargement, avec reprise explicite.
- `app/game/HunterLookBasics.tsx` : raccord au tiroir existant.
- `public/assets/produced-bodies/` : PNG natifs non retouchés.

Pour ajouter une vue, conserver le `studyId` du corps seulement si identité,
corpulence, rôle, label et profils compatibles sont identiques. Une vue ne peut
apparaître deux fois dans une étude. Une nouvelle révision doit être retenue
explicitement, plutôt que déclarée comme un deuxième angle.

## Vérification

La suite ciblée contrôle la résolution exacte des couples, les profils nommés,
les vues réelles, les identités ambiguës, les PNG/dimensions/empreintes, le rendu
React statique et la conservation des choix anatomiques et de l’arsenal après
normalisation de sauvegarde.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/produced-body-studies.test.mjs tests/hunter-look-basics.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/produced-customisation-lot08.test.mjs tests/hunter-official-part-art-v215.test.mjs
node_modules/.bin/eslint app/game/ProducedBodyStudy.tsx app/game/producedBodyStudies.ts app/game/HunterLookBasics.tsx scripts/qa-produced-body-studies-browser.mjs
node scripts/qa-produced-body-studies-browser.mjs
```

Le harness navigateur utilise les vrais composants `HunterLookBasics` et
`ProducedBodyStudy`, dans une page isolée. Il parcourt les couples/vues présents,
un couple absent, un profil incompatible et une largeur mobile. Il n’atteste
pas le démarrage du jeu complet. `YAUTJA_QA_CHROMIUM_PATH` permet de désigner un
Chromium déjà installé.

**Limite de cette exécution :** le bundle navigateur compile, mais Chromium
n’est pas disponible dans cet environnement. Le lanceur système pointe vers
un binaire absent ; le téléchargement standard de Playwright reçoit HTTP 403.
Aucune interaction navigateur ni capture n’est donc déclarée réussie. Les
tests de logique et le rendu React statique ne remplacent pas cette validation.
