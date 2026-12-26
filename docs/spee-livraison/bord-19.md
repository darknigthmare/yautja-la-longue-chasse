# SPEE 19 · Travailler sur la coque en vol

## Confier les réserves

Prends le **Vaisseau-mère**, désactive la poussée rapide et choisis **Passerelle à pied** en vol libre. La relève garde la trajectoire. Tu peux te déplacer pendant un saut mais la sortie extérieure attend la fin du transit.

Dans les **Quartiers**, sélectionne **Confier les réserves à l’intendance**. Le quartier-maître privilégie les plaques, les soins puis les cellules. Il puise dans le fret des comptoirs pour maintenir deux plaques, un soin et une cellule dans les casiers. Après huit secondes de trajet, il vérifie à nouveau les quantités avant chaque retrait. Tu peux lui retirer cette autorisation.

Lorsque les casiers le permettent et qu’il manque un renfort, le quartier-maître en commande un aux machines. Il garde au moins une plaque pour le premier quart. Une fabrication déjà lancée se termine même si tu suspends l’intendance. Le quartier-maître se repose quatre secondes après chaque livraison et trente-six secondes toutes les trois tâches. Le mécanicien suit la durée de la fabrication. Ces deux rôles et la relève fonctionnent en autonomie dans leurs tâches respectives. Le joueur décide des affectations, des cérémonies, de l’ouverture du sas et des réparations.

## Régler les ailes

Aux **Machines**, essaie successivement **0,38 g**, **0 g** puis **1 g**. Utilise **Espace** pour t’élever et **C** pour revenir au sol. À zéro g, relâcher la touche conserve l’élan. Regagne le sol avant d’utiliser un poste. La poussée reste bornée par le plafond. Le sas, le caisson et la coursive centrale gardent leur appui. Ce réglage local ne modifie ni la gravité des planètes ni le mouvement du vaisseau.

## Sortir et revenir

1. Si nécessaire, donne une plaque au mécanicien. Attends que l’étagère indique un renfort. La première fabrication prend quatorze secondes.
2. Mets le masque et décompresse le **Sas**. Une fois la pression à zéro, passe au **Caisson**. Pose le joint de secours avec le premier renfort. Choisis **Sortir sur la coque**. Le passage par la trappe relie directement le caisson au pont de maintenance.
3. Depuis la trappe, avance onze mètres jusqu’à l’anneau ambre. Arrête-toi. Presse **E** pour aligner l’optique. Garde moins de 1,9 m de distance et au plus 0,35 m/s pendant trois secondes. Si tu quittes cette zone, recommence.
4. Suis la flèche vers le **Bouclier**. Presse **B** pour libérer les semelles. Monte à trois mètres avec **Espace**. Le vol sans appui conserve l’élan. **Maj** freine, **H** stabilise, **C** descend. À moins de cinquante centimètres du pont, **B** permet de se raccrocher. **V** alterne la caméra et la vue du masque.
5. Le troisième relais dessert la **Propulsion**. Quand les trois anneaux sont turquoise, la durée de fabrication passe à dix secondes. Si le vaisseau est endommagé, l’affichage indique le circuit concerné. Sur son relais aligné, presse **E** avec un renfort en réserve. La pièce est débitée seulement après confirmation de la réparation de l’avarie du porteur.
6. Reviens à la trappe avec **E** à moins de 1,6 m, ou presse **R** ou **X** pour le rappel. Rejoins le sas, repressurise, puis retourne à la passerelle. **E** devant la table rend les commandes.

La combinaison dispose de 150 secondes d’air par sortie. La longe de 19 m supprime seulement la vitesse qui tendrait à l’étirer davantage. À huit secondes d’air, le rappel prend la main à 5 m/s. La position, la vitesse, les semelles, le temps d’air, les alignements, le rappel et le travail en cours sont sauvegardés. La sortie reste limitée au pont dorsal, hors des sauts.

## Contrôles et références

Le scénario `scripts/qa-spee-coque.mjs` enchaîne pilotage, intendance, gravité, sas, alignement, reprise hors du vaisseau, affichage étroit et retour au poste. Les tests de `spee-clan-watch` contrôlent aussi les trois relais, les transferts, la consommation d’un seul renfort et le rappel d’urgence.

Pour les intentions, voir [vie à bord](../spee/SPEE_Vie_Bord_V77.md), [intérieurs](../spee/SPEE_Vaisseaux_Interieurs.md), [activités embarquées](../spee/SPEE_NMS_Contenu_Vaisseaux_Interieurs_V120.md) et [économie](../spee/SPEE_AAA_Economie_Transactions_V120.md). Les repères SHL-01 à SHL-10, SHIPINT12-12 à 19 et 24 et ECON12-01 à 05 guident ces mécaniques. La dorsale, les durées et les postes sont des créations du jeu. Voir la [relecture culturelle](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).
