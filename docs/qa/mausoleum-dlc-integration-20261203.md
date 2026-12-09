# Mausolée — raccordement des campagnes, 3 décembre 2026

Base : `843c3e21a7a7f4f7e23facdeff85818a2e623f84`.
Sources : PR243 `97a8b0df6765f66cebbe4e373e31d9c77b1baaef` et PR244 `046b49129b560ee80f338a2bd0260ffa62345ad6`.

## Résultat intégré dans cette branche

- Badlands : lecteur public existant de PR243, octets d’origine conservés, deux campagnes et slots séparés par chasseur.
- PREY 1719 : ressources et générateur de PR244, activation uniquement après le descripteur local V0.6 et seulement en développement, localhost ou protocole PC. Aucun accès de production Web aux sources ou à la copie locale générée.
- Catalogue commun : aucune campagne Killer of Killers n’est déclarée installée faute de lecteur public dans PR245 ; les ZIP de Predator2 dans PR242 ne deviennent pas un jeu par leur seule présence.
- Retour durable au bon chasseur, à la bonne galerie/alcôve et à la même position. Écriture refusée ou levée d’exception : aucun lecteur démarré.
- Fenêtre native modale pour confiner les commandes et conserver la même iframe lors d’une suspension de l’hôte. PREY reçoit son signal de pause ; Badlands conserve sa pause interne et demande sa reprise explicite.
- Le protocole PC autorise uniquement les deux documents nommés. Les quatre scripts inline du HTML Badlands restent inchangés et sont autorisés par quatre hashes SHA256 exacts, sans permission globale de script inline. Toutes les autres pages gardent le CSP initial.
- Les trois scripts npm locaux reprennent la préparation PREY. Aucun changement de dépendance ni du chemin `build:production`. Le source-stamp PC inclut aussi `attach-props.mjs`, absent du stamp dans PR244.

## Contrats de vérification

État à la création : **IMPLEMENTED_PENDING_EXECUTION**. La présente note ne transforme aucune preuve historique en nouveau PASS.

```sh
node dlc/prey-2022/tools/prepare-runtime.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/mausoleum.test.mjs tests/prey-mausoleum.test.mjs tests/mausoleum-dlc-packaging-20261203.test.mjs
node --test dlc/prey-2022/tools/test-sprites.mjs dlc/prey-2022/tools/test-props.mjs dlc/predator-badlands/runtime/tests/roles.test.mjs
CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/qa-mausoleum-dlc-20261203.mjs
npm run build:desktop
npm run qa:desktop
```

La recette navigateur construit le vrai composant Mausolée dans son harnais existant, utilise les vrais piédestaux et les vrais documents iframe ; seuls les prérequis Ancient et l’aperçu sont synthétiques. Elle joue au clavier, contrôle refus de sauvegarde, pause de l’hôte, reprise, retour, rechargement, slot par chasseur et modal mobile. Elle épingle les fichiers PREY réellement générés et le HTML Badlands. Les effets de campagne ne sont jamais accordés par la consultation du catalogue.

Sortie : `outputs/qa-mausoleum-dlc-20261203/report.json` et captures, ou `MAUSOLEUM_DLC_QA_OUTPUT`. L’exécutable navigateur est fourni via `CHROMIUM_EXECUTABLE`. Après préparation, tout le dossier ignoré `public/game/dlc/prey-1719` doit être conservé pour le parcours et ses empreintes, sans l’ajouter à Git ou à un déploiement Web.

Le harnais n’atteste pas l’entrée complète depuis GameClient/Next. Les tests de protocole et de renderer ne constituent pas une validation Windows physique. Les campagnes complètes, le jeu distant et la fidélité artistique plan par plan restent distincts des vérifications techniques.

## Mode Next local

Le mode serveur de `/visual-qa-v90` est conservé derrière les gardes déjà présentes. Démarrer le serveur Next compilé avec `YAUTJA_LOCAL_VISUAL_QA_V90=1` et `YAUTJA_LOCAL_MAUSOLEUM_DLC_QA_20261203=1`, puis passer `MAUSOLEUM_DLC_QA_URL=http://127.0.0.1:4174/visual-qa-v90` à la recette. Aucune query, sauvegarde ou commande navigateur ne peut ouvrir cette route en production. Sans flags, et toujours sur Vercel, le résultat reste404. La recette compare les scripts servis aux fichiers Next compilés et le BUILD_ID avant/après ; elle contrôle les headers du shell observé. Les paramètres de headers source Next/proxy/vercel ne sont pas modifiés.
