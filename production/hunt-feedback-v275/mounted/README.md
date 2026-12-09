# V275 — contrôle du HuntCanvas monté : validation partielle

**Statut : PARTIAL ; validation montée complète BLOCKED.** Aucun des sept essais n’est déclaré intégralement réussi. Script et fixture gelés après attempt07 ; aucune relance supplémentaire.

## Résultat acquis

L’essai historique **attempt03** a validé quatre parcours : admission par le briefing natif ; H puis pause avec état et empreinte Canvas figés ; reprise avec une dose et soin de 35 % à 81 % ; interruption par déplacement, puis reprise explicite jusqu’à 100 %, deux doses totales et deux cris synthétisés acceptés. Il a ensuite terminé par `Target crashed` pendant le premier contrôle de rite. L’interruption est donc une preuve historique partielle, pas une validation complète du montage actuel.

L’essai **attempt06** a confirmé les trois premiers parcours avec les feuilles CSS natives. Le cri possède un reçu `source: synth`, durée 0,75 s et un échantillon AudioContext réellement non nul, RMS **0,0011498544446151427**. Chromium headless mute sa sortie haut-parleur : il s’agit d’une preuve du signal synthétisé, sans prétention d’écoute réelle ni de voix de film.

Après le premier soin, cet essai a dépassé son délai de contrôle de 12 secondes en attendant la fin du cooldown : l’horloge native avait avancé de 2,40 à 4,15 s et le cooldown restant valait 0,25 s. **Il n’a pas crashé**, ne présentait ni erreur JavaScript, ni HTTP en erreur, ni fichier demandé manquant ; 151 ressources natives ont été servies. Cette limite du contrôle empêche de conclure les parcours suivants. La cadence observée est une contrainte de cette recette sur cet environnement ; elle ne constitue pas un benchmark du jeu.

Une dernière reprise ciblée, **attempt07**, a porté uniquement les attentes d’état à 45 secondes, sans modifier la simulation, les sources de production ni les flags Chromium, et avec un budget global de six minutes. Elle a validé l’admission puis s’est arrêtée sur `Page crashed` pendant le contrôle de pause. La cause de ce crash reste inconnue. Tous les essais sont terminés ; aucune nouvelle relance n’est prévue.

## Fidélité et limites

Le composant de production, ses gestionnaires clavier/pointeur et sa boucle requestAnimationFrame sont exécutés. L’instrumentation du bundle ajoute un point d’observation avant `const fixedStep = 1 / 60` et expose seulement `makeEnemy` / `damageEnemy` pour une admission contrôlée ultérieure. Le parcours ne pilote jamais `stepGame` ni `updateHuntRites` directement.

La fixture prépare une insertion Jungle Vey sur sol dégagé, sans adversaire actif, avec 35 % de santé et deux charges. Le scénario de rite écrit dans le script prévoit une seule proie humaine vaincue par les dégâts natifs et un arbre structurel ; il n’a pas été validé jusqu’à son terme. Les retraits/rétablissements de support sont des modifications de géométrie explicitement journalisées, pas des reçus ni une progression de rite forcés.

Les cinq sources de production modifiées pour V275 ont exactement le même SHA-256 dans attempt03, attempt06, attempt07 et le disque au moment du gel : HuntCanvas, huntBloodV270, huntFieldFeedbackV112, medicompPresentationV270 et ritesOfHuntV77. Le détail est dans `summary.json`.

Le Canvas observé reste à **1280 × 720** ; client et parent à **1238 × 696,375**, heap JavaScript échantillonné autour de 37 Mo. Aucune croissance de dimensions n’a été observée. La cause des crashs renderer précédents n’est pas établie. Les diagnostics Chromium complets sont conservés dans `diagnostic-retry06.log` et `diagnostic-retry07.log`.

La feuille `app/globals.css` et les modules CSS natifs sont inclus dans la dernière fixture. Seul l’import Tailwind de compilation, absent du cache de dépendances, est omis dans ce bundle de test. Aucune dépendance ni source de production n’a été modifiée pour ce contournement de bootstrap.

## Preuves conservées

- `attempt01` : icône mask-off suivie mais non matérialisée ; récupérée ensuite depuis le blob de HEAD.
- `attempt02` : capture d’élément attendant la stabilité ; icône médicomp non matérialisée, récupérée ensuite.
- `attempt03` : quatre parcours acquis, puis crash renderer pendant un rite ; trois captures.
- `attempt04` : bootstrap bloqué par l’import Tailwind indisponible.
- `attempt05` : admission acquise, puis crash renderer pendant la pause ; dimensions enregistrées.
- `attempt06` : trois parcours acquis, puis délai du contrôle au cooldown ; captures de page et pixels Canvas non retouchés, états synchronisés, hashes des sources et ressources, signal vocal non nul.
- `attempt07` : attentes d’état augmentées à 45 s, une admission acquise, puis crash pendant la pause ; tous les historiques restent conservés.

Les fichiers `*-canvas.png` d’attempt06 contiennent les pixels du vrai Canvas et l’état relevé dans la même tâche navigateur. Les captures de page associées peuvent montrer une image d’animation plus tardive. Les images de pause, de traitement et d’interruption ont été ouvertes pour inspection.

Les rites montés complets, le réaccrochage monté, une campagne, un build ou un déploiement ne sont pas validés par cette recette. Les contrôles natifs/unitaires distincts restent des preuves séparées.
