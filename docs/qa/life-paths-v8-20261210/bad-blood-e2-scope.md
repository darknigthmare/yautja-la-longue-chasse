# BB-E2 — diagnostic de portée, 10 décembre 2026

**État : non jouable, non prêt.** Lecture de la branche `feature/life-paths-v4-20261210`, après le lot local V7 `f102ded1`. Ce document ne valide aucune nouvelle fin et n'autorise aucun nouveau déclencheur d'héritage.

## Ce que prévoit la campagne

La bible, section « Fin de la voie Bad Blood », propose BB-E2, **La dernière traque** : défaite dans le duel final contre le chef des Enforcers, ou Viper si le Serpent Clan est ennemi. Le chasseur meurt sans réclamation par le Black Warrior ; son masque est détruit et aucun mausolée ne le reçoit. La section de transmission réserve à cette issue la légende, sans masque. Le contrat existant de `heritageV152.ts` exclut également l'arme.

Cette fin appartient aux issues de l'arc du prototype Warp volé. Les autres issues proposées, BB-E1 et BB-E3, exigent respectivement la victoire contre Spiked Tail et la restitution du prototype au conseil. Les noms, coutumes et conclusions doivent conserver cette attribution à la campagne, sans en faire des règles universelles de la franchise.

## Ce qui existe réellement

| Module | Fonction actuelle et limite |
| --- | --- |
| `app/game/systems/warpEpochsV165.ts` | Catalogue des personnages et choix de l'arc ; le commentaire le déclare « Données seulement ». Aucun parcours du prototype volé ne fournit un reçu de finale. |
| `app/game/WarpEpochsPanelV165.tsx` | Affiche explicitement « Arc du prototype volé — non implémenté ». |
| `app/game/systems/warpModuleBay.ts` | Baie et installation du module Warp. Cette installation ne prouve pas l'achèvement de l'arc Spiked Tail. |
| `app/game/systems/badBloodNativeV3.ts` | Rencontres natives contre quatre victimes adultes originales, actes volontaires, dommages réels et dossier judiciaire. Aucun duel terminal BB-E2. |
| `app/game/systems/enforcerPursuitV5.ts` | Interception originale de Shaal-Keth à la sortie du réseau du clan. Mandats authentiques de capture vivante requis. Issues : fuite, capture, reddition ; aucune mise à mort. |
| `app/game/HuntCanvas.tsx` | La poursuite V5 protège la santé du joueur à 1 et finit par une capture. Casser la protection de l'intercepteur provoque son retrait. Changer silencieusement ces règles en combat mortel contredirait la rencontre annoncée. |
| `app/game/systems/heritageV152.ts` | Le déclencheur `bad-blood-e2` existe, mais `reachable:false`, `transmitsMask:false`, `transmitsWeapon:false`. Aucun scellement public ne peut le rendre jouable. |
| `app/game/systems/successionV6.ts` | `successionSourceGateV6` refuse la transmission depuis une simple inscription BB-E2 : la clôture jouable attestée manque. |

## Contrats à résoudre avant une implémentation complète

1. **Entrée narrative attestée.** Définir et jouer le parcours menant au duel. L'installation du module Warp, un rang, une réputation ou la présence d'un mandat ne valent pas achèvement de l'arc absent. Une rencontre terminale originale accessible autrement changerait le périmètre de la bible ; elle devrait être conçue et documentée comme telle.
2. **Adversaire et issue.** Identifier l'Enforcer qui intervient, les faits qu'il connaît, l'autorité du mandat et le début du duel. Le joueur doit connaître le risque terminal avant de s'engager. Définir aussi la victoire, le retrait éventuel et leurs conséquences ; une victoire isolée ne donne pas automatiquement BB-E1.
3. **Preuve native et reprise.** La mort doit résulter du combat réel, avec session liée au propriétaire et au parcours. La sauvegarde doit conserver le point de non-retour, la scène et son résultat ; une écriture refusée doit suspendre l'action et pouvoir être reprise sans fabriquer de seconde fin. Un bouton de texte ou un compteur de dégâts injecté ne suffirait pas.
4. **Chronique close en mode normal aussi.** Le Hardcore est une règle de création de partie, pas une manière de fermer arbitrairement une partie normale. BB-E2 nécessite son propre reçu terminal, ses validations et son écran de mémoire. Il ne doit pas cumuler mort Hardcore, sacrifice Black God et retraite comme plusieurs fins incompatibles.
5. **Testament antérieur immuable.** Un Elder vivant peut avoir scellé masque et arme avant de devenir Bad Blood. V152 interdit de réécrire ou dupliquer ce testament. Le transmettre intégralement après BB-E2 violerait la fin. Il faut définir une disposition terminale effective, conservant le document historique et excluant effectivement masque et arme, puis vérifier sa cohérence dans la revue de succession, le reçu de transmission et l'import. Bloquer sans explication ou réécrire le passé ne résout pas ce contrat.
6. **Protection contre la réouverture.** `GameClient.tsx` sélectionne actuellement trois écrans de fin. `save.ts` vérifie les successeurs des journaux et la vie retirée. `campaignSlots.ts` refuse le chargement d'un ancien checkpoint après mort Hardcore, sacrifice et retraite. BB-E2 doit rejoindre ces chemins, ainsi que les gardes des activités, sans rendre les archives illisibles.
7. **Héritier et mémoire.** Conserver la mémoire du chasseur et les personnes réellement connues ; ne transférer ni compagnons, ni rangs, ni trophées. Les 100 points d'honneur historiques du contrat V152 exigent une décision explicite pour cette issue, distincte de l'absence de masque et d'arme. Aucun bonus ou décès ne doit apparaître par la seule lecture d'une ancienne sauvegarde.

## Décision pour V8

**Aucune clôture BB-E2 artificiellement accessible n'est ajoutée.** Le chantier immédiat porte sur un défaut reproductible du calendrier : l'identifiant de départ spatial était utilisé comme compteur d'arrivées et pouvait avancer les années après des annulations. Cette correction est indépendante du récit BB-E2 et ne le rend pas jouable.

Une future tranche BB-E2 devra couvrir ensemble l'entrée narrative, le duel, la persistance de la défaite, la chronique close et les dispositions d'héritage. Un changement de `reachable` seul reste insuffisant.

## Méthode et limites de cette lecture

Consignes consultées : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, chapitre culturel et fiche de relecture de `docs/campagne/culture-yautja/`. Les références externes épinglées `custom-engines.md` et `save-systems/SKILL.md` n'étaient pas accessibles via la consultation web lors de cette lecture ; les contrats ci-dessus proviennent des modules et documents locaux. Aucune recette navigateur, simulation de finale, nouvelle image ni validation artistique n'a été effectuée pour BB-E2.
