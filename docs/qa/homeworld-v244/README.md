# Recette V244 — histoires régionales et choix conservés

[Livraison](../../homeworld-quests-v244.md) · [Catalogue intégral](../../campagne/quetes-regionales-v244/README.md)

## Résultat et portée

Recette locale du **5 décembre 2026**, depuis la base V243
`8c17e18d6163161177bd68afeecbd65bb13ea7cb`. Les données finales contiennent
**200 quêtes, 1 140 actes, 200 décisions, 400 alternatives et 40 séries**.
Les empreintes des sources et des rapports figurent dans
[`verification-summary.json`](verification-summary.json).

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Moteur V244 | 13 tests réussis, aucun échec | [TAP V244](quest-runtime-v244.tap) |
| Catalogue final, points et branches | 3 contrôles réexécutés après les deux actes ajoutés ; tous réussis | [TAP final](quest-final-catalogue-points-branches.tap) |
| Régressions V236–V243 | 69 tests réussis, aucun échec | [TAP historique](quest-regression-v236-v243.tap) |
| Carnet, HUD et marqueurs | 5 tests réussis, aucun échec | [TAP présentation](presentation.tap) |
| Catalogue et bibles synchronisées | 200 fiches valides ; documents conformes aux JSON | [Catalogue](catalogue-check.json) |
| Chromium 153.0.8010.0 | 6 scénarios réussis ; aucune exception ni ressource manquante | [Navigateur](browser-result.json) |
| TypeScript strict ciblé | 20 entrées vérifiées ; 778 fichiers résolus ; aucun diagnostic sur les cibles | [Typage](typecheck-result.json) |
| ESLint comparé à la V243 | 27 fichiers ; 16 erreurs historiques ; aucun nouveau diagnostic ni avertissement | [Lint](lint-result.json) |

Les 87 tests moteur, régression et présentation sont distincts. Les trois
contrôles réexécutés ne sont pas ajoutés à ce total. Le passage complet V244
a commencé avant les deux derniers actes supplémentaires ; le passage ciblé
final vérifie les 200 définitions corrigées, leurs points et leurs branches.
Le parcours intégral et ses rejeux utilisent une quête restée inchangée. Les
[commandes et horodatages du moteur](runtime-verification.md) exposent cette
chronologie. Les scénarios navigateur sont comptés séparément. Le typage ciblé ne constitue pas un `tsc`
global du dépôt ; les 778 fichiers résolus ne sont pas 778 corps de fichiers
analysés. Le lint conserve et expose les seize erreurs antérieures, sans
modifier sa configuration pour les faire disparaître.

## Ce qui a été parcouru

Le trajet complet de **« Le traîneau revenu vide »** suit les routes natives,
l’entrée de grotte, la galerie haute, la chambre profonde, le retour en galerie
et le hall du clan. Les six actes sont accomplis par les commandes du moteur,
avec le choix `s3:b`, sans déplacement direct du joueur pendant le parcours.
Il termine en **29 206 pas**, soit **486,77 secondes simulées**, santé 100.
Les accès de campagne nécessaires à cette recette sont préparés.

Le flux enregistré restitue le même état, y compris un examen interrompu et
la décision. La consignation est vérifiée par le circuit de campagne réel,
avec export/import de sauvegarde et refus d'une deuxième récompense. Ce
parcours automatisé ne mesure pas le temps de lecture, d'hésitation ou
d'exploration d'un joueur ; il ne valide pas les budgets narratifs de durée.

Les contrôles de catalogue parcourent tous les actes et toutes les branches :
identifiants, préalables, absence de cycles, activités différentes, destinations
physiques et rencontres adaptées. Ils vérifient les trajets de surface depuis
la capitale et les points locaux depuis leur entrée, ainsi que les vingt
réceptions distinctes dans chaque hall. Les tests de branche préparent leur
état antérieur pour isoler la décision ; ils ne sont pas deux cents aventures
intégralement parcourues.

Les tests historiques couvrent la reprise, les instances V241, les contrats
V242 et les investigations V243, y compris leurs replays de référence. Les
nouvelles décisions restent absentes des sorties historiques qui ne les
avaient pas activées au départ.

## Navigateur et inspection visuelle

La fixture importe les **vrais composants** du Garage, du monde, du carnet,
les renderers et les systèmes de sauvegarde. Elle réserve le chemin
`/qa-v244/` et un préfixe de stockage de recette. Les scènes de terrain placent
explicitement le chasseur à l'acte demandé et préparent ses actes antérieurs ;
les patrouilles sans rapport avec ce contrôle sont neutralisées sans reçu.
Les rencontres propres aux quêtes restent natives. Le scénario du Garage
commence une nouvelle sortie, enregistre les commandes, recharge la page et
reprend le relevé réellement écrit.

Les six scénarios vérifient :

1. Une amorce inconnue, un maintien interrompu, puis la première révélation.
2. Le choix au bouton, l'objectif modifié et la conséquence conservée.
3. Le choix au clavier et le guidage vers le prochain escalier.
4. La remise physique au hall, encore en attente de consignation de la sortie.
5. Les deux choix accessibles et le carnet sans débordement à **390 × 844**.
6. Le nouveau départ V244 et sa reprise, depuis une position arrêtée, à moins
   de **0,01 unité** de la position sauvegardée.

Le format de bureau est **1 440 × 1 000**. Les captures de découverte, du carnet
de bureau et des choix sur écran étroit ont aussi été relues visuellement.
L'encart de choix mobile a été remonté pour laisser les jauges visibles. Cette
recette émule une taille d'écran dans Chromium ; elle ne prétend pas avoir
été exécutée sur un téléphone physique.

| Vue | Capture |
| --- | --- |
| Piste encore inconnue | [Découverte](quest-discovery.jpg) |
| Carnet après le premier acte | [Carnet de bureau](quest-journal-desktop.jpg) |
| Choix au repère de terrain | [Décision](quest-choice.jpg) |
| Branche et historique | [Conséquence](quest-branch.jpg) |
| Retour au hall | [Remise](quest-hall-return.jpg) |
| Choix sur écran étroit | [Choix mobile](quest-choice-mobile.jpg) |
| Carnet sur écran étroit | [Carnet mobile](quest-journal-mobile.jpg) |
| Garage après rechargement et reprise | [Reprise](quest-garage-resume.jpg) |

La première assertion de reprise comparait un HUD échantillonné toutes les
six frames à un checkpoint plus récent, alors que le chasseur avançait encore
par inertie. Une mesure a établi un écart de 10,758 unités **avant** la reprise.
La recette freine maintenant jusqu'à l'arrêt avant de comparer les positions ;
le seuil a été resserré à 0,01, sans modification de la physique du jeu. La
campagne de fixture renseigne aussi le rang acquis afin que son premier
export/import conserve le même départ.

## Reproduire les contrôles

Les commandes se lancent à la racine du dépôt, après
`npm ci --ignore-scripts --no-audit --no-fund`. Les versions locales sont
Node 24.22.3, TypeScript 5.9.3 et Playwright 1.63. La CI dédiée utilise Node 22.

```bash
node scripts/build-homeworld-quest-bible-v244.mjs --check
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-quests-v244.test.mjs
node --experimental-strip-types --test tests/homeworld-quest-presentation-v244.test.mjs
node --max-old-space-size=3072 scripts/check-homeworld-quests-v244-types.mjs
node scripts/check-homeworld-quests-v244-lint.mjs
node scripts/qa-homeworld-quests-v244.mjs /tmp/homeworld-qa-v244
QUEST_QA_CHROMIUM=/chemin/vers/chromium QUEST_QA_SERVE=/tmp/homeworld-qa-v244 node scripts/verify-homeworld-quests-v244-browser.mjs http://127.0.0.1/qa-v244/ /tmp/homeworld-browser-v244
```

`QUEST_QA_SERVE` lance le serveur statique dans le même processus que la
recette et sert les ressources existantes de `public/`. Cela évite de dépendre
d'un serveur démarré dans un autre espace réseau d'exécution. Il faut disposer
des décors, personnages et créatures déjà référencés par le jeu, ainsi que du
visuel de présentation du hoverbike du Garage. Aucun de ces fichiers d'art
n'a été modifié dans la V244.

Le workflow `.github/workflows/homeworld-quests-v244.yml` exécute le contrôle
de catalogue, les tests V244 et de présentation, le typage ciblé et la
compilation de la fixture. Il archive le TAP et le SHA exact de la branche.
La recette Chromium et les régressions locales supplémentaires sont décrites
séparément ; leur exécution n'est pas attribuée à ce workflow.

## Relecture narrative

Les deux lots de cent quêtes ont été relus par un autre auteur. Dix problèmes
de continuité ont été corrigés : révélation après une action qui ne l'avait
pas établie, objet supposé récupéré, ou combat supposé accompli. Les quêtes
`glass-desert-q04` et `storm-chain-q16` ont gagné un acte obligatoire commun.
Les formulations ont été limitées aux faits établis dans les deux branches.
Le catalogue et les bibles ont ensuite été régénérés depuis les JSON finaux.

Cette recette valide le périmètre décrit. L'appréciation humaine du rythme
des deux cents aventures et l'équilibrage des durées restent distincts des
tests de moteur et de présentation.
