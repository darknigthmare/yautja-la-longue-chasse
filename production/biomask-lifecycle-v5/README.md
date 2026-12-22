# Biomask V5 — dossier de vérification

Cette livraison prolonge le cycle V1–V4 avec les contacts matériels du masque
au sol dans les Îles, les explosions et frappes raccordées dans HuntCanvas,
et les fissures limitées à l'alpha de l'image réelle. La spécification de jeu
est dans [biomask-lifecycle-v5.md](../../docs/gameplay/biomask-lifecycle-v5.md).

## Reprise du 11 décembre 2026 — contrôle avant publication

La reprise exécute **211/211 tests du périmètre V5 et de ses régressions**, plus
**20/20 contrats indépendants du modèle d'arme**. Les quatre attentes d'identité
décrites dans le bilan initial ci-dessous ont été corrigées dans le test de
parité, avec vérification explicite du repli sur les wristblades, de l'endurance,
de l'absence de consommation d'énergie/munitions de support et de la conservation
du chargement. Aucun code produit n'a été changé pour faire passer ces tests.

Les 16 cas du contact V4 actuel ont tous été exécutés ; l'ancien journal n'en
comptait que 13. Le total de reprise est donc 211, sans additionner les relances.
Les 20 contrats d'arme sont indiqués séparément. Les preuves navigateur et les
diagnostics ciblés préparés ont conservé exactement leurs sources : sept cartes
d'empreintes relues, zéro divergence.

- [Bilan de reprise et commandes exécutées](resume-20261211/README.md).
- [Réexécution V5 et contact/rendu](resume-20261211/v5-behavior.json).
- [Correction des attentes de support et 125 régressions](resume-20261211-regressions/verification.json).
- [Relecture des sources des preuves existantes](resume-20261211/existing-evidence-readback.json).

## Résultats du contrôle initial conservés

| Contrôle | Résultat et preuve |
| --- | --- |
| Nouveaux tests de comportement V5 | **59/59** : 19 attaques Hunt + 23 Îles + 17 surfaces de dégâts. |
| Régressions ciblées | **145/149** : 13 contacts Hunt V4 + 11 présentation + 121/125 Îles. Quatre échecs d'identité d'arme préexistaient, détaillés ci-dessous. |
| Chromium, compositeur natif | **20/20** : diagnostic alpha/crop/cache, 18 couples masque/gabarit et traitement spectral. [Rapport](damage-surface/report.json). |
| Chromium, chasse Free réelle | **8/8** : dépôt, rotations caméra, vrai tir, son natif, pause, casse, récupération, absence de collider fantôme et sauvegarde/reprise. [Rapport](isles-ground-final/verification.json). |
| TypeScript strict ciblé | **18 fichiers**, zéro diagnostic : [Hunt et surface](typecheck/hunt-and-surface.json), [Îles](typecheck/isles.json). Vrais imports, 1 123 et 1 758 sources résolues ; aucun changement pendant les contrôles. |
| ESLint standard ciblé | **23 fichiers**, zéro diagnostic : [9 fichiers surface/recettes](lint/surface-and-runners-process.json) et [14 fichiers Îles](isles-engine/verification.json). |
| Intégration de contenu avec main | Simulation Git sans conflit sur les SHA indiqués dans [merge-tree.json](integration/merge-tree.json). Cette simulation ne constitue pas une fusion de PR. |
| Build distant antérieur | V4 `37ffd256…` observée **READY** sur Vercel. [Relevé exact](integration/previous-vercel-ready.json). Ce relevé ne certifie pas le futur commit V5. |

Les suites Node représentent **208 cas distincts : 204 réussites et quatre
échecs préexistants**. Les nouveaux cas représentent les 59 réussites V5,
déjà incluses dans ce total. Les réexécutions ne sont pas additionnées.

## Les quatre attentes d'arsenal déjà en échec

Le tableau de parité général attend que `wrist-gauntlet`, `wrist-shield`,
`articulated-arm` et `recon-drone` conservent leur identifiant lorsqu'ils
déclenchent une frappe. Leur chemin de mêlée utilise déjà le repli
`wristblades`, avec 22 points de dégâts.

Les mêmes quatre assertions ont été vérifiées sur le module équipement
exact du commit V4, chargé depuis Git :
[preuve du comportement antérieur](isles-engine/head-baseline.log).
Le [journal de régressions](isles-engine/regressions.log) reste en échec et
n'est pas présenté comme une suite entièrement verte. Cette tranche ne
change ni ce comportement ni ces assertions.

## Contrats exécutés

### HuntCanvas

Les tests exécutent les fonctions réelles du moteur : émission des projectiles,
splash, zones matérielles, mêlée active, télégraphes, purge terminale, pause et
transfert de récupération. Ils protègent les priorités corps/couverts et les
budgets réels de cibles. Le nuage neurospore affecte le corps sans user la coque.

[Rapport et empreintes](ground-attacks/verification.json),
[commandes et journaux](ground-attacks/README.md).

### Îles

La suite Node couvre les producteurs Free, Reverse et People, les projectiles
et arcs de l'arsenal, le volume stable mesuré, l'identité de session, les
priorités et les sons d'impact. La recette Chromium monte le composant natif
`IslesModeV1` avec ses vraies commandes, son vrai stockage et son vrai rendu.

Pour rendre le scénario déterministe, elle place un PNJ déjà défini par le
jeu et diffère la population ambiante ainsi que son appel radio par des
cooldowns finis. Elle choisit sa graine de dispersion et sa cadence de tir.
Elle n'injecte ni collision, ni dégât, ni son. Le rayon du producteur rencontre
la coque mesurée ; après le ramassage, ce même rayon rencontre le corps.
Les démarrages Web Audio sont observés en déléguant aux méthodes natives.

[Moteur et limites](isles-engine/verification.json),
[navigateur final](isles-ground-final/verification.json).

### Images et fissures

Jungle, Feral et Wolf sont rendus sur les six gabarits natifs sans armure
ni arme. Les 18 copies au sol intactes/cassées conservent exactement le
support alpha : **zéro pixel ajouté hors de la silhouette** dans les cas
mesurés. Les copies ne changent pas le corps, les optiques ou leur intensité.

Le petit diagnostic de silhouette et de trou est explicitement une entrée
de test synthétique. Les personnages et masques du jeu utilisent 102 fichiers
natifs lus depuis leurs blobs Git vérifiés. Aucune image de remplacement
n'est servie. [Planche des gabarits](damage-surface/native-bare-mask-sheet.png).

## Historique conservé

- Les deux premiers essais Hunt restent dans `ground-attacks/` : erreur de
  source d'image placée dans un helper homonyme, puis attente de fixture
  incorrecte sur le budget réel de deux cibles d'une attaque aérienne.
- Le premier contrôle TypeScript signale uniquement le type trop large
  `string` dans le nouveau fixture visuel. Il a été restreint aux trois
  masques testés ; le passage final est à zéro diagnostic.
- Le premier lint de surface signale un alias de `this` dans un faux Canvas
  de test. La closure a été corrigée sans désactiver la règle.
- Le premier lint groupé des Îles a atteint le plafond V8 de 768 Mio :
  résultat non concluant, conservé dans `isles-engine/lint-oom.log`. Le passage
  ciblé final sur 14 fichiers a terminé à 1 500 Mio.
- La première recette Free a laissé un renfort radio tirer sur la coque
  avant le tir déterministe : 12 points par le renfort, puis 14 par le PNJ
  contrôlé. Les reçus réels expliquent cet échec de recette, conservé dans
  [isles-ground/verification.json](isles-ground/verification.json). Le parcours
  final diffère ces renforts et vérifie qu'il conserve exactement un tireur.

## Reproduction

Les commandes Node exactes et leurs options se trouvent dans chaque rapport.
Les deux recettes navigateur demandent le Chromium réel indiqué par
`CHROMIUM_PATH` (par défaut `/tmp/chromium`) et les dépendances exactes du
lockfile du projet.

```bash
node --max-old-space-size=1200 scripts/qa-biomask-damage-surface-v5.mjs
ISLES_BIOMASK_GROUND_V5_OUTPUT=production/biomask-lifecycle-v5/isles-ground-final node --max-old-space-size=1200 scripts/qa-isles-biomask-ground-v5.mjs
```

## Limites de conclusion

Les tests de contact et les contrôles de pixels ne sont pas une approbation
artistique image et son 1:1. Les sons restent les synthèses originales du jeu.
Les contacts restent un rectangle orienté en 2D et une boîte mesurée dans
les Îles, sans trous balistiques, impulsion ou roulis ajouté.

Les coups sans volume matériel déjà émis, les attaques de compagnons dans
leurs résolveurs distincts et les capsules uniquement sonores restent hors
de ce raccord. Le réseau transmet les événements sonores admis sans déléguer
à un pair la modification de l'inventaire d'un autre.

Les diagnostics TypeScript portent sur les fichiers nommés, avec leurs vrais
imports ; ils ne sont pas une certification globale de toutes les dépendances.
Le lint final ne couvre pas entièrement les gros hôtes HuntCanvas et IslesMode.
Un build Next complet V5 doit être lu dans les contrôles du commit publié.
