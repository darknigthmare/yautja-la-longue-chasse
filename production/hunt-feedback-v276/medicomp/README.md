# V276 — Arrêt de l’élan avant un soin accepté

## Défaut observé sur V275

Base : `34d2ba95c69ac680d1edefac4ed8ccd5594cb528`.

Une course réelle de 60 ticks à 60 Hz, après 30 ticks de stabilisation, puis
relâchement de la direction et appui sur le soin au tick suivant, laisse le
personnage glisser pendant la préparation. Le soin est accepté parce que
l’entrée de déplacement a été relâchée ; l’inertie horizontale ne l’est pas.
Le rig de soin plante ses pieds relativement au personnage, donc le déplacement
du personnage entraîne aussi les appuis dans le monde.

Le scénario utilise les vraies fonctions `makeGameState`, `stepGame` et
`solvePlayerRigFrame`, chargées depuis `HuntCanvas.tsx` avec esbuild. Mission
`jungle-vey`, équipement/apparence par défaut, santé à 35 %, un médicomp,
sol plat isolé sans ennemis, obstacles ni dangers. La vitesse n’est pas injectée :
elle est produite par l’entrée droite maintenue pendant la course.

| Moment mesuré avant correction | Position X | Vitesse X | Préparation restante |
| --- | ---: | ---: | ---: |
| Fin des 60 ticks de course | 388.5153891584497 | 173.99992460445213 | — |
| Relâchement + soin, après le même tick | 390.5324976161861 | 121.02650746418608 | 0.6333333333333333 s |
| 15 ticks supplémentaires sans entrée | 395.1210296371509 | 0.5222183290292628 | 0.38333333333333297 s |

Déplacement mesuré pendant ces 16 ticks de préparation :
**6.6056404787012 pixels monde**. Ces valeurs viennent de la sonde de diagnostic
initiale, exécutée avant le raccord. Le journal de régression conserve les
deux échecs au premier tick, pour un nouveau soin et une reprise payée :
[baseline-node.log](baseline-node.log).

## Correction et régression

Le raccord dans `playerHeal` annule uniquement la vitesse horizontale **après
l’acceptation effective** d’un soin ou de sa reprise. L’intégration du déplacement
du même tick intervient ensuite. Les retours de refus et l’appui qui interrompt
un soin actif précèdent ce raccord.

Commande réellement exécutée avant puis après correction, depuis la racine :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/medicomp-footing-v276.test.mjs
```

Résultats : **1/3 avant, 3/3 après**. Avant correction, les deux cas acceptés
échouent sur `390.5324976161861 expected 388.5153891584497`. Le cas de refus
passe déjà et continue de passer après correction.

Le [test ciblé](../../../tests/medicomp-footing-v276.test.mjs) couvre :

- Course puis direction relâchée : aucune translation dès le tick d’admission,
  puis position du personnage et des deux pieds inchangée sur 15 ticks.
- Interruption d’une application par course puis reprise : même stabilité,
  durée restante conservée, aucun second prélèvement, soin final de 46 %
  de la santé maximale et une occurrence de chaque son médicomp/douleur.
- Direction maintenue : soin refusé et déplacement poursuivi. Santé pleine,
  charge absente ou cooldown actif après relâchement : soin refusé sans
  annuler l’élan résiduel.

Contrôle statique exécuté :

```sh
./node_modules/.bin/eslint tests/medicomp-footing-v276.test.mjs
```

Résultat : code de sortie 0, aucune erreur ni avertissement.

## Portée

Cette preuve porte sur la simulation réelle et les matrices du rig dans une
fixture Node isolée. Elle n’est pas une capture du rendu monté dans le navigateur,
une mesure de performance, une validation artistique ou une attestation de
fidélité au film image par image. Aucun modèle, matériau, règle narrative,
minuteur de soin, charge ou coefficient de soin n’a été modifié dans ce raccord.
Les preuves de rendu V275 restent historiques ; le parcours monté V276 dispose
de ses propres rapports.
