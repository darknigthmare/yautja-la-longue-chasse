# Predator (1987) — vérification de la continuation du 5 décembre 2026

Le build final vérifié est **`0.4.0-candidate.4`**, distribué en dossier `relative-images` : **101 WebP**, **99 ressources actives** et **2 études réservées à la galerie**. Le lecteur HTML mesure **203 807 octets**. Les images runtime occupent **97 822 044 octets** ; le total HTML + images est de **98 025 851 octets**. Deux autres études PNG sont conservées hors manifeste dans `art-source/archived-studies/` et ne sont pas chargées par le jeu.

La vérification comprend **70 tests Node réussis**, une passe navigateur complète de **21 contrôles réussis**, puis **3 contrôles ciblés réussis sur le dernier delta visuel**. Les deux passes navigateur réussies ont produit respectivement **27** et **5 captures**. Ces nombres décrivent le périmètre ci-dessous ; ils ne signifient pas que chaque chapitre a été parcouru intégralement ou que la fidélité artistique est approuvée.

Le SHA-256 du HTML final est `58f2e42839293ae7a098eeb55ed1b9ea716d8558700dc8f545309bef695db09a`. Les reçus contiennent aussi les empreintes des sources et vérifient qu’elles ne changent pas pendant leur exécution.

## Passes conservées et versions réellement utilisées

| Preuve | Build observé | Résultat et portée |
|---|---|---|
| [Pass-01](browser-pass-01/browser-report.json) | candidate.3, 94 images, HTML 187 797 octets, `083693d73986…` | 16 contrôles réussis, 19 captures. L’inspection visuelle a ensuite relevé le HUD mobile masquant la scène et le palmier coupant la Jeep. Voir [la revue visuelle](browser-pass-01/visual-review.json). |
| [Pass-02](browser-pass-02/browser-report.json) | candidate.4, 101 images, HTML 203 412 octets, `6af57961f237…` | Échec conservé : les chargements `file://` et HTTP ont réussi, puis Chromium a fermé sa cible pendant le prologue orbital. Une capture a été produite. Aucune exception JavaScript ni erreur HTTP n’avait été enregistrée. |
| [Pass-03](browser-pass-03/browser-report.json) | candidate.4, 101 images, HTML 203 412 octets, `6af57961f237…` | 21 contrôles réussis et 27 captures, après réduction de la mémoire propre au harnais. Les deux erreurs HTTP sont les 404 injectées volontairement pour tester les replis. |
| [Vérification visuelle finale](browser-visual-final/browser-report.json) | candidate.4, 101 images, HTML 203 807 octets, `58f2e4283929…` | 3 contrôles ciblés réussis et 5 captures sur le dernier changement : traverse de canopée conditionnelle et cordes du filet prolongées hors cadre. Zéro erreur JavaScript ou HTTP. |
| [Tests Node finaux](node-tests.tap) | candidate.4 après le dernier delta | 70 réussis, 0 échec, 0 annulé, 0 ignoré. Les 69 tests précédant le dernier delta sont également [conservés](browser-pass-03/node-tests-before-visual-delta.tap). |

Les deux builds candidate.4 sont distingués par leurs empreintes, même s’ils portent le même numéro de version. Entre la passe complète et la vérification finale, seuls `src/art-runtime.mjs`, `src/browser-engine.js`, le HTML reconstruit et `ASSET_BUILD.json` diffèrent parmi les fichiers contrôlés. Le manifeste, les images, les données de campagne et le CSS mobile sont inchangés. Le dernier changement visuel a donc reçu un contrôle ciblé, sans réexécuter inutilement tous les parcours de la passe complète.

### Crash de la passe 02

Sa cause exacte n’est pas établie et l’échec reste conservé. Pour la passe 03, le contexte `file://` est fermé avant la navigation HTTP et le serveur réemploie les buffers déjà validés, supprimant une seconde copie des quelque 98 Mo de WebP. Aucun fichier du produit n’a été modifié pour cette relance. La vérification finale utilise une page, un contexte et des fichiers diffusés à la demande sans buffers conservés. La réussite de ces relances ne démontre pas une cause mémoire certaine ni un budget garanti sur tous les appareils.

## Portée vérifiée

[verify-browser.mjs](verify-browser.mjs) pilote le vrai lecteur avec clics et clavier, en lecture de `Predator1987ReadOnly.snapshot()`, sans injection d’état. Les 21 contrôles couvrent les chargements `file://` sans `fetch` et HTTP, l’orbite/arrivée, les deux vols et le rappel, le camp/bureau, les détails de guet, les soins, les trois états du filet, la cascade/boue, les deux fins de duel et l’extraction assise. Ils vérifient aussi les sauvegardes, menus/galerie à 320 et 390 px, isolation du propriétaire, pause/reprise et retour du lecteur iframe, ainsi que deux 404 intentionnelles. Les rectangles du HUD couvrent **0 % du canvas** dans les captures mobiles contrôlées.

Le contrôle final [verify-canopy-fix.mjs](verify-canopy-fix.mjs) ajoute trois cas ciblés. Les demandes réelles du renderer et l’inspection des vues [canopée](browser-visual-final/02-canopy-traversal-beam.png), [filet](browser-visual-final/03-occupied-net-without-beam.png) et [duel](browser-visual-final/05-ground-duel-without-beam.png) confirment la traverse conditionnelle et les cordes hors cadre. La [revue finale](browser-visual-final/visual-review.json) ne relève pas de défaut bloquant dans ce périmètre ; elle ne constitue pas une validation artistique humaine.

## Couverture et historique

Le [rapport de couverture final](../../v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261205.json) porte les mêmes hashes de source que la vérification finale. Il inspecte **30 chapitres, 98 étapes, 100 états avec variantes, 4 cinématiques, 5 déclencheurs, 15 échantillons temporels et 38 panoramas**. Les 99 images actives sont toutes sélectionnées en source : 93 par les chapitres, 7 par les cinématiques, avec le Huey commun. Aucun hash, dimension, manifeste, nouvel asset sans provenance ou ID demandé indisponible ne diverge.

Les 246 concepts restent classés avec prudence : **54 absents, 153 statiques/substituts partiels, 15 procéduraux partiels et 24 disponibles ailleurs**. Aucune animation dessinée ni fidélité 1:1 n’est comptée comme validée.

Les quatre audits historiques `FILM_SCENE_AUDIT_20261205.{md,json}` et `SCENE_COVERAGE_20261205.{md,json}` conservent leurs hashes d’origine ; les anciennes preuves hors de ce dossier ne sont pas réécrites. Les instantanés de couverture intermédiaires sont archivés dans `browser-pass-01/` et `browser-pass-03/`, avec les rapports d’échec et les captures de défauts. Les [tests de préparation en dossier](packaging-tests.txt) initiaux sont conservés ; leurs cinq cas sont aussi inclus dans le TAP final de 70 tests.

## Reproduction

Commandes depuis la racine du dépôt, après construction du DLC correspondant. Le chemin Chromium indiqué est celui utilisé dans cet environnement.

```bash
PREDATOR_CHROMIUM_PATH=/tmp/chromium node --test --test-reporter=tap --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
python dlc/predator-1987/tools/build-continuation-coverage.py
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261205/verify-browser.mjs dlc/predator-1987/qa/continuation-20261205/new-full-pass
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261205/verify-canopy-fix.mjs dlc/predator-1987/qa/continuation-20261205/new-targeted-pass
```

Utiliser un nouveau sous-dossier pour conserver les passes existantes. Environnement effectivement observé : Node **24.22.3**, `playwright-core` **1.62.1**, Chromium **153.0.8010.0**, `sharp` **0.35.5**. Les scripts de vérification exacts des passes réussies sont conservés sous `verification-script.source.txt` à côté de leurs rapports.

## Limites

- Aucun build complet ni parcours de l’application hôte en production : le lecteur Mausolée est vérifié dans un harnais iframe local utilisant la préparation réelle.
- Les parcours énumérés sont joués ; tous les chapitres et toutes les branches possibles ne le sont pas. Les autres raccords relèvent de l’inspection de source.
- Les PNG sont fixes. Cinématiques, déplacements, changement d’image, cordes et traverse ne produisent pas une animation dessinée ni une copie métrique du film. La cabine d’insertion reste sans escouade assise complète ; soins et traversée de l’eau gardent des poses simplifiées.
- La revue mobile emploie le clavier existant et ne certifie pas un contrôle tactile.
- Les parties hors champ sont reconstruites ; aucune validation artistique humaine ou fidélité pixel pour pixel n’est déclarée. Les lacunes détaillées restent dans les 26 séquences du rapport de couverture.
- Le crash isolé de la passe 02 reste inexpliqué. Aucun test prolongé de performance ni budget mémoire garanti pour tous les appareils n’est revendiqué.
