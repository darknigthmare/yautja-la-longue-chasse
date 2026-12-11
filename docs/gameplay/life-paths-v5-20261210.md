# Parcours de vie V5 — enfance, premières marques et interceptions

## Résultat de ce lot

La continuation de « Vérifier et développer le code » prolonge les systèmes de vie V1–V4 dans trois endroits où le catalogue ne suffisait pas : le choix du passage pendant l’enfance, la preuve personnelle d’un apprenti sur le terrain et l’interception d’un départ après des actes Bad Blood établis. Les changements appartiennent à la PR [#315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315), sur la branche `feature/life-paths-v4-20261210` déjà utilisée pour la V4.

| Volet | Comportement ajouté | Détail et preuves |
| --- | --- | --- |
| Enfance | Deux voies physiques dans les douze sorties ; préparation, portage, météo, perception et partenaire ont des conséquences locales | [Conception](childhood-routes-v5-20261210.md), [qualification](../qa/life-paths-v5-20261210/childhood/README.md) |
| Apprentis | Vingt propositions personnelles, quatre familles de gestes mesurées dans le moteur, retour avec témoin puis marque choisie aux archives | [Conception](apprentice-trials-v5-20261210.md), [qualification](../qa/life-paths-v5-20261210/apprentice/README.md) |
| Enforcers | Sommation, passage jouable, poursuite par les perceptions du capteur, reddition ou capture vivante et fuite liée au départ précis | [Conception](enforcer-pursuit-v5-20261210.md), [qualification](../qa/life-paths-v5-20261210/enforcer-browser/README.md) |
| Continuité | Identité physique conservée après plusieurs reprises, ancien onglet bloqué, import physique validé avant remplacement | [Qualification transversale](../qa/life-paths-v5-20261210/qualification.md), [archives](../qa/life-paths-v5-20261210/archive-boundaries/README.md) |

La base distante de cette passe est `111ff1fa10a9f3375af474022d07180cfe12aaef`, arbre `997da30e5e931e94c164bb858279c627fc4d543a`. Elle contient les deux corrections TypeScript remontées par la CI V4 : les disponibilités de compagnons dans le panneau d’insertion et l’identité native dans le dossier d’apprenti. Le [suivi V4](../qa/life-paths-v4-20261210/ci-followup-20261210.md) conserve les erreurs initiales et la vérification ciblée de ces corrections.

## 1. Grandir dans un terrain qui demande des décisions

Les six foyers conservent leurs lieux et leurs deux sorties. Le départ neuf active explicitement la nouvelle édition du journal d’enfance. Les parties qui ont déjà commencé l’ancienne édition gardent leurs propres règles.

| Foyer | Décision proposée | Conséquence jouée |
| --- | --- | --- |
| Canopée | Éprouver les prises de la ramure ou attendre le calme près du tronc | Le raccord haut dépend de sa préparation ; le passage bas dépend du feuillage observé |
| Désert | Préparer l’ombrière et choisir la halte | La jarre coûte davantage de souffle dans le couloir exposé ; l’ombre permet de récupérer |
| Basalte | Caler la rampe ou prendre les marches | Le dénivelé change le coût du cadre porté ; le relais se rejoint sur sa terrasse |
| Crêtes | Vérifier l’amarrage ou attendre une accalmie | Le repli reste praticable pendant une rafale qui ferme la corniche |
| Cavernes | Orienter les lampes et rejoindre le rebord | Les indices ne sont lisibles qu’à proximité d’une lumière préparée |
| Marais | Sonder les eaux ou choisir les racines hautes | Une attente périme la sonde ; le détour permet de rentrer sans prétendre avoir vérifié la rive |

Le partenaire possède sa propre voie et sa propre position. Au raccord, il attend son signal puis effectue son déplacement. Un ordre ne le téléporte pas auprès du joueur. Les charges, les préparations et les passages utilisés sont relus depuis les commandes effectivement sauvegardées. Une écriture refusée laisse les corps sur leur dernier appui confirmé.

Ces exercices sont des créations des foyers du projet. Ils ne présentent pas une morphologie comme une personnalité obligatoire, ni une coutume locale comme une règle de tous les Yautja. Les fonds et les corps utilisent les ressources existantes ; les supports de route et les petits aménagements sont procéduraux.

## 2. Reconnaître ce que l’apprenti a lui-même accompli

Le dossier de mentorat offre une proposition propre à chacun des vingt apprentis, après ses prérequis de formation. Il présente son intention, sa mission et le geste attendu. Le joueur prépare une nouvelle chasse avec l’apprenti et un second compagnon servant de témoin.

| Famille | Mesure réellement observée |
| --- | --- |
| Approche | Parcourir 280 pixels vers le même adversaire visible |
| Tenue | Garder trois secondes continues face à une menace visible en ordre Tenir ou Couvrir |
| Observation | Regarder le même adversaire deux secondes continues avant sa première frappe |
| Regroupement | Après sa prise, parcourir 160 pixels vers le mentor et le rejoindre à moins de 120 pixels |

La mesure de famille accompagne un engagement personnel : au moins deux frappes de l’apprenti, au moins la moitié des dégâts nécessaires et son coup décisif sur le même adversaire ordinaire capable de combattre. Le témoin doit être vivant, à portée et voir le dernier geste. Le score collectif, un scan du joueur, un boss ou un humain sans défense ne fournit pas cette preuve.

La poursuite de combat a été adaptée pour l’apprenti dont l’épreuve a été acceptée. En ordre Suivre, il peut continuer son engagement contre la même proie encore visible qui fuit après ses premiers coups. La portée est bornée et les obstacles restent actifs. Les autres escortes conservent leurs règles. Aucun supplément de dégâts ou de points de vie n’a été ajouté pour faire réussir le scénario de qualification.

La réussite de mission et l’extraction vivante des deux compagnons produisent un dossier **en attente de cérémonie**. Le retour ne change pas immédiatement son rang. Après les soins nécessaires, le joueur rejoint les archives de la coque où les deux compagnons sont installés et les invite. Les deux corps sont représentés aux archives ; leur avatar n’apparaît pas simultanément dans les quartiers.

Le joueur peut choisir une reconnaissance partagée ou sobre. La réponse reste personnelle au profil. Une marque confirmée passe le dossier à Blooded et libère la place d’apprentissage du mentor, tout en conservant le compagnon, ses enseignements et son histoire. Le report libère l’assemblée sans produire de rang ni effacer la preuve. La présence et la disponibilité des deux invités restent exigées pour la reconnaissance elle-même.

Ces vingt intentions s’appuient sur **quatre familles natives**, sur les cartes et animations existantes. Elles ne constituent pas vingt niveaux entièrement nouveaux ni vingt cinématiques produites. Les signes de reconnaissance sont des usages locaux originaux du projet ; le dossier ne les présente pas comme un rite canonique universel.

### Accès dans le jeu

Depuis la chronique, **Vie, fonctions et alliances** ouvre les dossiers de vie et le mentorat. La proposition de l’apprenti prépare sa mission, puis la triade doit contenir l’individu et son témoin. Le briefing annonce le départ accepté ; le HUD suit les gestes et le débrief signale le retour qui attend sa marque. La reconnaissance finale passe par les archives du vaisseau personnel ou du Clan Ship correspondant à leur installation.

## 3. Faire suivre les actes établis d’une rencontre jouable

La prédation contre les Yautja, les incidents, les preuves et les mandats restent détenus par les systèmes Bad Blood et Justice existants. La V5 ajoute une interception lorsqu’un relais allié a reçu un mandat étayé et reconnaît le départ du joueur. Un simple alignement ou un surnom Bad Blood ne crée pas une accusation supplémentaire.

La sommation expose les actes reçus et propose la reddition ou l’entrée dans le relais. Dans la scène native, Shaal-Keth suit ce qu’il perçoit : vue, thermique, bruits et traces. Il ne connaît pas gratuitement la position du joueur derrière un couvert. La sortie se trouve au seuil droit et demande deux secondes sans contact visuel ou thermique. Les bruits et les traces peuvent encore orienter sa recherche.

La rencontre est une opération de capture vivante. Les coups du capteur neutralisent le joueur ; la protection du dispositif peut être brisée pour provoquer son retrait vivant. Une reddition ou une capture ouvre la détention déjà définie par la Justice. Elle ne clôt pas une vie Hardcore et ne confisque pas l’équipement. Cette scène ne produit aucune récompense de chasse, aucun trophée ou crédit de formation d’apprenti.

La fuite conserve le mandat. Elle fournit seulement un passage pour la chasse ou la liaison qui avait été interrompue. Le reçu est consommé avec l’arrivée ou le voyage réel, dans la même sauvegarde. Un nouvel acte transmis, un autre départ ou une procédure engagée ailleurs ne peut pas emprunter ce passage.

Le terrain est un relais original des routes alliées. Le raccord des chasses concerne les systèmes reliés par les routes de clan typées : Oseris, Nivalis, Cinder, Kaail, Naraka et Serekh. Les autres systèmes ne reçoivent pas artificiellement une garnison permanente. Le raccord spatial concerne les routes de type clan. Une population mobile complète d’Enforcers dans toute la galaxie reste un chantier distinct.

## 4. Reprendre sans perdre la preuve ou dupliquer les récompenses

La reprise d’une chasse renouvelle le jeton du sidecar afin qu’un ancien onglet cesse de posséder la session. Ce jeton n’est plus utilisé comme identité du départ physique. La V5 conserve séparément l’identifiant immuable de l’arrivée et l’utilise pour les preuves personnelles, les retours des compagnons, leurs pertes, les soins et les règlements de contrats.

Les contrôles de propriété restent effectués avec le jeton rotatif avant toute écriture. Un ancien onglet ne peut donc pas publier une perte ou une récompense en empruntant l’identité physique commune. Les départs historiques avec arrivée restent compatibles sans nouveau champ obligatoire. Une ancienne chasse autonome ne reçoit pas une intention d’épreuve ajoutée après coup.

Le véritable menu d’import charge le décodeur physique seulement pour une interception qui possède un checkpoint. Une enveloppe JSON plausible ne suffit pas : le corps et le terrain doivent être restaurables. Après ce chargement, le menu revérifie la sélection, le propriétaire et les données enregistrées avant de remplacer la partie. Une archive associant simultanément une interception active et une chasse ordinaire est refusée.

## Portée de la livraison

Les [résultats de qualification](../qa/life-paths-v5-20261210/qualification.md) distinguent règles, simulation native, callbacks réels et recettes Chromium dans leurs hôtes de test. Les captures sont des images brutes du navigateur. Les ressources existantes ne sont pas déclarées nouvellement produites ou certifiées image par image par cette passe.

L’inspection a conservé un point graphique ouvert : le calage du biomask Berserker de Narek sur sa tête Super paraît décalé dans l’assemblée. Les rapports distinguent cette réserve de la validation fonctionnelle de la présence et du rite.

Cette livraison ne termine pas toute la vie Yautja de la naissance à la succession. Les héritiers, la totalité des rencontres et des sanctions, toutes les étapes de vieillissement, les six foyers en exploration libre complète et de nouvelles cinématiques restent à développer ou à qualifier dans leurs périmètres respectifs. Le lot réalise les raccords décrits ici et conserve les états et les preuves déjà acquis.
