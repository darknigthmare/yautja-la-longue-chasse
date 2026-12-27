# SPEE 17 · Le quart du verrou

## Chemin à pied

Dans le hangar, ouvre **Plan du bord**. Chaque nom indique la distance à vol d’oiseau. Le guidage à pied calcule un trajet dans la coque occupée, passe les portes et contourne les obstacles. Pour reprendre la main, marche, tourne la caméra ou appuie sur **Arrêter**. Le guidage ne commande aucun vol.

Depuis le hangar, traverse la salle des trophées. Dans la coursive suivante, l’aile de l’infirmerie mène aux quartiers. L’aile opposée dessert la forge puis la soute. Continue tout droit pour trouver le cercle du retour dans la grande salle.

| Poste | Action | Condition et conséquence |
| --- | --- | --- |
| Quartiers | Prendre le premier quart | La consigne concerne le verrou de la soute. Le repos recharge aussi le masque et restaure le souffle du chasseur des mondes lointains. |
| Forge | Façonner la bague | Le premier quart doit être ouvert. Une seule plaque est prélevée. L’atelier existant reste accessible. |
| Soute | Ajuster la bague | Une bague forgée est requise. Elle devient visible sur le verrou. |
| Cercle du retour | Présenter puis graver | Le témoin approche pendant cinq secondes de jeu. Confirme au même emplacement, ou reprends la pièce. |
| Infirmerie | Recevoir des soins | Un pansement de la réserve est consommé si le chasseur a besoin de soins ou de matériel. |
| Soute | Ravitailler le clan | Transfère la cargaison commerciale dans les réserves libres, au maximum douze par catégorie. Le surplus reste à bord. |
| Soute | Recharger | Une cellule rend 25 points de réserve de vol si la jauge est à 75 ou moins. |

Deux membres d’équipage circulent entre les postes sur un cycle de trente secondes. Leur position se déduit de l’heure de simulation sauvegardée. Le témoin suit la présentation en cours. Ces routines locales n’autorisent ni l’engagement d’une dépense ni le pilotage délégué.

## Témoin et provenance

Les pièces acceptées sont la bague du premier quart, un rapport rendu sans retrait, une livraison enregistrée ou une prise admissible déjà exposée. La prise doit avoir une valeur positive, une date de collecte et une date d’accrochage. Seuls les styles ordinaire, duel et approche furtive sont retenus. Le registre conserve l’identifiant de naissance, y compris si l’animal a migré. La présentation est vérifiée à nouveau lors de la gravure. Si la pièce a disparu, seule la reprise est proposée.

Le registre conserve jusqu’à 128 identifiants distincts. Aucune inscription n’est effacée pour en accepter une nouvelle. Le plan affiche les traces, la plus récente en tête. Au cercle, **Revoir** rappelle le témoin. **Quitter le souvenir** clôt la scène. La relecture ne réattribue aucun honneur, ne déplace aucune prise et ne change pas la date de la gravure. En pause, le temps du témoin reste arrêté.

## Comptoirs

Après l’amarrage, entre dans la station avec **I**, rejoins le comptoir puis ouvre-le avec **E**. La première ouverture ou livraison initialise 28 crédits commerciaux. Les plaques, pansements et cellules occupent ensemble huit places. Le scellé d’un contrat de fret reste distinct et ne peut pas être vendu au détail.

Chaque quai enregistré tient trois stocks de 0 à 48 unités. Un relais procédural utilise les réserves d’un de ces treize quais. Toutes les 120 secondes de simulation, une marchandise gagne deux unités, une autre en perd une et la troisième reste stable. Les périodes écoulées sont appliquées ensemble à la consultation. Le prix d’achat dépend de la tranche de six unités et du type de marchandise. La revente de la dernière unité achetée coûte deux crédits si rien d’autre n’a changé. Le meilleur acheteur indiqué est une estimation au moment de la consultation.

La livraison d’un scellé ajoute les unités au stock correspondant dans la limite de sa capacité. Elle ajoute aussi un crédit par unité, en plus du bon de recharge existant. Les crédits commerciaux sont plafonnés à 9 999. Le montant et la disponibilité sont recalculés à chaque action. La [feuille Comptoirs 17](SPEE-17-suivi.xlsx) reproduit les 39 cotations du premier accès sans livraison préalable.

## Capsule

Choisis une mission compatible avec la capsule. Au largage, **E** libère la charge. **V** alterne la vue de poursuite et le siège derrière les vitres des deux portes. Les flèches orientent le regard. **Espace** demande une descente lente, au plus 12 m/s une fois le freinage effectué. **C** demande la descente rapide autorisée. Sur Terre, les propulseurs supérieurs aident à plonger. Dans le vide, le régulateur emploie déjà la poussée disponible. La vitesse reste contrainte par le milieu et la distance de freinage. **X** prépare l’extraction dès le contact si le passage est libre.

L’axe vertical reste celui de l’aire de pose validée. La commande laisse le freinage terminal et l’escorte à l’assistance. La capsule ne permet pas de choisir une autre zone en déviant latéralement.

## Origine et validation

La géométrie des nouvelles ailes et la coutume du premier quart sont des créations pour ce jeu. Les trois rôles réemploient les corps articulés du projet. Les salles ne constituent pas un relevé du décor d’un film. Les fiches de recherche sur les supports ne prouvent ni les dimensions d’un support ni un rite.

- Cahiers concernés dans le dépôt du jeu — [vie à bord](../spee/SPEE_Vie_Bord_V77.md), [trophées](../spee/SPEE_Trophees_Ceremonies_V95.md), [intérieurs](../spee/SPEE_NMS_Contenu_Vaisseaux_Interieurs_V120.md), [transactions](../spee/SPEE_AAA_Economie_Transactions_V120.md) et [QA-047](../spee/SPEE_Validation_Ingame_V108.md).
- [Revue des supports du décor](https://github.com/darknigthmare/Yautja_Base/blob/efd7122041dde17f7f68a33bbed97c21a0a713d9/data/research/customisation-environment-trophy-supports.20261218.json) et [inventaire des sources de la salle des trophées](https://github.com/darknigthmare/Yautja_Base/blob/efd7122041dde17f7f68a33bbed97c21a0a713d9/data/research/predator2-trophy-room-audit-01.json).
- Les extensions de sauvegarde `watch` et `charts.exchange` sont facultatives. Conserve une copie exportée avant de retourner à une version antérieure. Le format strict antérieur peut refuser les nouveaux champs.
- Les contrôles se trouvent dans `tests/spee-clan-watch.test.mjs`, `tests/spee-station-interior.test.mjs`, `tests/spee-deployment-world.test.mjs` et `scripts/qa-spee-bord.mjs`. Pour le parcours à pied, passe à ce dernier le chemin du fichier autonome SPEE.html.
