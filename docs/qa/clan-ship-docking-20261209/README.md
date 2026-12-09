# Recette d’amarrage — 9 décembre 2026

**Qualification locale partielle : 12 scénarios complets réussissent, puis le renderer Chromium crashe au 13e.** Le rapport global reste `passed: false`. La suite entière doit être rejouée sur GitHub ; les contrôles suivants ne sont pas déclarés réussis.

## Correction du harnais

La première exécution avec les ressources nécessaires a passé six scénarios puis a échoué sur l’interruption d’un trajet guidé : le maintien de la touche pendant 220 ms n’avait produit qu’environ 20 pixels, alors que le contrôle exigeait plus de 30. Le script réutilise désormais son helper existant pour attendre ce déplacement réel avec une borne de temps, puis relâcher la touche. L’exigence de distance et l’annulation du trajet restent inchangées.

Le contrôle du passage hangar → soins attend maintenant que l’acteur réellement rendu arrive à portée de ce seuil avant de maintenir A. Le hangar possède aussi des passages vers la volière et la reconnaissance : un appui fixé à 100 ms pendant la marche peut légitimement activer une autre interaction proche. La nouvelle recette utilise les coordonnées et le rayon du module natif, sans déplacer l’acteur ni appeler un callback de transition. Dans l’exécution conservée, A est pressé à **52,45 unités du seuil**, dans son rayon de **64** ; le passage est enregistré et le maintien ne se propage pas dans la nouvelle salle.

Seul `scripts/qa-clan-ship-browser.mjs` est modifié. Les scènes, collisions, sauvegardes et règles de commande du jeu restent les vraies implémentations. Le lint du script passe.

## Résultat observé

| Ordre | Scénario | Résultat |
| --- | --- | --- |
| 1 | Legacy campaign migrates through the real main menu to the personal deck | Réussi |
| 2 | A held gamepad confirmation advances only one docking stage | Réussi |
| 3 | Dock and board preserve the selected personal hull | Réussi |
| 4 | Keyboard movement follows the real floor and stops at the wall without crossing a door | Réussi |
| 5 | Gamepad analog movement controls the hunter without selecting an outer menu button | Réussi |
| 6 | Pointer movement follows a collision-safe path across the hangar | Réussi |
| 7 | Choosing a room hands focus to walking and a fresh key interrupts the guided route | Réussi |
| 8 | Retargeting a guided route takes effect immediately and Stop cancels it before a doorway | Réussi |
| 9 | A physical doorway is reached before saving and held confirmation cannot fall through the passage | Réussi |
| 10 | A distant room target walks through adjacent doors instead of teleporting | Réussi |
| 11 | The rendered hunter stops at a real fixture and pointer navigation goes around it | Réussi |
| 12 | The archive service requires walking into reach and a separate interaction | Réussi |
| 13 | Seven physical rooms and six existing services preserve their room and return position | Interrompu : renderer crashé |

Le rapport contient **530 échantillons de déplacement** vérifiés et cinq salles réellement observées : hangar, soins, trophées, archives et conseil. Le trajet soins → trophées → archives → conseil est relevé sur 228 échantillons. Le service Archives et ses règles de proximité passent.

Au scénario 13, Playwright reçoit `Target crashed` pendant le retour d’une interaction du Codex/paramètres. Aucune exception JavaScript applicative n’est enregistrée, mais cela ne permet pas de déduire une cause unique au crash. Le run a aussi demandé `console-navigation.webp`, absent du checkout sparse local ; ce fichier suivi a été restauré ensuite depuis HEAD. Aucun nouveau run navigateur complet n’est revendiqué après cette restauration.

## Preuves

- [Vérification compacte, limites et empreintes](verification.json).
- [Rapport après correction](after/report.json) et [journal](after/browser.log).
- [Rapport avant correction](before/report.json) et [journal](before/browser.log).
- [Hangar réellement rendu](hangar.png) et [salle du conseil](conseil.png).

Base de checkout : `8ede58f567779ba1f728babbff3266a0b33d5d14`, avec modifications de travail enregistrées dans les empreintes. Navigateur : 158.0.8127.0. Les captures vérifient le rendu présent dans le parcours ; aucune certification artistique 1:1 n’est attribuée.
