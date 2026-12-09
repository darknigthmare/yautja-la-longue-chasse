# V277 — parcours du véritable HuntCanvas

**Attempt02 est la passe finale : 9/9 contrôles, 152 ressources natives, 16 captures, aucune erreur JavaScript de page/HTTP, aucun asset manquant et aucun crash observé.** Voir le [rapport complet](attempt02/report.json).

Le driver utilise les boutons de l’interface, le clavier et le `requestAnimationFrame` du composant de production. Il n’appelle ni `stepGame` ni `updateHuntRites` pour avancer le parcours. La fixture expose des observations et prépare explicitement le terrain, la santé initiale et une proie vaincue par `damageEnemy`.

## Neuf contrôles

1. Chargement des assets et admission par le véritable bouton de briefing ; les touches précédentes ne font pas avancer la chasse.
2. Préparation du médicomp puis pause : joueur, traitement et pixels Canvas figés, dose intacte.
3. Reprise, cri synthétisé de production avec signal non nul dans un `AudioContext`, consommation d’une dose et fin du soin.
4. Interruption de la seconde préparation par une vraie direction, puis reprise explicite : deux doses et deux cris au total, santé complète.
5. Un jet déjà mobile est mis en pause, puis `prefers-reduced-motion` est activé dans le navigateur. La pause conserve ses données ; la reprise le calme à sa position courante et laisse expirer sa durée. Les préconditions imposent que le mode réduit soit initialement désactivé et qu’une particule ait une vitesse non nulle.
6. Boutons natifs d’analyse, dépeçage et prélèvement du crâne : un corps, un spécimen, un reçu par rite.
7. Prise puis demi-tour par les flèches : déplacement réel dans les deux sens et vitesse du corps bornée à 360 unités monde par seconde entre les observations de simulation. Une carcasse immobile ne peut pas satisfaire ce contrôle.
8. Hissage, suppression du support préparé, chute native, restauration du même support et réattache : un seul reçu de suspension historique.
9. Éloignement du joueur par une vraie direction : la carcasse et son câble gardent le même support et la même ancre.

## Images

Chaque image `*-canvas.png` et son état sont prélevés dans la même tâche navigateur. L’image de page correspondante peut représenter un instant d’animation légèrement ultérieur.

- [Préparation en pause](attempt02/01-medicomp-paused-canvas.png).
- [Application du médicomp](attempt02/02-medicomp-application-canvas.png).
- [Préparation interrompue](attempt02/03-medicomp-interrupted-canvas.png).
- [Rites achevés](attempt02/04-rites-completed-canvas.png).
- [Demi-tour en portage](attempt02/05-continuous-carry-turn-canvas.png).
- [Première suspension](attempt02/06-corpse-suspended-canvas.png).
- [Réattache](attempt02/07-corpse-reattached-canvas.png).
- [Chasseur écarté de la suspension](attempt02/08-corpse-clear-view-canvas.png).

## Essai intermédiaire

[Attempt01](attempt01/report.json) réussissait également neuf contrôles, mais a été assemblé avant le renforcement de la garde du portage vers la destination complète. Il ne constitue pas la preuve du code final. Sa version exacte de [HuntCanvas](attempt01/HuntCanvas.tsx.txt) et son [driver](attempt01/qa-hunt-feedback-mounted-v277.mjs.txt) sont archivés et correspondent aux empreintes du rapport. Les préconditions du jet initialement mobile et les assertions de déplacement effectif ont été renforcées avant attempt02 à la suite d’une relecture indépendante.

Les résultats ne s’additionnent pas. Les rapports restent inchangés. La télémétrie de processus est archivée sans perte ; elle recense les processus Chromium visibles dans le même environnement et ne mesure pas exclusivement la mémoire de cette page.

## Commande et limites

```sh
HUNT_MOUNTED_QA_SCOPE=full HUNT_MOUNTED_QA_SOFTWARE_CANVAS=1 node scripts/qa-hunt-feedback-mounted-v277.mjs
```

Le navigateur utilise `--disable-accelerated-2d-canvas`, sans modifier le contexte Canvas du jeu. L’import de compilation Tailwind est omis dans ce bootstrap parce que la dépendance n’est pas disponible dans le cache ; les styles natifs importés sont conservés. Le parcours ne prouve ni une campagne complète, ni un build de production, ni les performances du jeu sur une machine de joueur. La voix du médicomp est celle du synthétiseur de production, sans certification d’écoute humaine ou d’identité avec un extrait du film.

La composition conserve les objets et marqueurs réels de la scène préparée. Le corps est davantage visible sous le crochet, mais la plaque d’unité peut encore chevaucher cette zone. Le [contrôle visuel séparé](../visibility/README.md) mesure les différences sans déplacer l’ancre physique.
