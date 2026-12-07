# SPACE-10 — Retour réel d'abordage, furtivité, sabotage et survie par compartiment

**Yautja — La Longue Chasse · PR #269 · extension des lots SPACE-08 et SPACE-09.**

**Statut de production :** implémentation GitHub et tests ciblés ajoutés, non fusionnés, non déployés et non déclarés testés vert. Les couloirs et appareils de cette tranche sont des créations originales du jeu, pas des reconstructions 1:1 d'un vaisseau de film.

## Correction principale

Après un abordage d'attaque gagné dans HuntCanvas, le menu donne le choix entre **épargner le navire** et **surcharger le réacteur**. Avant SPACE-10, le chemin « navire intact » aboutissait immédiatement au débriefing : le joueur n'avait pas à retraverser les salles.

Maintenant, les **deux choix obligent à parcourir les coursives jusqu'au vrai sas de la navette personnelle**, avec gardes, portes scellées, dégâts et entrée dans la navette par sa position. Aucun vaisseau ennemi ne change de propriétaire. La défense de son propre vaisseau conserve son flux distinct.

| Décision | Mécanique réalisée | Résultat dans V159 |
| --- | --- | --- |
| Retrait sans sabotage | Retour 2D réel depuis la zone du boss, franchissement de cloisons, patrouilles et possibilité de marche accroupie ; aucun compte à rebours fictif | **intact** après extraction confirmée : coque adverse laissée intacte, rapport d'alarme, aucun transfert de propriété |
| Retrait sans sabotage échoué | Les gardes peuvent neutraliser le chasseur avant sa navette, même sans bombe | **lost-on-retreat** : échec réel de mission et pénalité normale du contact, mais aucun événement d'explosion inventé |
| Surcharge de réacteur | Interaction maintenue au cœur des machines, déclenchement du chrono, retour par les mêmes salles et serrures ; récupération de l'intégrité avant la fin | **destroyed** seulement si l'extraction précède l'explosion, sans prime de capture de coque détruite |
| Surcharge et extraction manquée | Perte d'intégrité ou arrivée à zéro du chrono | **lost-in-blast** ; bilan de perte, sans résultat de capture ou destruction crédité comme une victoire |

Les fins sont persistées comme rapports stricts à quatre champs dans le même `boardingClosuresV9` optionnel du carnet de route V159. Le nouveau type de sort de retrait n'ajoute aucun champ obligatoire à une ancienne sauvegarde et ne crée aucune monnaie supplémentaire.

## Furtivité et réactions d'équipages

Le moteur V10 accepte désormais **marcher accroupi** par C/Ctrl, une commande tactile « BAS » et la manette. L'accroupissement ralentit nettement le personnage, réduit la détection à courte distance et peut diminuer la montée d'alerte. Courir réduit l'endurance et augmente le risque d'alerte. Les gardes restent dangereux pendant les retours intacts comme pendant les fuites sabotées.

Dans `shipEscapeCrewV10.ts`, chaque coque originale reçoit un vrai profil de réponse pendant l'évacuation :

- **Escorte coloniale originale** : marines armés, plus grande portée de détection et de suppression, rafales plus dangereuses à distance.
- **Transport synthétique** : drones de défense, détection améliorée d'une silhouette accroupie, attaques de zone et capteurs plus persistants.
- **Rôdeur brouilleur Bad Blood** : patrouilleurs Yautja renégats, repérage de la furtivité et attaque rapprochée à forte puissance.
- **Autres coques et archives** : gardes originaux génériques, sans utiliser ni faire réapparaître un personnage historique de film.

Une alerte élevée pendant un **assaut** peut faire apparaître des renforts dans certains compartiments des trois nouvelles coques. Les gardes ont des positions déterministes, limites spatiales du bon compartiment, portée d'attaque et dégâts propres. Les couleurs et silhouettes de gardes dans l'écran d'évacuation suivent le profil, mais leurs **sprites filmés 1:1 et IA d'escouade complète** restent à produire.

## Pression d'air également active pendant le trajet de retour

Le terrain d'abordage V5 contient déjà des fuites `vacuum-leak` et des dalles de réparation. SPACE-10 transmet ces vrais objets depuis le niveau HuntCanvas à l'écran de retour au navire ; le joueur ne traverse donc plus une salle réparée ou endommagée dans un décor entièrement déconnecté du système de pression.

- Le réseau `shipPressureNetworkV8` calcule la pression par pièce et sa transmission via les sas de secours réellement ouverts dans cette phase de retour.
- Un chasseur exposé à une pression critique peut subir une usure de santé supplémentaire. L'ancienne ambiance `low-pressure` / `contaminated` conserve ses propres risques.
- Le joueur peut **rejoindre une dalle de réparation**, s'immobiliser et maintenir Interagir pour colmater une conduite. La réparation demande un temps continu et reçoit un horodatage local qui fait remonter progressivement la pression.
- Le HUD du retour indique la pression de la pièce et l'état des valves (fuite, réparation en cours, stabilisé). Une dalle scellée ne produit aucune monnaie ou propriété nouvelle.
- Les portes de cette séquence sont des **cloisons de secours réarmées après le combat** ; leur état local n'est pas prétendu être un checkpoint complet de la précédente phase HuntCanvas.

## Vaisseau personnel réellement utilisé dans la cinématique

Le propriétaire de la coque est désormais déterminé par le reçu **V159/V89** du joueur dans `GameClient` (et pas par le nom du navire abordé). Le `personalShipId` optionnel traverse `SpaceTravelBoardingHandoffV1` et `ShipBoardingV1` jusqu’à `ShipBoardingEscapeV9`. La cinématique lit `shipTopAssetPath` du catalogue existant et montre le sprite supérieur du navire réellement acquis si le fichier est disponible. La vue supérieure `classic-predator-spaceship-top.webp` de V13 a été vérifiée dans le dépôt.

En l'absence d'un `shipId` valide ou d'un asset disponible, la séquence garde sa silhouette de secours sans fabriquer un nouveau sprite, ni attribuer la propriété d'une coque adverse. Ce changement ne certifie pas le caractère 1:1 d'une interprétation de film non encore validée.

## Journal d'abordage et économie

Le nouvel état `lost-on-retreat` représente un échec de retour **sans explosion**. `resolveSpaceTravelContactV1` le valide uniquement pour une vraie mission d'attaque perdue ; un faux bilan de capture ou de défense est refusé. Un rapport avec butin, champ d'acquisition inventé, durée impossible ou contact d'un autre trajet est rejeté. Le règlement de la route continue de posséder l'autorité des marques : la destruction ne donne pas la prime de capture.

L'onglet « Journal d'abordage » de l'atlas distingue désormais les quatre conséquences, dénombre les retraits intacts, les destructions et les pertes, et évite d'afficher une « explosion » lorsqu'un retrait non destructif a échoué.

## Fichiers et tests

- `app/game/systems/shipBoardingEscapeV9.ts` : deux modes physiques, marche accroupie, portes, gardes, alerte, armement, pression et réparation ; format de rapport rétrocompatible.
- `app/game/systems/shipEscapeCrewV10.ts` : profils d'ennemis par coque, renforts, capteurs et dégâts réellement employés.
- `app/game/ShipBoardingEscapeV9.tsx`, `.module.css` : retour et fuite distincts, contrôles, alertes, panneaux de fuite, cinématique de départ **sans explosion** pour la voie intacte.
- `app/game/ShipBoardingV1.tsx` : le choix « intact » monte maintenant une phase jouable avant le débrief, comme le sabotage.
- `app/game/systems/spaceTravelBoardingV1.ts` : validation de l'échec non destructif et conséquences de route ; `app/game/InterstellarAtlasV2.tsx` : journal actualisé.
- `tests/ship-boarding-return-v10.test.mjs` : retour sans téléportation, sas, marche accroupie, échecs et contrats de sauvegarde.
- `tests/ship-boarding-pressure-return-v10.test.mjs` : vraie transmission de pression, réparation d'une fuite, retour et sabotage.
- `tests/ship-escape-crew-v10.test.mjs` : réactions propres aux équipages, renforts sous alerte, dégâts et provenances.
- `tests/space-travel-boarding-v1.test.mjs` : complément d'intégration de l'autorité V159, fraude, doubles crédits et bilan de fin de mission.
- `npm run test:space:v10` : suite regroupant ces tests et les anciennes régressions V4–V9.

### Scénarios de recette prioritaires

1. Aborder un rôdeur original, gagner HuntCanvas, choisir **intact**, faire le trajet inverse sans sabotage, déverrouiller les portes, entrer dans sa navette : observer **aucune explosion** et rapport intact valide.
2. Gagner un autre abordage, choisir **sabotage**, maintenir la commande réacteur, déclencher le chrono, réparer une conduite et s'extraire à temps : navire détruit **sans prime de capture**.
3. Échouer au retrait intact : le voyage ne reçoit ni prime ni explosion. Échouer au chrono : bilan différent et aucune victoire détournée.
4. Sur escorte coloniale, transport synthétique et rôdeur Bad Blood, comparer une approche furtive accroupie à un assaut bruyant : vrais capteurs, dégâts, renforts et alertes différents.
5. Vérifier la lecture des anciennes sauvegardes V9 (formats stricts à quatre champs) et des nouvelles fins V10, ainsi que le refus des doublons.
6. Vérifier en navigateur 390×844 et 1440×900, clavier, manette, contrôles tactiles, passage de focus et animations `prefers-reduced-motion`.

## Ce qui reste ouvert, sans fausse livraison

Les écrans de retour sont encore des parcours **2D latéraux originaux**, pas la reproduction complète du vrai plan multietage d'un film. Le transfert de l'état précis de toutes les portes, blessures et salles de HuntCanvas vers l'écran de retour, la cabine d'ascenseur multi-ponts et l'IA d'escouade militaire complète exigent de nouveaux chantiers. Les cinématiques de départ et de destruction sont des animations originales, pas des rendus UHD 1:1 des coques historiques. La capture d'un vaisseau, le vol de technologie, les récompenses physiques et le sauvetage Hardcore doivent rester soumis aux vrais systèmes de propriété, d'honneur et de mort.

**QA honnête :** les fichiers sont commités sur la PR #269 et les tests ont été écrits ; ces tests, le typecheck, le lint, le build et la recette navigateur ne sont pas présentés comme verts dans cette réponse. Tant que les jobs GitHub sont en file ou Vercel limité, ne pas fusionner ni annoncer la mise en production.