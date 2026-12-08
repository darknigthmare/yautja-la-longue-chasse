# SYS-02 R1E — Sauvetages interstellaires, remorquage, évacuation et épaves visitées

## Point courant — 8 décembre 2026

**R1E-H — [retour vers la coque après réception au clan](SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md)** ajoute une expédition après un reçu E durable. Sa réservation débite **180 marques sur le solde courant**, avec trois spécialistes réellement disponibles et une coque personnelle d’intégrité **strictement positive**. Elle utilise le même cotre et conserve son intégrité, l’ancien journal E, le SOS et les avaries de la coque. Le joueur parcourt les seuils inverses du clan au cotre puis du cotre à sa coque ; la reprise du voyage personnel attend la confirmation du retour du cotre vide. Le journal H demeure dans V159.

Le [contrat F2](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) paie au contraire la visite et son retour **avant le premier départ**, pour 180 marques supplémentaires ; son retour déjà financé reste possible à solde nul. H ne convertit pas une ancienne réception E en F2 : un solde courant insuffisant refuse la nouvelle réservation sans modifier la campagne. Une coque à 0 % refuse également H ; ce trajet n’accorde aucune réparation, santé, cargaison ou capacité de remorquage.

**Le périmètre global reste partiel.** Les coques à 0 %, le remorquage, les épaves visitables, les autres passagers, les blessés, le cargo, le temps de campagne partagé et la production artistique restent ouverts. Le bilan H distingue ses preuves locales des constats historiques ci-dessous ; aucun résultat de ces bancs isolés ne qualifie à lui seul un parcours intégral de `GameClient`, la CI distante ou un déploiement de production.

## Repères historiques du 8 décembre 2026

**Avenant F2 initial :** [transport du chasseur, accueil au clan et retour vers sa coque](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md). Après l’embarquement F1 attesté, 180 marques supplémentaires préparent le passage au Clan Ship, une recharge unique et le retour vers la même coque, y compris à solde nul. Le joueur peut marcher dans les salles du clan et consulter ses dossiers ; sa coque, ses dégâts et sa route restent en place. Les trois spécialistes sont réservés jusqu’à la dépose du joueur dans sa coque et au dernier retour vide du cotre. Cette tranche reste partielle : aucun soin, autre survivant, cargo, remorquage ou épave visitable n’est accordé. Ce point initial rapportait **16 tests ciblés F2** réussis et laissait la validation consolidée et la recette navigateur à finaliser ; leurs résultats ultérieurs figurent dans le bilan F2 lié. La [matrice QA](SYS02-MATRICE-QA-R1-20261208.csv) comptait alors **112 scénarios**. Ces nombres conservent leur périmètre historique.

**Avenant E :** [passage du joueur et réception au clan](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md). Le joueur seul peut marcher jusqu’au cotre, rentrer et débarquer, sans déplacer sa coque. Le raccord F→E est exclusif. À ce stade, le retour ultérieur vers la coque, les blessés, les compagnons et le fret restaient ouverts ; les limites de ce lot ne décrivent pas les ajouts H ultérieurs.

**Bilan historique de continuité :** [continuité des coques et validation Chromium](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md). Les contrôles navigateur y ont été exécutés dans un harness isolé ; les vrais transferts physiques restaient à produire à cette étape.

**État historique avant ces prolongements : R1E-A radio codé ; [R1E-B cotre, réservation et vol segmenté](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md) ajouté à la PR #278 en prototype, CI non confirmée. Les sous-verticales [R1E-C1/D1 — pilotage 2D et procédure de sas](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md) sont codées en prototypes, CI et navigateur alors à confirmer. La spécification R1E-C2/D2/E–I de secours réellement physique reste À PRODUIRE dans son périmètre complet.**

**8 décembre 2026 — spécification initiale de la mission physique complète, NON implémentée par la seule rédaction de ce dossier.**
**R1E-A code déjà une [console de triangulation et accusé de détresse radio](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md) sur PR #278. Cela ne déplace encore aucun secouriste, vaisseau, passager ni pièce.** À traiter pour les étapes physiques ultérieures, après validation de R1B/R1C/R1D-M, sans créer de nouvelle sauvegarde hors V159.

**Avenant F1 :** [intervention intérieure et embarquement réversible](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md). Le secouriste et le joueur parcourent les salles, franchissent les portes à proximité et peuvent passer temporairement dans le cotre. Le repli les remet dans leurs coques avant le retour sans extraction. Cette tranche ne clôt pas la mission physique complète définie ci-dessous.

## 1. Objet : une détresse ne signifie pas un sauvetage

La route SYS-02 R1C peut désormais enregistrer un appel de détresse lorsque l'intégrité est critique, dans les emplacements du trip et de l'historique V159. Ce signal n'est pas une navette, un équipage ni une récompense. Le système R1E devra transformer un appel en une chaîne d'actions **prouvables, visibles, interruptibles, rejouables après fermeture et compatibles avec le temps de campagne**.

Toute résolution devra distinguer au minimum :
- l'état du signal (émis, capté, triangulé, reconnu par une faction, ignoré, brouillé) ;
- l'identité du secouriste et de sa coque, son propriétaire et ses véritables droits de mission ;
- la disponibilité du pilote, équipage, médecins, emplacements de passagers, baies pour montures et cargo ;
- le trajet du secouriste jusqu'à l'emplacement **de route et de segment** où se trouvait la coque, puis la dernière dérive connue ;
- l'état de la coque en danger (systèmes 0 %, pression, feu, contamination, sas fonctionnels) ;
- le transfert réel des personnes/objets, et le retour du secouriste à une destination accessible ;
- le traitement de la coque laissée sur place (épave, coque remorquée, perte définitive, prise contestée).

Aucune des étapes suivantes n'est considérée comme jouable par la seule rédaction du présent dossier.

## 2. Contrat de mission : 13 phases et leurs points de reprise

| Phase | Déclencheur/action | Preuve obligatoire | Sortie |
| --- | --- | --- | --- |
| 00 — balise | SOS R1C sur route V159 | tripId, coque, segment, intensité, signal et propriétaire | signal émis mais non reconnu |
| 01 — réception | une faction proche capte la fréquence | portée/communication, temps de monde, acteur/faction capable | dossier d'interception éventuel |
| 02 — décision | assistance clanique, navire neutre, demande de prix ou refus | réputation, droit d'approche, époque, éventuel mandat | acceptation réelle, pas téléportation |
| 03 — préparation | équipage de secours réellement disponible, navire, moyens, médical | manifeste, carburant/soutien, capacité et dock de départ | départ autorisé ou refus |
| 04 — sortie | navette/quai, propulsion et désamarrage | lieu exact, personnel embarqué, cargo, licence de coque | route de secours engagée |
| 05 — navigation | rejoindre le secteur du signal et suivre la dérive | segments parcourus, rencontres, opposition et avaries | trace localisée ou perdue |
| 06 — interception | approche, identification, contre-signature, éventuelle embuscade | distance de sécurité et ID des deux coques | corridor d'approche valide |
| 07 — arrimage | grapples, pinces, sas ou navette | stabilisation des deux coques, axes, pression, collision | embarquement secouriste autorisé |
| 08 — reconnaissance | explorer ponts physiques et lire l'état des personnes | positions, portes, fuite de pression et scènes instanciées | plan d'évacuation réaliste |
| 09 — triage et cargo | prise en charge / portage / choix de priorités | état vital, consentement, nombre de sièges, objets réellement chargés | manifeste de retour figé |
| 10 — départ | désamarrer et reculer à distance sûre | sas fermé, personne/objet physiquement transféré, attache libérée | départ confirmé une fois |
| 11 — retour | pilotage retour, poursuite, panne, urgence médicale | itinéraire et état de chaque victime/coque | arrivée à destination accessible |
| 12 — débrief | remise à l'atelier/baie médicale, archives et justice | reçu idempotent, droits sur épave, factures et état des survivants | mission close ou nouvelles missions ouvertes |

Chaque phase doit posséder un propriétaire d'état unique, un checkpoint, ses refus, sa sortie de repli et les commandes clavier/manette/tactile. Les événements du temps de monde ne sont pas accélérés par une pause de navigateur.

## 3. Cinq contrats de secours distincts

### R1E-A — Extraction de personnes, abandon de coque

Le secouriste charge les êtres vivants admis par le manifeste, pas la totalité des objets encore présents. Un joueur qui abandonne son véhicule, ses trophées et sa soute crée une trace de propriété de ces objets à l'emplacement de l'épave, sans cadeau d'archives. Un compagnon blessé exige lit médical ou portage, sinon le joueur choisit explicitement une autre issue.

### R1E-B — Remorquage d'une coque récupérable

Avant le départ, enregistrer l'intégrité structurelle, le type d'attache, la puissance de traction prouvée du remorqueur, le tonnage du bâtiment et le trajet de retour. La vitesse, la signature et l'évitement des débris sont dégradés. Les deux coques et leurs masses restent dans les collisions pendant le remorquage. Un changement d'écran ne transforme pas automatiquement une épave en vaisseau pilotable.

### R1E-C — Coque détruite / épave à récupérer pièce par pièce

Un navire à 0 % ne reçoit pas une réparation gratuite R1D-M et ne redémarre pas. L'épave reste un lieu instancié, dans le bon secteur, avec ponts encore accessibles selon pression/feu/radiation, menaces et restes de cargo. L'entrée/sortie, le droit de prise et l'inventaire du joueur sont liés à des transferts matériels.

### R1E-D — Détresse interceptée par un ennemi

Un Bad Blood ou hostile peut exploiter un signal **s'il l'a vraiment reçu** : piège, demande de rançon, interception, prise d'otage, retrait. Un Enforcer nécessite un mandat distinct et des preuves ; l'exil n'est pas une déclaration Bad Blood. Une escouade rivale ne connaît pas la position exacte d'un navire camouflé sans capteur ou témoin.

### R1E-E — SOS historique et succession

Laisser passer des heures/jours de campagne pendant une recherche peut fermer une fenêtre de recrutement ou de loyauté. L'avertissement de saut temporel est obligatoire avant une décision irréversible qui retire des compagnons encore disponibles. Un personnage mort dans son oeuvre ne ressuscite pas : son clan, successeur ou vengeur utilise un nouvel ID avec ses propres statistiques/équipement et une source d'époque vérifiée.

## 4. Données proposées, NON ajoutées au runtime

Ne pas créer un second SaveGame, ni réécrire les identités V159, V89/V161, V85 ou R1C.

Proposition : un reçu de secours additif par SOS dans le carnet de voyage, indexé par {ownerCreatedAt, distressTripId, signalId, targetHullInstanceId, respondingShipInstanceId, missionId}. Les sous-états :
- receivedAtWorldTick, sourceSystemId, routeId, atLeg, driftOffset, sensorQuality, responderFaction, contactWitnessId;
- ownerAuthorized, rescueShipProofId, crewAssignments, medicalSlots, cargoMassAllowance, towLimit, damagedModules, approachSeed;
- phase, physicalSceneId, boardingAirlockId, arrivalAnchorId, pressureState, hazardTimeLeft, worldTime;
- passengerBoardingProofIds, abandonedActorIds, transferredCargoProofIds, leftBehindVehicleIds, loadedTrophyIds;
- hullTowStatus, wreckEntityId, salvageClaimIds, justiceReceiptId, rescueCostReceiptId, finalDebriefReceiptId.

Le champ existant de détresse R1C est la **preuve du SOS**, jamais la preuve que quelqu'un l'a entendu. La même personne ne doit pas être à bord du secouriste et à l'intérieur de l'épave en même temps. Le reçu d'extraction ne peut pas être signé sans la fermeture de sas et la séparation physique des deux coques.

## 5. IA, conséquences systémiques et règles de disponibilité

- **Secouriste de clan** : accepter uniquement si la zone est dans les capacités réelles de ses moteurs et si un pilote/équipage/engin est disponible et affecté. Sinon : diagnostic négatif, option de balise et recherche d'autre contact, pas bouton magique.
- **Secouriste neutre** : éventuelle proposition de secours contre prix, protection ou réputation, distinct du contrat de chasse et des coutumes claniques.
- **Clan Ship** : sa taille, ses hangars, ses navettes et ses quartiers sont des modules réels ; il ne remplace pas un vaisseau personnel sans remise de droits. Il peut envoyer une navette si et seulement si la mission l'a réservée.
- **Dérive** : route, vitesse, énergie résiduelle et temps de monde suffisent à déplacer un signal du point d'émission à une nouvelle localisation plausible. Une dérive inconnue impose un scan et des fausses pistes, pas des coordonnées omniscientes.
- **Survivants** : blessures, oxygène et position survivent à la transition et au rechargement ; captifs/civils ont leurs propres droits et conséquences en honneur.
- **Convois et guerre** : détourner un escorteur ou un transport de clan peut créer une fenêtre d'attaque ennemie et des coûts de ravitaillement visibles.
- **Commerce et acquisition** : acheter/échanger une pièce, la retrouver sur épave, recevoir une prime ou la fabriquer imposent des reçus réels distincts ; aucun navire ennemi capturé n'est ajouté d'office à la flotte.
- **DLC** : navires et proies connus apparaissent seulement dans leur période/branche et avec une classe/source validée. Les représentations stylisées non validées restent indiquées comme telles.

## 6. Production artistique 2D et cinématique à planifier

- Externes : 4 orientations par famille de navette de secours, vues de proximité de la zone de contact, mâchoire des pinces, deux attaches, moteurs, réacteurs, rangements, débris et réparation visuelle.
- Intérieurs : pont médical, cabine de confinement, sas double, coursives endommagées, espace de charge, leviers/panneaux physiques, joints d'étanchéité.
- Acteurs : pilote, opérateur radio, médecin, secouriste, rescapés valides/blessés, portage, montage/démontage de câble, montée en navette avec silhouette/corps uniques.
- Animations : triangulation, poussée limitée, alignement, docking, sas, portage, transfert de caisse, tractage, desserrage de câble, arrachement/sabotage, explosions et impacts conditionnels.
- HUD biomask : signal, qualité de triangulation, état du sas et pression, nombre de places, identités présentes, stock dans chaque soute, temps restant, altitude/approche à l'échelle.
- SFX/VFX : bruit de pompes, grincement de structure, rayonnement, dépressurisation, moteurs, câble tendu, radio chiffrée, feu et fumée ; toutes alertes accessibles en texte et en mode muet.

Chaque asset suit la page Dev de l'inventaire : source, catégorie, perspective, gabarit, orientation, pivot, frame, statut (manquant/concept/découpé/animé/intégré/QA/validé art). **Aucun sprite 1:1 n'est déclaré créé dans cette annexe.**

## 7. Cas de QA obligatoires avant R1E intégré

1. SOS émis puis jeu fermé, reprise sans deuxième signal.
2. SOS sans antenne/portée disponible = jamais réception inventée.
3. Deux routes avec SOS distincts restent indépendantes.
4. Appel réécouté après retour personnel : archive persistante sans second secours.
5. Secouriste sans droit de coque / pilote / carburant : départ refusé.
6. Nouvelle période ferme un secouriste connu mais ne tue pas prématurément son héritier.
7. Le remorqueur approche avec corps physique, collisions et distance de sécurité mesurable.
8. Attaches engagées dans le mauvais ordre : pas de remorquage.
9. Sas endommagé = entrée secondaire ou impossibilité annoncée.
10. Navette deux places, trois survivants : un survivant reste localisé sur l'épave.
11. Un Yautja blessé exige un acte de portage, pas un simple choix de dialogue.
12. Cargo non fixé au sol : pas de transfert ni de prime.
13. Trophée non prélevé : aucune galerie ne l'enregistre.
14. Épave désactivée / DLC retiré : retour à état sûr sans disparition du journal.
15. Un remorquage interrompu conserve les deux coques et les attaches en état réel.
16. Débris lors de tractage peuvent rompre l'attache ; pas de coque remise comme neuve.
17. Un ennemi intercepte SOS seulement s'il a accès à la fréquence.
18. Un mandat Enforcer ne naît pas d'une simple rumeur.
19. Secours qui arrive après décès conserve les preuves du défunt et la dépouille, pas de réapparition vivante.
20. Deux sessions de sauvegarde simultanées : pas de deuxième extraction ni de double coût.
21. Sauvetage terminé et cinématique skippée : mêmes personnes réellement embarquées.
22. Coque réparée via atelier/débit de pièces : conserver les reçus et la condition réelle, pas de régénération implicite.
23. Épave visitable au bon secteur, entrée et sortie dans les deux sens.
24. Jeu au clavier, manette et tactile ; focus, pause, chargement, réduction de mouvement et audio muet.
25. Mesures CPU/GPU/mémoire sous effectifs raisonnables, avec références de sprites revues séparément.

**Définition de fini :** au moins une extraction jouée de bout en bout avec réussite, repli et échec ; manifeste validé ; écriture durable unique ; QA navigateur et assets évalués. Tant que ce contrat complet n'est pas rempli, **R1E global reste partiel** : les tranches E, F1, F2 et H documentées plus haut ne clôturent pas le périmètre complet de cette spécification.
