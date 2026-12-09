# Reprise vocalisations et PHG — V276

Date : 9 décembre 2026. Suite fonctionnelle de V275, déjà intégrée par la PR #298. Cette passe conserve les armes, les captures et les visuels de V275 et complète leur utilisation en campagne. Les paramètres de portée, durée et dégâts sont ceux de La Longue Chasse ; ils ne sont pas présentés comme des mesures officielles de PHG.

## Programmes mimicry durables

Le choix de voix, de déclenchement et de pose du leurre sonore et du piège de capture est maintenant enregistré dans la campagne. Les programmes restent indépendants. Une nouvelle chasse reprend le dernier programme confirmé ; une reprise privilégie également ce programme, puis le checkpoint pour les anciennes sauvegardes. Une relance conserve le choix actif de la chasse. Les appareils déjà lancés conservent leur propre copie de la voix et des réglages.

Une écriture refusée n'active pas silencieusement le nouveau choix. Le panneau affiche l'échec et propose de réessayer. Les écritures suivantes de la campagne réconcilient la tentative précédente avant de continuer. Cela couvre notamment les découvertes, le résultat de chasse, les réglages, l'équipement et les rites de trophée. Un résultat terminal reste disponible tant que son enregistrement n'est pas confirmé. Les références des sections de sauvegarde identiques sont conservées pour éviter de redémarrer un HuntCanvas secondaire lors d'un simple réglage vocal.

Les voix du Congo restent acquises après un retrait suivi d'une autre visite : elles sont retrouvées dans le journal de campagne natif validé, en rejouant uniquement les visites concernées. Des ordres refusés, une archive étrangère ou une version inconnue ne débloquent aucune voix.

## Manipuler les dispositifs

Dans la pause, sous « Programmer les pièges », une liste présente les dispositifs déployés, leur état, leur durée restante et leur voix figée. Elle est aussi accessible lorsqu'un détecteur de mouvement est le seul équipement concerné.

- Approcher un appareil intact et jamais déclenché permet de le récupérer : une charge revient au même emplacement d'équipement, dans la limite de sa capacité.
- Un appareil déjà utilisé peut être neutralisé, sans remboursement.
- Le chasseur doit être vivant, au sol, les mains libres, assez proche et sans obstacle entre lui et l'appareil.
- Une manipulation retire le dispositif et ses événements audio en attente ensemble. Elle ne réinitialise pas le délai de réutilisation et ne permet pas de dupliquer les charges.

Le programme se règle avant le prochain déploiement : voix mémorisée, proximité/armement/appels répétés, puis lancer/sol/corps selon le dispositif. La pose sur un corps reste réservée au leurre sonore et demande une carcasse réelle accessible. Cette programmation est l'adaptation demandée pour La Longue Chasse ; elle ne prétend pas reproduire une interface officielle de PHG.

## Brûlures et visions

Les brûlures déjà causées par les armes de V275 possèdent maintenant un effet visible rattaché à leur statut réel. La pause, le checkpoint, l'extinction, la mort et l'option de mouvement réduit utilisent la même horloge que le combat. L'hydre reçoit l'effet sur la tête réellement affectée, seulement lorsqu'elle est rendue avec son atlas d'hydre.

La signature d'un projectile suit son contenu au moment du tir. Un tir incendiaire City, un plasma, un carreau métallique, un disque actif et un filet ne reçoivent plus la même signature par une simple déduction de couleur. Le plasma hostile du boss conserve aussi sa nature dans un checkpoint. Les flammes chauffent leur zone sans transformer tout le corps ou la végétation en balise technologique.

Ces particules sont des effets procéduraux de La Longue Chasse, sans certification de reproduction 1:1 de PHG.

## The Isles

Les textures corporelles et optiques nécessaires sont transférées avant les passes 3D. Le culling, les couches, la visibilité, les dimensions et la cadence sont conservés. Une perte de contexte WebGL suspend les transferts ; la restauration recharge les textures courantes.

La recette ciblée donne 15 comparaisons de pixels identiques avant/après, avec les mêmes 28 transferts corporels et 12 optiques. Ce résultat valide l'ordre de rendu sur la fixture. Il ne valide pas les seuils de retard réseau V274 des voix et des flashs, qui restent ouverts.

## Preuves et limites

Les rapports complets sont dans production/phg-mimicry-arsenal-20261209/v276/. Le relevé local ci-dessous précède le raccord à la base d'intégration f671886e et vérifie les suites suivantes séparément. Les nouvelles protections de capture Réserve, les parcours de vie et le retour médical de cette base sont conservés ; les preuves obtenues après ce raccord sont enregistrées séparément.

| Groupe | Résultat observé |
| --- | --- |
| Profil, historique, récupération et raccord natif V276 | 25/25 |
| Frontières d'écriture de campagne V276 | 9/9 |
| Effets et signatures V276 | 7/7 |
| Armes, support natif et plasma hostile | 46/46 |
| Régressions mimicry V275 | 62/62 |
| The Isles ciblé | 47 cas distincts réussis après correction du harness ; pas une nouvelle passe groupée des 47 |
| Pixels Canvas des brûlures | 36 vérifications dans quatre visions et cinq familles de projectiles |

Les sept modules que le contrôle TypeScript local a pu terminer n'ont aucun diagnostic. Cinq autres workers ont reçu SIGKILL ; GameClient a été vérifié en syntaxe seulement. Le lint racine et la suite historique complète de navigation du vaisseau ont également été interrompus. Les deux essais du nouveau parcours navigateur natif ont perdu leur renderer avant la première assertion ; aucune capture V276 de ce parcours n'est validée localement. Ces exécutions restent explicitement incomplètes dans leurs rapports.

La CI inclut donc les régressions série, le lint et le typage natif, ainsi qu'un job navigateur avec les assets observés et le vrai HuntCanvas. Ses résultats distants doivent être lus sur la PR de continuation ; les rapports locaux ne sont pas rétroactivement transformés en succès.

Les cinq illustrations PHG produites en V275 restent inchangées et non certifiées 1:1. L'audit Elder/Wrist Launcher est détaillé dans phg-art-v276-20261209.md : les références disponibles ne justifient pas de certifier la géométrie des mécanismes masqués ni de produire un remplacement arbitraire. Aucun parcours complet de campagne, validation de toutes les commandes tactiles/manette ou test réseau complet de The Isles n'est revendiqué ici.
