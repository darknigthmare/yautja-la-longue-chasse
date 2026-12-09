# Prédation Bad Blood dans la chasse native · V3

9 décembre 2026 · suite des quatre rencontres tactiques V2. Les quatre adultes, leurs clans de campagne, leurs itinéraires et les procédures du registre sont des créations originales de **La Longue Chasse**. Les morphologies et pièces modulaires viennent du catalogue existant ; elles ne désignent ni une moralité ni une nouvelle race canonique.

## Intention et entrée

La nouvelle sortie utilise le moteur latéral `HuntCanvas`, un `HuntCustomLevelV1` normal et les armes effectivement emportées par le chasseur. Le joueur Blooded peut approcher un adulte neutre, franchir le passage sans l'agresser ou choisir explicitement une embuscade. Le fait d'ouvrir la fiche ou d'entrer dans le secteur ne crée pas de crime. Le premier **dommage réel et autorisé du joueur**, puis un éventuel dommage létal, produisent leurs faits séparés.

Le panneau V2 possède un emplacement pour `BadBloodNativeHuntV3`. Cet hôte possède le lancement, la reprise, le retour et le rapport. Il présente deux choix avant de monter le terrain : traverser sans autoriser la première frappe, ou autoriser une attaque délibérée. Une reprise conserve ce consentement ; une agression déjà sauvegardée ne redemande pas de qualifier rétrospectivement le coup. Le snapshot initial, l'apparence, l'équipement et les réglages de départ restent stables pendant les autosaves.

Le `MissionId` fermé `volcano-bad-blood` sert seulement d'enveloppe au moteur ; **aucun résultat de cette sortie ne doit être envoyé à `applyMissionResult`**. On ne gagne donc pas la mission du Paria, une preuve d'apprentissage, un trophée de rite ou une gloire de chasse en attaquant ces voyageurs.

## Quatre individus et quatre passages

| Identité | Ce qu'il ou elle fait ici | Situation et aspect natif | Terrain |
| --- | --- | --- | --- |
| **Tharak-Vel** · Garde de Basalte | Revient d'une réparation des relais du col | Adulte de morphologie classique, peau ocre, masque original Cuivre des remparts, plaques City bronze | Trois Dalles, 3 920 px, basalte, plaine de cendres |
| **Sha-Rek** · Sentinelles des Marées | Suit la route des haltes côtières | Adulte de morphologie Feral, peau sable, masque Os gravé, protections Feral | Goulet salé, 4 080 px, sable, falaises côtières |
| **Orvash-Kel** · Porteurs du Basalte | Rentre aux forges par une galerie de maintenance | Adulte de morphologie Super, peau cuivre, masque Entrelacs de forge, plaques Super | Supports fendus, 4 240 px, pierre, massif |
| **Keshra-Tal** · Veilleurs des Crêtes | Vérifie les accès avant le retour d'un groupe | Chasseuse adulte, peau ivoire, masque Voile d'argent, plaques classiques | Bannières usées, 4 400 px, neige, massif |

Chaque niveau possède sa propre identité et son empreinte : quatre plateformes, une montée praticable, trois couverts solides, un passage au sol, une aire de rencontre et une issue physique. Les identifiants de géométrie n'empruntent aucune ancienne zone de campagne. Les quatre niveaux passent `validateHuntCustomLevelV1` avec les contraintes réelles du moteur.

Les recettes d'apparence sont explicites dans `nativePredationAppearanceV3`. Elles réemploient des pièces modulaires valides ; cette composition ne constitue pas un nouveau pack de sprites animés ni une certification visuelle humaine 1:1.

## Première agression et réponse

Les quatre personnes ont une raison d'être sur le passage qui précède l'arrivée du joueur. Aucun duel reconnu, guerre ou mandat ne les désigne comme proie. Leur liaison de masque avec un poste nommé est annoncée avant le choix : le registre n'invente pas un témoin omniscient.

La neutralité s'arrête au premier coup volontaire. La cible défend alors sa vie avec la perception, le déplacement, les obstacles et les télégraphies du contrôleur Yautja natif. Le support technique de la mission du Paria n'autorise ni sa phase de duel ni son autodestruction à se déclencher dans ces scènes. Une cible cachée ne reçoit pas pour autant la position certaine du joueur.

Le module `recordYautjaPredationV2` conserve sa séparation entre embuscade non provoquée, duel reconnu, défense légitime, mandat Enforcer et guerre déclarée. Seule l'embuscade de ces adultes identifiés entre dans les nouvelles affaires.

## Registre, justice et persistance

`SaveGame.badBloodNativeV3` contient une version 3, le propriétaire de campagne, une révision, une sortie active, quatre affaires terminales au maximum, le nombre de retours sans agression et la dernière commande. Une sortie possède l'identité de la personne, son run, la difficulté de départ, l'empreinte du niveau, la résistance maximale, le premier coup, l'éventuel coup létal, le dernier checkpoint natif et le résultat en attente de débrief.

Les faits suivants sont conservés dans **la même écriture de campagne** :

- Première agression : relevé du coup, corps après impact, preuve transmise, mandat et perte d'au plus 120 d'honneur.
- Mort : relevé létal, corps mort, escalade de la même affaire et perte d'au plus 380 d'honneur supplémentaires.
- Coup immédiatement létal : une agression et une mort dans la même transaction, sans doubler une sanction lors du retour.

Les rangs déjà acquis restent conservés. Une fuite, un échec ou un rechargement ne supprime pas le fait enregistré. Une victime morte ne réapparaît pas ; une victime agressée qui survit quitte ce passage sous protection. Un passage paisible reste rejouable.

Les huit affaires de prédation V2/V3 et les trois anciennes affaires de justice tiennent dans les nouvelles bornes explicites du normaliseur. Les preuves et mandats anciens ne sont pas évincés par l'ajout d'une victime. `JusticePanel` et `LifeMemoryV2` conservent le nom des personnes, y compris une mort enregistrée avant le débrief.

### Accord avec le checkpoint natif

Le format du checkpoint reste celui d'`HuntCanvas` ; la V3 vérifie en plus son propriétaire de sortie, son empreinte de terrain, son checksum, sa chronologie, les corps du joueur et de la cible, et le marqueur `checkpoint.badBloodNativeV3` :

```ts
{ runId, targetId, consent, assault, killed, extracted? }
```

La résistance du chasseur adverse ne remonte pas entre deux relevés. Un checkpoint ordinaire ne peut pas créer ou effacer une agression : il doit être cohérent avec le coup déjà enregistré. Les frappes intermédiaires peuvent précéder le dernier autosave ; le coup létal accepte une résistance avant impact inférieure au dernier relevé, jamais supérieure. L'archive fait au plus 192 Kio par payload, et `retryCheckpoint` reste `null` : pas de reprise à un ancien checkpoint précédant le crime.

Le coup spécial est évalué et son état résultant est figé avant l'accusé de sauvegarde. Sans accusé, la scène ne poursuit pas sa simulation et n'annonce pas le fait comme enregistré. Le réessai porte sur le même événement et le même relevé. Après fermeture, l'état durable confirmé fait foi.

Un rapport `success` seul ne prouve ni meurtre ni extraction. Le corps mort doit correspondre au coup létal enregistré ; un retour exige la marque d'extraction native et la présence physique du joueur à l'issue. Le rapport est ensuite consigné séparément. Les données de campagne, trophées, statistiques et preuves des missions normales restent intactes.

### Mort du chasseur en Hardcore

Le consentement d'entrée rappelle la mort définitive si le mode Hardcore a été choisi à la création. Un rapport `failed` ne suffit pas isolément : la santé nulle du joueur et celle de la cible doivent correspondre au checkpoint. La commande `finish` porte `at`, un horodatage réel capturé une seule fois par l'hôte pour ce résultat et conservé au réessai. Il est obligatoire pour constater cette mort ; aucun calcul depuis une date fictive de campagne ne le remplace.

La même transaction enregistre la mort Hardcore, archive la sortie et met `active` à `null`. Il n'existe donc pas de débrief jouable restant verrouillé après la mort. Les quatre lieux de décès `native-predation-nbp-01` à `native-predation-nbp-04` nomment les passages et personnes originaux ; ils ne sont jamais réétiquetés comme la chasse du Paria. Le rapport garde `hunterDiedAt`, et l'import exige sa cohérence avec le registre Hardcore et la dernière commande complète.

Une mort sans agression conserve un voyageur indemne, sans accusation ajoutée. Une personne agressée survivante ou tuée garde son véritable sort et ses preuves. L'écran Hardcore montre le lieu, la personne rencontrée et les actes conservés. Une partie normale conserve son résultat d'échec sans mort définitive ni lésion inventée. Les chasses ordinaires conservent leurs anciens identifiants de décès et leur procédure.

## Accès et limites

Une détention, une vie close, une sortie de mentorat, une autre prédation, une Réserve active, un voyage ou un accompagnement déjà déployé interdit un nouveau départ. Les mêmes contraintes interrompent les frappes/checkpoints en cours ; un retour terminal peut toujours être consigné pour préserver les faits. La libération de l'activité vient du débrief réel, ou de la transaction de mort définitive en Hardcore.

Ce lot offre **quatre rencontres natives dédiées**. Il n'ajoute pas un droit universel d'attaquer tous les PNJ, ne transforme aucun héros unique en cible, et ne modifie pas les duels ou les guerres de clan. Il n'ajoute pas de nouveau membre amputé fictif, de trophée légitime ou de butin automatique à ces rencontres. La chasse physique des Enforcers dans tous les mondes reste un autre raccord ; les dossiers et pressions judiciaires utilisent le système existant.

## Vérification

`tests/bad-blood-native-v3.test.mjs` utilise les vrais modules, les quatre niveaux et les composants d'archive/justice/hôte. **Onze contrôles ont réussi**, avec `NODE_OPTIONS=--max-old-space-size=512` : niveaux et absence de récompense de campagne ; approche/retour paisibles ; agression puis meurtre ; coup immédiatement létal, repli et échec ; identité/consentement/checksum/santé/horloge/extraction ; fermeture et concurrence ; conservation des huit dossiers et exclusion des violences légales ; nom de la victime dans les archives et le tribunal ; consentement de l'hôte avant montage et absence de terrain derrière le débrief ; Hardcore dans les quatre lieux, sans agression ou après agression/mort, et import/export réel ; refus d'une mort étrangère pendant la sortie et maintien de l'ancienne procédure après le retour.

La fixture de checkpoint de ces tests vérifie le **contrat de persistance ciblé**. Elle ne remplace ni le validateur complet d'`HuntCanvas`, ni un parcours navigateur, ni une revue artistique. La qualification de la greffe native et ses preuves sont rapportées séparément par la livraison d'ensemble. Le bundle esbuild garde le vrai code ; seule la classe CSS est substituée pour le rendu serveur des panneaux. La suite justice existante a réussi ses 22 contrôles ; le chargeur historique de la suite V2 a été interrompu par l'environnement et ne fournit pas de résultat comportemental exploitable pour ce lancement.

## Relecture culturelle

- **Référence :** précédent Bad Blood de la V2 ; scène et procédures originales du jeu, relues avec le chapitre culturel et sa fiche de création.
- **Point de vue :** la victime reçoit un coup et dispose de sa propre liaison de masque annoncée ; aucun clan ne sait une position cachée sans signal.
- **Choix individuel :** chacun gardait une route ou rentrait d'une tâche avant l'agression ; le joueur peut laisser ce trajet intact.
- **Geste lisible :** approche neutre, décision de première attaque, riposte, corps survivant ou mort et franchissement de l'issue.
- **Conséquence :** personne identifiée, dossier persistant, réputation et droits, sans crédit attribué à une chasse légitime qui n'a pas eu lieu.
