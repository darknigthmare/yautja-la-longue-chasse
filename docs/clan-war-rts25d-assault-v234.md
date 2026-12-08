# Guerre des clans — RTS 2,5D et assaut latéral V234

**État du lot : 4 décembre 2026.** Ce document décrit les changements de la
branche `feat/clan-war-rts25d-assault-art`. Il ne constitue pas une attestation
de fusion dans `main` ou de déploiement en production.

## RTS : terrain continu et commandement

Le nouveau champ de bataille utilise une projection oblique Canvas 2D, un relief
continu, un tri en profondeur des unités et des décors, une caméra mobile, un
zoom et une minicarte. Le déplacement des combattants repose sur des coordonnées
continues. Le calcul de chemin utilise un échantillonnage interne puis lisse les
trajets en vérifiant les obstacles ; les acteurs ne sont pas fixés aux centres
de cases.

Les 24 mandats `W3-RTS01` à `W3-RTS24` sont proposés par le sélecteur. Le moteur
reprend les identifiants, compositions, limites de commandement, ravitaillement
initial et objectifs des sources W3. Les combattants se déplacent individuellement,
occupent une place dans une formation et évitent les obstacles ainsi que les
autres membres du détachement.

La simulation comprend déplacement, progression offensive, attaque d'une cible
visible, arrêt, maintien de position, objectifs de proximité et extraction.
Le brouillard de guerre et la ligne de vue limitent les contacts utilisables.
Les tirs à distance consomment du ravitaillement ; couverture et altitude
interviennent dans les échanges. Certains mandats demandent une alimentation,
une pression stabilisée, une fenêtre environnementale ou une escorte transportée.
La victoire exige le retour physique des survivants et de l'escorte concernée.

Une sauvegarde locale dédiée conserve la position, les ordres et les ressources
du mandat. Son chargement vérifie la version et l'identité des règles. Ce registre
reste distinct de la progression de campagne.

### Accès et commandes

Le champ moderne est raccordé au commandement RTS de la Bible V6, aux opérations
de clan et à la route `/clan-war/rts`. L'ancienne interface reste accessible dans
« Archives du commandement par cases ».

| Action | Commande |
| --- | --- |
| Sélectionner | Clic sur une unité ou rectangle de sélection |
| Ajouter/enlever à la sélection | Maj + clic ; Maj avec le rectangle ajoute |
| Sélectionner le même rôle | Double-clic sur une unité |
| Déplacer / attaquer | Clic droit sur le terrain / sur un ennemi visible |
| Enchaîner des destinations | Maj + ordre |
| Progression offensive | A, puis destination |
| Objectif / tenir / arrêter | E / H / X |
| Groupes | Ctrl + chiffre pour affecter ; chiffre pour rappeler |
| Formations | Ligne, pointe, colonne dans le panneau d'ordres |
| Caméra | Flèches ou ZQSD ; molette enfoncée ou Alt + glisser |
| Zoom | Molette ou boutons de zoom |
| Recentrer | F pour l'objectif ; Début pour la sélection |
| Pause / menu | Espace / Échap |

## Assaut latéral et ressources produites

La scène d'assaut ajoute un habillage de terrain, plusieurs plans de décor,
des transitions de déplacement, des retours visuels liés aux échanges réels,
une pause et une commande de plein écran. Elle consomme les résultats du moteur
de combat existant et ne dépense pas de ressources pour animer l'affichage.

### Personnages : quatre planches, 32 poses

| Identité | Variante livrée | Contenu |
| --- | --- | --- |
| `W3-U07`, Lanciers de seuil | Biomask fermé, costume du rôle, lance tenue à deux mains | Gauche et droite ; quatre poses de marche et quatre de garde par orientation |
| `W3-U14`, Tireur de plasma mesuré | Biomask fermé, costume du rôle, canon sur l'épaule gauche anatomique | Gauche et droite ; quatre poses de marche et quatre de garde/visée par orientation |

Les quatre PNG font 1448 × 1086 pixels, avec un alpha réel. Les orientations ont
été générées séparément. Le manifeste fournit huit séquences `walk`/`idle`, leurs
rectangles individuels et leurs pivots. La référence corporelle nominale est
470 pixels. Les 32 poses ne représentent pas 32 animations complètes.

### Terrain : huit éléments et une texture de sol

Le kit de décor contient rocher, pointe rocheuse, fougère, souche, falaise,
passerelle, tronc tombé et végétation bioluminescente. Les huit PNG transparents
proviennent de découpes géométriques du même original et possèdent des pivots
documentés. Leur dessin est une création environnementale propre au projet.

Une texture de terre et mousse vue strictement du dessus est également livrée
sous `public/game/clan-war/v234/terrain/ground-jungle.png` : 1254 × 1254 pixels RGB.
Le prompt demande des bords répétables ; une répétition sans raccord perceptible
n'est pas certifiée par cette génération seule. Original et copie runtime sont
identiques.

## Vérification et portée des résultats

La suite `tests/clan-war-rts25d-v234.test.mjs` a obtenu **14 tests réussis** dans
cette session. Elle couvre notamment l'initialisation des 24 mandats, l'accès
aux objectifs, le déplacement continu, les angles d'obstacles, l'espacement
des formations, les files d'ordres, la pause, la visibilité, les ressources,
les objectifs, l'extraction, les sauvegardes et l'évitement local.

**Les quatre parcours complets W3-RTS01, W3-RTS03, W3-RTS17 et W3-RTS23 retirent
les adversaires pour isoler navigation, objectifs, alimentation/pression,
escorte et extraction.** Leur réussite ne valide pas l'équilibrage des combats
complets ni les 24 missions jouées avec opposition.

Le contrôle des sprites a vérifié dimensions, RGBA, pixels visibles, rectangles
bornés, pivots internes et différence des quatre contenus de chaque séquence.
Les métriques et empreintes sont conservées dans `sprite-qa.json`. Le manifeste
du terrain contient ses propres contrôles d'alpha et de cadrage.

Les 16 tests existants ciblant assaut, HUD et sprites passent. Deux nouveaux
tests vérifient le maintien de la variante masquée pendant les échanges et le
recrutement de U14 avec son coût et son délai réels avant déploiement. Le contrôle
TypeScript global a réussi après relance avec une limite mémoire V8 de 5120 Mo ;
la première exécution avait atteint la limite mémoire par défaut sans diagnostic
de code.

Le contrôle final utilise le `tsconfig.json` complet, ses types implicites et les
types de route générés, sans restriction `--types` :

```bash
node --max-old-space-size=5120 node_modules/typescript/bin/tsc --noEmit --incremental false --pretty false
```

Résultat : exit 0, aucun diagnostic. Le build Next avec webpack compile également
les modules en 21 secondes, y compris `/clan-war/rts`, mais se termine avec
exit 1 au contrôle TypeScript interne et le seul message « Failed to type
check ». La cause précise de cet arrêt n'a pas été conservée par le wrapper
Next ; le build complet et ses étapes suivantes ne sont donc pas validés.

```bash
NODE_OPTIONS=--max-old-space-size=5120 node node_modules/next/dist/bin/next build --webpack
```

L'aperçu navigateur a permis de vérifier le champ RTS initial, un déplacement
de huit combattants, la pause et l'agrandissement. Le navigateur a ensuite refusé
le rechargement pour une restriction de protocole. La dernière texture de sol,
les dernières poses intégrées et la scène d'assaut complète n'ont donc pas été
revérifiées dans cet aperçu. Aucun objectif chiffré de performances ni contrôle
mobile réel n'est déclaré mesuré ici.

## Limites artistiques et fonctionnelles

- Les nouveaux personnages sont des variantes masquées explicites des créations
  du projet. `humanArtValidated` et `canonCertified` restent à `false` ; une
  fidélité canonique 1:1 n'est pas certifiée.
- Le lot livre marche et garde/visée. Les animations d'attaque complètes restent
  à produire. Le moteur peut résoudre un échange sans qu'une nouvelle animation
  d'attaque ait été livrée.
- Deux tentatives U01 ont été refusées par le contrôle automatique du générateur,
  sans sortie image. Les refus et les prompts sont conservés ; aucun sprite U01
  nouveau n'est compté dans le lot.
- Quelques franges colorées fines restent visibles sur certains contours à
  l'échelle native. Elles nécessitent une revue artistique dans la scène.
- Les acteurs utilisent des vues latérales gauche/droite sur le terrain oblique.
  Un ensemble complet de vues directionnelles pour le RTS reste à produire.
- Le RTS livré commande les forces prévues par les mandats. Une économie de
  construction de base et une production d'unités en cours de partie ne sont
  pas incluses dans cette tranche.

## Fichiers de référence

- Moteur : `app/game/systems/clanWarRts25dV234.ts`.
- Commandement et rendu : `app/game/ClanWarRts25dV234.tsx` et
  `app/game/clanWarRts25dRendererV234.ts`.
- Assaut : `app/game/ClanWarAssaultStageV234.tsx`.
- Manifeste sprites : `app/game/data/clanWarAssaultArtV234.json`.
- Manifeste décor : `app/game/data/clanWarTerrainArtV234.json`.
- Originaux, prompts, refus et contrôles : `art-source/clan-war-v234/`.
- Ressources utilisées par le jeu : `public/game/clan-war/v234/`.

Les références artistiques et distinctions entre création originale, adaptation
et élément attesté sont consignées dans
[`art-source/clan-war-v234/README.md`](../art-source/clan-war-v234/README.md), en
application de la [règle de fidélité visuelle](yautja-visual-fidelity-rule.md).
