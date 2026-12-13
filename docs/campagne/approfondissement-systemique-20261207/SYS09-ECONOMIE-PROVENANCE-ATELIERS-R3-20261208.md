# SYS-09 R3 — Économie, provenance et ateliers

**8 décembre 2026 — CONCEPTION ORIGINALE ; non implémentée par ce lot.** Cette extension de [SYS-09](09-economie-provenance-et-circulation.md) relie prélèvement autorisé, transport, stock situé, devis, transformation et remise. Ses quatre filières sont des propositions du jeu ; leurs matériaux, rendements, montants et délais ne sont pas déclarés canoniques.

Code inspecté : `main` au commit **e8ef3b1fafe230ccb0c249ba14b1bea229cba762** ; base documentaire R2 **91fa937784f99a37d298c9b671c59ba928612d41**. Les [règles communes](REGLES_TRANSVERSALES.md), [transferts SYS-05](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md), [règlements SYS-12](SYS12-ARCS-CONSEQUENCES-R2-20261208.md) et [ressources SYS-13](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) restent applicables. Aucun moteur économique universel n'est annoncé livré.

## 1. Audit : ce qui fonctionne déjà, ce qui manque

| Source et symboles vérifiés | Contrat existant | Limite pour R3 |
| --- | --- | --- |
| `app/game/systems/arsenal.ts` — `quoteUpgrade`, `purchaseUpgrade` | Déverrouillage, niveaux 0–2, prix définis et paiement en `clanMarks`. | Pas de stock marchand ni de chaîne d'approvisionnement dans ces fonctions. |
| `app/game/systems/fieldToolsV111.ts` — `quoteFieldToolV111`, `purchaseFieldToolV111` | Outil permanent acheté une fois ; coût actuel de 120 marques. | Ce prix ne décrit pas une disponibilité régionale. |
| `app/game/systems/harvestInventoryV112.ts` — `tryCarrySpecimenV112`, `fieldLoadV112`, `deliverHarvestV112` | Parties identifiées, masse/volume, capacité, retour de rencontre et prévention du règlement répété. | Emport de prélèvements, pas inventaire général de cargaisons ; un retour échoué n'ajoute pas les prises au dépôt. |
| Même module — `startConservationV112`, `workConservationV112`, `pauseConservationV112`, `archiveMountedSpecimenV112` | Étapes payées, gestes manuels, seize travaux actifs maximum ; pause sans repayer ; réserve agrégée. | L'archive conserve espèce/partie, nombre et qualité totale, sans chaque identité individuelle. `repairFieldToolV112` affûte gratuitement : contrat historique préservé. |
| `app/game/systems/hunterCustomizationPersistenceV146.ts` — `planForgeRepairMaterialsV146`, `applyHunterForgeRepairV146`, `planForgeArmorMaterialsV146`, `applyHunterForgeWeaponUpgradeV146` | Vrais devis de matériaux, lots combinés, réparation et améliorations ; devis comparé avant débit. | Les recettes existent déjà. R3 fournit leur provenance future sans créer une seconde amélioration ou remplacer leurs coûts. |
| `app/game/systems/hunterCustomizationV146.ts` — `repairCostV146`, `payRepairFromArchiveV146` | Coût selon l'usure ; débit des comptes et de leur qualité proportionnelle. | Un compte de matériaux ne prouve pas une masse, un objet physique individuel ou une compatibilité industrielle universelle. |
| `app/game/systems/trophyUsagesV147.ts` — `applyTrophyUsageV147`, `exchangeFavorsV147` | Échange explicite : original retiré, provenance conservée, matériaux crédités par clan ou faveur enregistrée. | Aucun stock fini du clan vendeur n'est débité ici ; la dépense des faveurs n'existe pas. |
| `app/game/systems/pathObjectsV158.ts` — `buyMaterialV158`, `applySceneActionWithStockV158` | Achat au quartier autorisé, accès/rang/respect contrôlés ; deux marques l'unité, réserve personnelle plafonnée à 99 ; consommation de scène avec reçu. | Ni présence individuelle du marchand ni réserve finie du vendeur ne découlent du comptoir. |
| `app/game/systems/mobility/ledger.ts` — `mobilityServiceQuote`, `actMobility` | Propriété, révision, coût attendu, réparation/recharge distinctes ; modèle acheté une fois. | Services en marques ; aucune consommation automatique d'un lot R3. `mobility/workshop.ts` fournit une prévisualisation, pas une usine. |
| `app/game/systems/clanLogisticsV108.ts` — `applyLogisticsV108`, `logisticsConservationV108` | Exercice à 600 RAV conservés entre lieux et dépenses, porteurs identifiés, chantier et entretien. | Aucun revenu ni stock de campagne ; RAV sans conversion implicite en kilogrammes ou marques. |
| `app/game/systems/clanSupplyRouteV109.ts` — `applySupplyV109`, `supplyConservationV109`, `migrateSupplyArchiveV109` | Réservation dans le stock réel, étapes livrées conservées, retour du reliquat ; enveloppe V108 retenue lors de la reprise V109. | Adaptation déterminée d'un exercice ; pas migration générique des inventaires de campagne. |
| `app/game/GameClient.tsx` — `purchaseEquipmentUpgrade`, `commitMobility`, `buyMaterialActionV158`, `commitTrophyUsageV147` | Callers qui vérifient leurs contextes et attendent une écriture durable ; le garage exige la présence aux Forges. | Les conditions diffèrent selon le service ; elles ne certifient pas un marchand commun à tous les écrans. |
| `app/game/save.ts` — `writeSaveWithStatus`, `reconcileSaveWrite` ; `clanLogisticsSessionV108.ts` — `createLogisticsSessionV108` | Sauvegarde de campagne et archive d'exercice distinctes, contrôles de concurrence et reprise des écritures incertaines. | Pas de transaction atomique entre ces propriétaires. Le plafond de campagne reste 1 Mio. |

Le [contrat V108](../../v108-clan-logistics-contract.md) décrit un exercice isolé. L'[économie des Isles](../ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md) est une proposition propre à ce mode, sans effet sur la campagne. Les paiements en honneur proposés ailleurs dans la [bible](../BIBLE_DE_CAMPAGNE.md) ne deviennent pas une monnaie R3 : honneur, rang, faveurs, réputation et matériaux restent distincts.

## 2. Branches voisines : déclarations datées, responsabilités conservées

Le relevé des PR du 8 décembre distingue **travail déclaré, non fusionné** et code de `main`. Aucun résultat de ces branches n'a été rejoué ici.

| Branche observée | Déclaration pertinente | Frontière R3 |
| --- | --- | --- |
| [#269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`, ouverte | Acquisitions, propriété, acteurs et ateliers spécialisés ; index de propriété en lecture seule. | Ne pas acheter une personne, doubler un actif ni transformer une découverte en titre de propriété. |
| [#279](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279), `88ca2a3e0a5b97cfd90353a9450bde44624602d1`, brouillon | Brassard de compagnon : trois unités CL7/CL15 à la forge ; réparation déclarée d'au plus 25 contre une unité du même clan, conditions de présence et d'usure. | Recette, durabilité et propriétaire du brassard restent dans cette branche ; aucune deuxième recette R3. |
| [#278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278), `729b3694e3098daefc8399a064b801e4eedfd5ff`, brouillon | Transport du joueur par cotre et réception distincte ; coque personnelle laissée sur sa route ; fret encore ouvert. | Arriver au clan ne rend disponibles ni coque abandonnée, ni atelier personnel, ni cargaison distante. |

Le raccord futur doit comparer les têtes réellement intégrées avant production. Les symboles des JSON renvoient uniquement aux modules inspectés de `main`.

## 3. Une matière, un propriétaire, une histoire

Un lot proposé porte origine attestée, propriétaire, gardien actuel, conteneur, lieu, quantité, unité, qualité et restrictions. **Garder un objet n'autorise pas à le vendre.** Prêt, dépôt, saisie, récupération pour autrui et propriété personnelle ont des droits différents. Une marque de clan est un indice ; son effacement ne réécrit pas le titre.

Une division crée des sous-lots dont les quantités totalisent le parent indisponible. Un mélange conserve ses constituants et leurs restrictions ; fusionner avec du métal propre ne blanchit pas une provenance. Un rejet est un lot déclassé ou un déchet situé, jamais la disparition silencieuse d'une quantité. Les références documentaires ne constituent pas des exemplaires physiques vendables.

L'original d'une prise ne peut simultanément être exposé, découpé en composant et livré contre paiement. Un trophée déjà échangé garde son histoire dans le registre V147 ; il ne revient pas parce qu'une recette consulte cette histoire. Les parties secondaires effectivement distinctes restent utilisables selon leur propre prélèvement.

Les archives anciennes agrégées gardent leurs comptes. R3 n'invente ni numéro de carcasse, ni date d'extraction, ni masse exacte pour leur donner une provenance détaillée. Une recette historique admise reste utilisable ; une nouvelle commande exigeant une traçabilité supérieure peut refuser ce lot et expliquer quelle preuve manque. Aucun reclassement rétroactif en objet volé.

## 4. Boucle d'engagement et transitions

| État proposé | Précondition / action | Effet confirmé | Refus ou retrait |
| --- | --- | --- | --- |
| Reconnu | Examiner lot, droits et interlocuteur | Dossier de besoin ; aucun gain | Origine inconnue : examen ou dépôt, sans vente présumée. |
| Devis | Artisan présent, recette et stocks admissibles | Quantités, qualité, coût, rebuts, destinataire, révisions et échéance logique | Proposition lisible sans prélèvement. |
| Réservé | Accord explicite, capacité et moyens disponibles | Lots, fonds, établi et place de destination indisponibles pour une autre commande | Annuler libère seulement les réservations encore intactes. |
| En travail | Même opérateur apte, poste accessible, étape autorisée | Entrées consommées et sorties intermédiaires enregistrées ensemble | Interruption conserve le travail ; aucun retour magique aux matières brutes. |
| En acheminement | Produit contrôlé, porteur et trajet réels | Même lot chargé ; destination encore distincte | Blocage : attente, détour ou retour du reliquat. |
| Reçu | Destinataire habilité présent, capacité et quantité constatées | Effet local et reçu de cette livraison | Refuser le reste conserve ce reste chez son gardien. |
| Réglé | Remises et prestations rapprochées | Solde exact, clôture des engagements consommés | Litige visible, sans rejouer les parts déjà réglées. |

Le devis mémorise l'identité de la commande, les révisions d'inventaire, l'état de la pièce et le détail du paiement. Un autre client consommant le dernier lot invalide le devis non réservé. Une commande réservée ne change pas secrètement de prix ; une avarie ou modification demandée ouvre un avenant sur le restant, présenté avant engagement.

Un marchand absent, blessé, mort ou parti ferme son service. Un mandataire déjà autorisé peut recevoir une livraison dans la portée de son mandat ; aucun remplaçant gratuit ne possède automatiquement sa caisse. Le départ d'un artisan réserve ou libère explicitement l'établi, sans dupliquer sa présence dans un équipage.

## 5. Stocks, capacités et livraisons partielles

La capacité contrôle séparément masse, volume, nombre de logements et compatibilité. Un objet long peut refuser une porte malgré une masse acceptable. La réserve d'espace ne contient pas déjà le produit ; elle empêche seulement un second engagement incompatible. Portage, dépôt, soute et établi gardent leurs limites propres, pas une capacité globale additionnée.

Les unités V112, les matériaux V158, les unités de clan V147 et les RAV restent distincts. Aucune conversion automatique n'est déduite d'un libellé similaire. Les lots physiques nouveaux utilisent kilogrammes et litres d'encombrement de design ; ces litres n'affirment pas un volume de liquide. Leur raccord aux unités abstraites demande une définition versionnée, sinon il est refusé.

Une livraison partielle précise sous-lot, quantité acceptée, quantité refusée, cause et détenteur du reliquat. Chaque sous-lot reçoit son propre règlement ; le total livré est plafonné par la commande. Le retour ne rembourse pas les marchandises déjà reçues. Une destruction en route retire uniquement le contenu effectivement détruit, laisse une trace de perte et suit les clauses d'assurance ou responsabilité réellement convenues.

La préparation doit garder un dégagement pour récupérer un travail suspendu. Un dépôt saturé n'oblige pas à supprimer une pièce unique : réserver le retrait, changer de conteneur ou proposer une destination admissible. Une sortie d'atelier reste possible même si la vente est refusée.

## 6. Fabrication, interruption et dégradation

Chaque étape distingue **réservation**, **consommation**, **produit en cours**, **rebut** et **livraison**. Le paiement du travail suit les étapes convenues. Dans la filière 01, quatre marques rémunèrent la mise en forme, quatre le montage : avant travail elles restent réservées ; après chaque étape confirmée elles appartiennent à l'artisan. Annuler ensuite ne restitue pas une prestation accomplie.

Avant consommation, retirer la commande libère les matières intactes et les fonds non dépensés. Après consommation, le joueur reprend un produit intermédiaire ou le laisse dans un emplacement nommé. Reprendre le même travail n'exige pas un second paiement ; changer de recette nécessite un nouveau devis qui tient compte de ce qui reste utilisable. Aucun cycle annuler/reprendre ne reconstruit les intrants.

Une panne pendant un geste non confirmé revient au dernier état durable. Une écriture incertaine exige rapprochement avant nouvelle fabrication : le produit n'est ni accordé deux fois ni détruit pour masquer l'incertitude. Une pièce mal ajustée demande une reprise explicitement chiffrée, sans refaire gratuitement toute l'étape.

La conservation dépend d'un état physique et d'un temps logique fourni par son propriétaire. Une fuite, une enveloppe rompue ou une chaleur observée peut déclasser un lot selon sa règle. Fermer le navigateur ne fait pas pourrir une réserve. Sans adaptateur temporel reconnu, la dégradation différée reste inactive. Les produits de soin proposés sont des objets fictionnels de jeu ; aucune recette médicale réelle, procédure thérapeutique ou posologie n'est décrite.

## 7. Marché fini et prix explicables

Une offre dépend d'une personne ou institution autorisée, de son stock situé, de sa capacité et de son budget. Le vendeur peut préférer un matériau compatible, une prestation définie ou les marques existantes. Une faveur V147 demeure un engagement nommé, sans conversion en points universels. Le respect peut ouvrir l'accès ; il ne débite pas l'honneur du chasseur.

Le devis montre base, état, disponibilité, transport et éventuelle remise contractuelle. Une variation apparaît après un fait : réception de convoi, épuisement d'une réserve, demande confirmée ou passage fermé. Revenir au menu ne réapprovisionne personne. Un prix supérieur n'ajoute ni marchandises ni solvabilité au vendeur.

| Réglage original du prototype | Valeur / bornes proposées | Garde-fou |
| --- | --- | --- |
| Offre de la filière 04 | 3 rations contre 2 cellules ; deux tranches maximum | Six rations et quatre cellules identifiées, sans conversion RAV. |
| Valeur de comparaison | Ration 4 marques, cellule 6 ; réglable 1–24 par unité | Comparaison locale, pas tarif universel de la franchise. |
| Variation de disponibilité | Facteur 0,75–1,50 | Révision seulement après événement de stock reconnu. |
| Ajustement d'état | Facteur 0,25–1 ; lot impropre refusé | Qualité annoncée ; aucun reconditionnement qui efface un défaut caché. |
| Prix final indicatif | Borné à 0,25–2 fois la base, arrondi une fois | Arrondir par commande évite un gain par fractionnement. |
| Budget d'achat du marchand test | 40 marques, plage 0–200 | Encaisse physique/comptable bornée ; aucune dette implicite au-delà. |
| Commandes actives du poste test | 2, plage 1–4 | Un opérateur affecté ne travaille pas simultanément ailleurs. |
| Archive R3 de la première aire | Objectif 48 Kio, 128 commandes détaillées | Compacter après règlement sans perdre les reçus utiles ; pas relever le plafond SaveGame. |

Revendre immédiatement au même comptoir dans le même état ne rapporte pas plus que son prix d'achat, frais inclus. Transporter vers un autre marché, anticiper une pénurie ou négocier un lot restent des tactiques admises : le bénéfice vient d'un service, d'un risque ou d'une demande réelle. Les garde-fous ciblent duplication, devis périmé, faux retour et réinitialisation de stock.

Une origine suspecte autorise vérification ou refus commercial selon les droits du poste. Elle n'invente ni condamnation ni saisie universelle. SYS-06 reçoit les faits réellement observés et transmis ; un marchand ignorant une affaire ne la connaît pas par la seule hausse d'un compteur.

## 8. Quatre parcours originaux en six phases

Le [catalogue des filières](SYS09-FILIERES-R3-20261208.json) détaille les états et bilans. Ses quantités sont des fixtures de conception bornées à ces commandes, jamais des dotations gratuites de campagne. Les gestes de travail sont des phases jouées, pas du temps civil.

### ECO09-01 — L'étrier avant le col · 20–30 minutes

1. **Constater.** Un berceau de transport original possède un insert endommagé de 4 kg. Identifier son propriétaire et les 6 kg de métal effectivement disponibles ; l'atelier propose huit marques de service.
2. **Engager.** Réserver ce même berceau, le métal, les fonds et un établi. Choisir acheminement lourd ou deux trajets ; chaque partie conserve son identité et sa quantité.
3. **Former.** L'artisan transforme 6 kg en une ébauche de 4 kg et 2 kg de rebuts. Les quatre premières marques sont réglées ; arrêter maintenant laisse ces produits, sans métal brut recréé.
4. **Monter.** Remplacer l'ancien insert par l'ébauche ; l'ancien insert de 4 kg devient un lot usé distinct. Quatre autres marques sont réglées. Le berceau conserve son ID, ses autres dommages et sa propriété.
5. **Contrôler.** Vérifier l'ajustement au poste et la compatibilité du passage SYS-03. Un défaut suspend l'autorisation de charge ; aucune réparation de coque, d'arme ou de brassard n'est accordée par cette opération.
6. **Remettre.** Le propriétaire reçoit son berceau ; l'ancien insert reste à lui, les 2 kg de rebuts reviennent à l'artisan selon le devis. **Retrait :** reprise du travail confirmé. **Échec :** détour ou livraison retardée, pas convoi restauré gratuitement.

### ECO09-02 — Les charges avant le retour · 20–35 minutes

1. **Demander.** Un poste de soin du scénario autorise quatre cartouches fictionnelles compatibles, sans promettre de guérison. Trouver un lot de précurseur de 2 kg et six enveloppes de 0,1 kg chacune.
2. **Réserver.** Confirmer opérateur, poste, outillage et quatre places de réception. La prestation relève d'un ordre de service déjà financé ; aucun soigneur supplémentaire n'apparaît.
3. **Conditionner.** Transformer le lot en quatre cartouches de 0,5 kg, deux enveloppes vides de 0,1 kg et 0,4 kg de résidu. Bilan : 2,6 kg avant et après, sans charge bonus.
4. **Qualifier.** Contrôler l'intégrité selon la règle fictionnelle. Un lot douteux est isolé ; aucune transformation en médicament réel ni soin déclenché par un simple reçu d'atelier.
5. **Acheminer.** Livrer deux cartouches ; conserver les deux autres dans leur conteneur si le passage se ferme. Le poste ne dispose que des deux effectivement acceptées.
6. **Régler.** Livrer le reliquat ou clore partiellement. **Retrait :** deux cartouches encore portées, sans remboursement des intrants consommés. **Échec :** quarantaine ou retard ; le propriétaire des soins décide seul de l'utilisation, des charges et du patient admissible.

### ECO09-03 — L'objet rendu à son nom · 25–40 minutes

1. **Récupérer.** Extraire une balise gravée originale de 5 kg, avec mandat de garde et contenant adapté. La découverte n'en fait ni un trophée ni une acquisition personnelle.
2. **Qualifier.** Comparer inscription, rapport et destinataire SYS-12 ; l'identité incertaine bloque la vente et permet un dépôt conservatoire. Le propriétaire désigné réserve une gratification de douze marques dans un budget réel.
3. **Autoriser.** Le détenteur du droit accepte une restauration limitée et un lien de scellement de 0,2 kg ; aucun effacement des inscriptions ou souvenirs pour rendre l'objet plus négociable.
4. **Restaurer.** Conserver la même balise, désormais 5,1 kg, et produire 0,1 kg de résidu. Une mémoire détruite reste détruite ; réparer l'enveloppe ne reconstitue pas son histoire.
5. **Présenter.** Vérifier les traces disponibles et préparer la remise au destinataire ou à son délégué habilité. Une copie de lecture conserve sa provenance sans devenir une deuxième balise.
6. **Restituer.** La réception de l'original règle les douze marques réservées une fois. **Retrait :** garde maintenue dans un lieu nommé. **Échec :** paiement suspendu si remise impossible ; aucun bonus de vente, trophée ou mission ajouté à la restitution.

### ECO09-04 — Les vivres de la halte · 20–30 minutes

1. **Comparer.** Le marchand présent possède quatre cellules sèches originales ; le joueur dispose de six rations scellées. Les prix de comparaison rendent le troc lisible sans créer une monnaie nouvelle.
2. **Accorder.** Fixer deux tranches : trois rations contre deux cellules. Réserver les deux côtés et leur capacité ; un devis ancien est refusé si une vente précédente a modifié le stock.
3. **Rassembler.** Rejoindre la table de remise avec les lots réels. Une cargaison abandonnée au SOS ne peut pas servir ; choisir une autre source déjà disponible ou ajourner.
4. **Échanger.** Régler la première tranche seulement si les deux inventaires relèvent du même propriétaire de sauvegarde : trois rations et deux cellules changent de détenteur dans une unique écriture native de campagne avec leur reçu. Sinon, troc indisponible ; aucun effet unilatéral utilisable.
5. **Adapter.** Une rupture de route peut arrêter la seconde tranche. Les trois rations et deux cellules non échangées restent à leurs propriétaires ; renégocier seulement cette part si les circonstances changent.
6. **Clore.** Montrer six contre quatre si tout est reçu, trois contre deux sinon. **Retrait :** première tranche acquise, réservations restantes libérées après vérification. **Échec :** refus de qualité ou capacité, sans stock renouvelé ni disparition de l'échange précédent.

## 9. Présentation et production artistique

Le comptoir présente objet, provenance connue, quantité, état, coût, perte de matière et lieu de retrait. Avant confirmation, l'avant/après distingue stock libre, réservé, transformé et livré. Un refus indique le motif concret : artisan absent, pièce déjà engagée, conteneur trop petit, devis modifié ou réception non confirmée. L'interface ne demande pas au joueur de comprendre les versions techniques.

Clavier, manette et tactile devront proposer sélection, inspection, quantité, confirmation et annulation avec leurs associations natives à vérifier. Les longues listes gardent le focus ; maintien et geste répété disposent d'une option accessible. Fermer la fiche ne valide ni paiement ni fabrication. Les bruits d'atelier sont optionnels, accompagnés d'un état visuel lisible.

**À produire :** comptoir occupé/fermé, balances originales, berceau et inserts entier/usé, conteneurs pleins/partiels, enveloppes scellées et résidu isolé ; gestes d'examen, division, chargement, assemblage, interruption et remise. VFX de travail et d'endommagement suivent l'étape réelle. SFX de matériau, outils et dépôt distinguent succès, arrêt et refus sans son d'achat trompeur. Les gabarits, pivots, prises en main et collisions doivent être vérifiés ; aucun nouvel asset ni résultat artistique 1:1 n'est livré ici.

## 10. Persistance et correction des frontières

Un engagement conserve campagne/contexte, révisions, devis, lots source et dérivés, réservations, étapes consommées, produits intermédiaires, destinations et reçus. Les propriétaires actuels restent autorités ; une vue économique ne détient pas une seconde copie dépensable.

Chez un propriétaire unique, effet et reçu sont confirmés ensemble. Entre propriétaires : réservation source, déplacement admissible, effet **et reçu durables à destination**, accusé, puis clôture source. Après réception, annuler ne restaure jamais le lot à l'origine. Une reprise ne fait que terminer la partie manquante. Pour le troc 04, chaque tranche exige les deux inventaires, contreparties et reçu dans une même écriture native. Des propriétaires de sauvegarde distincts rendent cette tranche indisponible : un dépôt conditionnel resterait un chantier supplémentaire, non fourni ici. Ce protocole est à implémenter, pas une propriété actuelle de `localStorage`.

Une archive future, étrangère ou contradictoire refuse l'opération sans écrasement. Une ancienne partie garde ses prix et ateliers historiques ; aucune dette, disparition de marchand ou pénurie R3 n'est fabriquée au chargement. Les réservations non résolues et originaux confiés ne sont jamais purgés pour tenir un budget. Reprise, import et deux onglets doivent préserver les mêmes droits et quantités.

Les corrections de conception sont précises : enrichir les offres avec de vrais stocks, garder la provenance à travers transformation, réserver les capacités et régler les parts reçues. Elles n'annoncent ni remplacement de la forge V146, ni conversion des RAV, ni économie médicale générique, ni nouvelle monnaie. Les recettes ci-dessous devront prouver ces raccords sur le code effectivement intégré.

## 11. Douze travaux de production

Toutes les lignes sont **À IMPLÉMENTER** ; les dépendances désignent des contrats, pas des intégrations acquises.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS09-R3-01 | P0 | Fixer propriétaires et frontières des stocks | Audit main, R1/R2, têtes voisines | Aucun registre dépensable dupliqué ; V108/V109 et Isles isolés. |
| SYS09-R3-02 | P0 | Lots, divisions, provenance et droits | SYS09-R3-01, SYS-01/06 | Original unique ; somme des sous-lots exacte ; ancienne provenance non inventée. |
| SYS09-R3-03 | P0 | Devis révisés et réservations | SYS09-R3-02, V146/V158 | Stock, état, fonds et capacité revérifiés ; devis périmé sans débit. |
| SYS09-R3-04 | P0 | Marchand, poste et budget finis | SYS09-R3-03, propriétaire des PNJ | Absence ferme le service ; aucune apparition de stock après reload. |
| SYS09-R3-05 | P0 | Étapes de travail et bilan matière | SYS09-R3-02, SYS09-R3-03 | Consommation, produit et rebut confirmés ensemble ; annulation sans remboursement indu. |
| SYS09-R3-06 | P0 | Livraison partielle et rapprochement | SYS09-R3-03, SYS09-R3-05, SYS-02/05 | Destination reçoit une fois ; source clôturée ensuite ; reliquat situé. |
| SYS09-R3-07 | P1 | Filière 01 et raccord réparation | SYS09-R3-05, propriétaire de l'objet | Même berceau, six kg transformés, insert usé séparé ; aucune recette concurrente. |
| SYS09-R3-08 | P1 | Filière 02 et admission au poste | SYS09-R3-05, SYS09-R3-06, SYS-11 | Bilan 2,6 kg ; seules cartouches reçues utilisables ; aucun soin gratuit. |
| SYS09-R3-09 | P1 | Filière 03 et restitution | SYS09-R3-02, SYS09-R3-06, SYS-12 | Droit vérifié ; original remis une fois ; douze marques issues du budget réservé. |
| SYS09-R3-10 | P1 | Filière 04, prix et pénuries motivées | SYS09-R3-04, SYS09-R3-06, SYS-05/13 | Deux tranches au plus ; bénéfice légitime permis ; marché non réinitialisé. |
| SYS09-R3-11 | P2 | Art, contrôles et lecture du comptoir | SYS09-R3-07 à SYS09-R3-10 | États visibles cohérents ; parcours sans son ; revue artistique distincte. |
| SYS09-R3-12 | P0 | Qualifier reprise et douze recettes | SYS09-R3-01 à SYS09-R3-11 | Résultats sur SHA précis ; conflits, anciennes saves et bilans effectivement vérifiés. |

## 12. Recette et statut de livraison

[SYS09-SCENARIOS-R3-20261208.json](SYS09-SCENARIOS-R3-20261208.json) contient exactement douze scénarios **non exécutés** : devis, présence, droits, capacité, interruption, bilan, partage d'original, règlement partiel, panne inter-stockages, budget, temps logique et compatibilité.

La validation de ces documents vérifie structure, liens et sources ; elle ne prouve ni fabrication jouée, ni transaction entre modules, ni comportement graphique. La première intégration devra montrer les quatre parcours avec succès, retrait et interruption, en conservant les quantités, les mêmes objets et les contrats historiques.

## Raccord partiel Flaying Tool — 11 décembre 2026

`SYS09-R3-03` passe à `partially-implemented` pour le sous-parcours de devis et paiement du Flaying Tool aux postes physiques existants. Le devis, l’état de l’outil, les fonds et le propriétaire courant sont revérifiés avant confirmation ; un devis périmé est refusé sans débit. Paiement et commande sont enregistrés dans la même sauvegarde native, puis une reprise rapproche le reçu sans payer une seconde fois.

Les trois postes physiques couverts sont l’Atelier des parures (`deep-forge/forge-service`), l’Échoppe d’équipement (`market-armory/market-service`) et l’armurerie murale du vaisseau personnel actuellement possédé et sélectionné (`wall-armory`). Aucun poste de clan supplémentaire n’est créé par ce raccord.

Preuves propres : [PR 326, source `8782a9898e3e9e8f8746c972a44dd0ea3d005c02`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/8782a9898e3e9e8f8746c972a44dd0ea3d005c02), qualification dédiée de 157 tests Node et parcours navigateur du [workflow de service](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48700772192). Le [raccord de code cumulé `11014c2db38928b0743f797b8121c793ac2b68f9`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/11014c2db38928b0743f797b8121c793ac2b68f9) réunit Forge V2 et le raccord V266 du poignet droit ; sa qualification commune dix lots reste **pending**. Les résultats propres d’un lot ne sont pas attribués à cette révision cumulée.

Les priorités, dépendances et critères d’acceptation du suivi R7 sont conservés. Ce statut partiel ne déclare ni achèvement global de la forge ou du stock par lots, ni validation des douze recettes de ce chapitre, ni validation artistique.

Les réservations générales, le stock par lots, les capacités, la provenance, les matières et rebuts des autres filières ne sont pas fournis par ce service. `SYS09-R3-02`, `SYS09-R3-05` et `SYS09-R3-12` restent ouverts ; leurs dépendances et l’acceptation complète de `SYS09-R3-03` ne sont pas levées par analogie avec l’entretien d’un outil.
