# V283 — filtre vocal continu du biomask

## Défaut reproduit

Sur la base publiée `2d498d0`, le choix `maskClosed` était incorporé aux sources à leur lancement. Enlever ou remettre le masque pendant la même voix ne changeait donc plus son étouffement. Les premiers cas de `live-mask-before.log` reproduisent ce défaut sur un enregistrement, sur la synthèse, derrière une paroi et avec un autre acteur actif. Le lot initial comporte six cas (un succès, cinq échecs) ; le dernier vérifie la propriété du filtre partagé à construire. Les trois parcours de réception distante ont été ajoutés ensuite.

## Changement

`YautjaVocalAudio.setMaskClosed(boolean)` adapte le filtre du canal déjà actif, avec une rampe de 30 ms. Les oscillateurs, sources enregistrées, prises sélectionnées, enveloppes, offsets, durées et reçus ne sont pas remplacés. Le filtre reste propre au chasseur ; il est indépendant du gain spatial, de la stéréo, du filtre des parois et du mix général. Les variations d’équipement pendant le silence n’allouent pas de source.

Les enregistrements gardent maintenant leur enveloppe complète en amont. L’atténuation de masque `.84` et sa coupure `1050 Hz` sont appliquées ensuite sur ce canal modifiable. L’ancienne assertion qui attendait ces valeurs directement sur la source a été remplacée par les assertions de l’enveloppe intacte et de ces deux valeurs sur l’étage de masque ; aucun test n’a été retiré. La synthèse originale utilise également cet étage continu, au lieu de figer son état de masque dans chaque couche.

Le récepteur distant Isles lit le masque porté dans la présentation fraîche et son caractère ouvert ou fermé dans le resolver de tête existant. Une voix commencée à visage découvert peut donc suivre la remise d’un masque complet ; le masque osseux Feral reste ouvert. Aucune nouvelle donnée réseau n’est ajoutée. Les fournisseurs de canal plus anciens peuvent omettre le nouveau setter. Leur lecture garde le comportement au lancement.

La scène propriétaire doit appeler le setter avec l’état actuel de son masque. Les points d’intégration locaux sont réalisés séparément dans HuntCanvas et IslesModeV1 ; cette preuve de module ne les remplace pas.

## Vérification

- `audio-focused-after.log` et `.json` : **69 tests réussis**, zéro échec/annulation/ignore, huit fichiers. Cela couvre les neuf cas V283, les reçus, la priorité et les arrêts, le spatial et l’obstruction V281, la continuité Isles, le moteur commun et les autres sons de mobilité.
- `native-live-mask.json` : **11 contrôles Chromium réussis**, zéro erreur de page, empreintes des sources stables pendant la mesure. Une vraie activation utilisateur ouvre le contexte natif. Le test utilise un signal de diagnostic à 300 Hz et 5 000 Hz dans le chemin de lecture enregistré natif, puis le grognement synthétique existant. Ce signal de laboratoire n’est pas un enregistrement de film, un nouvel asset, une preuve de fidélité artistique ou une recette de l’interface complète.
- La composante mesurée à 5 000 Hz passe de `0.0174248554` à `0.0006076465` avec le masque puis revient à `0.0174248554` après retrait, pendant la même prise et sur le même objet source. La composante grave reste audible. Le filtre de paroi conserve séparément sa coupure pendant le retrait du masque.
- `static-checks.json` : ESLint réussi sur les trois modules et les fichiers de contrôle ; TypeScript strict réussi sur `sceneAudio.ts` et `yautjaVocalAudio.ts`. Le dispatcher est compilé et testé avec les modules de production. Aucun typage global ni build complet n’est revendiqué par ce rapport.

Commande navigateur : `node scripts/qa-yautja-live-mask-v283.mjs`. La destination peut être précisée avec `QA_YAUTJA_LIVE_MASK_V283_OUT`.

## Autres observations de l’audit

Le chemin `drawUserHunterInHunt` retourne avant le mélangeur facial V62 et dessine les têtes des variantes utilisateur comme des couches peintes fixes. Il faut un raccord utilisant les repères de chaque véritable tête ; appliquer les quatre jeux de repères V62 aux images différentes sans mesure n’établirait pas leur fidélité.

`drawNativePredationTargetV3` transmet l’état individuel `alive` à la signature de vision, alors que le visage natif utilise encore la phase héritée du joueur. Cela constitue une propagation incohérente à corriger lorsqu’un visage découvert de cette cible est rendu. Les quatre cibles NBP actuelles utilisent toutes une tête couverte selon le resolver ; aucun clignement visible de ces quatre cibles mortes n’a été revendiqué comme reproduction. Les compagnons à terre restent explicitement vivants et soignables : ce cas ne doit pas être confondu avec une mort confirmée.

Les guides externes épinglés `game-feel` et `custom-engines` ont été demandés, mais n’étaient pas accessibles via la consultation web. L’implémentation s’appuie sur le guide local, les modules existants et leurs tests. Le guide Next local relatif à la frontière client a été lu ; aucun changement d’architecture ni de dépendance n’a été effectué.
