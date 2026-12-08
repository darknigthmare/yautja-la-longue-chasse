# V270 — propriété des lentilles et camouflage partiel

## Périmètre et références

Cette passe complète les modules existants de visage, de lentilles et de camouflage. Elle conserve les peintures natives, les quatre profils de camouflage V267, leurs durées, les courbes vocales et les règles de jeu. Aucun nouveau minutage n’est présenté comme canonique.

Référence de départ : `0c41709e384a198e4083f3bf564b17630d9d6bcc`, branche `feat/yautja-face-stealth-audio-20261207`. Instructions consultées : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, manifeste des guides épinglés et documentation `use-client.md` du paquet Next effectivement installé. Les méthodes retenues sont [custom engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md) et [game feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md), appliquées aux contrats locaux.

## Défauts corrigés

### Réfraction déjà maximale pendant un camouflage partiel

Le compositeur recevait une quantité résolue, puis la repassait dans un échantillonneur de transition avec une cible à 1 et une date ancienne. La couverture de la silhouette utilisait la quantité partielle, mais la déformation du fond et le bord utilisaient déjà la quantité maximale.

`sampleYautjaCloakAppearanceV270` échantillonne maintenant l’apparence directement à partir de la quantité résolue. `compositeHunterCloak` conserve la capture du décor réel, la découpe par l’alpha de la silhouette et la propagation spatiale de chaque profil. Le déplacement réfracté est proportionnel à la quantité visible. Le mode réduit conserve la capture du fond, supprime le déplacement et omet la passe de bord lumineux. Les mêmes cinq surfaces temporaires restent réutilisées par le compositeur.

### Flash sans propriétaire de masque

`createYautjaMaskOpticsV270` possède un pulse transitoire par acteur. L’identité du masque, son port, le temps local et la cause du flash sont explicites. Un retrait, un remplacement, une annulation ou une horloge invalide supprime le pulse existant. Une liaison de masque seule ne crée jamais de flash d’activation.

Les flashes automatiques utilisent les causes `activation`, `scan` ou `weapon`. Une préférence automatique désactivée refuse ces nouvelles demandes et annule un pulse automatique encore actif. La commande `manual` reste indépendante de cette préférence. Les masques sans contour optique enregistré, dont le masque ouvert Feral, ne peuvent pas émettre de flash inventé.

Le délai local de 0,18 s déjà employé par le jeu reste attaché à l’acteur lors d’un retrait, d’une remise ou d’une pause. Ces opérations annulent le pulse sans contourner le délai. Une horloge locale inversée ou invalide réinitialise ce délai local. La durée du pulse existant, 0,56 s, est désormais nommée dans le module de courbes ; elle n’a pas changé.

### Un événement distant rejoué à chaque image

L’adoption distante ne passe pas par le déclencheur local. `adopt` garde la date d’origine déjà convertie par l’adaptateur dans le temps de présentation local. Un événement tardif reste tardif : il ne reçoit jamais la date courante pour recommencer son animation.

Le dernier token consommé et la plus grande ancre reçue sont les seules mémoires de déduplication. Elles survivent à `clear`, au changement de masque et au recul de l’horloge. Un événement refusé parce que le masque est absent, inconnu, Feral, trop ancien ou futur est également consommé. Les événements plus anciens ou à ancre égale ne peuvent donc pas réapparaître après une nouvelle image réseau ou une remise du masque.

### Profil et cause modifiés après le début d’une transition

Dans l’atelier, le profil et la cause rendus viennent maintenant de la transition engagée dans `huntFacePerformance`, pas des menus en cours d’édition. Les menus sélectionnent la prochaine commande. Une activation utilise la cause manuelle ; les causes eau, impact et énergie appartiennent au décamouflage demandé.

Le raccord commun `transitionHunterCloak` échantillonne la transition précédente avec son propre profil avant d’engager le nouveau. Une inversion conserve ainsi la quantité courante, même si les deux profils ont des durées différentes. La cause reste attachée à la transition engagée.

## Contrats d’intégration

| Contrat | Module et comportement |
| --- | --- |
| Création et destruction | Un helper optique par propriétaire de scène ou d’acteur ; le runtime commun le garde dans `huntFacePerformance`. La sortie détruit le propriétaire. |
| Temps | Toutes les dates du helper sont en secondes du même temps local. `bind` précède la demande ou l’échantillonnage. Un changement de scène crée un nouveau propriétaire. |
| Liaison | `bind({ maskId, worn, now })` lie les contours réels ; il ne crée pas d’événement. |
| Événement local | `flash({ now, cause, automatic })` crée un pulse à `now` si le masque, la préférence et le délai l’autorisent. |
| Événement distant | `adopt({ token, at, now, cause? })` consomme une ancre unique et stable par token. La cause implicite est manuelle. L’adaptateur fournit `at` déjà converti ; il ne doit pas changer l’ancre d’un même événement. |
| Annulation | `clear()` annule le pulse mais conserve le délai local et le watermark distant. Le caller l’emploie à la pause, à la perte de contrôle, à la mort et à la sortie. |
| Rendu optique | `sample` utilise les courbes V267, applique la réduction des flashes et expire le pulse. `event` et `firedAt` sont des vues de l’état courant. |
| Rendu du camouflage | `sampleYautjaCloakV267` résout la transition ; `sampleYautjaCloakAppearanceV270` décrit la quantité obtenue ; `compositeHunterCloak` réfracte le fond. |
| Sauvegarde et réseau | État visuel transitoire en mémoire ; aucune nouvelle propriété persistante, aucun nouveau champ du protocole strict V269. |

Le mixer facial V269 possédait déjà des couches indépendantes pour la voix, le regard, les paupières et l’effort. Cette passe conserve ce mixer. Le bouton d’atelier « Superposer regard, clignement et effort » applique un regard à droite, un clignement explicite et un effort à 80 % sans remplacer le reçu vocal courant. Il permet de reproduire l’interaction en un clic pendant une vocalisation.

L’atelier dispose aussi d’un choix d’automatisme et d’une impulsion de scan explicite. La pause annule le pulse en cours. Un nouveau flash peut être demandé à l’arrêt pour l’inspection au pas à pas. Les attributs du canvas exposent l’ancre et la cause du flash, son intensité, le profil et la cause de camouflage engagés, ainsi que l’amplitude réfractée.

## Vérification effectuée

### Sources et comportement

`git diff --check` : succès.

Commande exécutée :

```bash
node --experimental-strip-types --test \
  tests/yautja-effects-lifecycle-v270.test.mjs \
  tests/yautja-mask-runtime-v270.test.mjs \
  tests/yautja-face-restoration.test.mjs \
  tests/yautja-face-mixer-v269.test.mjs \
  tests/yautja-face-stealth-audio-v267.test.mjs
```

Résultat : **48 tests réussis, aucun échec**. Parmi eux, 12 nouveaux cas de cycle de vie et de composition, et 5 cas du raccord commun de runtime. La suite couvre notamment :

- le déplacement réel demandé à `drawImage` par le compositeur, deux fois plus faible à une quantité de 0,5 qu’à 1 pour chaque profil ;
- la capture du décor sans déplacement et sans passe lumineuse en mode réduit ;
- le délai local conservé après retrait ou remplacement ;
- l’arrêt permanent d’un pulse automatique lorsque la préférence change ;
- l’expiration, les valeurs non finies et les horloges inversées ;
- les ancres distantes conservées, les événements refusés consommés et l’isolation entre acteurs ;
- les inversions entre profils sans saut de quantité ;
- la superposition existante de la voix, du regard, du clignement et de l’effort, sans retournement du maillage natif.

Le test de composition instrumente les appels au contexte Canvas ; il vérifie leur contrat sans prétendre mesurer les pixels d’un navigateur.

### Parcours navigateur exécuté

`node --check scripts/qa-yautja-effects-lifecycle-v270.mjs` : succès. Le runner réutilise la fixture de restauration et les serveurs d’assets/audio natifs épinglés au commit de départ du contrôle. Il ne modifie aucune preuve historique V269.

```bash
node scripts/qa-yautja-effects-lifecycle-v270.mjs
```

Sortie dédiée par défaut : `production/yautja-effects-lifecycle-20261208-v270/review`. `FACE_QA_OUTPUT` permet une autre sortie et `CHROMIUM_PATH` sélectionne le navigateur disponible. Le rapport enregistre les empreintes des sources réellement groupées, du bundle, du runner et des ressources natives servies.

Les huit parcours contrôlent les pixels du camouflage sur une source native à cinq quantités et quatre profils, les commandes de masque, l’automatisme, la réduction des flashes, le profil et la cause figés, les trois ruptures, la superposition avec une vraie voix possédée et la largeur mobile de 390 px. **Contrôle central final : 8/8 PASS, aucune erreur navigateur.** Le rapport est `production/yautja-effects-lifecycle-20261208-v270/review/verification.json` ; les captures et empreintes des sources exécutées sont conservées dans le même dossier. Le runner a été réexécuté après la dernière garde d’apparence du raccord de tir.

### Limites de preuve

La passe n’inclut pas de nouvelle comparaison plan par plan avec les films ou PHG. Les durées et profils sont des réglages existants du projet ; les tests ne certifient pas une fidélité artistique 1:1. Les sons restent ceux du canal existant, dont la synthèse originale provisoire lorsque aucun enregistrement validé n’est fourni. Aucun gain de fréquence d’images ou plafond GPU n’est revendiqué par les tests de ce lot. Les contrôles TypeScript, de build et navigateur finaux restent centralisés avec les autres raccords V270.
