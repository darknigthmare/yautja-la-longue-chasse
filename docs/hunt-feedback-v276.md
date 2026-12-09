# Chasse V276 — appuis du médicomp et anciennes suspensions

## Point de reprise

Cette passe poursuit la V275 publiée dans la
[PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290),
au commit `0dbc7535cd4a27638b43feaf4cd1d031911ecc72`.
Son arbre est identique à celui du commit local préparé `34d2ba9` ; la
publication par la connexion GitHub a seulement changé les métadonnées
du commit. Les preuves V275 restent intactes.

## Poser les pieds avant d’ouvrir le médicomp

Une vraie séquence de course, relâchement puis soin conservait l’inertie
horizontale du joueur. Le soin était accepté, mais le personnage avançait
encore de 2,017 unités monde pendant le premier pas, puis de 6,606 unités
au total sur seize pas de simulation. Les appuis et les mains du rig
suivaient ce glissement pendant l’ouverture de la trousse.

`playerHeal` annule maintenant cette inertie lorsque le nouveau soin ou sa
reprise est effectivement accepté, avant le déplacement du même pas.
Les deux pieds restent stables. Un soin refusé pour mouvement maintenu,
santé pleine, absence de charge ou réinitialisation ne freine pas la course.
L’appui sur la commande pour interrompre un soin actif garde son comportement.

La durée restante d’une dose engagée, les phases, la santé restaurée et les
sons sont conservés. Le mouvement vertical et les collisions continuent
d’être calculés. Le test d’appuis utilise un sol fixe et ne prétend pas
couvrir les plateformes mobiles.

## Conserver l’histoire d’une ancienne attache

Une ancienne sauvegarde pouvait contenir une carcasse encore suspendue,
avec acteur, crochet et reçu cohérents, mais sans l’indicateur optionnel
`hung`, ou avec cet indicateur à `false`. Cette trace était admise au
chargement. Quand le support disparaissait ensuite, le corps retombait
correctement, mais sa prochaine sauvegarde était refusée : le reçu de
suspension n’avait plus d’état historique correspondant.

Après validation du propriétaire, des formes, des reçus et des spécimens,
la copie d’une ancienne attache admise reçoit maintenant `hung = true`.
Cette normalisation conserve un fait déjà prouvé par l’attache et son reçu.
Elle n’ajoute aucun événement, prélèvement ou effet d’honneur. Elle ne crée
pas non plus d’horodatage de suspension, qui relancerait artificiellement
le balancement ou le saignement.

Le test traverse les fonctions natives : chargement de la trace ancienne,
retrait du support, chute du véritable acteur, capture et aller-retour JSON
du registre, récupération puis suspension au nouveau crochet. L’acteur,
le crâne déjà prélevé, les analyses et les reçus restent uniques. Les traces
sans reçu, sans attache vérifiable ou avec une géométrie altérée restent
refusées. La libération des anciens corps effacés est conservée.

## Contrôle du rendu et portée des preuves

Le diagnostic du composant monté conserve séparément les arrêts Chromium
observés en V275 et les mesures de rendu de V276. Une accélération d’un
compositeur isolé ne suffit pas à démontrer une amélioration de l’écran
complet. Les conditions de navigateur, les changements propres à la recette
et les résultats sont consignés dans les
[preuves V276](../production/hunt-feedback-v276/README.md).

Les tests de cette passe n’ajoutent ni ressource artistique ni règle
narrative. Les gestes, trophées et sprites restent ceux du jeu. Aucun build
complet, parcours intégral de campagne ou contrôle artistique plan par plan
du film n’est déduit des tests ciblés.
