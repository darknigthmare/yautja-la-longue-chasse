# Accessoires natifs et perspective montée — 6 décembre 2026

## Point de départ

Cette continuation part du commit `6233a9b826bc65370723bf92f56c7c5144b37f87`, sur la branche `feat/user-reference-variants-series02-20261205` de la PR260. Les quatre workflows GitHub de ce lot précédent ont été observés réussis, y compris la relance unique de mobilité. Ces succès restent des preuves du lot précédent.

Le chantier prolonge la demande de conserver les six gabarits, d'ajuster leurs équipements sur une version habillée puis de découper les pièces, et d'améliorer le cavalier modulaire pendant les mouvements des montures.

## Accessoires des six gabarits

Les 78 découpes existantes de `production/native-outfits-20261206/accessories/` sont raccordées au catalogue de rendu : treize pièces pour chacun des six corps. Elles comprennent les sept solides articulés du canon, deux bases et deux couvercles de gantelet, le boîtier des lames et les lames coulissantes. Les PNG sont copiés à l'identique ; ce raccord ne constitue pas une nouvelle génération artistique.

Chaque découpe contient déjà l'ajustement du master équipé. Le rendu enlève cette transformation de création avant d'appliquer les mouvements de la pièce : il ne fait pas une seconde mise à l'échelle. Les modèles de gantelet distincts et les livrées personnalisées continuent à utiliser leurs propres sources.

Le personnage natif équipé dans Homeworld utilise aussi son véritable équipement lorsque le joueur fournit son équipement sauvegardé. Son cadre 2:3, la position de ses pieds et les angles physiques existants de ses dreadlocks sont conservés. Les vues anatomiques et les PNJ sans équipement explicite conservent leur chemin d'affichage existant.

Les sources, règles de remplacement, preuves et vérifications propres à ce raccord sont dans [native-accessories/](native-accessories/).

## Perspective du cavalier biomécanique

Le nouveau jeu de pièces est une vue trois quarts réservée au rendu monté du propriétaire `series02-biomech-rider`. Le master anatomique reste debout en low-A ; le squelette réalise ensuite l'assise et les contacts. Une version équipée de ce master fournit la référence de placement des protections, du harnais, de la ceinture et des dreadlocks.

Huit pièces sont utilisées : trois découpes anatomiques directes de la base, deux épaulières découpées directement dans le master équipé, et trois éléments isolés générés depuis la référence équipée — dreadlocks, harnais et ceinture. L'export ne repeint ni ne rééchantillonne leurs pixels. Les deux générations du corps ne sont pas déclarées identiques pixel pour pixel : les sources et leurs écarts sont conservés dans le dossier artistique.

Le mélange de perspective commence à 62 % de l'installation et se termine une fois assis. Il ajuste les attaches du tronc ; les segments des membres gardent leurs longueurs. Le nouveau profil peut chevaucher les deux montures existantes. Il ne crée ni personnage, ni monture, ni cycle supplémentaire : les 60 poses et les dix clips existants restent utilisés.

Le bras éloigné replie maintenant son coude près du torse. Pour rejoindre continûment cette position, ses deux segments passent par une vraie extension à 3 % du trajet d'installation ; le raccord est terminé à 6 %, avant que la main saisisse la selle. Il n'y a pas de changement de branche au début du fondu d'images. La descente inverse exactement ce trajet. Les longueurs restent constantes et les cibles finales de prise ne bougent pas.

La revue a aussi révélé une perte d'opacité pendant le fondu des deux vues. Chaque paire est maintenant composée séparément, dans un groupe isolé au niveau de sa pièce : l'alpha et les couleurs d'origine sont conservés sans addition avec les armures voisines ou la monture. Le contrôle pixel utilise les mêmes surfaces rendues, trois fonds et un témoin qui réintroduit volontairement l'ancien défaut. Les détails des deux vues restent superposés pendant la transition ; ce fondu n'est pas une série de dessins intermédiaires de rotation.

Le profil est atomique : une anatomie ou une pièce critique incompatible conserve l'assemblage original, notamment avec le Falmer ou un plastron emprunté. Les pièces retirées restent absentes. Il ne substitue pas silencieusement des pièces au choix du joueur. Les originaux et leurs identifiants restent disponibles. Les nouvelles images restent `generated-unvalidated` ; les phases cachées et la projection nouvelle sont des reconstructions, pas une certification artistique 1:1.

Les générations, références, découpes et mesures du propriétaire sont dans [biomech/](biomech/).

## Profil rhino non produit

Le premier appel de génération de la nouvelle base anatomique rhino a été refusé par le générateur. Aucune autre tentative ni autre voie de génération n'a été utilisée pour cette anatomie. Le rendu rhino existant est conservé ; aucun profil incomplet n'est présenté comme intégré. Le refus et le prompt sont consignés dans [rhino/generation-event.json](rhino/generation-event.json).

Les autres manquants déjà documentés — Radiant, parties anatomiques cachées noir-rouge et mécanique bleu acier, fusil bleu acier tronqué — restent ouverts. La nouvelle perspective des six corps natifs n'est pas produite par le raccord de leurs accessoires.

## Observation tactile corrigée

Le scénario de mobilité lisait son cap initial avant le relâchement CDP, dans un DOM rafraîchi environ toutes les 50 ms. Il pouvait compter des ticks encore légitimement dirigés avant le relâchement comme une dérive après celui-ci. Le test attend maintenant deux états affichés nouveaux après le relâchement, puis vérifie la poursuite de l'avance et la stabilité du cap. La tolérance est resserrée de 0,2 à 0,00002 radian, les événements tactiles natifs restent exigés.

Le scénario normal et celui avec 160 ms de délai avant le relâchement passent chacun leurs 12 contrôles. Un contrôle négatif qui maintient volontairement la direction au clavier échoue bien sur l'assertion de cap : il ne peut pas être confondu avec une réussite du jeu. Les trois résultats et les empreintes des sources sont dans [qa/mobility/verification.json](qa/mobility/verification.json).

## Consignes et références de travail

Les consignes `AGENTS.md`, le guide local `docs/GAMEDEV_AGENT_GUIDE.md`, son manifeste de références figées et la documentation installée de la directive Next `use client` ont été consultés. Les deux pages externes figées `create-game-assets` et `custom-engines` n'étaient pas accessibles par la récupération web ; le travail s'appuie sur le guide local et sur les contrats réellement présents dans le dépôt. Les versions des dépendances sont conservées.

## Vérification du lot

Le [bilan agrégé](qa/verification.json) correspond aux sources finales. Les suites individuelles sont incluses dans l'invocation combinée ; leurs nombres ne sont pas additionnés deux fois.

| Contrôle | Résultat final |
| --- | --- |
| Suite combinée | **172 tests réussis**, 22 fichiers distincts ; zéro échec, annulation ou test ignoré. |
| TypeScript ciblé | **9 racines modifiées**, zéro diagnostic ; syntaxe de **1 239 sources importées**. |
| ESLint | **23 fichiers**, zéro erreur et zéro avertissement. |
| Peintre Canvas des accessoires | **2 808 combinaisons**, transformations des charnières, lames et canon conservées. |
| Navigateur des six gabarits | **14 observations et 11 captures**, zéro écart de cadre des pieds Homeworld ; repli sur la source originale vérifié. |
| Comparaison de perspective | **9 contrôles**, 120 cas de frames et directions, **20 captures** ; retrait, sauvegarde, emprunts et reprise de chargement vérifiés. |
| Composition du fondu | **2 786 pixels intérieurs communs**, trois fonds ; écart maximal à la réponse alpha attendue **1,5/255**. L'ancien défaut est détecté sur les 2 786 pixels du témoin négatif. |
| Parcours animé et V156 | **47 contrôles**, **110 PNG et cinq GIF** ; aucune erreur JavaScript ni ressource manquante. |
| Contacts montés | **18 720 cas**, 52 anatomies et 60 frames ; écart maximal **0,0000081 pixel source**, sous la borne de 0,05. |
| Exports de ce lot | **80 sorties accessoires et dix sorties de profil**, sans différence. |
| Observation multitouch | Scénario normal et délai avant relâchement : **12 contrôles réussis chacun** ; direction volontairement maintenue détectée en échec. |

Le GIF de montée et descente contient 54 captures à 20 images par seconde. L'horloge de l'atelier est suspendue pendant chaque capture ; le pas d'assise maximal est de 0,0871 et chaque trajet contient 24 assises distinctes. Les GIF de marche et de course proviennent également des composants réels.

Les empreintes des rapports finaux, des sources artistiques et des captures relues ont été comparées aux fichiers présents. Le diagnostic intermédiaire du runner CommonJS et les passages avant correction du fondu sont archivés séparément des résultats finaux. La [revue visuelle](qa/visual-review.json) décrit les captures examinées et les limites de l'interpolation. Aucun résultat du lot précédent n'est réattribué à cette continuation.

Ces contrôles ciblent les composants et scénarios identifiés. Ils ne constituent ni un build global, ni une campagne entière, ni une certification artistique humaine à 1:1.

## Aperçus

- [Posture biomécanique avant et après](pose/final-profile/biomech-idle-right-cannon-before-after.png).
- [Course biomécanique](pose/final-animation/series02-biomech-rider-mounted-run.gif).
- [Montée et descente](pose/final-animation/series02-biomech-rider-mounted-mount-dismount.gif).
- [Accessoires du gabarit classique et Homeworld](native-accessories/browser/classic-native-idle.png).

## Reproduction

La commande dédupliquée de la suite est conservée dans [qa/test-command.json](qa/test-command.json). Les sources et empreintes des contrôles sont jointes à leurs rapports.

```sh
node --max-old-space-size=6144 production/mounted-perspective-20261206/qa/typecheck.mjs
node scripts/export-native-accessories.mjs --check
python3 scripts/export-biomech-mounted-profile.py --check
MOUNT_QA_OUTPUT=production/mounted-perspective-20261206/qa/contacts node scripts/qa-mounted-hunter-contacts.mjs
```

Les scripts `qa-native-accessories.mjs`, `qa-mounted-body-profiles.mjs` et `qa-mounted-hunter-animations.mjs` utilisent le navigateur fourni par `USER_VARIANTS_CHROMIUM_PATH` ou `USER_VARIANTS_BROWSER_PROVIDER`. Les GIF sont des captures des composants réels, pas des animations générées séparément. Leurs vérifications et leur horloge sont décrites dans [pose/README.md](pose/README.md).
