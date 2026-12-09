# SYS-02 R1E-H — Retrouver sa coque après une réception au clan

**8 décembre 2026 — lot H implémenté et vérifié localement ; PR #278 conservée en brouillon, sans fusion.**

## 1. Problème et décisions de périmètre

La réception durable E laisse le chasseur au Clan Ship et sa coque personnelle au SOS. La visite F2 publiée en parallèle dans `a094faba08196d32e43c84cd92fbf63af888926f` prévoit déjà son retour, mais elle exige un contrat confirmé avant le premier départ. Elle ne s'applique donc pas rétroactivement à une réception E terminée.

H ajoute une expédition distincte depuis cette réception E. Son journal reste à l'intérieur du propriétaire V159 et référence le reçu d'extraction, le voyage, la coque acquise et le même cotre. L'ancien journal de secours conserve son sens et son contenu ; aucune réception E n'est convertie en visite F2.

La réservation coûte **180 marques**, débitée une fois avec sa preuve de réservation. Elle reprend les trois spécialistes réellement disponibles et prépare le carburant de l'aller vers la coque puis du retour du cotre vide. Le paiement n'ajoute pas de santé, de réparation, de cargaison ni de capacité de remorquage. Un solde insuffisant doit laisser la campagne intégralement inchangée. Les services du clan ne constituent pas une source garantie de nouvelles marques : le retour des anciennes campagnes E à solde nul n'est pas financé gratuitement par ce contrat.

Seules les coques encore récupérables par leurs moyens existants sont admises : **intégrité strictement positive**. Une coque à 0 % ne peut pas être réparée par les opérations R1C/R1D ; y déposer définitivement le joueur produirait un blocage. Cette expédition doit donc être refusée dans ce cas. Le remorquage, les épaves et les réparations structurelles restent des chantiers distincts.

## 2. Parcours attendu

1. Au hangar, préparer le contrat avec son prix et ses conditions visibles.
2. Rejoindre à pied le point du cotre lié au seuil d'arrivée E, puis engager le passage depuis une observation réelle.
3. Parcourir la réception en sens inverse, du clan vers le cotre.
4. Commander les manœuvres du cotre vers le même SOS ; préserver son intégrité et exécuter les contrôles du sas existants.
5. Traverser la liaison ouverte du cotre vers le sas personnel, avec checkpoints adjacents, collisions et reprise au dernier seuil sauvegardé.
6. Confirmer la remise à bord, fermer la liaison et ramener le cotre vide au clan.
7. Dans la dernière écriture confirmée seulement, rendre la campagne au joueur présent dans sa coque. Le voyage, le SOS, les dégâts et les objets restés à bord n'ont pas bougé.

L'intégrité personnelle ne remonte pas pendant ce trajet. Une coque de 1 à 15 % peut ensuite utiliser les opérations existantes de diagnostic et de stabilisation pour son repli limité. Les kits déjà présents dans son casier restent les seuls kits disponibles à bord ; aucun achat au clan ne remplit à distance ce casier.

## 3. Propriétaires, états et sauvegarde

Le [journal de récupération](../../../app/game/systems/spaceRescueRecoveryR1EH.ts) est enregistré sous `spaceRoutesV159.rescueRecoveryLogR1EH`. Son identité référence la mission E et son cotre ; son numéro de série distingue les préparations successives. Il ne contient pas de checkpoint libre de carburant, d'intégrité ou de réussite : le rejeu dérive le vol et les seuils à partir des seuls ordres publics.

| Phase dérivée | Localisation du joueur | Suite autorisée |
| --- | --- | --- |
| `prepared` | Clan, dans sa salle réellement enregistrée | Utiliser les services déjà permis par E, rejoindre le hangar, marcher au seuil du cotre ; annulation possible. |
| `clan-passage` | Réception, seuils 2 à 0 | Franchissements observés dans les deux sens ; départ seulement depuis le cotre au seuil 0, annulation seulement de retour au seuil clan 2. |
| `to-source` | Cotre | Une manœuvre guidée par commande : vol, stabilisation, reconnaissance, alignement, pinces, joint et ouverture du sas. |
| `source-passage` | Liaison, seuils 6 à 0 | Marche réelle vers la coque ; confirmation seulement au seuil source 0. Le cotre ne peut pas fermer la liaison sur le joueur. |
| `returning-empty` | Sas de la coque personnelle | Fermeture, dégagement et retour du cotre ; la route personnelle attend encore sa clôture. |
| `closed-returned` | Coque personnelle | Retrait atomique de l'accueil E courant, restitution au vrai intérieur personnel, libération des spécialistes et reprise des opérations de route. |
| `cancelled` | Clan, avant tout vol | Le reçu E reste valable. Une nouvelle réservation payante utilise le numéro de série suivant. |

Le vol réutilise le [réducteur du cotre](../../../app/game/systems/spaceRescueSortieR1EB.ts), le [plan d'approche partagé avec F2](../../../app/game/systems/spaceRescueTransportR1EG.ts) et le [retour guidé existant](../../../app/game/systems/spaceRescueSafeReturnR1E.ts). L'initialisation du nouveau trajet reprend l'intégrité constatée à la fin de E. Les manœuvres guidées ne créent pas un nouveau contact de combat et n'améliorent pas cette intégrité.

La [projection de campagne H](../../../app/game/systems/spaceRescueRecoveryPresenceR1EH.ts) réserve les officiers par la présence partagée existante. Elle ne réactive pas le contrôleur d'intervention F/F2. Pendant la préparation, le joueur reste dans le véritable `ClanShipHub` ; après son entrée observée, la scène H possède seule le rendu et les commandes. Les autres progrès de campagne sont alors figés, à l'exception des réglages et des opérations de sauvegarde compatibles.

La dernière manœuvre et le retrait de `clanShipDocking.arrival` sont écrits ensemble par le propriétaire de sauvegarde. Un journal terminé sans cette contrepartie, ou une contrepartie sans journal terminé, est refusé. L'ancien reçu E reste intact dans le journal d'extraction : c'est une preuve historique, pas la localisation actuelle après H. Les archives complètes et checkpoints reprennent `rescue-transport` pendant la mission et `deck` après son terme.

Cette protection continue après le retour. Une écriture ordinaire ne peut pas rétablir un instantané antérieur au secours, modifier les anciens ordres E ni supprimer ensemble les preuves H, E, radio et SOS. Leur retrait n'est autorisé qu'au titre de la rétention déjà prévue : un nouveau SOS dans un carnet de 64 signaux évince exactement le plus ancien, avec filtrage simultané des journaux liés et sans autre mutation de progression. L'import explicite d'une archive conserve son contrat distinct ; ces contrôles ne prétendent pas certifier cryptographiquement un fichier fourni par l'utilisateur.

## 4. Limites des commandes et reprise

La marche accepte **64 franchissements ordinaires**, plus **8 franchissements réservés**. Une limite atteinte dans la réception impose de revenir au clan pour annuler avant vol ; une limite atteinte dans la liaison à la coque impose de terminer vers le seuil source. Aucune commande automatique n'invente ces observations de marche.

Le trajet guidé dispose de **64 manœuvres**, dans un journal H plafonné à **160 ordres**. Ces budgets sont distincts des anciens compteurs E/F/F2. Les tests exercent l'origine maximale de huit secteurs, un départ après 62 franchissements, la limite de marche atteinte ensuite dans la liaison, puis la fin réelle du trajet et du retour vide.

Un épisode annulé avant décollage peut être remplacé par la préparation payante suivante. Le numéro de série augmente ; l'ancien journal E reste conservé. Cette rétention du dernier épisode annulé par SOS évite d'épuiser un carnet global par des annulations prévol. Elle ne prétend pas conserver le détail de chaque préparation annulée, et ne peut effacer aucun vol effectué : une annulation est interdite après le décollage.

Une écriture refusée garde la campagne confirmée précédente. Dans la scène de marche, l'acteur revient au dernier seuil enregistré, ses entrées sont relâchées et une reprise explicite reste disponible. La position intermédiaire exacte entre deux seuils reste locale ; elle n'est pas ajoutée à la sauvegarde.

## 5. Invariants contrôlés

- Une seule localisation et une seule scène physique pour le même chasseur, dérivées des reçus E et H.
- Occupation des spécialistes depuis la réservation jusqu'au retour effectif du cotre ; la disponibilité courante n'invalide pas sa propre preuve historique.
- Sauvegarde indivisible du paiement, des étapes physiques et du changement terminal de présence.
- Route, coque, SOS et ancien journal E conservés pendant la récupération ; reprise des opérations ordinaires après le reçu terminal.
- Retour possible depuis les limites du journal, sans effacer des ordres et sans remplir implicitement le réservoir ou restaurer l'intégrité.
- Compatibilité des sauvegardes sans H, des parcours E et F2 existants, et des voyages ultérieurs après récupération.

## 6. Validation du code et provenance

Les [commandes et résultats bruts](preuves-recuperation-r1eh-20261208/manifest.json) distinguent la régression consolidée, le dernier ajustement de guidage et sa vérification ciblée. Le contrôle final n'ajoute pas ses tests répétés au total de la suite.

| Contrôle local | Résultat et portée |
| --- | --- |
| Régression consolidée du workflow SYS-02 | **458/458 tests dans 35 fichiers**, aucun ignoré, 273,669 s. |
| Nouveaux tests H, inclus dans les 458 | **9 tests de réducteur + 20 tests de campagne et sauvegarde**. |
| Reprise après l'ajustement final de guidage | **42/42 tests dans 3 fichiers**, 18,065 s : intérieur clan, approvisionnement de coque et continuité route/clan. |
| Génération des types de route Next | Réussie, 1,111 s. |
| TypeScript global | Réussi avec `--noEmit --incremental false`, aucun diagnostic, 129,289 s. |
| ESLint | **64 fichiers**, zéro erreur ni avertissement ESLint, 58,628 s. Le message Babel sur la taille de `GameClient` est une information du générateur. |
| Reprise du lint du pilote Chromium H final | **1 fichier déjà compris dans les 64**, zéro erreur ni avertissement, 2,972 s après les derniers ajustements du banc. |
| Matrice QA | **146 scénarios** ; les lignes 131 à 146 décrivent H et leurs limites. |

Pendant la suite consolidée, une seule source de production a évolué : `ClanShipInterior.tsx` consomme désormais chaque demande de guidage une seule fois. La fermeture des paramètres ne doit pas relancer un ancien trajet vers le cotre. Les 42 tests ciblés, puis les parcours navigateur concernés, vérifient cette version finale. Le script H et sa fixture ont aussi été finalisés ; leurs empreintes finales figurent dans les preuves propres à Chromium et au lint. Les métadonnées conservent les empreintes avant et après chaque commande au lieu de présenter ces fichiers comme figés plus tôt.

Pendant le typage, seul le pilote de test autonome `.mjs` a changé. Il n'est ni une entrée du `tsconfig.json`, ni un import de l'application ou de la fixture TypeScript ; les sources TypeScript sont restées identiques. Ce pilote final est ensuite vérifié par ESLint et exécuté dans Chromium.

Après ces contrôles, la liste de checkout du workflow a été complétée avec trois assets existants réellement chargés pendant la marche dans le pont : le lit médical, l'émetteur d'entraînement et le socle de trophée. Les 76 assets relevés par H/F2 figurent ainsi explicitement dans le checkout CI. Cette modification de configuration ne change ni les commandes de test, ni le code, ni les octets des assets ; le manifeste conserve cette différence de date.

Les rapports bruts conservent leur HEAD de préparation `a094faba08196d32e43c84cd92fbf63af888926f`. Le code H était alors dans l'arbre de travail, avant commit. Le [relevé des sources exécutées](preuves-recuperation-r1eh-20261208/executed-sources.json) fournit le SHA-256, l'identité de blob Git et la taille de **119 fichiers suivis de code, tests, pilotes et configuration** ; le [manifeste](preuves-recuperation-r1eh-20261208/manifest.json) relie ces sources aux commandes, rapports, **76 assets vérifiés** et **31 captures**. Les cinq rapports navigateur totalisent 142 empreintes individuelles pour 66 sources distinctes, toutes concordantes avec les fichiers finaux. Aucun champ `commit` de rapport n'est remplacé a posteriori par le SHA publié.

## 7. Recettes Chromium

La recette H monte les composants réels `ClanShipHub`, `ClanShipInterior`, `SpaceRescueRecoverySceneR1EH`, `ShipInterior25D` et le poste de route, avec les réducteurs et `writeSaveWithStatus` de production. Elle construit les prérequis par les actions du modèle ; elle ne prétend pas avoir joué toute la création de campagne et l'extraction E dans ce même navigateur.

Le parcours principal conserve ensuite la même campagne : réservation payante H, marche au hangar, passages, vol, reprise au sas personnel, déplacement dans le pont et reprise de route. Aucun checkpoint de fixture n'est injecté au milieu de ce parcours ; les rechargements restaurent sa propre sauvegarde. Les scénarios indépendants de refus, budgets, exil et mobile disposent de contextes distincts.

La consolidation navigateur finale passe **34 groupes** :

| Recette | Groupes réussis | Captures | Sources du rapport |
| --- | ---: | ---: | ---: |
| [Récupération H](preuves-recuperation-r1eh-20261208/recovery/report.json) | 9 | 9 | 40 |
| [Extraction et réception E](preuves-recuperation-r1eh-20261208/passage/report.json) | 8 | 7 | 32 |
| [Intervention F1](preuves-recuperation-r1eh-20261208/intervention/report.json) | 4 | 5 | 19 |
| [Visite et retour F2](preuves-recuperation-r1eh-20261208/transport/report.json) | 5 | 6 | 24 |
| [Cockpit et sas](preuves-recuperation-r1eh-20261208/cockpit/report.json) | 8 | 4 | 27 |

Le run H final dure **84,013 s**. Ses compteurs d'erreurs de page, console, requête, HTTP, asset et crash renderer sont tous à zéro. Ses douze relevés de ressources observent un tas JavaScript renderer de 21,27 à 71,54 Mio et une RSS Node de 610,49 à 641,72 Mio ; ces mesures décrivent ce run, sans établir la cause des arrêts préliminaires ni certifier toute durée de campagne.

Les assertions H couvrent :

1. Les refus d'une coque détruite, d'un solde insuffisant et d'un spécialiste réellement indisponible ; quota, écriture silencieusement perdue, nouvel essai, débit unique, annulation sans remboursement et nouvelle série payante.
2. La marche depuis le véritable service du hangar vers le seuil `(212, 635)`, l'absence d'observation inventée par le guidage, sa consommation après pause, le refus d'entrée puis son nouvel essai avec les coordonnées mesurées.
3. La réception inverse, les collisions, les touches maintenues et répétées, la perte de focus, la pause, le rollback au seuil confirmé et sa reprise après rechargement.
4. Le départ au seul seuil du cotre, les primitives de vol et de sas, la reprise en vol et la conservation des identités, dégâts, objets et journaux source.
5. La liaison inverse avec rechargement au milieu, retour en arrière, confirmation unique au clavier, retour du cotre vide et apparition du vrai sas personnel à `(850, 395)`.
6. La marche dans le pont personnel jusqu'à la carte. Le kit acheté avant le secours fait passer la coque de **10 à 35 %** seulement après H ; une tentative d'avancer reste refusée avant le nouveau diagnostic et la redistribution d'énergie, puis un segment est réellement parcouru.
7. Le retour physique au clan à la limite prévol, les six pas réservés terminant à 70 après départ et la dernière écriture perdue qui retient encore le pont jusqu'au nouvel essai confirmé.
8. Le départ d'un exilé déjà reçu, avec son hangar réel et les autres services toujours fermés.
9. Les vues de 320 px sans débordement horizontal. La commande gauche mesurée atteint au moins 44 × 44 px ; un tap tactile émulé et un pointeur souris maintenu sont vérifiés séparément. Ce contrôle ne mesure pas toutes les cibles natives du hangar.

Les premières tentatives du dernier banc H ont subi des arrêts natifs de renderer à des étapes variables, sans erreur JavaScript du jeu relevée. Le [dernier essai interrompu conservé](preuves-recuperation-r1eh-20261208/diagnostic-interrupted-h/README.md) reste distinct des preuves réussies. Le banc final isole les scénarios indépendants et relève les compteurs DOM, le tas JavaScript et la mémoire du processus Node, sans forcer le ramasse-miettes. La cause native des arrêts préliminaires n'est pas établie.

Repères visuels : [confirmation au seuil de la coque](preuves-recuperation-r1eh-20261208/recovery/04-retour-seuil-coque.png), [retour dans le véritable sas personnel](preuves-recuperation-r1eh-20261208/recovery/05-coque-retrouvee.png), [route reprise après réparation locale](preuves-recuperation-r1eh-20261208/recovery/06-route-reprise.png) et [hangar préparé à 320 px](preuves-recuperation-r1eh-20261208/recovery/09-mobile-hangar-320px.png).

## 8. Limites de qualification et suite

Ces recettes exécutent des composants de production dans un banc isolé. **Le parcours complet de `GameClient` n'a pas été joué dans Chromium** ; ses raccords ont reçu revue, typage et lint. Les compteurs, prix et seuils décrits ici sont des règles du prototype implémenté, sans prétention canonique.

H et F2 collectent les erreurs de page, console, requête, réponse HTTP et asset manquant. Les bancs E, F1 et cockpit ont une collecte plus limitée ; leur succès n'est pas présenté comme un audit exhaustif du réseau. Les essais locaux utilisent Node 24 et Chromium 158, tandis que le workflow déclare Node 22 et installe son navigateur Playwright. L'exécution GitHub Actions et le statut du déploiement doivent être lus séparément sur le SHA publié.

Le build de production, le parcours sur appareil physique, une manette réelle, le lecteur d'écran et l'art final ne sont pas qualifiés par ce lot. Les positions intermédiaires entre seuils restent locales. Les ressources existantes du projet sont réutilisées sans nouvelles dépendances ni modification du lockfile.

**SYS-02 reste partiel.** H ne récupère pas une coque à 0 %, ne la remorque pas, ne la répare pas à distance et ne déplace ni cargaison ni autre passager. Les blessés, les épaves, l'horloge de campagne partagée, la navigation physique générale et les services exigeant la coque réellement au hangar restent à raccorder. La PR demeure en brouillon et n'est pas fusionnée.

Références : [réception durable E](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md), [visite et retour F2](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md), [spécification générale](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md).
