# Réserve V4 — lecture du groupe et conséquences du retour

Ce lot prolonge la présentation figée, les filtres de capture et les sons du lot V3. Il traite deux problèmes observés dans les composants de production : le recouvrement du chasseur par une voile étrangère pendant le largage, et le manque d’explication du sort des individus avant l’embarquement.

## Déploiement d’un groupe chargé

Les noms sont désormais placés dans une couche écran, à une taille indépendante du zoom du territoire. Chaque étiquette est reliée au corps qu’elle désigne. Le sujet focal passe en premier, suivi des soutiens, du paquetage et des proies. Le placement tient compte des silhouettes, des autres noms et des rectangles réellement occupés par l’en-tête, le manifeste et les commandes.

Lorsque l’espace manque, une étiquette devient compacte, puis est omise si elle recouvrirait encore un élément important. Le nom focal reste dans la lecture principale de la séquence et la liste accessible conserve tous les acteurs visibles. Cette limite est observable par `data-deployment-callout-hidden-count` : une vue mobile dense n’est pas présentée comme une séparation complète de tous les membres du groupe.

Une voile ou une coque située devant le sujet focal s’atténue seulement dans le cadre projeté de son corps. Le masque local suit les rotations du corps et du transport ; la voile demeure attachée à son propre passager. La voile du joueur ne s’efface pas. Le calcul utilise les positions, profondeurs et ticks existants. La lecture de cette composition ne modifie ni le manifeste, ni le prochain état de simulation.

Les transports et poussières restent des effets vectoriels originaux. Les passagers, la caisse et le territoire utilisent les ressources natives déjà enregistrées. Ce lot ne constitue pas une nouvelle certification artistique 1:1 de ces ressources.

## Avant l’embarquement

Un dossier nominatif apparaît à proximité de la navette, entre le terrain et les commandes. Son récapitulatif est également disponible dans la pause. La jauge affiche les `extractionTicks` réels, sur les 45 ticks déjà nécessaires au maintien d’Interagir.

| État actuel | Information donnée au joueur |
|---|---|
| Acolyte à terre | Son nom et le risque de retour avec le statut « manquant » en l’absence de secours. |
| Chien ou monture à terre | Ses blessures, selon les conséquences réellement gérées pour ce type de compagnon. |
| Soutien actif | Le rappel physique qui lui permet de rejoindre la navette. |
| Soutien stabilisé en déplacement | Son évacuation après secours. La stabilisation ne prouve pas encore son arrivée. |
| Soutien extrait | Sa présence confirmée à bord. |
| Proie active ou étourdie | Son identité et son absence de sécurisation en stase. |
| Proie capturée | Son maintien en stase et son transfert au retour confirmé. |
| Individu non déployé | Sa situation distincte d’une perte sur le terrain. |

Le joueur peut relâcher Interagir pour interrompre l’embarquement et retourner porter secours. Aucun second écran de confirmation ne remplace le geste existant. Les textes défilent dans leur propre zone lorsqu’un groupe est chargé ; le terrain et les commandes restent disponibles.

Le cas de référence est une blessure réellement produite par une rencontre armée : Ka’rhek est à terre, la proie a été capturée, puis le chasseur revient à la navette. Un départ sans secours le laisse effectivement `missing`. Une stabilisation, suivie de son trajet physique vers la navette, permet son rapatriement mais conserve sa convalescence.

## Bilan individuel

Le bilan réutilise la présentation engagée au départ : rig du chasseur, tenue, gantelet, usure et paquetage. Les acolytes réutilisent leur propre présentation figée. Les sorties anciennes sans `presentationV1` gardent le repli prévu et un libellé adapté.

Le résultat combine le rapport confirmé avec le terrain terminal :

| Résultat affiché | Preuve utilisée |
|---|---|
| Secouru · rapatrié | Stabilisation enregistrée et acteur physiquement extrait. |
| Rapatrié · blessé | Arrivée physique et blessure dans le rapport. |
| Manquant | Identifiant présent dans `missingAllyIds`. |
| Dépose non engagée | Acteur encore en attente de déploiement. |
| Retour interrompu | Absence de preuve d’arrivée physique, sans inventer un statut de rapatriement. |

La convalescence de l’acolyte apparaît séparément de son rapatriement. L’archivage conserve le contrat existant : l’ordre n’est présenté comme réussi qu’après confirmation de l’écriture. Un refus laisse le même ordre disponible à la nouvelle tentative.

## Intégration de la page /dev

La branche principale intégrée contient l’exercice Réserve isolé de la PR #313. La résolution du conflit dans le bilan conserve à la fois la présentation figée et la propriété `temporary`. L’exercice continue d’annoncer un registre temporaire ; il ne promet pas d’écrire les résultats dans une campagne réelle. Le test du retour vérifie ce cas sur le même bilan individuel.

## Préparation des ressources statiques sur Vercel

Le déploiement V3 a compilé Next puis refusé la copie statique finale : 13 486 027 616 octets requis, 12 086 640 640 disponibles. Les deux chemins avaient des identifiants de device différents. Le code ignorait alors le cache de compilation, même si les deux montages pouvaient partager leur capacité sous-jacente.

Le correctif autorise le nettoyage du seul cache Next jetable après compilation lorsqu’une insuffisance est mesurée. Il relit ensuite l’espace réellement disponible à destination. Il ne transforme pas la taille logique supprimée en capacité supposée. Les objets du clone restent conservés lorsque les devices diffèrent ; les protections de chemin, de montage et de symlink restent actives. Si l’espace demeure insuffisant, la copie reste refusée et le journal expose les mesures et la récupération tentée.

Les fixtures valident cette politique de récupération. Le gain réel et la réussite du déploiement doivent être lus dans le journal du déploiement correspondant.

## Preuves

Voir `docs/qa/reserve-continuation-v4-20261210/README.md` pour les commandes, les résultats, les captures et les limites de la recette. Les preuves V3 restent séparées. La nouvelle admission de l’inventaire courant fait l’objet d’un candidat officiel et de deux revues distinctes ; les publications historiques restent archivées avec leurs octets d’origine.
