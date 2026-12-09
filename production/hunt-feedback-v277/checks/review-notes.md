# V277 — relectures croisées et préparation des régressions

La relecture séparée du code a vérifié la sélection d’une seule passe par corps, la priorité des mains et outils pendant les rites, l’union des obstacles dans le clip, l’unique consommation du delta de transport, la pause et la préférence de mouvement courante. Aucun défaut supplémentaire de sauvegarde ou de récompense n’a été identifié dans ces chemins. Cette lecture ne remplace pas l’inspection des pixels ni le parcours monté.

La garde du portage vers sa destination complète a été conservée après inspection des anciennes régressions V112 : un joueur déplacé de l’autre côté d’un mur doit lâcher le corps immédiatement, même si la position intermédiaire du suivi reste encore libre. Le contrôle final de 149 tests inclut ce fichier et la nouvelle régression de portage.

Le premier passage consolidé exposait cinq échecs dans la préparation des tests de réattache V275. Cette fixture retirait le crochet sans avancer la gravité, puis supposait que la prise téléportait le corps aux pieds du joueur sans temps de simulation. Le helper `complete('carry')` laisse désormais les ticks natifs de 0,05 seconde rejoindre l’ancre, avec au maximum vingt ticks, puis exige que la prise et l’ancre soient correctes. Aucun reçu, garde, obstacle ou résultat attendu du scénario de réattache n’a été assoupli. Le rapport initial est conservé dans `tests-attempt01.json` ; le rapport final est `tests.json`.

Une seconde relecture du driver monté a fermé deux possibilités de faux positif : le contrôle de préférence exige maintenant un état initial non réduit avec un jet mobile ; celui du demi-tour exige une translation effective dans chaque sens, en plus de la borne de vitesse. Les tableaux d’observation ne modifient pas la simulation. La passe finale montée utilise ces préconditions.

Les tests de rendu et leur inspection ont également imposé l’orientation effective du geste de prélèvement, calculée depuis la position relative du joueur et de la proie. Le simple champ `player.facing` ne suffisait pas à prouver un geste vers la gauche. Le cadre final place le joueur à droite de la proie et exige `fieldwork.facing === -1`.

Les sources de production sont restées gelées pendant les contrôles finaux. Les évolutions de recettes et leurs sorties intermédiaires sont conservées dans les dossiers V277 ; les preuves V275 et V276 ne sont pas réécrites.
