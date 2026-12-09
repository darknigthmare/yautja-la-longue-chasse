# The Isles — première trace optique V272

## Portée et résultat

Une seule tentative instrumentée a été exécutée sur la base
`e3222da6b7f63512127d00689eb9d182ec2a5b4d`, avant les correctifs V272 suivants.
Le statut est **DIAGNOSTIC_COMPLETE** : les observations ont été recueillies,
ce qui ne vaut pas PASS du parcours de 21 contrôles ni résolution rétrospective
de l'échec V271.

Les deux scènes complètes utilisent la fixture, les ressources natives, Chromium
158, la résolution **1100 × 800**, le facteur de pixels **1** et le rayon de
streaming de production. Aucune commande ratée n'est rejouée. Les limites produit,
paquets, horloges et états applicatifs ne sont pas modifiés par l'observateur.

Le second flash manuel a été observé localement **et** à distance sous un
camouflage complet. La voix publique unique a aussi été reçue et jouée par
l'autre scène. Cette tentative ne reproduit donc pas les deux échecs précédents.

## Chaîne observée pour le second flash

Les temps `performance.now()` sont propres à chaque page. Le rapport conserve
aussi `performance.timeOrigin`, `Date.now()`, le temps de simulation et le temps
du monde ; il ne compare pas directement les origines monotones des deux pages.

| Étape réelle | Observation |
| --- | --- |
| Commande source | Un `keydown KeyL` sur le canvas, à **39 024,5 ms**, simulation **22,0667 s**. |
| Publication source | Pose **114**, temps source **39,0273 s**, `maskFlash.seq=2`, quantité de camouflage **1**. |
| Réception distante | À **37 989 ms** dans l'observateur ; la vue adopte l'ancre **37,6556 s**, avec âge **333,6 ms** et pose fraîche. |
| Adaptateur distant | À la mise à jour réelle **37 996,5 ms**, ancre de simulation **10,0257667 s**, simulation **10,3666667 s**. |
| Couche locale | Camouflage **1**, texture optique présente, intensité **0,768760**. |
| Couche distante | Camouflage **1**, texture optique présente, intensité **0,728082**. |

Le store a donc transmis ce second événement à l'adaptateur, puis au compositeur
optique. Les paquets ultérieurs portent encore la même séquence de flash ; ils
ne provoquent pas un nouveau départ de ce signal.

## Voix publique unique

Un seul `keydown Backslash` est envoyé au client source. Son véritable client
publie le début vocal de séquence **1**, puis un arrêt de séquence **2**. La voix
arrive chez l'observateur avec un âge source calculé de **124,4 ms** ; la pose y
est fraîche, âgée de **410,1 ms**, et le contrôleur est prêt. Les mises à jour
suivantes relèvent **un démarrage**, un canal actif et un reçu natif `roar` dont
l'âge progresse. Les compteurs de suppression, d'expiration et d'échec restent à
zéro. Cette observation ne contredit ni le refus historique à 259,4 ms, ni les
autres défauts reproduits séparément dans les bancs Node.

## Coût et limites de l'instrumentation

L'observateur recueille **159 mises à jour réelles** du client A et **81** du
client B, ainsi que **240** et **169** événements réseau filtrés. Le relais
conserve **469 messages**. Aucun tampon n'a débordé ; aucun élément n'a été
perdu. Les bornes sont explicites : 1 200 mises à jour et 4 096 événements réseau
par page, 4 096 messages pour le relais. Les observations ne créent pas de boucle
d'animation supplémentaire.

**Les captures PNG synchrones prises sur le pulse ont un coût substantiel :
2 457,8 ms côté source et 2 661,5 ms côté observateur.** La télémétrie positive
est relevée avant chaque encodage, mais ces encodages perturbent les mises à jour
suivantes et retardent notamment le `keyup` de la seconde commande. Les durées
postérieures ne sont donc pas des mesures de fonctionnement sans instrumentation.
Les futurs runners séparent l'observation du pulse de l'encodage d'une image.

Le rapport ne relève aucune erreur JavaScript, avertissement, erreur propre à
l'observateur ou crash. Les **702 empreintes de sources** ont été vérifiées à la
clôture et immédiatement après, sans différence. Les deux sorties de scène
libèrent leurs compteurs applicatifs de ressources, portées, canaux et slots ;
les deux sauvegardes restent identiques. Ces compteurs ne mesurent pas la mémoire
GPU et ce diagnostic ne certifie pas la fidélité artistique.

## Preuves historiques gelées

Répertoire : `production/continuity-20261208-v272/optics-diagnostic/`.

- `verification.json` : traces complètes, horloges, paquets et empreintes.
- `run.log` : parcours effectivement exécuté.
- `08-source-cloaked-optics.png` et `09-observer-cloaked-optics.png` : images
  capturées après le relevé de l'intensité positive, avec leur coût enregistré.
- `scripts/qa-isles-optics-trace-v272.mjs` et
  `scripts/qa-isles-optics-observer-v272.mjs` : recette et instrumentation de
  cette première tentative, conservées sans leur attribuer les correctifs futurs.

Les références gamedev externes épinglées `custom-engines` et `game-feel` étaient
inaccessibles lors de cette reprise. Le guide local, la mémoire V271 et la
documentation Next installée ont été lus ; aucune validation externe manquante
n'est revendiquée.
