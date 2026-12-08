# Médicomp — présentation articulée V270

## Comportement

Le soin conserve ses deux phases persistées : **préparation de 0,65 s**, puis
**application de 1,25 s**. La logique de chasse reste propriétaire de la charge,
des points de vie, de l'interruption et de la reprise. La présentation n'en
modifie aucun. Les six sous-phases visuelles sont calculées depuis le temps
restant sauvegardé : ouverture du coffret, retrait de la pince, positionnement,
fermeture de la blessure, reprise du souffle et rangement.

Le module `app/game/systems/medicompPresentationV270.ts` utilise les articulations
et les pivots du personnage modulaire équipé. Il abaisse le bassin, conserve
les deux appuis par cinématique inverse, puis place la main tenant la pince
contre la cuisse avant. Les segments ne changent pas de longueur. La réaction
douloureuse contracte le buste et relève la tête ; les mandibules utilisent le
canal facial `pain` déjà présent, synchronisé au reçu audio de la scène.

Pour une variante ayant ses propres points d'attache, le solveur recale d'abord
le squelette puis calcule les gestes à partir de ses longueurs réelles. Un simple
recalage après le calcul natif éloignait la pince de la cuisse. Le rendu réutilise
le même squelette sans appliquer une seconde fois ce recalage.

Les objets tenus (arme, bouclier et trophée) sont rangés pendant le geste afin
de libérer les deux mains. Ils réapparaissent dès que le soin est interrompu ou
terminé, sans changer l'équipement sélectionné ni perdre un trophée gagné. Les
compagnons ne récupèrent pas la pose médicale du joueur lorsque leur état de
rendu est construit depuis son personnage.

Le coffret, le couvercle, le tiroir coulissant, les mâchoires de la pince et le
verrou sont dessinés séparément. La pince suit la vraie ancre de la main. Le
résidu fluorescent vert suit la même cuisse et peut être désactivé avec
`blood: false`. Il s'agit d'une illustration vectorielle originale adaptée à
l'échelle du jeu, **pas d'un sprite extrait du film ou validé artistiquement en
1:1**. Le modèle d'équipement conserve cette limite.

## Son et interruption

`medicompPainCueCrossedV270(treatment, nextRemainingSeconds)` détecte le passage
à 0,26 s de l'application. L'appelant déclenche alors le son `yautja-pain`, son
expression faciale et le signal de perception associé. Il doit appeler cette
fonction **avant** de modifier le temps restant. Le test de franchissement
empêche une répétition à la reprise d'un soin ayant déjà franchi ce moment ;
aucun nouveau booléen ne fragilise les anciens checkpoints.

La pause fige le temps de simulation. Une interruption retire immédiatement
la pose de soin et rend le personnage aux autres actions ; l'application déjà
payée conserve le temps restant et ne consomme pas une nouvelle dose à la
reprise. Le paramètre `reducedMotion` de l'échantillonnage supprime le tremblement
secondaire en conservant les gestes nécessaires à la lecture de l'action.

## Références et limites

- [Captures demandées, page 35](https://movie-screencaps.com/predator-1987/page/35)
  et [page 36](https://movie-screencaps.com/predator-1987/page/36) : inaccessibles
  à la consultation du 8 décembre 2026 ; aucun découpage plan par plan certifié.
- [Notice Heritage Auctions de l'accessoire original](https://entertainment.ha.com/itm/movie-tv-memorabilia/original-predator-surgical-tool-from-predator/a/997077-955.s) :
  source de la pince à mâchoires mobiles et du tiroir coulissant, employée sur
  la jambe. Cette notice ne certifie pas la géométrie des dessins du jeu.
- [Notes officielles IllFonic, mise à jour 2.0](https://forum.predator.illfonic.com/t/patch-2-0-part-i/13475) :
  distinction d'un cri associé au soin. Le canal réutilisé dans notre projet
  ne prétend pas contenir un enregistrement du film.

Les durées, courbes, intensités et choix de cadrage sont une adaptation au
soin existant du jeu. Les tests ne constituent pas une certification de
fidélité cinématographique.

## Vérification ciblée de la première livraison

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-medicomp-runtime.test.mjs tests/hunt-rituals-feedback-v270.test.mjs tests/medicomp-presentation-v270.test.mjs
node scripts/qa-hunt-feedback-v270.mjs
```

Huit tests comportementaux couvrent les six sous-phases, la continuité entre
préparation et application, la restauration exacte, les entrées invalides,
l'événement unique de douleur, les appuis et longueurs des membres dans les
deux orientations à trois échelles, la portée de la pince et les transformations
Canvas équilibrées. Le raccord de chasse est vérifié séparément par les tests
du runtime médicomp et l'inspection navigateur du lot. Les trois fichiers de
tests totalisent 23 scénarios réussis : ils vérifient notamment les 76 anatomies
enregistrées dans les deux orientations, le signal sonore unique à la tête
(portée 420, intensité 0,68), les checkpoints de part et d'autre du cri et le
rangement temporaire des objets tenus.

Les captures `production/hunt-feedback-v270/qa/medicomp-native-sequence.png`
et `medicomp-reduced.png` proviennent de la simulation et du rendu de chasse
réels, dans une scène contrôlée. Les fonctions privées et la banque d'assets
sont exposées uniquement dans le bundle de test esbuild ; le jeu ne reçoit
aucun endpoint de débogage. Le rapport enregistre les empreintes des sources
et des assets effectivement chargés. La vérification du cri concerne l'événement
audio et l'expression faciale ; ces captures ne sont pas une écoute comparée
avec la bande sonore du film.

## Suite V271 — remise de la pince dans le coffret

L'audit du rangement a confirmé un défaut de synchronisation : le tiroir était
déjà fermé à 1,80 s, alors que la pince restait visible dans la main en cours
de retour à la posture de repos. À l'échelle 1 du rig, la main se trouvait à
environ 90 unités du coffret natif ; une variante atteignait 137 unités alors
que l'outil était encore visible. Le contact avec la cuisse pendant le soin
restait correct : le défaut concernait le retour de l'outil.

Les sous-phases visuelles sont désormais ordonnées ainsi, dans les mêmes
1,90 secondes de traitement :

| Temps depuis le début | Geste |
| --- | --- |
| 1,49–1,62 s | Retour de la pince vers le tiroir encore ouvert. |
| 1,62–1,67 s | Pince remise dans le coffret ; son opacité diminue dans le tiroir. Les mains restent en prise. |
| 1,67–1,80 s | Fermeture du tiroir, outil rangé. |
| 1,67–1,90 s | Libération des mains et redressement. |
| 1,75–1,90 s | Fermeture du couvercle et rangement du coffret. |

`toolVisibility` appartient uniquement à l'échantillon de présentation calculé
depuis l'horloge existante. Il n'ajoute ni champ de sauvegarde ni minuteur de
gameplay. Les durées payées, la charge, le soin, le marqueur du cri, la pause,
l'interruption et la reprise conservent leurs propriétaires existants.

Les trois suites citées ci-dessus passent maintenant **26 scénarios sur 26**.
Les trois ajouts vérifient l'opacité réellement donnée au dessin de la pince,
sa remise dans le tiroir avant fermeture ou libération des bras, la continuité
des articulations aux cinq limites de phase et le contact avec le coffret sur
les **76 anatomies dans les deux orientations** via le solveur natif de chasse.
La tolérance de prise reste inférieure à une unité du rig à l'échelle 1 ; aucun
membre ni outil n'est allongé.

Les captures de la livraison V270 restent historiques. Le résultat de ces tests
ne constitue pas à lui seul une nouvelle revue visuelle. Les références
`custom-engines.md` et `game-feel/SKILL.md` épinglées par le guide du projet
étaient toujours inaccessibles lors de cette suite ; la correction repose sur
les sources et les gestes exécutés du projet.
