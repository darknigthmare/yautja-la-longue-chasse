# V276 — parcours complet du HuntCanvas monté

**PASS : 6 contrôles sur 6 dans attempt04.** Briefing, soins, pause, rites, premier hissage et réaccrochage ont été exécutés avec le véritable composant monté, ses commandes clavier/pointeur et sa boucle requestAnimationFrame. Les preuves V275 restent intégralement conservées avec leur statut historique partiel.

## Quatre points d’entrée visuels

| Capture | Preuve apportée |
| --- | --- |
| [Pause du médicomp](attempt04/01-medicomp-paused.png) | Menu natif et préparation avec charge intacte. Le rapport compare aussi l’état et l’empreinte des pixels figés. |
| [Application du médicomp](attempt04/02-medicomp-application-canvas.png) | Pixels du Canvas natif pendant le traitement, avec l’état relevé dans la même tâche navigateur. |
| [Rites achevés](attempt04/04-rites-completed.png) | Analyse, dépeçage et prélèvement du crâne effectués par les boutons natifs. |
| [Carcasse réaccrochée](attempt04/06-corpse-reattached.png) | Confirmation native du réaccrochage et actions déjà accomplies, avec un seul reçu de hissage conservé. |

Ces images prouvent le parcours et son état. **Le tronc et le chasseur masquent une grande partie de la carcasse dans cette scène d’admission : aucune validation artistique de sa lisibilité n’est revendiquée.** Les douze captures originales restent disponibles et référencées par SHA-256 dans [le rapport complet](attempt04/report.json). Les captures de page peuvent montrer une image plus tardive que les pixels Canvas relevés en même temps que leur état.

## Résultat détaillé

1. Les ressources natives se chargent ; les touches de déplacement ne font pas avancer le jeu sous le briefing ; le bouton « Commencer la chasse » admet la partie.
2. H engage la préparation du médicomp. Escape ouvre la pause. Horloge, état du joueur, préparation et pixels Canvas restent identiques ; les deux charges sont intactes.
3. Le bouton « Reprendre » poursuit le soin. Une dose est consommée, la santé passe de **56/160 à 129,6/160**, et un seul cri synthétisé natif est accepté. Le signal AudioContext retenu est non nul : **RMS 0,0022443295160371776**.
4. Un second soin est interrompu par la flèche droite, puis repris explicitement avec H. La santé atteint **160/160**, les deux doses totales sont consommées, les entrées clavier sont relâchées et deux cris ont été acceptés au total.
5. Les boutons natifs exécutent **analyze → flay → harvest-skull**. Une seule carcasse, un seul spécimen et un seul reçu par action sont conservés.
6. Les boutons **carry → hang** attachent la carcasse au support. Le support est retiré par le setup documenté ; la boucle native détache et fait tomber le corps jusqu’au sol. Le même support est restauré, puis **carry → hang** le raccrochent. Premier hissage à **23,20 s natives**, réaccrochage à **27,85 s** : toujours **une carcasse, un spécimen et un reçu hang**. La liste des reçus ne change pas.

**152 ressources natives servies ; aucun fichier demandé manquant ; aucune erreur JavaScript ni HTTP ; aucun crash pendant attempt04.** Navigateur : Chromium 158.0.8127.0. Les avertissements internes Chromium restent dans le journal ; ils ne sont pas assimilés à des erreurs JavaScript de l’application.

## Méthode et configuration

La fixture prépare une insertion Jungle Vey sur sol dégagé, sans opposant actif, avec 35 % de santé et deux charges. Après les soins, elle admet une seule proie humaine vivante et la vainc via la fonction de dégâts native. Elle fournit ensuite un arbre structurel de contrôle, le retire et le restaure à l’identique. Ces quatre préparations sont décrites dans `setup` ; aucun reçu, soin, temps écoulé ou progrès de rite n’est injecté.

Le bundle ajoute un point d’observation avant `const fixedStep = 1 / 60` et expose seulement `makeEnemy` et `damageEnemy` pour cette admission. Le parcours n’appelle directement ni `stepGame` ni `updateHuntRites` et n’accélère pas les horloges. Les attentes d’état sont bornées à 45 secondes et la passe à six minutes.

Le rendu de production n’a reçu **aucun cache expérimental ni changement de getContext** dans la passe réussie. Le lancement Chromium ajoute seulement :

```text
--disable-accelerated-2d-canvas
```

Ce commutateur figure dans [les sources officielles Chromium](https://chromium.googlesource.com/chromium/src/+/lkgr/content/public/common/content_switches.cc). Il configure le navigateur de recette ; il ne constitue pas un correctif du jeu. **Le succès avec ce flag ne prouve pas qu’il explique ou corrige la cause des crashs V275.**

La feuille `app/globals.css` et les modules CSS natifs sont inclus. Le seul import Tailwind de compilation, absent du cache de dépendances, est omis et déclaré dans le rapport. Les images servies proviennent des vrais fichiers suivis ; aucune image de remplacement n’est générée.

Le cri utilise le synthétiseur de production et un vrai AudioContext. Le mode headless mute par défaut la sortie haut-parleur : reçu et RMS prouvent le signal synthétisé, sans revendication d’écoute physique ou de voix de film.

Commande de la passe complète :

```bash
DEBUG=pw:browser HUNT_MOUNTED_QA_SCOPE=full HUNT_MOUNTED_QA_SOFTWARE_CANVAS=1 HUNT_MOUNTED_QA_PROFILE=1 node scripts/qa-hunt-feedback-mounted-v276.mjs
```

## Diagnostic ciblé avant le parcours

| Essai | Hypothèse examinée | Observation |
| --- | --- | --- |
| attempt01 | Pause et lectures de pixels avec surveillance des processus et événements CDP | Deux contrôles réussis, dont dix secondes en pause et deux getImageData ; aucun crash reproduit. |
| attempt02 | Profilage du coût des images répétées | Deux contrôles réussis ; une part importante du coût est attribuée à Canvas.restore sous drawWrappedLayerV145. |
| attempt03 | Cache borné des masques d’armure, injecté uniquement dans le bundle de diagnostic | Pixels du Canvas monté gelé identiques, puis huit comparaisons du compositeur modulaire, deux directions et quatre visions : zéro pixel différent. |
| attempt04 | Configuration Canvas CPU du navigateur et parcours natif complet | Six contrôles réussis, cache expérimental désactivé. |

Le prototype de cache utilise douze rasters, soit 4,5 Mio RGBA, dans un budget de 8 Mio. Il réduit le temps du compositeur isolé dans cet essai, mais **aucune amélioration du coût global de la scène montée n’a été démontrée**. Il n’est donc pas intégré à la production. L’anatomie classique a été échantillonnée ; aucune certification de toutes les anatomies n’est revendiquée.

La cadence observée et le plafond natif de 50 ms de progression par frame expliquent que les délais muraux de recette puissent être plus longs que le temps de jeu. Ce sont des observations de cet environnement headless, **pas des mesures de FPS du jeu en production**. La cause des crashs antérieurs reste indéterminée ; les courts diagnostics V276 ont également réussi sans le flag CPU.

Les RSS concernent les **processus Chromium visibles dans l’espace de ce lancement et le pilote**. Le lien de parenté PPid n’a pas été conservé ; ces mesures ne sont pas présentées comme la mémoire exclusive de cette page. Voir les résumés et séries compressées par essai.

## Traçabilité

Les cinq sources de production suivies correspondent exactement, en SHA-256, à leur version sur disque au gel : `HuntCanvas.tsx`, `huntBloodV270.ts`, `huntFieldFeedbackV112.ts`, `medicompPresentationV270.ts` et `ritesOfHuntV77.ts`. [summary.json](summary.json) conserve la comparaison, les reçus de hissage avant/après, le signal vocal et les limites.

Les profils CPU sont conservés sans perte en `.cpuprofile.gz`, avec le hash compressé et celui du flux original. Les séries de ressources sont également compressées sans perte ; les tableaux lisibles restent dans `resource-summary.json`. Aucun bundle compilé temporaire n’est publié.

Le lint du script et de la fixture est passé. Les fichiers sont gelés ; aucune nouvelle passe navigateur n’est prévue. Cette recette valide un parcours contrôlé, pas une campagne complète, un appareil physique, un build ou un déploiement.
