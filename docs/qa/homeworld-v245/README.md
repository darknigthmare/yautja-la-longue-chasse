# Recette V245 — histoires de chasse, dialogues et prises natives

[Livraison](../../homeworld-quests-v245.md) · [Catalogue intégral](../../campagne/quetes-regionales-v245/README.md) · [Empreintes et synthèse](verification-summary.json)

## Résultat et portée

Recette locale du **5 décembre 2026**, depuis la base V244
`4cf6730892774c20d75b8b4a4e376c7f7a7f8141`. Les dix fichiers de données ont été
gelés avant le passage final. Ils contiennent **200 quêtes, 160 chasses,
40 respirations, 1 405 actes et 988 répliques**. Les **406 parcours de décision**
garantissent au total au moins **359 affrontements et 555 prises** lorsqu'on
retient la branche la moins combative de chaque aventure. Les 39 chasses les
plus fournies imposent trois affrontements ; une branche atteint sept prises.

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Moteur V245 sur les dix JSON finaux | 13 tests réussis, aucun échec | [TAP](quest-runtime-v245.tap), [exécution et empreintes](runtime-audit-result.json) |
| V244 et présentation V245 | 23 tests réussis : 18 historiques V244 et 5 de présentation V245 | [TAP](quests-regression-result.tap) |
| Régressions V236–V243 | 69 tests réussis, aucun échec | [TAP](historical-regression-result.tap) |
| Catalogue et bibles synchronisées | 200 fiches, 406 chemins ; documents conformes aux JSON | [Catalogue](catalogue-result.json) |
| Chromium 153.0.8010.0 | 7 scénarios réussis ; aucune exception ni ressource manquante | [Navigateur](browser-result.json) |
| TypeScript strict ciblé | 21 entrées vérifiées ; 795 fichiers résolus ; aucun diagnostic sur les cibles | [Typage](typecheck-result.json) |
| ESLint comparé à la V244 | 29 fichiers ; 16 erreurs historiques ; aucun nouveau diagnostic ni avertissement | [Lint](lint-result.json) |
| Sources des PNJ adultes | 85 contacts, 63 PNG existants ; octets et dimensions conformes | [Sources graphiques](contact-assets-result.json) |

Les **105 tests Node sont distincts**. Les sept scénarios Chromium sont comptés
séparément. Le typage ciblé ne constitue pas un `tsc` global : les fichiers
résolus servent aux dépendances, seuls les 21 corps de fichiers désignés sont
analysés. Aucun build de production n'est déclaré exécuté. Le lint conserve
les seize diagnostics antérieurs et ne change pas sa configuration pour les
masquer.

Après l'exécution, une unique ligne vide finale a été retirée du fichier de
test V245 pour satisfaire le contrôle de whitespace Git. Les octets exécutables
sont identiques ; aucun fichier de moteur ou de catalogue n'a changé. Le rapport
d'exécution garde les empreintes réellement testées et enregistre séparément
cette normalisation. Le lint a ensuite été relancé sur le fichier final.

## Parcours natif et sauvegardes

**« Le traîneau disputé »** a été parcourue intégralement par les commandes du
moteur : routes de surface, galerie haute, chambre profonde, retour en galerie
et hall du clan. Les huit actes comprennent **trois prises natives**, le choix
`s4:b` et la conversation finale. Aucun déplacement direct du chasseur ni
certification artificielle de victoire ne remplace les commandes pendant ce
parcours. Les accès de campagne nécessaires au test sont préparés.

Le trajet termine en **35 187 pas**, soit **586,45 secondes simulées**, après
73 920,26 unités parcourues, avec une santé de **76**. Il s'agit du temps de
simulation d'un pilote automatique ; il ne mesure ni la lecture, ni
l'hésitation, ni l'exploration d'un joueur humain. Il ne valide pas les budgets
de durée des fiches.

Le même flux de commandes restitue exactement l'état final. Des reprises
intermédiaires couvrent un dialogue partiel et un groupe dont une proie est
déjà vaincue. La consignation sûre conserve aussi les aventures inachevées.
Mort, secours, double consignation, ancien reçu de combat et victoire d'une
autre quête ne peuvent pas fabriquer la progression ou payer une seconde
récompense.

Les sorties V244 suspendues gardent leur version et leurs règles. Les histoires
déjà reconnues restent dans un registre historique, sans recevoir de nouvelles
décisions fictives. Les progrès partiels V244 ne sont pas traduits en actes
V245 : après le règlement de l'ancienne sortie, une histoire réécrite non
reconnue recommence à sa nouvelle amorce.

Les contrôles exhaustifs du catalogue portent sur les branches, les sites
accessibles, l'espacement des créatures, les contacts de hall, les dialogues,
les préalables et les séries sans cycle. Certains tests préparent l'état
antérieur pour isoler une branche ; ils ne sont pas deux cents aventures
jouées intégralement.

## Navigateur et inspection visuelle

La fixture importe les vrais composants du Garage, du monde, du carnet, les
renderers et la sauvegarde. Elle réserve `/qa-v245/` et un préfixe de stockage
propre à la recette. Les scènes de terrain placent le chasseur à l'acte testé
et préparent les actes antérieurs. Les adversaires sans rapport avec le
contrôle sont neutralisés sans reçu ; les proies de quête restent natives.
Le scénario du Garage part d'une nouvelle sortie, enregistre les commandes,
recharge la page et reprend le checkpoint effectivement écrit.

Les sept scénarios vérifient :

1. Une amorce inconnue, un maintien E interrompu, puis la réaction personnelle
   et un carnet qui ne révèle pas les actes futurs.
2. Un contact adulte visible, une réplique par pression, aucun saut lors du
   maintien E ou de la répétition d'Entrée, puis la dernière phrase conservée.
3. Les deux choix, au clavier et au pointeur, l'objectif modifié et la
   conséquence mémorisée.
4. Une décision à portée qui garde son HUD et ses touches 1/2 malgré une autre
   chasse active plus loin dans la même zone.
5. Un groupe de deux proies vaincues par X/C ; E ne valide pas le combat.
6. La conversation, les choix, les sous-titres finaux, la santé et le carnet
   lisibles sans débordement à **390 × 844**.
7. Un départ V245 natif du Garage puis une reprise après rechargement, depuis
   une position arrêtée, à moins de **0,01 unité** du point sauvegardé.

Le format de bureau est **1 440 × 1 000**. Les captures du dialogue de bureau,
du dialogue étroit et du combat de groupe ont aussi été inspectées visuellement.
Le panneau étroit laisse les personnages principaux et les jauges visibles.
Ce contrôle émule une taille d'écran dans Chromium ; il ne constitue pas un
essai sur téléphone physique.

| Vue | Capture |
| --- | --- |
| Première découverte | [Amorce](quest-discovery.jpg) |
| Réaction du chasseur | [Commentaire personnel](quest-personal-reaction.jpg) |
| Conversation dans le hall | [Dialogue de bureau](quest-dialogue-desktop.jpg) |
| Dernière réplique conservée | [Fin de l'échange](quest-final-reply.jpg) |
| Groupe natif et compteur | [Affrontement](quest-group-encounter.jpg) |
| Combat réellement remporté | [Résolution](quest-combat-resolution.jpg) |
| Décision et historique | [Branche](quest-branch.jpg) |
| Conversation sur écran étroit | [Dialogue mobile](quest-dialogue-mobile.jpg) |
| Dernière réplique sur écran étroit | [Sous-titre mobile](quest-final-reply-mobile.jpg) |
| Choix sur écran étroit | [Décision mobile](quest-choice-mobile.jpg) |
| Carnet | [Bureau](quest-journal-desktop.jpg), [mobile](quest-journal-mobile.jpg) |
| Garage après reprise | [Reprise](quest-garage-resume.jpg) |

Les 85 contacts utilisent 63 sources adultes existantes, attribuées de manière
stable selon l'identité et le rôle. L'audit vérifie SHA-256, identité de blob Git,
dimensions PNG et métadonnées de pose fixe. Aucun sprite d'apprenti n'est
affecté à ces contacts. Cette conformité des fichiers ne certifie pas une
nouvelle animation ni une fidélité artistique à toute la franchise.

## Reproduire les contrôles

Depuis la racine du dépôt, après `npm ci --ignore-scripts --no-audit --no-fund` :

```bash
node scripts/build-homeworld-quest-bible-v245.mjs --check
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/homeworld-quests-v245.test.mjs
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/homeworld-quest-presentation-v245.test.mjs tests/homeworld-quests-v244.test.mjs tests/homeworld-quest-presentation-v244.test.mjs
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/homeworld-checkpoint-v236.test.mjs tests/homeworld-instances-v241.test.mjs tests/homeworld-hunts-v242.test.mjs tests/homeworld-hunt-campaign-v242.test.mjs tests/homeworld-hunt-discovery-v243.test.mjs tests/homeworld-hunt-content-campaign-v243.test.mjs
node --max-old-space-size=6144 scripts/check-homeworld-quests-v245-types.mjs
node scripts/check-homeworld-quests-v245-lint.mjs
node scripts/check-homeworld-quest-contact-assets-v245.mjs
node scripts/qa-homeworld-quests-v245.mjs /tmp/homeworld-qa-v245
QUEST_QA_CHROMIUM=/chemin/vers/chromium QUEST_QA_SERVE=/tmp/homeworld-qa-v245 node scripts/verify-homeworld-quests-v245-browser.mjs http://127.0.0.1/qa-v245/ /tmp/homeworld-browser-v245
```

Les versions locales sont Node 24.22.3, TypeScript 5.9.3 et Playwright 1.63.
Il faut disposer des décors, personnages et créatures existants référencés
par le jeu, ainsi que du visuel du hoverbike. `QUEST_QA_SERVE` démarre le serveur
statique et Chromium dans le même processus de recette. Aucun de ces fichiers
graphiques existants n'est modifié par cette version.

La CI `.github/workflows/homeworld-quests-v245.yml` utilise Node 22. Elle vérifie
le catalogue, les tests V245 et leur présentation, le typage ciblé et le
bundling de la fixture ; elle archive le TAP et le commit exact de la branche.
Le passage Chromium local et les régressions supplémentaires ne sont pas
attribués à ce workflow.

## Relecture narrative et limites

Chaque lot de cent quêtes a été relu, puis deux longues chasses par région
ont fait l'objet d'un contrôle indépendant du moteur au récit. Les corrections
évitent les proies décrites avant leur apparition, les récupérations sur des
cadavres déjà retirés, les victoires annoncées avant le combat et les portes
ou largeurs de passage que la géométrie ne garantit pas. Les prises décrites
appartiennent à toute la chasse, qui peut se répartir sur plusieurs sorties.

Les 200 histoires restent des créations du projet. Les usages sont attribués
aux clans et aux personnages concernés ; cette recette ne les transforme pas
en canon universel. Les PNJ ont des poses fixes et des sous-titres écrits.
Les objets et gestes narratifs ne disposent pas tous d'une nouvelle
matérialisation graphique ou physique. Le rythme humain, la répétition des
approches et les durées des 200 aventures restent à apprécier en essais de jeu.
