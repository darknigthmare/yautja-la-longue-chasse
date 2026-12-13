# Dépôts régionaux — doses scellées V1

Date : **11 décembre 2026**. Suite du chantier de planètes, sur le journal d’expédition V3 existant. Ce lot ajoute une extension de sauvegarde indépendante ; il ne renomme pas les sorties V1, V2 ou V3.

**Portée historique :** cette fiche décrit le premier transport scellé du source `323774a6`. La [suite de recharge au camp](RECHARGE_AU_CAMP_V1.md) ajoute ensuite l’ouverture explicite d’une dose déposée pour rendre une charge à l’outil Wolf porté. Les affirmations ci-dessous sur l’arsenal inchangé décrivent le transport initial, et non ce nouveau service.

## Parcours du joueur

1. Préparer les doses dans la mallette de la baie de reconnaissance selon son système existant. Le dossier planétaire affiche la quantité réellement possédée et celle déjà laissée dans le camp choisi.
2. Choisir le chargement de traçage et de dissolvant, puis une région et une voie accessibles. La confirmation du départ débite la mallette avant d’ouvrir le terrain.
3. Rejoindre l’abri d’un camp établi. Accomplir sa vérification, se placer sur le même appui et ouvrir la pause.
4. Choisir **Ouvrir le dépôt du camp**, puis **Déposer 1** ou **Retirer 1**. Le panneau affiche les quantités confirmées, la capacité et la conséquence d’un abandon.
5. Fermer le panneau pour retrouver la pause. Un retour réussi par la navette remet le chargement porté dans la mallette. Un abandon ou une défaite le perd ; le dépôt reste en place pour la prochaine visite.

Les deux voies d’une région partagent le même dépôt. Les 120 régions ont des identités distinctes : déposer sur Oseris-VI n’alimente aucun autre camp, corps ou propriétaire de campagne. La création d’un dépôt vide ne fournit aucun consommable.

## Périmètre et règles de quantité

| Emplacement | Règle |
| --- | --- |
| Mallette du vaisseau | Stock existant `fieldSupplyV3`, équipement réellement débloqué, capacité définie par les améliorations et la difficulté |
| Chargement porté | Débité au départ ; lié au même propriétaire, corps, région et run que la sortie |
| Dépôt du camp | Six doses combinées, traçage et dissolvant ; un stock par région établi après confirmation de l’installation |
| Arsenal natif | Inchangé par le transport ; le manifeste scellé ne devient pas une recharge pendant la sortie |
| Retour réussi | Crédit unique des doses encore portées dans la mallette |
| Abandon / défaite | Perte du chargement porté ; dépôts régionaux conservés |
| Suspension / reload | Reprise du même manifeste et de ses quantités confirmées |

Les six places sont une règle originale de conception. Les consommables gardent leurs identités existantes `wolf-trace-syringe` et `wolf-cleaner`. Ce lot réutilise l’abri et les accessoires déjà placés ; il ne compte aucun nouveau sprite ni modèle comme une reproduction 1:1.

Le retrait est borné par la place qui restera réellement disponible au retour : **stock à bord + cargo porté + retrait ≤ capacité de la mallette**, pour chaque consommable. Le dépôt vérifie **stock local total + dépôt ≤ 6**. Les transferts n’augmentent ni les charges de l’arsenal, ni la santé, ni les Medicomps, ni les munitions.

## Présence physique

Le service utilise l’abri de l’objectif `-camp`, à la position actuelle du niveau. Le premier profil est à `x=790`, avec sol `y=624`. La caisse décorative du camp n’est pas le point d’accès. Le domaine exige : camp réellement établi dans le carnet, objectif du camp accompli, checkpoint natif valide de cette sortie, chasseur vivant, au sol, sans grimpe, pieds au même niveau, centre horizontal à 64 unités maximum et ligne de vue libre.

HuntCanvas confirme à nouveau le checkpoint avant d’ouvrir le panneau. Le terrain et son arsenal restent figés selon le départ ; installer le camp ou transférer une dose ne reconstruit pas la scène. Les compteurs du panneau lisent le dernier `save` confirmé, distinct du contrat de départ immuable.

## Sauvegarde et confirmation

L’extension `planetaryCampCargoV1` conserve le propriétaire, une révision monotone, les dépôts par région, le manifeste actif et le dernier reçu d’opération. Le reçu est borné à une opération ; il ne crée pas un historique qui croît à chaque clic. Le journal d’expédition et le codec de checkpoint gardent leurs versions et leurs clés strictes.

Le writer ordinaire vérifie conjointement le journal, le cargo et la mallette. Une modification de cargo doit reproduire un départ, un transfert ou un retour autorisé. Effacer l’extension, reculer sa révision, augmenter les doses sans source, utiliser une autre région ou changer le stock central pendant le transport est refusé. Une version future, un propriétaire étranger ou un manifeste incohérent protège la sauvegarde contre le recours silencieux à une ancienne copie.

Le panneau n’affiche aucune mutation optimiste. Au refus, il conserve la commande exacte, y compris run, révision, consommable, sens et quantité. La fermeture et les autres transferts restent bloqués jusqu’au réessai confirmé. Si l’écriture avait réussi mais que sa relecture avait échoué, le writer reconnaît les octets déjà présents ; il ne déplace pas une seconde fois les doses. Une perte de focus ou `pagehide` garde le camp en pause sans proposer un checkpoint concurrent.

Une ancienne sortie sans extension ne reçoit aucun cargo lors de son retour. Les importations explicites d’archives gardent leur frontière d’autorisation existante ; elles ne sont pas assimilées à une écriture ordinaire.

## Contrôles

La recette de ce lot et ses preuves sont conservées dans `camp-cargo-v1/validation-20261211/`. Les sorties de chaque tentative restent distinctes. Les résultats sont rattachés aux empreintes du source testé ; un succès de la V3 antérieure ne qualifie pas automatiquement ce nouveau raccord.

Les tests de domaine utilisent le vrai moteur et le writer : débit au départ, emplacement physique, capacité, retours, partage entre voies, refus adverses et incidents avant ou après écriture. La recette navigateur emploie les vrais composants du dossier, de l’expédition, de HuntCanvas et du dépôt, sous une campagne de contrôle isolée. Rang, déblocages Wolf et camp historique sont des préconditions déclarées ; ils ne constituent pas une preuve d’acquisition jouée. La marche et les interactions après départ sont natives.

La recette et la CI sont décrites dans [RECETTES.md](RECETTES.md). Le [suivi](SUIVI_IMPLEMENTATION.md) sépare domaine, parcours navigateur, typage, build, inventaire officiel et état de publication.

## Prochaines extensions

Le dépôt libre d’objets, les trophées sous propriétaire unique, les réparations, la récupération d’une charge perdue, les compagnons et les services situés restent à développer. Leur futur raccord devra conserver l’identité et les quantités des biens déjà présents. Le camp actuel apporte un premier transport persistant de ressources possédées ; il ne constitue pas encore une économie locale complète.
