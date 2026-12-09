# Preuves de la chasse V276

Base publiée : `0dbc7535cd4a27638b43feaf4cd1d031911ecc72` (V275).
Le [rapport fonctionnel](../../docs/hunt-feedback-v276.md) décrit les deux
corrections de production : poser les pieds au début ou à la reprise d’un
soin accepté, et conserver l’histoire d’une ancienne attache après la
disparition du support.

## Résultats finaux

| Contrôle | Résultat et preuve |
| --- | --- |
| Tests ciblés | **81/81**, 11 fichiers ; aucun échec, abandon ou test ignoré. `checks/node-results.json` et `checks/node-tests.txt`. |
| TypeScript strict ciblé | **2 fichiers modifiés**, 862 sources résolues ; aucun diagnostic, cible omise ou changement pendant le contrôle. `checks/typescript-details.json`. |
| ESLint | **6 fichiers**, aucune erreur ni avertissement. `checks/eslint-results.json`. |
| Composant HuntCanvas monté | **6/6 contrôles**, 152 ressources réelles ; aucun fichier manquant, erreur de page, erreur HTTP ou crash. `mounted/attempt04/report.json`. |
| Cohérence des sources et captures | Les rapports sont comparés aux fichiers livrés dans `verification.json`. Les essais exploratoires restent distingués de la preuve finale. |

La suite de 81 tests inclut les six nouveaux cas V276 et les régressions
pertinentes des rites, du registre de carcasses, des prises, du médicomp et
des retours sonores. La liste exacte, la commande et les empreintes sont
dans `checks/node-test-command.json`.

## Parcours monté réellement terminé

La recette utilise le composant `HuntCanvas`, ses gestionnaires clavier et
boutons, sa boucle `requestAnimationFrame` et les ressources du dépôt. La
scène initiale est aménagée : sol dégagé, chasseur blessé et deux charges.
Le driver ne commande pas directement `stepGame` ou la progression des rites.

Le parcours vérifie successivement :

1. Chargement puis admission par le briefing natif.
2. Préparation avec `H`, puis pause avec `Escape` : temps, état et pixels figés,
   charge conservée.
3. Reprise, signal vocal synthétisé mesuré, une dose consommée et soin terminé.
4. Second soin interrompu par déplacement puis repris explicitement, avec
   les doses et les cris attendus.
5. Analyse, dépeçage et prélèvement du crâne par les boutons des rites,
   avec des inscriptions uniques.
6. Portage et suspension, retrait du support, chute puis rétablissement du
   support et nouveau hissage. Un seul corps, un seul spécimen et un seul
   reçu de suspension sont conservés.

La disparition et la restauration du support sont des événements de scène
injectés et journalisés. Les réactions du corps et les gestes qui suivent
utilisent le moteur normal. Les captures `*-canvas.png` conservent les pixels
et l’état dans une même tâche navigateur ; les vues de page peuvent afficher
une image plus tardive. À la fin du raccrochage, le chasseur et le tronc
masquent une partie du corps : cette capture atteste le parcours et son état,
pas une validation artistique de sa lisibilité.

Le parcours réussi utilise Chromium 158 avec
`--disable-accelerated-2d-canvas`, un
[commutateur Chromium documenté](https://chromium.googlesource.com/chromium/src/+/lkgr/content/public/common/content_switches.cc).
Il ne modifie ni la demande de contexte Canvas du jeu, ni sa vitesse de
simulation. L’expérience de cache est désactivée. La cause des crashs V275
reste indéterminée ; la réussite dans cette configuration ne la démontre pas.
Le bootstrap de la recette conserve les styles du jeu en omettant seulement
l’import de compilation Tailwind absent du cache de dépendances.

## Reproduction

Les commandes des 81 tests et du lint sont enregistrées dans leurs rapports.
Les autres commandes finales sont :

```bash
YAUTJA_FEEDBACK_BASE_REF=0dbc7535cd4a27638b43feaf4cd1d031911ecc72 \
YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v276/checks \
node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs

CHROMIUM_PATH=/tmp/chromium \
HUNT_MOUNTED_QA_SCOPE=full \
HUNT_MOUNTED_QA_SOFTWARE_CANVAS=1 \
HUNT_MOUNTED_QA_PROFILE=1 \
node scripts/qa-hunt-feedback-mounted-v276.mjs
```

Le chemin de Chromium dépend de l’environnement. Les versions des dépendances
restent celles du verrouillage de la branche. Le script crée un nouveau
dossier d’essai, sans remplacer les précédents.

## Diagnostic conservé et limites

Les essais de diagnostic et les profils CPU sont conservés dans `mounted/`.
L’expérience de cache a conservé les pixels comparés et accéléré un
compositeur isolé, sans gain démontré dans l’écran complet. Aucun cache de
rendu n’a donc été ajouté à la production. Le relevé mémoire concerne les
processus Chromium observables ; il ne constitue pas une mesure exclusive
de la mémoire de cette page.

Le guide de performance épinglé par `docs/GAMEDEV_AGENT_GUIDE.md` est resté
inaccessible au lecteur web. La méthode de pré-rendu explorée est également
décrite par [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas).
Les décisions de cette passe reposent sur les mesures et la comparaison
des images de ce dépôt, sans déduire une amélioration globale des FPS.

La preuve vocale porte sur un signal AudioContext synthétisé, pas sur une
écoute physique de la sortie du navigateur headless ni une voix de film.
Ces contrôles ciblés ne sont ni un build complet, ni une campagne entière,
ni un benchmark matériel, ni une certification artistique 1:1.

`checks/v275-publication.json` rapproche le commit local V275 préparé du
commit effectivement publié : leur arbre Git est strictement identique.
Les fichiers et rapports historiques V275 sont conservés sans modification.
