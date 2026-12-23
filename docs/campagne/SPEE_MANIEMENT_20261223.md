# SPEE : le maniement de l'arsenal (23 décembre 2026)

Demande : « équipement utilisation rangement dérangement tir primaire secondaire, idle, visible sur le perso ».

## Ce que le joueur peut faire

| Action | Touches | Effet |
|---|---|---|
| Prendre en main ou ranger | **O** · manette : stick gauche enfoncé + action | Fait défiler : arme principale, arme lancée ou de tir, pistolet, mains libres. L'arme quitte sa place sur le corps et y revient. |
| Second usage de l'arme principale | **Maj + 2** | Jet pour les lances, autre coup pour le reste |
| Second usage de l'arme de tir | **Maj + 6** | Coup tenu en main, ou autre réglage du tir |
| Second usage du canon ou du pistolet | **Maj + R** | Petit réglage, trait unique, traits groupés… |
| Rappel par le bracelet | Le même geste, l'arme partie ou plantée | Coûte 8 de charge. Lances, disques et étoiles seulement. L'arme revient sans blesser. |

- Au doigt, le bouton **Second**, au-dessus des flèches de marche, donne aux trois armes leur autre usage, et « Lourd » devient « En main ».
- Le râtelier indique le second usage de chaque arme.

## Ce qui se voit

- **Dégainer et ranger** : la main va chercher l'arme au dos, à la hanche, en travers du ventre, à la ceinture ou à la cuisse. Les lances télescopiques se déploient.
- **Au repos** : après 3,5 s de calme, un geste propre au type d'arme : lance plantée au sol, hache sur l'épaule, disque qui tourne sur une griffe, voyants du pistolet consultés. Deux gestes alternent. Bouger, ou une bête en alerte, les interrompt.
- **Recharger** : flèche prise au carquois, culasse, cartouche de filet ou poignée armée, selon l'arme et seulement s'il reste des munitions.
- **Porté** : grenades, bolas et filets se comptent à la ceinture.

## D'où viennent les seconds usages

Sources étudiées : fiches du wiki de la franchise et films. Le champ `source` de `data/exoSecond.json` le dit pour chaque arme. Là où rien n'est montré, il porte « Choix de jeu ».

- **Montré ou décrit** : disque et étoile tenus en main pour trancher, disque rappelé par un bouton du bracelet, puissance du canon réglable, filet surchauffé, masse tournoyée, pistolets qui tirent plusieurs traits, deux canons d'épaule.
- **Choix de jeu** : notamment fléau de bolas, coups de crosse, deux flèches, grenade posée, et tous les chiffres.
- **Extrapolé** : le rappel de la lance reprend celui du disque.

## Technique

- Règles : `exoSecond.ts` et `exoHunt.ts`. Gestes : `exoHandling.ts` (temps) et `ExoHandPoses.ts` (poses). Les gestes ne changent rien aux règles, un test le vérifie.
- Rien de nouveau n'est sauvegardé.

## Limites

- Les modèles des armes n'ont pas été refaits dans ce lot : leur affinage sur plusieurs références reste à faire.
- Équilibrage non joué par une personne. Sons de synthèse non écoutés.
- Tous les seconds usages sont testés dans les règles ; seule une partie a été regardée à l'image.
- Les gestes sont communs à un type d'arme, pas propres à chaque modèle.
- L'arme au repos peut traverser le corps ou le décor.
- Aucune mesure sur vraie carte graphique ni téléphone.
