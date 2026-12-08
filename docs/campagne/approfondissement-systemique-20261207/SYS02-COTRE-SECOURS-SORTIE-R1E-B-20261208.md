# SYS-02 R1E-B — Mission de secours : réservation, équipement, carburant et sortie de cotre

**8 décembre 2026 — lot R1E-B ajouté à la PR #278 (brouillon, non fusionnée, non déployée).**
**État : R1E-B PROTOTYPE CODÉ, tests ajoutés mais CI et QA navigateur non confirmées. Les compléments [R1E-C1 et D1](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md) sont désormais codés en sous-verticales tactiques, sans vraie extraction. R1E-C2/D2/E–I NON LIVRÉS.**

## 1. Position exacte dans le grand système SYS-02

La succession de preuves doit rester :
1. V89/V161 : vaisseau personnel réellement acquis et sa coque identifiée.
2. V159/R1C : voyage, avarie de coque issue du combat, SOS et secteur d'émission.
3. R1E-A : balayage manuel, transmission de balise, puis accusé fondé sur les trois vrais postes du Clan Ship.
4. **R1E-B : réservation explicite d'une mission de cotre, paiement et journal de sortie, propulsion à segments et carburant.**
5. **R1E-C1/D1 : cockpit tactique et procédure de sas codés en prototype. R1E-C2/D2/E–I, à produire : navigation physique et temps, arrimage intérieur, transfert réel, retour des êtres, cargo, remorquage, conséquences et visuels 1:1.**

Un accusé n'est pas une navette ; un cotre réservé n'est pas un cotre arrivé ; un cotre dans la zone radio n'a pas franchi le sas ; aucun corps transféré n'est « sauvé » sans transition vérifiée et retour.

## 2. Premier cotre jouable : fiche originale et limites

L'appareil **« Cotre de secours du clan »** est une création de gameplay *originale provisoire*, pas un modèle canonique NECA/film/comic ni une pièce au pixel près. Il ne devient pas un vaisseau possédé par le joueur.

| Paramètre | Valeur R1E-B, originale |
| --- | --- |
| Classe | Cotre utilitaire du clan, prototype de mission |
| Identité | `clan-cutter-r1eb:{ownerCreatedAt}:{tripId}`, unique par SOS |
| Autorité | Équipage du Clan Ship, signal R1E-A authentifié ; aucun droit de propriété transféré |
| Niveau de service | Prototype 1 (niveau d'accès conditionné par les trois postes) |
| Sièges de passagers prévus | 2, **non encore embarquables** |
| Place médicalisée | 1, **triage non encore réalisé** |
| Soute | 4 unités de cargo, **transfert non encore réalisé** |
| Remorquage | 0 — ne remorque aucun appareil |
| Armement | Aucun armement de chasse attribué dans ce prototype |
| Poussée | 1 segment par ordre volontaire, vitesse réelle/2D non définie |
| Carburant | `2 × max(1, atLeg) + 2` unités, affectées à cette seule mission |
| Coût de mobilisation | 180 marques du clan (valeur d'équilibrage originale) |
| Autorisation | Veille des Astres / Suture Noire / Garde du Seuil présents à leur vrai poste |
| Source d'acquisition | Réservation du service de clan par la radio du joueur ; aucun butin, achat de coque ou recrutement automatique |
| Art | **MANQUANT** : sprites extérieurs, intérieur, profils, découpes, animations, dégâts et SFX |

**Important :** les 180 marques constituent pour cette verticale une enveloppe de mobilisation/carburation. Ce n'est pas encore une simulation de réservoir économique mutualisé du Clan Ship. R1E-C devra raccorder les stocks et les mouvements de flotte réels avant de déclarer la logistique physique complète.

## 3. Parcours actuellement raccordé

- **Réserver** : depuis le poste de route, après accusé R1E-A ; vérification de la coque, du voyage, de l'absence de retour en cours, du trio disponible et du solde réel de `profile.clanMarks`. Une seule écriture pour reçu V159 **et** débit des marques.
- **Décoller** : geste explicite ; pas de sortie du seul fait de la réservation.
- **Voler un segment** : chaque ordre consomme exactement 1 unité, augmente `legsFromBase` et maintient l'identité de mission.
- **Être sur zone** : le capteur affiche que le cotre a atteint la *zone radio*, rien de plus. Aucun sas ouvert, pression simulée ou personne sauvée.
- **Rappeler** : le cotre doit encore parcourir les segments de retour, dans la direction inverse, avec consommation de carburant.
- **Rentrer** : statut final `closed-no-extraction`, sans récompense, sans trophée et sans changement d'emplacement du vaisseau du joueur.
- **Recharger** : le journal d'ordres est relu et vérifié ; impossible de se donner une position, un réservoir ou une propriété arbitraires.

Le carnet `spaceRoutesV159` reçoit le champ **facultatif** `rescueSortieLogR1EB` ; les sauvegardes sans ce champ restent lisibles. Un état non clôturé exige encore la présence du voyage actif. Les anciennes archives R1E-A restent valables.

## 4. Invariants et contrats anti-fraude

1. **SOS = source** : `ownerCreatedAt`, `tripId`, `routeId`, `hullInstanceId`, `atLeg` et `originSystemId` proviennent de R1C/V159.
2. **Radio = autorisation** : une sortie ne peut suivre qu'un R1E-A en phase `acknowledged` pour ce même SOS.
3. **Personnel = provenance** : le reçu de réservation contient le trio et sa révision. À l'import, la révision ne peut dépasser le journal d'opérations et les trois recrutements doivent réellement exister. Une réaffectation ultérieure n'efface pas un fait historique, mais empêche de réserver une nouvelle mission sans personnel disponible.
4. **Argent = campagne** : le solde provient exclusivement du profil actif ; l'UI n'écrit pas elle-même le prix. Pas de deuxième paiement, deuxième cotre ou réservation par un double-clic.
5. **Carburant = comptabilité monotone** : le nombre initial est dérivé de la distance ; seuls les ordres validés retirent du carburant. Aucun plein, aucune réparation ni téléportation depuis l'UI.
6. **Voyage = même coque** : un cotre en mission bloque l'avancée et le retour du vaisseau personnel tant que la sortie n'est pas clôturée, pour ne pas orpheliner l'opération.
7. **Extraction = non faite** : `closed-no-extraction` est une clôture **sans** survivants, cargo, remorquage ou droits de prise.
8. **Sauvegarde = recevable ou refusée** : clés exactes, IDs dérivés, nombre d'ordres borné, ordre des phases et relecture stricte.

## 5. R1E-C — Navigation physique, chronologie et dépense de flotte (À PRODUIRE)

Le prototype de segments ne suffit pas pour l'arrivée physique. Contrat d'intégration :
- Conserver **le même craftInstanceId** et la même balise, et projeter une position `(système, route, segment, fraction, dérive)` depuis le départ du hangar ; mouvement réel par commandes de poussée/freinage, orbite et évitement.
- Prendre la réserve véritable de carburant du Clan Ship et la décrémenter **avant** de valider le départ. Prévoir réapprovisionnement par commerce, fabrication, récupération autorisée ou récompense distincte, chacun avec reçu. Ne pas convertir silencieusement les 180 marques en un plein de vaisseau canonique.
- Exiger une carte de flotte avec coque réellement présente, module moteur, pilote en fonction, place médicale et soute, ou désactiver le décollage. Un cotre indisponible ne peut pas être invoqué sans bâtiment existant.
- Les mouvements du cotre et des autres NPC doivent avancer la véritable horloge de campagne ; alerter sur les fenêtres historiques/compagnons avant un saut irréversible.
- Interceptions de Bad Blood, chasseurs rivaux et dangers d'environnement selon visibilité radio, route et époque. Aucune arrivée « gratuite » si propulsion désactivée.
- Un crash, un retour, une perte d'équipage ou un manque de carburant sont des états sauvegardés, sans reset pour recharger l'écran.

## 6. R1E-D — Rendez-vous, sas et intérieur 2D (À PRODUIRE)

États envisagés : `signal-approach → attitude-match → safe-range → attachment-1 → attachment-2 → pressure-check → equalize → airlock-open`. Chaque état ne passe que si le précédent satisfait collisions, distance, vitesse, axe et intégrité des pièces.

Scène extérieure latérale : cotre, coque endommagée, approche avec zéro contact initial, position des deux sas, grappins séparés, débris et VFX. Exiger une transition réelle vers l'intérieur instancié : coursive de la coque du joueur, sas détruit ou intact, sas secouriste, pont de triage. Pas de transfert instantané en choisissant une réplique.

Échecs : décompression, vent latéral de débris, sas contaminé, mauvais raccordement, panique/captif, attaquant sur la fréquence, coupure d'énergie. Une « cinématique » ne peut pas corriger le mauvais bilan d'oxygène.

## 7. R1E-E/F — Manifeste physique, blessés et cargo (À PRODUIRE)

Créer un manifeste d'êtres **par ID** : joueur, compagnons présents physiquement, acolytes, équipage, captifs, civils protégés, blessés portés, corps et disparus. Chaque transfert exige présence au bon étage/intérieur, action de portage/escorte ou déplacement autonome, traversée du sas et place libre. Vérifier V85/V89 et les choix de recrutement, loyauté et périodes historiques.

Deux places = pas trois passagers. Une place médicalisée = un seul blessé en soin dans la baie, pas une guérison automatique. Le joueur peut devoir prioriser sans que le moteur sélectionne automatiquement la personne « la plus importante ».

Cargo : caisses saisies, caisses arrimées, trophées **réellement prélevés**, armes, biomasks, montures, véhicules, matériel dangereux et éventuelle quarantaine. Le poids, le volume, les droits de prise et la réputation/honneur se vérifient indépendamment. En cas d'abandon : matérialiser les objets/acteurs laissés à bord de l'épave, au lieu de les supprimer du jeu.

## 8. R1E-G/H — Retour, réparations, épaves, remorquage (À PRODUIRE)

La clôture normale n'arrive qu'après désarrimage, retour piloté ou remorqué, entrée au port réel, débriefing et deux registres cohérents (secouriste / navire du joueur). Paiement et soins réels, pas de régénération implicite. Cas de décès lors du trajet, secours tardif ou perte du remorqueur à couvrir.

L'épave n'existe dans le monde ouvert que si ses coordonnées et son identité persistent : coque, avaries, objets non récupérés, vivants restants, pollution, risques et historique. La visite utilise une scène dédiée multi-étages, sortie vers le même secteur. La récupération exige un titre de propriété, une légitimité de clan ou le statut vérifié de carcasse sans ayant droit ; un Bad Blood ne transfère pas automatiquement son vaisseau.

Un remorquage futur nécessite une véritable classe avec traction non nulle, pinces/câbles, pièces de maintien et compatibilité des masses : le cotre R1E-B à `towCapacity:0` ne peut pas accomplir ce travail.

## 9. R1E-I — Personnalisation, loyauté et monde persistant (À PRODUIRE)

- Des compagnons peuvent accepter, refuser ou imposer un détour selon leur histoire ; la loyauté et le rang n'effacent pas leur autonomie.
- Une mission de loyauté peut être perturbée par la disparition de son acolyte, avec successeur/vengeur distinct uniquement selon la chronologie.
- Avant un rite/rang provoquant un saut temporel, afficher quels personnages historiques, contrats et sorties non terminés seront perdus ; exiger une confirmation explicite.
- Décliner dans l'inventaire DEV : coque intacte/endommagée, moteur, pinces, trappes, portes, passerelles, sous-équipements et profils 2D 1:1 pour les appareils réellement référencés. Une création originale doit conserver sa propre direction artistique et ne pas se déclarer adaptation 1:1.
- QA clavier/manette/tactile, lecture d'écran, mise en pause, mode muet, chargement, navigation avec plusieurs zones actives, contrôle des gains XP/honneur après extraction réelle.

## 10. Couverture de test et statut réel

**Dans `tests/space-rescue-sortie-r1eb.test.mjs` (11 cas écrits, non encore certifiés en CI)** :
- Réservation refusée sans SOS/accusé ; frais exacts et paiement unique ; équipage/argent manquants.
- Vol aller avec carburant consommé ; refus d'arrimage implicite et d'ordre impossible.
- Rappel par segments ; retour sans extraction, récompense ni déplacement du joueur.
- Verrouillage de la route du joueur tant qu'une sortie est active.
- Import rejettant identité/propriétaire/frais falsifiés, duplicatas, disparition de la radio ou faux recrutement historique.
- Compatibilité des anciens carnets radio et rejeu déterministe.
- Compaction solidaire des journaux SOS, radio et cotre après 64 signaux : ne conserver aucune référence orpheline ; ancien reçu clos volontairement archivé hors du carnet de jeu.

**Tests bloquants restant à fabriquer** :
- Préparer la vraie mission depuis le Clan Ship et vérifier l'état des NPC dans la scène.
- Rejouer l'achat + sauvegarde dans Chromium/Firefox/Safari, avec clavier, manette et tactile.
- Test en faillite d'écriture (quota, perte de session, conflit archive) : ni débit ni attribution.
- Tester plusieurs périodes de campagne, remplacement historique des équipages et conflit d'opérations.
- Compléter la QA de longue campagne au-delà de 64 SOS avec scénarios import/export et continuité de la chronologie. La compaction basique des journaux liés est codée ; une archive historique externe et navigable n'existe pas encore.
- Captures visuelles comparées aux références, découpe des pivots et validation des animations.

**Définition de fini R1E complète :** au moins une extraction réussie, un échec et un rappel joués physiquement jusqu'au retour, manifestes exacts, économie et horloge persistantes, QA navigateur et assets évalués. **Ce seuil n'est pas atteint.**
