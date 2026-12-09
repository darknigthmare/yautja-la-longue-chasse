# Bond Yautja — reprise du 8 décembre 2026

## Référence et portée

Le bond suit les intentions documentées de *Predator: Hunting Grounds* : préparer
un départ puissant, traverser rapidement l'espace au sol ou entre appuis et
retrouver une réception qui donne du poids au personnage. Il prolonge le
contrôleur de saut et les appuis de canopée du jeu ; il ne remplace ni le saut
ordinaire, ni l'impulsion aérienne acquise, ni les lianes pendulaires.

Sources primaires consultées :

- [IllFonic — patch 2.50](https://predator.illfonic.com/news/patch-notes-2-50/) :
  les auteurs expliquent leur révision de la gravité, de l'accélération et de
  l'impulsion verticale pour donner davantage de poids au Predator. Ces réglages
  influencent également le Leap ; ils ne publient pas ses paramètres physiques.
- [PlayStation / IllFonic — présentation du Predkour](https://blog.playstation.com/archive/2019/08/19/first-gameplay-footage-of-predator-hunting-grounds-unveiled/) :
  déplacement entre arbres, passage du sol à la canopée et retour au sol.
- [IllFonic — classes du Predator](https://predator.illfonic.com/the-predator/) :
  l'Éclaireur bénéficie d'une plus grande mobilité et d'endurance, tandis que le
  Berserker sacrifie une partie de son agilité.
- [IllFonic — patch 1.08](https://forum.predator.illfonic.com/t/patch-notes-1-08/8038) :
  le bond pendant la visée est interdit et une glissade après la réception a été
  corrigée. Ici, la visée annule la préparation et la réception arrête l'impulsion
  horizontale.

Les angles, durées et vitesses de cette implémentation sont des réglages originaux
pour le moteur 2D. Aucun mouvement PHG, sample ou sprite extrait n'est utilisé.
Une fidélité animée 1:1 image par image n'est pas attestée.

## Commandes et comportement

**B** prépare le bond ; maintenir augmente la charge jusqu'à 0,65 s. Relâcher
engage le bond. La touche se remappe dans les commandes existantes. Le bouton
**Bond** du HUD fournit le même maintien au tactile, à la souris ou avec
Entrée/Espace lorsqu'il a le focus.

La direction permet de choisir le côté de départ. Avec la souris sur la scène,
le point visé choisit un emplacement au sol ou le dessus d'une plateforme
réelle. La trajectoire et le marqueur de réception affichent le résultat du même
calcul de collision que le vol. Une croix et un libellé signalent un départ
obstrué, hors de portée ou trop proche ; la couleur n'est pas le seul signal.

- Coût unique au départ : **22 à 38 points d'endurance**, selon la charge.
- Aucun coût sur une annulation ou une réception inaccessible.
- Appui requis : sol, plateforme ou prise d'escalade. Le bond ne crée pas une
  seconde impulsion gratuite en plein vol.
- Les multiplicateurs de charge portée et de déplacement de l'armure restent
  appliqués ; la morphologie visuelle ne change pas la physique ni la hitbox.
- La visée, une action incompatible ou l'annulation du pointeur effacent la
  préparation. Une simple perte de capture tactile ne doit pas lancer un bond.
- La pause conserve un vol engagé à la même horloge. Une préparation est annulée
  et une commande maintenue à la reprise doit être relâchée.
- Le contrôleur est transitoire, dans une `WeakMap`. Les checkpoints ne
  sérialisent ni charge, ni trajectoire, ni événement de départ à rejouer.
  Un rechargement en plein bond conserve la position et la vitesse sauvegardées,
  puis reprend la physique aérienne ordinaire, sans réactiver le contrôleur de
  bond ni redépenser de l'endurance. Une pause sans rechargement conserve bien
  le vol engagé.
- Le bond laisse les dangers du monde actifs : une réception accessible au sens
  des collisions peut rester dangereuse à cause du feu ou de l'environnement.

Dans la chasse Hunt, le bond est disponible au clavier et au bouton tactile/
pointeur, y compris Entrée/Espace sur ce bouton. Il n'est pas proposé dans le
catalogue de remappage manette : ses douze commandes occupent déjà les boutons
0–11 et le pavé directionnel sert aux déplacements/appuis. Aucun accord de
touches ne détourne ces commandes. The Isles dispose de son propre raccord
manette, avec Haut du pavé pour le bond ; cette affectation n'est pas un ajout au
catalogue manette de Hunt.

## Raccords du moteur

| Module | Responsabilité |
| --- | --- |
| `app/game/systems/predatorLeap.ts` | Charge, lancement, endurance, récupération, interruption ; indépendant des axes et utilisable par The Isles. |
| `app/game/systems/predatorLeapHunt.ts` | Plan balistique 2D, collisions balayées existantes, état transitoire par session. |
| `app/game/hunterLeapPose.ts` | Rotations du rig existant ; pieds conservés par cinématique inverse pendant la préparation et la réception. |
| `app/game/predatorLeapCanvas.ts` | Trajectoire et réception dans les coordonnées du monde. |
| `app/game/HuntCanvas.tsx` | Entrées réelles, dépense, simulation, rendu, pause, HUD. |
| `app/game/systems/controlBindings.ts` | Actions optionnelles `hunt.leap` et `hunt.cycleVision`, migrations sans vol de touches existantes. |

Le vol et sa prévisualisation réutilisent `resolvePlatformMotion` par pas
inférieurs ou égaux à 1/120 s. Murs, plafonds, plateformes à sens unique,
limites du monde et verrou d'arène utilisent donc les géométries natives.
La réception met fin au déplacement balistique et arrête sa vitesse horizontale,
puis la récupération de 0,28 s rend la main au déplacement ordinaire.

Le rig articule séparément bras, jambes, buste et tête. Toutes les pièces,
accessoires, pigments et masques suivent leurs os déjà enregistrés. La préparation
et la réception résolvent les deux chaînes de jambes pour conserver leurs pieds
d'origine, sans allonger les segments ni déplacer la boîte de collision.

## Vérifications

Commande ciblée exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/predator-leap.test.mjs tests/hunt-predator-leap-runtime.test.mjs \
  tests/jump-assist.test.mjs tests/control-bindings.test.mjs
```

**49 tests passent.** Les 19 nouveaux contrôlent le cœur et les vrais appels
`updatePlayer`, `solvePlayerRigFrame`, `captureCheckpoint` et `restoreCheckpoint`.
Les cas couvrent les six morphologies, les deux directions, le coût unique, la
réception identique à la prévisualisation, l'absence de glissade, les obstacles,
une branche à sens unique, le poids porté, les refus d'endurance, l'annulation,
la pause, l'absence de rejeu et les migrations de touches.

La suite préexistante `tests/hunt-jump-assist-runtime.test.mjs` passe également
ses **15 tests** après raccordement des nouveaux appels de cycle de vie dans son
environnement VM. Elle exécute les vrais gestionnaires clavier/manette,
pause/focus/retry, les sauts tamponnés, le coyote time, l'impulsion aérienne,
les lianes et la reprise d'escalade. Les **6 tests** de
`tests/hunt-held-controls.test.mjs` vérifient également les sources de maintien
simultanées. Deux nouveaux cas distinguent une perte de capture tardive du
pointeur encore actif et la perte de focus clavier d'un maintien tactile.
Le périmètre mobilité total vérifié est donc de **70 tests**, dont **21 nouveaux** ;
l'arrêt effectif des sources audio est vérifié dans la suite vocale dédiée,
pas par ce témoin VM.

Le calcul de vol a été comparé aux pas 1/120, 1/60 et 1/20 s. Ce contrôle mesure la
cohérence de la simulation, pas une performance FPS de navigateur. Les nouveaux
modules et le modèle des commandes passent le contrôle TypeScript strict ciblé.

La revue navigateur autonome s'exécute avec `node scripts/qa-predator-leap.mjs`.
Elle rend cinq poses sur les six morphologies et dans les deux sens via
`HunterRigPreview` et le solveur de production. Les ressources sont les blobs
Git d'origine, avec empreintes et échecs HTTP consignés. Voir le résultat effectif
dans `production/restoration-20261208/leap-review/verification.json` : **PASS,
12 planches, 60 poses et 12 captures**, sans erreur JavaScript ou HTTP.
Les douze captures ont été inspectées visuellement : appuis de préparation et de
réception, repli en vol, inversion du côté, pièces et accessoires natifs suivent
le rig. Cette revue visuelle n'est pas une validation humaine de fidélité PHG 1:1.

La planche utilise 45 canvases de 256 × 384 pixels pour cinq rigs. Le runner ouvre
un Chromium neuf par morphologie pour borner les ressources décodées. L'historique
conserve deux tentatives échouées : chargement trop long avant préparation des
ressources (`attempt-01-timeout.json`), puis crash du renderer après quatre
captures (`attempt-02-renderer-crash.json`). La troisième exécution, avec les
ressources disponibles et sans typecheck concurrent, termine les douze cas.
Une quatrième exécution reprend les douze planches après la dernière correction
du buffer facial. Elle passe également et consigne le SHA256 du JavaScript
effectivement servi, ainsi que **544 empreintes de sources** capturées au
chargement esbuild sans modifier leur contenu. Les **294 ressources natives**
effectivement chargées sont contrôlées par le serveur de blobs Git. Le PASS
précédent reste dans `attempt-03-pass-before-final-face-buffer.json`.
Le parcours du vrai HUD de chasse est vérifié séparément dans la revue intégrée
de la restauration.
